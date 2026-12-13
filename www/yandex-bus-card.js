// ============================================================================
// Yandex Bus Arkhangelsk вЂ” frontend-РєР°СЂС‚РѕС‡РєРё
// РњРёРЅРёРјР°Р»РёСЃС‚РёС‡РЅС‹Р№ "liquid glass" СЃС‚РёР»СЊ: РєР°СЂС‚РѕС‡РєР° СЃР°РјР° РїРѕРґСЃС‚СЂР°РёРІР°РµС‚СЃСЏ РїРѕРґ С‚РµРјСѓ
// Home Assistant (С‚С‘РјРЅСѓСЋ Рё СЃРІРµС‚Р»СѓСЋ) С‡РµСЂРµР· СЃРёСЃС‚РµРјРЅС‹Рµ CSS-РїРµСЂРµРјРµРЅРЅС‹Рµ С‚РµРј.
//
// Р­Р»РµРјРµРЅС‚С‹:
//   yandex-bus-card          вЂ” РѕСЃРЅРѕРІРЅР°СЏ РєР°СЂС‚РѕС‡РєР° (С‚Р°Р±Р»Рѕ РѕСЃС‚Р°РЅРѕРІРєРё)
//   yandex-bus-pylon-card    вЂ” Р»С‘РіРєРёР№ РІР°СЂРёР°РЅС‚ РІ СЃС‚РёР»Рµ СѓР»РёС‡РЅРѕР№ СЃС‚РµР»С‹
//   yandex-bus-card-editor   вЂ” РѕР±С‰РёР№ СЂРµРґР°РєС‚РѕСЂ РєРѕРЅС„РёРіСѓСЂР°С†РёРё
// ============================================================================

// ---------------------------------------------------------------------------
// РћР±С‰РёРµ СѓС‚РёР»РёС‚С‹
// ---------------------------------------------------------------------------

// Р‘РµР·РѕРїР°СЃРЅРѕРµ СЌРєСЂР°РЅРёСЂРѕРІР°РЅРёРµ HTML-СЃРёРјРІРѕР»РѕРІ РґР»СЏ Р·Р°С‰РёС‚С‹ РѕС‚ XSS.
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// РџСЂРѕРІРµСЂРєР° РІР°Р»РёРґРЅРѕСЃС‚Рё С†РІРµС‚Р° (#rgb, #rrggbb, #rrggbbaa) РґР»СЏ Р±РµР·РѕРїР°СЃРЅРѕР№ РІСЃС‚Р°РІРєРё РІ СЃС‚РёР»Рё.
function safeColor(c) {
  if (typeof c === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(c.trim())) {
    return c.trim();
  }
  return '#4f9cf9';
}

// Р‘РµР·РѕРїР°СЃРЅС‹Р№ URL РґР»СЏ CSS background-image (Р·Р°С‰РёС‚Р° РѕС‚ РІС‹С…РѕРґР° РёР· РєР°РІС‹С‡РµРє Рё injection).
function safeCssUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const clean = encodeURI(url).replace(/'/g, '%27').replace(/"/g, '%22');
  if (/^(https?:\/\/|\/)/i.test(clean)) {
    return clean;
  }
  return '';
}

// РњРёРЅСѓС‚ РґРѕ Р±Р»РёР¶Р°Р№С€РµРіРѕ РІСЂРµРјРµРЅРё "HH:MM" (СЃ СѓС‡С‘С‚РѕРј РїРµСЂРµС…РѕРґР° С‡РµСЂРµР· РїРѕР»РЅРѕС‡СЊ).
function ybMinutesUntil(timeStr) {
  if (!timeStr || !String(timeStr).includes(':')) return 0;
  const [h, m] = String(timeStr).split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  const now = new Date();
  let diff = (h * 60 + m) - (now.getHours() * 60 + now.getMinutes());
  if (diff < 0) diff += 1440;
  return diff;
}

// РђРєРєСѓСЂР°С‚РЅРѕРµ СЃРєР»РѕРЅРµРЅРёРµ: 1 РѕСЃС‚Р°РЅРѕРІРєР°, 2 РѕСЃС‚Р°РЅРѕРІРєРё, 5 РѕСЃС‚Р°РЅРѕРІРѕРє.
function ybPluralize(count, one, few, many) {
  const n = Math.abs(count) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return many;
  if (n1 === 1) return one;
  if (n1 >= 2 && n1 <= 4) return few;
  return many;
}

// РЎС‚Р°С‚СѓСЃ РјР°СЂС€СЂСѓС‚Р° РїРѕ РІСЂРµРјРµРЅРё РїСЂРёР±С‹С‚РёСЏ.
function ybRouteStatus(r, minsLeft, nextTime) {
  if (minsLeft >= 45) {
    const isMorning = Number.isInteger(nextTime) || String(nextTime).includes(':');
    let label = 'РџРµСЂРІС‹Р№ СЂРµР№СЃ';
    if (nextTime && String(nextTime).includes(':')) {
      const h = parseInt(String(nextTime).split(':')[0], 10);
      label = (h >= 4 && h <= 11) ? 'РџРµСЂРІС‹Р№ СЂРµР№СЃ' : 'РЎР»РµРґСѓСЋС‰РёР№ СЂРµР№СЃ';
    }
    if (!isMorning) label = 'РЎР»РµРґСѓСЋС‰РёР№ СЂРµР№СЃ';
    return {
      far: true,
      time: nextTime,
      note: label,
      stopsText: label,
    };
  }

  // РћС†РµРЅРєР° С‡РёСЃР»Р° РѕСЃС‚Р°РЅРѕРІРѕРє РґРѕ Р°РІС‚РѕР±СѓСЃР° РїРѕ РІСЂРµРјРµРЅРё РїСЂРёР±С‹С‚РёСЏ
  // (РЇРЅРґРµРєСЃ РЅРµ РѕС‚РґР°С‘С‚ СЂРµР°Р»СЊРЅРѕРµ С‡РёСЃР»Рѕ РѕСЃС‚Р°РЅРѕРІРѕРє РІ Р·Р°РєСЂС‹С‚С‹С… РґР°РЅРЅС‹С…).
  let stops = minsLeft <= 1 ? 1 : Math.max(1, Math.round(minsLeft / 2.5));
  stops = Number.isFinite(stops) ? stops : 1;

  return {
    far: false,
    time: minsLeft <= 0 ? 'СЃРµР№С‡Р°СЃ' : `${minsLeft} РјРёРЅ`,
    note: `${stops} ${ybPluralize(stops, 'РѕСЃС‚Р°РЅРѕРІРєР°', 'РѕСЃС‚Р°РЅРѕРІРєРё', 'РѕСЃС‚Р°РЅРѕРІРѕРє')}`,
    stopsText: `${stops} ${ybPluralize(stops, 'РѕСЃС‚Р°РЅРѕРІРєР°', 'РѕСЃС‚Р°РЅРѕРІРєРё', 'РѕСЃС‚Р°РЅРѕРІРѕРє')}`,
  };
}

// РњСЏРіРєР°СЏ РїР°Р»РёС‚СЂР° Р°РєС†РµРЅС‚РѕРІ, С‡РёС‚Р°РµРјР°СЏ Рё РЅР° С‚С‘РјРЅРѕРј, Рё РЅР° СЃРІРµС‚Р»РѕРј С„РѕРЅРµ.
const YB_ROUTE_COLORS = [
  '#3b82f6', // СЃРёРЅРёР№
  '#0e9488', // Р±РёСЂСЋР·РѕРІС‹Р№
  '#e5732a', // С‚С‘РїР»С‹Р№ РѕСЂР°РЅР¶РµРІС‹Р№
  '#8b5cf6', // С„РёРѕР»РµС‚РѕРІС‹Р№
  '#e14b6a', // СЂРѕР·РѕРІРѕ-РєСЂР°СЃРЅС‹Р№
  '#65a30d', // Р·РµР»С‘РЅС‹Р№
];

// РљР»Р°СЃСЃ РѕР±С‰РёС… СЃС‚РёР»РµР№, РѕРґРёРЅР°РєРѕРІС‹С… РґР»СЏ РѕР±РµРёС… РєР°СЂС‚РѕС‡РµРє.
const YB_COMMON_STYLE = `
  :host { display: block; }
  .yb-root {
    font-family: var(--primary-font-family, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
    background: var(--ha-card-background, var(--card-background-color, rgba(20, 24, 33, 0.6)));
    color: var(--primary-text-color, var(--text-primary-color, #e6e9ef));
    border-radius: var(--ha-card-border-radius, 16px);
    border: 1px solid var(--hairline-color, var(--divider-color, rgba(128, 128, 160, 0.2)));
    box-shadow: var(--ha-card-box-shadow, none);
    box-sizing: border-box;
    overflow: hidden;
  }
  .yb-card {
    padding: 14px 16px;
  }
  .yb-card.slim { padding: 10px 14px; }
  /* РЁР°РїРєР° СЃ С„РѕС‚Рѕ РјРµСЃС‚Р° (РїРµР№Р·Р°Р¶ СЂР°Р№РѕРЅР°/РіРѕСЂРѕРґР°) */
  .yb-hero {
    position: relative;
    margin: -14px -16px 12px;
    padding: 14px 16px 34px;
    background-color: #1c2434;
    background-size: cover;
    background-position: center;
    filter: saturate(0.9);
  }
  .yb-hero-grad { background: linear-gradient(180deg, #313c52, #1c2434); }
  .yb-hero-shade {
    position: absolute; inset: 0;
    background: linear-gradient(180deg, rgba(10,12,18,0.10), rgba(10,12,18,0.45) 55%, rgba(10,12,18,0.86));
    pointer-events: none;
  }
  .yb-hero .yb-header, .yb-hero .yb-stop-title, .yb-hero .yb-clock {
    position: relative; z-index: 1;
  }
  .yb-hero .yb-stop-title { color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.4); }
  .yb-hero .yb-stop-title ha-icon { color: rgba(255,255,255,0.8); }
  .yb-hero .yb-clock { color: rgba(255,255,255,0.9); }
  .yb-hero-label {
    position: absolute; left: 16px; bottom: 10px; z-index: 1;
    font-size: 11px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase;
    color: rgba(255,255,255,0.92);
    text-shadow: 0 1px 2px rgba(0,0,0,0.5);
    display: inline-flex; align-items: center; gap: 5px;
    max-width: calc(100% - 32px);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .yb-hero-label::before {
    content: "";
    width: 6px; height: 6px; border-radius: 50%; flex: none;
    background: var(--state-icon-color, var(--primary-color, #4f9cf9));
    box-shadow: 0 0 6px var(--state-icon-color, #4f9cf9);
  }
  .yb-header, .yb-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }
  .yb-stop-title {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 15px;
    line-height: 1.2;
    font-weight: 700;
    color: var(--primary-text-color, #e6e9ef);
    letter-spacing: -0.1px;
    cursor: pointer;
    min-width: 0;
    user-select: none;
  }
  .yb-stop-title .yb-title-text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .yb-stop-title ha-icon { --mdc-icon-size: 15px; color: var(--secondary-text-color, #8b93a7); flex: none; }
  .yb-clock {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 14px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--secondary-text-color, #8b93a7);
    flex: none;
  }
  .yb-live-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--state-icon-color, var(--primary-color, #4f9cf9));
    box-shadow: 0 0 0 0 rgba(79, 156, 249, 0.5);
    animation: ybPulse 2.2s ease-out infinite;
  }
  @keyframes ybPulse {
    0%   { box-shadow: 0 0 0 0 rgba(79, 156, 249, 0.45); }
    70%  { box-shadow: 0 0 0 7px rgba(79, 156, 249, 0); }
    100% { box-shadow: 0 0 0 0 rgba(79, 156, 249, 0); }
  }
  .yb-list {
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin-top: 12px;
  }
  .yb-list.scrollable {
    max-height: var(--yb-max-height, none);
    overflow-y: auto;
    padding-right: 3px;
  }
  .yb-list::-webkit-scrollbar { width: 4px; }
  .yb-list::-webkit-scrollbar-thumb { background: var(--divider-color, rgba(128,128,160,0.35)); border-radius: 4px; }
  .yb-empty {
    color: var(--secondary-text-color, #8b93a7);
    text-align: center;
    padding: 16px 8px;
    font-size: 13px;
  }
  .yb-route {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 9px 12px;
    border-radius: 12px;
    border: 1px solid var(--hairline-color, var(--divider-color, rgba(128,128,160,0.14)));
    background: var(--card-background-color, rgba(255, 255, 255, 0.04));
    cursor: pointer;
    transition: background 0.15s ease, transform 0.1s ease;
    min-width: 0;
  }
  .yb-route:hover {
    background: var(--secondary-background-color, rgba(128, 128, 160, 0.1));
  }
  .yb-route:active { transform: scale(0.99); }
  .yb-route.far { opacity: 0.78; }
  .yb-route-num-wrap {
    flex: none;
    min-width: 46px;
    height: 42px;
    border-radius: 11px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #fff;
    background: var(--yb-accent, #4f9cf9);
    box-shadow: 0 2px 8px var(--yb-accent-shadow, rgba(79, 156, 249, 0.25));
    font-size: 19px;
    font-weight: 800;
    letter-spacing: -0.5px;
  }
  .yb-route-num-wrap .yb-num { line-height: 1; }
  .yb-route-num-wrap.far {
    background: var(--secondary-background-color, rgba(128,128,160,0.25));
    box-shadow: none;
    color: var(--secondary-text-color, #8b93a7);
  }
  .yb-route-body {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .yb-route-meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
  }
  .yb-route-label {
    font-size: 13px;
    font-weight: 700;
    color: var(--primary-text-color, #e6e9ef);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: left;
  }
  .yb-route-time {
    flex: none;
    font-size: 14px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: var(--primary-text-color, #e6e9ef);
  }
  .yb-route-time.far { color: var(--warning-color, #f0a14a); }
  .yb-track { position: relative; height: 16px; display: flex; align-items: center; }
  .yb-track-bg {
    position: absolute; left: 1px; right: 1px; height: 3px;
    border-radius: 3px;
    background: var(--divider-color, rgba(128,128,160,0.25));
  }
  .yb-track-fill {
    position: absolute; left: 1px; height: 3px;
    border-radius: 3px;
    background: var(--yb-accent, #4f9cf9);
  }
  .yb-dot {
    position: absolute;
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--card-background-color, rgba(20,24,33,0.9));
    border: 2px solid var(--secondary-text-color, #8b93a7);
    transform: translateX(-50%);
    top: 50%;
    margin-top: -4px;
    box-sizing: border-box;
  }
  .yb-dot.start { left: 0; }
  .yb-dot.end { left: 100%; }
  .yb-bus {
    position: absolute;
    top: 50%;
    transform: translate(-50%, -50%);
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px; height: 22px;
    background: var(--yb-accent, #4f9cf9);
    border-radius: 8px;
    color: #fff;
    box-shadow: 0 3px 8px var(--yb-accent-shadow, rgba(79,156,249,0.35));
    transition: left 0.4s ease;
    z-index: 2;
  }
  .yb-bus ha-icon { --mdc-icon-size: 18px; }
  .yb-note {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    font-weight: 600;
    color: var(--warning-color, #f0a14a);
    margin-top: 1px;
  }
  .yb-note ha-icon { --mdc-icon-size: 13px; }
  .yb-subtext {
    display: flex;
    justify-content: space-between;
    font-size: 9px;
    font-weight: 600;
    letter-spacing: 0.4px;
    color: var(--secondary-text-color, #8b93a7);
    text-transform: uppercase;
  }
`;

// ---------------------------------------------------------------------------
// РћР±С‰РёР№ СЂРµРґР°РєС‚РѕСЂ РєРѕРЅС„РёРіСѓСЂР°С†РёРё
// ---------------------------------------------------------------------------
class YandexBusBaseEditor extends HTMLElement {
  set hass(hass) {
    this._hass = hass;
    if (this._form) this._form.hass = hass;
  }

  setConfig(config) {
    this._config = config ? JSON.parse(JSON.stringify(config)) : {};
    if (!Array.isArray(this._config.selected_buses)) this._config.selected_buses = [];
    this.render();
  }

  render() {
    if (!this._form) {
      this._form = document.createElement('ha-form');
      this.appendChild(this._form);
      this._form.addEventListener('value-changed', (ev) => {
        ev.stopPropagation();
        const value = ev.detail.value || {};
        const oldEntity = this._config ? this._config.entity : '';
        const newEntity = value.entity || '';
        if (oldEntity && newEntity && oldEntity !== newEntity) {
          value.selected_buses = [];
        }
        this._config = { ...(this._config || {}), ...value };
        this.dispatchEvent(new CustomEvent('config-changed', {
          detail: { config: this._config },
          bubbles: true,
          composed: true,
        }));
        this.render();
      });
    }
    if (this._hass) this._form.hass = this._hass;

    const conf = this._config || {};
    const curEntity = conf.entity || '';
    const stateObj = (curEntity && this._hass && this._hass.states)
      ? this._hass.states[curEntity]
      : null;

    let availableRoutes = [];
    if (stateObj && stateObj.attributes && Array.isArray(stateObj.attributes.routes)) {
      availableRoutes = stateObj.attributes.routes.map((r) => String(r.route));
    }

    this._form.data = {
      entity: curEntity,
      title: conf.title || '',
      selected_buses: Array.isArray(conf.selected_buses) ? conf.selected_buses.map(String) : [],
      max_height: conf.max_height || '',
      card_width: conf.card_width || '',
    };

    const schema = [
      { name: 'entity', required: true, selector: { entity: { domain: 'sensor' } } },
      { name: 'title', selector: { text: {} } },
    ];

    if (availableRoutes.length > 0) {
      schema.push({
        name: 'selected_buses',
        selector: {
          select: {
            multiple: true,
            mode: 'dropdown',
            options: availableRoutes.map((r) => ({ value: r, label: `РђРІС‚РѕР±СѓСЃ в„–${r}` })),
          },
        },
      });
    }

    schema.push(
      { name: 'max_height', selector: { text: {} } },
      { name: 'card_width', selector: { text: {} } },
    );

    this._form.schema = schema;
    this._form.computeLabel = (s) => ({
      entity: 'РћСЃС‚Р°РЅРѕРІРєР° (СЃРµРЅСЃРѕСЂ)',
      title: 'РЎРІРѕРµ РЅР°Р·РІР°РЅРёРµ РѕСЃС‚Р°РЅРѕРІРєРё',
      selected_buses: 'РњР°СЂС€СЂСѓС‚С‹ (РјСѓР»СЊС‚РёРІС‹Р±РѕСЂ)',
      max_height: 'РњР°РєСЃ. РІС‹СЃРѕС‚Р° СЃРїРёСЃРєР° (РЅР°РїСЂ. 340px)',
      card_width: 'Р¤РёРєСЃРёСЂРѕРІР°РЅРЅР°СЏ С€РёСЂРёРЅР° (РЅР°РїСЂ. 400px)',
    }[s.name] || s.name);
  }
}

// ---------------------------------------------------------------------------
// Р‘Р°Р·РѕРІС‹Р№ РєР»Р°СЃСЃ РєР°СЂС‚РѕС‡РєРё: РѕР±С‰Р°СЏ Р»РѕРіРёРєР° РґР°РЅРЅС‹С… Рё СЂРµРЅРґРµСЂ СЃС‚РёР»РµР№
// ---------------------------------------------------------------------------
class YandexBusCardBase extends HTMLElement {
  set hass(hass) {
    this._hass = hass;
    this._mount();
    this.updateView();
  }

  setConfig(config) {
    this._config = config ? JSON.parse(JSON.stringify(config)) : {};
    this.updateView();
  }

  connectedCallback() {
    if (this._root && !this._clockTimer) {
      this._clockTimer = setInterval(() => {
        const el = this.querySelector('[data-yb-clock]');
        if (el) el.textContent = this._nowTime();
      }, 1000);
    }
  }

  disconnectedCallback() {
    if (this._clockTimer) {
      clearInterval(this._clockTimer);
      this._clockTimer = null;
    }
  }

  getCardSize() {
    const data = this._collect();
    const count = (data && Array.isArray(data.routes)) ? data.routes.length : 1;
    return Math.max(2, Math.min(12, Math.ceil(count * 1.2) + 1));
  }

  _mount() {
    if (this._root) return;
    const root = document.createElement('ha-card');
    this._inner = document.createElement('div');
    root.appendChild(this._inner);
    this.appendChild(root);
    this._root = root;
    // РџС‹С‚Р°РµРјСЃСЏ РїРѕРґРіСЂСѓР·РёС‚СЊ РјРѕРґСѓР»СЊ С„РѕС‚Рѕ-Р·Р°РіР»СѓС€РµРє РјРµСЃС‚ (РµСЃР»Рё РЅРµ РїРѕРґРєР»СЋС‡С‘РЅ СЂРµСЃСѓСЂСЃРѕРј).
    this._loadPhotoModule();
    // Р–РёРІС‹Рµ С‡Р°СЃС‹.
    this._clockTimer = setInterval(() => {
      const el = this.querySelector('[data-yb-clock]');
      if (el) el.textContent = this._nowTime();
    }, 1000);
  }

  _nowTime() {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

// Р¤РѕС‚Рѕ-Р·Р°РіР»СѓС€РєР° РјРµСЃС‚Р°: РїРѕ РЅР°Р·РІР°РЅРёСЋ РѕСЃС‚Р°РЅРѕРІРєРё РїРѕРґР±РёСЂР°РµРј РїРµР№Р·Р°Р¶ СЂР°Р№РѕРЅР°/РіРѕСЂРѕРґР°.
  // Р•СЃР»Рё РјРѕРґСѓР»СЊ photos.js РЅРµ РїРѕРґРєР»СЋС‡С‘РЅ РєР°Рє СЂРµСЃСѓСЂСЃ вЂ” РїС‹С‚Р°РµРјСЃСЏ Р·Р°РіСЂСѓР·РёС‚СЊ РґРёРЅР°РјРёС‡РµСЃРєРё.
  _loadPhotoModule() {
    if (window.ybMatchDistrict && window.ybPlacePhotoUrl) return true;
    try {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = (typeof window !== 'undefined' && window.YB_PHOTOS_BASE)
        ? `${window.YB_PHOTOS_BASE}photos.js`
        : '/ytransport/photos/photos.js';
      (document.head || document.documentElement).appendChild(s);
    } catch (e) { /* С‚РёС…РёР№ С„РѕР»Р±СЌРє РЅР° РіСЂР°РґРёРµРЅС‚ */ }
    return false;
  }

  // РћРїСЂРµРґРµР»СЏРµРј URL С„РѕС‚Рѕ-Р·Р°РіР»СѓС€РєРё Рё РїРѕРґРїРёСЃСЊ РјРµСЃС‚Р°.
  _placePhoto(stopName) {
    const config = this._config || {};
    const distOverride = config.district_override || '';
    // РЎРІРѕС‘ С„РѕС‚Рѕ РёР· РєРѕРЅС„РёРіР° вЂ” РїСЂРёРѕСЂРёС‚РµС‚.
    if (config.photo_mode === 'custom' && config.photo) {
      return { url: config.photo, label: (config.photo_label || ''), custom: true };
    }
    // Р¤РѕС‚Рѕ-Р·Р°РіР»СѓС€РєР° РїРѕ СЂР°Р№РѕРЅСѓ/РіРѕСЂРѕРґСѓ.
    if (window.ybPlacePhotoUrl) {
      const url = window.ybPlacePhotoUrl(stopName, distOverride);
      const m = window.ybMatchDistrict(distOverride || stopName);
      const label = (m && m.label) || 'РђСЂС…Р°РЅРіРµР»СЊСЃРє';
      return { url, label, custom: false };
    }
    return { url: '', label: '', custom: false };
  }

  // РЎРѕР±РёСЂР°РµРј РґР°РЅРЅС‹Рµ РѕСЃС‚Р°РЅРѕРІРєРё: РёРјСЏ, РјР°СЂС€СЂСѓС‚С‹, С„РёР»СЊС‚СЂ, СЃСЃС‹Р»РєР° РЅР° РєР°СЂС‚Сѓ.
  _collect() {
    const config = this._config || {};
    const entityId = config.entity;
    if (!entityId) {
      return { missing: true };
    }
    const stateObj = this._hass && this._hass.states ? this._hass.states[entityId] : null;
    if (!stateObj) {
      return { missingEntity: entityId };
    }

    const attrs = stateObj.attributes || {};
    const stopName = config.title || attrs.stop_name || attrs.friendly_name || 'РћСЃС‚Р°РЅРѕРІРєР°';
    const stopId = attrs.stop_id || '';

    let routes = Array.isArray(attrs.routes) ? [...attrs.routes] : [];
    let selected = config.selected_buses || [];
    if (typeof selected === 'string') {
      selected = selected.split(',').map((s) => s.trim()).filter(Boolean);
    }
    if (Array.isArray(selected) && selected.length > 0) {
      routes = routes.filter((r) => selected.includes(String(r.route)));
    }

    // РЎС‚Р°Р±РёР»СЊРЅР°СЏ РїР°Р»РёС‚СЂР°: С†РІРµС‚ РјР°СЂС€СЂСѓС‚Р° РЅРµ РјРµРЅСЏРµС‚СЃСЏ РїСЂРё РѕР±РЅРѕРІР»РµРЅРёРё.
    if (!this._routeColors) this._routeColors = Object.create(null);
    const allRoutes = Array.isArray(attrs.routes) ? attrs.routes : routes;
    allRoutes.forEach((r, i) => {
      const rKey = String(r.route);
      if (!Object.prototype.hasOwnProperty.call(this._routeColors, rKey)) {
        this._routeColors[rKey] = YB_ROUTE_COLORS[i % YB_ROUTE_COLORS.length];
      }
    });

    const mapStopUrl = stopId
      ? `https://yandex.ru/maps/20/arkhangelsk/?masstransit%5BstopId%5D=stop__${stopId}&l=masstransit`
      : 'https://yandex.ru/maps/20/arkhangelsk/?l=masstransit';

return { stopName, stopId, routes, mapStopUrl, placePhoto: this._placePhoto(stopName) };
  }

  _cardWidth() {
    const config = this._config || {};
    return config.card_width ? `width: ${esc(config.card_width)}; margin: 0 auto;` : '';
  }

  _renderShell(headerHtml, listHtml) {
    const width = this._cardWidth();
    return `
      <style>${YB_COMMON_STYLE}</style>
      <style>${this._ownStyles()}</style>
      <div class="yb-root" style="${width}">
        <div class="yb-card">
          ${headerHtml}
          ${listHtml}
        </div>
      </div>
    `;
  }

  // ---- РРЅРІР°СЂРёР°РЅС‚РЅР°СЏ СЂР°Р·РјРµС‚РєР° СЃС‚СЂРѕРєРё РјР°СЂС€СЂСѓС‚Р° ----
  _routeRow(route) {
    const routeName = esc(route.route);
    const outerColor = safeColor(this._routeColors[String(route.route)] || '#4f9cf9');
    const nextTime = route.next || (Array.isArray(route.times) && route.times[0]) || '--:--';
    const minsLeft = ybMinutesUntil(nextTime);
    const status = ybRouteStatus(route, minsLeft, nextTime);
    const statusTime = esc(status.time);
    const statusNote = esc(status.note);
    // Р’РёР·СѓР°Р»СЊРЅС‹Р№ РїСЂРѕРіСЂРµСЃСЃ Р°РІС‚РѕР±СѓСЃР° РїРѕ РїСѓС‚Рё Рє РѕСЃС‚Р°РЅРѕРІРєРµ.
    let progress = 92 - (minsLeft * 4.2);
    progress = Math.max(14, Math.min(88, progress));
    const numHtml = status.far
      ? `class="yb-route-num-wrap far"><span class="yb-num">${routeName}</span>`
      : `class="yb-route-num-wrap" style="--yb-accent:${outerColor}; --yb-accent-shadow:${outerColor}55;"><span class="yb-num">${routeName}</span>`;

    const trackHtml = status.far ? '' : `
      <div class="yb-track">
        <div class="yb-track-bg"></div>
        <div class="yb-track-fill" style="width:${progress}%; --yb-accent:${outerColor};"></div>
        <div class="yb-dot start"></div>
        <div class="yb-dot end"></div>
        <div class="yb-bus" style="left:${progress}%; --yb-accent:${outerColor}; --yb-accent-shadow:${outerColor}55;">
          <ha-icon icon="mdi:bus"></ha-icon>
        </div>
      </div>`;

    return `
      <div class="yb-route ${status.far ? 'far' : ''}" data-route="${encodeURIComponent(route.route)}">
        <div ${numHtml}</div>
        <div class="yb-route-body">
          <div class="yb-route-meta">
            <span class="yb-route-label">РђРІС‚РѕР±СѓСЃ в„–${routeName}</span>
            <span class="yb-route-time ${status.far ? 'far' : ''}">${statusTime}</span>
          </div>
          ${status.far
            ? `<div class="yb-note"><ha-icon icon="mdi:moon-waning-crescent"></ha-icon><span>${statusNote}</span></div>`
            : trackHtml}
        </div>
      </div>`;
  }

  // ---- РњРѕРґР°Р»СЊРЅС‹Рµ РѕРєРЅР° С‡РµСЂРµР· РІСЃС‚СЂРѕРµРЅРЅС‹Р№ ha-dialog Home Assistant ----
  // ha-dialog СЃР°Рј Р·Р°С‚РµРјРЅСЏРµС‚ С„РѕРЅ, С†РµРЅС‚СЂРёСЂСѓРµС‚, Р·Р°РєСЂС‹РІР°РµС‚СЃСЏ РїРѕ Esc/РєР»РёРєСѓ РїРѕ С„РѕРЅСѓ.

  _openDialog(headHtml, bodyHtml, wide) {
    const dlg = document.createElement('ha-dialog');
    dlg.setAttribute('open', '');
    dlg.setAttribute('hideactions', '');

    // РЎС‚РёР»Рё РїСЂРёРјРµРЅСЏРµРј inline, С‚.Рє. РґРёР°Р»РѕРі РІСЃС‚СЂР°РёРІР°РµС‚СЃСЏ РІ <body>, РІРЅРµ shadow DOM.
    if (wide) dlg.style.setProperty('--ha-dialog-width', 'min(880px, 94vw)');
    else dlg.style.setProperty('--ha-dialog-width', 'min(520px, 94vw)');

    const style = document.createElement('style');
    style.textContent = `
      .yb-dlg {
        --yb-dlg-radius: 18px;
        color: var(--primary-text-color, #e6e9ef);
        font-family: var(--primary-font-family, -apple-system, "Segoe UI", Roboto, sans-serif);
        overflow: hidden;
        border-radius: var(--yb-dlg-radius);
      }
      /* Р¤РѕС‚Рѕ-С€Р°РїРєР° */
      .yb-dlg-hero {
        position: relative;
        height: 132px;
        background: linear-gradient(180deg, #2a3348, #171d2a);
        background-size: cover;
        background-position: center;
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        padding: 12px 16px 14px;
      }
      .yb-dlg-hero-shade {
        position: absolute; inset: 0;
        background: linear-gradient(180deg, rgba(10,12,18,0.05), rgba(10,12,18,0.55) 60%, rgba(10,12,18,0.88));
        pointer-events: none;
      }
      .yb-dlg-close {
        position: absolute; top: 10px; right: 10px;
        z-index: 2;
        width: 30px; height: 30px; border-radius: 50%;
        border: none; cursor: pointer; font-size: 15px; line-height: 1;
        color: #fff;
        background: rgba(15,23,42,0.35);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        transition: background 0.15s;
      }
      .yb-dlg-close:hover { background: rgba(15,23,42,0.55); }
      .yb-dlg-badge {
        position: relative; z-index: 1;
        align-self: flex-start;
        min-width: 48px; padding: 5px 10px; border-radius: 11px;
        color: #fff; font-weight: 800; font-size: 17px; text-align: center;
        box-shadow: 0 4px 12px rgba(0,0,0,0.25);
      }
      .yb-dlg-title {
        position: relative; z-index: 1;
        margin-top: 8px;
        font-size: 19px; font-weight: 800; letter-spacing: -0.3px; line-height: 1.15;
        color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.4);
      }
      .yb-dlg-sub {
        position: relative; z-index: 1;
        font-size: 11.5px; color: rgba(255,255,255,0.8); margin-top: 2px;
      }
      .yb-dlg-body { padding: 14px 16px 16px; }

      .yb-dlg-stops { display: flex; flex-direction: column; gap: 2px; }
      .yb-dlg-stop { display: flex; align-items: center; gap: 12px; padding: 8px 4px; }
      .yb-dlg-dot { flex: none; width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 0 3px var(--card-background-color, rgba(128,128,160,0.06)); }
      .yb-dlg-stop-name { flex: 1; font-size: 14px; font-weight: 700; }
      .yb-dlg-stop-role { flex: none; font-size: 10.5px; color: var(--secondary-text-color, #8b93a7); text-transform: uppercase; letter-spacing: 0.3px; }
      .yb-dlg-line { flex: none; width: 2px; height: 16px; margin-left: 17px; border-radius: 2px; opacity: 0.75; }
      .yb-dlg-sub-line { margin-top: 12px; font-size: 13px; color: var(--secondary-text-color, #8b93a7); }
      .yb-dlg-eta {
        display: flex; flex-direction: column; gap: 5px;
        margin-top: 14px; padding: 11px 13px; border-radius: 12px;
        background: var(--state-icon-color, var(--primary-color, #4f9cf9))1f;
        border: 1px solid var(--divider-color, rgba(128,128,160,0.15));
      }
      .yb-dlg-eta-item { font-size: 13.5px; }
      .yb-dlg-eta-item b { font-weight: 800; }
      .yb-dlg-times { margin-top: 14px; }
      .yb-dlg-times-label {
        font-size: 11px; text-transform: uppercase; letter-spacing: 0.4px;
        color: var(--secondary-text-color, #8b93a7); margin-bottom: 8px;
      }
      .yb-dlg-times-chips { display: flex; flex-wrap: wrap; gap: 8px; }
      .yb-dlg-time {
        padding: 5px 10px; border-radius: 9px; font-size: 13px; font-weight: 700;
        font-variant-numeric: tabular-nums;
        background: var(--secondary-background-color, rgba(128,128,160,0.14));
      }
      .yb-dlg-map {
        display: flex; align-items: center; justify-content: center; gap: 8px;
        margin-top: 16px; padding: 11px 14px; border-radius: 12px;
        background: var(--primary-color, #4f9cf9);
        color: var(--text-primary-color, #fff);
        font-size: 13.5px; font-weight: 700; text-decoration: none;
        transition: filter 0.15s, transform 0.1s;
      }
      .yb-dlg-map:hover { filter: brightness(1.08); }
      .yb-dlg-map:active { transform: scale(0.98); }
      .yb-dlg-map ha-icon { --mdc-icon-size: 18px; }
    `;

    const content = document.createElement('div');
    content.className = 'yb-dlg';
    content.innerHTML = `${headHtml}${bodyHtml}`;

    const close = () => dlg.remove();

    // РљРЅРѕРїРєР° Р·Р°РєСЂС‹С‚РёСЏ РІ С€Р°РїРєРµ (РµСЃР»Рё РµСЃС‚СЊ .yb-dlg-close)
    content.querySelector('.yb-dlg-close')?.addEventListener('click', close);
    dlg.addEventListener('closed', close);

    dlg.appendChild(style);
    dlg.appendChild(content);
    document.body.appendChild(dlg);
    return dlg;
  }

  _openRouteDetails(route, stopCtx) {
    const name = esc(route.route);
    const firstStop = esc(route.first_stop || 'вЂ”');
    const lastStop = esc(route.last_stop || 'вЂ”');
    const dep = esc(route.departure_time || '');
    const times = Array.isArray(route.times) ? route.times : [];
    const color = safeColor(this._routeColors[String(route.route)] || '#4f9cf9');

    // РЎСЃС‹Р»РєР° РЅР° РјР°СЂС€СЂСѓС‚ РЅР° РЇРЅРґРµРєСЃ.РљР°СЂС‚Р°С… (РёР· РґР°РЅРЅС‹С… РјР°СЂС€СЂСѓС‚Р° РёР»Рё РїРѕ СѓРјРѕР»С‡Р°РЅРёСЋ).
    const rawMapUrl = route.map_url
      || `https://yandex.ru/maps/20/arkhangelsk/?text=Р°РІС‚РѕР±СѓСЃ%20${encodeURIComponent(route.route)}&l=masstransit`;
    const routeUrl = (rawMapUrl.startsWith('https://') || rawMapUrl.startsWith('http://'))
      ? esc(rawMapUrl)
      : 'https://yandex.ru/maps/20/arkhangelsk/?l=masstransit';

    // Р¤РѕС‚Рѕ-С€Р°РїРєР°: СЃРІРѕС‘ С„РѕС‚Рѕ РёР· РєРѕРЅС„РёРіР°, Р»РёР±Рѕ РіСЂР°РґРёРµРЅС‚-Р·Р°РіР»СѓС€РєР° СЃ РЅР°Р·РІР°РЅРёРµРј РѕСЃС‚Р°РЅРѕРІРєРё.
    const ctx = stopCtx || {};
    const customPhotoUrl = (this._config && this._config.photo_mode === 'custom' && this._config.photo)
      ? safeCssUrl(this._config.photo)
      : '';
    const safeHeroPhotoUrl = ctx.placePhoto && ctx.placePhoto.url ? safeCssUrl(ctx.placePhoto.url) : '';
    const heroBgStyle = customPhotoUrl
      ? `background-image:url('${customPhotoUrl}'); background-position:center; background-size:cover;`
      : (safeHeroPhotoUrl ? `background-image:url('${safeHeroPhotoUrl}');` : '');

    const timesHtml = (times.length ? times : [route.next])
      .filter(Boolean)
      .slice(0, 6)
      .map((t) => `<span class="yb-dlg-time">${esc(t)}</span>`)
      .join('');

    // РЎРєРѕР»СЊРєРѕ РјРёРЅСѓС‚ РґРѕ Р±Р»РёР¶Р°Р№С€РµРіРѕ Р°РІС‚РѕР±СѓСЃР° РІ СЌС‚РѕРј РјР°СЂС€СЂСѓС‚Рµ (РґР»СЏ РЅР°С€РµР№ РѕСЃС‚Р°РЅРѕРІРєРё).
    const nextTime = route.next || (Array.isArray(route.times) && route.times[0]) || '';
    let minsLeft = 0;
    if (nextTime && String(nextTime).includes(':')) {
      const [h, m] = String(nextTime).split(':').map(Number);
      const now = new Date();
      let diff = (h * 60 + m) - (now.getHours() * 60 + now.getMinutes());
      if (diff < 0) diff += 1440;
      minsLeft = diff;
    }

    // РћС†РµРЅРєР° С‡РёСЃР»Р° РѕСЃС‚Р°РЅРѕРІРѕРє РґРѕ Р±Р»РёР¶Р°Р№С€РµРіРѕ Р°РІС‚РѕР±СѓСЃР° РїРѕ РІСЂРµРјРµРЅРё РїСЂРёР±С‹С‚РёСЏ
    // (РЇРЅРґРµРєСЃ РЅРµ РѕС‚РґР°С‘С‚ СЂРµР°Р»СЊРЅРѕРµ С‡РёСЃР»Рѕ РѕСЃС‚Р°РЅРѕРІРѕРє РІ Р·Р°РєСЂС‹С‚С‹С… РґР°РЅРЅС‹С…).
    const stopsLeft = minsLeft > 0 ? Math.max(1, Math.round(minsLeft / 2.5)) : null;
    const stopsText = stopsLeft !== null
      ? `${stopsLeft} ${ybPluralize(stopsLeft, 'РѕСЃС‚Р°РЅРѕРІРєР°', 'РѕСЃС‚Р°РЅРѕРІРєРё', 'РѕСЃС‚Р°РЅРѕРІРѕРє')}`
      : '';

    const head = `
      <div class="yb-dlg-hero" style="${heroBgStyle}">
        <div class="yb-dlg-hero-shade"></div>
        <button class="yb-dlg-close" aria-label="Р—Р°РєСЂС‹С‚СЊ">вњ•</button>
        <div class="yb-dlg-badge" style="background:${color};">в„–${name}</div>
        <div class="yb-dlg-title">РњР°СЂС€СЂСѓС‚ ${name}</div>
        <div class="yb-dlg-sub">${ctx.stopName ? esc(ctx.stopName) : 'РћСЃС‚Р°РЅРѕРІРєР°'}${ctx.placePhoto && ctx.placePhoto.label ? ` В· ${esc(ctx.placePhoto.label)}` : ''}</div>
      </div>`;

    const body = `
      <div class="yb-dlg-body">
        <div class="yb-dlg-stops">
          <div class="yb-dlg-stop">
            <span class="yb-dlg-dot" style="background:${color};"></span>
            <span class="yb-dlg-stop-name">${firstStop}</span>
            <span class="yb-dlg-stop-role">РЅР°С‡Р°Р»Рѕ</span>
          </div>
          <div class="yb-dlg-line" style="background:${color};"></div>
          <div class="yb-dlg-stop">
            <span class="yb-dlg-dot" style="background:${color};"></span>
            <span class="yb-dlg-stop-name">${lastStop}</span>
            <span class="yb-dlg-stop-role">РєРѕРЅРµС‡РЅР°СЏ</span>
          </div>
        </div>
        <div class="yb-dlg-eta">
          ${nextTime ? `<span class="yb-dlg-eta-item"><b>${esc(nextTime)}</b> вЂ” Р±Р»РёР¶Р°Р№С€РёР№ Р°РІС‚РѕР±СѓСЃ</span>` : ''}
          ${stopsText ? `<span class="yb-dlg-eta-item">РґРѕ РЅРµРіРѕ ~<b>${esc(stopsText)}</b></span>` : ''}
        </div>
        ${dep ? `<div class="yb-dlg-sub-line">РџРµСЂРІС‹Р№ СЂРµР№СЃ РјР°СЂС€СЂСѓС‚Р°: <b>${esc(dep)}</b></div>` : ''}
        ${timesHtml ? `<div class="yb-dlg-times"><div class="yb-dlg-times-label">Р‘Р»РёР¶Р°Р№С€РёРµ РѕС‚РїСЂР°РІР»РµРЅРёСЏ</div><div class="yb-dlg-times-chips">${timesHtml}</div></div>` : ''}
        <a class="yb-dlg-map" href="${routeUrl}" target="_blank" rel="noopener">
          <ha-icon icon="mdi:map-marker-radius"></ha-icon>
          <span>РћС‚РєСЂС‹С‚СЊ РЅР° РЇРЅРґРµРєСЃ.РљР°СЂС‚Р°С…</span>
        </a>
      </div>`;

    this._openDialog(head, body, false);
  }

  // Р”РµР»РµРіРёСЂРѕРІР°РЅРёРµ РєР»РёРєРѕРІ РїРѕ СЃС‚СЂРѕРєР°Рј РјР°СЂС€СЂСѓС‚РѕРІ РІРЅСѓС‚СЂРё РєР°СЂС‚РѕС‡РєРё.
  _bindRouteClicks() {
    const root = this._root;
    if (!root) return;
    const data = this._collect();
    const map = new Map();
    (data.routes || []).forEach((r) => map.set(String(r.route), r));

    root.querySelectorAll('.yb-route[data-route]').forEach((el) => {
      el.onclick = (ev) => {
        ev.stopPropagation();
        const route = map.get(decodeURIComponent(el.dataset.route));
        if (route) this._openRouteDetails(route, data);
      };
    });
  }

  _bindStopTitleClick() {
    const root = this._root;
    if (!root) return;
    const el = root.querySelector('.yb-stop-title[data-map-url]');
    if (el) {
      el.onclick = (ev) => {
        ev.stopPropagation();
        const url = el.getAttribute('data-map-url');
        if (url && (url.startsWith('https://') || url.startsWith('http://'))) {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      };
    }
  }
}

// ---------------------------------------------------------------------------
// РљР°СЂС‚РѕС‡РєР° 1: yandex-bus-card вЂ” РјРёРЅРёРјР°Р»РёСЃС‚РёС‡РЅРѕРµ СЃС‚РµРєР»СЏРЅРЅРѕРµ С‚Р°Р±Р»Рѕ
// ---------------------------------------------------------------------------
class YandexBusCard extends YandexBusCardBase {
  updateView() {
    if (!this._hass || !this._config) return;
    const data = this._collect();
    if (!this._inner) return;

    if (data.missing) {
      this._inner.innerHTML = `
        <div style="padding:22px; text-align:center; color:var(--secondary-text-color,#8b93a7); font-family:var(--primary-font-family,sans-serif);">
          <ha-icon icon="mdi:bus-stop" style="--mdc-icon-size:34px; color:var(--state-icon-color,var(--primary-color,#4f9cf9));"></ha-icon>
          <div style="font-size:14px; font-weight:600; margin-top:6px;">РћСЃС‚Р°РЅРѕРІРєР° РЅРµ РІС‹Р±СЂР°РЅР°</div>
        </div>`;
      return;
    }
    if (data.missingEntity) {
      this._inner.innerHTML = `
        <div style="padding:16px; color:var(--error-color,#ef5350); font-family:var(--primary-font-family,sans-serif);">
          РЎСѓС‰РЅРѕСЃС‚СЊ <b>${esc(data.missingEntity)}</b> РЅРµ РЅР°Р№РґРµРЅР°
        </div>`;
      return;
    }

    const ph = data.placePhoto || {};
    const safeHeroUrl = ph.url ? safeCssUrl(ph.url) : '';
    const heroBg = safeHeroUrl ? `style="background-image:url('${safeHeroUrl}')"` : '';
    const safeMapStopUrl = esc(data.mapStopUrl || '');
    const safeStopName = esc(data.stopName);
    const safePhLabel = esc(ph.label);

    const header = `
      <div class="yb-hero ${safeHeroUrl ? '' : 'yb-hero-grad'}" ${heroBg}>
        <div class="yb-hero-shade"></div>
        <div class="yb-header">
          <div class="yb-stop-title" data-map-url="${safeMapStopUrl}">
            <ha-icon icon="mdi:bus-stop"></ha-icon>
            <span class="yb-title-text">${safeStopName}</span>
          </div>
          <div class="yb-clock">
            <span class="yb-live-dot"></span>
            <span data-yb-clock>${this._nowTime()}</span>
          </div>
        </div>
        ${safePhLabel ? `<div class="yb-hero-label" title="РњРµСЃС‚Рѕ РѕСЃС‚Р°РЅРѕРІРєРё">${safePhLabel}</div>` : ''}
      </div>`;

    const rows = data.routes.map((r) => this._routeRow(r));
    const maxHeight = this._config.max_height ? esc(this._config.max_height) : '';
    const listHtml = `
      <div class="yb-list ${maxHeight ? 'scrollable' : ''}" style="${maxHeight ? '--yb-max-height:' + maxHeight + ';' : ''}">
        ${data.routes.length === 0
          ? '<div class="yb-empty">РќРµС‚ Р°РєС‚РёРІРЅС‹С… РјР°СЂС€СЂСѓС‚РѕРІ</div>'
          : rows.join('')}
      </div>`;

    this._inner.innerHTML = this._renderShell(header, listHtml);
    this._bindStopTitleClick();
    this._bindRouteClicks();
  }

  _ownStyles() {
    return '';
  }

  static getConfigElement() {
    return document.createElement('yandex-bus-card-editor');
  }

  static getStubConfig() {
    return {
      entity: '',
      title: '',
      selected_buses: [],
      max_height: '',
      card_width: '',
    };
  }
}

// ---------------------------------------------------------------------------
// РљР°СЂС‚РѕС‡РєР° 2: yandex-bus-pylon-card вЂ” Р»С‘РіРєРѕРµ С‚Р°Р±Р»Рѕ РІ СЃС‚РёР»Рµ СЃС‚РµР»С‹.
// РџРѕРґСЃС‚СЂР°РёРІР°РµС‚СЃСЏ РїРѕРґ СЃРІРµС‚Р»СѓСЋ С‚РµРјСѓ: РёСЃРїРѕР»СЊР·СѓРµРј С‚С‘РјРЅС‹Р№ С‚РµРєСЃС‚ РЅР° СЃРІРµС‚Р»С‹С… Р°РєС†РµРЅС‚Р°С….
// ---------------------------------------------------------------------------
class YandexBusPylonCard extends YandexBusCardBase {
  _ownStyles() {
    return `
      .yb-root {
        background: var(--ha-card-background, var(--card-background-color, #f8fafc));
        border-radius: 18px;
        border: 1px solid var(--hairline-color, rgba(128,128,160,0.18));
        box-shadow: var(--ha-card-box-shadow, 0 6px 22px rgba(15, 23, 42, 0.12));
      }
      .yb-pylon-title {
        text-align: left;
        font-size: 17px;
        font-weight: 800;
        letter-spacing: 0.2px;
        color: var(--primary-text-color, #0f172a);
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }
      .yb-pylon-title .yb-pylon-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
      .yb-pylon-title ha-icon { --mdc-icon-size:17px; color: var(--secondary-text-color,#64748b); flex:none; }
      .yb-route {
        background: var(--card-background-color, rgba(15,23,42,0.035));
        border: 1px solid var(--hairline-color, rgba(128,128,160,0.16));
        border-radius: 13px;
      }
      .yb-route:hover { background: var(--secondary-background-color, rgba(15,23,42,0.06)); }
      .yb-route-num-wrap {
        background: var(--yb-accent,#3b82f6);
        box-shadow: 0 3px 10px var(--yb-accent-shadow, rgba(59,130,246,0.25));
      }
      .yb-bus { background: var(--yb-accent,#3b82f6); box-shadow: 0 3px 8px var(--yb-accent-shadow, rgba(59,130,246,0.3)); }
    `;
  }

  updateView() {
    if (!this._hass || !this._config) return;
    const data = this._collect();
    if (!this._inner) return;

    if (data.missing) {
      this._inner.innerHTML = `
        <div style="padding:22px; text-align:center; color:var(--secondary-text-color,#64748b); font-family:var(--primary-font-family,sans-serif);">
          <ha-icon icon="mdi:bus-stop" style="--mdc-icon-size:34px; color:var(--primary-color,#3b82f6);"></ha-icon>
          <div style="font-size:14px; font-weight:700; margin-top:6px;">РћСЃС‚Р°РЅРѕРІРєР° РЅРµ РІС‹Р±СЂР°РЅР°</div>
        </div>`;
      return;
    }
    if (data.missingEntity) {
      this._inner.innerHTML = `
        <div style="padding:16px; color:var(--error-color,#ef4444); font-family:var(--primary-font-family,sans-serif);">
          РЎСѓС‰РЅРѕСЃС‚СЊ <b>${esc(data.missingEntity)}</b> РЅРµ РЅР°Р№РґРµРЅР°
        </div>`;
      return;
    }

    const safeMapStopUrl = esc(data.mapStopUrl || '');
    const safeStopName = esc(data.stopName);

    const header = `
      <div class="yb-stop-title yb-pylon-title" data-map-url="${safeMapStopUrl}">
        <ha-icon icon="mdi:bus-stop"></ha-icon>
        <span class="yb-pylon-name">${safeStopName}</span>
      </div>
      <div style="display:flex; justify-content:flex-end; margin-top:8px;">
        <div class="yb-clock" style="font-size:13px;">
          <span class="yb-live-dot"></span>
          <span data-yb-clock>${this._nowTime()}</span>
        </div>
      </div>`;

    const rows = data.routes.map((r) => this._routeRow(r));
    const maxHeight = this._config.max_height ? esc(this._config.max_height) : '';
    const listHtml = `
      <div class="yb-list ${maxHeight ? 'scrollable' : ''}" style="${maxHeight ? '--yb-max-height:' + maxHeight + ';' : ''}">
        ${data.routes.length === 0
          ? '<div class="yb-empty">РќРµС‚ Р°РєС‚РёРІРЅС‹С… РјР°СЂС€СЂСѓС‚РѕРІ</div>'
          : rows.join('')}
      </div>`;

    this._inner.innerHTML = this._renderShell(header, listHtml);
    this._bindStopTitleClick();
    this._bindRouteClicks();
  }

  static getConfigElement() {
    return document.createElement('yandex-bus-card-editor');
  }

  static getStubConfig() {
    return {
      entity: '',
      title: '',
      selected_buses: [],
      max_height: '',
      card_width: '',
    };
  }
}

// ---------------------------------------------------------------------------
// Р РµРіРёСЃС‚СЂР°С†РёСЏ
// ---------------------------------------------------------------------------
if (!customElements.get('yandex-bus-card-editor')) {
  customElements.define('yandex-bus-card-editor', YandexBusBaseEditor);
}
if (!customElements.get('yandex-bus-card')) {
  customElements.define('yandex-bus-card', YandexBusCard);
}
if (!customElements.get('yandex-bus-pylon-card')) {
  customElements.define('yandex-bus-pylon-card', YandexBusPylonCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'yandex-bus-card')) {
  window.customCards.push({
    type: 'yandex-bus-card',
    name: 'РЇРЅРґРµРєСЃ РђРІС‚РѕР±СѓСЃС‹ (РЎС‚РµРєР»Рѕ)',
    description: 'РњРёРЅРёРјР°Р»РёСЃС‚РёС‡РЅРѕРµ С‚Р°Р±Р»Рѕ РѕСЃС‚Р°РЅРѕРІРєРё, РїРѕРґСЃС‚СЂР°РёРІР°РµС‚СЃСЏ РїРѕРґ С‚РµРјСѓ Home Assistant',
  });
}
if (!window.customCards.some((c) => c.type === 'yandex-bus-pylon-card')) {
  window.customCards.push({
    type: 'yandex-bus-pylon-card',
    name: 'РЇРЅРґРµРєСЃ РђРІС‚РѕР±СѓСЃС‹ (РЎС‚РµР»Р°)',
    description: 'Р›С‘РіРєРѕРµ С‚Р°Р±Р»Рѕ РѕСЃС‚Р°РЅРѕРІРєРё, РїРѕРґСЃС‚СЂР°РёРІР°РµС‚СЃСЏ РїРѕРґ СЃРІРµС‚Р»СѓСЋ С‚РµРјСѓ',
  });
}
