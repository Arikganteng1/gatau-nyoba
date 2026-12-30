import { getConfig, parseCookies, verifyPayload } from "./_lib.js";

const INIT_INBOX_URL = "https://open.tiktokapis.com/v2/post/publish/inbox/video/init/";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { cookieSecret } = getConfig();
    const cookies = parseCookies(req);
    const session = verifyPayload(cookies.rv_tt_session, cookieSecret);

    if (!session?.access_token) {
      return res.status(401).json({ error: "TikTok belum terhubung" });
    }

    // Frontend kirim base64/buffer kecil atau URL video yang sudah di-host sementara
    const { videoUrl, videoSize } = req.body || {};
    if (!videoUrl || !videoSize) {
      return res.status(400).json({ error: "Butuh videoUrl dan videoSize" });
    }

    // 1. Inisialisasi upload ke TikTok Inbox (Draft)
    const initRes = await fetch(INIT_INBOX_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
        "Content-Type": "application/json; charset=UTF-8",
      },
      body: JSON.stringify({
        source_info: {
          source: "FILE_UPLOAD",
          video_size: Number(videoSize),
          chunk_size: Number(videoSize),
          total_chunk_count: 1,
        },
      }),
    });

    const initJson = await initRes.json();
    if (!initRes.ok || !initJson?.data?.upload_url) {
      return res.status(400).json({
        error: "Gagal init upload TikTok",
        detail: initJson,
      });
    }

    // 2. Ambil bytes video dari URL sumber lalu kirim PUT ke upload_url TikTok
    const videoRes = await fetch(videoUrl);
    if (!videoRes.ok) {
      return res.status(400).json({ error: "Gagal mengambil file video sumber" });
    }
    const videoBuffer = Buffer.from(await videoRes.arrayBuffer());

    const putRes = await fetch(initJson.data.upload_url, {
      method: "PUT",
      headers: {
        "Content-Type": "video/mp4",
        "Content-Length": String(videoBuffer.length),
        "Content-Range": `bytes 0-${videoBuffer.length - 1}/${videoBuffer.length}`,
      },
      body: videoBuffer,
    });

    if (!putRes.ok) {
      const errText = await putRes.text();
      return res.status(400).json({ error: "Gagal upload chunk video", detail: errText });
    }

    return res.status(200).json({
      ok: true,
      publish_id: initJson.data.publish_id,
      mode: "inbox_draft",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
