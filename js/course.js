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
      (o.m.tasks || []).forEach(t => (t.type === 'code' || t.type === 'html' || t.type === 'js' ? codes : pool).push(t));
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
      const r = Py.run(code, { inputs: ex.in || [], maxSteps: STEPS });
      if (!r.ok) return { ok: false, msg: t_('co.err', { e: r.error }), ex };
      if (normOut(r.output) !== normOut(ex.out)) return { ok: false, msg: t_('co.wrongOut'), ex, got: r.output };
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

  // ---------------------------------------------------------------- отрисовка заданий
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const codeBlock = (code, lang) => (lang && lang !== 'python'
    ? h('pre', { class: 'co-src' }, code)
    : h('div', { html: Highlight.code(code) }));

  function taskNode(tk, i, st, onDone) {
    const box = h('article', { class: 'co-task' + (st.done[i] ? ' done' : '') });
    const status = h('p', { class: 'co-status', 'aria-live': 'polite' });
    const ok = msg => {
      status.className = 'co-status ok';
      status.innerHTML = '✔ ' + rich(msg || t('co.right')) + (tk.explain ? ' <span class="muted">' + rich(tk.explain) + '</span>' : '');
      if (!st.done[i]) { st.done[i] = true; Progress.save(); Sound.play('ok'); onDone(); }
      box.classList.add('done');
    };
    const bad = msg => { status.className = 'co-status bad'; status.innerHTML = '✘ ' + rich(msg); Sound.play('bad'); };
    add(box, h('div', { class: 'co-task-head' }, h('b', null, (i + 1) + '.'), h('span', { class: 'co-kind' }, t('co.kind.' + tk.type)), st.done[i] ? h('span', { class: 'co-check' }, '✔') : null),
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
        const r = Py.run(ed.getValue(), { inputs: inputs.value ? inputs.value.split('\n') : [], maxSteps: STEPS });
        out.className = 'co-out' + (r.ok ? '' : ' bad');
        out.textContent = r.ok ? (r.output || t('co.nothing')) : '⚠ ' + r.error;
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
          h('span', { class: 'co-state' }, ready(L) ? '✅' : '⏳'))))));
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

  function page(v, g, n) {
    const L = lesson(g, n);
    if (!L) return App.go('#/course/' + g);
    head(v, [['#/course', t('co.title')], ['#/course/' + g, COURSE[g].title]], t('co.lessonN', { n }) + '. ' + L.topic,
      L.date + ' · ' + QN[L.q] + ' ' + t('co.quarter') + ' · ' + t('co.week', { n: L.w }));
    add(v, h('section', { class: 'panel co-hw' }, h('b', null, '🏠 ' + t('co.hw') + ': '), L.hw));
    if (!ready(L)) { add(v, h('p', { class: 'empty muted' }, '⏳ ' + t('co.notReady'))); return; }
    const key = g + '-' + n, st = store(key);
    const vars = variants(L);
    let vi = 0;
    const tasksBox = h('div', { class: 'co-tasks' });
    const counter = h('span', { class: 'co-counter' });
    const draw = () => {
      tasksBox.innerHTML = '';
      const list = vars[vi];
      const doneN = () => list.filter((_, i) => store(key + (L.m.control ? '-v' + vi : '')).done[i]).length;
      const s = store(key + (L.m.control ? '-v' + vi : ''));
      const upd = () => { counter.textContent = t('co.doneOf', { n: doneN(), total: list.length }); if (doneN() === list.length) { FX.confetti(); FX.toast(t('co.allDone'), '🎉'); } };
      list.forEach((tk, i) => tasksBox.append(taskNode(tk, i, s, upd)));
      counter.textContent = t('co.doneOf', { n: doneN(), total: list.length });
    };
    const games = gamesOf(L), quiz = quizOf(L);
    add(v, 
      L.m.intro ? h('section', { class: 'panel co-intro', html: rich(L.m.intro) }) : null,
      h('section', { class: 'panel' },
        h('div', { class: 'row wrap co-bar' },
          h('h2', null, '🎮 ' + t('co.gamesTitle')),
          quiz.length >= 6 ? h('a', { class: 'btn primary', href: '#/course/' + g + '/' + n + '/game' }, '🏆 ' + t('co.teamGame')) : null,
          games.map(([href, label]) => h('a', { class: 'btn', href }, label)),
          h('a', { class: 'btn ghost', href: '#/course/' + g + '/' + n + '/print' }, '🖨 ' + t('co.card')))),
      L.m.criteria ? h('section', { class: 'panel' }, h('h2', null, '📋 ' + t('co.criteria')), h('ul', null, L.m.criteria.map(c => h('li', { html: rich(c) })))) : null,
      h('div', { class: 'row wrap co-bar' }, h('h2', null, '✏️ ' + t('co.tasks')), counter,
        vars.length > 1 ? h('div', { class: 'chips' }, vars.map((_, k) => h('button', { class: 'chip' + (k === vi ? ' on' : ''), onclick: e => { vi = k; e.currentTarget.parentNode.querySelectorAll('.chip').forEach((c, j) => c.classList.toggle('on', j === k)); draw(); } }, t('co.variant', { n: k + 1 })))) : null),
      tasksBox);
    draw();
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
  return { totalCount, readyCount, index, grade, page, game, printCard, lesson, lessonsOf, variants, checkCode, checkInput, checkHTML, checkJS, runJS, normOut, GRADES };
})();
