<div align="center">
  <h1>particle-pro-error-pages</h1>
  <p><em>A single interactive particle error page for any HTTP error code, with a live status banner.</em></p>
</div>

---

## Why

Instead of maintaining one HTML file per error code, this is **one page**: `index.html` renders the error code, title and message from the URL query string, e.g.:

```
/?error=404
```

The code is built from **hundreds of canvas particles** that:

- React to mouse & touch movement
- Disintegrate on interaction
- Smoothly reassemble into the original shape
- Run entirely on **vanilla JavaScript**, zero dependencies

On top of that, the page shows a **live status banner** from an [Uptime Kuma](https://github.com/louislam/uptime-kuma) status page: either "All Systems Operational" or a maintenance/incident/outage notice — never both — linking to the status page.

---

## Usage

Serve `index.html` and `error_assets/` from the **root** of your host, then link your error pages to it:

```
https://your-site.example/?error=503
```

Asset paths in `index.html` are absolute (`/error_assets/...`). This is deliberate: the page is served under whatever path triggered the error, so relative paths would break. It also means the site must live at the domain root.

| Input | Result |
| --- | --- |
| `?error=404` (known code) | Particles form `404`, matching title + message |
| `?error=418` (unknown code) | Particles form `418`, generic message |
| no parameter | Particles form `Error`, generic message |

Supported codes and their texts live in the `ERROR_INFO` map in `error_assets/script.js`:

`400`, `401`, `403`, `404`, `405`, `413`, `429`, `500`, `501`, `502`, `503`, `504`

---

## Status banner

The banner at the top is fetched from a public Uptime Kuma status page (configured in `error_assets/script.js`):

```js
const STATUS_PAGE_URL = 'https://status.agoralabs.ch/';
const STATUS_PAGE_SLUG = 'agoralabs';
```

It reads `/api/status-page/:slug` (incidents, maintenance) and `/api/status-page/heartbeat/:slug` (up/down state) and shows exactly one variant:

| State | Banner |
| --- | --- |
| All monitors up | green "All Systems Operational" |
| Active maintenance | blue notice with title and time slot |
| Active incident | red notice with title and content |
| Monitors down | red "Major Outage" / "Degraded Service" |

If the status page is unreachable, the banner simply stays hidden — the error page itself is unaffected.

### CORS requirement (production)

The page fetches the status API cross-origin, so your reverse proxy must send:

```nginx
location /api/status-page/ {
    add_header Access-Control-Allow-Origin "*" always;
    # ...your existing proxy_pass
}
```

Without this header, browsers block the request and the banner stays hidden.

---

## Run locally

**With banner (recommended):** the bundled dev server serves the page and proxies `/api/*` to the status page, so no CORS headers are needed:

```bash
python3 dev-server.py
# open http://localhost:8000/?error=404
```

**Without the banner:** any static file server started from the repository root works, since the assets are loaded from `/error_assets/...`:

```bash
python3 -m http.server 8000
```

Opening `index.html` directly via `file://` does **not** work (absolute asset paths), so use one of the servers above. The status banner additionally needs a served origin.

---

## Customization

All in `error_assets/`:

**Colors** — accent color (button, banner hover) and background in `styles.css`:

```css
:root {
  --bg: #18171d;
  --accent: 0, 132, 255
}
```

The particle color is set separately in `script.js`:

```js
this.color = 'rgb(0, 132, 255)';
```

**Error texts** — edit the `ERROR_INFO` map in `script.js`.

**Particle density** — `const densityCSS = 7;` in `script.js` (lower = denser).

**Interaction radius** — `const mouse = { radius: 120 };` in `script.js`.

---

## Keyboard support

- `Enter` / `Space` — trigger the Return button
- `Escape` — return (same as the button)

---

## Credits & License

Based on [404-particle-pro](https://github.com/ViratiAkiraNandhanReddy/404-particle-pro) by [ViratiAkiraNandhanReddy](https://github.com/ViratiAkiraNandhanReddy), MIT License — see [LICENSE](LICENSE).
