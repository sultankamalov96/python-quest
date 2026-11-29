/* Игра «Шифровальщик»: шифр Цезаря на русском алфавите (33 буквы). Оболочка уровня — KbGame.shell.
   Виды: decode — расшифруй (сдвиг известен), encode — зашифруй, crack — подбери неизвестный сдвиг.
   Уровни — LEVELS.cipher: shift — сдвиг (0 — случайный 1…6), set — words или phrases, noStrip — без подсказки-полоски. */
const CipherGame = (function () {
  'use strict';
  const ABC = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
  const shift = (text, k) => text.toUpperCase().split('').map(c => {
    const i = ABC.indexOf(c);
    return i < 0 ? c : ABC[((i + k) % 33 + 33) % 33];
  }).join('');
  const SETS = {
    words: ['ШКОЛА', 'КОД', 'ПИТОН', 'АЛГОРИТМ', 'БАЗАР', 'ЮРТА', 'ГОРЫ', 'ПАРОЛЬ', 'СЕКРЕТ', 'ЗВЕЗДА', 'ДРУЖБА', 'ЯБЛОКО', 'МОНИТОР', 'ПРОГРАММА', 'ЦИКЛ', 'СПИСОК', 'ДАННЫЕ', 'КЛАВИАТУРА', 'УЧИТЕЛЬ', 'ОШ'],
    phrases: ['ВСТРЕЧА У ФОНТАНА', 'КЛЮЧ ПОД КАМНЕМ', 'ПАРОЛЬ ЗВЕЗДА', 'ИДИ НА СЕВЕР', 'КОД ВЕРНЫЙ', 'УРОК В ПЯТЬ', 'ЖДУ У ВОРОТ', 'КЛАД В ГОРАХ', 'ПИТОН ЛУЧШЕ ВСЕХ', 'МИССИЯ ВЫПОЛНЕНА']
  };
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => s.toUpperCase().replace(/\s+/g, ' ').trim();

  function mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const words = mix(SETS[L.set]).slice(0, L.count);
    const box = h('div', { class: 'cf-box' });
    S.area.append(box);
    let i = 0, busy = false;

    // две полоски алфавита: сверху буква, снизу — во что она превращается
    function strip(k) {
      return h('div', { class: 'cf-strip', 'aria-hidden': 'true' },
        h('div', { class: 'cf-line' }, ABC.split('').map(c => h('span', null, c))),
        h('div', { class: 'cf-line shifted' }, ABC.split('').map(c => h('span', null, shift(c, k)))));
    }

    function next() {
      busy = false;
      if (i >= words.length) return S.finish();
      S.progress(i, words.length);
      S.setStatus('');
      box.innerHTML = '';
      const plain = words[i];
      const k = L.shift || 1 + Math.floor(Math.random() * 6);
      const done = msg => { busy = true; S.ok(msg); i++; setTimeout(next, 1000); };
      if (L.kind === 'crack') {
        S.setTask(t('fun.cf.crack'));
        const secret = shift(plain, k);
        let tryK = 0;
        const view = h('div', { class: 'cf-try' });
        const stripBox = h('div');
        const draw = () => {
          view.textContent = shift(secret, -tryK);
          stripBox.innerHTML = '';
          if (!L.noStrip) stripBox.append(strip(tryK));
        };
        draw();
        const turn = d => { S.start(); tryK = (tryK + d + 33) % 33; S.moves++; Sound.play('click'); draw(); };
        box.append(h('div', { class: 'cf-secret' }, secret), stripBox,
          h('div', { class: 'row cf-dial' }, h('button', { class: 'btn', onclick: () => turn(-1), 'aria-label': t('fun.cf.less') }, '◀'),
            h('b', null, t('fun.cf.trying')), view, h('button', { class: 'btn', onclick: () => turn(1), 'aria-label': t('fun.cf.more') }, '▶')),
          h('button', { class: 'btn primary', onclick: () => {
            if (busy) return;
            S.start();
            if (tryK === k) done(t('fun.cf.cracked', { k, w: plain }));
            else S.mistake(t('fun.cf.notYet'));
          } }, '🔓 ' + t('fun.cf.found')));
        return;
      }
      const enc = L.kind === 'encode';
      const shown = enc ? plain : shift(plain, k), want = enc ? shift(plain, k) : plain;
      S.setTask(t(enc ? 'fun.cf.encode' : 'fun.cf.decode', { k }));
      const inp = h('input', { class: 'input cf-input', autocomplete: 'off', spellcheck: 'false', 'aria-label': t('fun.cf.answer') });
      const check = () => {
        if (busy || !inp.value.trim()) return;
        S.start();
        if (norm(inp.value) === want) done(t('fun.cf.right'));
        else {
          const got = norm(inp.value), firstBad = want.split('').findIndex((c, j) => got[j] !== c);
          S.mistake(t('fun.cf.wrong', { n: firstBad + 1 }));
        }
      };
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
      box.append(...[h('div', { class: 'cf-secret' + (enc ? ' plain' : '') }, shown), L.noStrip ? null : strip(enc ? k : -k),
        L.noStrip ? null : h('p', { class: 'muted small' }, t(enc ? 'fun.cf.stripEnc' : 'fun.cf.stripDec')),
        h('div', { class: 'row co-row' }, inp, h('button', { class: 'btn primary', onclick: check }, t('co.check')))].filter(Boolean));
      setTimeout(() => inp.focus(), 30);
    }
    next();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { ABC, shift, SETS, mount };
})();

if (typeof Games !== 'undefined') Games.register('cipher', {
  levels: true,
  tutorial: [
    { title: t('fun.cf.tut1.title'), text: t('fun.cf.tut1') },
    { title: t('fun.cf.tut2.title'), text: t('fun.cf.tut2') }
  ],
  mount: CipherGame.mount
});
