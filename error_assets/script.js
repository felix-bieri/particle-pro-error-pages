// © 2025 VIRATI AKIRANANDHAN REDDY
// https://github.com/ViratiAkiraNandhanReddy/404-particle-pro

const canvas = document.getElementById('canvas1');
const ctx = canvas.getContext('2d');

let particleArray = [];
let adjustX = 0;
let adjustY = 0;

// Mouse / touch
const mouse = { x: undefined, y: undefined, radius: 120 };

function updateMouseFromEvent(e) {
  // prefer clientX for consistent coords
  const cx = (e.touches && e.touches[0]) ? e.touches[0].clientX : e.clientX;
  const cy = (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY;
  mouse.x = cx;
  mouse.y = cy;
}

window.addEventListener('mousemove', updateMouseFromEvent, { passive: true });
window.addEventListener('touchmove', updateMouseFromEvent, { passive: true });
window.addEventListener('mouseleave', () => { mouse.x = undefined; mouse.y = undefined; });
window.addEventListener('touchend', () => { mouse.x = undefined; mouse.y = undefined; });

// --- ERROR CODE / MESSAGE FROM URL (?error=404) ---
const ERROR_INFO = {
  '400': { label: 'Bad Request', message: 'The server received an invalid request.' },
  '401': { label: 'Unauthorized', message: 'Access to the requested page is denied.' },
  '403': { label: 'Access Denied', message: 'Access to the requested page is denied.' },
  '404': { label: 'Page Not Found', message: 'The requested page could not be found but may be available again in the future.' },
  '405': { label: 'Method Not Allowed', message: 'The requested method is not allowed for this page.' },
  '413': { label: 'Payload Too Large', message: 'The requested payload is too large for this page.' },
  '429': { label: 'Too Many Requests', message: 'Too many requests. Please try again later.' },
  '500': { label: 'Internal Server Error', message: 'An internal server error occurred. Please try again later.' },
  '501': { label: 'Not Implemented', message: 'The requested feature is not implemented.' },
  '502': { label: 'Bad Gateway', message: 'The server was acting as a gateway or proxy and received an invalid response from the upstream server. Please try again later.' },
  '503': { label: 'Service Unavailable', message: 'The server is currently unavailable. Please try again later.' },
  '504': { label: 'Gateway Timeout', message: 'The server was acting as a gateway or proxy and did not receive a timely response from the upstream server. Please try again later.' }
};

const errorParam = new URLSearchParams(window.location.search).get('error');
// nginx error_page + SSI inject the code into data-error-code (the query
// string is not visible to the browser on internal redirects, so ?error=
// only applies when the page is linked to directly, e.g. local preview)
const serverCode = (document.body.dataset.errorCode || '').replace(/\D/g, '');
const activeCode = (errorParam || serverCode || '').trim();

const errorInfo = ERROR_INFO[activeCode];

if (activeCode) {
  document.body.dataset.errorCode = activeCode;
  document.title = errorInfo ? activeCode + ' | ' + errorInfo.label : activeCode;
}

const messageEl = document.querySelector('.ui-layer .message');
if (messageEl) messageEl.textContent = errorInfo ? errorInfo.message : 'The system has disintegrated.';

// --- STATUS PAGE BANNER (https://status.agoralabs.ch/) ---
const STATUS_PAGE_URL = 'https://status.agoralabs.ch/';
const STATUS_PAGE_SLUG = 'agoralabs';

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}

async function loadStatusBanner() {
  const code = parseInt(activeCode, 10);
  if (!(code >= 500 && code < 600)) return;

  const banner = document.getElementById('statusBanner');
  const link = document.getElementById('statusBannerLink');
  if (!banner || !link) return;

  let page, heartbeatData;
  try {
    const [pageRes, heartbeatRes] = await Promise.all([
      fetch(STATUS_PAGE_URL + 'api/status-page/' + STATUS_PAGE_SLUG),
      fetch(STATUS_PAGE_URL + 'api/status-page/heartbeat/' + STATUS_PAGE_SLUG)
    ]);
    if (!pageRes.ok || !heartbeatRes.ok) return;
    page = await pageRes.json();
    heartbeatData = await heartbeatRes.json();
  } catch (err) {
    // status page unreachable or blocked (e.g. CORS) - show no banner
    return;
  }

  const CHECK_SVG = '<svg viewBox="0 0 512 512" aria-hidden="true"><path fill="currentColor" d="M504 256c0 136.967-111.033 248-248 248S8 392.967 8 256 119.033 8 256 8s248 111.033 248 248zM227.314 387.314l184-184c6.248-6.248 6.248-16.379 0-22.627l-22.627-22.627c-6.248-6.249-16.379-6.249-22.628 0L216 308.118l-70.059-70.059c-6.248-6.248-16.379-6.248-22.628 0l-22.627 22.627c-6.248 6.248-6.248 16.379 0 22.627l104 104c6.249 6.249 16.379 6.249 22.628.001z"/></svg>';

  const maintenance = (page.maintenanceList || [])[0];
  const incident = (page.incidents || [])[0];
  let html = '';
  let state = '';

  if (maintenance) {
    // maintenance notice: never shown together with the operational banner
    state = 'maintenance';
    html = '<h4>' + escapeHtml(maintenance.title) + '</h4>';
    if (maintenance.description) {
      html += '<div class="status-banner-content">' + escapeHtml(maintenance.description) + '</div>';
    }
    const slot = (maintenance.timeslotList || [])[0];
    const fmt = (s) => s ? String(s).replace('T', ' ') : '';
    if (slot) {
      html += '<div class="timeslot">' + fmt(slot.startDate) + ' <span class="to">-</span> ' + fmt(slot.endDate) + '</div>';
    }
    html += '<div class="timeslot">UTC' + escapeHtml(maintenance.timezoneOffset || '') +
      ' <span>' + escapeHtml(maintenance.timezone || '') + '</span></div>';
  } else if (incident) {
    state = 'incident';
    html = '<h4>' + escapeHtml(incident.title) + '</h4>';
    if (incident.content) {
      html += '<div class="status-banner-content">' + escapeHtml(incident.content) + '</div>';
    }
  } else {
    // latest heartbeat per monitor: 0 = down, 1 = up
    const latest = Object.values(heartbeatData.heartbeatList || {})
      .map((list) => list && list[list.length - 1])
      .filter(Boolean);
    const down = latest.filter((h) => h.status === 0).length;
    if (latest.length === 0 || down === 0) {
      state = 'ok';
      html = CHECK_SVG + '<span>All Systems Operational</span>';
    } else if (down === latest.length) {
      state = 'down';
      html = 'Major Outage';
    } else {
      state = 'down';
      html = 'Degraded Service';
    }
  }

  link.innerHTML = html;
  banner.dataset.status = state;
  banner.hidden = false;
}

loadStatusBanner();

// --- THE PARTICLE CLASS ---
class Particle {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.size = 2; // CSS pixels
    this.baseX = x;
    this.baseY = y;
    this.density = (Math.random() * 25) + 5;
    // maximum distance this particle may stray from its base (keeps shape precise)
    this.maxOffset = 6 + Math.random() * 6; // px
    this.color = 'rgb(0, 132, 255)';
  }

  draw() {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  update() {
    if (typeof mouse.x === 'number' && typeof mouse.y === 'number') {
      let dx = mouse.x - this.x;
      let dy = mouse.y - this.y;
      let distance = Math.sqrt(dx * dx + dy * dy);
      if (distance === 0) distance = 0.001;
      if (distance < mouse.radius) {
        const force = (mouse.radius - distance) / mouse.radius;
        const directionX = (dx / distance) * force * this.density;
        const directionY = (dy / distance) * force * this.density;
        // push away but limit displacement so particle remains within glyph
        this.x -= directionX * 3;
        this.y -= directionY * 3;
        // clamp to maxOffset from base to keep the number precise
        const fromBaseX = this.x - this.baseX;
        const fromBaseY = this.y - this.baseY;
        const distFromBase = Math.sqrt(fromBaseX * fromBaseX + fromBaseY * fromBaseY) || 0.0001;
        if (distFromBase > this.maxOffset) {
          const k = this.maxOffset / distFromBase;
          this.x = this.baseX + fromBaseX * k;
          this.y = this.baseY + fromBaseY * k;
        }
        this.color = '#ffffff';
        return;
      }
    }

    // ease back to base (with a small snap if very close)
    this.x += (this.baseX - this.x) * 0.08;
    this.y += (this.baseY - this.y) * 0.08;
    // ensure we don't slowly drift outside the allowed radius
    const bx = this.x - this.baseX;
    const by = this.y - this.baseY;
    const dbb = Math.sqrt(bx * bx + by * by) || 0.0001;
    if (dbb > this.maxOffset) {
      const k2 = this.maxOffset / dbb;
      this.x = this.baseX + bx * k2;
      this.y = this.baseY + by * k2;
    }
    this.color = 'rgb(0, 132, 255)';
  }
}

// --- SCANNING TEXT TO CREATE PARTICLES ---
function init() {
  const errorCode = document.body.dataset.errorCode || 'Error';
  particleArray = [];

  // DPR aware setup: scale canvas internal pixels, but use CSS pixels for coordinates
  const DPR = Math.max(window.devicePixelRatio || 1, 1);
  canvas.width = Math.floor(window.innerWidth * DPR);
  canvas.height = Math.floor(window.innerHeight * DPR);
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);

  // Font scaled by viewport (CSS px). Use heavy weight for dense points
  const fontSize = Math.min(window.innerWidth / 4, 300);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'white';
  ctx.font = '900 ' + Math.floor(fontSize) + 'px Arial';
  ctx.textBaseline = 'middle';

  // measure text using CSS-space coordinates
  const metrics = ctx.measureText(errorCode);
  const textWidth = metrics.width;

  adjustX = (window.innerWidth / 2) - (textWidth / 2);
  adjustY = (window.innerHeight / 2);

  // draw text (this will be rendered to device pixels by the transform)
  ctx.fillText(errorCode, adjustX, adjustY);

  // read pixel data from full canvas (device pixels) but step based on DPR
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const densityCSS = 7;
  const step = Math.max(1, Math.floor(densityCSS * DPR));

  for (let y = 0; y < imgData.height; y += step) {
    for (let x = 0; x < imgData.width; x += step) {
      const alpha = imgData.data[(y * imgData.width + x) * 4 + 3];
      if (alpha > 128) {
        // convert device pixel coords back to CSS pixels for particle positions
        const posX = x / DPR;
        const posY = y / DPR;
        particleArray.push(new Particle(posX, posY));
      }
    }
  }
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  // draw particles
  for (let i = 0; i < particleArray.length; i++) {
    particleArray[i].draw();
    particleArray[i].update();
  }
  requestAnimationFrame(animate);
}

// initial run
init();
animate();

// Resize handling (debounced)
let resizeTimeout;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimeout);
  resizeTimeout = setTimeout(() => {
    init();
  }, 120);
});

// Reassemble button behavior
const reassembleBtn = document.getElementById('reassembleBtn');
if (reassembleBtn) {
  reassembleBtn.addEventListener('click', () => {
    // navigate back if possible, otherwise home
    if (window.history.length > 1) window.history.back();
    else window.location.href = '/';
  });
  reassembleBtn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') reassembleBtn.click();
  });
}

// keyboard: Escape to reassemble
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && reassembleBtn) reassembleBtn.click();
});