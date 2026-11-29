/* Игра «Курьер»: найди кратчайший путь по карте дорог от 🏠 до 📦. Оболочка уровня — KbGame.shell.
   Карта — случайный связный граф на сетке (CourierGen.make), правильный ответ ищет алгоритм Дейкстры.
   Уровни — LEVELS.courier: cols × rows — размер сетки, extra — доля дополнительных дорог, rounds — сколько доставок. */
const CourierGen = (function () {
  'use strict';
  function make(cols, rows, extra, r) {
    r = r || Math.random;
    const n = cols * rows, nodes = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) nodes.push({ x: x + 0.5 + (r() - 0.5) * 0.4, y: y + 0.5 + (r() - 0.5) * 0.4 });
    const cand = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      if (x + 1 < cols) cand.push([i, i + 1]);
      if (y + 1 < rows) cand.push([i, i + cols]);
      if (x + 1 < cols && y + 1 < rows && r() < 0.25) cand.push(r() < 0.5 ? [i, i + cols + 1] : [i + 1, i + cols]);
    }
    // остовное дерево (все перекрёстки связаны) + часть остальных дорог
    const parent = nodes.map((_, i) => i);
    const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const order = cand.sort(() => r() - 0.5), edges = [];
    order.forEach(([a, b]) => {
      const w = 1 + Math.floor(r() * 9);
      if (find(a) !== find(b)) { parent[find(a)] = find(b); edges.push([a, b, w]); }
      else if (r() < extra) edges.push([a, b, w]);
    });
    const start = 0, goal = n - 1;
    return { nodes, edges, start, goal, cols, rows };
  }
  function adj(g) {
    const m = g.nodes.map(() => []);
    g.edges.forEach(([a, b, w]) => { m[a].push([b, w]); m[b].push([a, w]); });
    return m;
  }
  function dijkstra(g) {
    const A = adj(g), dist = g.nodes.map(() => Infinity), used = g.nodes.map(() => false);
    dist[g.start] = 0;
    for (let k = 0; k < g.nodes.length; k++) {
      let u = -1;
      for (let i = 0; i < dist.length; i++) if (!used[i] && (u < 0 || dist[i] < dist[u])) u = i;
      if (dist[u] === Infinity) break;
      used[u] = true;
      A[u].forEach(([v, w]) => { if (dist[u] + w < dist[v]) dist[v] = dist[u] + w; });
    }
    return dist[g.goal];
  }
  const weight = (g, a, b) => { const e = g.edges.find(([x, y]) => (x === a && y === b) || (x === b && y === a)); return e ? e[2] : null; };
  return { make, dijkstra, weight, adj };
})();

if (typeof Games !== 'undefined') Games.register('courier', {
  levels: true,
  tutorial: [
    { title: t('fun.cr.tut1.title'), text: t('fun.cr.tut1') },
    { title: t('fun.cr.tut2.title'), text: t('fun.cr.tut2') }
  ],
  mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const NS = 'http://www.w3.org/2000/svg';
    const svgEl = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); if (text !== undefined) e.textContent = text; return e; };
    const wrap = h('div', { class: 'cr-wrap' });
    const sumEl = h('p', { class: 'cr-sum' });
    S.area.append(wrap, sumEl);
    S.setTask(t('fun.cr.task'));
    let round = 0, g, best, path, busy = false;
    function newRound() {
      busy = false;
      if (round >= L.rounds) return S.finish();
      S.progress(round, L.rounds);
      S.setStatus('');
      g = CourierGen.make(L.cols, L.rows, L.extra);
      best = CourierGen.dijkstra(g);
      path = [g.start];
      draw();
    }
    const len = () => path.slice(1).reduce((s, v, k) => s + CourierGen.weight(g, path[k], v), 0);
    function draw() {
      const W = 100 * g.cols, H = 100 * g.rows, P = (v, a) => v * 100;
      const svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'cr-map', role: 'img', 'aria-label': t('fun.cr.map') });
      const onPath = (a, b) => path.some((v, k) => k && ((path[k - 1] === a && v === b) || (path[k - 1] === b && v === a)));
      g.edges.forEach(([a, b, w]) => {
        const A = g.nodes[a], B = g.nodes[b];
        svg.append(svgEl('line', { x1: P(A.x), y1: P(A.y), x2: P(B.x), y2: P(B.y), class: 'cr-road' + (onPath(a, b) ? ' on' : '') }));
        svg.append(svgEl('text', { x: P((A.x + B.x) / 2), y: P((A.y + B.y) / 2) + 6, class: 'cr-w' }, w));
      });
      const last = path[path.length - 1], A = CourierGen.adj(g)[last].map(x => x[0]);
      g.nodes.forEach((nd, i) => {
        const gEl = svgEl('g', { class: 'cr-node' + (i === last ? ' cur' : '') + (A.includes(i) ? ' can' : '') + (path.includes(i) ? ' visited' : ''), tabindex: '0', role: 'button', 'aria-label': i === g.start ? t('fun.cr.home') : i === g.goal ? t('fun.cr.box') : t('fun.cr.cross', { n: i }) });
        gEl.append(svgEl('circle', { cx: P(nd.x), cy: P(nd.y), r: 18 }));
        gEl.append(svgEl('text', { x: P(nd.x), y: P(nd.y) + 7, class: 'cr-icon' }, i === g.start ? '🏠' : i === g.goal ? '📦' : ''));
        gEl.addEventListener('click', () => step(i));
        gEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(i); } });
        svg.append(gEl);
      });
      wrap.innerHTML = '';
      wrap.append(svg);
      sumEl.textContent = t('fun.cr.len', { n: len() });
    }
    function step(i) {
      if (busy || S.finished) return;
      S.start();
      const last = path[path.length - 1];
      if (path.length > 1 && i === path[path.length - 2]) { path.pop(); Sound.play('click'); return draw(); }
      if (CourierGen.weight(g, last, i) === null) return S.hint(t('fun.cr.noRoad'));
      path.push(i);
      Sound.play('step');
      draw();
      if (i === g.goal) {
        const l = len();
        if (l === best) { busy = true; S.ok(t('fun.cr.best', { n: l })); round++; setTimeout(newRound, 1100); }
        else { S.mistake(t('fun.cr.longer', { n: l, d: l - best })); path = [g.start]; setTimeout(draw, 900); }
      }
    }
    newRound();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
});
