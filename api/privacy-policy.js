export default function handler(req, res) {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(`<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>Privacy Policy - RikVerse</title>
</head>
<body style="font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:0 16px;line-height:1.6;">
  <h1>Privacy Policy — RikVerse</h1>
  <p>Last updated: December 30, 2026</p>
  <p>RikVerse stores OAuth access tokens and <code>open_id</code> in server-side <code>HttpOnly</code> cookies solely to authenticate API requests and display session status. Uploaded video files are not permanently stored on the application server.</p>
  <p>Users may revoke access at any time via <strong>Putus Koneksi</strong> inside the app or through TikTok account settings. Contact: <a href="mailto:sura75841@gmail.com">sura75841@gmail.com</a></p>
</body>
</html>`);
}
