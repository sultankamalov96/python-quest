/* Конструктор заданий для уроков (data/lessons*.js). LK.C — выбор, LK.O — «что выведет», LK.I — короткий ответ,
   LK.M — пары, LK.R — порядок строк, LK.P — программа Python (tests: [[ввод, вывод], …]), LK.W — HTML/CSS,
   LK.J — функция JavaScript, LK.JO — «что выведет JS», LK.T — рисунок черепашкой, LK.S — запрос SQL, LK.K — окно tkinter, LK.X — формула в таблице, LK.F — сайт на Flask.
   В extra можно передать hints (подсказки по шагам), lvl: 3 (испытание), must, starter, files. */
const LK = (function () {
  const ex = (inp, out, more) => Object.assign({ in: inp === '' ? [] : String(inp).split('\n'), out }, more || {});
  return {
    ex,
    C: (q, options, explain, code, extra) => Object.assign({ type: 'choice', q, options, explain, code }, extra || {}),
    O: (code, answer, explain, extra) => Object.assign({ type: 'input', run: true, q: 'Что выведет программа?', code, answer, explain }, extra || {}),
    I: (q, answer, explain, extra) => Object.assign({ type: 'input', q, answer, explain }, extra || {}),
    M: (q, pairs) => ({ type: 'match', q, pairs }),
    R: (q, lines) => ({ type: 'order', q, lines }),
    P: (q, tests, solution, extra) => Object.assign({ type: 'code', q, tests: tests.map(x => ex(x[0], x[1], x[2])), solution }, extra || {}),
    W: (q, starter, checks, solution, must, extra) => Object.assign({ type: 'html', q, starter, checks, solution, must }, extra || {}),
    J: (q, starter, tests, solution, extra) => Object.assign({ type: 'js', q, starter, tests, solution }, extra || {}),
    JO: (code, answer, explain) => ({ type: 'input', q: 'Что выведет код JavaScript?', code, lang: 'js', answer, explain }),
    T: (q, solution, extra) => Object.assign({ type: 'turtle', q, solution, starter: 'import turtle\nt = turtle.Turtle()\n' }, extra || {}),
    S: (q, tables, solution, extra) => Object.assign({ type: 'sql', q, tables, solution, starter: '' }, extra || {}),
    K: (q, starter, tests, solution, extra) => Object.assign({ type: 'tk', q, starter, tests, solution }, extra || {}),
    // формула в электронной таблице: grid — строки таблицы, cell — куда писать, fill — диапазон копирования (необязательно)
    X: (q, grid, cell, solution, extra) => Object.assign({ type: 'sheet', q, grid, cell, solution }, extra || {}),
    // сайт на Flask: tests — [{ path: '/', want: 'текст на странице' }]
    F: (q, starter, tests, solution, extra) => Object.assign({ type: 'flask', q, starter, tests, solution }, extra || {}),
    // контрольная: два варианта из заданий перечисленных уроков
    control: (from, about, count) => ({ control: { from, count: count || 8 }, intro: about, criteria: ['**5** — 90% заданий и больше', '**4** — 70–89%', '**3** — 50–69%', '**2** — меньше 50%'] }),
    page: (css, body) => '<!DOCTYPE html>\n<html>\n<head>\n<style>\n' + css + '\n</style>\n</head>\n<body>\n' + body + '\n</body>\n</html>'
  };
})();
