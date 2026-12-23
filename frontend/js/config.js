// API base URL configuration for split hosting (GitHub Pages frontend + Render backend).
// Leave empty ("") for localhost and Render (same-origin relative /api/* requests).
// When hosting the frontend on GitHub Pages, paste your live Render service URL below
// (without a trailing slash).
(function () {
  const RENDER_BACKEND_URL = "https://ai-virtual-lab-60se.onrender.com";

  const host = window.location.hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1" || host === "";
  const isRender = host.endsWith(".onrender.com");

  const base =
    isLocal || isRender || !RENDER_BACKEND_URL
      ? ""
      : RENDER_BACKEND_URL.replace(/\/+$/, "");

  window.SIMUWEB_API_BASE = base;
  window.apiUrl = function (path) {
    return `${base}${path}`;
  };
})();
