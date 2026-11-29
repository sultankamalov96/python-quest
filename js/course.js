/* Раздел «Уроки»: календарно-тематический план 7–11 классов (data/course.js) и материалы к урокам (data/lessons.js).
   Страница урока: задания с автопроверкой, игра на уроке, командная викторина для проектора и карточка для печати.
   Виды заданий: choice — выбор ответа, input — короткий ответ (часто «что выведет программа»),
   code — программа на Python, проверяется на примерах, order — расставить строки, match — соединить пары,
   html — HTML/CSS с живым просмотром и проверкой стилей, js — функция на JavaScript (выполняется в отдельном потоке). */
const Course = (function () {
  'use strict';
  const GRADES = [7, 8, 9, 10, 11];
  const QN = ['', 'I', 'II', 'III', 'IV'];
  const LET = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

  const parseDate = s => { const [d, m, y] = s.split('.'); return new Date(+y, +m - 1, +d); };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  function lesson(g, n) {
    const C = COURSE[g], r = C && C.lessons[n - 1];
    if (!r) return null;
    return { g, n, q: r[1], w: r[2], topic: r[3], hw: r[4], date: r[5], d: parseDate(r[5]), m: (typeof LESSONS !== 'undefined' && LESSONS[g + '-' + n]) || null };
  }
  const lessonsOf = g => COURSE[g].lessons.map(r => lesson(g, r[0]));
  const ready = L => !!(L && L.m);
  // как append, но массивы раскладываются, а null и false пропускаются (как в h())
  const add = (el, ...kids) => kids.flat(Infinity).forEach(k => { if (k !== null && k !== undefined && k !== false) el.append(k); });

  // ---------------------------------------------------------------- прогресс ученика
  function store(key) {
    const s = Progress.state;
    if (!s.course) s.course = {};
    if (!s.course[key]) s.course[key] = { done: {}, code: {} };
    return s.course[key];
  }

  // ---------------------------------------------------------------- задания урока (контрольная собирается из других уроков)
  function variants(L) {
    const m = L.m;
    if (!m) return [[]];
    if (!m.control) return [m.tasks || []];
    // два варианта: задания уроков раздела по очереди, программы — по одной на вариант
    const pool = [], codes = [];
    m.control.from.forEach(n => {
      const o = lesson(L.g, n);
      if (!o || !o.m || o.m.control) return;
      (o.m.tasks || []).forEach(t => (['code', 'html', 'js', 'turtle', 'sql', 'tk', 'sheet', 'flask'].includes(t.type) ? codes : pool).push(t));
    });
    const per = m.control.count || 8, v = [[], []];
    pool.forEach((t, i) => { if (v[i % 2].length < per) v[i % 2].push(t); });
    codes.filter((_, i) => i % 3 === 0).slice(0, 4).forEach((t, i) => v[i % 2].push(t));
    return v;
  }

  // ---------------------------------------------------------------- проверка ответов
  const normOut = s => String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/^\n+|\n+$/g, '');
  const normAns = s => String(s).trim().toLowerCase().replace(/ё/g, 'е').replace(/[«»"]/g, '').replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ');
  const answers = t => [].concat(t.answer);
  const checkInput = (t, v) => answers(t).some(a => normAns(a) === normAns(v));
  const STEPS = 200000;

  // программа на Python: все примеры и обязательные конструкции
  function checkCode(t, code) {
    for (const [re, msg] of t.must || []) if (!new RegExp(re).test(code)) return { ok: false, msg };
    for (const ex of t.tests) {
      const r = Py.run(code, { inputs: ex.in || [], files: ex.files, maxSteps: STEPS });
      if (!r.ok) return { ok: false, msg: t_('co.err', { e: r.error }), ex };
      if (normOut(r.output) !== normOut(ex.out)) return { ok: false, msg: t_('co.wrongOut'), ex, got: r.output };
      // задачи на запись в файл: проверяем, что получилось на «диске»
      for (const [name, want] of Object.entries(ex.fileOut || {})) {
        if (!(name in r.files)) return { ok: false, msg: t_('co.noFile', { f: name }) };
        if (normOut(r.files[name]) !== normOut(want)) return { ok: false, msg: t_('co.wrongFile', { f: name, w: want.trim(), g: r.files[name].trim() }) };
      }
    }
    return { ok: true };
  }
  const t_ = (k, p) => t(k, p);

  // JavaScript — в отдельном потоке, чтобы бесконечный цикл не повесил страницу
  function runJS(code, exprs) {
    return new Promise(resolve => {
      let w;
      const src = 'onmessage=e=>{const out=[];console.log=(...a)=>out.push(a.map(x=>typeof x==="string"?x:JSON.stringify(x)).join(" "));' +
        'try{const r=(new Function(e.data))();postMessage({ok:true,out,r})}catch(err){postMessage({ok:false,out,err:String(err&&err.message||err)})}}';
      try { w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); }
      catch (e) { resolve({ ok: false, err: t('co.jsNoWorker') }); return; }
      const timer = setTimeout(() => { w.terminate(); resolve({ ok: false, err: t('co.jsTimeout') }); }, 2000);
      w.onmessage = m => { clearTimeout(timer); w.terminate(); resolve(m.data); };
      w.onerror = e => { clearTimeout(timer); w.terminate(); resolve({ ok: false, err: e.message }); e.preventDefault(); };
      w.postMessage(code + '\n;return [' + (exprs || []).join(',') + '];');
    });
  }
  async function checkJS(t, code) {
    const exprs = t.tests.filter(x => x.expr).map(x => 'JSON.stringify(' + x.expr + ')');
    const r = await runJS(code, exprs);
    if (!r.ok) return { ok: false, msg: t_('co.err', { e: r.err }) };
    let k = 0;
    for (const ex of t.tests) {
      if (ex.expr) {
        const got = r.r[k++];
        if (got !== JSON.stringify(ex.val)) return { ok: false, msg: t_('co.jsWrong', { e: ex.expr, w: JSON.stringify(ex.val), g: got === undefined ? 'undefined' : got }) };
      } else if (normOut(r.out.join('\n')) !== normOut(ex.out)) return { ok: false, msg: t_('co.wrongOut'), ex: { in: [], out: ex.out }, got: r.out.join('\n') };
    }
    return { ok: true };
  }

  // HTML/CSS: страница в невидимом iframe нужной ширины, проверка вычисленных стилей
  function renderFrame(html, width) {
    return new Promise(resolve => {
      const f = h('iframe', { class: 'co-hidden-frame', style: { width: (width || 900) + 'px' } });
      f.srcdoc = html;
      f.onload = () => resolve(f);
      document.body.append(f);
    });
  }
  async function checkHTML(t, code) {
    for (const [re, msg] of t.must || []) if (!new RegExp(re, 'i').test(code)) return { ok: false, msg };
    const frames = {};
    try {
      for (const c of t.checks || []) {
        const w = c.width || 900;
        if (!frames[w]) frames[w] = await renderFrame(code, w);
        const doc = frames[w].contentDocument;
        // действия «как пользователь»: ['fill', '#a', '5'], ['click', '#btn']
        for (const [act, sel, val] of c.do || []) {
          const target = doc.querySelector(sel);
          if (!target) return { ok: false, msg: t_('co.htmlNoEl', { s: sel }) };
          try {
            if (act === 'fill') { target.value = val; target.dispatchEvent(new frames[w].contentWindow.Event('input', { bubbles: true })); target.dispatchEvent(new frames[w].contentWindow.Event('change', { bubbles: true })); }
            else if (act === 'click') target.click();
            else if (act === 'submit') target.dispatchEvent(new frames[w].contentWindow.Event('submit', { bubbles: true, cancelable: true }));
          } catch (e) { return { ok: false, msg: t_('co.err', { e: e.message }) }; }
          await new Promise(r => setTimeout(r, 20));
        }
        const el = doc.querySelector(c.sel);
        if (!el) return { ok: false, msg: c.msg || t_('co.htmlNoEl', { s: c.sel }) };
        for (const [prop, want] of Object.entries(c.css || {})) {
          const got = frames[w].contentWindow.getComputedStyle(el)[prop];
          if (!new RegExp(want).test(got)) return { ok: false, msg: c.msg || t_('co.htmlCss', { s: c.sel, p: prop, g: got }) };
        }
        if (c.text && !new RegExp(c.text, 'i').test(el.textContent)) return { ok: false, msg: c.msg };
      }
    } finally { Object.values(frames).forEach(f => f.remove()); }
    return { ok: true };
  }

  // ---------------------------------------------------------------- черепашка, SQL, окна tkinter
  const turtleRun = code => TurtleSim.execute(code, { x: 0, y: 0, h: 0 });
  function checkTurtle(tk, code) {
    const mine = turtleRun(code), ref = turtleRun(tk.solution);
    if (mine.error) return { ok: false, msg: t_('co.err', { e: mine.error.message }) };
    const c = TurtleSim.compare(mine.T.segs, ref.T.segs, { colors: !!tk.colors });
    return c.ok ? { ok: true } : { ok: false, msg: t_(c.wrongColor && c.wrongColor.length ? 'co.turtleColor' : !mine.T.segs.length ? 'co.turtleEmpty' : 'co.turtleDiff') };
  }
  function drawTurtle(canvas, segs, ghost) {
    const all = segs.concat(ghost || []);
    const b = TurtleSim.bbox(all.length ? all : [{ x1: -50, y1: -50, x2: 50, y2: 50 }]);
    const W = canvas.width, H = canvas.height, pad = 24;
    const k = Math.min((W - 2 * pad) / Math.max(1, b.x2 - b.x1), (H - 2 * pad) / Math.max(1, b.y2 - b.y1), 3);
    const X = x => W / 2 + (x - (b.x1 + b.x2) / 2) * k, Y = y => H / 2 - (y - (b.y1 + b.y2) / 2) * k;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    g.lineCap = 'round';
    const line = (s, color, w) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(X(s.x1), Y(s.y1)); g.lineTo(X(s.x2), Y(s.y2)); g.stroke(); };
    (ghost || []).forEach(s => line(s, '#cbd5e1', 9));
    segs.forEach(s => line(s, TurtleSim.COLORS[s.color] || s.color, 4));
  }

  function sqlTable(res) {
    if (res.changed !== undefined) return h('p', { class: 'co-sql-msg' }, t('co.sqlChanged', { n: res.changed }));
    return h('div', { class: 'co-sql-wrap' }, h('table', { class: 'co-sql' },
      h('thead', null, h('tr', null, res.cols.map(c => h('th', null, c)))),
      h('tbody', null, res.rows.length ? res.rows.map(r => h('tr', null, r.map(v => h('td', null, v === null ? 'NULL' : String(v))))) : h('tr', null, h('td', { colspan: String(res.cols.length) }, t('co.sqlEmpty'))))));
  }
  const dbTables = db => h('div', { class: 'co-sql-db' }, Object.entries(db).map(([name, tb]) => h('div', null, h('b', null, '🗂 ' + name), sqlTable({ cols: tb.cols, rows: tb.rows }))));
  function runSql(query, db) {
    const out = [];
    for (const q of query.split(/;\s*(?=\S)/).map(x => x.trim()).filter(Boolean)) out.push(SQL.run(q, db));
    return out;
  }
  function checkSql(tk, query) {
    let mine, ref;
    const myDb = SQL.clone(tk.tables), refDb = SQL.clone(tk.tables);
    try { mine = runSql(query, myDb); } catch (e) { return { ok: false, msg: t_('co.err', { e: e.message }) }; }
    ref = runSql(tk.solution, refDb);
    const last = a => a[a.length - 1];
    if (last(ref).rows) {
      if (!mine.length || !last(mine).rows) return { ok: false, msg: t_('co.sqlNeedSelect') };
      return SQL.same(last(mine), last(ref)) ? { ok: true } : { ok: false, msg: t_('co.sqlDiff'), got: last(mine) };
    }
    const norm = db => JSON.stringify(Object.keys(db).sort().map(k => [k.toLowerCase(), db[k].cols.map(c => c.toLowerCase()), db[k].rows.map(r => JSON.stringify(r)).sort()]));
    return norm(myDb) === norm(refDb) ? { ok: true } : { ok: false, msg: t_('co.sqlState') };
  }

  // tkinter: запуск, затем «нажатия» по тестам — заполнить поля, нажать кнопку, найти надпись
  function tkWidgets(root) { const out = []; const walk = w => { out.push(w); (w.children || []).forEach(walk); }; if (root) walk(root); return out; }
  function tkRun(code) {
    const r = Py.run(code, { maxSteps: STEPS });
    return { r, tk: r.ctx && r.ctx.tk, ctx: r.ctx };
  }
  function tkPress(run, text) {
    const b = tkWidgets(run.tk && run.tk.root).find(w => w.kind === 'Button' && String(w.opts.text) === text);
    if (!b) return t_('co.tkNoButton', { b: text });
    const f = b.opts.command;
    if (!(f instanceof Object) || typeof f.fn !== 'function') return t_('co.tkNoCommand', { b: text });
    run.ctx.steps = 0;
    try { f.fn([], {}, run.ctx); } catch (e) { return t_('co.err', { e: e.message }); }
    return null;
  }
  function checkTk(tk, code) {
    for (const [re, msg] of tk.must || []) if (!new RegExp(re).test(code)) return { ok: false, msg };
    for (const ex of tk.tests) {
      const run = tkRun(code);
      if (!run.r.ok) return { ok: false, msg: t_('co.err', { e: run.r.error }) };
      if (!run.tk || !run.tk.root) return { ok: false, msg: t_('co.tkNoWindow') };
      if (!run.tk.ran) return { ok: false, msg: t_('co.tkNoLoop') };
      const ws = tkWidgets(run.tk.root);
      const entries = ws.filter(w => w.kind === 'Entry');
      if ((ex.fill || []).length > entries.length) return { ok: false, msg: t_('co.tkEntries', { n: ex.fill.length }) };
      (ex.fill || []).forEach((v, i) => { entries[i].value = String(v); });
      if (ex.press) { const e = tkPress(run, ex.press); if (e) return { ok: false, msg: e }; }
      if (ex.want !== undefined) {
        const texts = ws.filter(w => w.kind === 'Label').map(w => String(w.opts.text === undefined ? '' : Py.str(w.opts.text))).concat(run.ctx.tk.messages.map(m => m.text));
        if (!texts.some(x => x.trim() === String(ex.want))) return { ok: false, msg: t_('co.tkWant', { w: ex.want, f: (ex.fill || []).join(', ') || '—', b: ex.press || '—', g: texts.join(' | ') || '—' }) };
      }
    }
    return { ok: true };
  }
  // окно tkinter на странице: надписи, кнопки и поля работают «вживую»
  function tkWindow(run, out) {
    const win = h('div', { class: 'co-tk' });
    const draw = () => {
      win.innerHTML = '';
      const root = run.tk.root;
      win.append(h('div', { class: 'co-tk-title' }, h('span', null, '🪟 ' + (root.opts.title || 'tk')), h('span', { class: 'co-tk-dots' }, '— ▢ ✕')));
      const body = h('div', { class: 'co-tk-body' });
      const build = (w, host) => {
        const kids = w.children.filter(c => c.place);
        const grid = kids.some(c => c.place.how === 'grid');
        const box = h('div', { class: grid ? 'co-tk-grid' : 'co-tk-pack' });
        kids.forEach(c => {
          const st = {};
          if (c.opts.bg) st.background = String(c.opts.bg);
          if (c.opts.fg) st.color = String(c.opts.fg);
          if (c.opts.font) { const f = Py.toJS(c.opts.font); const size = Array.isArray(f) ? f[1] : (String(f).match(/\d+/) || [])[0]; if (size) st.fontSize = (+size * 1.3) + 'px'; }
          if (grid) { st.gridRow = String((c.place.kw.row || 0) + 1); st.gridColumn = String((c.place.kw.column || 0) + 1); }
          if (c.place.kw.side === 'left') st.alignSelf = 'auto';
          let el;
          const text = c.opts.text === undefined ? '' : Py.str(c.opts.text);
          if (c.kind === 'Label') el = h('span', { class: 'co-tk-label', style: st }, text);
          else if (c.kind === 'Button') el = h('button', { class: 'co-tk-btn', style: st, onclick: () => {
            const e = tkPress(run, String(c.opts.text));
            out.textContent = run.ctx.out.join('') || '';
            if (e) { out.textContent += '\n⚠ ' + e; out.classList.add('bad'); }
            draw();
          } }, text);
          else if (c.kind === 'Entry') { el = h('input', { class: 'co-tk-entry', style: st, value: c.value, 'aria-label': t('co.tkEntry') }); el.addEventListener('input', () => { c.value = el.value; }); }
          else { el = h('div', { class: 'co-tk-frame', style: st }); build(c, el); }
          if (c.place.kw.side === 'left' || c.place.kw.side === 'right') el.classList.add('side');
          box.append(el);
        });
        host.append(box);
      };
      build(root, body);
      run.tk.messages.splice(0).forEach(m => body.append(h('div', { class: 'co-tk-msg' }, (m.kind === 'showerror' ? '⛔ ' : m.kind === 'showwarning' ? '⚠️ ' : 'ℹ️ ') + m.title + ': ' + m.text)));
      win.append(body);
    };
    draw();
    return win;
  }

  // ---------------------------------------------------------------- электронная таблица (Excel) и сайт на Flask
  const cellsOf = grid => Sheet.fromRows(grid);
  // лист на странице: клик по ячейке показывает формулу, её можно изменить (Enter)
  function sheetView(sheet, opts) {
    opts = opts || {};
    const wrap = h('div', { class: 'co-sheet' });
    const refs = Object.keys(sheet.raw).concat(opts.extra || []).map(Sheet.parseRef).filter(Boolean);
    const maxR = Math.max(opts.rows || 0, ...refs.map(x => x.r)), maxC = Math.max(opts.cols || 0, ...refs.map(x => x.c));
    const bar = h('input', { class: 'input co-sheet-bar', spellcheck: 'false', placeholder: t('co.sheetBar'), 'aria-label': t('co.sheetBar'), readonly: opts.readonly || null });
    const name = h('b', { class: 'co-sheet-name' }, 'A1');
    let cur = 'A1';
    const table = h('table', { class: 'co-sheet-grid' });
    const draw = () => {
      table.innerHTML = '';
      table.append(h('tr', null, h('th'), Array.from({ length: maxC }, (_, c) => h('th', null, Sheet.colName(c + 1)))));
      for (let r = 1; r <= maxR; r++) {
        table.append(h('tr', null, h('th', null, r), Array.from({ length: maxC }, (_, c) => {
          const ref = Sheet.refName(c + 1, r), raw = sheet.get(ref);
          const isF = typeof raw === 'string' && raw.startsWith('=');
          const v = sheet.value(ref);
          return h('td', {
            class: (isF ? 'f' : '') + (ref === cur ? ' cur' : '') + ((opts.mark || []).includes(ref) ? ' mark' : '') + (Sheet.isErr(v) ? ' err' : '') + (typeof v === 'number' ? ' num' : ''),
            title: isF ? raw : null, onclick: () => { cur = ref; name.textContent = ref; bar.value = raw === undefined ? '' : String(raw); draw(); if (!opts.readonly) bar.focus(); }
          }, sheet.display(ref));
        })));
      }
      if (chartBox) { chartBox.innerHTML = ''; chartBox.append(chart(sheet, opts.chart)); }
    };
    bar.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || opts.readonly) return;
      sheet.set(cur, bar.value.trim() === '' ? undefined : bar.value.trim());
      if (opts.onChange) opts.onChange();
      draw();
    });
    const chartBox = opts.chart ? h('div', { class: 'co-chart' }) : null;
    wrap.append(h('div', { class: 'co-sheet-top' }, name, h('span', { class: 'muted' }, 'fx'), bar), h('div', { class: 'co-sheet-scroll' }, table), chartBox);
    draw();
    wrap.redraw = draw;
    return wrap;
  }
  // диаграмма по диапазонам листа: столбчатая, линейная, круговая
  function chart(sheet, c) {
    const labels = sheet.range(...c.labels.split(':')).map(r => sheet.display(r));
    const vals = sheet.range(...c.values.split(':')).map(r => { const v = sheet.value(r); return typeof v === 'number' ? v : 0; });
    const max = Math.max(1, ...vals.map(Math.abs));
    const COLORS = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#06b6d4', '#a855f7', '#84cc16', '#ec4899'];
    const box = h('figure', { class: 'co-chart-fig' }, c.title ? h('figcaption', null, c.title) : null);
    if (c.type === 'pie') {
      const total = vals.reduce((a, b) => a + Math.max(0, b), 0) || 1;
      let acc = 0;
      const stops = vals.map((v, i) => { const a = acc; acc += Math.max(0, v) / total * 360; return COLORS[i % 8] + ' ' + a + 'deg ' + acc + 'deg'; });
      box.append(h('div', { class: 'co-pie', style: { background: 'conic-gradient(' + stops.join(', ') + ')' }, role: 'img', 'aria-label': c.title || 'круговая диаграмма' }),
        h('ul', { class: 'co-legend' }, labels.map((l, i) => h('li', null, h('span', { style: { background: COLORS[i % 8] } }), l + ' — ' + Math.round(vals[i] / total * 100) + '%'))));
    } else if (c.type === 'line') {
      const W = 320, H = 140, n = vals.length;
      const pts = vals.map((v, i) => [20 + i * (W - 40) / Math.max(1, n - 1), H - 20 - v / max * (H - 40)]);
      box.innerHTML += '<svg viewBox="0 0 ' + W + ' ' + H + '" class="co-line-chart" role="img"><polyline fill="none" stroke="#6366f1" stroke-width="3" points="' + pts.map(p => p.join(',')).join(' ') + '"/>' +
        pts.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4" fill="#6366f1"/><text x="' + p[0] + '" y="' + (H - 4) + '" font-size="10" text-anchor="middle" fill="currentColor">' + Highlight.esc(labels[i]) + '</text><text x="' + p[0] + '" y="' + (p[1] - 8) + '" font-size="10" text-anchor="middle" fill="currentColor">' + vals[i] + '</text>').join('') + '</svg>';
    } else {
      box.append(h('div', { class: 'co-bars' }, vals.map((v, i) => h('div', { class: 'co-bar-col' },
        h('span', { class: 'co-bar-val' }, Number.isInteger(v) ? v : v.toFixed(1)),
        h('span', { class: 'co-bar', style: { height: Math.max(2, v / max * 120) + 'px', background: COLORS[i % 8] } }),
        h('span', { class: 'co-bar-lab' }, labels[i])))));
    }
    return box;
  }
  // проверка формулы: значения в ячейке (и при копировании — во всём диапазоне) совпадают с эталоном
  function checkSheet(tk, formula) {
    formula = String(formula || '').trim();
    if (!formula.startsWith('=')) return { ok: false, msg: t_('co.sheetEq') };
    for (const [re, msg] of tk.must || []) if (!new RegExp(re, 'i').test(formula)) return { ok: false, msg };
    const base = Sheet.parseRef(tk.cell);
    const targets = tk.fill ? Sheet.create({}).range(...tk.fill.split(':')) : [tk.cell];
    const mine = Sheet.create(cellsOf(tk.grid)), ref = Sheet.create(cellsOf(tk.grid));
    targets.forEach(cell => {
      const p = Sheet.parseRef(cell), dr = p.r - base.r, dc = p.c - base.c;
      mine.set(cell, Sheet.shift(formula, dr, dc));
      ref.set(cell, Sheet.shift(tk.solution, dr, dc));
    });
    for (const cell of targets) {
      const a = mine.value(cell), b = ref.value(cell);
      if (Sheet.isErr(a)) return { ok: false, msg: t_('co.sheetErr', { c: cell, e: a.err }), sheet: mine };
      const same = typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : String(a).toLowerCase() === String(b).toLowerCase();
      if (!same) return { ok: false, msg: t_('co.sheetDiff', { c: cell, g: mine.display(cell), w: ref.display(cell) }), sheet: mine };
    }
    return { ok: true, sheet: mine };
  }

  // Flask: запуск программы и запросы к страницам
  const stripTags = s => String(s).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  function checkFlask(tk, code) {
    for (const [re, msg] of tk.must || []) if (!new RegExp(re).test(code)) return { ok: false, msg };
    const r = Py.run(code, { maxSteps: STEPS });
    if (!r.ok) return { ok: false, msg: t_('co.err', { e: r.error }) };
    if (!r.ctx.flask || !r.ctx.flask.routes.length) return { ok: false, msg: t_('co.flaskNoRoutes') };
    for (const ex of tk.tests) {
      const res = Py.flaskRequest(r.ctx, ex.path);
      const text = stripTags(res.body);
      if (res.status !== 200 || !text.includes(ex.want)) return { ok: false, msg: t_('co.flaskWant', { p: ex.path, w: ex.want, g: text.slice(0, 120) || '—' }) };
    }
    return { ok: true };
  }
  // мини-браузер: адресная строка, ссылки и формы GET внутри страницы работают
  function flaskBrowser(ctx, start) {
    const addr = h('input', { class: 'input co-br-addr', value: start || '/', spellcheck: 'false', 'aria-label': t('co.flaskAddr') });
    const frame = h('iframe', { class: 'co-br-frame', title: t('co.flaskPage') });
    const status = h('span', { class: 'co-br-status' });
    const routes = h('div', { class: 'co-br-routes' }, (ctx.flask.routes || []).map(r => h('button', { class: 'chip', onclick: () => open(r.path.replace(/<(?:int:)?(\w+)>/g, (m, n) => (m.startsWith('<int') ? '1' : n))) }, r.path)));
    const hook = '<script>document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&a.getAttribute("href")&&a.getAttribute("href").startsWith("/")){e.preventDefault();parent.postMessage({flask:a.getAttribute("href")},"*")}});' +
      'document.addEventListener("submit",e=>{e.preventDefault();const f=e.target;const q=new URLSearchParams(new FormData(f)).toString();parent.postMessage({flask:(f.getAttribute("action")||location.pathname||"/")+"?"+q},"*")});<\/script>';
    function open(url) {
      try { addr.value = decodeURIComponent(url.replace(/\+/g, ' ')); } catch (e) { addr.value = url; }
      const res = Py.flaskRequest(ctx, url);
      status.textContent = res.status === 200 ? '200 OK' : res.status + '';
      status.className = 'co-br-status' + (res.status === 200 ? '' : ' bad');
      frame.srcdoc = '<!doctype html><meta charset="utf-8"><style>body{font:15px system-ui;margin:12px;color:#111;background:#fff}</style>' + (/<[a-z]/i.test(res.body) ? res.body : '<pre style="white-space:pre-wrap">' + res.body.replace(/</g, '&lt;') + '</pre>') + hook;
    }
    const onMsg = e => { if (e.source === frame.contentWindow && e.data && e.data.flask) open(e.data.flask); };
    window.addEventListener('message', onMsg);
    App.onLeave(() => window.removeEventListener('message', onMsg));
    addr.addEventListener('keydown', e => { if (e.key === 'Enter') open(addr.value.trim() || '/'); });
    const box = h('div', { class: 'co-br' },
      h('div', { class: 'co-br-top' }, h('span', { class: 'co-br-dots' }, '● ● ●'), h('span', { class: 'muted small' }, 'http://127.0.0.1:5000'), addr, h('button', { class: 'btn small', onclick: () => open(addr.value.trim() || '/') }, '→'), status),
      frame, h('div', { class: 'co-br-foot' }, h('span', { class: 'muted small' }, t('co.flaskRoutes') + ' '), routes));
    open(start || '/');
    return box;
  }

  // ---------------------------------------------------------------- отрисовка заданий
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const codeBlock = (code, lang) => (lang && lang !== 'python' && lang !== 'pyshow'
    ? h('pre', { class: 'co-src' }, code)
    : h('div', { html: Highlight.code(code) }));

  // уровни заданий: 🟢 разминка, 🟡 тренировка, 🔴 испытание; очки за уровень
  const PTS = { 1: 5, 2: 10, 3: 15 };
  const LV_ICON = { 1: '🟢', 2: '🟡', 3: '🔴' };
  const PROG = ['code', 'html', 'js', 'turtle', 'sql', 'tk', 'sheet', 'flask'];
  const lvlOf = tk => tk.lvl || (PROG.includes(tk.type) ? 2 : 1);

  function taskNode(tk, i, st, onDone, num) {
    const lv = lvlOf(tk);
    const box = h('article', { class: 'co-task lv' + lv + (st.done[i] ? ' done' : '') });
    const status = h('p', { class: 'co-status', 'aria-live': 'polite' });
    const ok = msg => {
      status.className = 'co-status ok';
      status.innerHTML = '✔ ' + rich(msg || t('co.right')) + (tk.explain ? ' <span class="muted">' + rich(tk.explain) + '</span>' : '');
      if (!st.done[i]) {
        st.done[i] = true;
        st.pts = (st.pts || 0) + PTS[lv];
        Progress.save();
        Sound.play('ok');
        FX.toast('+' + PTS[lv] + ' ' + t('co.pts'), LV_ICON[lv]);
        onDone();
      }
      box.classList.add('done');
    };
    const bad = msg => { status.className = 'co-status bad'; status.innerHTML = '✘ ' + rich(msg); Sound.play('bad'); };
    add(box, h('div', { class: 'co-task-head' }, h('b', null, (num || i + 1) + '.'), h('span', { class: 'co-kind' }, t('co.kind.' + tk.type)),
      h('span', { class: 'co-lv' }, LV_ICON[lv] + ' ' + PTS[lv]), st.done[i] ? h('span', { class: 'co-check' }, '✔') : null),
      h('div', { class: 'co-q', html: rich(tk.q) }));
    if (tk.code && tk.type !== 'code') add(box, codeBlock(tk.code, tk.lang));

    if (tk.type === 'choice') {
      const opts = h('div', { class: 'co-opts' });
      mix(tk.options.map((o, k) => [o, k === 0])).forEach(([o, right], k) => opts.append(h('button', {
        class: 'btn co-opt', onclick: e => {
          if (right) { e.currentTarget.classList.add('right'); ok(); }
          else { e.currentTarget.classList.add('wrong'); bad(t('co.wrongChoice')); }
        }
      }, h('b', null, LET[k] + ') '), h('span', { html: rich(o) }))));
      add(box, opts);
    } else if (tk.type === 'input') {
      const inp = h('input', { class: 'input co-input', autocomplete: 'off', spellcheck: 'false', placeholder: t('co.answerPh'), 'aria-label': t('co.answerPh') });
      const check = () => (checkInput(tk, inp.value) ? ok() : bad(inp.value.trim() ? t('co.wrongInput') : t('co.empty')));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      add(box, h('div', { class: 'row co-row' }, inp, h('button', { class: 'btn primary', onclick: check }, t('co.check'))));
    } else if (tk.type === 'order') {
      const left = h('div', { class: 'co-order-pool' }), right = h('div', { class: 'co-order-ans' });
      const draw = (pool, ans) => {
        left.innerHTML = ''; right.innerHTML = '';
        pool.forEach((l, k) => left.append(h('button', { class: 'co-line', onclick: () => { ans.push(l); pool.splice(k, 1); draw(pool, ans); } }, l)));
        ans.forEach((l, k) => right.append(h('button', { class: 'co-line in', onclick: () => { pool.push(l); ans.splice(k, 1); draw(pool, ans); } }, (k + 1) + '. ' + l)));
        if (!ans.length) right.append(h('span', { class: 'muted' }, t('co.orderHint')));
      };
      let pool = mix(tk.lines), ans = [];
      draw(pool, ans);
      add(box, h('div', { class: 'co-order' }, left, right), h('div', { class: 'row' },
        h('button', { class: 'btn primary', onclick: () => (ans.length === tk.lines.length && ans.every((l, k) => l === tk.lines[k]) ? ok() : bad(ans.length < tk.lines.length ? t('co.orderAll') : t('co.orderWrong'))) }, t('co.check')),
        h('button', { class: 'btn small ghost', onclick: () => { pool = mix(tk.lines); ans = []; draw(pool, ans); } }, '↺')));
    } else if (tk.type === 'match') {
      const rights = mix(tk.pairs.map(p => p[1]));
      const sels = tk.pairs.map(([a]) => {
        const s = h('select', { class: 'input' }, [h('option', { value: '' }, '—')].concat(rights.map(r => h('option', { value: r }, r))));
        return [a, s];
      });
      add(box, h('div', { class: 'co-match' }, sels.map(([a, s]) => h('label', null, h('b', { html: rich(a) }), s))),
        h('button', { class: 'btn primary', onclick: () => {
          const wrong = sels.filter(([a, s], k) => s.value !== tk.pairs[k][1]).length;
          wrong ? bad(t('co.matchWrong', { n: wrong })) : ok();
        } }, t('co.check')));
    } else if (tk.type === 'code') {
      const edHost = h('div', { class: 'co-editor' });
      const inputs = h('textarea', { class: 'input co-inputs', rows: '2', spellcheck: 'false', placeholder: t('co.inputsPh'), 'aria-label': t('co.inputsPh') });
      if (tk.tests[0] && tk.tests[0].in) inputs.value = tk.tests[0].in.join('\n');
      const out = h('pre', { class: 'co-out' });
      add(box, h('div', { class: 'co-examples' }, tk.tests.slice(0, 2).map((ex, k) => h('div', { class: 'co-ex' },
        h('span', { class: 'muted' }, t('co.example', { n: k + 1 })),
        ex.in && ex.in.length ? h('pre', null, t('co.exIn') + '\n' + ex.in.join('\n')) : null,
        h('pre', null, t('co.exOut') + '\n' + (ex.out || t('co.nothing')))))), edHost);
      const ed = Editor.create(edHost, { value: st.code[i] !== undefined ? st.code[i] : (tk.starter || ''), onChange(v) { st.code[i] = v; Progress.save(); } });
      const run = () => {
        const r = Py.run(ed.getValue(), { inputs: inputs.value ? inputs.value.split('\n') : [], files: tk.tests[0] && tk.tests[0].files, maxSteps: STEPS });
        out.className = 'co-out' + (r.ok ? '' : ' bad');
        out.textContent = (r.ok ? (r.output || t('co.nothing')) : '⚠ ' + r.error) + filesNote(r, tk.tests[0] && tk.tests[0].files);
      };
      const check = () => {
        const r = checkCode(tk, ed.getValue());
        if (r.ok) return ok(t('co.codeOk', { n: tk.tests.length }));
        bad(r.msg + (r.ex ? '<br>' + t('co.exIn') + ' <code>' + Highlight.esc((r.ex.in || []).join(' ⏎ ') || '—') + '</code> · ' + t('co.need') + ' <code>' + Highlight.esc(r.ex.out || '—') + '</code>' + (r.got !== undefined ? ' · ' + t('co.got') + ' <code>' + Highlight.esc(r.got.trim() || '—') + '</code>' : '') : ''));
      };
      add(box, h('label', { class: 'co-label' }, t('co.inputs'), inputs),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: run }, '▶ ' + t('co.run')), h('button', { class: 'btn primary', onclick: check }, '✔ ' + t('co.check')),
          App.teacher && tk.solution ? h('button', { class: 'btn small ghost', onclick: () => ed.setValue(tk.solution) }, '👁 ' + t('co.solution')) : null), out);
    } else if (tk.type === 'html' || tk.type === 'js') {
      const ta = h('textarea', { class: 'input co-src-edit', rows: '10', spellcheck: 'false', 'aria-label': t('co.codeField') });
      ta.value = st.code[i] !== undefined ? st.code[i] : (tk.starter || '');
      ta.addEventListener('keydown', e => {
        if (e.key === 'Tab') { e.preventDefault(); const a = ta.selectionStart; ta.value = ta.value.slice(0, a) + '  ' + ta.value.slice(ta.selectionEnd); ta.setSelectionRange(a + 2, a + 2); }
      });
      const out = tk.type === 'html' ? h('iframe', { class: 'co-preview', title: t('co.preview') }) : h('pre', { class: 'co-out' });
      let timer = null;
      const preview = () => { if (tk.type === 'html') out.srcdoc = ta.value; };
      ta.addEventListener('input', () => { st.code[i] = ta.value; Progress.save(); clearTimeout(timer); timer = setTimeout(preview, 300); });
      preview();
      const check = async () => {
        const r = tk.type === 'html' ? await checkHTML(tk, ta.value) : await checkJS(tk, ta.value);
        if (r.ok) return ok();
        bad(r.msg + (r.ex ? '<br>' + t('co.need') + ' <code>' + Highlight.esc(r.ex.out) + '</code> · ' + t('co.got') + ' <code>' + Highlight.esc((r.got || '').trim() || '—') + '</code>' : ''));
      };
      const runJsOut = async () => { const r = await runJS(ta.value, []); out.className = 'co-out' + (r.ok ? '' : ' bad'); out.textContent = r.ok ? (r.out.join('\n') || t('co.nothing')) : '⚠ ' + r.err; };
      add(box, h('div', { class: 'co-web' + (tk.type === 'html' ? '' : ' js') }, ta, out),
        h('div', { class: 'row wrap' },
          tk.type === 'js' ? h('button', { class: 'btn', onclick: runJsOut }, '▶ ' + t('co.run')) : null,
          h('button', { class: 'btn primary', onclick: check }, '✔ ' + t('co.check')),
          App.teacher && tk.solution ? h('button', { class: 'btn small ghost', onclick: () => { ta.value = tk.solution; st.code[i] = ta.value; preview(); } }, '👁 ' + t('co.solution')) : null));
    }
    if (tk.type === 'sheet') {
      const sh = Sheet.create(cellsOf(tk.grid));
      const targets = tk.fill ? sh.range(...tk.fill.split(':')) : [tk.cell];
      const holder = h('div');
      const draw = s => { holder.innerHTML = ''; holder.append(sheetView(s, { readonly: true, mark: targets, extra: targets, chart: tk.chart })); };
      draw(sh);
      const inp = h('input', { class: 'input co-input co-formula', spellcheck: 'false', placeholder: '=…', 'aria-label': t('co.sheetFormula', { c: tk.cell }) });
      inp.value = st.code[i] !== undefined ? st.code[i] : '';
      inp.addEventListener('input', () => { st.code[i] = inp.value; Progress.save(); });
      const check = () => { const r = checkSheet(tk, inp.value); if (r.sheet) draw(r.sheet); r.ok ? ok() : bad(r.msg); };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      add(box, holder, h('div', { class: 'row co-row' }, h('b', null, tk.cell + (tk.fill ? ' (' + t('co.sheetFill', { r: tk.fill }) + ')' : '') + ':'), inp, h('button', { class: 'btn primary', onclick: check }, t('co.check')),
        App.teacher ? h('button', { class: 'btn small ghost', onclick: () => { inp.value = tk.solution; } }, '👁 ' + t('co.solution')) : null));
    }
    if (tk.type === 'flask') {
      const edHost = h('div', { class: 'co-editor' });
      add(box, edHost);
      const ed = Editor.create(edHost, { value: st.code[i] !== undefined ? st.code[i] : (tk.starter || ''), onChange(v) { st.code[i] = v; Progress.save(); } });
      if (tk.tests[0]) add(box, h('p', { class: 'muted small' }, t('co.flaskCheck', { p: tk.tests.map(x => x.path).join(', ') })));
      const view = h('div', { class: 'co-run-view' }), out = h('pre', { class: 'co-out' });
      const run = () => {
        view.innerHTML = ''; out.className = 'co-out'; out.textContent = '';
        const r = Py.run(ed.getValue(), { maxSteps: STEPS });
        if (!r.ok) { out.className = 'co-out bad'; out.textContent = '⚠ ' + r.error; return; }
        if (r.ctx.flask && r.ctx.flask.routes.length) view.append(flaskBrowser(r.ctx, tk.tests[0] ? tk.tests[0].path : '/'));
        else out.textContent = t('co.flaskNoRoutes');
      };
      add(box, h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: run }, '▶ ' + t('co.flaskRun')), h('button', { class: 'btn primary', onclick: () => { const r = checkFlask(tk, ed.getValue()); run(); r.ok ? ok() : bad(r.msg); } }, '✔ ' + t('co.check')),
        App.teacher && tk.solution ? h('button', { class: 'btn small ghost', onclick: () => ed.setValue(tk.solution) }, '👁 ' + t('co.solution')) : null), view, out);
    }
    if (tk.type === 'turtle' || tk.type === 'tk' || tk.type === 'sql') {
      let get;
      if (tk.type === 'sql') {
        const ta = h('textarea', { class: 'input co-src-edit mini', rows: '4', spellcheck: 'false', 'aria-label': t('co.codeField') });
        ta.value = st.code[i] !== undefined ? st.code[i] : (tk.starter || '');
        ta.addEventListener('input', () => { st.code[i] = ta.value; Progress.save(); });
        get = () => ta.value;
        add(box, h('details', { class: 'co-sql-tables', open: true }, h('summary', null, '🗂 ' + t('co.sqlTables')), dbTables(tk.tables)), ta);
        if (App.teacher && tk.solution) add(box, h('button', { class: 'btn small ghost', onclick: () => { ta.value = tk.solution; st.code[i] = ta.value; } }, '👁 ' + t('co.solution')));
      } else {
        const edHost = h('div', { class: 'co-editor' });
        add(box, edHost);
        const ed = Editor.create(edHost, { value: st.code[i] !== undefined ? st.code[i] : (tk.starter || ''), onChange(v) { st.code[i] = v; Progress.save(); } });
        get = () => ed.getValue();
        if (App.teacher && tk.solution) add(box, h('button', { class: 'btn small ghost', onclick: () => ed.setValue(tk.solution) }, '👁 ' + t('co.solution')));
      }
      const view = h('div', { class: 'co-run-view' }), out = h('pre', { class: 'co-out' });
      if (tk.type === 'turtle') {
        const cv = h('canvas', { class: 'co-turtle', width: '480', height: '320' });
        view.append(h('p', { class: 'muted small' }, t('co.turtleGoal')), cv);
        drawTurtle(cv, [], turtleRun(tk.solution).T.segs);
      }
      if (tk.type === 'tk' && tk.tests[0]) add(box, h('p', { class: 'muted small' }, t('co.tkCheck', { f: (tk.tests[0].fill || []).join(', ') || '—', b: tk.tests[0].press || '—', w: tk.tests[0].want === undefined ? '—' : tk.tests[0].want })));
      const run = () => {
        out.textContent = ''; out.className = 'co-out';
        if (tk.type === 'turtle') {
          const r = turtleRun(get());
          view.innerHTML = '';
          const cv = h('canvas', { class: 'co-turtle', width: '480', height: '320' });
          view.append(cv); drawTurtle(cv, r.T.segs, turtleRun(tk.solution).T.segs);
          if (r.error) { out.className = 'co-out bad'; out.textContent = '⚠ ' + r.error.message; }
        } else if (tk.type === 'sql') {
          view.innerHTML = '';
          try { const db = SQL.clone(tk.tables); runSql(get(), db).forEach(x => view.append(sqlTable(x))); }
          catch (e) { out.className = 'co-out bad'; out.textContent = '⚠ ' + e.message; }
        } else {
          view.innerHTML = '';
          const tr = tkRun(get());
          out.textContent = tr.r.ok ? tr.r.output : '⚠ ' + tr.r.error;
          if (!tr.r.ok) out.className = 'co-out bad';
          else if (tr.tk && tr.tk.root) view.append(tkWindow(tr, out));
        }
      };
      const check = () => {
        const r = tk.type === 'turtle' ? checkTurtle(tk, get()) : tk.type === 'sql' ? checkSql(tk, get()) : checkTk(tk, get());
        run();
        r.ok ? ok() : bad(r.msg);
      };
      add(box, h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: run }, '▶ ' + t('co.run')), h('button', { class: 'btn primary', onclick: check }, '✔ ' + t('co.check'))), view, out);
    }
    // подсказки по шагам: первая только наталкивает, последняя почти решает
    if (tk.hints && tk.hints.length) {
      const list = h('ol', { class: 'co-hints' });
      let shown = 0;
      const btn = h('button', { class: 'btn small ghost co-hint-btn', onclick: () => {
        list.append(h('li', { html: rich(tk.hints[shown]) }));
        shown++;
        Sound.play('hint');
        if (shown >= tk.hints.length) btn.hidden = true;
        else btn.textContent = '💡 ' + t('co.hintMore', { n: shown + 1, total: tk.hints.length });
      } }, '💡 ' + t('co.hint', { total: tk.hints.length }));
      add(box, h('div', { class: 'co-hint-box' }, btn, list));
    }
    add(box, status);
    if (st.done[i]) { status.className = 'co-status ok'; status.textContent = '✔ ' + t('co.doneBefore'); }
    return box;
  }

  // ---------------------------------------------------------------- страницы
  function head(v, crumbs, title, sub) {
    add(v, h('div', { class: 'page-head' },
      h('div', { class: 'co-crumbs' }, crumbs.map(([href, txt], k) => [k ? ' › ' : '', href ? h('a', { href }, txt) : h('span', null, txt)]).flat()),
      h('h1', null, title), sub ? h('p', { class: 'lead' }, sub) : null));
  }

  // ближайший урок каждого класса — от сегодняшнего дня
  const nextOf = g => lessonsOf(g).find(L => L.d >= today()) || null;

  function index(v) {
    head(v, [], '📚 ' + t('co.title'), t('co.lead'));
    const total = GRADES.reduce((s, g) => s + COURSE[g].lessons.length, 0);
    const done = GRADES.reduce((s, g) => s + lessonsOf(g).filter(ready).length, 0);
    add(v, 
      h('section', { class: 'panel' }, h('h2', null, '🗓 ' + t('co.next')),
        h('div', { class: 'co-next' }, GRADES.map(g => {
          const L = nextOf(g);
          return L ? h('a', { class: 'co-next-card' + (ready(L) ? ' ready' : ''), href: '#/course/' + g + '/' + L.n },
            h('b', null, COURSE[g].title), h('span', { class: 'muted' }, L.date + ' · ' + t('co.lessonN', { n: L.n })), h('span', null, L.topic),
            h('span', { class: 'co-badge' }, ready(L) ? '✅ ' + t('co.ready') : '⏳ ' + t('co.soon'))) : null;
        }))),
      h('div', { class: 'co-grades' }, GRADES.map(g => {
        const all = lessonsOf(g), r = all.filter(ready).length;
        return h('a', { class: 'co-grade', href: '#/course/' + g },
          h('span', { class: 'co-grade-n' }, g), h('b', null, COURSE[g].title), h('span', { class: 'muted small' }, COURSE[g].note),
          h('span', { class: 'bar' }, h('span', { style: { width: (r / all.length * 100) + '%' } })),
          h('span', { class: 'small' }, t('co.readyOf', { n: r, total: all.length })));
      })),
      h('p', { class: 'muted' }, t('co.total', { n: done, total })));
  }

  function grade(v, g) {
    if (!COURSE[g]) return App.go('#/course');
    head(v, [['#/course', t('co.title')]], COURSE[g].title, COURSE[g].note);
    const nx = nextOf(g);
    [1, 2, 3, 4].forEach(q => {
      const list = lessonsOf(g).filter(L => L.q === q);
      add(v, h('section', { class: 'panel' }, h('h2', null, QN[q] + ' ' + t('co.quarter')),
        h('div', { class: 'co-list' }, list.map(L => h(ready(L) ? 'a' : 'div', {
          class: 'co-row-l' + (ready(L) ? ' ready' : '') + (nx && nx.n === L.n ? ' next' : '') + (L.d < today() ? ' past' : ''),
          href: ready(L) ? '#/course/' + g + '/' + L.n : null
        },
          h('span', { class: 'co-n' }, L.n), h('span', { class: 'co-date' }, L.date),
          h('span', { class: 'co-topic' }, L.topic, nx && nx.n === L.n ? h('span', { class: 'co-badge next' }, t('co.nextBadge')) : null),
          h('span', { class: 'co-state' }, ready(L) ? (starsOf(L) ? h('span', { class: 'co-stars small', title: t('co.starsLabel') }, starLine(starsOf(L))) : '✅') : '⏳'))))));
    });
  }

  function gamesOf(L) {
    const out = [];
    (L.m.games || []).forEach(gm => {
      if (gm.game) out.push([gm.level ? '#/game/' + gm.game + '/' + gm.level : '#/game/' + gm.game, Games.ICONS[gm.game] + ' ' + (gm.label || t('game.' + gm.game))]);
      else if (gm.test) out.push(['#/tests/' + gm.test, '📝 ' + (gm.label || EXAMS[gm.test].title)]);
      else if (gm.puzzles) out.push(['#/puzzles/' + gm.puzzles, '🧩 ' + (gm.label || t('topic.' + gm.puzzles))]);
    });
    return out;
  }
  const quizOf = L => {
    const own = variants(L).flat().filter(x => x.type === 'choice' || x.type === 'input');
    return own.concat(L.m.quiz || []);
  };

  // ---------------------------------------------------------------- живые примеры: можно менять код и запускать
  // lang: python (по умолчанию), html — живой просмотр, js — вывод console.log, text/css — только показать
  // после запуска показываем файлы, которые программа создала или изменила
  function filesNote(r, before) {
    const changed = Object.keys(r.files || {}).filter(k => !before || before[k] !== r.files[k]);
    return changed.map(k => '\n\n📄 ' + k + ':\n' + r.files[k]).join('');
  }
  function runner(code, lang, inputs, opts) {
    opts = opts || {};
    lang = lang || 'python';
    const box = h('div', { class: 'co-run' + (opts.fixed ? ' fixed' : '') });
    if (lang === 'text' || lang === 'css') { add(box, h('pre', { class: 'co-src' }, code)); return box; }
    if (lang === 'pyshow') { add(box, codeBlock(code)); return box; }
    if (lang === 'sheet') {
      const sh = Sheet.create(cellsOf(opts.grid || []));
      add(box, h('p', { class: 'muted small' }, t('co.sheetHint')), sheetView(sh, { chart: opts.chart, cols: opts.cols, rows: opts.rows }));
      return box;
    }
    if (lang === 'flask') {
      let get = () => code;
      if (opts.fixed) add(box, codeBlock(code));
      else { const host = h('div', { class: 'co-mini' }); add(box, host); const ed = Editor.create(host, { value: code }); get = () => ed.getValue(); }
      const view = h('div', { class: 'co-run-view' }), out = h('pre', { class: 'co-out' });
      const run = () => {
        view.innerHTML = ''; out.className = 'co-out'; out.textContent = '';
        const r = Py.run(get(), { maxSteps: STEPS });
        if (!r.ok) { out.className = 'co-out bad'; out.textContent = '⚠ ' + r.error; return; }
        if (!r.ctx.flask || !r.ctx.flask.routes.length) { out.textContent = (r.output || '') + t('co.flaskNoRoutes'); return; }
        out.textContent = r.output;
        view.append(flaskBrowser(r.ctx, opts.path || '/'));
      };
      add(box, h('div', { class: 'row wrap' }, h('button', { class: 'btn small' + (opts.fixed ? '' : ' primary'), onclick: run }, '▶ ' + t('co.flaskRun'))), view, out);
      return box;
    }
    if (lang === 'turtle' || lang === 'tk' || lang === 'sql') {
      let get = () => code;
      if (opts.fixed) add(box, codeBlock(code, lang === 'sql' ? 'sql' : null));
      else if (lang === 'sql') {
        const ta = h('textarea', { class: 'input co-src-edit mini', rows: String(Math.min(8, code.split('\n').length + 1)), spellcheck: 'false', 'aria-label': t('co.codeField') });
        ta.value = code; get = () => ta.value; add(box, ta);
      } else { const host = h('div', { class: 'co-mini' }); add(box, host); const ed = Editor.create(host, { value: code }); get = () => ed.getValue(); }
      if (lang === 'sql' && opts.tables) add(box, h('details', { class: 'co-sql-tables' }, h('summary', null, '🗂 ' + t('co.sqlTables')), dbTables(opts.tables)));
      const view = h('div', { class: 'co-run-view' });
      const out = h('pre', { class: 'co-out' });
      const run = () => {
        view.innerHTML = ''; out.textContent = ''; out.className = 'co-out';
        if (lang === 'turtle') {
          const r = turtleRun(get());
          const cv = h('canvas', { class: 'co-turtle', width: '480', height: '320' });
          view.append(cv); drawTurtle(cv, r.T.segs);
          if (r.error) { out.className = 'co-out bad'; out.textContent = '⚠ ' + r.error.message; }
        } else if (lang === 'sql') {
          try {
            const db = SQL.clone(opts.tables || {});
            const res = runSql(get(), db);
            res.forEach(x => view.append(sqlTable(x)));
            if (res.some(x => x.changed !== undefined)) view.append(h('p', { class: 'muted small' }, t('co.sqlAfter')), dbTables(db));
          } catch (e) { out.className = 'co-out bad'; out.textContent = '⚠ ' + e.message; }
        } else {
          const tr = tkRun(get());
          out.textContent = tr.r.ok ? tr.r.output : '⚠ ' + tr.r.error;
          if (!tr.r.ok) out.className = 'co-out bad';
          else if (tr.tk && tr.tk.root) view.append(tkWindow(tr, out));
          else out.textContent += t('co.tkNoWindow');
        }
      };
      add(box, opts.ask ? h('p', { class: 'co-ask' }, '🤔 ' + opts.ask) : null, h('div', { class: 'row wrap' }, h('button', { class: 'btn small' + (opts.fixed ? '' : ' primary'), onclick: run }, '▶ ' + t('co.run'))), view, out);
      return box;
    }
    const out = lang === 'html' ? h('iframe', { class: 'co-preview mini', title: t('co.preview') }) : h('pre', { class: 'co-out' });
    let get;
    if (opts.fixed) {
      add(box, codeBlock(code, lang));
      get = () => code;
    } else if (lang === 'python') {
      const host = h('div', { class: 'co-mini' });
      add(box, host);
      const ed = Editor.create(host, { value: code });
      get = () => ed.getValue();
    } else {
      const ta = h('textarea', { class: 'input co-src-edit mini', rows: String(Math.min(14, code.split('\n').length + 1)), spellcheck: 'false', 'aria-label': t('co.codeField') });
      ta.value = code;
      if (lang === 'html') ta.addEventListener('input', () => { out.srcdoc = ta.value; });
      get = () => ta.value;
      if (lang === 'html') { add(box, h('div', { class: 'co-web' }, ta, out)); out.srcdoc = code; return box; }
      add(box, ta);
    }
    if (lang === 'html') { out.srcdoc = code; add(box, out); return box; }
    let inp = null;
    if (inputs && inputs.length) {
      inp = h('textarea', { class: 'input co-inputs', rows: String(inputs.length), spellcheck: 'false', 'aria-label': t('co.inputsPh') });
      inp.value = inputs.join('\n');
      if (!opts.fixed) add(box, h('label', { class: 'co-label' }, t('co.inputs'), inp));
    }
    const run = async () => {
      if (lang === 'js') {
        const r = await runJS(get(), []);
        out.className = 'co-out' + (r.ok ? '' : ' bad');
        out.textContent = r.ok ? (r.out.join('\n') || t('co.nothing')) : '⚠ ' + r.err;
        return;
      }
      const r = Py.run(get(), { inputs: inp ? inp.value.split('\n') : [], files: opts.files, maxSteps: STEPS });
      out.className = 'co-out' + (r.ok ? '' : ' bad');
      out.textContent = (r.ok ? (r.output || t('co.nothing')) : '⚠ ' + r.error) + filesNote(r, opts.files);
    };
    add(box, opts.ask ? h('p', { class: 'co-ask' }, '🤔 ' + opts.ask) : null,
      h('div', { class: 'row wrap' }, h('button', { class: 'btn small' + (opts.fixed ? '' : ' primary'), onclick: run }, '▶ ' + t('co.run')),
        inputs && inputs.length && opts.fixed ? h('span', { class: 'muted small' }, t('co.exIn') + ' ' + inputs.join(' ⏎ ')) : null),
      out);
    return box;
  }

  function stepNode(sp, k) {
    return h('article', { class: 'co-step' },
      h('div', { class: 'co-step-head' }, h('span', { class: 'co-step-pic', 'aria-hidden': 'true' }, sp.pic || '💡'),
        h('div', null, h('span', { class: 'co-step-n' }, t('co.step', { n: k + 1 })), h('h3', null, sp.title))),
      sp.text ? h('div', { class: 'co-step-text', html: rich(sp.text) }) : null,
      sp.files ? h('div', { class: 'co-files' }, Object.entries(sp.files).map(([n, c]) => h('div', null, h('b', null, '📄 ' + n), h('pre', { class: 'co-src' }, c)))) : null,
      sp.code || sp.grid ? runner(sp.code || '', sp.grid ? 'sheet' : sp.lang, sp.inputs, { ask: sp.ask, files: sp.files, tables: sp.tables, grid: sp.grid, chart: sp.chart, path: sp.path, cols: sp.cols, rows: sp.rows }) : null);
  }

  function mistakeNode(m) {
    return h('article', { class: 'co-mistake' },
      h('div', { class: 'co-mis-grid' },
        h('div', { class: 'co-mis bad' }, h('b', null, '✘ ' + t('co.misBad')), runner(m.bad, m.lang, m.inputs, { fixed: true, tables: m.tables, files: m.files })),
        h('div', { class: 'co-mis good' }, h('b', null, '✔ ' + t('co.misGood')), runner(m.good, m.lang, m.inputs, { fixed: true, tables: m.tables, files: m.files }))),
      h('p', { class: 'co-mis-why', html: '💬 ' + rich(m.why) }));
  }

  // звёзды урока — по доле набранных очков (у контрольной — лучший вариант)
  function starsOf(L) {
    const s = Progress.state.course || {};
    const one = (list, st) => {
      if (!st || !list.length) return [0, 0];
      const all = list.reduce((a, tk) => a + PTS[lvlOf(tk)], 0);
      const got = list.reduce((a, tk, i) => a + (st.done[i] ? PTS[lvlOf(tk)] : 0), 0);
      return [got, all];
    };
    const key = L.g + '-' + L.n;
    const res = variants(L).map((list, vi) => one(list, s[key + (L.m.control ? '-v' + vi : '')]));
    const best = res.reduce((a, b) => (b[1] && b[0] / b[1] > (a[1] ? a[0] / a[1] : -1) ? b : a), [0, 0]);
    return best[1] ? Math.floor(3 * best[0] / best[1] + 1e-9) : 0;
  }
  const starLine = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  function page(v, g, n) {
    const L = lesson(g, n);
    if (!L) return App.go('#/course/' + g);
    head(v, [['#/course', t('co.title')], ['#/course/' + g, COURSE[g].title]], t('co.lessonN', { n }) + '. ' + L.topic,
      L.date + ' · ' + QN[L.q] + ' ' + t('co.quarter') + ' · ' + t('co.week', { n: L.w }));
    if (!ready(L)) { add(v, h('section', { class: 'panel co-hw' }, h('b', null, '🏠 ' + t('co.hw') + ': '), L.hw), h('p', { class: 'empty muted' }, '⏳ ' + t('co.notReady'))); return; }
    const m = L.m, key = g + '-' + n;
    const vars = variants(L);
    let vi = 0;
    const tasksBox = h('div', { class: 'co-tasks' });
    const counter = h('span', { class: 'co-counter' });
    const stars = h('span', { class: 'co-stars', 'aria-label': t('co.starsLabel') });
    const stOf = () => store(key + (m.control ? '-v' + vi : ''));
    const refresh = () => {
      const list = vars[vi], s = stOf();
      const doneN = list.filter((_, i) => s.done[i]).length;
      counter.textContent = t('co.doneOf', { n: doneN, total: list.length }) + ' · ' + t('co.ptsOf', { n: s.pts || 0 });
      stars.textContent = starLine(starsOf(L));
      return doneN === list.length;
    };
    const draw = () => {
      tasksBox.innerHTML = '';
      const list = vars[vi], s = stOf();
      // сначала разминка, потом тренировка, потом испытание; номер задания сохраняется в прогрессе
      const order = list.map((tk, i) => [tk, i]).sort((a, b) => lvlOf(a[0]) - lvlOf(b[0]) || a[1] - b[1]);
      let lastLv = 0;
      order.forEach(([tk, i], k) => {
        const lv = lvlOf(tk);
        if (lv !== lastLv) { tasksBox.append(h('h3', { class: 'co-lv-head lv' + lv }, LV_ICON[lv] + ' ' + t('co.lv' + lv), h('span', { class: 'muted small' }, ' · ' + t('co.lvPts', { n: PTS[lv] })))); lastLv = lv; }
        tasksBox.append(taskNode(tk, i, s, () => {
          if (refresh()) { FX.confetti(); Sound.play('win'); FX.toast(t('co.allDone'), '🏅'); }
          App.updateScore();
        }, k + 1));
      });
      refresh();
    };
    const games = gamesOf(L), quiz = quizOf(L);
    const sections = [];
    const sec = (id, icon, title, ...kids) => { const el = h('section', { class: 'panel co-sec', id: 'co-' + id }, h('h2', null, icon + ' ' + title), ...kids); sections.push([id, icon, title, el]); return el; };
    const storyEl = m.story ? h('section', { class: 'panel co-story' }, h('span', { class: 'co-hero', 'aria-hidden': 'true' }, m.hero || '🎬'),
      h('div', null, h('b', { class: 'co-story-title' }, t('co.story')), h('div', { html: rich(m.story) }))) : null;
    const stepsEl = m.steps && m.steps.length ? sec('steps', '📖', t('co.steps'), h('p', { class: 'muted' }, t('co.stepsLead')), h('div', { class: 'co-steps' }, m.steps.map(stepNode))) : null;
    const misEl = m.mistakes && m.mistakes.length ? sec('mistakes', '⚠️', t('co.mistakes'), m.mistakes.map(mistakeNode)) : null;
    const sheetEl = m.intro ? sec('sheet', '📌', m.control ? t('co.controlAbout') : t('co.sheet'), h('div', { class: 'co-intro', html: rich(m.intro) })) : null;
    const reviewEl = m.control ? h('div', { class: 'co-review' }, h('b', null, '📚 ' + t('co.review') + ' '),
      m.control.from.map(k => { const o = lesson(g, k); return o && ready(o) ? h('a', { class: 'chip', href: '#/course/' + g + '/' + k }, k + '. ' + o.topic) : null; })) : null;
    if (reviewEl && sheetEl) sheetEl.append(reviewEl);
    const critEl = m.criteria ? sec('criteria', '📋', t('co.criteria'), h('ul', null, m.criteria.map(c => h('li', { html: rich(c) })))) : null;
    const tasksEl = sec('tasks', '✏️', t('co.tasks'),
      h('div', { class: 'row wrap co-bar' }, stars, counter,
        vars.length > 1 ? h('div', { class: 'chips' }, vars.map((_, k) => h('button', { class: 'chip' + (k === vi ? ' on' : ''), onclick: e => { vi = k; e.currentTarget.parentNode.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('on', j === k)); draw(); } }, t('co.variant', { n: k + 1 })))) : null),
      tasksBox);
    const skillSt = store(key);
    if (!skillSt.skills) skillSt.skills = {};
    const skillsEl = m.skills && m.skills.length ? sec('skills', '✅', t('co.skills'), h('p', { class: 'muted' }, t('co.skillsLead')),
      h('div', { class: 'co-skills' }, m.skills.map((sk, k) => {
        const cb = h('input', { type: 'checkbox', onchange: e => { skillSt.skills[k] = e.target.checked; Progress.save(); if (m.skills.every((_, j) => skillSt.skills[j])) FX.toast(t('co.skillsAll'), '💪'); } });
        cb.checked = !!skillSt.skills[k];
        return h('label', { class: 'co-skill' }, cb, h('span', { html: rich(sk) }));
      }))) : null;
    const playEl = sec('play', '🎮', t('co.gamesTitle'), h('div', { class: 'row wrap co-bar' },
      quiz.length >= 4 ? h('a', { class: 'btn primary', href: '#/course/' + g + '/' + n + '/blitz' }, '⚡ ' + t('co.blitz')) : null,
      quiz.length >= 6 ? h('a', { class: 'btn', href: '#/course/' + g + '/' + n + '/game' }, '🏆 ' + t('co.teamGame')) : null,
      games.map(([href, label]) => h('a', { class: 'btn', href }, label)),
      h('a', { class: 'btn ghost', href: '#/course/' + g + '/' + n + '/print' }, '🖨 ' + t('co.card'))));
    const hwEl = sec('hw', '🏠', t('co.hw'), h('p', null, L.hw));
    hwEl.classList.add('co-hw');
    // карта урока: быстрый переход к разделам (без смены #адреса — он занят роутером)
    const mapEl = h('nav', { class: 'co-map', 'aria-label': t('co.map') }, sections.map(([id, icon, title, el]) =>
      h('button', { class: 'chip', onclick: () => el.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, icon + ' ' + title)));
    add(v, mapEl, storyEl, stepsEl, misEl, sheetEl, critEl, tasksEl, skillsEl, playEl, hwEl);
    draw();
  }

  // ---------------------------------------------------------------- блиц: 60 секунд, вопросы урока, личный рекорд
  function blitz(v, g, n) {
    const L = lesson(g, n);
    if (!L || !ready(L)) return App.go('#/course/' + g);
    const st = store(g + '-' + n);
    const pool = quizOf(L);
    head(v, [['#/course', t('co.title')], ['#/course/' + g, COURSE[g].title], ['#/course/' + g + '/' + n, t('co.lessonN', { n })]], '⚡ ' + t('co.blitz'), L.topic);
    const box = h('div', { class: 'co-blitz' });
    add(v, box);
    let timer = 0;
    App.onLeave(() => clearInterval(timer));
    function intro() {
      box.innerHTML = '';
      add(box, h('p', { class: 'lead' }, t('co.blitzLead')), h('p', null, '🏅 ' + t('co.record', { n: st.blitz || 0 })),
        h('button', { class: 'btn primary', onclick: play }, '▶ ' + t('co.start')));
    }
    function play() {
      const LEN = 60;
      let score = 0, wrong = 0, qs = mix(pool), k = 0, busy = false;
      const end = Date.now() + LEN * 1000;
      const bar = h('span', { class: 'co-blitz-bar' }), clock = h('b', { class: 'co-blitz-clock' }), sc = h('b', { class: 'co-blitz-score' }, '0');
      const card = h('div', { class: 'co-blitz-card' });
      box.innerHTML = '';
      add(box, h('div', { class: 'co-blitz-top' }, h('span', null, '⏱ ', clock), h('span', { class: 'bar' }, bar), h('span', null, '✔ ', sc)), card);
      const tick = () => {
        const left = Math.max(0, end - Date.now());
        clock.textContent = Math.ceil(left / 1000);
        bar.style.width = (left / LEN / 10) + '%';
        if (!left) finish();
      };
      const answer = right => {
        if (busy) return;
        busy = true;
        if (right) { score++; sc.textContent = score; Sound.play('coin'); card.classList.add('ok'); }
        else { wrong++; Sound.play('bad'); card.classList.add('bad'); }
        setTimeout(() => { busy = false; k++; next(); }, right ? 350 : 1100);
      };
      function next() {
        if (Date.now() >= end) return;
        if (k >= qs.length) { qs = mix(pool); k = 0; }
        const q = qs[k];
        card.className = 'co-blitz-card';
        card.innerHTML = '';
        add(card, h('div', { class: 'co-game-q', html: rich(q.q) }), q.code ? codeBlock(q.code, q.lang) : null);
        if (q.type === 'choice') {
          add(card, h('div', { class: 'co-game-opts' }, mix(q.options.map((o, j) => [o, j === 0])).map(([o, right], j) =>
            h('button', { class: 'btn co-game-opt', onclick: e => { e.currentTarget.classList.add(right ? 'right' : 'wrong'); if (!right) card.querySelectorAll('.co-game-opt').forEach(b => { if (b.dataset.r) b.classList.add('right'); }); answer(right); }, 'data-r': right ? '1' : null },
              h('b', null, LET[j] + ') '), h('span', { html: rich(o) })))));
        } else {
          const inp = h('input', { class: 'input co-input', autocomplete: 'off', spellcheck: 'false', placeholder: t('co.answerPh'), 'aria-label': t('co.answerPh') });
          const go = () => { const r = checkInput(q, inp.value); if (!r) add(card, h('p', { class: 'co-status bad' }, t('co.rightWas') + ' ' + answers(q)[0])); answer(r); };
          inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
          add(card, h('div', { class: 'row co-row' }, inp, h('button', { class: 'btn primary', onclick: go }, t('co.check'))));
          setTimeout(() => inp.focus(), 30);
        }
      }
      function finish() {
        clearInterval(timer);
        const old = st.blitz || 0;
        const rec = score > old;
        if (rec) { st.blitz = score; st.pts = (st.pts || 0) + (score - old) * 2; Progress.save(); App.updateScore(); FX.confetti(); Sound.play('win'); }
        box.innerHTML = '';
        add(box, h('h2', null, (rec ? '🏅 ' + t('co.newRecord') : '⏱ ' + t('co.timeUp'))),
          h('p', { class: 'lead' }, t('co.blitzResult', { n: score, w: wrong })),
          rec && old ? h('p', null, t('co.blitzPts', { n: (score - old) * 2 })) : null,
          h('p', null, '🏅 ' + t('co.record', { n: st.blitz || 0 })),
          h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', onclick: play }, '↺ ' + t('co.again')), h('a', { class: 'btn', href: '#/course/' + g + '/' + n }, t('co.back'))));
      }
      timer = setInterval(tick, 200);
      tick();
      next();
    }
    intro();
  }

  // ---------------------------------------------------------------- командная викторина для проектора
  function game(v, g, n) {
    const L = lesson(g, n);
    if (!L || !ready(L)) return App.go('#/course/' + g);
    const qs = mix(quizOf(L));
    head(v, [['#/course', t('co.title')], ['#/course/' + g, COURSE[g].title], ['#/course/' + g + '/' + n, t('co.lessonN', { n })]], '🏆 ' + t('co.teamGame'), L.topic);
    const box = h('div', { class: 'co-game' });
    add(v, box);
    const teams = ['Команда 1', 'Команда 2'].map(name => ({ name, score: 0 }));
    function setup() {
      box.innerHTML = '';
      const list = h('div', { class: 'co-teams-setup' });
      const draw = () => {
        list.innerHTML = '';
        teams.forEach((tm, k) => list.append(h('div', { class: 'row' }, h('input', { class: 'input', value: tm.name, 'aria-label': t('co.teamName'), oninput: e => { tm.name = e.target.value; } }),
          teams.length > 2 ? h('button', { class: 'btn small ghost', onclick: () => { teams.splice(k, 1); draw(); } }, '✕') : null)));
      };
      draw();
      add(box, h('p', { class: 'lead' }, t('co.gameLead', { n: qs.length })), list,
        h('div', { class: 'row wrap' },
          h('button', { class: 'btn', onclick: () => { if (teams.length < 4) { teams.push({ name: 'Команда ' + (teams.length + 1), score: 0 }); draw(); } } }, '＋ ' + t('co.addTeam')),
          h('button', { class: 'btn primary', onclick: () => turn(0) }, '▶ ' + t('co.start'))));
    }
    function scores(cur) {
      return h('div', { class: 'co-scores' }, teams.map((tm, k) => h('div', { class: 'co-score' + (k === cur ? ' cur' : '') }, h('b', null, tm.name), h('span', null, tm.score))));
    }
    function turn(k) {
      if (k >= qs.length) return finish();
      const q = qs[k], team = k % teams.length;
      box.innerHTML = '';
      const res = h('p', { class: 'co-game-res', 'aria-live': 'polite' });
      const next = h('button', { class: 'btn primary', hidden: true, onclick: () => turn(k + 1) }, t('co.nextQ') + ' →');
      const award = right => {
        if (right) { teams[team].score++; Sound.play('ok'); res.className = 'co-game-res ok'; res.innerHTML = '✔ ' + t('co.plus', { t: Highlight.esc(teams[team].name) }); }
        else { Sound.play('bad'); res.className = 'co-game-res bad'; res.innerHTML = '✘ ' + t('co.rightWas') + ' <b>' + rich(q.type === 'input' ? answers(q)[0] : q.options[0]) + '</b>'; }
        box.querySelector('.co-scores').replaceWith(scores(team));
        next.hidden = false;
      };
      add(box, scores(team),
        h('p', { class: 'muted' }, t('co.qOf', { n: k + 1, total: qs.length }) + ' · ' + t('co.answers', { t: teams[team].name })),
        h('div', { class: 'co-game-q', html: rich(q.q) }),
        q.code ? codeBlock(q.code, q.lang) : null,
        q.type === 'choice'
          ? h('div', { class: 'co-game-opts' }, mix(q.options.map((o, j) => [o, j === 0])).map(([o, right], j) => h('button', { class: 'btn co-game-opt', onclick: e => {
            if (!next.hidden) return;
            e.currentTarget.classList.add(right ? 'right' : 'wrong');
            award(right);
          } }, h('b', null, LET[j] + ') '), h('span', { html: rich(o) }))))
          : h('div', { class: 'row wrap' },
            h('button', { class: 'btn', onclick: e => { e.currentTarget.textContent = t('co.answer') + ': ' + answers(q)[0]; } }, '👁 ' + t('co.showAnswer')),
            h('button', { class: 'btn primary', onclick: () => { if (next.hidden) award(true); } }, '✔ ' + t('co.correct')),
            h('button', { class: 'btn', onclick: () => { if (next.hidden) award(false); } }, '✘ ' + t('co.incorrect'))),
        res, next);
    }
    function finish() {
      box.innerHTML = '';
      const best = Math.max(...teams.map(x => x.score));
      FX.confetti();
      Sound.play('win');
      add(box, h('h2', null, '🏆 ' + teams.filter(x => x.score === best).map(x => x.name).join(', ')), scores(-1),
        h('div', { class: 'row wrap' }, h('button', { class: 'btn primary', onclick: () => { teams.forEach(x => { x.score = 0; }); setup(); } }, '↺ ' + t('co.again')),
          h('a', { class: 'btn', href: '#/course/' + g + '/' + n }, t('co.back'))));
    }
    setup();
  }

  // ---------------------------------------------------------------- карточка для печати
  function printCard(v, g, n) {
    const L = lesson(g, n);
    if (!L || !ready(L)) return App.go('#/course/' + g);
    v.classList.add('print-view');
    const vars = variants(L);
    const keyLines = [];
    const taskPrint = (tk, i, vn) => {
      const el = h('article', { class: 'pr-task' }, h('p', null, h('b', null, (i + 1) + '. '), h('span', { html: rich(tk.q) })));
      if (tk.code && tk.type !== 'code') add(el, codeBlock(tk.code, tk.lang));
      let key = '';
      if (tk.type === 'choice') {
        const order = mix(tk.options.map((o, k) => [o, k]));
        add(el, h('div', { class: 'pr-opts' }, order.map(([o], k) => h('span', { html: '☐ ' + LET[k] + ') ' + rich(o) }))));
        key = LET[order.findIndex(x => x[1] === 0)];
      } else if (tk.type === 'input') { add(el, h('p', null, t('co.answer') + ': ______________________')); key = answers(tk)[0]; }
      else if (tk.type === 'order') {
        const sh = mix(tk.lines.map((l, k) => [l, k]));
        add(el, h('ol', { class: 'pr-lines', type: 'a' }, sh.map(([l]) => h('li', null, h('code', null, l)))), h('p', null, t('co.orderPrint')));
        key = tk.lines.map(l => 'abcdefgh'[sh.findIndex(x => x[0] === l)]).join(', ');
      } else if (tk.type === 'match') {
        const rs = mix(tk.pairs.map(p => p[1]));
        add(el, h('div', { class: 'pr-match' }, h('ol', null, tk.pairs.map(p => h('li', { html: rich(p[0]) }))), h('ol', { type: 'a' }, rs.map(r => h('li', null, r)))));
        key = tk.pairs.map((p, k) => (k + 1) + '–' + 'abcdefgh'[rs.indexOf(p[1])]).join(', ');
      } else {
        const ex = tk.tests && tk.tests[0];
        if (ex && tk.type === 'code') add(el, h('p', { class: 'small' }, t('co.example', { n: 1 }) + ': ' + t('co.exIn') + ' ' + ((ex.in || []).join(' ⏎ ') || '—') + ' → ' + t('co.exOut') + ' ' + (ex.out || '—').replace(/\n/g, ' ⏎ ')));
        add(el, h('div', { class: 'pr-lines-box' }));
        key = tk.solution ? '\n' + tk.solution : '';
      }
      keyLines.push([vn, i + 1, key]);
      return el;
    };
    add(v, 
      h('div', { class: 'no-print pr-bar' },
        h('a', { class: 'btn', href: '#/course/' + g + '/' + n }, '← ' + t('co.back')),
        h('button', { class: 'btn primary', onclick: () => window.print() }, '🖨 ' + t('exam.print')),
        h('span', { class: 'muted' }, t('co.printNote'))),
      vars.map((list, vn) => h('div', { class: 'pr-sheet' },
        h('div', { class: 'pr-head' }, h('b', null, COURSE[g].title + ' · ' + t('co.lessonN', { n }) + ' · ' + L.topic + (vars.length > 1 ? ' · ' + t('co.variant', { n: vn + 1 }) : '')), h('span', null, t('exam.nameLine'))),
        list.map((tk, i) => taskPrint(tk, i, vn)))),
      App.teacher ? h('div', { class: 'pr-sheet pr-answers' }, h('h2', null, t('exam.key') + ' · ' + t('co.lessonN', { n })),
        keyLines.map(([vn, i, k]) => h('p', { class: 'co-key' }, h('b', null, (vars.length > 1 ? t('co.variant', { n: vn + 1 }) + ', ' : '') + '№' + i + ': '), k.startsWith('\n') ? h('pre', null, k.slice(1)) : k)),
        L.m.criteria ? [h('h3', null, t('co.criteria')), h('ul', null, L.m.criteria.map(c => h('li', { html: rich(c) })))] : null) : null);
  }

  const totalCount = () => GRADES.reduce((s, g) => s + COURSE[g].lessons.length, 0);
  const readyCount = () => GRADES.reduce((s, g) => s + lessonsOf(g).filter(ready).length, 0);
  const points = () => Object.values(Progress.state.course || {}).reduce((a, x) => a + (x.pts || 0), 0);
  return { checkSheet, checkFlask, checkTurtle, checkSql, checkTk, runSql, points, starsOf, lvlOf, blitz, totalCount, readyCount, index, grade, page, game, printCard, lesson, lessonsOf, variants, checkCode, checkInput, checkHTML, checkJS, runJS, normOut, GRADES };
})();
