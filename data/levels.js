/* Уровни игр. Формат описан в README.md.
   Эталонные решения (solution) проверяются в tests.html. */

// Кнопки-подсказки команд для редактора робота
const ROBOT_CMD = ['forward()', 'left()', 'right()', 'take()'];
const ROBOT_FOR = ROBOT_CMD.concat(['for i in range(3):']);
const ROBOT_IF = ROBOT_FOR.concat(['if coin_here():', 'if wall_ahead():', 'if hole_ahead():', 'else:']);
const ROBOT_WHILE = ROBOT_IF.concat(['while not at_finish():', 'while not wall_ahead():', 'not']);
// новые команды: шаги с числом, краска, ключи и двери, стены сбоку
const ROBOT_NEW = ROBOT_WHILE.concat(['forward(3)', 'paint()', 'open()', 'if need_paint():', 'if key_here():', 'if door_ahead():']);
const ROBOT_SIDES = ROBOT_NEW.concat(['if not wall_right():', 'if not wall_left():', 'elif']);
// Микромышь: команды для подсказок под редактором
const MOUSE_BASE = ['forward()', 'left()', 'right()', 'back()', 'while not at_goal():', 'if wall_front():', 'if not wall_right():', 'elif', 'else:'];
const MOUSE_VISITS = MOUSE_BASE.concat(['visits_left()', 'visits_front()', 'visits_right()', 'pass']);
const MOUSE_FLOOD = MOUSE_BASE.concat(['size()', 'x()', 'y()', 'facing()', 'is_goal(x, y)', 'wall(x, y, d)', 'turn_to(d)', 'show(dist)', 'for d in range(4):', 'def flood():']);

const LEVELS = {
  /* ------------------------------------------------------------------ Магазин на базаре
     vars — данные покупателя: [мин, макс, шаг] — число, 'day' — день недели, 'number' — номер (1…10).
     edges — «пограничные» значения, которые иногда попадаются нарочно.
     solution — эталон: им считается ожидаемый чек для каждого покупателя. */
  bazaar: [
    { title: 'Первая покупка',
      req: 'Покупатель берёт `count` штук товара по цене `price` сом. Выведи, сколько он должен заплатить.',
      vars: { price: [20, 200, 10], count: [1, 9] },
      palette: ['print()', 'price * count'],
      starter: '# price — цена одной штуки, count — сколько штук\n# Выведи сумму к оплате\n',
      solution: 'print(price * count)' },
    { title: 'Скидка 10%',
      req: 'Если покупка (`total`) **от 1000 сом**, скидка 10%. Считай так: `total - total // 10`. Выведи итог.',
      vars: { total: [300, 2500, 10] }, edges: { total: [1000, 999, 1001] },
      palette: ['if total >= 1000:', 'total = total - total // 10', 'print(total)'],
      starter: '# total — сумма покупки\n',
      solution: 'if total >= 1000:\n    total = total - total // 10\nprint(total)' },
    { title: 'Две скидки',
      req: 'От 2000 сом — скидка 10% (`total // 10`), от 1000 сом — скидка 5% (`total // 20`). Скидки не складываются. Выведи итог. Подумай о порядке условий!',
      vars: { total: [300, 3500, 10] }, edges: { total: [1000, 2000, 1999, 999] },
      palette: ['if total >= 2000:', 'elif total >= 1000:', 'total -= total // 10', 'total -= total // 20', 'print(total)'],
      starter: '# total — сумма покупки\n',
      solution: 'if total >= 2000:\n    total -= total // 10\nelif total >= 1000:\n    total -= total // 20\nprint(total)' },
    { title: 'Базарный день',
      req: 'От 2000 сом — скидка 10%. А в выходные (`day` — «суббота» или «воскресенье») — ещё минус 100 сом после скидки. Выведи итог.',
      vars: { total: [500, 3000, 10], day: 'day' }, edges: { total: [2000, 1990] },
      palette: ['if total >= 2000:', 'if day == "суббота" or day == "воскресенье":', 'total -= 100', 'print(total)'],
      starter: '# total — сумма, day — день недели ("понедельник" … "воскресенье")\n',
      solution: 'if total >= 2000:\n    total -= total // 10\nif day == "суббота" or day == "воскресенье":\n    total -= 100\nprint(total)' },
    { title: 'Не больше пяти дынь',
      req: 'Дыни продаются не больше 5 штук в одни руки. Если покупатель просит больше (`count > 5`), продай 5. Выведи сначала количество, потом сумму (`price` за штуку) — двумя print.',
      vars: { price: [80, 250, 10], count: [1, 10] }, edges: { count: [5, 6] },
      palette: ['if count > 5:', 'count = 5', 'print(count)', 'print(count * price)'],
      starter: '# price — цена дыни, count — сколько просит покупатель\n',
      solution: 'if count > 5:\n    count = 5\nprint(count)\nprint(count * price)' },
    { title: 'Каждый третий — с подарком',
      req: 'Каждый третий покупатель (`number` делится на 3) получает подарок: сначала выведи `Подарок! 🎁`, потом сумму. От 1000 сом — скидка 10%.',
      vars: { total: [300, 2000, 10], number: 'number' }, edges: { total: [1000] },
      palette: ['if number % 3 == 0:', 'print("Подарок! 🎁")', 'if total >= 1000:', 'print(total)'],
      starter: '# total — сумма, number — номер покупателя в очереди (1…10)\n',
      solution: 'if number % 3 == 0:\n    print("Подарок! 🎁")\nif total >= 1000:\n    total -= total // 10\nprint(total)' },
    { title: 'Оптом дешевле',
      req: 'Цена яблок зависит от количества: 1–4 кг — 100 сом за кг, 5–9 кг — 90 сом, от 10 кг — 80 сом. Выведи сумму за `count` кг.',
      vars: { count: [1, 15] }, edges: { count: [4, 5, 9, 10] },
      palette: ['if count >= 10:', 'elif count >= 5:', 'else:', 'price = 100', 'print(count * price)'],
      starter: '# count — сколько килограммов\n',
      solution: 'if count >= 10:\n    price = 80\nelif count >= 5:\n    price = 90\nelse:\n    price = 100\nprint(count * price)' },
    { title: 'Главная касса базара',
      req: 'Всё вместе, строго по порядку:\n1) больше 10 штук не продаём (`count` → 10);\n2) сумма = `price * count`;\n3) от 2000 сом — скидка 10%;\n4) в субботу и воскресенье — ещё минус 100 сом, но итог не меньше 0;\n5) каждому третьему (`number`) сначала выведи `Подарок! 🎁`;\n6) выведи итог.',
      vars: { price: [50, 400, 10], count: [1, 14], day: 'day', number: 'number' }, edges: { count: [10, 11] },
      palette: ['if count > 10:', 'total = price * count', 'if total >= 2000:', 'if total < 0:', 'if number % 3 == 0:', 'print(total)'],
      starter: '# price, count, day, number — данные покупателя\n',
      solution: 'if count > 10:\n    count = 10\ntotal = price * count\nif total >= 2000:\n    total -= total // 10\nif day == "суббота" or day == "воскресенье":\n    total -= 100\n    if total < 0:\n        total = 0\nif number % 3 == 0:\n    print("Подарок! 🎁")\nprint(total)' }
  ],
  /* ------------------------------------------------------------------ Сапёр-логика
     rule — код Python: где он ставит mine = True, там мина. Переменные: n (число в клетке),
     row и col (номер строки и столбца, с нуля). range — диапазон чисел на поле. */
  minesweeper: [
    { title: 'Больше 15', range: [1, 30],
      hint: 'Мина — в каждой клетке, где число больше 15. Само 15 — не мина!',
      rule: 'if n > 15:\n    mine = True  # здесь мина' },
    { title: 'Чётные', range: [1, 30],
      hint: '`n % 2 == 0` — остаток от деления на 2 равен нулю, то есть число чётное.',
      rule: 'if n % 2 == 0:\n    mine = True  # здесь мина' },
    { title: 'Кратные трём', range: [1, 30],
      hint: 'Мина там, где число делится на 3 без остатка: 3, 6, 9…',
      rule: 'if n % 3 == 0:\n    mine = True  # здесь мина' },
    { title: 'И то, и другое (and)', range: [1, 30],
      hint: '`and` — должны выполняться оба условия сразу: число больше 10 И меньше 20.',
      rule: 'if n > 10 and n < 20:\n    mine = True  # здесь мина' },
    { title: 'Хотя бы одно (or)', range: [1, 30],
      hint: '`or` — достаточно одного условия: число делится на 3 ИЛИ больше 20.',
      rule: 'if n % 3 == 0 or n > 20:\n    mine = True  # здесь мина' },
    { title: 'Ловушка приоритета', range: [1, 30],
      hint: 'Внимание: `and` выполняется раньше `or`. Это то же самое, что `n < 5 or (n > 25 and n % 2 == 0)`.',
      rule: 'if n < 5 or n > 25 and n % 2 == 0:\n    mine = True  # здесь мина' },
    { title: 'Отрицание (not)', range: [1, 30],
      hint: '`not` переворачивает результат: мина там, где число НЕ чётное.',
      rule: 'if not n % 2 == 0:\n    mine = True  # здесь мина' },
    { title: 'not со скобками', range: [1, 30],
      hint: 'Сначала скобки: «число от 11 до 19». Потом not: мина везде, КРОМЕ этих чисел.',
      rule: 'if not (n > 10 and n < 20):\n    mine = True  # здесь мина' },
    { title: 'Вложенное условие', range: [1, 30],
      hint: 'Внутренний if проверяется, только если выполнено внешнее условие. Мина: больше 10 и нечётное.',
      rule: 'if n > 10:\n    if n % 2 == 1:\n        mine = True  # здесь мина' },
    { title: 'Вложенное с else', range: [1, 30],
      hint: 'Для чётных чисел мина, если число больше 15. Для нечётных — если меньше 8.',
      rule: 'if n % 2 == 0:\n    if n > 15:\n        mine = True  # здесь мина\nelse:\n    if n < 8:\n        mine = True  # здесь мина' },
    { title: 'Шахматная доска', range: [1, 20],
      hint: 'row — номер строки, col — номер столбца (с нуля). `(row + col) % 2 == 0` — «белые» клетки шахматной доски.',
      rule: 'if (row + col) % 2 == 0 and n > 10:\n    mine = True  # здесь мина' },
    { title: 'Под диагональю', range: [1, 30],
      hint: '`row > col` — клетки ниже главной диагонали. В них мина, если число чётное или больше 25.',
      rule: 'if row > col and (n % 2 == 0 or n > 25):\n    mine = True  # здесь мина' }
  ],
  /* ------------------------------------------------------------------ Ты — компьютер
     code — программа с циклом; vars — столбцы таблицы.
     Строки таблицы (значения в конце каждого прохода) вычисляет интерпретатор. */
  tracer: [
    { title: 'Сумма чисел', vars: ['i', 's'],
      story: 'Робот складывает числа от 1 до 4. Что у него в памяти после каждого прохода?',
      code: 's = 0\nfor i in range(1, 5):\n    s += i\nprint(s)' },
    { title: 'Удвоение', vars: ['k', 'x'],
      story: 'Бактерии в пробирке удваиваются каждый час.',
      code: 'x = 1\nfor k in range(5):\n    x = x * 2\nprint(x)' },
    { title: 'Энергия робота', vars: ['energy', 'steps'],
      story: 'Каждый шаг отнимает у робота 3 единицы энергии. Не забудь: while проверяет условие перед каждым проходом.',
      code: 'energy = 10\nsteps = 0\nwhile energy > 0:\n    energy -= 3\n    steps += 1\nprint(steps)' },
    { title: 'Цифры числа', vars: ['n', 's'],
      story: 'Программа складывает цифры числа 472. `n % 10` — последняя цифра, `n // 10` — число без последней цифры.',
      code: 'n = 472\ns = 0\nwhile n > 0:\n    s += n % 10\n    n //= 10\nprint(s)' },
    { title: 'Счётчик чётных', vars: ['i', 'c'],
      story: 'Счётчик увеличивается только для чётных чисел. Следи за условием!',
      code: 'c = 0\nfor i in range(1, 8):\n    if i % 2 == 0:\n        c += 1\nprint(c)' },
    { title: 'Самый тяжёлый рюкзак', vars: ['x', 'mx'],
      story: 'Ищем самый тяжёлый рюкзак (кг). mx меняется, только если нашёлся рюкзак тяжелее.',
      code: 'mx = 0\nfor x in [3, 8, 2, 9, 4]:\n    if x > mx:\n        mx = x\nprint(mx)' },
    { title: 'Кролики Фибоначчи', vars: ['i', 'a', 'b'],
      story: 'Каждое следующее число — сумма двух предыдущих. В строке `a, b = b, a + b` обе правые части считаются до присваивания!',
      code: 'a, b = 0, 1\nfor i in range(5):\n    a, b = b, a + b\nprint(a)' },
    { title: 'Копилка с break', vars: ['i', 's'],
      story: 'Копим монеты 1, 2, 3 … сом, пока в копилке не станет больше 10. break сразу останавливает цикл.',
      code: 's = 0\nfor i in range(1, 10):\n    s += i\n    if s > 10:\n        break\nprint(i, s)' },
    { title: 'Пропуск через continue', vars: ['i', 'p'],
      story: 'Произведение чисел от 1 до 6, но числа, кратные 3, пропускаются. continue переходит к следующему проходу — строка `p *= i` не выполняется.',
      code: 'p = 1\nfor i in range(1, 7):\n    if i % 3 == 0:\n        continue\n    p *= i\nprint(p)' },
    { title: 'Гипотеза Коллатца', vars: ['n', 'steps'],
      story: 'Если число чётное — делим пополам, иначе — умножаем на 3 и прибавляем 1. Повторяем, пока не получится 1.',
      code: 'n = 6\nsteps = 0\nwhile n != 1:\n    if n % 2 == 0:\n        n = n // 2\n    else:\n        n = 3 * n + 1\n    steps += 1\nprint(steps)' }
  ],
  /* ------------------------------------------------------------------ Черепашка
     solution — эталон: по нему рисуется образец; старт выбирается так, чтобы рисунок был в центре.
     colors: true — проверяется и цвет линий; maxLines — строк для звезды; h — начальный угол */
  turtle: [
    {
      title: 'Линия', maxLines: 1,
      hint: 'Проведи линию по образцу. `forward(150)` — проползти 150 шагов вперёд.',
      solution: 'forward(150)'
    },
    {
      title: 'Уголок', maxLines: 3,
      hint: 'Две линии по 100 шагов и поворот между ними. `left(90)` — налево на 90°.',
      solution: 'forward(100)\nleft(90)\nforward(100)'
    },
    {
      title: 'Квадрат', maxLines: 3,
      hint: 'У квадрата 4 одинаковые стороны (по 120) и 4 поворота по 90°. Повтори их в цикле `for`.',
      solution: 'for i in range(4):\n    forward(120)\n    left(90)'
    },
    {
      title: 'Треугольник', maxLines: 3,
      hint: 'Равносторонний треугольник: 3 стороны по 140. Поворот — не 60°, а 120° (внешний угол)!',
      solution: 'for i in range(3):\n    forward(140)\n    left(120)'
    },
    {
      title: 'Шестиугольник', maxLines: 3,
      hint: '6 сторон по 80. Сумма всех поворотов — 360°, значит один поворот 360 / 6.',
      solution: 'for i in range(6):\n    forward(80)\n    left(60)'
    },
    {
      title: 'Звезда', maxLines: 3,
      hint: 'Пятиконечная звезда: 5 линий по 160 и поворот направо на 144°.',
      solution: 'for i in range(5):\n    forward(160)\n    right(144)'
    },
    {
      title: 'Лесенка', maxLines: 5,
      hint: 'Ступенька: вперёд 30, налево, вперёд 30, направо. Ступенек 6.',
      solution: 'for i in range(6):\n    forward(30)\n    left(90)\n    forward(30)\n    right(90)'
    },
    {
      title: 'Пунктир', maxLines: 5,
      hint: 'Штрих 15 шагов, пробел 10 шагов — 10 раз. Для пробела подними перо `pen_up()`, потом опусти `pen_down()`.',
      solution: 'for i in range(10):\n    forward(15)\n    pen_up()\n    forward(10)\n    pen_down()'
    },
    {
      title: 'Цветной квадрат', maxLines: 7, colors: true,
      hint: 'Стороны квадрата (по 120) чередуются: красная, синяя, красная, синяя. Если i чётное — `color("red")`, иначе — `color("blue")`.',
      solution: 'for i in range(4):\n    if i % 2 == 0:\n        color("red")\n    else:\n        color("blue")\n    forward(120)\n    left(90)'
    },
    {
      title: 'Каждая чётная — красная', maxLines: 10, colors: true,
      hint: 'Зигзаг из 10 линий по 30. Линии с чётным i — красные и после них поворот налево, с нечётным — чёрные и поворот направо.',
      solution: 'for i in range(10):\n    if i % 2 == 0:\n        color("red")\n    else:\n        color("black")\n    forward(30)\n    if i % 2 == 0:\n        left(90)\n    else:\n        right(90)'
    },
    {
      title: 'Спираль', maxLines: 3,
      hint: 'Каждая следующая линия длиннее: 8, 16, 24 … 160. Длину можно вычислить из переменной цикла: `forward(i * 8)`.',
      solution: 'for i in range(1, 21):\n    forward(i * 8)\n    left(90)'
    },
    {
      title: 'Цветок из квадратов', maxLines: 5,
      hint: '8 квадратов со стороной 60. После каждого квадрата черепашка поворачивается на 45°. Цикл в цикле!',
      solution: 'for i in range(8):\n    for j in range(4):\n        forward(60)\n        left(90)\n    left(45)'
    },
    {
      title: 'Все многоугольники', maxLines: 4,
      hint: 'Треугольник, квадрат, … семиугольник — стороны по 50, все из одной точки. Внешний цикл по n от 3 до 7, поворот 360 / n.',
      solution: 'for n in range(3, 8):\n    for i in range(n):\n        forward(50)\n        left(360 / n)'
    },
    {
      title: 'Квадратная спираль (while)', maxLines: 5,
      hint: 'Длина начинается с 5 и растёт на 10, пока она меньше 150. Используй переменную и цикл `while`.',
      solution: 'length = 5\nwhile length < 150:\n    forward(length)\n    left(90)\n    length += 10'
    },
    {
      title: 'Звёздная гирлянда', maxLines: 11, colors: true,
      hint: '4 звезды (5 лучей по 50, поворот направо на 144°), цвета чередуются: оранжевая, фиолетовая… Между звёздами — 70 шагов без следа.',
      solution: 'for k in range(4):\n    if k % 2 == 0:\n        color("orange")\n    else:\n        color("purple")\n    for i in range(5):\n        forward(50)\n        right(144)\n    pen_up()\n    forward(70)\n    pen_down()'
    }
  ],
  /* ------------------------------------------------------------------ Робот
     map: 8 строк по 8 символов: # стена, . пусто, R робот, $ монета, O яма, F финиш,
          P клетку нужно закрасить (paint()), K ключ, D дверь (open())
     dir: куда смотрит робот (N, E, S, W); maxLines — строк для третьей звезды
     random: 'corridor' | 'snake' | 'lanes' | 'maze' | 'paint' | 'doors' — карта генерируется при каждом запуске */
  robot: [
    {
      title: 'Первые шаги', dir: 'E', maxLines: 4, allowed: ROBOT_CMD,
      hint: 'Доведи робота до флажка. Команда `forward()` — один шаг вперёд.',
      starter: '# Напиши команды робота здесь\n',
      map: ['........', '........', '........', '.R...F..', '........', '........', '........', '........'],
      solution: 'forward()\nforward()\nforward()\nforward()'
    },
    {
      title: 'Поворот', dir: 'N', maxLines: 9, allowed: ROBOT_CMD,
      hint: 'Робот смотрит вверх. `right()` поворачивает его направо на месте (шаг не делается).',
      map: ['........', '........', '.....F..', '........', '........', '........', '.R......', '........'],
      solution: 'forward()\nforward()\nforward()\nforward()\nright()\nforward()\nforward()\nforward()\nforward()'
    },
    {
      title: 'Монетка', dir: 'E', maxLines: 6, allowed: ROBOT_CMD,
      hint: 'По дороге лежит монета 🪙. Встань на её клетку и выполни `take()`.',
      map: ['........', '........', '........', '........', '.R.$..F.', '........', '........', '........'],
      solution: 'forward()\nforward()\ntake()\nforward()\nforward()\nforward()'
    },
    {
      title: 'Обход стены', dir: 'E', maxLines: 10, allowed: ROBOT_CMD,
      hint: 'Стену не пройти насквозь — обойди её сверху. `left()` — поворот налево.',
      map: ['........', '........', '........', '........', '.R..#.F.', '....#...', '....#...', '....#...'],
      solution: 'forward()\nforward()\nleft()\nforward()\nright()\nforward()\nforward()\nforward()\nright()\nforward()'
    },
    {
      title: 'Длинный коридор', dir: 'E', maxLines: 2, allowed: ROBOT_FOR,
      hint: 'Семь раз `forward()`? Слишком длинно! Цикл `for i in range(7):` повторит команду 7 раз.',
      map: ['........', '........', '########', 'R......F', '########', '........', '........', '........'],
      solution: 'for i in range(7):\n    forward()'
    },
    {
      title: 'Лесенка', dir: 'E', maxLines: 5, allowed: ROBOT_FOR,
      hint: 'Каждая ступенька — это шаг вперёд, поворот налево, шаг, поворот направо. Повтори ступеньку в цикле.',
      map: ['#######.', '######F.', '#####...', '####....', '###.....', '##......', '#.......', 'R.......'],
      solution: 'for i in range(6):\n    forward()\n    left()\n    forward()\n    right()'
    },
    {
      title: 'Монеты в ряд', dir: 'E', maxLines: 4, allowed: ROBOT_FOR,
      hint: 'На каждой клетке монета. В теле цикла может быть несколько команд — и шаг, и `take()`.',
      map: ['........', '........', 'R$$$$$$F', '........', '........', '........', '........', '........'],
      solution: 'for i in range(6):\n    forward()\n    take()\nforward()'
    },
    {
      title: 'Квадрат', dir: 'E', maxLines: 7, allowed: ROBOT_FOR,
      hint: 'Три стороны квадрата по 5 шагов, в каждом углу монета. Цикл внутри цикла — отступ 8 пробелов.',
      map: ['........', '.R....$.', '..####..', '..####..', '.F####..', '..####..', '.$....$.', '........'],
      solution: 'for i in range(3):\n    for j in range(5):\n        forward()\n    take()\n    right()\nforward()\nforward()'
    },
    {
      title: 'Где монеты?', dir: 'E', maxLines: 4, allowed: ROBOT_IF,
      hint: 'Монеты лежат не везде. Датчик `coin_here()` отвечает True, если под роботом монета.',
      map: ['........', '........', '........', '........', 'R.$$.$.F', '........', '........', '........'],
      solution: 'for i in range(7):\n    forward()\n    if coin_here():\n        take()'
    },
    {
      title: 'Стена впереди', dir: 'E', maxLines: 5, allowed: ROBOT_IF,
      hint: 'Если впереди стена — поворачивай направо, иначе — шагай. 10 повторов хватит.',
      map: ['R.....#.', '........', '........', '........', '.....F..', '........', '........', '........'],
      solution: 'for i in range(10):\n    if wall_ahead():\n        right()\n    else:\n        forward()'
    },
    {
      title: 'Осторожно, ямы!', dir: 'E', maxLines: 6, allowed: ROBOT_IF,
      hint: 'Если впереди яма 🕳 — объезжай её: направо, шаг, налево. А потом в любом случае шаг вперёд.',
      map: ['........', '........', '........', 'R..O....', '......O.', '.......F', '........', '........'],
      solution: 'for i in range(7):\n    if hole_ahead():\n        right()\n        forward()\n        left()\n    forward()'
    },
    {
      title: 'По краю поля', dir: 'E', maxLines: 7, allowed: ROBOT_IF,
      hint: 'Два условия в одном цикле: сначала подбери монету, если она есть, потом решай — шагать или поворачивать. Хватит 15 повторов.',
      map: ['R..$....', '.######.', '.######$', '.######.', '.######.', '.######$', '.######.', '.......F'],
      solution: 'for i in range(15):\n    if coin_here():\n        take()\n    if wall_ahead():\n        right()\n    else:\n        forward()'
    },
    {
      title: 'Пока не финиш', dir: 'N', maxLines: 2, allowed: ROBOT_WHILE,
      hint: 'Не хочешь считать клетки? `while not at_finish():` повторяет тело, пока робот не на флажке.',
      map: ['..#F#...', '..#.#...', '..#.#...', '..#.#...', '..#.#...', '..#.#...', '..#.#...', '..#R#...'],
      solution: 'while not at_finish():\n    forward()'
    },
    {
      title: 'До стены и вверх', dir: 'E', maxLines: 5, allowed: ROBOT_WHILE,
      hint: 'Иди, пока впереди нет стены. Потом поверни налево и иди до флажка. Два цикла while подряд.',
      map: ['........', '....F...', '........', '........', '........', '........', 'R....#..', '........'],
      solution: 'while not wall_ahead():\n    forward()\nleft()\nwhile not at_finish():\n    forward()'
    },
    {
      title: 'Собери всё', dir: 'E', maxLines: 4, allowed: ROBOT_WHILE,
      hint: 'while и if вместе: иди до финиша и подбирай монеты по пути.',
      map: ['........', '........', '........', 'R$$.$$.F', '........', '........', '........', '........'],
      solution: 'while not at_finish():\n    forward()\n    if coin_here():\n        take()'
    },
    {
      title: 'Спираль', dir: 'E', maxLines: 7, allowed: ROBOT_WHILE,
      hint: 'Спираль закручивается вправо. Правило простое: монета — возьми, стена впереди — направо, иначе — шаг.',
      map: ['R..$....', '#######.', '...$..#.', '..#.....', '....F..$', '.#..$...', '.....#..', '...$....'],
      solution: 'while not at_finish():\n    if coin_here():\n        take()\n    if wall_ahead():\n        right()\n    else:\n        forward()'
    },
    {
      title: '🎲 Случайный коридор', maxLines: 4, allowed: ROBOT_WHILE, random: 'corridor',
      hint: 'Карта меняется при каждом запуске: длина коридора и монеты всегда разные. Программа должна работать на любой карте!',
      solution: 'while not at_finish():\n    forward()\n    if coin_here():\n        take()'
    },
    {
      title: '🎲 Извилистая тропа', maxLines: 8, allowed: ROBOT_WHILE, random: 'snake',
      hint: 'Тропа поворачивает то направо, то налево. Упёрся в стену — попробуй повернуть направо. Если и там стена — значит, нужно налево (два раза left() от правого поворота).',
      solution: 'while not at_finish():\n    if wall_ahead():\n        right()\n        if wall_ahead():\n            left()\n            left()\n    else:\n        forward()'
    },
    {
      title: '🎲 Две полосы', maxLines: 15, allowed: ROBOT_WHILE.concat(['lane = 0', 'if lane == 0:']), random: 'lanes',
      hint: 'Ямы на двух полосах. Перед ямой перестраивайся в другую полосу. Чтобы знать, где ты, заведи переменную `lane` (0 — верхняя, 1 — нижняя).',
      solution: 'lane = 0\nwhile not at_finish():\n    if hole_ahead():\n        if lane == 0:\n            right()\n            forward()\n            left()\n            lane = 1\n        else:\n            left()\n            forward()\n            right()\n            lane = 0\n    else:\n        forward()'
    },
    {
      title: '🎲 Настоящий лабиринт', maxLines: 5, allowed: ROBOT_WHILE.concat(['while wall_ahead():']), random: 'maze',
      hint: 'Правило правой руки: на каждом шаге поверни направо, а пока впереди стена — поворачивай налево. Потом шаг. Так проходится любой лабиринт без колец!',
      solution: 'while not at_finish():\n    right()\n    while wall_ahead():\n        left()\n    forward()'
    },
    // ---------------------------------------------------------------- новые команды
    {
      title: 'Шаги с числом', dir: 'E', maxLines: 3, allowed: ROBOT_CMD.concat(['forward(3)']),
      hint: 'У `forward` можно указать число шагов: `forward(6)` — шесть шагов подряд. Хватит трёх строк!',
      map: ['........', '........', '......F.', '........', '........', '........', '........', 'R.......'],
      solution: 'forward(6)\nleft()\nforward(5)'
    },
    {
      title: 'Кисточка', dir: 'E', maxLines: 4, allowed: ROBOT_NEW,
      hint: 'Клетки с рамкой нужно закрасить 🎨: встань на клетку и выполни `paint()`. Флажок засчитается, только когда закрашено всё.',
      map: ['........', '........', '........', 'RPPPPPPF', '........', '........', '........', '........'],
      solution: 'for i in range(6):\n    forward()\n    paint()\nforward()'
    },
    {
      title: 'Краска и монеты', dir: 'E', maxLines: 6, allowed: ROBOT_NEW,
      hint: 'Датчик `need_paint()` отвечает True, если клетку под роботом нужно закрасить. Монеты тоже подбирай!',
      map: ['........', '........', '........', '........', 'RP$P.$PF', '........', '........', '........'],
      solution: 'while not at_finish():\n    forward()\n    if need_paint():\n        paint()\n    if coin_here():\n        take()'
    },
    {
      title: 'Рамка', dir: 'E', maxLines: 6, allowed: ROBOT_NEW,
      hint: 'Закрась три стороны рамки по 5 клеток, потом шаг к флажку. Цикл внутри цикла!',
      map: ['........', '.RPPPPP.', '..####P.', '..####P.', '..####P.', '.F####P.', '.PPPPPP.', '........'],
      solution: 'for i in range(3):\n    for j in range(5):\n        forward()\n        paint()\n    right()\nforward()'
    },
    {
      title: 'Ключ от двери', dir: 'E', maxLines: 5, allowed: ROBOT_NEW,
      hint: 'Дверь 🚪 закрыта. Возьми ключ 🔑 командой `take()`, подойди к двери и открой её: `open()`.',
      map: ['........', '........', '........', 'R.K.D..F', '........', '........', '........', '........'],
      solution: 'forward(2)\ntake()\nforward()\nopen()\nforward(4)'
    },
    {
      title: 'Двери на пути', dir: 'E', maxLines: 6, allowed: ROBOT_NEW,
      hint: 'Две двери и два ключа. Датчики `key_here()` и `door_ahead()` подскажут, когда брать ключ и когда открывать.',
      map: ['........', '........', '........', 'RK.DK.DF', '........', '........', '........', '........'],
      solution: 'while not at_finish():\n    if key_here():\n        take()\n    if door_ahead():\n        open()\n    forward()'
    },
    {
      title: 'Правая рука', dir: 'S', maxLines: 8, allowed: ROBOT_SIDES,
      hint: 'Держись правой стены: если справа нет стены — поверни направо и шагни; иначе если впереди свободно — шагни; иначе поверни налево. `wall_right()` — стена справа? `elif` — «иначе если».',
      map: ['......##', '.####.##', '...F#.##', '#####...', '.....##.', '.###.##.', '.#R#.##.', '...#....'],
      solution: 'while not at_finish():\n    if not wall_right():\n        right()\n        forward()\n    elif not wall_ahead():\n        forward()\n    else:\n        left()'
    },
    {
      title: 'Левая рука', dir: 'S', maxLines: 8, allowed: ROBOT_SIDES,
      hint: 'Теперь держись левой стены — датчик `wall_left()`. Программа как в прошлом уровне, только право и лево меняются местами.',
      map: ['R#.....#', '.#.###.#', '.#.#...#', '.###.#.#', '.....#.#', '######.#', '......F#', '########'],
      solution: 'while not at_finish():\n    if not wall_left():\n        left()\n        forward()\n    elif not wall_ahead():\n        forward()\n    else:\n        right()'
    },
    {
      title: '🎲 Мастер красок', maxLines: 12, allowed: ROBOT_SIDES, random: 'paint',
      hint: 'Тропа каждый раз новая, клетки для краски и монеты — тоже. Объедини всё: возьми монету, закрась клетку, а на повороте — как на «Извилистой тропе».',
      solution: 'while not at_finish():\n    if coin_here():\n        take()\n    if need_paint():\n        paint()\n    if wall_ahead():\n        right()\n        if wall_ahead():\n            left()\n            left()\n    else:\n        forward()'
    },
    {
      title: '🎲 Замок', maxLines: 8, allowed: ROBOT_SIDES, random: 'doors',
      hint: 'Случайный коридор с дверями. Перед каждой дверью где-то лежит ключ. Собирай монеты, ключи и открывай все двери.',
      solution: 'while not at_finish():\n    if coin_here():\n        take()\n    if key_here():\n        take()\n    if door_ahead():\n        open()\n    forward()'
    }
  ],
  /* ------------------------------------------------------------------ Микромышь
     size — лабиринт size×size, seed — зерно (лабиринт уровня всегда один и тот же), loops — сколько стен убрать (кольца),
     random: true — новый лабиринт при каждом запуске, fog: false — лабиринт виден сразу, manual: true — мышь ведут стрелками.
     goals — три звезды: goal (дойти), lines (не больше maxLines строк), explore (первый забег не длиннее explore шагов
     или exploreK × кратчайший путь), shortest (второй забег — кратчайший), shortest1 (первый забег — кратчайший). */
  mouse: [
    {
      title: '🕹 Сам себе мышь', size: 5, seed: 1, manual: true, goals: ['goal', 'explore', 'shortest'], exploreK: 3,
      hint: 'Веди мышь стрелками: ⬆ шаг, ⬅ ➡ повороты, ⬇ разворот. Лабиринт скрыт — мышь видит только стены рядом. Найди центр 🧀, а во втором забеге пройди к нему самым коротким путём.'
    },
    {
      title: '🕹 Лабиринт с кольцами', size: 6, seed: 16, loops: 3, manual: true, goals: ['goal', 'explore', 'shortest'], exploreK: 3,
      hint: 'Здесь к центру ведут несколько дорог. В первом забеге разведай лабиринт, во втором выбери самую короткую дорогу.'
    },
    {
      title: 'Правая рука', size: 5, seed: 4, goals: ['goal', 'lines', 'shortest'], maxLines: 8, allowed: MOUSE_BASE,
      hint: 'Правило правой руки: если справа нет стены — поверни направо и шагни; иначе, если впереди свободно, — шагни; иначе поверни налево. `wall_right()`, `wall_front()` — датчики стен.',
      solution: 'while not at_goal():\n    if not wall_right():\n        right()\n        forward()\n    elif not wall_front():\n        forward()\n    else:\n        left()'
    },
    {
      title: 'Тупики', size: 6, seed: 1, goals: ['goal', 'lines', 'explore'], maxLines: 8, explore: 45, allowed: MOUSE_BASE,
      hint: 'Правая рука проходит любой лабиринт без колец, но заходит во все тупики справа. Посмотри, насколько её путь длиннее кратчайшего (он появится пунктиром).',
      solution: 'while not at_goal():\n    if not wall_right():\n        right()\n        forward()\n    elif not wall_front():\n        forward()\n    else:\n        left()'
    },
    {
      title: 'Остров', size: 6, seed: 4, loops: 4, goals: ['goal', 'lines', 'explore'], maxLines: 13, explore: 43, allowed: MOUSE_VISITS,
      hint: 'Здесь есть кольца, и правая рука ходит по кругу! Новое правило: иди туда, где мышь была реже всего. `visits_left()`, `visits_front()`, `visits_right()` — сколько раз мышь была в соседней клетке (−1, если там стена). Если везде стены — `back()`.',
      solution: 'while not at_goal():\n    a = visits_left()\n    b = visits_front()\n    c = visits_right()\n    if a < 0 and b < 0 and c < 0:\n        back()\n    elif b >= 0 and (a < 0 or b <= a) and (c < 0 or b <= c):\n        pass\n    elif a >= 0 and (c < 0 or a <= c):\n        left()\n    else:\n        right()\n    forward()'
    },
    {
      title: 'Много колец', size: 7, seed: 11, loops: 6, goals: ['goal', 'lines', 'explore'], maxLines: 13, explore: 75, allowed: MOUSE_VISITS,
      hint: 'Лабиринт больше, колец больше. Правило «туда, где был реже» всё равно выведет мышь к центру.',
      solution: 'while not at_goal():\n    a = visits_left()\n    b = visits_front()\n    c = visits_right()\n    if a < 0 and b < 0 and c < 0:\n        back()\n    elif b >= 0 and (a < 0 or b <= a) and (c < 0 or b <= c):\n        pass\n    elif a >= 0 and (c < 0 or a <= c):\n        left()\n    else:\n        right()\n    forward()'
    },
    {
      title: 'Волна: лабиринт виден', size: 7, seed: 1, loops: 6, fog: false, goals: ['goal', 'shortest1', 'lines'], maxLines: 32, allowed: MOUSE_FLOOD,
      hint: 'Лабиринт виден целиком. Пустим «волну» из центра: в центре 0, у соседей 1, дальше 2... Тогда из любой клетки идём туда, где число на 1 меньше, — это и есть кратчайший путь! Допиши две части с TODO. `wall(x, y, d)` — стена у клетки (x, y) со стороны d (0 — север, 1 — восток, 2 — юг, 3 — запад). `show(dist)` показывает числа на поле.',
      starter: 'N = size()\nDX = [0, 1, 0, -1]   # куда сдвигается x: север, восток, юг, запад\nDY = [-1, 0, 1, 0]   # куда сдвигается y\n\n# Волна: в центре 0, у соседей 1, у их соседей 2... Стены волна не проходит.\ndef flood():\n    dist = [[-1] * N for i in range(N)]\n    q = []\n    for y in range(N):\n        for x in range(N):\n            if is_goal(x, y):\n                dist[y][x] = 0\n                q.append((x, y))\n    while q:\n        x, y = q.pop(0)\n        for d in range(4):\n            # TODO: если стены wall(x, y, d) нет и соседняя клетка ещё без числа,\n            # запиши ей dist[y][x] + 1 и добавь её в очередь q\n            pass\n    return dist\n\nwhile not at_goal():\n    dist = flood()\n    show(dist)\n    # TODO: найди сторону d без стены, где число на 1 меньше, чем здесь,\n    # повернись туда turn_to(d) и сделай шаг forward()\n    break\n',
      solution: 'N = size()\nDX = [0, 1, 0, -1]\nDY = [-1, 0, 1, 0]\n\ndef flood():\n    dist = [[-1] * N for i in range(N)]\n    q = []\n    for y in range(N):\n        for x in range(N):\n            if is_goal(x, y):\n                dist[y][x] = 0\n                q.append((x, y))\n    while q:\n        x, y = q.pop(0)\n        for d in range(4):\n            if not wall(x, y, d):\n                nx = x + DX[d]\n                ny = y + DY[d]\n                if dist[ny][nx] < 0:\n                    dist[ny][nx] = dist[y][x] + 1\n                    q.append((nx, ny))\n    return dist\n\nwhile not at_goal():\n    dist = flood()\n    show(dist)\n    here = dist[y()][x()]\n    for d in range(4):\n        if not wall(x(), y(), d) and dist[y() + DY[d]][x() + DX[d]] == here - 1:\n            turn_to(d)\n            forward()\n            break'
    },
    {
      title: 'Волна в тумане', size: 8, seed: 1, loops: 4, goals: ['goal', 'explore', 'shortest'], explore: 48, allowed: MOUSE_FLOOD,
      hint: 'Теперь лабиринт скрыт. Хитрость настоящих микромышей: стены, которых мышь ещё не видела, считаем проходами, а волну пересчитываем после каждого шага. `wall()` как раз так и работает. Возьми программу из прошлого уровня — во втором забеге мышь пойдёт кратчайшим путём!',
      solution: 'N = size()\nDX = [0, 1, 0, -1]\nDY = [-1, 0, 1, 0]\n\ndef flood():\n    dist = [[-1] * N for i in range(N)]\n    q = []\n    for y in range(N):\n        for x in range(N):\n            if is_goal(x, y):\n                dist[y][x] = 0\n                q.append((x, y))\n    while q:\n        x, y = q.pop(0)\n        for d in range(4):\n            if not wall(x, y, d):\n                nx = x + DX[d]\n                ny = y + DY[d]\n                if dist[ny][nx] < 0:\n                    dist[ny][nx] = dist[y][x] + 1\n                    q.append((nx, ny))\n    return dist\n\nwhile not at_goal():\n    dist = flood()\n    show(dist)\n    here = dist[y()][x()]\n    for d in range(4):\n        if not wall(x(), y(), d) and dist[y() + DY[d]][x() + DX[d]] == here - 1:\n            turn_to(d)\n            forward()\n            break'
    },
    {
      title: 'Настоящая микромышь', size: 8, seed: 1, loops: 10, goals: ['goal', 'explore', 'shortest'], explore: 38, allowed: MOUSE_FLOOD,
      hint: 'Как на соревнованиях: 8×8, много колец. Первый забег — разведка, второй — на скорость кратчайшим путём.',
      solution: 'N = size()\nDX = [0, 1, 0, -1]\nDY = [-1, 0, 1, 0]\n\ndef flood():\n    dist = [[-1] * N for i in range(N)]\n    q = []\n    for y in range(N):\n        for x in range(N):\n            if is_goal(x, y):\n                dist[y][x] = 0\n                q.append((x, y))\n    while q:\n        x, y = q.pop(0)\n        for d in range(4):\n            if not wall(x, y, d):\n                nx = x + DX[d]\n                ny = y + DY[d]\n                if dist[ny][nx] < 0:\n                    dist[ny][nx] = dist[y][x] + 1\n                    q.append((nx, ny))\n    return dist\n\nwhile not at_goal():\n    dist = flood()\n    show(dist)\n    here = dist[y()][x()]\n    for d in range(4):\n        if not wall(x(), y(), d) and dist[y() + DY[d]][x() + DX[d]] == here - 1:\n            turn_to(d)\n            forward()\n            break'
    },
    {
      title: '🎲 Соревнование', size: 8, loops: 3, random: true, goals: ['goal', 'lines', 'shortest'], maxLines: 40, allowed: MOUSE_FLOOD,
      hint: 'Лабиринт каждый раз новый. Звезда за кратчайший второй забег — если в первом мышь разведала достаточно; на некоторых картах это не удаётся даже лучшим мышам. Запусти ещё раз!',
      solution: 'N = size()\nDX = [0, 1, 0, -1]\nDY = [-1, 0, 1, 0]\n\ndef flood():\n    dist = [[-1] * N for i in range(N)]\n    q = []\n    for y in range(N):\n        for x in range(N):\n            if is_goal(x, y):\n                dist[y][x] = 0\n                q.append((x, y))\n    while q:\n        x, y = q.pop(0)\n        for d in range(4):\n            if not wall(x, y, d):\n                nx = x + DX[d]\n                ny = y + DY[d]\n                if dist[ny][nx] < 0:\n                    dist[ny][nx] = dist[y][x] + 1\n                    q.append((nx, ny))\n    return dist\n\nwhile not at_goal():\n    dist = flood()\n    show(dist)\n    here = dist[y()][x()]\n    for d in range(4):\n        if not wall(x(), y(), d) and dist[y() + DY[d]][x() + DX[d]] == here - 1:\n            turn_to(d)\n            forward()\n            break'
    }
  ],
  /* ------------------------------------------------------------------ Клавиатура и мышь
     topic: keys | combo | mouse — тема урока; kind — вид задания (js/games/keyboard.js);
     maxErr — ошибок не больше (вторая звезда), moves — ходов не больше (вместо maxErr), time — секунд (третья звезда).
     Все уровни открыты сразу: учитель начинает с нужной темы. */
  keyboard: [
    { title: '⌨️ Найди клавишу', topic: 'keys', kind: 'find', mode: 'name', glow: true, maxErr: 2, time: 40,
      hint: 'Игра называет клавишу и подсвечивает её на экранной клавиатуре. Найди её на своей клавиатуре и нажми.' },
    { title: '⌨️ Без подсказки', topic: 'keys', kind: 'find', mode: 'name', glow: false, maxErr: 2, time: 45,
      hint: 'Теперь подсветки нет — найди клавишу сам. Экранная клавиатура покажет, что ты нажал.' },
    { title: '⌨️ Что делает клавиша?', topic: 'keys', kind: 'find', mode: 'desc', maxErr: 3, time: 90,
      hint: 'Игра описывает действие — нажми клавишу, которая его выполняет.' },
    { title: '⌨️ Котик и рыбки', topic: 'keys', kind: 'arrows', moves: 32, time: 60,
      map: ['C..#....F', '.#.#.##..', '.#...#..#', '.##F.#.F.', '...#...#.', 'F#...#...', '...#..F..'],
      hint: 'Стрелки ← ↑ → ↓ двигают котика. Собери всех рыбок, обходя стены, — и постарайся найти короткий путь.' },
    { title: '⌨️ Исправь текст', topic: 'keys', kind: 'edit', maxErr: 1, time: 150,
      hint: 'Курсор двигают стрелками. **Backspace** удаляет символ слева от курсора, **Delete** — справа, **Enter** переносит на новую строку.' },
    { title: '⌨️ Большие буквы', topic: 'keys', kind: 'caps', maxErr: 3, time: 150,
      hint: '**Shift** держат вместе с буквой — получается одна большая буква. **Caps Lock** включает большие буквы для всего слова; нажми его ещё раз, чтобы выключить.' },
    { title: '🔗 Быстрые руки', topic: 'combo', kind: 'combo', count: 12, maxErr: 2, time: 40,
      hint: 'Сочетание клавиш нажимают так: держи **Ctrl** и, не отпуская, нажми букву. **Ctrl + C** — копировать, **Ctrl + V** — вставить, **Ctrl + Z** — отменить. На Mac вместо Ctrl — Cmd.' },
    { title: '🔗 Копируй и вставляй', topic: 'combo', kind: 'copy', maxErr: 2, time: 180,
      hint: 'Выдели слово в тексте мышью (протяни с зажатой кнопкой или щёлкни дважды), нажми **Ctrl + C**, щёлкни в нужное поле и нажми **Ctrl + V**. Печатать слова нельзя — только вставлять!' },
    { title: '🔗 Котик на клавиатуре', topic: 'combo', kind: 'undo', count: 6, maxErr: 1, time: 60,
      hint: 'Котик ходит по клавиатуре и портит текст. Нажми **Ctrl + Z** — и последнее действие отменится. Если котик прошёл дважды, отменять нужно два раза.' },
    { title: '🖱 Щелчки', topic: 'mouse', kind: 'clicks', count: 15, maxErr: 2, time: 45,
      hint: 'Шарик 🎈 — один щелчок левой кнопкой. Подарок 🎁 — двойной щелчок (два быстрых щелчка). Папка 📂 — щелчок правой кнопкой.' },
    { title: '🖱 Разложи файлы', topic: 'mouse', kind: 'drag', count: 10, maxErr: 1, time: 60,
      hint: 'Перетаскивание: наведи указатель на файл, зажми левую кнопку, веди мышь к папке и отпусти. Подсказка — расширение файла: .docx и .txt — документы, .jpg и .png — картинки, .mp3 и .wav — музыка, .tmp — мусор.' },
    { title: '🖱 Морское дно', topic: 'mouse', kind: 'scroll', maxErr: 1, time: 60,
      hint: 'Наведи указатель на море и крути **колёсико мыши**: вниз — глубже, вверх — к поверхности. Найди обитателей по порядку и щёлкни по каждому.' }
  ],
  /* ------------------------------------------------------------------ Горячие клавиши (4 класс)
     kind: rain — падающие команды (cmds — какие, count — сколько поймать, speed — пикселей в секунду, every — секунд между командами,
     hints — подсвечивать сочетание), editor — правка текста (set: move | copy), quiz — значения сочетаний.
     maxErr — ошибок не больше (вторая звезда), time — секунд (третья звезда). */
  hotkeys: [
    { title: '⚡ Копировать, вставить, вырезать', topic: 'combo', kind: 'rain', cmds: ['copy', 'paste', 'cut'], hints: true, count: 12, speed: 45, every: 2.2, maxErr: 2, time: 60,
      hint: 'Сверху падают команды. Успей нажать нужное сочетание, пока команда не упала: держи **Ctrl** и нажми букву. Ctrl + C — копировать, Ctrl + V — вставить, Ctrl + X — вырезать.' },
    { title: '⚡ Отменить и выделить всё', topic: 'combo', kind: 'rain', cmds: ['undo', 'all', 'copy', 'paste'], hints: true, count: 14, speed: 50, every: 2, maxErr: 2, time: 65,
      hint: 'Новые команды: **Ctrl + Z** — отменить последнее действие, **Ctrl + A** — выделить всё (A — от английского All, «всё»).' },
    { title: '⚡ Сохранить и напечатать', topic: 'combo', kind: 'rain', cmds: ['save', 'print', 'undo', 'cut'], hints: true, count: 14, speed: 55, every: 1.9, maxErr: 2, time: 65,
      hint: '**Ctrl + S** — сохранить (S — Save), **Ctrl + P** — напечатать (P — Print). Сохраняй работу почаще!' },
    { title: '⚡ Все команды', topic: 'combo', kind: 'rain', cmds: ['copy', 'paste', 'cut', 'undo', 'all', 'save', 'print'], hints: true, count: 16, speed: 60, every: 1.8, maxErr: 3, time: 70,
      hint: 'Все семь сочетаний вместе. Подсветка на клавиатуре подскажет, если забудешь.' },
    { title: '⚡ Без подсказок', topic: 'combo', kind: 'rain', cmds: ['copy', 'paste', 'cut', 'undo', 'all', 'save', 'print'], hints: false, count: 16, speed: 65, every: 1.6, maxErr: 3, time: 70,
      hint: 'Подсказок больше нет — вспомни сочетания сам. Команды падают быстрее!' },
    { title: '📝 Переставь строки', topic: 'combo', kind: 'editor', set: 'move', maxErr: 1, time: 150,
      hint: 'Переносить текст удобно так: выдели строку мышью, нажми **Ctrl + X** (вырезать), поставь курсор в нужное место и нажми **Ctrl + V** (вставить). Ошибся — **Ctrl + Z**.' },
    { title: '📝 Мой документ', topic: 'combo', kind: 'editor', set: 'copy', maxErr: 1, time: 150,
      hint: 'Копируй и вставляй (Ctrl + C, Ctrl + V), выделяй всё (Ctrl + A), отменяй (Ctrl + Z), сохраняй (Ctrl + S) и печатай (Ctrl + P).' },
    { title: '🧠 Знаток сочетаний', topic: 'combo', kind: 'quiz', maxErr: 2, time: 90,
      hint: 'Здесь и сочетания, которые нельзя нажимать в игре: **Alt + F4** закрывает окно, **Alt + Tab** переключает окна, **Alt + Shift** меняет язык. Выбери, что делает каждое сочетание.' }
  ]
};
