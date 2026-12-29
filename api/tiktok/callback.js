export default async function handler(req, res) {
  const { code, state, error, error_description } = req.query;

  if (error) {
    return res.status(400).send(`TikTok OAuth error: ${error} (${error_description || ""})`);
  }
  if (!code) {
    return res.status(400).send("Missing authorization code");
  }

  const cookies = Object.fromEntries(
    (req.headers.cookie || "")
      .split(";")
      .map((v) => v.trim().split("="))
      .filter(([k]) => k)
  );

  if (!state || state !== cookies.tt_state) {
    return res.status(400).send("Invalid OAuth state");
  }

  const tokenRes = await fetch("https://open.tiktokapis.com/v2/oauth/token/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_key: process.env.TIKTOK_CLIENT_KEY,
      client_secret: process.env.TIKTOK_CLIENT_SECRET,
      code: String(code),
      grant_type: "authorization_code",
      redirect_uri: process.env.TIKTOK_REDIRECT_URI,
      code_verifier: cookies.tt_verifier || "",
    }),
  });

  const tokenData = await tokenRes.json();
  if (!tokenRes.ok || tokenData.error) {
    return res.status(400).json({ error: "Token exchange failed", details: tokenData });
  }

  // Untuk produksi: simpan access_token & refresh_token di database/server (mis. Supabase), jangan tampilkan ke publik
  return res.status(200).send(
    `Login TikTok berhasil untuk open_id: ${tokenData.open_id || "unknown"}. Refresh token diterima.`
  );
}
