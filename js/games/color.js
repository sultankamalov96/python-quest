/* Игра «Мастер цвета»: как компьютер хранит цвет — красный, зелёный, синий (RGB) и код #RRGGBB.
   Оболочка уровня — KbGame.shell. Виды: rgb — подобрать цвет ползунками; hex — по коду найти цвет;
   swatch — по цвету найти код. Уровни — LEVELS.color: step — шаг значений (255, 85, 51), count — сколько цветов. */
const ColorGame = (function () {
  'use strict';
  const hex2 = v => v.toString(16).toUpperCase().padStart(2, '0');
  const toHex = c => '#' + c.map(hex2).join('');
  const css = c => 'rgb(' + c.join(', ') + ')';
  const vals = step => { const out = []; for (let v = 0; v <= 255; v += step) out.push(v); return out; };
  const randColor = step => { const v = vals(step); return [0, 1, 2].map(() => v[Math.floor(Math.random() * v.length)]); };
  const same = (a, b) => a.every((x, i) => x === b[i]);
  // три других цвета, заметно отличающихся от правильного
  function distractors(c, step) {
    const out = [];
    for (let k = 0; out.length < 3 && k < 200; k++) {
      const d = randColor(step);
      if (!same(d, c) && out.every(o => !same(o, d)) && d.some((x, i) => Math.abs(x - c[i]) >= step)) out.push(d);
    }
    return out;
  }
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const CH = ['r', 'g', 'b'];

  function mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const box = h('div', { class: 'cl-box' });
    S.area.append(box);
    let i = 0, busy = false;
    const next = () => {
      busy = false;
      if (i >= L.count) return S.finish();
      S.progress(i, L.count);
      S.setStatus('');
      box.innerHTML = '';
      const kind = L.kind === 'mix' ? ['rgb', 'hex', 'swatch'][i % 3] : L.kind;
      const target = randColor(L.step);
      while (kind !== 'rgb' && target.every(x => x === target[0]) && Math.random() < 0.7) target.splice(0, 3, ...randColor(L.step));
      const win = () => { busy = true; S.ok(t('fun.cl.right', { h: toHex(target), r: target[0], g: target[1], b: target[2] })); i++; setTimeout(next, 1100); };
      if (kind === 'rgb') {
        S.setTask(t('fun.cl.rgb'));
        const cur = [0, 0, 0];
        const mine = h('div', { class: 'cl-swatch' }), code = h('code', { class: 'cl-code' });
        const upd = () => { mine.style.background = css(cur); code.textContent = 'rgb(' + cur.join(', ') + ')  ' + toHex(cur); };
        const sliders = CH.map((c, k) => {
          const out = h('b', null, '0');
          const r = h('input', { type: 'range', min: '0', max: '255', step: String(L.step), value: '0', class: 'cl-range ' + c, 'aria-label': t('fun.cl.' + c) });
          r.addEventListener('input', () => { S.start(); cur[k] = +r.value; out.textContent = r.value; upd(); });
          return h('label', { class: 'cl-slider' }, h('span', null, t('fun.cl.' + c)), r, out);
        });
        upd();
        box.append(h('div', { class: 'cl-pair' }, h('div', null, h('span', { class: 'muted' }, t('fun.cl.target')), h('div', { class: 'cl-swatch', style: { background: css(target) } })),
          h('div', null, h('span', { class: 'muted' }, t('fun.cl.mine')), mine)), ...sliders, code,
          h('button', { class: 'btn primary', onclick: () => {
            if (busy) return;
            S.start();
            if (same(cur, target)) return win();
            const tip = CH.map((c, k) => (cur[k] < target[k] ? t('fun.cl.more', { c: t('fun.cl.' + c) }) : cur[k] > target[k] ? t('fun.cl.less', { c: t('fun.cl.' + c) }) : '')).filter(Boolean).join(', ');
            S.mistake(t('fun.cl.almost') + ' ' + tip + '.');
          } }, '✔ ' + t('fun.cl.done')));
        return;
      }
      const opts = mix([target].concat(distractors(target, L.step)));
      const pick = (c, btn) => {
        if (busy) return;
        S.start();
        if (same(c, target)) { btn.classList.add('right'); win(); }
        else { btn.classList.add('wrong'); btn.disabled = true; S.mistake(t('fun.cl.wrongPick')); }
      };
      if (kind === 'hex') {
        S.setTask(t('fun.cl.hex'));
        box.append(h('div', { class: 'cl-hex' }, toHex(target)),
          h('div', { class: 'cl-opts' }, opts.map(c => h('button', { class: 'cl-opt', style: { background: css(c) }, 'aria-label': toHex(c), onclick: e => pick(c, e.currentTarget) }))));
      } else {
        S.setTask(t('fun.cl.swatch'));
        box.append(h('div', { class: 'cl-swatch big', style: { background: css(target) } }),
          h('div', { class: 'cl-opts text' }, opts.map(c => h('button', { class: 'btn cl-opt-code', onclick: e => pick(c, e.currentTarget) }, toHex(c)))));
      }
    };
    next();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { toHex, vals, randColor, distractors, mount };
})();

if (typeof Games !== 'undefined') Games.register('color', {
  levels: true,
  tutorial: [
    { title: t('fun.cl.tut1.title'), text: t('fun.cl.tut1') },
    { title: t('fun.cl.tut2.title'), text: t('fun.cl.tut2') }
  ],
  mount: ColorGame.mount
});
