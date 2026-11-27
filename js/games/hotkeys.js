/* Игра «Горячие клавиши» (4 класс): Ctrl + C / V / X / Z / A / S / P — нажимают по-настоящему,
   Alt + F4, Alt + Tab, Alt + Shift, Shift + буква — только узнают (их перехватывает Windows: окно закроется или сменится).
   Виды заданий: rain — падающие команды, editor — правка настоящего текста, quiz — выбрать значение сочетания.
   Оболочка уровня и экранная клавиатура — из js/games/keyboard.js (KbGame). Уровни — LEVELS.hotkeys. */
const HkGame = (function () {
  'use strict';
  const CMD = {
    copy: ['KeyC', '📋'], paste: ['KeyV', '📥'], cut: ['KeyX', '✂️'], undo: ['KeyZ', '↩️'],
    all: ['KeyA', '🔲'], save: ['KeyS', '💾'], print: ['KeyP', '🖨️']
  };
  const byCode = code => Object.keys(CMD).find(k => CMD[k][0] === code);
  const combo = code => 'Ctrl + ' + code.slice(3);
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KINDS = {};

  // ---------------------------------------------------------------- дождь команд
  KINDS.rain = (S, L, ctx) => {
    const field = h('div', { class: 'hk-rain' });
    const lives = h('div', { class: 'hk-lives' });
    const kb = KbGame.Keyboard();
    S.area.append(h('div', { class: 'hk-legend' }, L.cmds.map(c => h('span', { class: 'hk-chip' }, CMD[c][1] + ' ' + t('hk.cmd.' + c) + (L.hints ? ' — ' + combo(CMD[c][0]) : '')))), field, lives, kb.el);
    S.setTask(t('hk.rain.task'));
    const H = () => field.clientHeight || 360;
    let items = [], caught = 0, life = 3, last = 0, raf = 0, spawnAt = 0, over = false;
    const drawLives = () => { lives.textContent = '❤️'.repeat(life) + '🤍'.repeat(3 - life); };
    function spawn() {
      const c = L.cmds[Math.floor(Math.random() * L.cmds.length)];
      const lane = Math.floor(Math.random() * 4);
      const el = h('div', { class: 'hk-drop' }, h('span', { class: 'hk-drop-icon' }, CMD[c][1]), h('b', null, t('hk.cmd.' + c)));
      el.style.left = (4 + lane * 24) + '%';
      field.append(el);
      items.push({ c, y: -50, el });
    }
    function glow() {
      if (!L.hints || !items.length) return kb.glow(null);
      const low = items.reduce((a, b) => (b.y > a.y ? b : a));
      kb.glow(['Ctrl', CMD[low.c][0]]);
    }
    function frame(ts) {
      raf = requestAnimationFrame(frame);
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      if (ctx.paused || over || S.finished) return;
      if (caught + items.length < L.count && (!items.length || ts >= spawnAt)) { spawn(); spawnAt = ts + L.every * 1000; }
      items.forEach(it => { it.y += L.speed * dt; it.el.style.top = it.y + 'px'; });
      const gone = items.filter(it => it.y > H() - 46);
      gone.forEach(it => {
        it.el.remove();
        items = items.filter(x => x !== it);
        life--;
        drawLives();
        S.mistake(t('hk.rain.missed', { c: t('hk.cmd.' + it.c), k: combo(CMD[it.c][0]) }));
        if (life <= 0) {
          over = true;
          items.forEach(x => x.el.remove());
          items = [];
          S.setStatus('💔 ' + t('hk.rain.over'), 'bad');
        }
      });
      glow();
    }
    drawLives();
    S.progress(0, L.count);
    S.start();   // время — с начала уровня: команды падают сами, даже если ученик ничего не нажимает
    raf = requestAnimationFrame(frame);
    return {
      onKey(e) {
        if (!KbGame.ctrlOf(e) || !/^Key[A-Z]$/.test(e.code) || e.repeat) return;
        e.preventDefault();   // Ctrl + S, Ctrl + P — без окна сохранения и печати
        if (over || S.finished) return;
        S.start();
        const c = byCode(e.code);
        const hits = items.filter(it => it.c === c);
        if (!hits.length) { kb.press(e.code, false); S.mistake(c ? t('hk.rain.none', { k: combo(e.code), c: t('hk.cmd.' + c) }) : t('hk.rain.unknown', { k: combo(e.code) })); return; }
        const it = hits.reduce((a, b) => (b.y > a.y ? b : a));
        it.el.classList.add('pop');
        setTimeout(() => it.el.remove(), 250);
        items = items.filter(x => x !== it);
        kb.press(e.code, true);
        Sound.play('coin');
        caught++;
        S.progress(caught, L.count);
        S.setStatus('');
        if (caught >= L.count) { items.forEach(x => x.el.remove()); S.finish(); }
      },
      destroy() { cancelAnimationFrame(raf); }
    };
  };

  // ---------------------------------------------------------------- редактор: правка настоящего текста сочетаниями
  const EDITOR = {
    move: [
      { type: 'text', start: 'понедельник\nсреда\nвторник', target: 'понедельник\nвторник\nсреда', need: ['KeyX', 'KeyV'] },
      { type: 'text', start: '1\n3\n2\n4', target: '1\n2\n3\n4', need: ['KeyX', 'KeyV'] },
      { type: 'text', start: 'Зима\nЛето\nВесна\nОсень', target: 'Зима\nВесна\nЛето\nОсень', need: ['KeyX', 'KeyV'] }
    ],
    copy: [
      { type: 'text', start: 'Я люблю информатику', target: 'Я люблю информатику\nЯ люблю информатику\nЯ люблю информатику', need: ['KeyC', 'KeyV'] },
      { type: 'undo', start: 'Мой первый документ', need: ['KeyA', 'KeyZ'] },
      { type: 'key', start: 'Мой первый документ', key: 'KeyS' },
      { type: 'key', start: 'Мой первый документ', key: 'KeyP' }
    ]
  };
  // строки без пустых и без пробелов по краям: при вырезании строк легко оставить пустую строку
  const norm = v => v.split('\n').map(s => s.trim()).filter(Boolean).join('\n');

  KINDS.editor = (S, L) => {
    const tasks = EDITOR[L.set];
    const ta = h('textarea', { class: 'input hk-text', rows: '5', spellcheck: 'false', 'aria-label': t('hk.ed.field') });
    const goal = h('div', { class: 'kb-target' });
    const goalBox = h('div', null, h('span', { class: 'muted' }, t('kb.edit.need')), goal);
    const done = h('div', { class: 'hk-done' });
    S.area.append(h('div', { class: 'hk-editor' }, h('label', null, '📝 ' + t('hk.ed.doc'), ta), goalBox), done);
    let i = 0, used = new Set(), wasEmpty = false, busy = false;
    function load() {
      if (i >= tasks.length) return S.finish();
      const k = tasks[i];
      used = new Set(); wasEmpty = false; busy = false;
      ta.value = k.start;
      goal.textContent = k.target || k.start;
      goalBox.hidden = k.type !== 'text';
      done.innerHTML = '';
      S.setTask(t('hk.ed.' + L.set + i));
      S.progress(i, tasks.length);
      setTimeout(() => ta.focus(), 30);
    }
    function next(msg) { busy = true; S.ok(msg); i++; setTimeout(load, 900); }
    function check() {
      if (busy) return;
      const k = tasks[i];
      if (!ta.value.trim()) wasEmpty = true;
      if (k.type === 'text' && norm(ta.value) === norm(k.target)) {
        const miss = k.need.filter(c => !used.has(c));
        if (miss.length) { busy = true; S.mistake(t('hk.ed.useKeys', { k: miss.map(combo).join(', ') })); setTimeout(load, 1800); return; }
        next();
      }
      if (k.type === 'undo' && wasEmpty && ta.value === k.start && k.need.every(c => used.has(c))) next(t('hk.ed.restored'));
    }
    ta.addEventListener('keydown', e => { S.start(); if (KbGame.ctrlOf(e)) used.add(e.code); });
    ta.addEventListener('input', check);
    load();
    return {
      onKey(e) {
        if (!KbGame.ctrlOf(e) || busy || S.finished) return;
        const k = tasks[i];
        if (e.code === 'KeyS' || e.code === 'KeyP') {
          e.preventDefault();
          S.start();
          if (k.type !== 'key') { S.hint(t('hk.ed.notNow')); return; }
          if (e.code !== k.key) { S.mistake(t('hk.ed.wrongKey', { k: combo(e.code), w: combo(k.key) })); return; }
          done.innerHTML = '';
          done.append(h('div', { class: 'hk-anim ' + (k.key === 'KeyS' ? 'save' : 'print') }, k.key === 'KeyS' ? '💾 ' + t('hk.ed.saved') : '🖨️ 📄 ' + t('hk.ed.printed')));
          next();
        }
      }
    };
  };

  // ---------------------------------------------------------------- знаток: значение сочетания (Alt + F4 и Alt + Tab — только здесь)
  const QUIZ = [
    ['ctrlC', 'Копировать'], ['ctrlV', 'Вставить'], ['ctrlX', 'Вырезать'], ['ctrlZ', 'Отменить последнее действие'],
    ['ctrlA', 'Выделить всё'], ['ctrlS', 'Сохранить'], ['ctrlP', 'Печатать'], ['altF4', 'Закрыть окно'],
    ['altTab', 'Переключиться на другое окно'], ['shiftA', 'Напечатать большую букву'], ['altShift', 'Сменить язык ввода']
  ];
  KINDS.quiz = S => {
    const card = h('div', { class: 'hk-quiz' });
    S.area.append(card);
    const order = mix(QUIZ);
    let i = 0, wait = false;
    function next() {
      if (i >= order.length) return S.finish();
      const [pic, answer] = order[i];
      const opts = mix([answer].concat(mix(QUIZ.filter(x => x[1] !== answer)).slice(0, 3).map(x => x[1])));
      card.innerHTML = '';
      card.append(
        h('div', { class: 'ex-pic', html: Pictures.has(pic) ? Pictures.svg(pic) : '<div class="hk-textcombo">Alt + Shift</div>' }),
        h('div', { class: 'hk-answers' }, opts.map(o => h('button', { class: 'btn hk-answer', onclick: e => pick(e.currentTarget, o === answer) }, o))));
      S.setTask(t('hk.quiz.task'));
      S.progress(i, order.length);
      wait = false;
    }
    function pick(btn, ok) {
      if (wait) return;
      S.start();
      if (ok) {
        wait = true;
        btn.classList.add('right');
        S.ok();
        i++;
        setTimeout(next, 700);
      } else {
        btn.classList.add('wrong');
        btn.disabled = true;
        S.mistake(t('hk.quiz.wrong'));
      }
    }
    next();
    return {};
  };

  return { KINDS, CMD, EDITOR, QUIZ, norm };
})();

if (typeof Games !== 'undefined') Games.register('hotkeys', {
  levels: true,
  allLevelsOpen: true,
  tutorial: [
    { title: t('hk.tut1.title'), text: t('hk.tut1') },
    { title: t('hk.tut2.title'), text: t('hk.tut2') }
  ],
  mount(host, ctx) {
    const S = KbGame.shell(host, ctx);
    const kind = HkGame.KINDS[ctx.levelData.kind](S, ctx.levelData, ctx) || {};
    const onKey = e => { if (ctx.paused || document.querySelector('.modal-back') || !kind.onKey) return; kind.onKey(e); };
    document.addEventListener('keydown', onKey);
    return {
      pause() { S.pause(); },
      resume() { S.resume(); },
      destroy() { document.removeEventListener('keydown', onKey); S.destroy(); if (kind.destroy) kind.destroy(); }
    };
  }
});
