// YouTube 最高画质
// Loon http-response 脚本：拦截 YouTube App 的 player 接口，
// 只保留最高分辨率的视频流，让“自动”画质只能选到最高档。
// 音频流全部保留，不影响声音。解析失败时原样放行，不影响播放。

let body = $response.body;

try {
  const data = JSON.parse(body);
  const sd = data && data.streamingData;

  if (sd) {
    // 自适应流 adaptiveFormats：视频只留最高一档，音频全留
    if (Array.isArray(sd.adaptiveFormats) && sd.adaptiveFormats.length > 0) {
      const videoFormats = sd.adaptiveFormats.filter(f =>
        f && typeof f.height === "number" &&
        f.mimeType && f.mimeType.indexOf("video/") === 0
      );
      if (videoFormats.length > 0) {
        const maxHeight = Math.max.apply(null, videoFormats.map(f => f.height));
        sd.adaptiveFormats = sd.adaptiveFormats.filter(f => {
          if (!f || !f.mimeType) return true;
          if (f.mimeType.indexOf("audio/") === 0) return true; // 音频全留
          if (f.mimeType.indexOf("video/") === 0) return f.height === maxHeight;
          return true;
        });
      }
    }

    // 合并流 formats：只留最高一档
    if (Array.isArray(sd.formats) && sd.formats.length > 0) {
      const maxHeight = Math.max.apply(null, sd.formats.map(f => (f && f.height) || 0));
      if (maxHeight > 0) {
        const kept = sd.formats.filter(f => ((f && f.height) || 0) === maxHeight);
        if (kept.length > 0) sd.formats = kept;
      }
    }
  }

  body = JSON.stringify(data);
} catch (e) {
  // 解析失败，原样放行
}

$done({ body: body });
