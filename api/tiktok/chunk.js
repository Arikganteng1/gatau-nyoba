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

  const uploadUrl = String(req.headers["x-upload-url"] || "").trim();
  const contentRange = String(req.headers["content-range"] || "").trim();
  const contentType = String(req.headers["content-type"] || "video/mp4").trim();

  if (!uploadUrl || !contentRange) {
    return res.status(400).json({
      error: "Missing x-upload-url or content-range",
    });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(uploadUrl);
    if (!["https:", "http:"].includes(parsedUrl.protocol)) {
      return res.status(400).json({ error: "Invalid upload_url protocol" });
    }
  } catch {
    return res.status(400).json({ error: "Invalid upload_url format" });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 25000);

  try {
    const buffer = await readRawBody(req);
    if (!buffer.length) {
      return res.status(400).json({ error: "Empty chunk body" });
    }

    const resp = await fetch(parsedUrl.toString(), {
      method: "PUT",
      signal: controller.signal,
      headers: {
        "Content-Type": contentType,
        "Content-Range": contentRange,
        "Content-Length": String(buffer.length),
      },
      body: buffer,
    });

    const rawText = await resp.text().catch(() => "");
    let parsedBody = rawText;
    try {
      parsedBody = rawText ? JSON.parse(rawText) : { statusText: resp.statusText };
    } catch {
      // biarkan teks mentah
    }

    if (!resp.ok) {
      return res.status(resp.status || 502).json({
        error: "TikTok chunk PUT failed",
        upstream_status: resp.status,
        upstream_status_text: resp.statusText,
        details: parsedBody,
      });
    }

    return res.status(200).json({
      ok: true,
      upstream_status: resp.status,
      bytes_sent: buffer.length,
    });
  } catch (err) {
    return res.status(502).json({
      error: "Proxy chunk error",
      name: err?.name || "Error",
      message: err?.message || "Unknown upstream error",
    });
  } finally {
    clearTimeout(timeout);
  }
}
