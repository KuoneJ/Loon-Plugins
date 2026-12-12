// Egern build of One解锁插件 — converted from the Loon plugin
// https://one-api.zzxu.de/one/one.lpx (script: /one/loon.js).
// The original script is Loon-style ($request/$httpClient/$done). Egern's
// native runtime uses `export default async function(ctx)` with no such
// globals, so this file wraps the original logic (embedded verbatim below
// the compat layer) in a compatibility shim built on
// ctx.request/ctx.http/ctx.respond. Original logic is untouched.
export default async function (ctx) {
  if (typeof globalThis !== "undefined" && typeof globalThis.console === "undefined") {
    globalThis.console = { log: function () {}, warn: function () {}, error: function () {}, info: function () {}, debug: function () {} };
  }

  // ---- $done: captured via a promise (the original calls it async,
  // ---- after the $httpClient relay round-trip).
  var __egernFinished = false;
  var __egernResolve = null;
  var __egernPromise = new Promise(function (resolve) { __egernResolve = resolve; });
  function $done(value) {
    if (__egernFinished) return;
    __egernFinished = true;
    __egernResolve(value === undefined ? {} : value);
  }

  // ---- $request (Loon shape: {url, method, headers, body}).
  // ---- The app's API bodies are encrypted payloads, so the body is kept
  // ---- as raw bytes end-to-end; a text decode/re-encode round-trip would
  // ---- corrupt non-UTF8 bytes. Undefined when there is no body, so
  // ---- `if ($request.body)` behaves the same as in Loon.
  var __reqHeaders = {};
  try {
    ctx.request.headers.forEach(function (v, k) { __reqHeaders[k] = v; });
  } catch (e) {}
  var __reqBody;
  try {
    if (ctx.request.body) {
      var __bytes = new Uint8Array(await ctx.request.arrayBuffer());
      if (__bytes.length) __reqBody = __bytes;
    }
  } catch (e) {}
  var $request = { url: ctx.request.url, method: ctx.request.method, headers: __reqHeaders, body: __reqBody };

  // ---- $httpClient (Loon callback style) on top of ctx.http.
  // ---- Loon's timeout option is in milliseconds (the original passes
  // ---- 15000); Surge-style seconds would be absurd, so values > 1000
  // ---- are treated as ms already.
  function __httpCall(method, options, callback) {
    var url = (typeof options === "string") ? options : (options && options.url);
    var headers = (options && options.headers) || {};
    var body = (options && options.body !== undefined) ? options.body : undefined;
    var t = (options && options.timeout) ? Number(options.timeout) : 10;
    var timeoutMs = t > 1000 ? t : t * 1000;
    var m = String(method || "get").toLowerCase();
    var fn = (typeof ctx.http[m] === "function") ? ctx.http[m]
      : (m === "get" || m === "head") ? ctx.http.get : ctx.http.post;
    fn(url, { headers: headers, body: body, timeout: timeoutMs }).then(function (resp) {
      // Raw bytes, not text(): the relayed response is an encrypted
      // payload and must reach the app byte-for-byte.
      return resp.arrayBuffer().then(function (buf) {
        var h = {};
        try { resp.headers.forEach(function (v, k) { h[k] = v; }); } catch (e) {}
        callback(null, { status: resp.status, headers: h }, new Uint8Array(buf));
      });
    }).catch(function (err) {
      callback(err || new Error("http failed"), null, null);
    });
  }
  var $httpClient = {
    get: function (options, callback) { __httpCall("get", options, callback); },
    post: function (options, callback) { __httpCall("post", options, callback); },
    put: function (options, callback) { __httpCall("put", options, callback); },
    delete: function (options, callback) { __httpCall("delete", options, callback); },
    patch: function (options, callback) { __httpCall("patch", options, callback); },
    head: function (options, callback) { __httpCall("head", options, callback); },
    options: function (options, callback) { __httpCall("options", options, callback); }
  };

  // ---- run the original script (verbatim) ----
  try {
    // 最后更新: 2026-10-15 06:36 (北京时间)
    var url = $request.url;
    var method = ($request.method || "GET").toLowerCase();
    var match = url.match(/^https?:\/\/([^/?#]+)(\/[^?#]*)?(\?.*)?/);

    if (match) {
      var targetUrl = "https://one-api.zzxu.de/one/" + match[1] + (match[2] || "") + (match[3] || "");
      var headers = {};
      var orig = $request.headers || {};
      for (var k in orig) {
        var lk = k.toLowerCase();
        if (lk !== "host" && lk !== "content-length" && lk !== "external") {
          headers[k] = orig[k];
        }
      }

      var options = {
        url: targetUrl,
        headers: headers,
        timeout: 15000,
      };

      if ($request.body) options.body = $request.body;

      $httpClient[method](options, function (error, response, data) {
        if (error) {
          $done({ response: { status: 502, body: String(error) } });
          return;
        }
        var resp = response || {};
        var code = resp.status || 200;
        var h = resp.headers || {};
        var out = {};
        for (var k in h) {
          if (!/^(content-encoding|content-length|transfer-encoding)$/i.test(k)) out[k] = h[k];
        }
        $done({ response: { status: code, headers: out, body: data } });
      });
    } else {
      $done({});
    }
  } catch (e) {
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
  return undefined;
}
