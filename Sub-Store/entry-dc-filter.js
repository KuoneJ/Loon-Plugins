/**
 * @Sub-Store-Page
 * 不需要 http-meta：查节点入口服务器 IP 是否在机房名单里
 * 去掉入口 IP 命中机房名单的节点，保留其余节点（家宽/未知）
 * 注意：这是查入口 IP，不是落地 IP；多数机场入口即出口，结果基本一致
 *
 * 参数（#后，可不填）：
 *   concurrency=5
 *   timeout=10000
 *   ttl=24
 */

const CACHE_KEY = "entry_dc_filter_lists_v1";

const DC_LISTS = [
  "https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/datacenter/ipv4.txt",
  "https://raw.githubusercontent.com/X4BNet/lists_vpn/main/output/vpn/ipv4.txt",
  "https://raw.githubusercontent.com/jhassine/server-ip-addresses/refs/heads/master/data/datacenters.txt",
];

function safeJson(s, fb) { try { return JSON.parse(s); } catch { return fb; } }
function now() { return Date.now(); }
function hrs(h) { return h * 3600 * 1000; }

function isIPv4(s) {
  if (!/^(\d{1,3}\.){3}\d{1,3}$/.test(String(s || ""))) return false;
  return String(s).split(".").every(n => { const v = +n; return v >= 0 && v <= 255; });
}

function ipToInt(ip) {
  const p = String(ip).split(".").map(Number);
  if (p.length !== 4 || p.some(n => isNaN(n) || n < 0 || n > 255)) return null;
  return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0;
}

function cidrContains(cidr, ipInt) {
  const parts = String(cidr).split("/");
  if (parts.length !== 2) return false;
  const baseInt = ipToInt(parts[0]);
  const bits = parseInt(parts[1], 10);
  if (baseInt === null || isNaN(bits) || bits < 0 || bits > 32) return false;
  if (bits === 0) return true;
  const mask = (0xFFFFFFFF << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

async function mapLimit(arr, limit, fn) {
  const out = new Array(arr.length);
  let i = 0;
  const workers = new Array(Math.min(limit, arr.length)).fill(0).map(async () => {
    while (i < arr.length) {
      const idx = i++;
      out[idx] = await fn(arr[idx], idx);
    }
  });
  await Promise.all(workers);
  return out;
}

async function operator(proxies = []) {
  const $ = $substore;
  const concurrency = Math.max(1, parseInt($arguments.concurrency || "5", 10));
  const timeout = Math.max(1000, parseInt($arguments.timeout || "10000", 10));
  const ttl = Math.max(1, parseInt($arguments.ttl || "24", 10));
  const ttlMs = hrs(ttl);

  // 1. 取机房 IP 名单（带缓存）
  const cacheAll = safeJson($.read(CACHE_KEY) || "{}", {});
  let dcSet, dcCidrs;
  if (cacheAll.ts && (now() - cacheAll.ts) < ttlMs && Array.isArray(cacheAll.ips)) {
    dcSet = new Set(cacheAll.ips);
    dcCidrs = Array.isArray(cacheAll.cidrs) ? cacheAll.cidrs : [];
  } else {
    dcSet = new Set();
    dcCidrs = [];
    for (const u of DC_LISTS) {
      try {
        const r = await $.http.get({ url: u, timeout });
        const lines = String(r.body || "").split("\n").map(s => s.trim()).filter(s => s && !s.startsWith("#"));
        for (const line of lines) {
          if (line.includes("/")) { if (line.split("/").length === 2) dcCidrs.push(line); }
          else if (isIPv4(line)) dcSet.add(line);
        }
      } catch {}
    }
    $.write(JSON.stringify({ ts: now(), ips: [...dcSet], cidrs: dcCidrs }), CACHE_KEY);
  }

  function isDC(ip) {
    if (dcSet.has(ip)) return true;
    const ipInt = ipToInt(ip);
    if (ipInt === null) return false;
    for (const c of dcCidrs) { if (cidrContains(c, ipInt)) return true; }
    return false;
  }

  async function resolveHost(host) {
    // 先用 Google DoH，失败再试 Cloudflare DoH
    const urls = [
      `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=A`,
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=A`,
    ];
    for (const url of urls) {
      try {
        const headers = url.includes("cloudflare-dns") ? { accept: "application/dns-json" } : {};
        const r = await $.http.get({ url, headers, timeout });
        const j = safeJson(r.body, null);
        const ans = (j && Array.isArray(j.Answer)) ? j.Answer : [];
        const ips = ans.filter(a => a && a.type === 1 && isIPv4(a.data)).map(a => a.data);
        if (ips.length) return ips;
      } catch {}
    }
    return [];
  }

  // 2. 逐个节点查入口 IP 是否在机房名单里
  const checked = await mapLimit(proxies, concurrency, async (p) => {
    const server = String((p && p.server) || "").trim();
    if (!server) return { p, dc: false };
    let ips = [];
    if (isIPv4(server)) {
      ips = [server];
    } else {
      try { ips = await resolveHost(server); } catch { ips = []; }
    }
    if (ips.length === 0) return { p, dc: false }; // 解析不到，保留
    return { p, dc: ips.some(ip => isDC(ip)) };
  });

  // 3. 去掉命中的，其余保留
  const kept = [];
  for (const { p, dc } of checked) {
    if (dc) continue;
    kept.push(p);
  }
  return kept;
}
