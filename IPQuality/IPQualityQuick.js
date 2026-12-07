// Egern build of ipquality-quick.js — converted from MaYIHEI/paperclip
// IP 快速检测 (basic / risk / media) — generic script.
// $argument is the quick module name, passed via env `module`.
// The original script is Loon/Surge-style ($done/$request/$response/
// $argument/$persistentStore/$environment/$httpClient/$notification/
// $utils). Egern's native runtime uses `export default async function(ctx)`
// with no such globals, so this file wraps the original logic (embedded
// verbatim below the compat layer) in a compatibility shim built on
// ctx.request/ctx.response/ctx.env/ctx.storage/ctx.http/ctx.notify/
// ctx.lookupIP. Original logic is untouched.

export default async function (ctx) {
  if (typeof globalThis !== "undefined" && typeof globalThis.console === "undefined") {
    globalThis.console = { log: function () {}, warn: function () {}, error: function () {}, info: function () {}, debug: function () {} };
  }
  // ---- $done: captured via a promise (the original script may call it
  // ---- asynchronously, e.g. after $httpClient round-trips).
  var __egernFinished = false;
  var __egernResolve = null;
  var __egernPromise = new Promise(function (resolve) { __egernResolve = resolve; });
  function $done(value) {
    if (__egernFinished) return;
    __egernFinished = true;
    __egernResolve(value === undefined ? {} : value);
  }
  // ---- Generic scripts have no $request / $response in Loon either.
  var $request;
  var $response;
  // ---- $argument: plain string from env (module name), NOT JSON.
  // ---- Loon passes the module name as a bare string ("basic"/"risk"/...).
  var $argument = (ctx.env && ctx.env.module) ? String(ctx.env.module) : "";
  // ---- $environment: node name comes from env (module argument
  // ---- targetNode). Egern generic scripts have no Loon-style
  // ---- "run from node page" entry, so the node is configured instead.
  var $environment = { params: { node: (ctx.env && ctx.env.node) ? String(ctx.env.node) : "" } };
  // ---- $persistentStore (Surge shape) on top of ctx.storage ----
  var $persistentStore = {
    read: function (key) {
      var v = ctx.storage.get(String(key));
      return (v === null || v === undefined) ? null : v;
    },
    write: function (data, key) {
      var s = (typeof data === "string") ? data : JSON.stringify(data);
      ctx.storage.set(String(key), s);
      return true;
    },
    remove: function (key) {
      ctx.storage.delete(String(key));
      return true;
    }
  };
  // ---- $httpClient (Surge callback style) on top of ctx.http ----
  // ---- Differences from the YouTube wrapper: the paperclip scripts pass
  // ---- timeout in MILLISECONDS (e.g. 2200/7000/12000), so it is used
  // ---- as-is instead of being multiplied by 1000. Loon's `node:` option
  // ---- (route this request through a named node, or "DIRECT") maps to
  // ---- Egern ctx.http `policy:` — the core of this plugin, since every
  // ---- detection probe must travel through the TARGET node.
  function __httpCall(method, options, callback) {
    var url = (typeof options === "string") ? options : (options && options.url);
    var headers = (options && options.headers) || {};
    var body = (options && options.body !== undefined) ? options.body : undefined;
    var timeoutMs = (options && options.timeout) ? Number(options.timeout) : 10000;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) timeoutMs = 10000;
    var reqOpts = { headers: headers, timeout: timeoutMs };
    if (body !== undefined) reqOpts.body = body;
    var node = options && options.node;
    if (typeof node === "string" && node) reqOpts.policy = node;
    var binaryMode = !!(options && options["binary-mode"]);
    var fn = (String(method).toLowerCase() === "post") ? ctx.http.post : ctx.http.get;
    fn(url, reqOpts).then(function (resp) {
      var h = {};
      try { resp.headers.forEach(function (v, k) { h[k] = v; }); } catch (e) {}
      if (binaryMode) {
        return resp.arrayBuffer().then(function (buf) {
          callback(null, { status: resp.status, headers: h }, new Uint8Array(buf));
        });
      }
      return resp.text().then(function (text) {
        callback(null, { status: resp.status, headers: h }, text);
      });
    }).catch(function (err) {
      callback(err || new Error("http failed"), null, null);
    });
  }
  var $httpClient = {
    get: function (options, callback) { __httpCall("get", options, callback); },
    post: function (options, callback) { __httpCall("post", options, callback); }
  };
  // ---- $notification.post(title, subtitle, body, {openUrl}) ----
  // ---- mapped to ctx.notify({title, subtitle, body, action}).
  var __notifyCalled = false;
  var $notification = {
    post: function (title, subtitle, body, options) {
      __notifyCalled = true;
      try {
        var opts = { title: String(title || ""), subtitle: String(subtitle || ""), body: String(body || "") };
        var openUrl = options && (options.openUrl || options.url || options["open-url"]);
        if (openUrl) opts.action = { type: "openUrl", url: String(openUrl) };
        ctx.notify(opts);
      } catch (e) {}
    }
  };
  // ---- $utils (Loon local IP databases) via ctx.lookupIP ----
  // ---- Loon: ipasn -> "AS15169", ipaso -> org name, geoip -> "US".
  // ---- Egern ctx.lookupIP(ip) is synchronous and returns
  // ---- {country, asn, organization} (or null). The core engine guards
  // ---- every call with typeof checks and try/catch, so empty strings
  // ---- here only lose the local-DB enrichment, never break detection.
  var $utils = {
    ipasn: function (ip) {
      try {
        var info = ctx.lookupIP(String(ip));
        return (info && info.asn) ? ("AS" + info.asn) : "";
      } catch (e) { return ""; }
    },
    ipaso: function (ip) {
      try {
        var info = ctx.lookupIP(String(ip));
        return (info && info.organization) ? String(info.organization) : "";
      } catch (e) { return ""; }
    },
    geoip: function (ip) {
      try {
        var info = ctx.lookupIP(String(ip));
        return (info && info.country) ? String(info.country) : "";
      } catch (e) { return ""; }
    }
  };
  // ---- Publish the shims on globalThis as well: quick.js and
  // ---- web-module.js load the core engine (ipquality.js) with
  // ---- new Function(...), which runs in GLOBAL scope and can only see
  // ---- globals — it needs $httpClient / $notification / $utils /
  // ---- console there. ($done / $persistentStore / $environment are
  // ---- passed to it explicitly as function parameters.)
  try {
    globalThis.$done = $done;
    globalThis.$request = $request;
    globalThis.$response = $response;
    globalThis.$argument = $argument;
    globalThis.$persistentStore = $persistentStore;
    globalThis.$environment = $environment;
    globalThis.$httpClient = $httpClient;
    globalThis.$notification = $notification;
    globalThis.$utils = $utils;
  } catch (e) {}
  // ---- Generic-script result: Loon shows $done({title, content,
  // ---- htmlMessage}) as a panel. Egern generic scripts return a Widget
  // ---- DSL object instead, so the HTML report is stripped to text.
  function __stripHtml(html) {
    return String(html || "")
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<style[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, " ")
      .trim();
  }
  function __toWidget(result) {
    var title = (result && result.title) ? String(result.title).replace(/\u200B/g, "").trim() : "";
    if (!title) title = "节点 IP 质量检测";
    var bodyText = "";
    if (result && result.htmlMessage) bodyText = __stripHtml(result.htmlMessage);
    else if (result && result.content) bodyText = String(result.content);
    if (bodyText.length > 2500) bodyText = bodyText.slice(0, 2500) + "…";
    if (!bodyText) bodyText = "（无内容）";
    return {
      type: "widget",
      children: [
        { type: "text", text: title, font: { size: "headline", weight: "bold" } },
        { type: "text", text: bodyText, font: { size: "body" } }
      ],
      padding: 16,
      gap: 8
    };
  }
  // ---- run the original script (verbatim) ----
  try {
    (function ($done, $argument, $request, $response, $persistentStore, $environment, $httpClient, $notification, $utils, console) {
/**
 * 节点 IP 质量检测 · 原生快捷入口
 *
 * $argument 固定为 basic、risk 或 media，不依赖插件参数插值。
 *
 * @Author: MaYIHEI <https://github.com/MaYIHEI/paperclip>
 * @Updated: 2026-08-04
 */

const QUICK_VERSION = "2026-08-04.poc12";
const SOURCE_URL = "https://raw.githubusercontent.com/MaYIHEI/paperclip/eaa04fe0a9f37ccfafdd11930d28fd5ff3f04718/loon/ipquality/ipquality.js";
const params = typeof $environment !== "undefined" && $environment.params
    ? $environment.params
    : {};
const nodeName = String(params.node || "").trim();
const nativeDone = $done;

const QUICK_MODULES = {
    basic: {
        title: "快速 IP 信息",
        enabled: ["显示基础信息"],
    },
    risk: {
        title: "快速风险检测",
        enabled: ["显示 IP 类型", "显示风险评分", "显示风险因素"],
    },
    media: {
        title: "快速流媒体与 AI",
        enabled: ["执行媒体与 AI 检测", "显示媒体与 AI 结果", "显示地区一致性"],
    },
};

const quickName = normalizeName(typeof $argument !== "undefined" ? $argument : "");
const quickConfig = QUICK_MODULES[quickName];

if (!nodeName) {
    finishError("未获取到目标节点，请从节点或策略组页面运行。");
} else if (!quickConfig) {
    finishError("未知快捷检测项目。");
} else {
    runQuick();
}

function runQuick() {
    console.log(`[INFO] ${quickConfig.title} ${QUICK_VERSION}`);
    $httpClient.get({ url: SOURCE_URL, timeout: 12000 }, (error, response, body) => {
        if (error || !response || Number(response.status) < 200 || Number(response.status) >= 300 || !body) {
            finishError(`检测脚本载入失败：${error || `HTTP ${response && response.status || "?"}`}`);
            return;
        }
        const optionStore = {
            read(label) {
                return quickConfig.enabled.indexOf(String(label || "")) >= 0 ? "true" : "false";
            },
            write() {
                return false;
            },
            remove() {
                return false;
            },
        };
        try {
            const execute = new Function(
                "$done",
                "$persistentStore",
                "$environment",
                `${body}\n//# sourceURL=paperclip-ipquality-quick-${quickName}.js`
            );
            execute((result) => {
                if (!result || !result.htmlMessage) {
                    finishError(result && result.content || "检测未生成报告。");
                    return;
                }
                nativeDone(result);
            }, optionStore, { params: { node: nodeName } });
        } catch (runtimeError) {
            finishError(runtimeError && (runtimeError.message || runtimeError.toString()) || "检测启动失败。");
        }
    });
}

function normalizeName(value) {
    return String(value || "").trim().replace(/^['"]|['"]$/g, "").toLowerCase();
}

function finishError(message) {
    nativeDone({
        title: quickConfig && quickConfig.title || "IP 快捷检测",
        content: message,
        icon: "network.slash",
    });
}
    })($done, $argument, $request, $response, $persistentStore, $environment, $httpClient, $notification, $utils, console);
  } catch (e) {
    try { console.log("IPQuality Egern wrapper: " + (e && e.message ? e.message : e)); } catch (e2) {}
    $done({});
  }

  var __result = await __egernPromise;
  var __widget = __toWidget(__result);

  // If the original never posted a notification, post a short summary so
  // the user sees the result even when Egern does not display the widget
  // on a manual run. (web-test.js posts its own notification with the
  // page link, so this hedge stays silent there.)
  if (!__notifyCalled) {
    try {
      var __summary = __stripHtml((__result && __result.htmlMessage) || (__result && __result.content) || "");
      if (__summary.length > 300) __summary = __summary.slice(0, 300) + "…";
      ctx.notify({ title: "节点 IP 质量检测", body: __summary || "检测完成" });
    } catch (e) {}
  }
  return __widget;
}
