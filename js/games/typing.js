/* Игра «Быстрые пальцы»: набери строку без ошибок как можно быстрее. Оболочка уровня — KbGame.shell.
   Ошибка — неверно набранный символ (засчитывается один раз на позицию). В конце — скорость в знаках в минуту.
   Уровни — LEVELS.typing: set — набор строк (см. SETS), count — сколько строк. */
const TypingGame = (function () {
  'use strict';
  const SETS = {
    home: ['фыва олдж', 'ваф дол жоф', 'ола два вол', 'жд фы ва ол', 'лфа ова джо', 'фыв алд жыо'],
    words: ['дом', 'кот', 'мир', 'сок', 'лето', 'гора', 'река', 'школа', 'книга', 'друг', 'небо', 'чай', 'урок', 'мост'],
    long: ['компьютер', 'программа', 'клавиатура', 'информатика', 'алгоритм', 'переменная', 'библиотека', 'учитель', 'путешествие', 'приключение'],
    sentences: ['Утром над горами встаёт солнце.', 'Мы пишем код вместе с друзьями.', 'На базаре продают сладкие дыни.', 'Каждый день я узнаю что-то новое.', 'Река бежит быстро и шумно.', 'Хороший программист проверяет свой код.', 'Летом мы едем на Иссык-Куль.'],
    en: ['cat', 'code', 'game', 'world', 'python', 'print', 'input', 'while', 'list', 'mouse', 'apple', 'green'],
    code: ['print("Hello")', 'x = int(input())', 'for i in range(5):', 'if x > 0:', 'a.append(x)', 'print(sum(a) / len(a))', 'while n > 0:', 'def hello(name):'],
    digits: ['2026', '996 555 12 34', '3.14', '100 + 25 = 125', '7 * 8 = 56', '1, 2, 3, 5, 8, 13', '(4 + 6) / 2 = 5']
  };
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cpm = (chars, ms) => (ms > 0 ? Math.round(chars / (ms / 60000)) : 0);

  function mount(host, ctx) {
    const L = ctx.levelData;
    const S = KbGame.shell(host, ctx, { touchOk: true });
    const lines = mix(SETS[L.set]).slice(0, L.count);
    const shown = h('div', { class: 'ty-line', 'aria-hidden': 'true' });
    const inp = h('input', { class: 'input ty-input', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': t('fun.ty.field') });
    const speed = h('p', { class: 'ty-speed' });
    S.area.append(shown, inp, speed);
    S.setTask(t('fun.ty.task'));
    let i = 0, chars = 0, t0 = 0, badAt = new Set();
    function draw() {
      const want = lines[i], got = inp.value;
      shown.innerHTML = '';
      want.split('').forEach((c, k) => shown.append(h('span', {
        class: k < got.length ? (got[k] === c ? 'ok' : 'bad') : k === got.length ? 'cur' : ''
      }, c === ' ' ? '·' : c)));
    }
    function load() {
      if (i >= lines.length) {
        const ms = Date.now() - t0;
        speed.textContent = t('fun.ty.speed', { n: cpm(chars, ms) });
        inp.disabled = true;
        ctx.record('typing', cpm(chars, ms));
        return S.finish();
      }
      S.progress(i, lines.length);
      inp.value = '';
      badAt = new Set();
      draw();
      setTimeout(() => inp.focus(), 30);
    }
    inp.addEventListener('input', () => {
      if (S.finished) return;
      if (!t0) t0 = Date.now();
      S.start();
      const want = lines[i], got = inp.value;
      const k = got.length - 1;
      if (k >= 0 && got[k] !== want[k] && !badAt.has(k)) { badAt.add(k); S.mistake(t('fun.ty.typo', { c: want[k] === ' ' ? t('fun.ty.space') : want[k] || '⏎' })); }
      else if (k >= 0 && got[k] === want[k]) S.setStatus('');
      draw();
      if (got === want) { chars += want.length; Sound.play('coin'); i++; speed.textContent = t('fun.ty.speed', { n: cpm(chars, Date.now() - t0) }); load(); }
    });
    load();
    return { pause: S.pause, resume: S.resume, destroy: S.destroy };
  }
  return { SETS, cpm, mount };
})();

if (typeof Games !== 'undefined') Games.register('typing', {
  levels: true,
  tutorial: [
    { title: t('fun.ty.tut1.title'), text: t('fun.ty.tut1') },
    { title: t('fun.ty.tut2.title'), text: t('fun.ty.tut2') }
  ],
  mount: TypingGame.mount
});
