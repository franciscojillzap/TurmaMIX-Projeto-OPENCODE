/* TurmaMIX — roleta SVG acessível */
(() => {
  'use strict';

  const SIZE = 400;
  const C = SIZE / 2;
  const R = 188;
  const PALETTE = ['#e11d48', '#ea580c', '#d97706', '#0d9488', '#2563eb', '#7c3aed', '#db2777', '#4d7c0f'];
  const BLUE = ['#1e40af', '#2563eb', '#3b82f6', '#0ea5e9', '#0284c7', '#1d4ed8', '#38bdf8', '#075985'];

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rad = (deg) => (deg * Math.PI) / 180;
  const point = (cx, cy, r, deg) => [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];

  function truncate(text, max) {
    const s = String(text).trim();
    return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
  }

  function labelMarkup(label, index, step, count) {
    const center = -90 + index * step + step / 2;
    const flip = center > 90 && center < 270;
    const rotation = flip ? center + 180 : center;
    const radius = R * 0.62;
    const x = flip ? C - radius : C + radius;
    const max = count <= 6 ? 18 : count <= 10 ? 14 : count <= 16 ? 11 : count <= 24 ? 9 : 7;
    const fontSize = count <= 6 ? 18 : count <= 10 ? 15 : count <= 16 ? 12.5 : count <= 24 ? 10.5 : 0;
    if (!fontSize) return '';
    return `<g transform="rotate(${rotation} ${C} ${C})" aria-hidden="true">
      <text x="${x}" y="${C + 1}" text-anchor="middle" dominant-baseline="middle"
        fill="#ffffff" font-size="${fontSize}" font-weight="800"
        style="paint-order:stroke;stroke:rgba(0,0,0,.22);stroke-width:2px;stroke-linejoin:round"
      >${esc(truncate(label, max))}<title>${esc(label)}</title></text>
    </g>`;
  }

  function svg(items, options = {}) {
    const list = Array.isArray(items) && items.length ? items : ['TurmaMIX'];
    const colors = options.colors || PALETTE;
    const count = list.length;
    const step = 360 / count;

    if (count === 1) {
      return `<svg viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="Roleta com 1 item: ${esc(list[0])}">
        <circle cx="${C}" cy="${C}" r="${R}" fill="${colors[0]}"/>
        <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2"/>
        <text x="${C}" y="${C - R * 0.5}" text-anchor="middle" fill="#fff" font-size="24" font-weight="800">${esc(list[0])}</text>
      </svg>`;
    }

    const slices = list.map((label, i) => {
      const a0 = -90 + i * step;
      const a1 = a0 + step;
      const [x0, y0] = point(C, C, R, a0);
      const [x1, y1] = point(C, C, R, a1);
      const large = step > 180 ? 1 : 0;
      const fill = colors[i % colors.length];
      return `<path d="M${C},${C} L${x0.toFixed(2)},${y0.toFixed(2)} A${R},${R} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z"
        fill="${fill}" stroke="rgba(255,255,255,.55)" stroke-width="1.4"/>`;
    }).join('');

    const labels = list.map((label, i) => labelMarkup(label, i, step, count)).join('');

    return `<svg viewBox="0 0 ${SIZE} ${SIZE}" role="img" aria-label="Roleta com ${count} opções">
      <circle cx="${C}" cy="${C}" r="${R + 5}" fill="rgba(0,0,0,.28)"/>
      ${slices}
      <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="4"/>
      <circle cx="${C}" cy="${C}" r="${R - 9}" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="1.5"/>
      ${labels}
      <circle cx="${C}" cy="${C}" r="6" fill="rgba(255,255,255,.9)"/>
    </svg>`;
  }

  function draw(rotor, items, options = {}) {
    if (!rotor) return;
    rotor.innerHTML = svg(items, options);
    rotor.style.transition = 'none';
    rotor.style.transform = 'rotate(0deg)';
  }

  function spin(rotor, winnerIndex, count, duration = 4600) {
    return new Promise((resolve) => {
      const total = Math.max(1, count);
      const step = 360 / total;
      const target = 360 * 5 - (winnerIndex * step + step / 2);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const time = reduce ? 620 : duration;

      rotor.style.transition = 'none';
      rotor.style.transform = 'rotate(0deg)';
      void rotor.offsetWidth;
      rotor.style.transition = `transform ${time}ms cubic-bezier(.13,.72,.09,1)`;
      rotor.style.transform = `rotate(${target}deg)`;

      window.setTimeout(resolve, time + 120);
    });
  }

  function randomIndex(length) {
    if (length <= 0) return 0;
    if (length === 1) return 0;
    if (!window.crypto || typeof crypto.getRandomValues !== 'function') {
      return Math.floor(Math.random() * length);
    }
    const max = Math.floor(0xffffffff / length) * length;
    const buf = new Uint32Array(1);
    let value;
    do {
      crypto.getRandomValues(buf);
      value = buf[0];
    } while (value >= max);
    return value % length;
  }

  window.Wheel = { draw, spin, svg, randomIndex, PALETTE, BLUE };
})();
