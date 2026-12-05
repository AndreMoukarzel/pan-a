'use strict';

// Media Kit page for a single influencer (influencer.html?id=<slug>).
// Everything is drawn from data.js. Anything left empty there is simply not
// rendered: data is first normalised (numbers parsed, empty values dropped) and
// the render functions only draw what survived. Shared helpers (networkMeta,
// parseCount, formatCompact, animateCounter) live in js/pana.js.

// ─── SMALL HELPERS ────────────────────────────────────────────────────────────

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ESC_MAP[c]);
const safeUrl = url => (/^https?:\/\//i.test(String(url || '').trim()) ? String(url).trim() : '');

const AGE_ORDER = ['13-17', '18-24', '25-34', '35-44', '45-54', '55-64', '65+'];
const GEO_COLORS = ['#FEDA02', '#22D3EE', '#A78BFA', '#FB7185', '#34D399', '#FB923C', '#60A5FA'];

// 23.7, 23,7, "23,7%" and "23.7%" all mean the same thing. Empty → null.
function parsePercent(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

  const text = String(value).trim().replace('%', '').replace(',', '.').trim();
  if (!text) return null;

  const n = Number(text);
  if (!Number.isFinite(n) || n < 0 || n > 100) {
    console.warn(`data.js: porcentagem inválida "${value}" (use um número de 0 a 100, ex: 23,7)`);
    return null;
  }
  return n;
}

const formatPercent = n => String(Math.round(n * 10) / 10).replace('.', ',') + '%';

function ageSort([a], [b]) {
  const ia = AGE_ORDER.indexOf(a);
  const ib = AGE_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b);
}

// { "Brasil": "82,5", "Portugal": "" } → [["Brasil", 82.5]]  (empties and zeros dropped)
function percentEntries(obj) {
  if (!obj || typeof obj !== 'object') return [];
  return Object.entries(obj)
    .map(([label, value]) => [label.trim(), parsePercent(value)])
    .filter(([label, pct]) => label && pct !== null && pct > 0);
}

// "@handle" from the profile URL, used when data.js leaves `handle` empty.
function deriveHandle(key, url) {
  try {
    const segments = new URL(url).pathname.split('/').filter(Boolean);
    const at = segments.find(s => s.startsWith('@'));
    if (at) return at;
    if (!segments.length) return '';
    if (key === 'youtube') {
      if (['c', 'user'].includes(segments[0]) && segments[1]) return '@' + segments[1];
      return '';                                   // /channel/UCxxxx has no readable name
    }
    return '@' + segments[0];
  } catch {
    return '';
  }
}

// ─── NORMALISE data.js → model ────────────────────────────────────────────────

function normalizeNetwork(key, raw) {
  const meta = networkMeta[key];
  if (!meta || !raw || typeof raw !== 'object') return null;

  const url = safeUrl(raw.url);
  const net = {
    key,
    meta,
    url,
    handle: String(raw.handle || '').trim() || deriveHandle(key, url),
    followers:  parseCount(raw.followers),
    totalLikes: parseCount(raw.totalLikes),
    totalViews: parseCount(raw.totalViews),
    avgViews:   parseCount(raw.avgViews),
    gender: null,
    age: null,
    countries: null,
  };

  const male   = parsePercent(raw.gender && raw.gender.male);
  const female = parsePercent(raw.gender && raw.gender.female);
  if (male !== null || female !== null) net.gender = { male, female };

  const ageMale   = percentEntries(raw.age && raw.age.male).sort(ageSort);
  const ageFemale = percentEntries(raw.age && raw.age.female).sort(ageSort);
  if (ageMale.length || ageFemale.length) net.age = { male: ageMale, female: ageFemale };

  const countries = percentEntries(raw.countries);
  if (countries.length) {
    const sum = countries.reduce((acc, [, pct]) => acc + pct, 0);
    if (sum > 100.5) console.warn(`data.js: os países/regiões de ${key} somam ${sum.toFixed(1)}% (mais que 100%)`);
    if (sum < 99.5) countries.push(['Outros', 100 - sum, true]);   // `true` = grey "rest" slice
    net.countries = countries;
  }

  net.hasStats = [net.followers, net.totalLikes, net.totalViews, net.avgViews].some(v => v !== null);
  net.hasData = net.hasStats || !!(net.gender || net.age || net.countries);
  return net;
}

// ─── NORMALISE data.js videos → embeddable list ───────────────────────────────

// Turns a pasted video link into { platform, label, embedUrl, vertical, url }.
// YouTube (watch, youtu.be, shorts, live), TikTok (/@user/video/<id>) and
// Instagram (/p/, /reel/, /tv/). Returns null for anything we can't embed.
const YT_ID = /^[\w-]{11}$/;

function parseVideo(link) {
  const text = String(link ?? '').trim();
  if (!text) return null;                                  // empty slot: ignored silently

  const url = safeUrl(text);
  let parsed;
  try { parsed = new URL(url); } catch { parsed = null; }
  if (!parsed) {
    console.warn(`data.js: link de vídeo inválido "${text}" (cole o link completo, começando com https://)`);
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^(www|m)\./, '');
  const parts = parsed.pathname.split('/').filter(Boolean);

  // YouTube
  if (['youtube.com', 'youtube-nocookie.com', 'youtu.be'].includes(host)) {
    let id = '';
    let vertical = false;
    if (host === 'youtu.be') {
      id = parts[0] || '';
    } else if (parts[0] === 'watch') {
      id = parsed.searchParams.get('v') || '';
    } else if (['shorts', 'live', 'embed', 'v'].includes(parts[0])) {
      id = parts[1] || '';
      vertical = parts[0] === 'shorts';
    }
    if (YT_ID.test(id)) {
      return {
        platform: 'youtube', label: 'YouTube', vertical, url,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      };
    }
  }

  // TikTok — only the long link has the video id; vm.tiktok.com/xxxx short links can't be embedded.
  // Uses TikTok's player (the one its own oEmbed hands out): a plain 9:16 player, unlike the
  // older /embed/v2/ card, which wraps the video in a caption bar and often refuses to play inline.
  if (host === 'tiktok.com') {
    const at = parts.findIndex(p => p === 'video');
    const id = at !== -1 ? parts[at + 1] : (['embed', 'player'].includes(parts[0]) ? parts[parts.length - 1] : '');
    if (/^\d{8,25}$/.test(id || '')) {
      return {
        platform: 'tiktok', label: 'TikTok', vertical: true, url,
        embedUrl: `https://www.tiktok.com/player/v1/${id}?music_info=1&description=1`,
      };
    }
  }

  // Instagram — /p/<code>, /reel/<code>, /tv/<code>, optionally prefixed by /<user>/
  if (host === 'instagram.com') {
    const at = parts.findIndex(p => ['p', 'reel', 'reels', 'tv'].includes(p));
    const code = at !== -1 ? parts[at + 1] : '';
    if (/^[\w-]{5,}$/.test(code || '')) {
      const kind = parts[at] === 'reels' ? 'reel' : parts[at];
      return { platform: 'instagram', label: 'Instagram', vertical: true, url, embedUrl: `https://www.instagram.com/${kind}/${code}/embed/` };
    }
  }

  console.warn(`data.js: não consegui incorporar o vídeo "${text}" (aceitos: YouTube, TikTok e Instagram — use o link completo do vídeo, não o link encurtado)`);
  return null;
}

// Accepts a list (or a single link); drops empty/unreadable entries and repeats.
function normalizeVideos(raw) {
  const list = Array.isArray(raw) ? raw : (raw ? [raw] : []);
  const seen = new Set();
  return list.map(parseVideo).filter(v => {
    if (!v || seen.has(v.embedUrl)) return false;
    seen.add(v.embedUrl);
    return true;
  });
}

// ─── RENDER: HERO ─────────────────────────────────────────────────────────────

function renderHero(inf, nets, total) {
  const topics = (Array.isArray(inf.topics) ? inf.topics : [])
    .map(t => String(t).trim()).filter(Boolean);
  const location = String(inf.location || '').trim();
  const bio = String(inf.bio || '').trim();
  const pdfUrl = safeUrl(inf.mediaKitUrl);
  // Big photo → small photo → nothing. SVGs are placeholders, never a real photo.
  const candidate = inf.fullImage || inf.image;
  const bgImage = candidate && !/\.svg(\?|$)/i.test(candidate) ? candidate : '';

  const chips = nets.map(net => {
    const m = net.meta;
    const target = net.hasData ? `href="#${net.key}"` : `href="${esc(net.url)}" target="_blank" rel="noopener noreferrer"`;
    const strong = net.followers !== null ? formatCompact(net.followers) : m.label;
    const small = net.followers !== null ? m.followersUnit : 'ver perfil';
    return `
      <li>
        <a class="mk-chip" ${target}>
          <span class="mk-chip-icon mk-chip-icon--${m.css}"><i class="${m.icon}" aria-hidden="true"></i></span>
          <span class="mk-chip-text"><strong>${esc(strong)}</strong><small>${small}</small></span>
        </a>
      </li>`;
  }).join('');

  const networkCount = nets.filter(n => n.followers !== null).length;
  const totalCard = (total !== null || pdfUrl) ? `
      <aside class="mk-total shine-border" aria-label="Resumo de alcance">
        ${total !== null ? `
          <span class="mk-total-label">Seguidores no total</span>
          <strong class="mk-total-num" data-count="${total}">${formatCompact(total)}</strong>
          <span class="mk-total-sub">somando ${networkCount === 1 ? '1 rede' : networkCount + ' redes'}</span>
        ` : `<span class="mk-total-label">Midia Kit completo</span>`}
        ${pdfUrl ? `
          <a class="btn-cta mk-total-btn" href="${esc(pdfUrl)}" target="_blank" rel="noopener noreferrer">
            <i class="fa-solid fa-file-pdf" aria-hidden="true"></i> Midia Kit em PDF
          </a>` : ''}
      </aside>` : '';

  return `
    <div class="mk-wrap">
      <a class="mk-back" href="index.html#influenciadores">
        <i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Midia Kits
      </a>

      <section class="mk-hero${bgImage ? '' : ' mk-hero--noimage'}" aria-labelledby="mk-name">
        ${bgImage ? `<img class="mk-hero-bg" src="${esc(bgImage)}" alt=""
                          style="object-position:${esc(String(inf.imagePosition || '').trim() || '50% 25%')}">` : ''}
        <div class="mk-hero-shade" aria-hidden="true"></div>

        <div class="mk-hero-body">
          <div class="mk-hero-main">
            <img class="mk-avatar" src="${esc(inf.image)}" alt="Foto de ${esc(inf.name)}" width="136" height="136"
                 onerror="this.style.visibility='hidden'">
            <h1 class="mk-name" id="mk-name">${esc(inf.name)}</h1>

            ${location ? `<p class="mk-location"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> ${esc(location)}</p>` : ''}

            ${topics.length ? `
              <ul class="mk-topics" aria-label="Assuntos principais">
                ${topics.map(t => `<li>${esc(t)}</li>`).join('')}
              </ul>` : ''}

            ${bio ? `<div class="mk-bio"><h2>Bio</h2><p>${esc(bio)}</p></div>` : ''}

            ${chips ? `<ul class="mk-chips" aria-label="Redes sociais">${chips}</ul>` : ''}
          </div>
          ${totalCard}
        </div>
      </section>
    </div>`;
}

// ─── RENDER: ONE SECTION PER NETWORK ──────────────────────────────────────────

function renderStats(net) {
  const stats = [
    { label: net.meta.followersLabel,  value: net.followers,  icon: 'fa-user-group' },
    { label: 'Curtidas totais',        value: net.totalLikes, icon: 'fa-heart'      },
    { label: 'Visualizações totais',   value: net.totalViews, icon: 'fa-eye'        },
    { label: 'Média de visualizações', value: net.avgViews,   icon: 'fa-chart-line' },
  ].filter(s => s.value !== null);

  if (!stats.length) return '';

  return `
    <div class="mk-stats">
      ${stats.map((s, i) => `
        <div class="mk-stat shine-border" style="--shine-i:${i}">
          <div class="mk-stat-top">
            <span class="mk-stat-label">${s.label}</span>
            <i class="fa-solid ${s.icon} mk-stat-icon" aria-hidden="true"></i>
          </div>
          <strong class="mk-stat-num" data-count="${s.value}">${formatCompact(s.value)}</strong>
        </div>`).join('')}
    </div>`;
}

function barRow(label, pct, scaleMax, cls) {
  return `
    <div class="mk-bar-row">
      <span class="mk-bar-label">${esc(label)}</span>
      <span class="mk-bar"><span class="mk-bar-fill ${cls}" style="--w:${(pct / scaleMax * 100).toFixed(1)}%"></span></span>
      <span class="mk-bar-val">${formatPercent(pct)}</span>
    </div>`;
}

function renderAudience(net) {
  const { gender, age } = net;
  if (!gender && !age) return '';

  let genderHTML = '';
  if (gender) {
    genderHTML = `<div class="mk-gender">
      ${gender.male   !== null ? barRow('Masculino', gender.male,   100, 'mk-male')   : ''}
      ${gender.female !== null ? barRow('Feminino',  gender.female, 100, 'mk-female') : ''}
    </div>`;
  }

  let ageHTML = '';
  let callout = '';
  if (age) {
    const allValues = [...age.male, ...age.female].map(([, pct]) => pct);
    const scaleMax = Math.max(...allValues);
    const column = (title, icon, entries, cls) => entries.length ? `
      <div class="mk-age-col">
        <h4><i class="fa-solid ${icon}" aria-hidden="true"></i> ${title}</h4>
        ${entries.map(([range, pct]) => barRow(range, pct, scaleMax, cls)).join('')}
      </div>` : '';

    ageHTML = `<div class="mk-age">
      ${column('Homens',   'fa-mars',  age.male,   'mk-male')}
      ${column('Mulheres', 'fa-venus', age.female, 'mk-female')}
    </div>`;

    // Most engaged age range = the one with the biggest male + female total
    const totals = new Map();
    [...age.male, ...age.female].forEach(([range, pct]) => totals.set(range, (totals.get(range) || 0) + pct));
    const [topRange] = [...totals.entries()].sort((a, b) => b[1] - a[1])[0];
    callout = `<p class="mk-callout"><i class="fa-solid fa-bullseye" aria-hidden="true"></i>
      <span>Público mais engajado: <strong>${esc(topRange)} anos</strong></span></p>`;
  }

  return `
    <article class="mk-card mk-audience">
      <header class="mk-card-head">
        <div>
          <h3>Gênero e faixa etária</h3>
          <p>${age ? 'As faixas etárias que mais interagem com o conteúdo, separadas por gênero.' : 'Como o público se divide por gênero.'}</p>
        </div>
        <span class="mk-card-icon"><i class="fa-solid fa-people-group" aria-hidden="true"></i></span>
      </header>
      ${genderHTML}
      ${ageHTML}
      ${callout}
    </article>`;
}

function renderGeo(net) {
  if (!net.countries) return '';
  const entries = net.countries;
  const sum = entries.reduce((acc, [, pct]) => acc + pct, 0);
  const total = Math.max(sum, 100);                 // never stretch past a full circle

  // Donut drawn as stroked circle arcs (no chart library needed)
  const R = 74, C = 2 * Math.PI * R, GAP = entries.length > 1 ? 2 : 0;
  let offset = 0;
  const slices = entries.map(([, pct, isRest], i) => {
    const color = isRest ? 'rgba(255,255,255,.35)' : GEO_COLORS[i % GEO_COLORS.length];
    const length = Math.max(pct / total * C - GAP, 0.5);
    const arc = `<circle class="mk-slice" data-i="${i}" cx="100" cy="100" r="${R}" fill="none"
        stroke="${color}" stroke-width="34" stroke-dasharray="${length.toFixed(2)} ${(C - length).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 100 100)"></circle>`;
    offset += pct / total * C;
    return arc;
  }).join('');

  const legend = entries.map(([name, pct, isRest], i) => `
    <li class="mk-legend-item" data-i="${i}">
      <span class="mk-dot" style="background:${isRest ? 'rgba(255,255,255,.35)' : GEO_COLORS[i % GEO_COLORS.length]}"></span>
      <span class="mk-legend-name">${esc(name)}</span>
      <span class="mk-legend-pct" data-name="${esc(name)}" data-pct="${esc(formatPercent(pct))}">${formatPercent(pct)}</span>
    </li>`).join('');

  const summary = entries.map(([name, pct]) => `${name} ${formatPercent(pct)}`).join(', ');

  return `
    <article class="mk-card mk-geo">
      <header class="mk-card-head">
        <div>
          <h3>Países e regiões</h3>
          <p>De onde vem o público que acompanha o conteúdo.</p>
        </div>
        <span class="mk-card-icon"><i class="fa-solid fa-earth-americas" aria-hidden="true"></i></span>
      </header>
      <div class="mk-geo-body">
        <div class="mk-donut" role="img" aria-label="Distribuição por país ou região: ${esc(summary)}">
          <svg viewBox="0 0 200 200" aria-hidden="true">${slices}</svg>
          <div class="mk-donut-center" aria-hidden="true">
            <strong>${formatPercent(entries[0][1])}</strong>
            <span>${esc(entries[0][0])}</span>
          </div>
        </div>
        <ul class="mk-legend">${legend}</ul>
      </div>
    </article>`;
}

// The influencer's name and photo are already in the hero, so a network section
// only adds its @handle, and only when it tells the reader something new: another
// network has a handle and none of the others uses this same one. Someone who is
// @ana.flicker everywhere gets no handle line at all.
const handleKey = handle => String(handle || '').trim().replace(/^@/, '').toLowerCase();

function markDistinctHandles(nets) {
  nets.forEach(net => {
    const mine = handleKey(net.handle);
    const others = nets.filter(o => o !== net && handleKey(o.handle));
    net.showHandle = !!mine && others.length > 0 && !others.some(o => handleKey(o.handle) === mine);
  });
}

function renderNetwork(net) {
  const m = net.meta;
  const split = renderAudience(net) + renderGeo(net);

  return `
    <section class="mk-net mk-net--${m.css}" id="${net.key}" aria-labelledby="${net.key}-title">
      <div class="mk-net-inner">
        <header class="mk-net-head">
          <h2 id="${net.key}-title">
            <span class="mk-net-badge"><i class="${m.icon}" aria-hidden="true"></i></span>
            ${m.label} <small>Visão geral</small>
            ${net.url ? `<a class="mk-net-link" href="${esc(net.url)}" target="_blank" rel="noopener noreferrer"
                            aria-label="Abrir perfil no ${m.label}"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i></a>` : ''}
          </h2>
        </header>
        ${net.showHandle ? `<p class="mk-net-handle">${esc(net.handle)}</p>` : ''}
        ${renderStats(net)}
        ${split ? `<div class="mk-split">${split}</div>` : ''}
      </div>
    </section>`;
}

// ─── RENDER: VIDEOS (bottom of the page) ──────────────────────────────────────

function renderVideos(videos, inf) {
  if (!videos.length) return '';

  const items = videos.map(v => `
    <li class="mk-video mk-video--${v.platform} ${v.vertical ? 'mk-video--vertical' : 'mk-video--wide'}">
      <iframe src="${esc(v.embedUrl)}" loading="lazy"
              title="Vídeo do ${v.label} de ${esc(inf.name)}"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              referrerpolicy="strict-origin-when-cross-origin"></iframe>
      <a class="mk-video-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">
        <i class="${networkMeta[v.platform].icon}" aria-hidden="true"></i> Assistir no ${v.label}
      </a>
    </li>`).join('');

  return `
    <section class="mk-videos" id="videos" aria-labelledby="videos-title">
      <div class="mk-videos-inner">
        <h2 id="videos-title">
          <span class="mk-videos-badge"><i class="fa-solid fa-circle-play" aria-hidden="true"></i></span>
          Vídeos <small>em destaque</small>
        </h2>
        <ul class="mk-video-grid">${items}</ul>
      </div>
    </section>`;
}

// ─── INTERACTIONS ─────────────────────────────────────────────────────────────

// A hero photo that is too small to look sharp at full width becomes a soft,
// blurred colour wash instead (the round avatar still shows the real photo).
function initHeroImage() {
  const hero = document.querySelector('.mk-hero');
  const bg = hero && hero.querySelector('.mk-hero-bg');
  if (!bg) return;

  const check = () => { if (bg.naturalWidth && bg.naturalWidth < 1000) hero.classList.add('mk-hero--lowres'); };
  if (bg.complete) check(); else bg.addEventListener('load', check);
  bg.addEventListener('error', () => { bg.remove(); hero.classList.add('mk-hero--noimage'); });
}

function initDonuts() {
  document.querySelectorAll('.mk-geo').forEach(card => {
    const center = card.querySelector('.mk-donut-center');
    const items = [...card.querySelectorAll('.mk-legend-item')];
    const slices = [...card.querySelectorAll('.mk-slice')];
    const info = items.map(li => li.querySelector('.mk-legend-pct').dataset);

    const show = i => {
      slices.forEach((s, n) => s.classList.toggle('is-active', n === i));
      items.forEach((li, n) => li.classList.toggle('is-active', n === i));
      center.querySelector('strong').textContent = info[i].pct;
      center.querySelector('span').textContent = info[i].name;
    };

    [...items, ...slices].forEach(el => {
      const i = Number(el.dataset.i);
      el.addEventListener('mouseenter', () => show(i));
      el.addEventListener('mouseleave', () => show(0));
    });
    show(0);
  });
}

// Bars grow the first time their card scrolls into view (CSS: .is-in .mk-bar-fill)
function initReveal() {
  const cards = [...document.querySelectorAll('.mk-card')];
  if (!('IntersectionObserver' in window)) {
    cards.forEach(card => card.classList.add('is-in'));
    return;
  }
  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.25 });
  cards.forEach(card => observer.observe(card));
}

// Big numbers count up the first time they scroll into view
function initCountUp() {
  const targets = [...document.querySelectorAll('[data-count]')];
  if (!targets.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;

  targets.forEach(el => { el.textContent = formatCompact(0); });

  const observer = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target, Number(entry.target.dataset.count), 1400, formatCompact);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.4 });

  targets.forEach(el => observer.observe(el));
}

// Instagram draws its own card (header + media + likes/comment bar) and its height
// depends on the post and the width, so a fixed ratio always leaves blank space or a
// scrollbar. The embed reports its real height to the page ({type:'MEASURE'}); the
// CSS ratio is only the first guess until that message arrives.
function initVideos() {
  if (!document.querySelector('.mk-video')) return;

  if (location.protocol === 'file:') {
    console.warn('Vídeos incorporados não tocam quando a página é aberta direto do disco (file://): ' +
      'o YouTube mostra "Erro 153" e o Instagram não inicia. Abra por um servidor (ex.: "py -m http.server") ou pelo site publicado.');
  }

  const frames = [...document.querySelectorAll('.mk-video--instagram iframe')];
  if (!frames.length) return;

  window.addEventListener('message', event => {
    if (event.origin !== 'https://www.instagram.com') return;
    let msg = event.data;
    if (typeof msg === 'string') { try { msg = JSON.parse(msg); } catch { return; } }
    const height = msg && msg.type === 'MEASURE' && msg.details ? Number(msg.details.height) : 0;
    if (!(height > 300)) return;                         // the early "loading" skeleton reports ~226
    const frame = frames.find(f => f.contentWindow === event.source);
    if (frame) { frame.style.aspectRatio = 'auto'; frame.style.height = Math.ceil(height) + 'px'; }
  });
}

// ─── INIT ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const id = new URLSearchParams(window.location.search).get('id');
  const inf = id && influencers.find(i => i.slug === id);

  if (!inf) {
    window.location.replace('index.html');
    return;
  }

  document.title = `${inf.name} — Midia Kit | Pan-A`;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', inf.bio || `Midia Kit de ${inf.name} — Pan-A`);

  const nets = Object.entries(inf.networks || {})
    .map(([key, raw]) => normalizeNetwork(key, raw))
    .filter(net => net && (net.hasData || net.url));

  markDistinctHandles(nets);

  const followerCounts = nets.map(n => n.followers).filter(v => v !== null);
  const total = followerCounts.length ? followerCounts.reduce((a, b) => a + b, 0) : null;

  document.getElementById('mk-page').innerHTML =
    renderHero(inf, nets, total) +
    nets.filter(n => n.hasData).map(renderNetwork).join('') +
    renderVideos(normalizeVideos(inf.videos), inf);

  initHeroImage();
  initDonuts();
  initReveal();
  initCountUp();
  initVideos();
});
