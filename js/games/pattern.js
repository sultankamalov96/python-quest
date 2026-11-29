/* Игра «Закономерности»: найди правило и продолжи ряд чисел. Оболочка уровня — KbGame.shell.
   PatternGen.make(level, r) → {terms, answer, rule} — генератор без DOM (проверяется в tests.html).
   Уровни — LEVELS.pattern: kinds — какие правила встречаются, count — сколько рядов. */
const PatternGen = (function () {
  'use strict';
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  // каждое правило строит 6 членов ряда: 5 видны, 6-й — ответ
  const RULES = {
    add: r => { const a = int(r, 1, 20), d = int(r, 2, 9); return { f: i => a + d * i, rule: '+' + d }; },
    sub: r => { const d = int(r, 2, 8), a = int(r, 40, 70); return { f: i => a - d * i, rule: '−' + d }; },
    mul: r => { const a = int(r, 1, 3), q = int(r, 2, 3); return { f: i => a * q ** i, rule: '×' + q }; },
    squares: r => { const s = int(r, 1, 4); return { f: i => (s + i) ** 2, rule: 'n²' }; },
    grow: r => { const a = int(r, 1, 10), d = int(r, 1, 3); return { f: i => a + d * i * (i + 1) / 2, rule: '+' + d + ', +' + 2 * d + ', +' + 3 * d + '…' }; },
    alt: r => { const a = int(r, 5, 20), p = int(r, 3, 7), m = int(r, 1, p - 1); return { f: i => a + Math.ceil(i / 2) * p - Math.floor(i / 2) * m, rule: '+' + p + ', −' + m }; },
    fib: r => { const x = int(r, 1, 4), y = int(r, x, x + 4); return { f: i => { let p = x, q = y; for (let k = 0; k < i; k++) [p, q] = [q, p + q]; return p; }, rule: 'a + b' }; },
    twice1: r => { const a = int(r, 1, 4); return { f: i => (a + 1) * 2 ** i - 1, rule: '×2 + 1' }; },
    cubes: r => { const s = int(r, 1, 3); return { f: i => (s + i) ** 3, rule: 'n³' }; },
    zip: r => { const a = int(r, 1, 9), d = int(r, 2, 5), b = int(r, 30, 50), e = int(r, 2, 5); return { f: i => (i % 2 ? b - e * ((i - 1) / 2) : a + d * (i / 2)), rule: t('fun.pt.zip') }; }
  };
  function make(kinds, r) {
    r = r || Math.random;
    const kind = kinds[Math.floor(r() * kinds.length)];
    const { f, rule } = RULES[kind](r);
    const all = [0, 1, 2, 3, 4, 5].map(f);
    return { kind, terms: all.slice(0, 5), answer: all[5], rule };
  }
  return { RULES, make };
})();

if (typeof Games !== 'undefined') Games.register('pattern', {
  levels: true,
  tutorial: [
    { title: t('fun.pt.tut1.title'), text: t('fun.pt.tut1') },
    { title: t('fun.pt.tut2.title'), text: t('fun.pt.tut2') }
  ],
  mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const box = h('div', { class: 'pt-box' });
    S.area.append(box);
    S.setTask(t('fun.pt.task'));
    let i = 0, busy = false;
    function next() {
      busy = false;
      if (i >= L.count) return S.finish();
      S.progress(i, L.count);
      S.setStatus('');
      const q = PatternGen.make(L.kinds);
      const inp = h('input', { class: 'input pt-input', inputmode: 'numeric', autocomplete: 'off', 'aria-label': t('fun.pt.answer') });
      const check = () => {
        if (busy || !inp.value.trim()) return;
        S.start();
        if (+inp.value === q.answer) { busy = true; S.ok(t('fun.pt.right', { r: q.rule })); i++; setTimeout(next, 1100); }
        else { S.mistake(t('fun.pt.wrong')); inp.select(); }
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      box.innerHTML = '';
      box.append(h('div', { class: 'pt-row' }, q.terms.map(x => h('span', { class: 'pt-term' }, x)), h('span', { class: 'pt-term q' }, '?')),
        h('div', { class: 'row co-row' }, inp, h('button', { class: 'btn primary', onclick: check }, t('co.check'))));
      setTimeout(() => inp.focus(), 30);
    }
    next();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
});
