/* Игра «Башня»: переложить пирамиду дисков на другой стержень — по одному диску, большой на маленький класть нельзя.
   Оболочка уровня — KbGame.shell (звёзды: собрать, уложиться в минимум ходов 2ⁿ − 1, уложиться во время).
   Уровни — LEVELS.hanoi: n — дисков, from и to — номера стержней 0, 1, 2. */
const HanoiGame = (function () {
  'use strict';
  const minMoves = n => 2 ** n - 1;
  // оптимальное решение (для проверки в tests.html)
  function solve(n, from, to, out) {
    out = out || [];
    if (!n) return out;
    const via = 3 - from - to;
    solve(n - 1, from, via, out);
    out.push([from, to]);
    solve(n - 1, via, to, out);
    return out;
  }
  const canMove = (pegs, a, b) => pegs[a].length > 0 && (!pegs[b].length || pegs[b][pegs[b].length - 1] > pegs[a][pegs[a].length - 1]);

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#6366f1', '#a855f7', '#ec4899'];
  function mount(host, ctx) {
    const L = ctx.levelData;
    L.moves = minMoves(L.n);
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const pegs = [[], [], []];
    for (let d = L.n; d >= 1; d--) pegs[L.from].push(d);
    let sel = -1;
    const board = h('div', { class: 'hn-board' });
    S.area.append(board);
    S.setTask(t('fun.hn.task', { n: L.n, to: t('fun.hn.peg' + L.to), m: minMoves(L.n) }));
    function draw() {
      board.innerHTML = '';
      pegs.forEach((p, k) => board.append(h('button', {
        class: 'hn-peg' + (sel === k ? ' sel' : '') + (k === L.to ? ' goal' : ''), 'aria-label': t('fun.hn.peg' + k) + ': ' + (p.join(', ') || t('fun.hn.empty')),
        onclick: () => click(k)
      }, h('span', { class: 'hn-rod' }), p.map((d, j) => h('span', {
        class: 'hn-disk' + (sel === k && j === p.length - 1 ? ' up' : ''),
        style: { width: (24 + d * (70 / L.n)) + '%', background: COLORS[(d - 1) % COLORS.length] }
      }, d)), h('span', { class: 'hn-label' }, t('fun.hn.peg' + k) + (k === L.to ? ' 🏁' : '')))));
    }
    function click(k) {
      if (S.finished) return;
      S.start();
      if (sel < 0) {
        if (!pegs[k].length) return S.hint(t('fun.hn.emptyPeg'));
        sel = k; Sound.play('click');
      } else if (sel === k) sel = -1;
      else if (canMove(pegs, sel, k)) {
        pegs[k].push(pegs[sel].pop());
        S.moves++;
        sel = -1;
        Sound.play('step');
        S.setStatus('');
        S.drawInfo();
        if (pegs[L.to].length === L.n) { draw(); return S.finish(); }
      } else { S.mistake(t('fun.hn.big')); sel = -1; }
      draw();
    }
    draw();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { minMoves, solve, canMove, mount };
})();

if (typeof Games !== 'undefined') Games.register('hanoi', {
  levels: true,
  tutorial: [
    { title: t('fun.hn.tut1.title'), text: t('fun.hn.tut1') },
    { title: t('fun.hn.tut2.title'), text: t('fun.hn.tut2') }
  ],
  mount: HanoiGame.mount
});
