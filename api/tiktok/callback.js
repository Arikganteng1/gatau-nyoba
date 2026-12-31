const TIKTOK_TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/";
const DEFAULT_ORIGIN = "https://rikverse.my.id";
const DEFAULT_REDIRECT_URI = `${DEFAULT_ORIGIN}/api/tiktok/callback`;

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

function buildCookie(name, value, maxAgeSeconds) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Path=/",
  ];
  if (typeof maxAgeSeconds === "number") {
    parts.push(`Max-Age=${maxAgeSeconds}`);
  }
  return parts.join("; ");
}

function clearCookies(res, names) {
  const existing = res.getHeader("Set-Cookie");
  const list = Array.isArray(existing) ? existing : existing ? [String(existing)] : [];
  for (const name of names) {
    list.push(`${name}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0`);
  }
  res.setHeader("Set-Cookie", list);
}

function getBaseOrigin(req, redirectUri) {
  try {
    const parsed = new URL(redirectUri);
    if (parsed.protocol === "https:") {
      return parsed.origin;
    }
  } catch {
    // Abaikan jika redirectUri bukan URL penuh yang valid
  }

  const host = req.headers?.["x-forwarded-host"] || req.headers?.host;
  if (host) {
    return `https://${String(host).split(",")[0].trim()}`;
  }

  return DEFAULT_ORIGIN;
}

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { code, state, error, error_description } = req.query || {};

  if (error) {
    return res.status(400).json({
      error: "TikTok authorization denied",
      details: { error, error_description },
    });
  }

  if (!code) {
    return res.status(400).json({
      error: "Missing authorization code",
      hint: "Mulai login dari /api/tiktok/auth.",
    });
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  const redirectUri = process.env.TIKTOK_REDIRECT_URI || DEFAULT_REDIRECT_URI;

  if (!clientKey || !clientSecret) {
    return res.status(500).json({
      error: "Missing TikTok environment variables",
      hint: "Pastikan TIKTOK_CLIENT_KEY dan TIKTOK_CLIENT_SECRET sudah terpasang di Vercel.",
    });
  }

  const cookies = parseCookies(req);
  const savedState = cookies.tt_oauth_state;
  const codeVerifier = cookies.tt_code_verifier || cookies.tt_verifier;

  if (savedState && state && savedState !== state) {
    return res.status(400).json({
      error: "Invalid OAuth state",
      hint: "State tidak cocok. Ulangi login dari tombol Connect TikTok.",
    });
  }

  try {
    const params = new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      code: String(code),
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    });

    if (codeVerifier) {
      params.set("code_verifier", codeVerifier);
    }

    const tokenResp = await fetch(TIKTOK_TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Cache-Control": "no-cache",
      },
      body: params.toString(),
    });

    const tokenData = await tokenResp.json().catch(() => ({}));

    if (!tokenResp.ok || tokenData?.error || !tokenData?.access_token) {
      return res.status(tokenResp.status || 400).json({
        error: "Token exchange failed",
        details: tokenData,
      });
    }

    const setCookies = [
      buildCookie("tt_access_token", tokenData.access_token, tokenData.expires_in || 3600),
      buildCookie("tt_open_id", tokenData.open_id || "", 86400),
      "tt_oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
      "tt_code_verifier=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
      "tt_verifier=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0",
    ];

    if (tokenData.refresh_token) {
      setCookies.splice(
        1,
        0,
        buildCookie(
          "tt_refresh_token",
          tokenData.refresh_token,
          tokenData.refresh_expires_in || 86400 * 30
        )
      );
    }

    res.setHeader("Set-Cookie", setCookies);

    // Jika ingin melihat JSON mentah saat debug, buka /api/tiktok/callback?raw=1
    if (req.query?.raw === "1") {
      return res.status(200).json({
        ok: true,
        open_id: tokenData.open_id,
        expires_in: tokenData.expires_in,
        has_refresh_token: Boolean(tokenData.refresh_token),
      });
    }

    const baseOrigin = getBaseOrigin(req, redirectUri);
    res.writeHead(302, {
      Location: `${baseOrigin}/?tiktok=connected&open_id=${encodeURIComponent(tokenData.open_id || "")}`,
    });
    return res.end();
  } catch (err) {
    clearCookies(res, ["tt_oauth_state", "tt_code_verifier", "tt_verifier"]);
    return res.status(500).json({
      error: "Callback processing error",
      message: err?.message || "Unknown error",
    });
  }
}
