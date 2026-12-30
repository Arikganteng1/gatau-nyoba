export const config = {
  api: {
    bodyParser: false,
  },
};

async function readRawBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "PUT") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const uploadUrl = req.headers["x-upload-url"];
  const contentRange = req.headers["content-range"];
  const contentType = req.headers["content-type"] || "video/mp4";

  if (!uploadUrl || !contentRange) {
    return res.status(400).json({ error: "Missing x-upload-url or content-range" });
  }

  try {
    const buffer = await readRawBody(req);
    const resp = await fetch(uploadUrl, {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
        "Content-Range": contentRange,
        "Content-Length": String(buffer.length),
      },
      body: buffer,
    });

    const text = await resp.text().catch(() => "");
    if (!resp.ok) {
      return res.status(resp.status).json({
        error: "TikTok chunk PUT failed",
        details: text,
      });
    }

    return res.status(200).json({ ok: true, status: resp.status });
  } catch (err) {
    return res.status(500).json({ error: "Proxy chunk error", message: err.message });
  }
}
