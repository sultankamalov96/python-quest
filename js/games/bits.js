/* Игра «Двоичный сейф»: число ↔ двоичный код. Оболочка уровня — KbGame.shell (js/games/keyboard.js).
   Виды: toBin — зажги лампочки-биты, чтобы получилось число; toDec — по лампочкам назови число; mix — по очереди.
   Уровни — LEVELS.bits: bits — сколько разрядов, count — сколько сейфов, noWeights — без подписей 128…1. */
const BitsGame = (function () {
  'use strict';
  const toBits = (n, k) => Array.from({ length: k }, (_, i) => (n >> (k - 1 - i)) & 1);
  const fromBits = b => b.reduce((a, x) => a * 2 + x, 0);
  // разные числа без повторов, не 0
  function targets(bits, count, r) {
    r = r || Math.random;
    const max = 2 ** bits - 1, out = [];
    while (out.length < Math.min(count, max)) {
      const n = 1 + Math.floor(r() * max);
      if (!out.includes(n)) out.push(n);
    }
    return out;
  }

  function mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const list = targets(L.bits, L.count);
    const box = h('div', { class: 'bt-box' });
    S.area.append(box);
    let i = 0, busy = false;

    function lamps(bits, onToggle) {
      return h('div', { class: 'bt-row' }, bits.map((b, k) => h('div', { class: 'bt-cell' },
        L.noWeights ? null : h('span', { class: 'bt-w' }, 2 ** (bits.length - 1 - k)),
        h(onToggle ? 'button' : 'span', { class: 'bt-lamp' + (b ? ' on' : ''), 'aria-label': t('fun.bits.lamp', { n: 2 ** (bits.length - 1 - k) }), 'aria-pressed': onToggle ? String(!!b) : null, onclick: onToggle ? () => onToggle(k) : null }, b ? '1' : '0'))));
    }

    function next() {
      busy = false;
      if (i >= list.length) return S.finish();
      S.progress(i, list.length);
      const n = list[i];
      const kind = L.kind === 'mix' ? (i % 2 ? 'toDec' : 'toBin') : L.kind;
      box.innerHTML = '';
      S.setStatus('');
      if (kind === 'toBin') {
        S.setTask(t('fun.bits.toBin'));
        const bits = Array(L.bits).fill(0);
        const sum = h('b', { class: 'bt-sum' });
        const row = h('div');
        const draw = () => {
          row.innerHTML = '';
          row.append(lamps(bits, k => { S.start(); bits[k] ^= 1; Sound.play('click'); draw(); }));
          sum.textContent = L.noWeights ? '?' : fromBits(bits);
        };
        draw();
        const open = () => {
          if (busy) return;
          S.start();
          if (fromBits(bits) === n) { busy = true; S.ok(t('fun.bits.opened')); box.classList.add('bt-open'); i++; setTimeout(() => { box.classList.remove('bt-open'); next(); }, 800); }
          else S.mistake(t('fun.bits.wrongBin', { g: fromBits(bits), n }));
        };
        box.append(h('div', { class: 'bt-safe' }, h('span', { class: 'bt-lock' }, '🔒'), h('span', { class: 'bt-target' }, n)), row,
          h('p', { class: 'bt-now' }, t('fun.bits.now') + ' ', sum),
          h('button', { class: 'btn primary', onclick: open }, '🔓 ' + t('fun.bits.open')));
      } else {
        S.setTask(t('fun.bits.toDec'));
        const inp = h('input', { class: 'input bt-input', inputmode: 'numeric', autocomplete: 'off', 'aria-label': t('fun.bits.answer') });
        const check = () => {
          if (busy || !inp.value.trim()) return;
          S.start();
          if (+inp.value === n) { busy = true; S.ok(t('fun.bits.rightDec', { b: toBits(n, L.bits).join(''), n })); i++; setTimeout(next, 900); }
          else { S.mistake(t('fun.bits.wrongDec')); inp.select(); }
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
        box.append(h('div', { class: 'bt-safe' }, h('span', { class: 'bt-lock' }, '🔒'), h('span', { class: 'bt-target' }, '?')),
          lamps(toBits(n, L.bits), null),
          h('div', { class: 'row co-row' }, inp, h('button', { class: 'btn primary', onclick: check }, '🔓 ' + t('fun.bits.open'))));
        setTimeout(() => inp.focus(), 30);
      }
    }
    next();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { toBits, fromBits, targets, mount };
})();

if (typeof Games !== 'undefined') Games.register('bits', {
  levels: true,
  tutorial: [
    { title: t('fun.bits.tut1.title'), text: t('fun.bits.tut1') },
    { title: t('fun.bits.tut2.title'), text: t('fun.bits.tut2') }
  ],
  mount: BitsGame.mount
});
