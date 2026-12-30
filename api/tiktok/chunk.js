<!doctype html>
<html lang="id" class="dark">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>RikVerse TikTok Publisher</title>
  <style>
    :root {
      --bg: #0b0d12;
      --card: #131722;
      --line: #242b3d;
      --text: #eef2ff;
      --muted: #9aa5be;
      --accent: #22a7f0;
      --ok: #22c55e;
      --warn: #f59e0b;
      --err: #ef4444;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px 14px 48px;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
    }
    .wrap {
      max-width: 540px;
      margin: 0 auto;
      display: grid;
      gap: 16px;
    }
    .card {
      background: var(--card);
      border: 1px solid var(--line);
      border-radius: 18px;
      padding: 20px;
    }
    .badge {
      display: inline-block;
      font-size: 12px;
      color: #7dd3fc;
      background: rgba(34, 167, 240, 0.14);
      border: 1px solid rgba(34, 167, 240, 0.35);
      padding: 5px 10px;
      border-radius: 999px;
      margin-bottom: 12px;
    }
    h1, h2 { margin: 0 0 8px; font-size: 20px; }
    p { margin: 0 0 14px; color: var(--muted); font-size: 14px; line-height: 1.5; }
    label { display: block; font-size: 13px; color: var(--muted); margin: 12px 0 6px; }
    input[type="text"], select, input[type="file"] {
      width: 100%;
      padding: 11px 12px;
      border-radius: 11px;
      border: 1px solid var(--line);
      background: #0d1018;
      color: var(--text);
      font-size: 14px;
    }
    .hint {
      margin-top: 6px;
      font-size: 12px;
      color: var(--muted);
    }
    .hint.warn { color: var(--warn); }
    .row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
    a.btn-link { text-decoration: none; }
    button {
      border: 0;
      border-radius: 11px;
      padding: 11px 15px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-primary { background: var(--accent); color: #06131c; }
    .btn-ghost { background: #1c2233; color: var(--text); border: 1px solid var(--line); }
    .links { display: flex; gap: 14px; margin-top: 14px; font-size: 13px; }
    .links a { color: #38bdf8; text-decoration: none; }
    .status {
      margin-top: 12px;
      font-size: 13px;
      padding: 10px 12px;
      border-radius: 11px;
      background: #0d1018;
      border: 1px solid var(--line);
      white-space: pre-wrap;
      word-break: break-word;
    }
    .ok { color: var(--ok); }
    .warn { color: var(--warn); }
    .err { color: var(--err); }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="card">
      <div class="badge">RikVerse Creative Platform • Sandbox</div>
      <h1>RikVerse TikTok Publisher</h1>
      <p>Workspace uji coba OAuth 2.0 (Login Kit) dan alur unggah draf video ke TikTok (Content Posting API).</p>
      <div class="row">
        <a class="btn-link" href="/api/tiktok/auth">
          <button type="button" class="btn-primary">Connect TikTok</button>
        </a>
        <button type="button" class="btn-ghost" id="btnLogout">Putus Koneksi</button>
      </div>
      <div id="authStatus" class="status">Memeriksa status koneksi...</div>
      <div class="links">
        <a href="#terms">Terms of Service</a>
        <a href="#privacy">Privacy Policy</a>
      </div>
    </section>

    <section class="card">
      <h2>Draft Upload Preview</h2>
      <label for="captionInput">Judul / Caption</label>
      <input
        id="captionInput"
        type="text"
        placeholder="Contoh: Recap perjalanan 30 detik #travel"
        maxlength="150"
      />

      <label for="modeSelect">Mode Publikasi</label>
      <select id="modeSelect">
        <option value="inbox" selected>Kirim ke Draft / Inbox TikTok</option>
      </select>

      <label for="videoInput">File Video (MP4 / MOV)</label>
      <input id="videoInput" type="file" accept="video/mp4,video/quicktime" />
      <div id="fileHint" class="hint">Rekomendasi proxy Vercel: ≤ 4.5 MB agar tidak kena 413.</div>

      <div class="row">
        <button type="button" class="btn-primary" id="btnUpload">Upload Draft ke TikTok</button>
        <button type="button" class="btn-ghost" id="btnDirectPut">Direct PUT (Bypass Proxy)</button>
        <button type="button" class="btn-ghost" id="btnSim">Simulasikan Antrean</button>
      </div>
      <div id="uploadStatus" class="status">Belum ada antrean atau upload.</div>
    </section>

    <section class="card" id="terms">
      <h2>Terms of Service</h2>
      <p>
        RikVerse menyediakan alat bantu pengelolaan template dan persiapan unggah draf video ke TikTok
        melalui alur otorisasi resmi pengguna. Pengguna bertanggung jawab atas hak cipta dan kelayakan
        konten yang dikirimkan.
      </p>
      <h2 id="privacy">Privacy Policy</h2>
      <p>
        Token akses OAuth disimpan pada cookie server (<code>HttpOnly</code>) untuk kebutuhan permintaan
        API dan dapat dihapus kapan saja melalui tombol <strong>Putus Koneksi</strong>.
      </p>
    </section>
  </div>

  <script>
    const PROXY_SAFE_LIMIT = 4.5 * 1024 * 1024;

    const authStatus = document.getElementById("authStatus");
    const uploadStatus = document.getElementById("uploadStatus");
    const captionInput = document.getElementById("captionInput");
    const videoInput = document.getElementById("videoInput");
    const fileHint = document.getElementById("fileHint");
    const btnUpload = document.getElementById("btnUpload");
    const btnDirectPut = document.getElementById("btnDirectPut");
    const btnLogout = document.getElementById("btnLogout");
    const btnSim = document.getElementById("btnSim");

    function formatMB(bytes) {
      return (bytes / (1024 * 1024)).toFixed(2) + " MB";
    }

    videoInput.addEventListener("change", () => {
      const file = videoInput.files?.[0];
      if (!file) {
        fileHint.className = "hint";
        fileHint.textContent = "Rekomendasi proxy Vercel: ≤ 4.5 MB agar tidak kena 413.";
        return;
      }
      if (file.size > PROXY_SAFE_LIMIT) {
        fileHint.className = "hint warn";
        fileHint.textContent =
          "Ukuran " + formatMB(file.size) + " (> 4.5 MB): proxy Vercel berisiko 413. Akan otomatis coba Direct PUT jika 413.";
      } else {
        fileHint.className = "hint";
        fileHint.textContent = "Ukuran " + formatMB(file.size) + " (aman untuk proxy Vercel).";
      }
    });

    function cleanConnectedQuery() {
      const url = new URL(location.href);
      if (url.searchParams.has("tiktok") || url.searchParams.has("open_id")) {
        url.searchParams.delete("tiktok");
        url.searchParams.delete("open_id");
        history.replaceState({}, "", url.pathname + (url.search || ""));
      }
    }

    async function refreshSession() {
      const qs = new URLSearchParams(location.search);
      const openIdFromQuery = qs.get("open_id");
      const justConnected = qs.get("tiktok") === "connected";

      try {
        const res = await fetch("/api/tiktok/upload", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));

        if (data.connected) {
          authStatus.innerHTML =
            '<span class="ok">Terhubung</span> • open_id: ' +
            (data.open_id || openIdFromQuery || "-");
        } else if (justConnected) {
          authStatus.innerHTML =
            '<span class="ok">Login berhasil</span> • open_id: ' +
            (openIdFromQuery || "-");
        } else {
          authStatus.textContent = "Belum terhubung. Klik Connect TikTok.";
        }
      } catch (err) {
        authStatus.textContent = "Gagal memeriksa sesi: " + err.message;
      } finally {
        cleanConnectedQuery();
      }
    }

    btnLogout.addEventListener("click", async () => {
      btnLogout.disabled = true;
      try {
        await fetch("/api/tiktok/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" }),
        });
        await refreshSession();
      } finally {
        btnLogout.disabled = false;
      }
    });

    btnSim.addEventListener("click", () => {
      const file = videoInput.files?.[0];
      uploadStatus.textContent = JSON.stringify(
        {
          simulated: true,
          mode: "inbox_draft",
          caption: captionInput.value || "(kosong)",
          file: file
            ? { name: file.name, size: file.size, type: file.type || "video/mp4" }
            : null,
        },
        null,
        2
      );
    });

    async function putChunks(file, contentType, initData, forceDirect) {
      const { upload_url, chunk_size, total_chunk_count, publish_id } = initData;
      let useDirect = Boolean(forceDirect);

      for (let i = 0; i < total_chunk_count; i++) {
        const start = i * chunk_size;
        const end = i === total_chunk_count - 1 ? file.size : start + chunk_size;
        const chunk = file.slice(start, end);
        const rangeHeader = "bytes " + start + "-" + (end - 1) + "/" + file.size;

        uploadStatus.textContent =
          "2/3 Mengunggah chunk " +
          (i + 1) +
          "/" +
          total_chunk_count +
          (useDirect ? " (Direct PUT)..." : " (via Proxy)...");

        if (!useDirect) {
          const proxyRes = await fetch("/api/tiktok/chunk", {
            method: "PUT",
            headers: {
              "Content-Type": contentType,
              "Content-Range": rangeHeader,
              "x-upload-url": upload_url,
            },
            body: chunk,
          });

          if (proxyRes.status === 413) {
            useDirect = true;
            uploadStatus.innerHTML =
              '<span class="warn">Proxy kena 413 (file > 4.5 MB). Mencoba Direct PUT ke upload_url...</span>';
          } else if (!proxyRes.ok) {
            const proxyData = await proxyRes.json().catch(() => ({}));
            throw new Error(
              "Chunk " + (i + 1) + " gagal via proxy (" + proxyRes.status + "): " + JSON.stringify(proxyData)
            );
          } else {
            continue;
          }
        }

        const directRes = await fetch(upload_url, {
          method: "PUT",
          headers: {
            "Content-Type": contentType,
            "Content-Range": rangeHeader,
          },
          body: chunk,
        });

        if (!directRes.ok) {
          throw new Error(
            "Chunk " + (i + 1) + " gagal Direct PUT (" + directRes.status + " / CORS)"
          );
        }
      }

      uploadStatus.innerHTML =
        '<span class="ok">3/3 Draft terkirim ke Inbox TikTok!</span>\npublish_id: ' +
        (publish_id || "-");
    }

    async function runUpload(forceDirect) {
      const file = videoInput.files?.[0];
      if (!file) {
        uploadStatus.innerHTML = '<span class="err">Pilih file MP4 atau MOV dulu.</span>';
        return;
      }

      btnUpload.disabled = true;
      btnDirectPut.disabled = true;
      uploadStatus.textContent = "1/3 Menginisialisasi upload ke TikTok Inbox...";

      try {
        const contentType = file.type || "video/mp4";
        const initRes = await fetch("/api/tiktok/upload", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fileSize: file.size,
            contentType,
            caption: captionInput.value || "",
          }),
        });

        const initData = await initRes.json().catch(() => ({}));
        if (!initRes.ok || !initData.upload_url) {
          uploadStatus.innerHTML =
            '<span class="err">Init gagal:</span>\n' +
            JSON.stringify(initData, null, 2);
          return;
        }

        await putChunks(file, contentType, initData, forceDirect);
      } catch (err) {
        uploadStatus.innerHTML =
          '<span class="err">Error upload:</span> ' + err.message;
      } finally {
        btnUpload.disabled = false;
        btnDirectPut.disabled = false;
      }
    }

    btnUpload.addEventListener("click", () => runUpload(false));
    btnDirectPut.addEventListener("click", () => runUpload(true));

    refreshSession();
  </script>
</body>
</html>
