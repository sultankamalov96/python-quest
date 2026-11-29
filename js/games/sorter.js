/* Игра «Сортировщик»: расставь столбики по росту за наименьшее число обменов. Оболочка уровня — KbGame.shell.
   Виды: adjacent — менять можно только соседей (минимум ходов = число инверсий, как в сортировке пузырьком);
   any — любые два (минимум = n − число циклов перестановки, как в сортировке выбором).
   Уровни — LEVELS.sorter: n — столбиков, rounds — сколько раундов. */
const SorterGame = (function () {
  'use strict';
  const inversions = a => { let k = 0; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) k++; return k; };
  function minSwaps(a) {
    const sorted = a.slice().sort((x, y) => x - y), seen = new Array(a.length).fill(false);
    let cycles = 0;
    for (let i = 0; i < a.length; i++) {
      if (seen[i]) continue;
      cycles++;
      for (let j = i; !seen[j]; j = sorted.indexOf(a[j])) seen[j] = true;
    }
    return a.length - cycles;
  }
  // перемешанный массив разных чисел, не отсортированный
  function shuffled(n) {
    const pool = []; for (let v = 1; v <= 9 + n; v++) pool.push(v);
    let a;
    do {
      a = pool.slice().sort(() => Math.random() - 0.5).slice(0, n);
    } while (inversions(a) === 0);
    return a;
  }
  const minFor = (a, kind) => (kind === 'adjacent' ? inversions(a) : minSwaps(a));

  function mount(host, ctx) {
    const L = ctx.levelData;
    const rounds = Array.from({ length: L.rounds }, () => shuffled(L.n));
    L.moves = rounds.reduce((s, a) => s + minFor(a, L.kind), 0);
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const board = h('div', { class: 'so-board' });
    const info = h('p', { class: 'muted' });
    S.area.append(board, info);
    S.setTask(t(L.kind === 'adjacent' ? 'fun.so.adjacent' : 'fun.so.any'));
    let r = 0, a = rounds[0].slice(), sel = -1;
    const max = 9 + L.n;
    function draw() {
      board.innerHTML = '';
      a.forEach((v, k) => board.append(h('button', {
        class: 'so-bar' + (sel === k ? ' sel' : ''), style: { height: (20 + v / max * 80) + '%' }, 'aria-label': String(v),
        onclick: () => click(k)
      }, h('span', null, v))));
      info.textContent = t('fun.so.round', { n: r + 1, total: rounds.length, m: minFor(rounds[r], L.kind) });
    }
    function swap(i, j) {
      [a[i], a[j]] = [a[j], a[i]];
      S.moves++;
      Sound.play('step');
      S.drawInfo();
      if (inversions(a) === 0) {
        draw();
        r++;
        if (r >= rounds.length) return S.finish();
        S.ok(t('fun.so.sorted'));
        setTimeout(() => { a = rounds[r].slice(); S.progress(r, rounds.length); draw(); }, 700);
      }
    }
    function click(k) {
      if (S.finished) return;
      S.start();
      if (sel < 0) { sel = k; Sound.play('click'); return draw(); }
      if (sel === k) { sel = -1; return draw(); }
      if (L.kind === 'adjacent' && Math.abs(sel - k) !== 1) { S.hint(t('fun.so.onlyNear')); sel = k; return draw(); }
      const i = sel; sel = -1;
      swap(i, k);
      if (!S.finished) draw();
    }
    S.progress(0, rounds.length);
    draw();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { inversions, minSwaps, shuffled, minFor, mount };
})();

if (typeof Games !== 'undefined') Games.register('sorter', {
  levels: true,
  tutorial: [
    { title: t('fun.so.tut1.title'), text: t('fun.so.tut1') },
    { title: t('fun.so.tut2.title'), text: t('fun.so.tut2') }
  ],
  mount: SorterGame.mount
});
