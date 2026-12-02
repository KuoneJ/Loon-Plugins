// Egern build of YouTube.Stash.key — converted from your98k/Rule-Hub
// YouTube-ADBlock-Enhanced 1.3.4 (Stash override).
// The original script is Surge/Stash-style ($done/$request/$response/
// $argument/$persistentStore/$httpClient). Egern's native runtime uses
// `export default async function(ctx)` with no such globals, so this file
// wraps the original logic (embedded verbatim below the compat layer) in a
// compatibility shim built on ctx.request/ctx.response/ctx.env/ctx.storage/
// ctx.http. Original logic is untouched.
export default async function (ctx) {
  if (typeof globalThis !== "undefined" && typeof globalThis.console === "undefined") {
    globalThis.console = { log: function () {}, warn: function () {}, error: function () {}, info: function () {}, debug: function () {} };
  }

  // ---- $done: captured via a promise (the original script may call it
  // ---- asynchronously, e.g. after an $httpClient translation round-trip).
  var __egernFinished = false;
  var __egernResolve = null;
  var __egernPromise = new Promise(function (resolve) { __egernResolve = resolve; });
  function $done(value) {
    if (__egernFinished) return;
    __egernFinished = true;
    __egernResolve(value === undefined ? {} : value);
  }

  // ---- $request (Surge shape: {url, method, headers, body}) ----
  var __reqHeaders = {};
  try {
    ctx.request.headers.forEach(function (v, k) { __reqHeaders[k] = v; });
  } catch (e) {}
  var __reqBody = new Uint8Array(0);
  try {
    if (ctx.request.body) {
      __reqBody = new Uint8Array(await ctx.request.arrayBuffer());
    }
  } catch (e) {}
  var $request = { url: ctx.request.url, method: ctx.request.method, headers: __reqHeaders, body: __reqBody };

  // ---- $response (Surge shape: {status, headers, body}) ----
  var __respHeaders = {};
  try {
    ctx.response.headers.forEach(function (v, k) { __respHeaders[k] = v; });
  } catch (e) {}
  var __respBody = new Uint8Array(0);
  try {
    if (ctx.response && ctx.response.body) {
      __respBody = new Uint8Array(await ctx.response.arrayBuffer());
    }
  } catch (e) {}
  var $response = { status: ctx.response ? ctx.response.status : 200, headers: __respHeaders, body: __respBody };

  // ---- $argument: JSON string built from env (module compat_arguments) ----
  function __envBool(key, fallback) {
    var v = ctx.env[key];
    if (v === undefined || v === null || v === "") return fallback;
    return String(v).toLowerCase() === "true";
  }
  function __envStr(key, fallback) {
    var v = ctx.env[key];
    if (v === undefined || v === null || v === "") return fallback;
    return String(v);
  }
  var $argument = JSON.stringify({
    autoHd: __envBool("autoHd", false),
    blockAi: __envBool("blockAi", false),
    blockGames: __envBool("blockGames", false),
    blockShorts: __envBool("blockShorts", false),
    blockStore: __envBool("blockStore", false),
    blockUpload: __envBool("blockUpload", false),
    blockVerticalLive: __envBool("blockVerticalLive", false),
    jumpAhead: __envBool("jumpAhead", false),
    onTheGo: __envBool("onTheGo", false),
    homeFeedPatch: __envBool("homeFeedPatch", true),
    captionLang: __envStr("captionLang", "zh-Hans"),
    lyricLang: __envStr("lyricLang", "off")
  });

  // ---- $persistentStore (Surge shape) on top of ctx.storage ----
  var $persistentStore = {
    read: function (key) {
      var k = (key === undefined || key === null) ? ("__default_" + ctx.script.name) : String(key);
      var v = ctx.storage.get(k);
      return (v === null || v === undefined) ? undefined : v;
    },
    write: function (data, key) {
      var k = (key === undefined || key === null) ? ("__default_" + ctx.script.name) : String(key);
      var s = (typeof data === "string") ? data : JSON.stringify(data);
      ctx.storage.set(k, s);
      return true;
    }
  };

  // ---- $httpClient (Surge callback style) on top of ctx.http ----
  function __httpCall(method, options, callback) {
    var url = (typeof options === "string") ? options : (options && options.url);
    var headers = (options && options.headers) || {};
    var body = (options && options.body !== undefined) ? options.body : undefined;
    var timeoutMs = ((options && options.timeout ? Number(options.timeout) : 10) * 1000);
    var fn = (method === "post") ? ctx.http.post : ctx.http.get;
    fn(url, { headers: headers, body: body, timeout: timeoutMs }).then(function (resp) {
      return resp.text().then(function (text) {
        var h = {};
        try { resp.headers.forEach(function (v, k) { h[k] = v; }); } catch (e) {}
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

  // ---- run the original script (verbatim) ----
  try {
    /* Stash compatibility prelude: Base64 helpers used by the upstream scripts. */
    (function () {
      if (typeof Uint8Array.fromBase64 !== "function") {
        Object.defineProperty(Uint8Array, "fromBase64", {
          configurable: true,
          writable: true,
          value: function (input) {
            var text = String(input == null ? "" : input).replace(/\s/g, "");
            while (text.length % 4) text += "=";
            var binary = atob(text);
            var output = new Uint8Array(binary.length);
            for (var i = 0; i < binary.length; i++) output[i] = binary.charCodeAt(i);
            return output;
          }
        });
      }
      if (typeof Uint8Array.prototype.toBase64 !== "function") {
        Object.defineProperty(Uint8Array.prototype, "toBase64", {
          configurable: true,
          writable: true,
          value: function () {
            var binary = "";
            var chunk = 0x8000;
            for (var i = 0; i < this.length; i += chunk) {
              binary += String.fromCharCode.apply(null, this.subarray(i, i + chunk));
            }
            return btoa(binary);
          }
        });
      }
    })();

    (function () {
      var __stashRealDone = $done;
      var __stashRealConsole = console;
      var __stashFinished = false;
      function __stashDone(value) {
        if (__stashFinished) return;
        __stashFinished = true;
        __stashRealDone(value === undefined ? {} : value);
      }
      var __stashArgument = typeof $argument === "undefined" ? "" : $argument;
      var __stashRequest = $request;
      var __stashResponse = typeof $response === "undefined" ? undefined : $response;
      try {
        (function ($done, $argument, $request, $response, $persistentStore, console) {
    // Generated from modules/youtube/src/ and assets/; run npm run build --workspace youtube.
    (() => {
      const CONFIG_KEY = "YouTubeConfig";
      const QUALITY_KEY = "YouTubeQuality";
      function readConfig(key = CONFIG_KEY, limit = Infinity) {
        // I/O errors must propagate: a failed read is not an empty configuration.
        const stored = $persistentStore.read(key);
        if (typeof stored === "string" && stored.length > limit) return {};
        try {
          const value = JSON.parse(stored || "{}");
          return value && typeof value === "object" && !Array.isArray(value) ? value : {};
        } catch {
          return {};
        }
      }
      function writeConfig(config, key = CONFIG_KEY) {
        return $persistentStore.write(JSON.stringify(config), key);
      }

      function keyCandidates(stored) {
        if (!stored) return [];
        return [stored, ...(Array.isArray(stored.previous) ? stored.previous.slice(0, 3) : [])].filter(
          (pair) =>
            pair &&
            typeof pair.clientKey === "string" &&
            typeof pair.encryptKey === "string" &&
            pair.clientKey.length > 0 &&
            pair.clientKey.length <= 5500 &&
            pair.encryptKey.length > 0 &&
            pair.encryptKey.length <= 5500,
        );
      }
      function clearKeys(platform, expected) {
        if (platform === undefined || expected === undefined) return;
        const config = readConfig();
        if (!Object.hasOwn(config, platform)) return;
        const current = config[platform];
        const snapshot = expected;
        if (JSON.stringify(current) === JSON.stringify(snapshot)) {
          delete config[platform];
          return writeConfig(config);
        }
      }

      function wireFields(bytes) {
        const fields = [];
        let offset = 0;
        function read() {
          let value = 0,
            scale = 1;
          for (let i = 0; i < 5; i++) {
            if (offset >= bytes.length) throw new Error("Truncated protobuf varint");
            const byte = bytes[offset++];
            value += (byte & 127) * scale;
            if (!(byte & 128)) {
              if (value > 0xffffffff) throw new Error("Protobuf length/tag overflow");
              return value;
            }
            scale *= 128;
          }
          throw new Error("Invalid protobuf varint");
        }
        while (offset < bytes.length) {
          const start = offset,
            tag = read(),
            no = Math.floor(tag / 8),
            wire = tag % 8;
          if (!no) throw new Error("Invalid protobuf field");
          let payloadStart = offset;
          if (wire === 2) {
            const length = read();
            payloadStart = offset;
            offset += length;
          } else if (wire === 1) offset += 8;
          else if (wire === 5) offset += 4;
          else if (wire === 0) {
            let count = 0,
              byte;
            do {
              if (offset >= bytes.length || count++ === 10) throw new Error("Invalid protobuf integer");
              byte = bytes[offset++];
              if (count === 10 && byte > 1) throw new Error("Protobuf integer overflow");
            } while (byte & 128);
          } else throw new Error("Unsupported protobuf wire type " + wire);
          if (offset > bytes.length) throw new Error("Truncated protobuf field");
          fields.push({
            no,
            wire,
            data: bytes.subarray(payloadStart, offset),
            raw: bytes.subarray(start, offset),
          });
        }
        return fields;
      }

      function bytesField(bytes, number, unique = false) {
        let first;
        for (const field of wireFields(bytes)) {
          if (field.no !== number || field.wire !== 2) continue;
          if (!unique) return field.data;
          if (first) return;
          first = field.data;
        }
        return first;
      }

      function platformKey(request) {
        return Object.entries(request.headers ?? {}).some(
          ([name, value]) => name.toLowerCase() === "user-agent" && /music/i.test(value),
        )
          ? "youtubeMusic"
          : "youtube";
      }

      function keyMain() {
        try {
          const endpoint = $request.url.split("?")[0].split("/youtubei/v1/")[1];
          if ((endpoint !== "config" && endpoint !== "log_event") || !$response.body?.length) return $done();
          let group = $response.body;
          for (const no of [1, 16, 7, 138536474, 146311580]) {
            group = bytesField(group, no, true);
            if (!group) return $done();
          }
          const clientKey = bytesField(group, 1, true),
            encryptKey = bytesField(group, 2, true);
          if (clientKey?.length && encryptKey?.length && clientKey.length <= 4096 && encryptKey.length <= 4096) {
            const platform = platformKey($request),
              config = readConfig();
            const value = {
              clientKey: clientKey.toBase64(),
              encryptKey: encryptKey.toBase64(),
            };
            if (config[platform]?.clientKey !== value.clientKey || config[platform]?.encryptKey !== value.encryptKey) {
              const previous = keyCandidates(config[platform])
                .filter((pair) => pair.clientKey !== value.clientKey || pair.encryptKey !== value.encryptKey)
                .slice(0, 3)
                .map(({ clientKey, encryptKey }) => ({
                  clientKey,
                  encryptKey,
                }));
              if (previous.length) value.previous = previous;
              config[platform] = value;
              if (!writeConfig(config)) console.log("YouTube key write failed");
            }
          }
          $done();
        } catch (error) {
          console.log("YouTube keys: " + error);
          $done();
        }
      }

      keyMain();
    })();

        })(
          __stashDone,
          __stashArgument,
          __stashRequest,
          __stashResponse,
          typeof $persistentStore === "undefined" ? undefined : $persistentStore,
          __stashRealConsole
        );
      } catch (error) {
        __stashRealConsole.log("YouTube Stash key wrapper: " + error);
        __stashDone({});
      }
    })();
  } catch (e) {
    try { console.log("YouTube Egern wrapper: " + (e && e.message ? e.message : e)); } catch (e2) {}
    $done({});
  }

  var __result = await __egernPromise;
  if (!__result || typeof __result !== "object") return undefined;
  // Request-script short-circuit: $done({response: {status, headers, body}})
  if (__result.response && typeof __result.response === "object") {
    return ctx.respond({
      status: __result.response.status || 200,
      headers: __result.response.headers || {},
      body: __result.response.body
    });
  }
  if (__result.abort) return ctx.abort();
  var __out = {};
  var __has = false;
  if (__result.status !== undefined) { __out.status = __result.status; __has = true; }
  if (__result.headers !== undefined) { __out.headers = __result.headers; __has = true; }
  if (__result.body !== undefined) { __out.body = __result.body; __has = true; }
  if (__result.url !== undefined) { __out.url = __result.url; __has = true; }
  if (__result.method !== undefined) { __out.method = __result.method; __has = true; }
  return __has ? __out : undefined;
}
