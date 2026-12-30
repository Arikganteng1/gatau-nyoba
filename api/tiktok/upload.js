import crypto from "crypto";

const TIKTOK_INBOX_INIT_URL =
  "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/";

function parseCookies(req) {
  const header = req.headers?.cookie || "";
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const idx = part.indexOf("=");
        if (idx === -1) return [part, ""];
        return [part.slice(0, idx), decodeURIComponent(part.slice(idx + 1))];
      })
  );
}

function clearTikTokCookies(res) {
  res.setHeader("Set-Cookie", [
    "tt_access_token=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    "tt_refresh_token=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    "tt_open_id=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
  ]);
}

function computeChunkPlan(fileSize) {
  const minChunkSize = 5 * 1024 * 1024;
  if (fileSize <= minChunkSize) {
    return { chunkSize: fileSize, totalChunkCount: 1 };
  }
  const chunkSize = Math.min(10 * 1024 * 1024, fileSize);
  const totalChunkCount = Math.max(1, Math.floor(fileSize / chunkSize));
  return { chunkSize, totalChunkCount };
}

export default async function handler(req, res) {
  const cookies = parseCookies(req);

  if (req.method === "GET") {
    const connected = Boolean(cookies.tt_access_token);
    return res.status(200).json({
      ok: true,
      connected,
      open_id: cookies.tt_open_id || null,
    });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = req.body || {};

  if (body.action === "logout") {
    clearTikTokCookies(res);
    return res.status(200).json({ ok: true, connected: false });
  }

  try {
    const accessToken =
      req.headers["x-tiktok-access-token"] ||
      cookies.tt_access_token ||
      process.env.TIKTOK_SANDBOX_ACCESS_TOKEN;

    if (!accessToken) {
      return res.status(401).json({
        error: "Missing TikTok access token",
        hint: "Klik Connect TikTok dulu sampai balik ke /api/tiktok/callback.",
      });
    }

    const fileSize = Number(body.fileSize);
    const caption = String(body.caption || "").trim();
    const contentType = String(body.contentType || "video/mp4");

    if (!fileSize || Number.isNaN(fileSize) || fileSize <= 0) {
      return res.status(400).json({
        error: "Invalid fileSize",
        hint: "Pilih file MP4 atau MOV terlebih dahulu.",
      });
    }

    if (!["video/mp4", "video/quicktime"].includes(contentType)) {
      return res.status(400).json({
        error: "Unsupported contentType",
        hint: "Gunakan file video/mp4 atau video/quicktime.",
      });
    }

    const { chunkSize, totalChunkCount } = computeChunkPlan(fileSize);

    const initResp = await fetch(TIKTOK_INBOX_INIT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        source_info: {
          source: "FILE_UPLOAD",
          video_size: fileSize,
          chunk_size: chunkSize,
          total_chunk_count: totalChunkCount,
        },
        post_info: {
          title: caption.slice(0, 150),
        },
      }),
    });

    const initData = await initResp.json().catch(() => ({}));
    const apiErrCode = initData?.error?.code;

    if (!initResp.ok || (apiErrCode && apiErrCode !== "ok")) {
      return res.status(initResp.status || 400).json({
        error: "TikTok inbox init failed",
        request_id: crypto.randomUUID(),
        details: initData,
      });
    }

    return res.status(200).json({
      ok: true,
      publish_id: initData.data?.publish_id || null,
      upload_url: initData.data?.upload_url || null,
      chunk_size: chunkSize,
      total_chunk_count: totalChunkCount,
    });
  } catch (err) {
    return res.status(500).json({
      error: "Upload init error",
      message: err?.message || "Unknown error",
    });
  }
}
