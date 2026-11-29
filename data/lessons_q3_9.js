/* III четверть, 9 класс (уроки 33–52): сортировки, матрицы, ООП (классы, наследование, инкапсуляция),
   графический интерфейс и tkinter. Окна tkinter работают в учебной модели прямо на странице урока. */
(function () {
  const { C, O, I, M, R, P, T, K, control } = LK;
  const NO_SORT = ['^(?![\\s\\S]*(\\.sort\\(|sorted\\())', 'Напиши сортировку сам — без sort() и sorted().'];
  const TK0 = 'import tkinter as tk\nroot = tk.Tk()\n';
  Object.assign(LESSONS, {
    '9-33': {
      hero: '🃏',
      story: 'Как ты раскладываешь карты по порядку? Многие находят самую младшую и кладут её первой, потом следующую младшую… Это и есть **сортировка выбором** — один из самых понятных алгоритмов.\nСортировка нужна везде: рейтинги, списки контактов, цены от дешёвых к дорогим.',
      intro: 'Сортировка выбором: для каждой позиции i найди **минимум** в оставшейся части `a[i:]` и поменяй его с `a[i]`.\nПосле шага i первые i + 1 элементов стоят на своих местах.\nОбменов — не больше n − 1, сравнений — около n²/2.',
      games: [{ game: 'sorter', level: 3, label: 'Сортировщик: любые двое' }, { game: 'sorter', level: 5, label: 'Сортировщик: выбор' }],
      steps: [
        { pic: '🔍', title: 'Найти минимум и поставить вперёд', text: 'Каждый шаг выводит массив — видно, как слева растёт отсортированная часть.', code: 'a = [5, 3, 8, 1, 4]\nn = len(a)\nfor i in range(n - 1):\n    m = i\n    for j in range(i + 1, n):\n        if a[j] < a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\n    print("Шаг", i + 1, a)' },
        { pic: '⬇️', title: 'По убыванию', text: 'Ищем не минимум, а максимум — и массив встаёт по убыванию.', code: 'a = [5, 3, 8, 1, 4]\nfor i in range(len(a) - 1):\n    m = i\n    for j in range(i + 1, len(a)):\n        if a[j] > a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\nprint(a)' }
      ],
      mistakes: [
        { bad: 'a = [3, 1, 2]\nfor i in range(len(a)):\n    m = 0\n    for j in range(i + 1, len(a)):\n        if a[j] < a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\nprint(a)', good: 'a = [3, 1, 2]\nfor i in range(len(a)):\n    m = i\n    for j in range(i + 1, len(a)):\n        if a[j] < a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\nprint(a)', why: 'Минимум ищут в **неотсортированной** части — начиная с позиции i, а не с нуля. Иначе уже поставленные элементы снова перемешаются.' }
      ],
      skills: ['Объясняю идею сортировки выбором', 'Пишу сортировку выбором сам', 'Сортирую по убыванию'],
      tasks: [
        C('Что делает сортировка выбором на каждом шаге?', ['Находит минимум в неотсортированной части и ставит его на место', 'Меняет местами соседей', 'Вставляет элемент в отсортированную часть', 'Делит массив пополам']),
        O('a = [4, 2, 3]\nm = 0\nfor j in range(1, 3):\n    if a[j] < a[m]:\n        m = j\nprint(m)', '1'),
        I('Массив [7, 2, 5, 1]. Каким он станет после **первого** шага сортировки выбором? (через пробел)', ['1 2 5 7', '[1, 2, 5, 7]']),
        P('Введи числа в строке. Отсортируй их выбором по возрастанию (без sort) и выведи через пробел.', [['5 3 8 1 4', '1 3 4 5 8'], ['2 1', '1 2'], ['7', '7']],
          'a = list(map(int, input().split()))\nn = len(a)\nfor i in range(n - 1):\n    m = i\n    for j in range(i + 1, n):\n        if a[j] < a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\nprint(*a)',
          { must: [NO_SORT], hints: ['Внешний цикл — позиция i, внутренний — поиск индекса минимума m.', 'После внутреннего цикла: `a[i], a[m] = a[m], a[i]`.'] }),
        P('Введи числа. Отсортируй выбором **по убыванию** и выведи через пробел.', [['5 3 8 1', '8 5 3 1'], ['1 2 3', '3 2 1']],
          'a = list(map(int, input().split()))\nfor i in range(len(a) - 1):\n    m = i\n    for j in range(i + 1, len(a)):\n        if a[j] > a[m]:\n            m = j\n    a[i], a[m] = a[m], a[i]\nprint(*a)', { must: [NO_SORT], hints: ['Ищи максимум вместо минимума: `a[j] > a[m]`.'] }),
        P('Введи числа. Отсортируй выбором и выведи, сколько было **реальных** обменов (когда m ≠ i).', [['5 3 8 1 4', '2'], ['1 2 3', '0'], ['3 2 1', '1'], ['2 3 1', '2']],
          'a = list(map(int, input().split()))\nk = 0\nfor i in range(len(a) - 1):\n    m = i\n    for j in range(i + 1, len(a)):\n        if a[j] < a[m]:\n            m = j\n    if m != i:\n        a[i], a[m] = a[m], a[i]\n        k += 1\nprint(k)', { lvl: 3, must: [NO_SORT], hints: ['Меняй и считай только если `m != i`.'] })
      ]
    },

    '9-34': {
      hero: '🫧',
      story: 'Пузырьки воздуха в воде всплывают наверх: лёгкие поднимаются, тяжёлые опускаются. Так же работает **сортировка пузырьком**: соседи сравниваются и меняются местами, и самый большой элемент «всплывает» в конец.',
      intro: 'Проход: сравни каждую пару соседей `a[j]`, `a[j + 1]`; если стоят не по порядку — поменяй.\nПосле первого прохода максимум — в конце. Нужно n − 1 проходов, каждый следующий короче на 1.\nОптимизация: если за проход не было обменов — массив уже отсортирован, можно остановиться (`break`).',
      games: [{ game: 'sorter', level: 1, label: 'Сортировщик: соседи' }, { game: 'sorter', level: 2, label: 'Сортировщик: пузырёк' }],
      steps: [
        { pic: '🫧', title: 'Один проход', text: 'Смотри, как 8 «всплывает» в конец.', code: 'a = [5, 8, 3, 1]\nfor j in range(len(a) - 1):\n    if a[j] > a[j + 1]:\n        a[j], a[j + 1] = a[j + 1], a[j]\n    print(a)' },
        { pic: '🔁', title: 'Полная сортировка', text: 'Проходы повторяются, каждый — на 1 короче. Флажок `swapped` останавливает лишние проходы.', code: 'a = [5, 8, 3, 1, 9]\nn = len(a)\nfor i in range(n - 1):\n    swapped = False\n    for j in range(n - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\n            swapped = True\n    print("Проход", i + 1, a)\n    if not swapped:\n        break' }
      ],
      mistakes: [
        { bad: 'a = [3, 1, 2]\nfor i in range(len(a)):\n    for j in range(len(a)):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(a)', good: 'a = [3, 1, 2]\nfor i in range(len(a) - 1):\n    for j in range(len(a) - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(a)', why: 'Когда j доходит до последнего элемента, `a[j + 1]` выходит за границу — ошибка. Внутренний цикл идёт до `len(a) - 1 - i`.' }
      ],
      skills: ['Объясняю идею сортировки пузырьком', 'Пишу сортировку пузырьком', 'Останавливаю сортировку, если обменов не было'],
      tasks: [
        I('Массив [4, 3, 2, 1]. Каким он станет после **одного** прохода пузырька? (через пробел)', ['3 2 1 4', '[3, 2, 1, 4]']),
        C('Где окажется максимальный элемент после первого прохода пузырька?', ['В конце массива', 'В начале', 'В середине', 'Останется на месте']),
        O('a = [2, 1, 3]\nk = 0\nfor j in range(2):\n    if a[j] > a[j + 1]:\n        a[j], a[j + 1] = a[j + 1], a[j]\n        k += 1\nprint(a, k)', '[1, 2, 3] 1'),
        P('Введи числа. Отсортируй пузырьком по возрастанию и выведи через пробел.', [['5 8 3 1 9', '1 3 5 8 9'], ['2 1', '1 2'], ['4', '4']],
          'a = list(map(int, input().split()))\nn = len(a)\nfor i in range(n - 1):\n    for j in range(n - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(*a)',
          { must: [NO_SORT], hints: ['Два цикла: `for i in range(n - 1):` и `for j in range(n - 1 - i):`.', 'Сравни соседей `a[j] > a[j + 1]` и поменяй.'] }),
        P('Введи числа. Отсортируй пузырьком и выведи число обменов.', [['3 2 1', '3'], ['1 2 3', '0'], ['2 1 3', '1']],
          'a = list(map(int, input().split()))\nk = 0\nfor i in range(len(a) - 1):\n    for j in range(len(a) - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\n            k += 1\nprint(k)', { must: [NO_SORT], hints: ['Увеличивай счётчик при каждом обмене.'] }),
        P('Пузырёк с остановкой: выведи, сколько **проходов** понадобилось (проход без обменов тоже считается).', [['1 2 3 4', '1'], ['2 1 3 4', '2'], ['4 3 2 1', '3']],
          'a = list(map(int, input().split()))\nn = len(a)\npasses = 0\nfor i in range(n - 1):\n    passes += 1\n    swapped = False\n    for j in range(n - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\n            swapped = True\n    if not swapped:\n        break\nprint(passes)', { lvl: 3, must: [NO_SORT], hints: ['Флажок `swapped` в начале каждого прохода — False.', 'После прохода: если обменов не было — `break`.'] })
      ]
    },

    '9-35': {
      hero: '🎴',
      story: 'Когда тебе раздают карты по одной, ты берёшь новую и **вставляешь** её на правильное место среди уже упорядоченных в руке. Это **сортировка вставками** — её используют, когда данные почти отсортированы или приходят по одному.',
      intro: 'Левая часть массива уже отсортирована. Берём следующий элемент `x = a[i]` и сдвигаем вправо все элементы больше x, пока не найдём место. Ставим x туда.\nНа почти отсортированных данных работает очень быстро.',
      games: [{ game: 'sorter' }],
      steps: [
        { pic: '🎴', title: 'Вставляем карту', text: 'Каждый шаг: «вынуть» карту, сдвинуть старшие вправо, вставить.', code: 'a = [5, 2, 4, 6, 1]\nfor i in range(1, len(a)):\n    x = a[i]\n    j = i - 1\n    while j >= 0 and a[j] > x:\n        a[j + 1] = a[j]\n        j -= 1\n    a[j + 1] = x\n    print("Вставили", x, "→", a)' },
        { pic: '📥', title: 'Данные приходят по одному', text: 'Новое число сразу встаёт на место — список всегда отсортирован.', code: 'sorted_list = []\nfor x in [7, 3, 9, 1]:\n    i = 0\n    while i < len(sorted_list) and sorted_list[i] < x:\n        i += 1\n    sorted_list.insert(i, x)\n    print(sorted_list)' }
      ],
      mistakes: [
        { bad: 'a = [3, 1, 2]\nfor i in range(1, len(a)):\n    x = a[i]\n    j = i - 1\n    while a[j] > x:\n        a[j + 1] = a[j]\n        j -= 1\n    a[j + 1] = x\nprint(a)', good: 'a = [3, 1, 2]\nfor i in range(1, len(a)):\n    x = a[i]\n    j = i - 1\n    while j >= 0 and a[j] > x:\n        a[j + 1] = a[j]\n        j -= 1\n    a[j + 1] = x\nprint(a)', why: 'Без проверки `j >= 0` индекс уходит в −1: Python берёт последний элемент, и массив портится. Условие границы — первым.' }
      ],
      skills: ['Объясняю идею сортировки вставками', 'Пишу сдвиг элементов в цикле while', 'Знаю, когда вставки работают быстро'],
      tasks: [
        C('Что делает сортировка вставками на каждом шаге?', ['Вставляет очередной элемент на место в отсортированной части', 'Меняет местами соседей', 'Ищет минимум во всём массиве', 'Переворачивает массив']),
        I('Массив [3, 5, 2]. Отсортированная часть — [3, 5]. Каким станет массив после вставки 2?', ['2 3 5', '[2, 3, 5]']),
        R('Расставь строки сортировки вставками.', ['for i in range(1, len(a)):', '    x = a[i]', '    j = i - 1', '    while j >= 0 and a[j] > x:', '        a[j + 1] = a[j]', '        j -= 1', '    a[j + 1] = x']),
        P('Введи числа. Отсортируй вставками и выведи через пробел.', [['5 2 4 6 1', '1 2 4 5 6'], ['1', '1'], ['3 3 1', '1 3 3']],
          'a = list(map(int, input().split()))\nfor i in range(1, len(a)):\n    x = a[i]\n    j = i - 1\n    while j >= 0 and a[j] > x:\n        a[j + 1] = a[j]\n        j -= 1\n    a[j + 1] = x\nprint(*a)', { must: [NO_SORT], hints: ['Внешний цикл с 1, внутренний `while j >= 0 and a[j] > x`.'] }),
        P('Вводятся числа по одному, пока не будет 0. Держи список всегда отсортированным (вставляй каждое на место) и в конце выведи его через пробел.', [['5\n1\n3\n0', '1 3 5'], ['0', '']],
          'a = []\nx = int(input())\nwhile x != 0:\n    i = 0\n    while i < len(a) and a[i] < x:\n        i += 1\n    a.insert(i, x)\n    x = int(input())\nprint(*a)', { lvl: 3, must: [NO_SORT], hints: ['Найди позицию i: пока `a[i] < x`, двигайся вправо.', '`a.insert(i, x)` вставит число на место.'] })
      ]
    },

    '9-36': {
      hero: '⏱',
      story: 'Отсортировать 10 чисел может любой алгоритм. А 10 миллионов? Тут разница — секунды или часы. Программисты сравнивают алгоритмы по тому, **как растёт число операций**, когда данных становится больше.',
      intro: 'Выбор, пузырёк, вставки делают порядка **n²** сравнений: в 10 раз больше данных — в ~100 раз дольше.\nБыстрые алгоритмы (быстрая сортировка, слиянием, встроенная `sorted` в Python) — порядка **n·log n**.\nВставки очень быстры на **почти отсортированных** данных. Пузырёк с флажком мгновенно заканчивает на уже отсортированных.',
      games: [{ game: 'sorter', level: 8, label: 'Сортировщик: мастер' }],
      steps: [
        { pic: '🔢', title: 'Считаем сравнения', text: 'Посчитаем, сколько сравнений делает пузырёк для n = 10, 100, 1000.', code: 'for n in [10, 100, 1000]:\n    comparisons = n * (n - 1) // 2\n    print(f"n = {n:>4}: сравнений {comparisons:>7}")' },
        { pic: '🏁', title: 'Эксперимент', text: 'Сравним выбор и вставки на почти отсортированном массиве.', code: 'def selection(a):\n    c = 0\n    for i in range(len(a) - 1):\n        m = i\n        for j in range(i + 1, len(a)):\n            c += 1\n            if a[j] < a[m]:\n                m = j\n        a[i], a[m] = a[m], a[i]\n    return c\n\ndef insertion(a):\n    c = 0\n    for i in range(1, len(a)):\n        x = a[i]\n        j = i - 1\n        while j >= 0:\n            c += 1\n            if a[j] <= x:\n                break\n            a[j + 1] = a[j]\n            j -= 1\n        a[j + 1] = x\n    return c\n\ndata = list(range(1, 51))\ndata[10], data[11] = data[11], data[10]\nprint("Выбор:", selection(data[:]))\nprint("Вставки:", insertion(data[:]))' }
      ],
      mistakes: [
        { lang: 'text', bad: '«Мой алгоритм быстрый: 10 чисел сортирует мгновенно»', good: '«Проверим на 10, 1000 и 100 000 чисел и посчитаем операции»', why: 'На маленьких данных все алгоритмы быстрые. Эффективность видна, только когда данных много.' }
      ],
      skills: ['Сравниваю алгоритмы по числу операций', 'Объясняю, что значит «время растёт как n²»', 'Выбираю алгоритм под данные'],
      tasks: [
        C('Пузырёк сортирует 1000 чисел за 1 секунду. Примерно сколько займут 10 000 чисел?', ['100 секунд', '10 секунд', '1 секунду', '1000 секунд'], 'n² : данных в 10 раз больше — работы в 100 раз больше.'),
        M('Соедини алгоритм и его особенность.', [['Выбором', 'мало обменов'], ['Пузырьком', 'меняет только соседей'], ['Вставками', 'быстр на почти отсортированных данных'], ['sorted() в Python', 'n·log n, быстрее всех']]),
        I('Сколько сравнений делает простой пузырёк для n = 5 (формула n·(n − 1)/2)?', '10'),
        P('Введи n. Выведи n·(n − 1)/2 — число сравнений простых сортировок — целым числом.', [['10', '45'], ['1000', '499500']], 'n = int(input())\nprint(n * (n - 1) // 2)', { hints: ['Целочисленное деление `//`.'] }),
        C('Какую сортировку выбрать для списка, в который по одному добавляют новые элементы, держа его упорядоченным?', ['Вставками', 'Выбором', 'Пузырьком', 'Любую одинаково'])
      ]
    },

    '9-37': {
      hero: '🎭',
      story: 'Зал кинотеатра: ряды и места. Таблица в Excel: строки и столбцы. Шахматная доска 8 × 8. Это **двумерные массивы** — матрицы. В Python это **список списков**.',
      intro: 'Матрица — список строк: `m = [[1, 2, 3], [4, 5, 6]]`.\n`m[i][j]` — элемент в строке i, столбце j (с нуля).\n`len(m)` — число строк, `len(m[0])` — столбцов.\nСоздать n × m нулей: `[[0] * m for i in range(n)]` (НЕ `[[0] * m] * n`!).',
      games: [{ game: 'minesweeper', level: 11, label: 'Сапёр: шахматная доска' }, { game: 'minesweeper', level: 12, label: 'Сапёр: под диагональю' }],
      steps: [
        { pic: '🎭', title: 'Ряд и место', text: '`hall[ряд][место]`: 1 — занято, 0 — свободно.', code: 'hall = [\n    [1, 1, 0, 0],\n    [0, 1, 1, 0],\n    [0, 0, 0, 0],\n]\nprint("Ряд 2, место 3:", hall[1][2])\nprint("Рядов:", len(hall), "мест в ряду:", len(hall[0]))' },
        { pic: '🧱', title: 'Создаём матрицу правильно', text: 'Генератор создаёт **разные** строки. Изменили одну — остальные целы.', code: 'n, m = 3, 4\ngrid = [[0] * m for i in range(n)]\ngrid[0][1] = 5\nfor row in grid:\n    print(row)' }
      ],
      mistakes: [
        { bad: 'grid = [[0] * 3] * 2\ngrid[0][0] = 9\nprint(grid)', good: 'grid = [[0] * 3 for i in range(2)]\ngrid[0][0] = 9\nprint(grid)', why: '`[[0] * 3] * 2` — это **одна и та же** строка дважды: меняешь одну — меняются обе. Создавай строки генератором.' }
      ],
      skills: ['Создаю матрицу как список списков', 'Обращаюсь к элементу `m[i][j]`', 'Создаю матрицу нулей правильно'],
      tasks: [
        O('m = [[1, 2], [3, 4], [5, 6]]\nprint(m[2][0], len(m), len(m[0]))', '5 3 2'),
        O('m = [[1, 2, 3], [4, 5, 6]]\nprint(m[1])', '[4, 5, 6]'),
        O('m = [[0] * 2 for i in range(2)]\nm[1][0] = 7\nprint(m)', '[[0, 0], [7, 0]]'),
        C('Как обратиться к элементу во 2-й строке и 3-м столбце (считая с единицы)?', ['`m[1][2]`', '`m[2][3]`', '`m[2][1]`', '`m[1, 2]`']),
        P('Дана матрица 3 × 3. Введи номер строки и столбца (с нуля) и выведи элемент.', [['0\n2', '3'], ['2\n1', '8']], 'm = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\ni = int(input())\nj = int(input())\nprint(m[i][j])', { starter: 'm = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\n', hints: ['`m[i][j]`'] }),
        P('Введи n и m. Создай матрицу n × m, где элемент `[i][j] = i * j`, и выведи её построчно (числа через пробел).', [['2\n3', '0 0 0\n0 1 2'], ['3\n2', '0 0\n0 1\n0 2']],
          'n = int(input())\nm = int(input())\ng = [[i * j for j in range(m)] for i in range(n)]\nfor row in g:\n    print(*row)', { lvl: 3, hints: ['Генератор: `[[i * j for j in range(m)] for i in range(n)]`.', 'Вывод строки: `print(*row)`.'] })
      ]
    },

    '9-38': {
      hero: '⌨️',
      story: 'Матрица обычно приходит построчно: первая строка — размеры, потом сами строки чисел. А вывести её нужно ровно, как таблицу. Сегодня — ввод и вывод матриц.',
      intro: 'Ввод: `n, m = map(int, input().split())`, затем `n` раз `row = list(map(int, input().split()))` и `a.append(row)`. Или генератором: `a = [list(map(int, input().split())) for i in range(n)]`.\nВывод: `for row in a: print(*row)`. Ровные столбцы: `print(f"{x:>4}", end="")`.',
      games: [{ game: 'minesweeper', level: 11 }],
      steps: [
        { pic: '⌨️', title: 'Читаем матрицу', text: 'Первая строка — размеры, потом строки.', code: 'n, m = map(int, input().split())\na = []\nfor i in range(n):\n    a.append(list(map(int, input().split())))\nprint(a)', inputs: ['2 3', '1 2 3', '4 5 6'] },
        { pic: '📐', title: 'Ровная таблица', text: 'f-строка с шириной 4 выравнивает столбцы.', code: 'a = [[1, 20, 300], [4000, 5, 60]]\nfor row in a:\n    for x in row:\n        print(f"{x:>5}", end="")\n    print()' }
      ],
      mistakes: [
        { bad: 'a = [[1, 2], [3, 4]]\nprint(a)', good: 'a = [[1, 2], [3, 4]]\nfor row in a:\n    print(*row)', why: '`print(a)` выводит матрицу одной строкой со скобками. Для таблицы выводи построчно.' }
      ],
      skills: ['Читаю матрицу построчно', 'Вывожу матрицу таблицей', 'Выравниваю столбцы f-строкой'],
      tasks: [
        O('a = [[1, 2], [3, 4]]\nfor row in a:\n    print(*row)', '1 2 3 4'),
        R('Расставь строки ввода матрицы.', ['n, m = map(int, input().split())', 'a = []', 'for i in range(n):', '    a.append(list(map(int, input().split())))']),
        P('Введи n, затем n строк матрицы. Выведи её же построчно.', [['2\n1 2\n3 4', '1 2\n3 4'], ['1\n5 6 7', '5 6 7']], 'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nfor row in a:\n    print(*row)', { hints: ['Ввод строки: `list(map(int, input().split()))`.'] }),
        P('Введи n, затем n строк. Выведи сумму каждой строки, каждую на новой строке.', [['2\n1 2 3\n4 5 6', '6\n15'], ['1\n-1 1', '0']], 'n = int(input())\nfor i in range(n):\n    print(sum(map(int, input().split())))', { hints: ['Можно не хранить матрицу: сразу `sum(...)` каждой строки.'] }),
        P('Введи n, затем n строк матрицы. Выведи её **транспонированной** (строки становятся столбцами).', [['2\n1 2 3\n4 5 6', '1 4\n2 5\n3 6'], ['1\n7 8', '7\n8']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nfor j in range(len(a[0])):\n    print(*[a[i][j] for i in range(n)])', { lvl: 3, hints: ['Внешний цикл — по столбцам j, внутри собери `a[i][j]` по всем строкам.'] })
      ]
    },

    '9-39': {
      hero: '🧮',
      story: 'Учитель хранит оценки класса в матрице: строки — ученики, столбцы — контрольные. Кто лучший? Какая контрольная была самой трудной? Сколько пятёрок всего? Все ответы — обходом матрицы.',
      intro: 'Обход всех элементов — два цикла: `for i in range(n): for j in range(m):`.\nСумма по строке i — `sum(a[i])`; по столбцу j — `sum(a[i][j] for i in range(n))`.\nГлавная диагональ квадратной матрицы — `a[i][i]`, побочная — `a[i][n - 1 - i]`.',
      games: [{ game: 'minesweeper', level: 12, label: 'Сапёр: под диагональю' }],
      steps: [
        { pic: '📒', title: 'Журнал оценок', text: 'Средний по ученикам и по контрольным.', code: 'marks = [\n    [5, 4, 5],\n    [3, 4, 4],\n    [5, 5, 5],\n]\nfor i in range(3):\n    print("Ученик", i + 1, "средний", round(sum(marks[i]) / 3, 2))\nfor j in range(3):\n    col = [marks[i][j] for i in range(3)]\n    print("Контрольная", j + 1, "средний", round(sum(col) / 3, 2))' },
        { pic: '↘️', title: 'Диагонали', text: 'Главная — где номер строки равен номеру столбца.', code: 'a = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\nn = 3\nprint("Главная:", [a[i][i] for i in range(n)])\nprint("Побочная:", [a[i][n - 1 - i] for i in range(n)])' }
      ],
      mistakes: [
        { bad: 'a = [[1, 2], [3, 4]]\nprint(max(a))', good: 'a = [[1, 2], [3, 4]]\nprint(max(max(row) for row in a))', why: '`max(a)` сравнивает **строки-списки** целиком и вернёт строку [3, 4]. Максимум среди элементов ищут по каждой строке.' }
      ],
      skills: ['Обхожу матрицу двумя циклами', 'Считаю суммы по строкам и столбцам', 'Работаю с диагоналями'],
      tasks: [
        O('a = [[1, 2], [3, 4]]\ns = 0\nfor row in a:\n    for x in row:\n        s += x\nprint(s)', '10'),
        O('a = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\nprint(sum(a[i][i] for i in range(3)))', '15'),
        C('Какие элементы лежат на главной диагонали?', ['Где номер строки равен номеру столбца', 'Первая строка', 'Последний столбец', 'Где i + j = n − 1']),
        P('Введи n, затем квадратную матрицу n × n. Выведи сумму главной диагонали и сумму побочной через пробел.', [['3\n1 2 3\n4 5 6\n7 8 9', '15 15'], ['2\n1 2\n3 4', '5 5']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nd1 = 0\nd2 = 0\nfor i in range(n):\n    d1 += a[i][i]\n    d2 += a[i][n - 1 - i]\nprint(d1, d2)', { hints: ['Главная: `a[i][i]`, побочная: `a[i][n - 1 - i]`.'] }),
        P('Введи n, затем матрицу n × m. Выведи номер (с 1) строки с наибольшей суммой.', [['3\n1 2\n5 5\n0 9', '2'], ['2\n1 1\n2 0', '1']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nbest = 0\nfor i in range(n):\n    if sum(a[i]) > sum(a[best]):\n        best = i\nprint(best + 1)', { hints: ['Поиск максимума по `sum(a[i])`.'] }),
        P('Введи n, затем матрицу n × m. Выведи суммы столбцов через пробел.', [['2\n1 2 3\n4 5 6', '5 7 9'], ['1\n1 2', '1 2']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nm = len(a[0])\nprint(*[sum(a[i][j] for i in range(n)) for j in range(m)])', { lvl: 3, hints: ['Для каждого столбца j сложи `a[i][j]` по всем i.'] })
      ]
    },

    '9-40': {
      hero: '🗺',
      story: 'Практическая работа: карта местности, кинозал и турнирная таблица — всё это матрицы. Четыре задачи, четыре разных приёма обработки.',
      intro: 'Повтори: ввод матрицы, обход двумя циклами, суммы строк и столбцов, поиск максимума, соседние клетки `a[i±1][j±1]` (не выходи за границы!).',
      criteria: ['**5** — все 4 задачи проходят проверку', '**4** — 3 задачи', '**3** — 2 задачи', 'Плюс: ученик объясняет, как проверяет границы матрицы.'],
      games: [{ game: 'minesweeper' }],
      steps: [
        { pic: '📥', title: 'Ввод и обход', text: 'Читаем матрицу и считаем, сколько в ней положительных чисел.', code: 'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nk = 0\nfor row in a:\n    for x in row:\n        if x > 0:\n            k += 1\nprint("Положительных:", k)', inputs: ['2', '1 -2 3', '0 5 -1'] },
        { pic: '🧭', title: 'Соседи клетки', text: 'Перебираем 4 соседей и не выходим за край.', code: 'a = [[1, 2, 3], [4, 5, 6], [7, 8, 9]]\ni, j = 0, 1\nfor di, dj in [(-1, 0), (1, 0), (0, -1), (0, 1)]:\n    r, c = i + di, j + dj\n    if 0 <= r < 3 and 0 <= c < 3:\n        print("Сосед:", a[r][c])' }
      ],
      mistakes: [
        { bad: 'a = [[1, 2], [3, 4]]\nprint(a[0][-1 + 0], a[-1][0])', good: 'a = [[1, 2], [3, 4]]\nr = -1\nif 0 <= r < 2:\n    print(a[r][0])\nelse:\n    print("нет соседа")', why: 'Индекс −1 в Python не ошибка — он берёт последний элемент. Поэтому «сосед сверху» у первой строки окажется из последней! Проверяй границы явно.' }
      ],
      skills: ['Решаю задачи на матрицы', 'Проверяю границы при обращении к соседям', 'Выбираю нужный приём обхода'],
      tasks: [
        O('a = [[1, 0], [0, 1]]\nprint(sum(sum(row) for row in a))', '2'),
        P('**Кинозал.** Введи n, затем n строк из 0 и 1 (1 — занято). Выведи число свободных мест.', [['2\n1 0 1\n0 0 1', '3'], ['1\n1 1', '0']],
          'n = int(input())\nk = 0\nfor i in range(n):\n    k += input().split().count("0")\nprint(k)', { hints: ['В каждой строке посчитай нули.'] }),
        P('**Турнир.** Введи n, затем n строк очков команд в разных турах. Выведи номер команды-победителя (с 1) и её сумму.', [['3\n3 1 0\n1 1 1\n3 3 0', '3 6'], ['2\n1 2\n2 1', '1 3']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nbest = 0\nfor i in range(n):\n    if sum(a[i]) > sum(a[best]):\n        best = i\nprint(best + 1, sum(a[best]))', { hints: ['Максимум по сумме строки.'] }),
        P('**Высоты.** Введи n, затем n строк высот. Выведи наибольшую высоту и её координаты (строка и столбец с 0) через пробел.', [['2\n1 9\n4 2', '9 0 1'], ['1\n5', '5 0 0']],
          'n = int(input())\na = [list(map(int, input().split())) for i in range(n)]\nbi, bj = 0, 0\nfor i in range(n):\n    for j in range(len(a[i])):\n        if a[i][j] > a[bi][bj]:\n            bi, bj = i, j\nprint(a[bi][bj], bi, bj)', { hints: ['Храни координаты максимума `bi, bj`.'] }),
        P('**Сапёр.** Введи n, затем n строк из `.` и `*` (мины) без пробелов. Выведи поле, где вместо каждой `.` стоит число мин среди 8 соседей.', [['3\n*..\n...\n..*', '*10\n121\n01*'], ['1\n.', '0']],
          'n = int(input())\ng = [input() for i in range(n)]\nm = len(g[0])\nfor i in range(n):\n    row = ""\n    for j in range(m):\n        if g[i][j] == "*":\n            row += "*"\n        else:\n            k = 0\n            for di in [-1, 0, 1]:\n                for dj in [-1, 0, 1]:\n                    r, c = i + di, j + dj\n                    if 0 <= r < n and 0 <= c < m and g[r][c] == "*":\n                        k += 1\n            row += str(k)\n    print(row)',
          { lvl: 3, hints: ['Для каждой клетки переберите di и dj от −1 до 1.', 'Проверяйте границы: `0 <= r < n and 0 <= c < m`.'] })
      ]
    },

    '9-41': {
      hero: '🏭',
      story: 'Завод выпускает тысячи машин по **одному чертежу**. Чертёж — это **класс**, а каждая машина — **объект** со своим цветом и пробегом.\n**Объектно-ориентированное программирование** (ООП) позволяет описывать мир так же: «у каждого питомца есть имя, и он умеет подавать голос».',
      intro: '`class Dog:` — описание (чертёж). `d = Dog("Шарик")` — объект (экземпляр).\n`__init__(self, …)` — конструктор: задаёт начальные данные объекта.\n`self` — «этот самый объект»: `self.name = name` — атрибут объекта.\nМетод — функция внутри класса: `def bark(self):`. Вызов: `d.bark()`.',
      games: [{ puzzles: 9 }],
      steps: [
        { pic: '📐', title: 'Чертёж и изделия', text: 'Один класс — много разных объектов.', code: 'class Dog:\n    def __init__(self, name, age):\n        self.name = name\n        self.age = age\n\n    def bark(self):\n        print(self.name + ": Гав!")\n\na = Dog("Шарик", 3)\nb = Dog("Бобик", 5)\na.bark()\nb.bark()\nprint(b.name, b.age)' },
        { pic: '🪪', title: 'self — это я', text: 'Метод получает объект через `self` и работает с **его** данными.', code: 'class Student:\n    def __init__(self, name):\n        self.name = name\n        self.marks = []\n\n    def add(self, m):\n        self.marks.append(m)\n\n    def average(self):\n        return sum(self.marks) / len(self.marks)\n\ns = Student("Нурай")\ns.add(5)\ns.add(4)\nprint(s.name, s.average())' }
      ],
      mistakes: [
        { bad: 'class Cat:\n    def __init__(self, name):\n        name = name\n\nc = Cat("Мурка")\nprint(c.name)', good: 'class Cat:\n    def __init__(self, name):\n        self.name = name\n\nc = Cat("Мурка")\nprint(c.name)', why: 'Без `self.` значение сохраняется в локальную переменную и пропадает. Атрибут объекта пишут как `self.name`.' }
      ],
      skills: ['Объясняю разницу между классом и объектом', 'Пишу класс с `__init__` и атрибутами', 'Создаю объекты и вызываю методы'],
      tasks: [
        M('Соедини понятие ООП и пример.', [['Класс', 'чертёж машины'], ['Объект', 'конкретная машина'], ['Атрибут', 'цвет машины'], ['Метод', 'машина умеет ехать']]),
        O('class A:\n    def __init__(self, x):\n        self.x = x\na = A(5)\nb = A(7)\nprint(a.x + b.x)', '12'),
        C('Что такое `self` в методе?', ['Объект, у которого вызвали метод', 'Имя класса', 'Первый аргумент print', 'Глобальная переменная']),
        P('Напиши класс `Rectangle` с атрибутами `a`, `b` и методами `area()` и `perimeter()`. Введи стороны и выведи площадь и периметр через пробел.', [['3\n4', '12 14'], ['5\n5', '25 20']],
          'class Rectangle:\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n\n    def area(self):\n        return self.a * self.b\n\n    def perimeter(self):\n        return 2 * (self.a + self.b)\n\nr = Rectangle(int(input()), int(input()))\nprint(r.area(), r.perimeter())',
          { must: [['class\\s+Rectangle', 'Нужен класс Rectangle.']], hints: ['В `__init__` сохрани `self.a = a`, `self.b = b`.', 'Методы возвращают `self.a * self.b` и `2 * (self.a + self.b)`.'] }),
        P('Напиши класс `Counter` с атрибутом `value = 0` и методом `click()`, увеличивающим его на 1. Введи n, вызови click() n раз и выведи value.', [['3', '3'], ['0', '0']],
          'class Counter:\n    def __init__(self):\n        self.value = 0\n\n    def click(self):\n        self.value += 1\n\nc = Counter()\nfor i in range(int(input())):\n    c.click()\nprint(c.value)', { must: [['class\\s+Counter', 'Нужен класс Counter.']], hints: ['В click: `self.value += 1`.'] }),
        P('Класс `Student(name)` со списком оценок, методами `add(m)` и `average()`. Введи имя, затем оценки в строке; выведи `имя: средний` (средний с 2 знаками).', [['Айбек\n5 4 4', 'Айбек: 4.33'], ['Нурай\n5', 'Нурай: 5.00']],
          'class Student:\n    def __init__(self, name):\n        self.name = name\n        self.marks = []\n\n    def add(self, m):\n        self.marks.append(m)\n\n    def average(self):\n        return sum(self.marks) / len(self.marks)\n\ns = Student(input())\nfor m in input().split():\n    s.add(int(m))\nprint(f"{s.name}: {s.average():.2f}")',
          { lvl: 3, must: [['class\\s+Student', 'Нужен класс Student.']], hints: ['`self.marks = []` в конструкторе.', 'Вывод: `f"{s.name}: {s.average():.2f}"`.'] })
      ]
    },

    '9-42': {
      hero: '🎮',
      story: 'В игре у каждого героя есть **атрибуты** (здоровье, сила, уровень) и **методы** (атаковать, лечиться, получить опыт). Методы меняют атрибуты по правилам игры. Сегодня делаем своего героя!',
      intro: 'Атрибуты объекта — `self.hp`, атрибуты класса — общие для всех: `count = 0` внутри класса.\nМетод может менять атрибуты, возвращать значения и вызывать другие методы: `self.heal(10)`.\n`__str__(self)` — как объект выглядит в `print()`.',
      games: [{ game: 'duel', label: 'Дуэль' }],
      steps: [
        { pic: '🦸', title: 'Герой', text: 'Методы меняют здоровье по правилам.', code: 'class Hero:\n    def __init__(self, name, hp):\n        self.name = name\n        self.hp = hp\n\n    def hit(self, dmg):\n        self.hp = max(0, self.hp - dmg)\n\n    def heal(self, x):\n        self.hp += x\n\n    def __str__(self):\n        return f"{self.name} ❤️{self.hp}"\n\nh = Hero("Манас", 100)\nh.hit(30)\nprint(h)\nh.heal(10)\nprint(h)' },
        { pic: '🔢', title: 'Атрибут класса', text: '`Hero.count` — общий счётчик всех созданных героев.', code: 'class Hero:\n    count = 0\n\n    def __init__(self, name):\n        self.name = name\n        Hero.count += 1\n\nHero("Айбек")\nHero("Нурай")\nprint("Героев:", Hero.count)' }
      ],
      mistakes: [
        { bad: 'class Hero:\n    def __init__(self, hp):\n        self.hp = hp\n    def heal(x):\n        self.hp += x\n\nh = Hero(50)\nh.heal(10)', good: 'class Hero:\n    def __init__(self, hp):\n        self.hp = hp\n    def heal(self, x):\n        self.hp += x\n\nh = Hero(50)\nh.heal(10)\nprint(h.hp)', why: 'Первый параметр любого метода — `self`. Без него Python передаст объект в `x`, и всё сломается.' }
      ],
      skills: ['Пишу методы, меняющие атрибуты объекта', 'Использую атрибут класса', 'Описываю вывод объекта через `__str__`'],
      tasks: [
        O('class B:\n    def __init__(self):\n        self.n = 0\n    def add(self, k):\n        self.n += k\n        return self.n\nb = B()\nb.add(2)\nprint(b.add(3))', '5'),
        O('class P:\n    def __init__(self, name):\n        self.name = name\n    def __str__(self):\n        return "Я " + self.name\nprint(P("Ош"))', 'Я Ош'),
        C('Чем атрибут класса отличается от атрибута объекта?', ['Он общий для всех объектов класса', 'Он есть только у первого объекта', 'Его нельзя изменить', 'Ничем']),
        P('Класс `BankAccount(owner, balance=0)` с методами `deposit(x)` и `withdraw(x)` (если денег не хватает — баланс не меняется). Вводятся операции «+ 100» или «- 30», пока не `стоп`. Выведи итоговый баланс.', [['+ 100\n- 30\n- 500\nстоп', '70'], ['стоп', '0']],
          'class BankAccount:\n    def __init__(self, owner, balance=0):\n        self.owner = owner\n        self.balance = balance\n\n    def deposit(self, x):\n        self.balance += x\n\n    def withdraw(self, x):\n        if x <= self.balance:\n            self.balance -= x\n\nacc = BankAccount("я")\nline = input()\nwhile line != "стоп":\n    op, x = line.split()\n    if op == "+":\n        acc.deposit(int(x))\n    else:\n        acc.withdraw(int(x))\n    line = input()\nprint(acc.balance)',
          { must: [['class\\s+BankAccount', 'Нужен класс BankAccount.']], hints: ['В withdraw проверь `if x <= self.balance:`.', 'Разбор строки: `op, x = line.split()`.'] }),
        P('Класс `Point(x, y)` с методом `dist(other)` — расстояние до другой точки, и `__str__` вида `(x, y)`. Введи 4 числа (x1 y1 x2 y2 по строкам). Выведи первую точку и расстояние с 2 знаками через пробел.', [['0\n0\n3\n4', '(0, 0) 5.00'], ['1\n1\n1\n1', '(1, 1) 0.00']],
          'class Point:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def dist(self, other):\n        return ((self.x - other.x) ** 2 + (self.y - other.y) ** 2) ** 0.5\n\n    def __str__(self):\n        return f"({self.x}, {self.y})"\n\np = Point(int(input()), int(input()))\nq = Point(int(input()), int(input()))\nprint(p, f"{p.dist(q):.2f}")',
          { lvl: 3, must: [['class\\s+Point', 'Нужен класс Point.'], ['__str__', 'Нужен метод __str__.']], hints: ['В dist обращайся к `other.x`, `other.y`.', '`__str__` возвращает строку `f"({self.x}, {self.y})"`.'] })
      ]
    },

    '9-43': {
      hero: '🧬',
      story: 'Кошка и корова — обе животные: у обеих есть имя и возраст, обе едят. Но звуки разные. Чтобы не копировать общее, в ООП есть **наследование**: класс-потомок получает всё от родителя и добавляет своё.',
      intro: '`class Cat(Animal):` — Cat наследует Animal.\nПотомок получает все атрибуты и методы родителя и может **переопределить** метод (написать свою версию).\n`super().__init__(name)` — вызвать конструктор родителя.\n`isinstance(c, Animal)` — True и для потомков.',
      steps: [
        { pic: '🧬', title: 'Родитель и потомки', text: 'Общее — в Animal, особенное — в потомках.', code: 'class Animal:\n    def __init__(self, name):\n        self.name = name\n\n    def speak(self):\n        return "..."\n\n    def intro(self):\n        print(self.name, "говорит:", self.speak())\n\nclass Cat(Animal):\n    def speak(self):\n        return "Мяу"\n\nclass Cow(Animal):\n    def speak(self):\n        return "Му"\n\nfor a in [Cat("Мурка"), Cow("Бурёнка"), Animal("Кто-то")]:\n    a.intro()' },
        { pic: '🧱', title: 'super()', text: 'Потомку нужен ещё атрибут — сначала вызываем конструктор родителя.', code: 'class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    def __init__(self, name, breed):\n        super().__init__(name)\n        self.breed = breed\n\nd = Dog("Тайган", "тайган")\nprint(d.name, "—", d.breed)\nprint(isinstance(d, Animal))' }
      ],
      mistakes: [
        { bad: 'class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    def __init__(self, name, breed):\n        self.breed = breed\n\nd = Dog("Тайган", "тайган")\nprint(d.name)', good: 'class Animal:\n    def __init__(self, name):\n        self.name = name\n\nclass Dog(Animal):\n    def __init__(self, name, breed):\n        super().__init__(name)\n        self.breed = breed\n\nd = Dog("Тайган", "тайган")\nprint(d.name)', why: 'Свой `__init__` потомка **заменяет** родительский. Без `super().__init__(name)` атрибут name не создастся.' }
      ],
      skills: ['Создаю класс-потомок', 'Переопределяю методы родителя', 'Вызываю конструктор родителя через `super()`'],
      tasks: [
        O('class A:\n    def hi(self):\n        return "A"\nclass B(A):\n    pass\nprint(B().hi())', 'A', 'B ничего не переопределил — метод взят у родителя.'),
        O('class A:\n    def hi(self):\n        return "A"\nclass B(A):\n    def hi(self):\n        return "B"\nprint(A().hi(), B().hi())', 'A B'),
        C('Что такое переопределение метода?', ['Потомок пишет свою версию метода родителя', 'Удаление метода', 'Вызов метода два раза', 'Переименование класса']),
        P('Класс `Shape` с методом `area()` (возвращает 0) и `describe()` → строка «Площадь: X». Потомки `Square(a)` и `Circle(r)` (π = 3.14). Введи сторону и радиус; выведи describe() для квадрата и круга (площадь круга с 2 знаками).', [['2\n1', 'Площадь: 4\nПлощадь: 3.14'], ['3\n2', 'Площадь: 9\nПлощадь: 12.56']],
          'class Shape:\n    def area(self):\n        return 0\n\n    def describe(self):\n        return "Площадь: " + str(self.area())\n\nclass Square(Shape):\n    def __init__(self, a):\n        self.a = a\n\n    def area(self):\n        return self.a * self.a\n\nclass Circle(Shape):\n    def __init__(self, r):\n        self.r = r\n\n    def area(self):\n        return round(3.14 * self.r * self.r, 2)\n\nprint(Square(int(input())).describe())\nprint(Circle(int(input())).describe())',
          { must: [['class\\s+Square\\s*\\(\\s*Shape', 'Square должен наследовать Shape.'], ['class\\s+Circle\\s*\\(\\s*Shape', 'Circle должен наследовать Shape.']], hints: ['describe() пишется один раз — в Shape; потомки переопределяют только area().'] }),
        P('Класс `Employee(name, salary)` с методом `pay()` → salary. Потомок `Manager(name, salary, bonus)` через `super()`, pay() = salary + bonus. Введи зарплату и бонус; выведи pay() сотрудника и менеджера через пробел.', [['1000\n300', '1000 1300'], ['500\n0', '500 500']],
          'class Employee:\n    def __init__(self, name, salary):\n        self.name = name\n        self.salary = salary\n\n    def pay(self):\n        return self.salary\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        super().__init__(name, salary)\n        self.bonus = bonus\n\n    def pay(self):\n        return self.salary + self.bonus\n\ns = int(input())\nb = int(input())\nprint(Employee("А", s).pay(), Manager("Б", s, b).pay())',
          { lvl: 3, must: [['super\\(\\)', 'Используй super().']], hints: ['В конструкторе Manager: `super().__init__(name, salary)`.'] })
      ]
    },

    '9-44': {
      hero: '🔐',
      story: 'В банкомате нельзя открыть сейф и взять деньги руками — только через кнопки «снять» и «пополнить». Это **инкапсуляция**: данные спрятаны, менять их можно лишь через проверенные методы.\nА **полиморфизм** — когда разные объекты отвечают на одну команду по-своему: «нарисуй» для круга и квадрата работает по-разному.',
      intro: '**Инкапсуляция:** атрибуты с двумя подчёркиваниями `self.__balance` недоступны снаружи класса; доступ — через методы (`get_balance()`, `deposit()`), которые проверяют данные.\nОдно подчёркивание `self._x` — соглашение «не трогай снаружи».\n**Полиморфизм:** один и тот же вызов `obj.area()` работает для любых объектов, у которых есть такой метод.',
      steps: [
        { pic: '🏧', title: 'Сейф с кнопками', text: 'Баланс спрятан: −100 не прошло проверку. Добавь в конец строку `print(acc.__balance)` — Python не даст заглянуть в сейф.', code: 'class Account:\n    def __init__(self):\n        self.__balance = 0\n\n    def deposit(self, x):\n        if x > 0:\n            self.__balance += x\n\n    def get_balance(self):\n        return self.__balance\n\nacc = Account()\nacc.deposit(500)\nacc.deposit(-100)\nprint(acc.get_balance())' },
        { pic: '🎭', title: 'Одна команда — разные действия', text: 'Цикл не знает, какая фигура перед ним, — просто вызывает `area()`.', code: 'class Square:\n    def __init__(self, a):\n        self.a = a\n    def area(self):\n        return self.a ** 2\n\nclass Triangle:\n    def __init__(self, a, h):\n        self.a = a\n        self.h = h\n    def area(self):\n        return self.a * self.h / 2\n\nfor f in [Square(3), Triangle(4, 5), Square(1)]:\n    print(type(f).__name__, f.area())' }
      ],
      mistakes: [
        { bad: 'class Temp:\n    def __init__(self):\n        self.celsius = 0\n\nt = Temp()\nt.celsius = -500\nprint(t.celsius)', good: 'class Temp:\n    def __init__(self):\n        self.__c = 0\n\n    def set(self, c):\n        if c >= -273:\n            self.__c = c\n\n    def get(self):\n        return self.__c\n\nt = Temp()\nt.set(-500)\nprint(t.get())', why: 'Открытый атрибут можно испортить невозможным значением (−500 °C ниже абсолютного нуля). Метод-«охранник» проверяет данные.' }
      ],
      skills: ['Прячу данные: закрытые атрибуты `__x`', 'Даю доступ через методы с проверкой', 'Использую полиморфизм: одинаковый метод у разных классов'],
      tasks: [
        M('Соедини принцип ООП и описание.', [['Инкапсуляция', 'данные спрятаны, доступ через методы'], ['Наследование', 'потомок получает всё от родителя'], ['Полиморфизм', 'одна команда — разное поведение']]),
        C('Что будет при обращении `obj.__secret` снаружи класса?', ['Ошибка AttributeError', 'Вернётся значение', 'Вернётся None', 'Атрибут удалится']),
        O('class A:\n    def __init__(self):\n        self.__x = 5\n    def get(self):\n        return self.__x * 2\nprint(A().get())', '10'),
        P('Класс `Thermometer` хранит температуру в закрытом `__t` (начально 0). Метод `set(t)` меняет её, только если t от −50 до 60; `get()` возвращает. Вводятся 3 значения — выведи get() после каждого set.', [['20\n100\n-10', '20\n20\n-10'], ['-60\n60\n61', '0\n60\n60']],
          'class Thermometer:\n    def __init__(self):\n        self.__t = 0\n\n    def set(self, t):\n        if -50 <= t <= 60:\n            self.__t = t\n\n    def get(self):\n        return self.__t\n\nth = Thermometer()\nfor i in range(3):\n    th.set(int(input()))\n    print(th.get())',
          { must: [['self\\.__t', 'Храни температуру в закрытом атрибуте self.__t.']], hints: ['В set: `if -50 <= t <= 60: self.__t = t`.'] }),
        P('Полиморфизм: классы `Car` и `Bike` с методом `move()`: машина возвращает «Еду на машине», велосипед — «Кручу педали». Вводится список слов car/bike в строке — для каждого выведи move().', [['car bike car', 'Еду на машине\nКручу педали\nЕду на машине'], ['bike', 'Кручу педали']],
          'class Car:\n    def move(self):\n        return "Еду на машине"\n\nclass Bike:\n    def move(self):\n        return "Кручу педали"\n\nfor w in input().split():\n    v = Car() if w == "car" else Bike()\n    print(v.move())', { lvl: 3, must: [['class\\s+Car', 'Нужен класс Car.'], ['class\\s+Bike', 'Нужен класс Bike.']], hints: ['Создай объект по слову, затем просто вызови `v.move()`.'] })
      ]
    },

    '9-45': {
      hero: '📚',
      story: 'Практическая работа: программа «Школьная библиотека» на классах. Книги, читатели, выдача и возврат. Именно так строятся настоящие системы — из объектов, которые общаются друг с другом.',
      intro: 'Спланируй классы: какие **объекты** есть в задаче (книга, библиотека), какие у них **данные** (атрибуты) и **действия** (методы). Объекты могут хранить другие объекты: у библиотеки — список книг.',
      criteria: ['**5** — все классы и методы работают, данные защищены от неверных действий', '**4** — классы работают, без проверок', '**3** — работает класс Book', 'Плюс: наследование (например, Учебник — потомок Книги).'],
      steps: [
        { pic: '📝', title: 'Проектируем классы', text: 'Сначала выпиши объекты, их данные и действия.', lang: 'text', code: 'Book      данные: title, taken      действия: —\nLibrary   данные: books (список)    действия: add, take, give_back, free' },
        { pic: '📚', title: 'Библиотека из объектов', text: 'Library хранит список объектов Book.', code: 'class Book:\n    def __init__(self, title):\n        self.title = title\n        self.taken = False\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(Book(title))\n\n    def take(self, title):\n        for b in self.books:\n            if b.title == title and not b.taken:\n                b.taken = True\n                return True\n        return False\n\n    def free(self):\n        return [b.title for b in self.books if not b.taken]\n\nlib = Library()\nfor t in ["Манас", "Джамиля", "Белый пароход"]:\n    lib.add(t)\nprint(lib.take("Джамиля"), lib.take("Джамиля"))\nprint(lib.free())' }
      ],
      mistakes: [
        { bad: 'class Library:\n    books = []\n    def add(self, t):\n        self.books.append(t)\n\na = Library()\nb = Library()\na.add("Манас")\nprint(b.books)', good: 'class Library:\n    def __init__(self):\n        self.books = []\n    def add(self, t):\n        self.books.append(t)\n\na = Library()\nb = Library()\na.add("Манас")\nprint(b.books)', why: 'Список, объявленный в теле класса, — **общий** для всех объектов: книга появилась в обеих библиотеках. Свой список каждому объекту создают в `__init__`.' }
      ],
      skills: ['Проектирую классы для задачи', 'Храню объекты внутри других объектов', 'Защищаю данные от неверных действий'],
      tasks: [
        P('Классы `Book(title)` и `Library` с методами `add(title)`, `take(title)` → True/False (нельзя взять выданную или несуществующую), `give_back(title)` и `free()` — список свободных. Команды: «add Название», «take Название», «back Название», «free», «стоп». На take печатай True/False, на free — свободные книги через запятую с пробелом.',
          [['add Манас\nadd Джамиля\ntake Манас\ntake Манас\nfree\nback Манас\nfree\nстоп', 'True\nFalse\nДжамиля\nМанас, Джамиля'], ['add Белый пароход\ntake Джамиля\nfree\nстоп', 'False\nБелый пароход']],
          'class Book:\n    def __init__(self, title):\n        self.title = title\n        self.taken = False\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, title):\n        self.books.append(Book(title))\n\n    def take(self, title):\n        for b in self.books:\n            if b.title == title and not b.taken:\n                b.taken = True\n                return True\n        return False\n\n    def give_back(self, title):\n        for b in self.books:\n            if b.title == title:\n                b.taken = False\n\n    def free(self):\n        return [b.title for b in self.books if not b.taken]\n\nlib = Library()\nline = input()\nwhile line != "стоп":\n    cmd = line.split(" ", 1)\n    if cmd[0] == "add":\n        lib.add(cmd[1])\n    elif cmd[0] == "take":\n        print(lib.take(cmd[1]))\n    elif cmd[0] == "back":\n        lib.give_back(cmd[1])\n    else:\n        print(", ".join(lib.free()))\n    line = input()',
          { must: [['class\\s+Book', 'Нужен класс Book.'], ['class\\s+Library', 'Нужен класс Library.']], hints: ['Раздели команду и название: `cmd = line.split(" ", 1)`.', 'У Book флажок `taken`.', 'free(): `[b.title for b in self.books if not b.taken]`.'] }),
        P('Добавь наследование: `Textbook(title, grade)` — потомок Book; метод `info()` у Book → «Название», у Textbook → «Название (N класс)». Введи название и класс учебника; выведи info() книги «Манас» и учебника.', [['Информатика\n9', 'Манас\nИнформатика (9 класс)'], ['Алгебра\n7', 'Манас\nАлгебра (7 класс)']],
          'class Book:\n    def __init__(self, title):\n        self.title = title\n\n    def info(self):\n        return self.title\n\nclass Textbook(Book):\n    def __init__(self, title, grade):\n        super().__init__(title)\n        self.grade = grade\n\n    def info(self):\n        return f"{self.title} ({self.grade} класс)"\n\nprint(Book("Манас").info())\nprint(Textbook(input(), int(input())).info())',
          { lvl: 3, must: [['class\\s+Textbook\\s*\\(\\s*Book', 'Textbook должен наследовать Book.']], hints: ['`super().__init__(title)` в конструкторе Textbook.'] }),
        C('Где правильно создавать список книг библиотеки?', ['В `__init__`: `self.books = []`', 'В теле класса: `books = []`', 'В глобальной переменной', 'В методе take']),
        O('class B:\n    def __init__(self, t):\n        self.t = t\nbooks = [B("А"), B("Б")]\nprint([b.t for b in books])', "['А', 'Б']"),
        M('Соедини класс и его ответственность.', [['Book', 'хранит название и статус'], ['Library', 'хранит книги и выдаёт их'], ['Textbook', 'книга с номером класса']])
      ]
    },

    '9-46': {
      hero: '🖱',
      story: 'Раньше с компьютером общались только командами в чёрном окне. Потом появились окна, кнопки и мышь — **графический интерфейс** (GUI). Сегодня им пользуется каждый: от калькулятора до игр.\nПрежде чем писать свои окна, разберёмся, из чего они состоят и что делает интерфейс удобным.',
      intro: '**GUI** (Graphical User Interface) — окна, кнопки, поля ввода, меню. **Виджет** — элемент интерфейса: надпись (Label), кнопка (Button), поле ввода (Entry), флажок, список.\n**Компоновка** — как виджеты расположены: столбиком, в ряд, по сетке.\n**Хороший интерфейс:** понятные надписи, крупные кнопки, ошибки объясняются, важное — на виду.',
      steps: [
        { pic: '🪟', title: 'Из чего состоит окно', text: 'Окно (Tk) содержит виджеты. Нажми «Запустить» — увидишь окно с надписью, полем и кнопкой. Нажми кнопку!', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Приветствие")\ntk.Label(root, text="Как тебя зовут?").pack()\nname = tk.Entry(root)\nname.pack()\nanswer = tk.Label(root, text="")\nanswer.pack()\n\ndef hello():\n    answer.config(text="Привет, " + name.get() + "!")\n\ntk.Button(root, text="Поздороваться", command=hello).pack()\nroot.mainloop()' },
        { pic: '🧭', title: 'Правила удобства', text: '1) Пользователь понимает, что делать, без инструкции. 2) Кнопки подписаны действием («Сохранить», а не «ОК»). 3) Ошибка объясняет, как исправить. 4) Однотипные элементы выглядят одинаково.' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Кнопка «ОК» без пояснений; при ошибке — «Error 0x45»', good: 'Кнопка «Рассчитать стоимость»; при ошибке — «Введите число, например 120»', why: 'Пользователь не должен гадать. Подписи и сообщения — на понятном языке и с подсказкой.' }
      ],
      skills: ['Объясняю, что такое GUI и виджет', 'Называю основные виджеты', 'Оцениваю удобство интерфейса'],
      tasks: [
        M('Соедини виджет и назначение.', [['Label', 'надпись'], ['Button', 'кнопка'], ['Entry', 'поле ввода одной строки'], ['Tk', 'главное окно']]),
        C('Что значит GUI?', ['Графический интерфейс пользователя', 'Язык программирования', 'Тип файла', 'Командная строка']),
        C('Какая подпись кнопки лучше?', ['«Отправить заявку»', '«ОК»', '«Кнопка 1»', '«Нажми»']),
        C('Пользователь ввёл буквы вместо числа. Что должна сделать программа?', ['Объяснить ошибку и подсказать, что ввести', 'Закрыться', 'Ничего не делать', 'Показать код ошибки']),
        R('Расставь этапы создания окна на tkinter.', ['import tkinter as tk', 'root = tk.Tk()', 'Создать виджеты: Label, Entry, Button', 'Разместить их: pack() или grid()', 'root.mainloop()'])
      ]
    },

    '9-47': {
      hero: '📬',
      story: 'Обычная программа идёт сверху вниз и заканчивается. А приложение с окном **ждёт**: ничего не делает, пока ты не нажмёшь кнопку. Нажал — сработала нужная функция — снова ждёт.\nЭто **событийная модель**: программа реагирует на события (клик, ввод, нажатие клавиши).',
      intro: '**Событие** — клик, нажатие клавиши, ввод текста, закрытие окна.\n**Обработчик** — функция, которая вызывается при событии: `Button(..., command=обработчик)`.\n**Цикл событий** `root.mainloop()` — ждёт события и вызывает обработчики.\nСхема обработки: **ввод** (Entry.get) → **проверка** → **вычисление** → **вывод** (Label.config).',
      steps: [
        { pic: '🔄', title: 'Ввод → обработка → вывод', text: 'Обработчик читает поле, проверяет, считает и показывает результат. Попробуй ввести буквы.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Квадрат числа")\nentry = tk.Entry(root)\nentry.pack()\nresult = tk.Label(root, text="Введите число")\nresult.pack()\n\ndef calc():\n    s = entry.get()\n    if s.lstrip("-").isdigit():\n        n = int(s)\n        result.config(text=f"{n}² = {n * n}")\n    else:\n        result.config(text="Нужно целое число")\n\ntk.Button(root, text="Посчитать", command=calc).pack()\nroot.mainloop()' },
        { pic: '🎯', title: 'Счётчик кликов', text: 'Состояние (число кликов) хранится между событиями.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nclicks = 0\nlabel = tk.Label(root, text="Кликов: 0")\nlabel.pack()\n\ndef click():\n    global clicks\n    clicks += 1\n    label.config(text=f"Кликов: {clicks}")\n\ntk.Button(root, text="Жми!", command=click).pack()\nroot.mainloop()' }
      ],
      mistakes: [
        { lang: 'tk', bad: 'import tkinter as tk\nroot = tk.Tk()\nlabel = tk.Label(root, text="?")\nlabel.pack()\n\ndef hi():\n    label.config(text="Привет")\n\ntk.Button(root, text="Нажми", command=hi()).pack()\nroot.mainloop()', good: 'import tkinter as tk\nroot = tk.Tk()\nlabel = tk.Label(root, text="?")\nlabel.pack()\n\ndef hi():\n    label.config(text="Привет")\n\ntk.Button(root, text="Нажми", command=hi).pack()\nroot.mainloop()', why: '`command=hi()` вызывает функцию **сразу** при создании кнопки, а кнопке передаёт её результат (None). Нужно передать саму функцию: `command=hi` — без скобок.' }
      ],
      skills: ['Объясняю событийную модель', 'Пишу обработчик и связываю его с кнопкой', 'Строю обработку: ввод → проверка → вывод'],
      tasks: [
        C('Что делает `root.mainloop()`?', ['Запускает цикл ожидания событий', 'Закрывает окно', 'Создаёт кнопку', 'Повторяет программу 10 раз']),
        C('Как правильно привязать функцию go к кнопке?', ['`command=go`', '`command=go()`', '`command="go"`', '`go=command`']),
        M('Соедини понятие и пример.', [['Событие', 'нажатие кнопки'], ['Обработчик', 'функция, вызываемая по клику'], ['Цикл событий', 'mainloop()']]),
        R('Расставь шаги обработчика.', ['s = entry.get()', 'if s.isdigit():', '    n = int(s)', '    label.config(text=str(n * 2))']),
        K('Сделай окно: поле ввода, кнопка «Удвоить» и надпись. По нажатию в надписи — число, умноженное на 2.', TK0, [{ fill: ['21'], press: 'Удвоить', want: '42' }, { fill: ['5'], press: 'Удвоить', want: '10' }],
          'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root)\ne.pack()\nres = tk.Label(root, text="")\nres.pack()\n\ndef double():\n    res.config(text=str(int(e.get()) * 2))\n\ntk.Button(root, text="Удвоить", command=double).pack()\nroot.mainloop()',
          { hints: ['Нужны Entry, Label и Button с `command=double`.', 'В обработчике: `res.config(text=str(int(e.get()) * 2))`.', 'В конце — `root.mainloop()`.'] })
      ]
    },

    '9-48': {
      hero: '🎨',
      story: 'Компьютерная графика — это математика: координаты, углы, повторения. Логотипы, узоры и даже фракталы рисуются короткими программами. Сегодня черепашка Python рисует по координатам, разными цветами и с помощью функций.',
      intro: 'Координаты: центр (0, 0), x — вправо, y — вверх. `t.goto(x, y)` — переход в точку (рисует, если перо опущено).\n`t.penup()` / `t.pendown()`, `t.color("red")`, `t.circle(r)`, `t.setheading(угол)`.\nФункция `def square(size):` + цикл = узоры любой сложности.',
      games: [{ game: 'turtle', label: 'Черепашка: уровни' }, { game: 'turtle', level: 0, label: 'Черепашка: свободное рисование' }],
      steps: [
        { pic: '📍', title: 'Рисуем по координатам', text: 'Домик из отрезков между точками.', lang: 'turtle', code: 'import turtle\nt = turtle.Turtle()\nt.penup()\nt.goto(-50, 0)\nt.pendown()\nfor x, y in [(50, 0), (50, 80), (0, 130), (-50, 80), (-50, 0)]:\n    t.goto(x, y)' },
        { pic: '🌈', title: 'Цвет и окружности', text: 'Мишень из окружностей разного цвета.', lang: 'turtle', code: 'import turtle\nt = turtle.Turtle()\ncolors = ["red", "orange", "green", "blue"]\nfor i in range(4):\n    t.penup()\n    t.goto(0, -20 * (i + 1))\n    t.pendown()\n    t.color(colors[i])\n    t.circle(20 * (i + 1))' },
        { pic: '🌀', title: 'Спираль', text: 'Длина шага растёт — получается спираль.', lang: 'turtle', code: 'import turtle\nt = turtle.Turtle()\nfor i in range(40):\n    t.forward(5 + i * 3)\n    t.left(91)' }
      ],
      mistakes: [
        { lang: 'turtle', bad: 'import turtle\nt = turtle.Turtle()\nt.forward(50)\nt.goto(0, 100)\nt.forward(50)', good: 'import turtle\nt = turtle.Turtle()\nt.forward(50)\nt.penup()\nt.goto(0, 100)\nt.pendown()\nt.forward(50)', why: 'С опущенным пером `goto` рисует линию к новой точке. Чтобы «перепрыгнуть», подними перо `penup()`.' }
      ],
      skills: ['Рисую по координатам `goto`', 'Меняю цвет и рисую окружности', 'Создаю узоры циклами и функциями'],
      tasks: [
        C('Куда направлена ось y в turtle?', ['Вверх', 'Вниз', 'Вправо', 'Влево']),
        C('Что сделать, чтобы перейти в другую точку без линии?', ['penup(), goto(…), pendown()', 'Просто goto(…)', 'color("white")', 'circle(0)']),
        T('Нарисуй отрезками треугольник с вершинами (0, 0), (100, 0), (50, 80) и обратно в (0, 0) — через goto.', 'import turtle\nt = turtle.Turtle()\nt.goto(100, 0)\nt.goto(50, 80)\nt.goto(0, 0)', { hints: ['Черепашка уже в (0, 0) с опущенным пером.', 'Три вызова goto.'] }),
        T('Нарисуй «плюс»: две линии длиной 100 крест-накрест с центром в (0, 0) (горизонтальная от (−50, 0) до (50, 0), вертикальная от (0, −50) до (0, 50)).', 'import turtle\nt = turtle.Turtle()\nt.penup()\nt.goto(-50, 0)\nt.pendown()\nt.goto(50, 0)\nt.penup()\nt.goto(0, -50)\nt.pendown()\nt.goto(0, 50)', { hints: ['Подними перо, перейди в начало линии, опусти перо, проведи линию через goto.'] }),
        T('Нарисуй 3 квадрата со стороной 40, стоящих в ряд вплотную (левый нижний угол первого — (0, 0)).', 'import turtle\nt = turtle.Turtle()\n\ndef square(x):\n    t.penup()\n    t.goto(x, 0)\n    t.pendown()\n    for i in range(4):\n        t.forward(40)\n        t.left(90)\n\nfor k in range(3):\n    square(40 * k)', { lvl: 3, hints: ['Функция `square(x)` рисует квадрат из точки (x, 0).', 'Вызови её для x = 0, 40, 80.'] })
      ]
    },

    '9-49': {
      hero: '🪟',
      story: 'Tkinter встроен в Python — не нужно ничего устанавливать. Несколько строк — и у тебя настоящее окно с заголовком. Сегодня создаём и настраиваем главное окно приложения.',
      intro: '`import tkinter as tk` → `root = tk.Tk()` — главное окно.\n`root.title("Заголовок")`, `root.geometry("300x200")` — размер.\nВиджеты создаются с указанием окна-родителя: `tk.Label(root, text="…")` и размещаются `pack()`.\nВ конце **обязательно** `root.mainloop()`.\n*Здесь окно показывается на странице урока — в учебной модели tkinter.*',
      steps: [
        { pic: '🪟', title: 'Первое окно', text: 'Окно с заголовком и надписью.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Моё первое окно")\nroot.geometry("300x150")\ntk.Label(root, text="Привет из Python! 🐍").pack()\nroot.mainloop()' },
        { pic: '🎨', title: 'Оформление', text: 'Шрифт, цвет текста `fg` и фона `bg`.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Афиша")\ntk.Label(root, text="Школьный концерт", font=("Arial", 18), fg="darkblue").pack()\ntk.Label(root, text="Пятница, 15:00", bg="yellow").pack()\nroot.mainloop()' }
      ],
      mistakes: [
        { lang: 'tk', bad: 'import tkinter as tk\nroot = tk.Tk()\ntk.Label(root, text="Привет")\nroot.mainloop()', good: 'import tkinter as tk\nroot = tk.Tk()\ntk.Label(root, text="Привет").pack()\nroot.mainloop()', why: 'Виджет создан, но не размещён — в окне его не видно. Не забывай `pack()` (или `grid()`).' }
      ],
      skills: ['Создаю окно Tk и задаю заголовок', 'Добавляю надписи с оформлением', 'Запускаю цикл `mainloop()`'],
      tasks: [
        C('Какая строка создаёт главное окно?', ['`root = tk.Tk()`', '`root = tk.Window()`', '`root = tk.Label()`', '`root = tkinter()`']),
        C('Что произойдёт, если забыть `pack()` у надписи?', ['Надпись не появится в окне', 'Будет ошибка', 'Окно закроется', 'Надпись будет внизу']),
        R('Расставь строки программы.', ['import tkinter as tk', 'root = tk.Tk()', 'root.title("Окно")', 'tk.Label(root, text="Привет").pack()', 'root.mainloop()']),
        K('Создай окно с заголовком и надписью «Привет, мир!».', TK0, [{ want: 'Привет, мир!' }], 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Привет")\ntk.Label(root, text="Привет, мир!").pack()\nroot.mainloop()', { hints: ['`tk.Label(root, text="Привет, мир!").pack()`', 'В конце `root.mainloop()`.'] }),
        K('Сделай окно-визитку: три надписи — «Имя: Айбек», «Класс: 9», «Школа: АИЛ».', TK0, [{ want: 'Имя: Айбек' }, { want: 'Класс: 9' }, { want: 'Школа: АИЛ' }],
          'import tkinter as tk\nroot = tk.Tk()\nroot.title("Визитка")\nfor s in ["Имя: Айбек", "Класс: 9", "Школа: АИЛ"]:\n    tk.Label(root, text=s).pack()\nroot.mainloop()', { hints: ['Три Label с pack() — или цикл по списку строк.'] })
      ]
    },

    '9-50': {
      hero: '🧩',
      story: 'Окно — как конструктор: надписи, поля ввода и кнопки складываются в форму. Сегодня собираем формы из виджетов и размещаем их аккуратно: столбиком, в ряд или по сетке.',
      intro: '`tk.Label(root, text=…)` — надпись, `tk.Entry(root)` — поле, `tk.Button(root, text=…, command=…)` — кнопка.\n**pack()** — столбиком (по умолчанию) или в ряд `pack(side="left")`.\n**grid(row=…, column=…)** — по сетке, как таблица.\nПоле ввода: `e.get()` — прочитать, `e.delete(0, "end")` — очистить, `e.insert(0, "текст")` — вставить.\nНадпись меняют: `label.config(text="…")`.',
      steps: [
        { pic: '📋', title: 'Форма по сетке', text: 'Подписи в первом столбце, поля — во втором.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Регистрация")\ntk.Label(root, text="Имя:").grid(row=0, column=0)\nname = tk.Entry(root)\nname.grid(row=0, column=1)\ntk.Label(root, text="Класс:").grid(row=1, column=0)\ngrade = tk.Entry(root)\ngrade.grid(row=1, column=1)\nout = tk.Label(root, text="")\nout.grid(row=3, column=1)\n\ndef save():\n    out.config(text=f"{name.get()}, {grade.get()} класс ✅")\n\ntk.Button(root, text="Записаться", command=save).grid(row=2, column=1)\nroot.mainloop()' },
        { pic: '➡️', title: 'Кнопки в ряд', text: '`side="left"` выстраивает кнопки по горизонтали.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nlabel = tk.Label(root, text="Выбери ответ")\nlabel.pack()\nfor ans in ["А", "Б", "В"]:\n    tk.Button(root, text=ans).pack(side="left")\nroot.mainloop()' }
      ],
      mistakes: [
        { lang: 'tk', bad: 'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root).pack()\n\ndef show():\n    print(e.get())\n\ntk.Button(root, text="Показать", command=show).pack()\nroot.mainloop()', good: 'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root)\ne.pack()\n\ndef show():\n    print(e.get())\n\ntk.Button(root, text="Показать", command=show).pack()\nroot.mainloop()', why: '`pack()` возвращает None, поэтому `e = tk.Entry(root).pack()` кладёт в e пустоту. Сначала сохрани виджет, потом размести.' }
      ],
      skills: ['Создаю формы из Label, Entry, Button', 'Размещаю виджеты pack и grid', 'Читаю поле `get()` и меняю надпись `config()`'],
      tasks: [
        C('Как прочитать текст из поля ввода `e`?', ['`e.get()`', '`e.text`', '`e.read()`', '`input(e)`']),
        C('Как поставить виджет во вторую строку и первый столбец сетки?', ['`grid(row=1, column=0)`', '`grid(row=2, column=1)`', '`pack(2, 1)`', '`grid(1, 2)`']),
        M('Соедини действие и код.', [['Изменить надпись', '`label.config(text="…")`'], ['Очистить поле', '`e.delete(0, "end")`'], ['Разместить в ряд', '`pack(side="left")`']]),
        K('Форма «Приветствие»: поле для имени, кнопка «Привет» и надпись. По нажатию надпись — «Привет, имя!».', TK0, [{ fill: ['Нурай'], press: 'Привет', want: 'Привет, Нурай!' }, { fill: ['Айбек'], press: 'Привет', want: 'Привет, Айбек!' }],
          'import tkinter as tk\nroot = tk.Tk()\nname = tk.Entry(root)\nname.pack()\nout = tk.Label(root, text="")\nout.pack()\n\ndef hello():\n    out.config(text="Привет, " + name.get() + "!")\n\ntk.Button(root, text="Привет", command=hello).pack()\nroot.mainloop()', { hints: ['Сохрани Entry и Label в переменные, потом pack().', 'В обработчике: `out.config(text="Привет, " + name.get() + "!")`.'] }),
        K('Калькулятор суммы: два поля, кнопка «Сумма», надпись с результатом.', TK0, [{ fill: ['2', '3'], press: 'Сумма', want: '5' }, { fill: ['10', '-4'], press: 'Сумма', want: '6' }],
          'import tkinter as tk\nroot = tk.Tk()\na = tk.Entry(root)\na.pack()\nb = tk.Entry(root)\nb.pack()\nres = tk.Label(root, text="")\nres.pack()\n\ndef add():\n    res.config(text=str(int(a.get()) + int(b.get())))\n\ntk.Button(root, text="Сумма", command=add).pack()\nroot.mainloop()', { lvl: 3, hints: ['Два Entry; в обработчике `int(a.get()) + int(b.get())`.', 'Результат — в надпись: `res.config(text=str(…))`.'] })
      ]
    },

    '9-51': {
      hero: '⚡',
      story: 'Приложение «живое», когда оно правильно реагирует на всё: верный и неверный ввод, повторные нажатия, разные кнопки. Сегодня учимся писать обработчики событий так, чтобы приложение не ломалось и было дружелюбным.',
      intro: 'Обработчик = функция без параметров для `command=`.\nВнутри: прочитай данные (`get()`), **проверь** (`isdigit()`, `try/except`), посчитай, покажи (`config`).\nСостояние между нажатиями — в глобальной переменной (`global`) или атрибуте объекта.\nСообщения: `from tkinter import messagebox` → `messagebox.showinfo("Заголовок", "Текст")`, `showerror`.',
      steps: [
        { pic: '🛡', title: 'Защита от неверного ввода', text: '`try/except` ловит ошибку перевода в число. Попробуй ввести «абв».', lang: 'tk', code: 'import tkinter as tk\nfrom tkinter import messagebox\nroot = tk.Tk()\nroot.title("Рост в метрах")\ne = tk.Entry(root)\ne.pack()\n\ndef convert():\n    try:\n        cm = float(e.get())\n        messagebox.showinfo("Результат", f"{cm / 100} м")\n    except ValueError:\n        messagebox.showerror("Ошибка", "Введите число, например 165")\n\ntk.Button(root, text="Перевести", command=convert).pack()\nroot.mainloop()' },
        { pic: '🎲', title: 'Игра «Угадай число»', text: 'Состояние — загаданное число и число попыток.', lang: 'tk', code: 'import tkinter as tk\nimport random\nroot = tk.Tk()\nroot.title("Угадай число 1–20")\nsecret = random.randint(1, 20)\ntries = 0\ne = tk.Entry(root)\ne.pack()\nmsg = tk.Label(root, text="Я загадал число от 1 до 20")\nmsg.pack()\n\ndef guess():\n    global tries\n    tries += 1\n    g = int(e.get())\n    if g < secret:\n        msg.config(text="Больше ⬆️")\n    elif g > secret:\n        msg.config(text="Меньше ⬇️")\n    else:\n        msg.config(text=f"Угадал за {tries} попыток! 🎉")\n\ntk.Button(root, text="Проверить", command=guess).pack()\nroot.mainloop()' }
      ],
      mistakes: [
        { lang: 'tk', bad: 'import tkinter as tk\nroot = tk.Tk()\ncount = 0\nlab = tk.Label(root, text="0")\nlab.pack()\n\ndef plus():\n    count += 1\n    lab.config(text=str(count))\n\ntk.Button(root, text="+", command=plus).pack()\nroot.mainloop()', good: 'import tkinter as tk\nroot = tk.Tk()\ncount = 0\nlab = tk.Label(root, text="0")\nlab.pack()\n\ndef plus():\n    global count\n    count += 1\n    lab.config(text=str(count))\n\ntk.Button(root, text="+", command=plus).pack()\nroot.mainloop()', why: 'Обработчик меняет глобальный счётчик — нужен `global count`, иначе при нажатии будет ошибка.' }
      ],
      skills: ['Пишу обработчики событий для кнопок', 'Защищаю приложение от неверного ввода', 'Храню состояние между нажатиями'],
      tasks: [
        C('Как поймать ошибку, если пользователь ввёл не число?', ['try: … except ValueError:', 'if error:', 'catch ValueError', 'Никак']),
        C('Зачем `global` в обработчике счётчика кликов?', ['Чтобы менять переменную, созданную вне функции', 'Чтобы кнопка работала быстрее', 'Чтобы окно не закрылось', 'Это необязательно']),
        O('try:\n    x = int("12а")\nexcept ValueError:\n    x = 0\nprint(x)', '0'),
        K('Счётчик: надпись «0» и две кнопки «+» и «−», меняющие число на 1.', TK0, [{ press: '+', want: '1' }, { press: '−', want: '-1' }],
          'import tkinter as tk\nroot = tk.Tk()\nn = 0\nlab = tk.Label(root, text="0")\nlab.pack()\n\ndef plus():\n    global n\n    n += 1\n    lab.config(text=str(n))\n\ndef minus():\n    global n\n    n -= 1\n    lab.config(text=str(n))\n\ntk.Button(root, text="+", command=plus).pack(side="left")\ntk.Button(root, text="−", command=minus).pack(side="left")\nroot.mainloop()', { hints: ['Глобальное число n и два обработчика с `global n`.', 'Минус — символ «−» в тексте кнопки.'] }),
        K('Конвертер сомов в доллары по курсу 87: поле, кнопка «Перевести», надпись. Если ввели не число — надпись «Ошибка ввода», иначе сумма в долларах с 2 знаками.', TK0, [{ fill: ['870'], press: 'Перевести', want: '10.00' }, { fill: ['abc'], press: 'Перевести', want: 'Ошибка ввода' }],
          'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root)\ne.pack()\nres = tk.Label(root, text="")\nres.pack()\n\ndef convert():\n    try:\n        som = float(e.get())\n        res.config(text=f"{som / 87:.2f}")\n    except ValueError:\n        res.config(text="Ошибка ввода")\n\ntk.Button(root, text="Перевести", command=convert).pack()\nroot.mainloop()', { lvl: 3, hints: ['Оберни `float(e.get())` в try/except ValueError.', 'Формат: `f"{som / 87:.2f}"`.'] })
      ]
    },

    '9-52': Object.assign(control([33, 34, 35, 37, 39, 41, 42, 43, 44], 'Контрольная работа за III четверть: сортировки, матрицы, классы и наследование. После контрольной — мини-проект: приложение с окном tkinter (калькулятор, викторина или конвертер).'), {
      criteria: ['**Контрольная:** 5 — 90% и больше, 4 — 70–89%, 3 — 50–69%', '**Мини-проект:** окно с заголовком, не меньше 3 виджетов, обработчик кнопки, защита от неверного ввода', 'Проект сдаётся файлом .py и демонстрируется классу.'],
      games: [{ game: 'sorter' }]
    })
  });
})();
