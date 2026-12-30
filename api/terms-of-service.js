export default function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Terms of Service - RikVerse</title>
</head>
<body style="font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;line-height:1.6;">
  <h1>Terms of Service — RikVerse</h1>
  <p>Last updated: December 30, 2026</p>
  <p>RikVerse provides template organization and draft video upload tools for TikTok via official OAuth 2.0 authorization. Users are responsible for copyright compliance, licensing, and suitability of all content submitted.</p>
  <p>Contact: <a href="mailto:sura75841@gmail.com">sura75841@gmail.com</a></p>
</body>
</html>`);
}
