/* Игра «Клавиатура и мышь» (4–6 классы): основные клавиши, сочетания Ctrl + C / V / Z, щелчки, перетаскивание, прокрутка.
   Ученик выполняет задания настоящей клавиатурой и мышью, игра следит за нажатиями и событиями мыши.
   Уровни — в data/levels.js (LEVELS.keyboard): kind — вид задания, time — секунд на третью звезду, maxErr — ошибок на вторую. */
const KbGame = (function () {
  'use strict';

  // ---------------------------------------------------------------- экранная клавиатура (раскладка ЙЦУКЕН)
  // [code, подпись, латинская буква в углу, ширина]
  const ROWS = [
    [['Backquote', 'Ё'], ['Digit1', '1'], ['Digit2', '2'], ['Digit3', '3'], ['Digit4', '4'], ['Digit5', '5'], ['Digit6', '6'], ['Digit7', '7'], ['Digit8', '8'], ['Digit9', '9'], ['Digit0', '0'], ['Minus', '-'], ['Equal', '='], ['Backspace', 'Backspace', '', 2]],
    [['Tab', 'Tab', '', 1.5], ['KeyQ', 'Й', 'Q'], ['KeyW', 'Ц', 'W'], ['KeyE', 'У', 'E'], ['KeyR', 'К', 'R'], ['KeyT', 'Е', 'T'], ['KeyY', 'Н', 'Y'], ['KeyU', 'Г', 'U'], ['KeyI', 'Ш', 'I'], ['KeyO', 'Щ', 'O'], ['KeyP', 'З', 'P'], ['BracketLeft', 'Х'], ['BracketRight', 'Ъ'], ['Backslash', '\\', '', 1.5]],
    [['CapsLock', 'Caps Lock', '', 1.8], ['KeyA', 'Ф', 'A'], ['KeyS', 'Ы', 'S'], ['KeyD', 'В', 'D'], ['KeyF', 'А', 'F'], ['KeyG', 'П', 'G'], ['KeyH', 'Р', 'H'], ['KeyJ', 'О', 'J'], ['KeyK', 'Л', 'K'], ['KeyL', 'Д', 'L'], ['Semicolon', 'Ж'], ['Quote', 'Э'], ['Enter', 'Enter', '', 2.2]],
    [['ShiftLeft', 'Shift', '', 2.4], ['KeyZ', 'Я', 'Z'], ['KeyX', 'Ч', 'X'], ['KeyC', 'С', 'C'], ['KeyV', 'М', 'V'], ['KeyB', 'И', 'B'], ['KeyN', 'Т', 'N'], ['KeyM', 'Ь', 'M'], ['Comma', 'Б'], ['Period', 'Ю'], ['Slash', '.'], ['ShiftRight', 'Shift', '', 2.6]],
    [['ControlLeft', 'Ctrl', '', 1.6], ['MetaLeft', 'Win', '', 1.3], ['AltLeft', 'Alt', '', 1.3], ['Space', 'Пробел', '', 6.6], ['AltRight', 'Alt', '', 1.3], ['ControlRight', 'Ctrl', '', 1.6]]
  ];
  // блок справа: Delete над стрелками
  const SIDE = [[['Delete', 'Delete', '', 1.4]], [], [['', '', '', 1], ['ArrowUp', '↑'], ['', '', '', 1]], [['ArrowLeft', '←'], ['ArrowDown', '↓'], ['ArrowRight', '→']]];

  function Keyboard() {
    const el = h('div', { class: 'kb-board', 'aria-hidden': 'true' });
    const keys = {};
    const row = (r, cls) => h('div', { class: 'kb-row ' + (cls || '') }, r.map(([code, label, lat, w]) => {
      const k = h('div', { class: 'kb-key' + (code ? '' : ' empty'), style: { flexGrow: String(w || 1), flexBasis: (w || 1) * 2.2 + 'em' } },
        h('span', { class: 'kb-label' }, label || ''), lat ? h('span', { class: 'kb-lat' }, lat) : null);
      if (code) keys[code] = k;
      return k;
    }));
    el.append(h('div', { class: 'kb-main' }, ROWS.map(r => row(r))), h('div', { class: 'kb-side' }, SIDE.map(r => row(r, 'side'))));
    const group = code => (code === 'Shift' ? ['ShiftLeft', 'ShiftRight'] : code === 'Ctrl' ? ['ControlLeft', 'ControlRight'] : [code]);
    return {
      el,
      // подсветить клавиши-цели (несколько — для сочетаний)
      glow(codes) {
        Object.values(keys).forEach(k => k.classList.remove('glow'));
        [].concat(codes || []).forEach(c => group(c).forEach(x => keys[x] && keys[x].classList.add('glow')));
      },
      press(code, ok) {
        const k = keys[code];
        if (!k) return;
        k.classList.remove('ok', 'bad', 'down');
        void k.offsetWidth;
        k.classList.add(ok === undefined ? 'down' : ok ? 'ok' : 'bad');
        setTimeout(() => k.classList.remove('ok', 'bad', 'down'), 350);
      }
    };
  }

  // ---------------------------------------------------------------- вспомогательное
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // клавиша события: Shift и Ctrl без левой/правой, Delete на ноутбуках Mac — fn + delete
  function keyOf(e) {
    if (e.key === 'Delete') return 'Delete';
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') return 'Shift';
    if (e.code === 'ControlLeft' || e.code === 'ControlRight') return 'Ctrl';
    return e.code;
  }
  const ctrlOf = e => e.ctrlKey || e.metaKey;   // на Mac вместо Ctrl — Cmd
  const LABEL = { Enter: 'Enter', Shift: 'Shift', CapsLock: 'Caps Lock', Backspace: 'Backspace', Delete: 'Delete', Space: 'Пробел', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  const MAIN_KEYS = Object.keys(LABEL);

  // ---------------------------------------------------------------- оболочка уровня: задание, статус, ошибки, время, звёзды
  // opts.touchOk — игра работает и пальцем (без предупреждения «нужна клавиатура»)
  function shell(host, ctx, opts) {
    opts = opts || {};
    const L = ctx.levelData;
    const task = h('div', { class: 'kb-task' });
    const status = h('div', { class: 'rb-status', 'aria-live': 'polite' });
    const area = h('div', { class: 'kb-area' });
    const info = h('div', { class: 'kb-info' });
    const goalsEl = h('ul', { class: 'rb-goals' });
    host.append(h('div', { class: 'kb-layout' },
      h('div', { class: 'kb-head' },
        h('b', null, t('robot.19') + ctx.level + t('app.1') + ctx.levelCount + ': ' + L.title),
        L.topic ? h('span', { class: 'kb-topic' }, t('kb.topic.' + L.topic)) : null),
      h('p', { class: 'rb-task', html: rich(L.hint) }),
      task, area, status, info, goalsEl,
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn small', onclick: () => ctx.goLevel(ctx.level) }, '↺ ' + t('kb.restart')),
        ctx.level > 1 ? h('button', { class: 'btn small ghost', onclick: () => ctx.goLevel(ctx.level - 1) }, t('robot.20') + (ctx.level - 1)) : null,
        h('button', { class: 'btn small ghost', onclick: ctx.levels }, t('robot.21')),
        ctx.level < ctx.levelCount ? h('button', { class: 'btn small ghost', onclick: () => ctx.goLevel(ctx.level + 1) }, t('kb.nextLevel')) : null)));

    // на телефоне без клавиатуры и мыши большинство заданий не выполнить
    if (!opts.touchOk && window.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches) {
      area.before(h('p', { class: 'kb-warn' }, '⚠ ' + t('kb.needPc')));
    }

    let started = 0, pausedAt = 0, pausedTotal = 0, done = false, mistakes = 0, count = 0, total = 0, tick = null;
    const secs = () => (started ? Math.round(((done || Date.now()) - started - pausedTotal) / 1000) : 0);
    const goalText = () => [
      '✅ ' + t('kb.goal.done'),
      L.moves ? '👣 ' + t('kb.goal.moves', { n: L.moves }) : '🎯 ' + t('kb.goal.errors', { n: L.maxErr }),
      '⏱ ' + t('kb.goal.time', { n: L.time })
    ];
    const S = {
      L, area, task,
      start() { if (!started) { started = Date.now(); tick = setInterval(S.drawInfo, 1000); } },
      setTask(text) { task.innerHTML = ''; task.append(h('div', { html: rich(text) })); },
      setStatus(msg, kind) { status.className = 'rb-status' + (kind ? ' ' + kind : ''); status.innerHTML = msg ? rich(msg) : ''; },
      ok(msg) { S.setStatus('✔ ' + (msg || t('kb.right')), 'ok'); Sound.play('ok'); },
      mistake(msg) { S.start(); mistakes++; S.setStatus('✘ ' + msg, 'bad'); Sound.play('bad'); S.drawInfo(); },
      hint(msg) { S.setStatus('💡 ' + msg, ''); },
      progress(n, of) { count = n; total = of; S.drawInfo(); },
      moves: 0,
      drawInfo() {
        info.textContent = (total ? t('kb.progress', { n: count, total }) + ' · ' : '') +
          (L.moves ? t('kb.moves', { n: S.moves }) : t('kb.errors', { n: mistakes })) + ' · ' + t('kb.time', { n: secs() });
        goalsEl.innerHTML = '';
        goalText().forEach(g => goalsEl.append(h('li', null, '☆ ' + g)));
      },
      finish() {
        if (done) return;
        done = Date.now();
        clearInterval(tick);
        const time = secs();
        const met = [true, L.moves ? S.moves <= L.moves : mistakes <= L.maxErr, time <= L.time];
        const stars = met.filter(Boolean).length;
        goalsEl.innerHTML = '';
        goalText().forEach((g, i) => goalsEl.append(h('li', { class: met[i] ? 'ok' : '' }, (met[i] ? '★ ' : '☆ ') + g)));
        S.drawInfo = () => {};
        info.textContent = (L.moves ? t('kb.moves', { n: S.moves }) : t('kb.errors', { n: mistakes })) + ' · ' + t('kb.time', { n: time });
        const gain = ctx.finishLevel(stars, stars * 40);
        Sound.play('level');
        FX.confetti();
        const last = ctx.level >= ctx.levelCount;
        ctx.modal({
          title: t('kb.win'),
          body: h('div', { class: 'rb-win' },
            h('div', { class: 'rb-win-stars', html: starsHTML(stars) }),
            h('p', null, (L.moves ? t('kb.moves', { n: S.moves }) : t('kb.errors', { n: mistakes })) + ', ' + t('kb.time', { n: time }) + '.'),
            h('p', null, gain ? '+' + gain + t('robot.31') : t('robot.32')),
            stars < 3 ? h('p', { class: 'muted' }, t('robot.33')) : null),
          actions: [
            { label: t('kb.again'), onclick: () => ctx.goLevel(ctx.level) },
            last ? { label: t('robot.21'), primary: true, onclick: ctx.levels } : { label: t('robot.36'), primary: true, onclick: () => ctx.goLevel(ctx.level + 1) }
          ]
        });
      },
      pause() { if (started && !done && !pausedAt) pausedAt = Date.now(); },
      resume() { if (pausedAt) { pausedTotal += Date.now() - pausedAt; pausedAt = 0; } },
      destroy() { clearInterval(tick); },
      get finished() { return !!done; }
    };
    S.drawInfo();
    return S;
  }

  // ================================================================ виды заданий
  const KINDS = {};

  // ---------------------------------------------------------------- найди клавишу (по названию или по действию)
  KINDS.find = (S, L) => {
    const kb = Keyboard();
    S.area.append(kb.el);
    const order = mix(MAIN_KEYS);
    let i = 0, wait = false, lastDown = { code: '', at: 0 };
    function next() {
      if (i >= order.length) return S.finish();
      const k = order[i];
      S.progress(i, order.length);
      if (L.mode === 'name') { S.setTask(t('kb.find.press', { k: LABEL[k] })); kb.glow(L.glow ? k : null); }
      else S.setTask('**' + t('kb.desc.' + k) + '**');
      wait = false;
    }
    function hit(k, code) {
      if (wait || S.finished) return;
      S.start();
      const target = order[i];
      if (k === target) {
        kb.press(code, true);
        S.ok(L.mode === 'name' ? t('kb.right') : t('kb.find.itWas', { k: LABEL[k] }));
        wait = true;
        i++;
        setTimeout(next, 650);
      } else if (MAIN_KEYS.includes(k)) {
        kb.press(code, false);
        S.mistake(L.mode === 'name' ? t('kb.find.wrongName', { k: LABEL[k] }) : t('kb.find.wrongDesc', { k: LABEL[k], d: t('kb.desc.' + k) }));
      } else {
        kb.press(code);
        S.hint(t('kb.find.other'));
      }
    }
    next();
    return {
      onKey(e) {
        const k = keyOf(e);
        if (['Ctrl', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight'].includes(k) || e.repeat) return;
        if (MAIN_KEYS.includes(k) || k === 'Shift' || k === 'Tab') e.preventDefault();
        lastDown = { code: k, at: Date.now() };
        hit(k, e.code);
      },
      // на Mac Caps Lock при выключении даёт только keyup
      onKeyUp(e) { if (e.code === 'CapsLock' && !(lastDown.code === 'CapsLock' && Date.now() - lastDown.at < 1500)) hit('CapsLock', 'CapsLock'); }
    };
  };

  // ---------------------------------------------------------------- стрелки: котик собирает рыбок
  KINDS.arrows = (S, L) => {
    const grid = L.map.map(r => r.split(''));
    const H = grid.length, W = grid[0].length;
    let x = 0, y = 0, fish = 0, got = 0;
    grid.forEach((r, j) => r.forEach((c, i) => { if (c === 'C') { x = i; y = j; r[i] = '.'; } if (c === 'F') fish++; }));
    const field = h('div', { class: 'kb-grid' });
    field.style.setProperty('--w', W);
    S.area.append(field);
    function draw() {
      field.innerHTML = '';
      grid.forEach((r, j) => r.forEach((c, i) => field.append(h('div', { class: 'kb-cell' + (c === '#' ? ' wall' : '') },
        i === x && j === y ? '🐱' : c === 'F' ? '🐟' : c === '#' ? '🧱' : ''))));
      S.progress(got, fish);
    }
    S.setTask(t('kb.arrows.task', { n: fish }));
    draw();
    const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    return {
      onKey(e) {
        const d = D[e.code];
        if (!d) { if (MAIN_KEYS.includes(keyOf(e))) S.hint(t('kb.arrows.only')); return; }
        e.preventDefault();
        if (S.finished) return;
        S.start();
        const nx = x + d[0], ny = y + d[1];
        if (nx < 0 || ny < 0 || nx >= W || ny >= H || grid[ny][nx] === '#') { Sound.play('bad'); S.hint(t('kb.arrows.wall')); return; }
        x = nx; y = ny; S.moves++;
        if (grid[y][x] === 'F') { grid[y][x] = '.'; got++; Sound.play('coin'); } else Sound.play('step');
        draw();
        if (got === fish) S.finish();
      }
    };
  };

  // ---------------------------------------------------------------- исправь текст: стрелки, Backspace, Delete, Enter
  const EDIT_TASKS = [
    { start: 'кошкка', caret: 6, target: 'кошка', need: 'Backspace' },
    { start: 'приивет', caret: 0, target: 'привет', need: 'Delete' },
    { start: 'Кыргызстн', caret: 9, target: 'Кыргызстан', need: 'ArrowLeft' },
    { start: 'Ош Бишкек', caret: 2, target: 'Ош\nБишкек', need: 'Enter' },
    { start: 'Я люблю информатик', caret: 18, target: 'Я люблю информатику!', need: 'Shift' }
  ];
  KINDS.edit = S => {
    const ta = h('textarea', { class: 'input kb-text', rows: '3', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('kb.edit.field') });
    const goal = h('div', { class: 'kb-target' });
    S.area.append(h('div', { class: 'kb-edit' }, h('label', null, t('kb.edit.text'), ta), h('div', null, h('span', { class: 'muted' }, t('kb.edit.need')), goal)));
    let i = 0, used = new Set(), busy = false;
    function load() {
      if (i >= EDIT_TASKS.length) return S.finish();
      const k = EDIT_TASKS[i];
      used = new Set();
      ta.value = k.start;
      goal.textContent = k.target;
      S.setTask(t('kb.edit.t' + i));
      S.progress(i, EDIT_TASKS.length);
      busy = false;
      setTimeout(() => { ta.focus(); ta.setSelectionRange(k.caret, k.caret); }, 30);
    }
    ta.addEventListener('keydown', e => { S.start(); used.add(keyOf(e)); });
    ta.addEventListener('input', () => {
      if (busy) return;
      const k = EDIT_TASKS[i];
      if (ta.value !== k.target) return;
      busy = true;
      if (!used.has(k.need)) {
        S.mistake(t('kb.edit.useKey', { k: LABEL[k.need] }));
        setTimeout(load, 1600);
        return;
      }
      S.ok();
      i++;
      setTimeout(load, 700);
    });
    load();
    return {};
  };

  // ---------------------------------------------------------------- большие буквы: Shift и Caps Lock
  const CAPS_TASKS = [
    { target: 'Ош', need: 'Shift' },
    { target: 'КЫРГЫЗСТАН', need: 'CapsLock' },
    { target: 'Привет, Айбек!', need: 'Shift' },
    { target: 'АЛГОРИТМ', need: 'CapsLock' },
    { target: 'Python', need: 'Shift' }
  ];
  KINDS.caps = S => {
    const ta = h('input', { class: 'input kb-type', spellcheck: 'false', autocomplete: 'off', 'aria-label': t('kb.caps.field') });
    const goal = h('div', { class: 'kb-target big' });
    S.area.append(h('div', { class: 'kb-edit' }, h('div', null, h('span', { class: 'muted' }, t('kb.caps.type')), goal), ta));
    let i = 0, used = new Set(), wrongNow = false, busy = false, shiftHeld = false, prev = '';
    function load() {
      if (i >= CAPS_TASKS.length) return S.finish();
      const k = CAPS_TASKS[i];
      used = new Set();
      ta.value = prev = '';
      goal.textContent = k.target;
      S.setTask(t('kb.caps.t' + i));
      S.progress(i, CAPS_TASKS.length);
      busy = false; wrongNow = false;
      setTimeout(() => ta.focus(), 30);
    }
    ta.addEventListener('keydown', e => {
      S.start();
      // Caps Lock засчитываем и по нажатию самой клавиши: состояние Caps Lock браузеры сообщают не всегда
      if (e.code === 'CapsLock') used.add('CapsLock');
      if (e.key === 'Shift') shiftHeld = true;
      if (e.key.length === 1 && /\p{L}/u.test(e.key)) {
        if (e.getModifierState && e.getModifierState('CapsLock')) used.add('CapsLock');
        if (e.shiftKey) used.add('Shift');
      }
    });
    ta.addEventListener('keyup', e => { if (e.key === 'Shift') shiftHeld = false; });
    ta.addEventListener('input', () => {
      if (busy) return;
      const k = CAPS_TASKS[i], v = ta.value;
      // большая буква напечатана с зажатым Shift (на случай, если браузер не прислал букву в keydown)
      if (shiftHeld && v.length > prev.length && /\p{Lu}/u.test(v.slice(prev.length))) used.add('Shift');
      prev = v;
      const cyr = /[а-яё]/i.test(k.target);
      if (v && (cyr ? /[a-z]/i.test(v) : /[а-яё]/i.test(v))) { S.hint(t(cyr ? 'kb.caps.toRu' : 'kb.caps.toEn')); return; }
      if (!k.target.startsWith(v)) {
        if (!wrongNow) { wrongNow = true; S.mistake(t('kb.caps.typo')); }
        return;
      }
      wrongNow = false;
      S.setStatus('');
      if (v !== k.target) return;
      busy = true;
      if (!used.has(k.need)) {
        S.mistake(t('kb.caps.useKey', { k: LABEL[k.need] }));
        setTimeout(load, 1800);
        return;
      }
      S.ok();
      i++;
      setTimeout(load, 700);
    });
    load();
    return {};
  };

  // ---------------------------------------------------------------- быстрые руки: Ctrl + C / V / Z по команде
  const COMBO = { copy: ['KeyC', '📋'], paste: ['KeyV', '📥'], undo: ['KeyZ', '↩️'] };
  KINDS.combo = (S, L) => {
    const kb = Keyboard();
    const card = h('div', { class: 'kb-card' });
    S.area.append(card, kb.el);
    const order = [];
    for (let k = 0; k < L.count; k++) order.push(['copy', 'paste', 'undo'][k % 3]);
    const list = mix(order);
    let i = 0, wait = false;
    function next() {
      if (i >= list.length) return S.finish();
      const a = list[i];
      card.innerHTML = '';
      card.append(h('span', { class: 'kb-card-icon' }, COMBO[a][1]), h('b', null, t('kb.combo.' + a)));
      S.setTask(t('kb.combo.task'));
      S.progress(i, list.length);
      kb.glow(null);
      wait = false;
    }
    next();
    return {
      onKey(e) {
        if (wait || S.finished || e.repeat) return;
        const k = keyOf(e);
        if (k === 'Ctrl' || e.key === 'Meta') { kb.press(e.code); return; }
        const want = COMBO[list[i]][0];
        if (ctrlOf(e) && ['KeyC', 'KeyV', 'KeyZ'].includes(e.code)) {
          e.preventDefault();
          S.start();
          if (e.code === want) {
            kb.press(e.code, true);
            S.ok(t('kb.combo.ok', { k: 'Ctrl + ' + e.code.slice(3) }));
            wait = true; i++;
            setTimeout(next, 500);
          } else {
            kb.press(e.code, false);
            kb.glow(['Ctrl', want]);
            S.mistake(t('kb.combo.wrong', { k: 'Ctrl + ' + e.code.slice(3), a: t('kb.combo.what.' + e.code) }));
          }
        } else if (/^Key[A-Z]$/.test(e.code)) {
          S.start();
          kb.press(e.code, false);
          kb.glow(['Ctrl', want]);
          S.mistake(t('kb.combo.holdCtrl'));
        }
      }
    };
  };

  // ---------------------------------------------------------------- копируй и вставляй: выделить мышью, Ctrl + C, Ctrl + V
  const COPY_TEXT = 'Столица Кыргызстана — Бишкек. Самое большое озеро страны — Иссык-Куль. Высочайшая вершина — пик Победы. Национальный музыкальный инструмент — комуз. Самый известный эпос — «Манас».';
  const COPY_FIELDS = [['capital', 'Бишкек'], ['lake', 'Иссык-Куль'], ['peak', 'пик Победы'], ['music', 'комуз'], ['epos', 'Манас']];
  KINDS.copy = S => {
    let clip = '', done = 0;
    const src = h('p', { class: 'kb-source' }, COPY_TEXT);
    const fields = COPY_FIELDS.map(([key, answer]) => {
      const inp = h('input', { class: 'input', autocomplete: 'off', spellcheck: 'false', 'aria-label': t('kb.copy.f.' + key) });
      const row = h('label', { class: 'kb-field' }, h('span', null, t('kb.copy.f.' + key)), inp);
      inp.addEventListener('keydown', e => {
        S.start();
        if (ctrlOf(e) && e.code === 'KeyV') {
          e.preventDefault();
          if (!clip) { S.hint(t('kb.copy.noClip')); return; }
          const a = inp.selectionStart, b = inp.selectionEnd;
          inp.value = inp.value.slice(0, a) + clip + inp.value.slice(b);
          inp.setSelectionRange(a + clip.length, a + clip.length);
          check(inp, row, answer);
          return;
        }
        if (ctrlOf(e) || e.key.length > 1) return;   // стрелки, Backspace, Delete, Ctrl + Z — можно
        e.preventDefault();
        S.hint(t('kb.copy.noTyping'));
      });
      inp.addEventListener('paste', e => { e.preventDefault(); S.hint(t('kb.copy.useCtrlV')); });
      inp.addEventListener('input', () => check(inp, row, answer, true));
      return row;
    });
    function check(inp, row, answer, quiet) {
      const v = inp.value.trim();
      if (row.classList.contains('ok')) return;
      if (v === answer) {
        row.classList.add('ok');
        inp.readOnly = true;
        done++;
        S.ok(t('kb.copy.ok'));
        S.progress(done, COPY_FIELDS.length);
        if (done === COPY_FIELDS.length) setTimeout(S.finish, 500);
      } else if (!quiet && v) S.mistake(t('kb.copy.wrong', { w: v }));
    }
    S.area.append(src, h('div', { class: 'kb-form' }, fields));
    S.setTask(t('kb.copy.task'));
    S.progress(0, COPY_FIELDS.length);
    return {
      onKey(e) {
        if (ctrlOf(e) && e.code === 'KeyC') {
          const sel = String(window.getSelection ? window.getSelection() : '').trim();
          if (!sel) { S.hint(t('kb.copy.selectFirst')); return; }
          clip = sel;
          S.start();
          S.setStatus('📋 ' + t('kb.copy.copied', { w: clip.length > 30 ? clip.slice(0, 30) + '…' : clip }), '');
        }
      }
    };
  };

  // ---------------------------------------------------------------- котик на клавиатуре: Ctrl + Z
  const UNDO_TEXT = 'Мой кот Барсик любит молоко и рыбу.';
  KINDS.undo = (S, L) => {
    const card = h('div', { class: 'kb-paper' });
    const cat = h('div', { class: 'kb-cat' }, '🐈');
    S.area.append(h('div', { class: 'kb-paper-box' }, card, cat));
    let words = UNDO_TEXT.split(' '), history = [], round = 0, timer = null;
    const draw = () => { card.textContent = words.join(' '); card.classList.toggle('messy', words.join(' ') !== UNDO_TEXT); };
    const MESS = [
      w => { const k = 1 + Math.floor(Math.random() * (w.length - 1)); return w.filter((_, i) => i !== k); },
      w => { const k = Math.floor(Math.random() * w.length); const c = w.slice(); c.splice(k, 0, 'фывапролдж'); return c; },
      w => w.map((x, i) => (i === 2 ? x.toUpperCase() : x)),
      w => { const c = w.slice(); c.splice(1, 0, 'кот', 'кот'); return c; },
      w => w.map((x, i) => (i === w.length - 1 ? 'ййййй' : x))
    ];
    function mess() {
      const n = round < 2 ? 1 : 2;   // потом кот проходит дважды — нужно два раза Ctrl + Z
      cat.classList.remove('walk'); void cat.offsetWidth; cat.classList.add('walk');
      for (let k = 0; k < n; k++) { history.push(words); words = MESS[Math.floor(Math.random() * MESS.length)](words); }
      draw();
      Sound.play('bad');
      S.setTask(t(n > 1 ? 'kb.undo.twice' : 'kb.undo.once'));
      S.setStatus('');
    }
    function nextRound() {
      if (round >= L.count) return S.finish();
      S.progress(round, L.count);
      timer = setTimeout(mess, 900);
    }
    draw();
    S.setTask(t('kb.undo.wait'));
    nextRound();
    return {
      onKey(e) {
        if (S.finished) return;
        if (ctrlOf(e) && e.code === 'KeyZ') {
          e.preventDefault();
          S.start();
          if (!history.length) { S.mistake(t('kb.undo.nothing')); return; }
          words = history.pop();
          draw();
          Sound.play('click');
          if (!history.length) { S.ok(t('kb.undo.fixed')); round++; nextRound(); }
          else S.hint(t('kb.undo.more', { n: history.length }));
        } else if (ctrlOf(e) && /^Key[A-Z]$/.test(e.code)) { e.preventDefault(); S.mistake(t('kb.undo.wrong')); }
      },
      destroy() { clearTimeout(timer); }
    };
  };

  // ---------------------------------------------------------------- щелчки: один раз, дважды, правой кнопкой
  KINDS.clicks = (S, L) => {
    const arena = h('div', { class: 'kb-arena' });
    S.area.append(h('div', { class: 'kb-legend' },
      h('span', null, '🎈 — ' + t('kb.clicks.single')), h('span', null, '🎁 — ' + t('kb.clicks.double')), h('span', null, '📂 — ' + t('kb.clicks.right'))), arena);
    const TYPES = [['single', '🎈'], ['double', '🎁'], ['right', '📂']];
    const list = mix(Array.from({ length: L.count }, (_, k) => TYPES[k % 3]));
    let i = 0, target = null, pending = null;
    arena.addEventListener('contextmenu', e => e.preventDefault());
    arena.addEventListener('pointerdown', e => { if (e.target === arena && target) { S.start(); S.mistake(t('kb.clicks.miss')); } });
    function next() {
      if (target) target.remove();
      if (i >= list.length) return S.finish();
      const [type, icon] = list[i];
      S.progress(i, list.length);
      S.setTask(t('kb.clicks.do.' + type));
      target = h('button', { class: 'kb-target-btn', type: 'button', 'aria-label': t('kb.clicks.do.' + type) }, icon);
      target.style.left = (8 + Math.random() * 76) + '%';
      target.style.top = (10 + Math.random() * 70) + '%';
      const good = () => { clearTimeout(pending); pending = null; Sound.play('coin'); target.classList.add('pop'); i++; S.setStatus(''); setTimeout(next, 250); };
      target.addEventListener('click', e => {
        S.start();
        if (e.detail > 1) return;   // второй щелчок двойного — обработает dblclick
        if (type === 'single') return good();
        if (type === 'double') { pending = setTimeout(() => S.mistake(t('kb.clicks.needDouble')), 380); return; }
        S.mistake(t('kb.clicks.needRight'));
      });
      target.addEventListener('dblclick', () => {
        if (type === 'double') return good();
        clearTimeout(pending);
        S.mistake(t(type === 'single' ? 'kb.clicks.onlyOnce' : 'kb.clicks.needRight'));
      });
      target.addEventListener('contextmenu', e => {
        e.preventDefault();
        S.start();
        if (type === 'right') return good();
        S.mistake(t('kb.clicks.leftButton'));
      });
      arena.append(target);
    }
    next();
    return { destroy() { clearTimeout(pending); } };
  };

  // ---------------------------------------------------------------- перетаскивание: разложи файлы по папкам
  const FILES = [
    ['📄', 'доклад.docx', 'docs'], ['📄', 'реферат.docx', 'docs'], ['📝', 'заметки.txt', 'docs'],
    ['🖼️', 'фото.jpg', 'pics'], ['🖼️', 'рисунок.png', 'pics'], ['🖼️', 'море.jpg', 'pics'],
    ['🎵', 'песня.mp3', 'music'], ['🎵', 'комуз.mp3', 'music'], ['🎵', 'мелодия.wav', 'music'],
    ['🗑️', 'мусор.tmp', 'trash'], ['🗑️', 'старое.tmp', 'trash']
  ];
  const FOLDERS = [['docs', '📁', 'Документы'], ['pics', '📁', 'Картинки'], ['music', '📁', 'Музыка'], ['trash', '🗑️', 'Корзина']];
  KINDS.drag = (S, L) => {
    const files = mix(FILES).slice(0, L.count);
    const desk = h('div', { class: 'kb-desk' });
    const folders = h('div', { class: 'kb-folders' }, FOLDERS.map(([id, icon, name]) =>
      h('div', { class: 'kb-folder', 'data-id': id }, h('span', { class: 'kb-folder-icon' }, icon), h('b', null, name), h('span', { class: 'kb-folder-n' }, '0'))));
    S.area.append(desk, folders);
    S.setTask(t('kb.drag.task'));
    let placed = 0;
    files.forEach(([icon, name, kind]) => {
      const f = h('div', { class: 'kb-file', 'data-kind': kind }, h('span', { class: 'kb-file-icon' }, icon), h('span', null, name));
      desk.append(f);
      let ghost = null, dx = 0, dy = 0;
      f.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.preventDefault();
        S.start();
        f.setPointerCapture(e.pointerId);
        const r = f.getBoundingClientRect();
        dx = e.clientX - r.left; dy = e.clientY - r.top;
        ghost = f.cloneNode(true);
        ghost.classList.add('kb-ghost');
        ghost.style.width = r.width + 'px';
        document.body.append(ghost);
        move(e);
        f.classList.add('dragging');
      });
      const move = e => { if (ghost) { ghost.style.left = (e.clientX - dx) + 'px'; ghost.style.top = (e.clientY - dy) + 'px'; } };
      f.addEventListener('pointermove', move);
      const drop = e => {
        if (!ghost) return;
        ghost.remove(); ghost = null;
        f.classList.remove('dragging');
        const under = document.elementFromPoint(e.clientX, e.clientY);
        const folder = under && under.closest('.kb-folder');
        $$('.kb-folder').forEach(x => x.classList.remove('over'));
        if (!folder) { S.hint(t('kb.drag.dropOnFolder')); return; }
        if (folder.dataset.id === kind) {
          f.remove();
          const n = folder.querySelector('.kb-folder-n');
          n.textContent = String(+n.textContent + 1);
          folder.classList.add('got'); setTimeout(() => folder.classList.remove('got'), 400);
          placed++;
          S.ok(t('kb.drag.ok'));
          S.progress(placed, files.length);
          if (placed === files.length) setTimeout(S.finish, 400);
        } else {
          FX.shake(folder);
          S.mistake(t('kb.drag.wrong', { f: name, d: folder.querySelector('b').textContent }));
        }
      };
      f.addEventListener('pointerup', drop);
      f.addEventListener('pointercancel', () => { if (ghost) { ghost.remove(); ghost = null; f.classList.remove('dragging'); } });
    });
    S.progress(0, files.length);
    return {};
  };

  // ---------------------------------------------------------------- прокрутка: найди обитателей моря
  const SEA = [['🐠', 'fish', 340], ['🐢', 'turtle', 900], ['🐙', 'octopus', 1480], ['🦀', 'crab', 2180], ['⛵', 'boat', 40]];
  const DECOYS = ['🐟', '🐡', '🦐', '🪸', '🐚', '🦑', '🐬', '🪼'];
  KINDS.scroll = S => {
    const box = h('div', { class: 'kb-sea', tabindex: '0', 'aria-label': t('kb.scroll.box') });
    const deep = h('div', { class: 'kb-sea-in' });
    box.append(deep);
    const depthEl = h('span', { class: 'kb-depth' });
    S.area.append(h('div', { class: 'kb-sea-wrap' }, box, depthEl));
    let wheel = 0, i = 0;
    const order = SEA;
    // обманки по всей глубине
    for (let k = 0; k < 26; k++) {
      const d = h('span', { class: 'kb-creature decoy' }, DECOYS[k % DECOYS.length]);
      d.style.top = (150 + k * 88) + 'px';
      d.style.left = (8 + (k * 37) % 80) + '%';
      deep.append(d);
    }
    order.forEach(([icon, id, top]) => {
      const c = h('button', { class: 'kb-creature', type: 'button', 'data-id': id, 'aria-label': t('kb.scroll.c.' + id) }, icon);
      c.style.top = top + 'px';
      c.style.left = (15 + (top * 7) % 65) + '%';
      deep.append(c);
    });
    deep.addEventListener('click', e => {
      const c = e.target.closest('.kb-creature');
      if (!c || S.finished) return;
      S.start();
      if (c.dataset.id === order[i][1]) {
        c.classList.add('found');
        Sound.play('coin');
        i++;
        S.ok(t('kb.scroll.found'));
        if (i >= order.length) return setTimeout(S.finish, 400);
        task();
      } else S.mistake(t('kb.scroll.notThis'));
    });
    box.addEventListener('wheel', () => { wheel++; S.start(); });
    box.addEventListener('scroll', () => { depthEl.textContent = t('kb.scroll.depth', { m: Math.round(box.scrollTop / 10) }); });
    function task() {
      S.progress(i, order.length);
      S.setTask(t('kb.scroll.find.' + order[i][1]));
    }
    task();
    box.dispatchEvent(new Event('scroll'));
    return {};
  };

  return { Keyboard, KINDS, shell, keyOf, ctrlOf, MAIN_KEYS, EDIT_TASKS, CAPS_TASKS, COPY_FIELDS, COPY_TEXT };
})();

// ======================================================================= регистрация
if (typeof Games !== 'undefined') Games.register('keyboard', {
  levels: true,
  allLevelsOpen: true,   // уроки идут по темам — учитель может открыть любой уровень
  tutorial: [
    { title: t('kb.tut1.title'), text: t('kb.tut1') },
    { title: t('kb.tut2.title'), text: t('kb.tut2') },
    { title: t('kb.tut3.title'), text: t('kb.tut3') }
  ],
  mount(host, ctx) {
    const S = KbGame.shell(host, ctx);
    const kind = KbGame.KINDS[ctx.levelData.kind](S, ctx.levelData) || {};
    const onKey = e => { if (ctx.paused || document.querySelector('.modal-back') || !kind.onKey) return; kind.onKey(e); };
    const onKeyUp = e => { if (ctx.paused || document.querySelector('.modal-back') || !kind.onKeyUp) return; kind.onKeyUp(e); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKeyUp);
    return {
      pause() { S.pause(); },
      resume() { S.resume(); },
      destroy() {
        document.removeEventListener('keydown', onKey);
        document.removeEventListener('keyup', onKeyUp);
        S.destroy();
        if (kind.destroy) kind.destroy();
        $$('.kb-ghost').forEach(g => g.remove());
      }
    };
  }
});
