import crypto from "crypto";

export default function handler(req, res) {
  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const redirectUri = process.env.TIKTOK_REDIRECT_URI;

  if (!clientKey || !redirectUri) {
    return res.status(500).json({ error: "Missing TikTok env variables" });
  }

  const state = crypto.randomBytes(16).toString("hex");
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto
    .createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  res.setHeader("Set-Cookie", [
    `tt_state=${state}; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=600`,
    `tt_verifier=${codeVerifier}; HttpOnly; Secure; Path=/; SameSite=Lax; Max-Age=600`,
  ]);

  const params = new URLSearchParams({
    client_key: clientKey,
    response_type: "code",
    scope: "user.info.basic,video.upload",
    redirect_uri: redirectUri,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  res.redirect(302, `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`);
}
