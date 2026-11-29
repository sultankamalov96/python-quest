/* IV четверть, 10 класс (уроки 27–34): строки, списки, функции, мини-проект на Python, итоговая контрольная.
   11 класс (уроки 27–34): ООП, Tkinter, веб-приложение на Flask с шаблонами и SQLite (учебная модель сервера прямо в уроке),
   итоговый проект и его защита, итоговая контрольная. */
(function () {
  const { C, O, I, M, R, P, K, F, control } = LK;
  const FL0 = 'from flask import Flask\napp = Flask(__name__)\n';
  const TK0 = 'import tkinter as tk\nroot = tk.Tk()\n';
  Object.assign(LESSONS, {
    // ================================================================ 10 класс
    '10-27': {
      hero: '🔤',
      story: 'Логин, пароль, сообщение в чате, адрес сайта, поисковый запрос — всё это строки. Программы постоянно их режут, склеивают, проверяют и чистят. Python для этого — один из лучших языков.',
      intro: 'Индексы с 0, с конца — отрицательные: `s[0]`, `s[-1]`. Срез `s[a:b:шаг]`, `s[::-1]` — наоборот.\nСтроки неизменяемы — методы возвращают новую строку.\nМетоды: `upper`, `lower`, `strip`, `replace`, `split`, `join`, `find`, `count`, `startswith`, `endswith`, `isdigit`, `isalpha`.\n`in` — поиск подстроки. f-строки — форматирование.',
      games: [{ puzzles: 12 }, { game: 'cipher' }],
      steps: [
        { pic: '✂️', title: 'Срезы', text: 'Разбираем адрес почты и дату.', code: 'email = "aigul.osmonova@gmail.com"\nname, domain = email.split("@")\nprint(name, "|", domain)\ndate = "2027-05-25"\nprint(date[8:] + "." + date[5:7] + "." + date[:4])' },
        { pic: '🧽', title: 'Чистим ввод', text: 'Пользователь ввёл имя с пробелами и разным регистром.', code: 'raw = "   нУРАЙ   "\nprint("[" + raw.strip().capitalize() + "]")\nprint("палиндром" if "шалаш" == "шалаш"[::-1] else "нет")' }
      ],
      mistakes: [
        { bad: 's = "python"\ns.upper()\nprint(s)', good: 's = "python"\ns = s.upper()\nprint(s)', why: 'Методы строк не меняют исходную строку. Сохрани результат.' }
      ],
      skills: ['Беру символы и срезы', 'Обрабатываю строки методами', 'Решаю задачи на текст'],
      tasks: [
        O('s = "информатика"\nprint(s[2:6], s[-3:], len(s))', 'форм ика 11'),
        O('print("a,b,,c".split(","))', "['a', 'b', '', 'c']"),
        O('print("-".join("2027"))', '2-0-2-7'),
        O('s = "Hello World"\nprint(s.lower().count("o"), s.find("W"))', '2 6'),
        P('Введи e-mail. Выведи имя пользователя и домен через пробел, а если @ нет или их больше одного — «ошибка».', [['aigul@gmail.com', 'aigul gmail.com'], ['bad.mail', 'ошибка'], ['a@b@c', 'ошибка']],
          's = input()\nif s.count("@") != 1:\n    print("ошибка")\nelse:\n    a, b = s.split("@")\n    print(a, b)', { hints: ['`s.count("@")` и `split("@")`.'] }),
        P('Введи предложение. Выведи количество слов и слово наибольшей длины (первое из таких).', [['я учусь программировать на питоне', '5 программировать'], ['ош', '1 ош']],
          'w = input().split()\nprint(len(w), max(w, key=len))', { hints: ['`max(w, key=len)`.'] }),
        P('Введи строку. Выведи её, где каждое слово начинается с заглавной, а остальные буквы маленькие (без метода title).', [['пРИВЕТ мир', 'Привет Мир'], ['ош', 'Ош']],
          'print(" ".join(w.capitalize() for w in input().split()))', { lvl: 3, hints: ['`capitalize()` для каждого слова и `" ".join(...)`.'] })
      ]
    },

    '10-28': {
      hero: '📋',
      story: 'Плейлист, корзина в интернет-магазине, лента новостей, очередь задач — всё это **списки**. Список — главная структура данных Python: в нём можно хранить что угодно, добавлять, удалять и сортировать.',
      intro: 'Создание: `a = [3, 1, 2]`, `[0] * 5`, `list(range(5))`, генератор `[x * x for x in range(5)]`.\nДоступ: `a[0]`, `a[-1]`, срезы `a[1:3]`. Изменение: `a[0] = 10`.\nМетоды: `append`, `insert`, `remove`, `pop`, `sort`, `reverse`, `index`, `count`, `extend`, `clear`, `copy`.\nФункции: `len`, `sum`, `min`, `max`, `sorted`. Проверка: `x in a`.',
      games: [{ puzzles: 11 }],
      steps: [
        { pic: '🎵', title: 'Плейлист', text: 'Добавляем, удаляем, перемешиваем.', code: 'playlist = ["Кел-кел", "Ак-Буура", "Манас"]\nplaylist.append("Ала-Тоо")\nplaylist.insert(0, "Интро")\nplaylist.remove("Ак-Буура")\nprint(playlist)\nprint("Сейчас играет:", playlist[0], "| последний:", playlist[-1])' },
        { pic: '🪞', title: 'Ссылка и копия', text: '`b = a` — это тот же список под другим именем. Копия — `a.copy()`.', code: 'a = [1, 2]\nb = a\nc = a.copy()\nb.append(3)\nprint(a, b, c)' }
      ],
      mistakes: [
        { bad: 'a = [3, 1, 2]\nb = a.sort()\nprint(b)', good: 'a = [3, 1, 2]\nb = sorted(a)\nprint(b)', why: '`a.sort()` сортирует сам список и возвращает None. Новый отсортированный список даёт `sorted(a)`.' }
      ],
      skills: ['Создаю списки разными способами', 'Изменяю списки методами', 'Отличаю копию списка от второй ссылки'],
      tasks: [
        O('a = [5, 3, 8]\na.append(1)\na.sort()\nprint(a, a.index(5))', '[1, 3, 5, 8] 2'),
        O('a = [1, 2, 3, 4, 5]\nprint(a[1:4], a[::-1][:2])', '[2, 3, 4] [5, 4]'),
        O('a = [1, 2]\nb = a\nb.append(3)\nprint(len(a))', '3'),
        M('Соедини метод и действие.', [['`append(x)`', 'добавить в конец'], ['`pop()`', 'удалить последний и вернуть'], ['`insert(i, x)`', 'вставить на место i'], ['`extend(b)`', 'добавить все элементы b']]),
        P('Введи числа в строке. Выведи список квадратов только нечётных чисел.', [['1 2 3 4 5', '[1, 9, 25]'], ['2 4', '[]']], 'a = list(map(int, input().split()))\nprint([x * x for x in a if x % 2 == 1])', { hints: ['Генератор с условием.'] }),
        P('Корзина: вводятся команды «add товар», «del товар», пока не «стоп». Выведи итоговый список (del несуществующего — игнорировать).', [['add чай\nadd сок\ndel чай\ndel хлеб\nстоп', "['сок']"], ['стоп', '[]']],
          'cart = []\nline = input()\nwhile line != "стоп":\n    cmd, item = line.split(" ", 1)\n    if cmd == "add":\n        cart.append(item)\n    elif item in cart:\n        cart.remove(item)\n    line = input()\nprint(cart)', { lvl: 3, hints: ['`line.split(" ", 1)` — команда и товар.', 'Перед remove проверь `item in cart`.'] })
      ]
    },

    '10-29': {
      hero: '📊',
      story: 'Результаты олимпиады, оценки класса, продажи магазина — в списках. Чтобы сделать выводы, нужны алгоритмы обработки: найти, посчитать, выбрать лучшее, упорядочить. Сегодня — классика: поиск, сумма, максимум, сортировка своими руками и встроенными функциями.',
      intro: '**Поиск:** `x in a`, `a.index(x)` или цикл с флажком. **Сумма и количество:** сумматор и счётчик или `sum`, `len`, `a.count(x)`.\n**Максимум:** начинать с `a[0]` или `max(a)`; индекс максимума — `a.index(max(a))`.\n**Сортировка:** `sorted(a, reverse=True)`, `key=` для сложных данных; свой пузырёк — чтобы понять идею.',
      games: [{ game: 'sorter', label: 'Сортировщик' }, { game: 'tracer', level: 6 }],
      steps: [
        { pic: '🏆', title: 'Анализ олимпиады', text: 'Все приёмы в одной программе.', code: 'scores = [78, 92, 65, 92, 88, 54]\nprint("Сумма:", sum(scores), "Среднее:", round(sum(scores) / len(scores), 1))\nprint("Лучший:", max(scores), "у участника №", scores.index(max(scores)) + 1)\nprint("Набрали 80+:", len([s for s in scores if s >= 80]))\nprint("Топ-3:", sorted(scores, reverse=True)[:3])' },
        { pic: '🫧', title: 'Пузырёк своими руками', text: 'Встроенная sorted быстрее, но свой алгоритм показывает идею.', code: 'a = [5, 1, 4, 2]\nfor i in range(len(a) - 1):\n    for j in range(len(a) - 1 - i):\n        if a[j] > a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(a)' }
      ],
      mistakes: [
        { bad: 'a = [-5, -2, -9]\nm = 0\nfor x in a:\n    if x > m:\n        m = x\nprint(m)', good: 'a = [-5, -2, -9]\nm = a[0]\nfor x in a:\n    if x > m:\n        m = x\nprint(m)', why: 'Начальное значение 0 «побеждает» отрицательные числа. Начинай с первого элемента.' }
      ],
      skills: ['Ищу элемент и его позицию', 'Считаю сумму, среднее, количество по условию', 'Нахожу максимум и сортирую'],
      tasks: [
        O('a = [4, 9, 2, 9]\nprint(a.index(max(a)), a.count(9))', '1 2'),
        O('print(sorted([3, 10, 2], reverse=True)[:2])', '[10, 3]'),
        P('Введи числа. Выведи сумму, среднее (1 знак), минимум и максимум через пробел.', [['3 9 2 6', '20 5.0 2 9'], ['-1 -3', '-4 -2.0 -3 -1']],
          'a = list(map(int, input().split()))\nprint(sum(a), round(sum(a) / len(a), 1), min(a), max(a))', { hints: ['Встроенные sum, len, min, max.'] }),
        P('Введи числа. Выведи номера (с 1) всех позиций, где стоит максимум, через пробел.', [['4 9 2 9', '2 4'], ['5', '1']],
          'a = list(map(int, input().split()))\nm = max(a)\nprint(*[i + 1 for i in range(len(a)) if a[i] == m])', { hints: ['Сначала `m = max(a)`, потом перебор индексов.'] }),
        P('Введи числа. Отсортируй их пузырьком (без sort) по убыванию и выведи через пробел.', [['5 1 4 2', '5 4 2 1'], ['1', '1']],
          'a = list(map(int, input().split()))\nfor i in range(len(a) - 1):\n    for j in range(len(a) - 1 - i):\n        if a[j] < a[j + 1]:\n            a[j], a[j + 1] = a[j + 1], a[j]\nprint(*a)', { lvl: 3, must: [['^(?![\\s\\S]*(\\.sort\\(|sorted\\())', 'Без sort и sorted.']], hints: ['По убыванию — меняй, если `a[j] < a[j + 1]`.'] })
      ]
    },

    '10-30': {
      hero: '🧰',
      story: 'Большие программы — это сотни функций, как дом из кирпичей. Каждая функция делает одно дело, у неё понятное имя, входные данные (параметры) и результат (return). Такой код легко читать, проверять и использовать снова.',
      intro: '`def имя(параметры):` … `return результат`. Вызов: `x = имя(аргументы)`.\nПараметры по умолчанию: `def greet(name="друг")`. Именованные аргументы: `f(b=2, a=1)`.\nНесколько значений: `return a, b` → кортеж. Локальные переменные видны только внутри функции.\nХорошая функция: короткая, одно действие, без `print` внутри, если нужно вернуть результат.',
      games: [{ puzzles: 9 }, { puzzles: 10 }],
      steps: [
        { pic: '🧰', title: 'Функции-инструменты', text: 'Три маленькие функции и программа из них.', code: 'def area(a, b):\n    return a * b\n\ndef perimeter(a, b):\n    return 2 * (a + b)\n\ndef describe(a, b):\n    return f"{a}×{b}: S = {area(a, b)}, P = {perimeter(a, b)}"\n\nprint(describe(3, 4))\nprint(describe(5, 5))' },
        { pic: '🎁', title: 'По умолчанию и несколько результатов', text: 'Скидка по умолчанию 0; функция возвращает два значения.', code: 'def price(total, discount=0):\n    saved = total * discount / 100\n    return total - saved, saved\n\nprint(price(1000))\npay, saved = price(1000, 15)\nprint(pay, saved)' }
      ],
      mistakes: [
        { bad: 'def square(x):\n    print(x * x)\n\nresult = square(4) + 1\nprint(result)', good: 'def square(x):\n    return x * x\n\nresult = square(4) + 1\nprint(result)', why: 'Функция без return возвращает None, и `None + 1` — ошибка. Возвращай результат.' }
      ],
      skills: ['Пишу функции с параметрами и return', 'Использую значения по умолчанию', 'Возвращаю несколько значений'],
      tasks: [
        O('def f(a, b=10):\n    return a + b\nprint(f(1), f(1, 2), f(b=5, a=5))', '11 3 10'),
        O('def mm(a):\n    return min(a), max(a)\nlo, hi = mm([4, 1, 9])\nprint(hi - lo)', '8'),
        C('Что вернёт функция, в которой нет return?', ['None', '0', 'Ошибку', 'Последнее значение']),
        P('Напиши функцию `is_prime(n)` (True/False). Выведи все простые числа до введённого n через пробел.', [['20', '2 3 5 7 11 13 17 19'], ['2', '2']],
          'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, int(n ** 0.5) + 1):\n        if n % d == 0:\n            return False\n    return True\n\nn = int(input())\nprint(*[x for x in range(2, n + 1) if is_prime(x)])', { must: [['def\\s+is_prime', 'Нужна функция is_prime.']], hints: ['Проверяй делители до √n; нашёл — `return False`.'] }),
        P('Напиши функцию `stats(a)`, возвращающую (сумма, среднее с 2 знаками, максимум). Выведи результат для введённых чисел.', [['3 9 2 6', '(20, 5.0, 9)'], ['1 2', '(3, 1.5, 2)']],
          'def stats(a):\n    return sum(a), round(sum(a) / len(a), 2), max(a)\n\nprint(stats(list(map(int, input().split()))))', { must: [['def\\s+stats', 'Нужна функция stats.']], hints: ['`return a, b, c` вернёт кортеж.'] }),
        P('Напиши функцию `caesar(text, k)` для латинских маленьких букв (остальное без изменений). Введи текст и k, выведи результат.', [['hello world\n3', 'khoor zruog'], ['xyz\n1', 'yza']],
          'def caesar(text, k):\n    res = ""\n    for c in text:\n        if "a" <= c <= "z":\n            res += chr((ord(c) - 97 + k) % 26 + 97)\n        else:\n            res += c\n    return res\n\nt = input()\nprint(caesar(t, int(input())))', { lvl: 3, must: [['def\\s+caesar', 'Нужна функция caesar.']], hints: ['`chr((ord(c) - 97 + k) % 26 + 97)`'] })
      ]
    },

    '10-31': {
      hero: '🏗',
      story: 'Практическая работа: программа «Электронный дневник», собранная из функций. Каждая функция — отдельный «кирпич»: добавить оценку, посчитать средний, найти лучшего, вывести отчёт.',
      intro: 'Сначала спроектируй функции (имя, параметры, что возвращает), потом пиши по одной и проверяй каждую. Главная часть программы только вызывает функции.',
      criteria: ['**5** — все функции работают и проверены, главная часть короткая', '**4** — 3 функции', '**3** — 2 функции', 'Плюс: docstring-комментарий у каждой функции.'],
      steps: [
        { pic: '🧱', title: 'Проект функций', text: 'Сначала план, потом код.', lang: 'text', code: 'add_mark(journal, name, mark)  → ничего, меняет journal\naverage(marks)                  → число\nbest_student(journal)           → имя\nreport(journal)                 → строки отчёта' },
        { pic: '📒', title: 'Дневник', text: 'Функции работают со словарём «имя → список оценок».', code: 'def add_mark(journal, name, mark):\n    journal.setdefault(name, []).append(mark)\n\ndef average(marks):\n    return round(sum(marks) / len(marks), 2)\n\ndef best_student(journal):\n    return max(journal, key=lambda n: average(journal[n]))\n\nj = {}\nfor name, m in [("Айбек", 5), ("Нурай", 5), ("Айбек", 3), ("Нурай", 4)]:\n    add_mark(j, name, m)\nprint(j, best_student(j))' }
      ],
      mistakes: [
        { bad: 'journal = {}\ndef add_mark(name, mark):\n    journal[name] = [mark]\nadd_mark("Айбек", 5)\nadd_mark("Айбек", 4)\nprint(journal)', good: 'journal = {}\ndef add_mark(name, mark):\n    journal.setdefault(name, []).append(mark)\nadd_mark("Айбек", 5)\nadd_mark("Айбек", 4)\nprint(journal)', why: '`journal[name] = [mark]` каждый раз заменяет список новым — старые оценки теряются. Добавляй в существующий список.' }
      ],
      skills: ['Проектирую программу из функций', 'Пишу и проверяю функции по одной', 'Работаю со словарём списков'],
      tasks: [
        P('Функции `add_mark` и `average`. Вводятся строки «имя оценка» до «стоп». Выведи для каждого ученика (в порядке появления) «имя средний» (2 знака).', [['Айбек 5\nНурай 4\nАйбек 3\nстоп', 'Айбек 4.0\nНурай 4.0'], ['Тимур 5\nстоп', 'Тимур 5.0']],
          'def add_mark(j, name, m):\n    j.setdefault(name, []).append(m)\n\ndef average(marks):\n    return round(sum(marks) / len(marks), 2)\n\nj = {}\nline = input()\nwhile line != "стоп":\n    n, m = line.split()\n    add_mark(j, n, int(m))\n    line = input()\nfor n in j:\n    print(n, average(j[n]))', { must: [['def\\s+add_mark', 'Нужна функция add_mark.'], ['def\\s+average', 'Нужна функция average.']], hints: ['`setdefault(name, [])` создаёт пустой список для нового ученика.'] }),
        P('Добавь функцию `best_student(j)`. Те же данные — выведи имя лучшего по среднему (при равенстве — кто раньше).', [['Айбек 5\nНурай 4\nАйбек 3\nНурай 5\nстоп', 'Нурай'], ['А 4\nБ 4\nстоп', 'А']],
          'def average(marks):\n    return sum(marks) / len(marks)\n\ndef best_student(j):\n    best = None\n    for n in j:\n        if best is None or average(j[n]) > average(j[best]):\n            best = n\n    return best\n\nj = {}\nline = input()\nwhile line != "стоп":\n    n, m = line.split()\n    j.setdefault(n, []).append(int(m))\n    line = input()\nprint(best_student(j))', { must: [['def\\s+best_student', 'Нужна функция best_student.']], hints: ['Поиск максимума по `average(j[n])`, строгое `>`.'] }),
        P('Функция `report(j)` возвращает список строк «имя: оценки через запятую». Те же данные — выведи отчёт.', [['Айбек 5\nАйбек 3\nНурай 4\nстоп', 'Айбек: 5, 3\nНурай: 4'], ['Тимур 2\nстоп', 'Тимур: 2']],
          'def report(j):\n    return [n + ": " + ", ".join(str(m) for m in j[n]) for n in j]\n\nj = {}\nline = input()\nwhile line != "стоп":\n    n, m = line.split()\n    j.setdefault(n, []).append(int(m))\n    line = input()\nfor s in report(j):\n    print(s)', { lvl: 3, must: [['def\\s+report', 'Нужна функция report.']], hints: ['`", ".join(str(m) for m in marks)`'] }),
        O('d = {}\nd.setdefault("a", []).append(1)\nd.setdefault("a", []).append(2)\nprint(d)', "{'a': [1, 2]}"),
        C('Что делает главная часть хорошей программы из функций?', ['Только вызывает функции в нужном порядке', 'Содержит весь код', 'Ничего', 'Определяет все функции заново'])
      ]
    },

    '10-32': {
      hero: '🎮',
      story: 'Мини-проект: собственная игра или полезная утилита на Python. «Виселица», «Угадай число», викторина, генератор паролей, конвертер валют, трекер привычек — выбирай, что нравится. Главное — довести до работающей версии и показать друзьям.',
      intro: '**Требования:** функции, цикл, ветвления, список или словарь, проверка ввода (`try/except` или `isdigit`).\n**План:** идея → функции → версия 1 (минимально работает) → улучшения → тестирование → презентация.\n`random` — для игр: `randint`, `choice`, `shuffle`.',
      criteria: ['**5** — работает без ошибок, есть функции, цикл, список/словарь, проверка ввода, понятный интерфейс', '**4** — работает, но нет одного элемента', '**3** — простая версия без функций', 'Защита проекта — 2 минуты.'],
      steps: [
        { pic: '🎯', title: 'Игра «Угадай число»', text: 'Версия с подсказками и счётчиком. В поле ввода — попытки.', code: 'import random\nrandom.seed(5)\nsecret = random.randint(1, 20)\ntries = 0\nwhile True:\n    g = int(input())\n    tries += 1\n    if g < secret:\n        print(g, "— больше")\n    elif g > secret:\n        print(g, "— меньше")\n    else:\n        print("Угадал за", tries, "попыток!")\n        break', inputs: ['10', '15', '18', '17', '16', '19', '20', '14', '13', '12', '11', '9', '8', '7', '6', '5', '4', '3', '2', '1'] },
        { pic: '🔑', title: 'Генератор паролей', text: 'Утилита из функций.', code: 'import random\n\ndef make_password(n):\n    chars = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%"\n    return "".join(random.choice(chars) for _ in range(n))\n\nfor i in range(3):\n    print(make_password(12))' }
      ],
      mistakes: [
        { bad: 'n = int(input())\nprint(100 / n)', good: 'try:\n    n = int(input())\n    print(100 / n)\nexcept (ValueError, ZeroDivisionError):\n    print("Введите число, не равное нулю")', inputs: ['0'], why: 'Программа для людей должна выдерживать любой ввод: буквы, ноль, пустую строку.' }
      ],
      skills: ['Планирую проект от идеи до версии 1', 'Собираю программу из функций', 'Защищаю программу от неверного ввода'],
      tasks: [
        R('Расставь этапы мини-проекта.', ['Идея', 'План функций', 'Версия 1', 'Улучшения', 'Тестирование', 'Презентация']),
        P('«Виселица»-проверка: введи загаданное слово и строку угаданных букв. Выведи слово, где неугаданные буквы заменены на `_`, и «победа», если всё угадано.', [['питон\nтпн', 'п_т_н'], ['ош\nшо', 'ош победа']],
          'word = input()\nguessed = input()\nshown = "".join(c if c in guessed else "_" for c in word)\nprint(shown + (" победа" if "_" not in shown else ""))', { hints: ['Генератор по буквам слова.'] }),
        P('Конвертер: введи сумму и валюту (USD/EUR). Курсы 87 и 95 сом. Выведи сумму в сомах целым числом; если сумма не число — «ошибка ввода», неизвестная валюта — «нет курса».', [['10\nUSD', '870'], ['abc\nUSD', 'ошибка ввода'], ['5\nRUB', 'нет курса']],
          'rates = {"USD": 87, "EUR": 95}\ns = input()\ncur = input()\ntry:\n    x = float(s)\n    if cur in rates:\n        print(round(x * rates[cur]))\n    else:\n        print("нет курса")\nexcept ValueError:\n    print("ошибка ввода")', { hints: ['Курсы — в словаре, ввод — в try/except.'] }),
        P('Трекер привычек: вводятся строки «привычка да/нет» за несколько дней до «стоп». Выведи для каждой привычки (по алфавиту) процент выполнения целым числом.', [['спорт да\nчтение нет\nспорт нет\nчтение да\nспорт да\nстоп', 'спорт 66%\nчтение 50%'], ['вода да\nстоп', 'вода 100%']],
          'done = {}\ntotal = {}\nline = input()\nwhile line != "стоп":\n    h, ans = line.split()\n    total[h] = total.get(h, 0) + 1\n    done[h] = done.get(h, 0) + (ans == "да")\n    line = input()\nfor h in sorted(total):\n    print(f"{h} {done[h] * 100 // total[h]}%")', { lvl: 3, hints: ['Два словаря: всего дней и выполненных.'] }),
        C('Зачем в игре `random.seed(…)` при тестировании?', ['Чтобы «случайные» числа повторялись и ошибки воспроизводились', 'Чтобы игра была быстрее', 'Чтобы отключить случайность навсегда', 'Это обязательно'])
      ]
    },

    '10-33': {
      hero: '🧭',
      story: 'Финишная прямая! За год ты прошёл путь от `print("Hello")` до программ из функций. Сегодня собираем всё в одну карту: типы, условия, циклы, строки, списки, функции — и решаем задачи «на всё».',
      intro: '**Карта курса:** ввод/вывод и типы → арифметика → ветвления → циклы → строки → списки → функции.\nНа контрольной: читай условие дважды, проверь граничные случаи (0, 1, отрицательные, пустой ввод), выводи ровно то, что просят.',
      games: [{ test: 'final', label: 'Итоговый тест по Python' }, { game: 'duel', label: 'Дуэль' }, { game: 'quiz', label: 'Викторина' }],
      steps: [
        { pic: '🗺', title: 'Всё в одной задаче', text: 'Ввод, строки, список, функция, цикл, условие.', code: 'def grade(score):\n    if score >= 90:\n        return 5\n    elif score >= 75:\n        return 4\n    elif score >= 50:\n        return 3\n    return 2\n\ndata = "Айбек:95 Нурай:80 Эрлан:45"\nfor item in data.split():\n    name, sc = item.split(":")\n    print(f"{name:<6} {sc:>3} → {grade(int(sc))}")' },
        { pic: '🧪', title: 'Граничные случаи', text: 'Проверяем функцию на «краях».', code: 'def grade(score):\n    return 5 if score >= 90 else 4 if score >= 75 else 3 if score >= 50 else 2\n\nfor s in [0, 49, 50, 74, 75, 89, 90, 100]:\n    print(s, grade(s))' }
      ],
      mistakes: [
        { bad: 'n = int(input())\nprint("Ответ:", n * 2)', good: 'n = int(input())\nprint(n * 2)', inputs: ['5'], why: 'Если задача просит вывести число — выводи только число. Лишний текст ломает автоматическую проверку.' }
      ],
      skills: ['Решаю задачи на все темы года', 'Проверяю граничные случаи', 'Вывожу ответ строго по условию'],
      tasks: [
        O('def f(s):\n    return s[::-1].upper()\nprint(f("ош"))', 'ШО'),
        O('a = [x % 3 for x in range(7)]\nprint(a.count(0), sum(a))', '3 6'),
        P('Введи строку чисел. Выведи количество чётных, сумму нечётных и среднее всех (1 знак) через пробел.', [['1 2 3 4 5', '2 9 3.0'], ['2', '1 0 2.0']],
          'a = list(map(int, input().split()))\nprint(len([x for x in a if x % 2 == 0]), sum(x for x in a if x % 2), round(sum(a) / len(a), 1))', { hints: ['Генераторы с условием.'] }),
        P('Функция `count_words(text)` возвращает словарь «слово → сколько раз» (без учёта регистра). Выведи пары «слово n» по алфавиту.', [['Кот кот пёс', 'кот 2\nпёс 1'], ['а Б а', 'а 2\nб 1']],
          'def count_words(text):\n    d = {}\n    for w in text.lower().split():\n        d[w] = d.get(w, 0) + 1\n    return d\n\nfor w, n in sorted(count_words(input()).items()):\n    print(w, n)', { must: [['def\\s+count_words', 'Нужна функция count_words.']], hints: ['`d[w] = d.get(w, 0) + 1`'] }),
        P('Введи n. Выведи «ёлочку» из звёздочек высотой n (строка i: пробелы и 2i − 1 звёздочек, по центру).', [['3', '  *\n ***\n*****'], ['1', '*']],
          'n = int(input())\nfor i in range(1, n + 1):\n    print(" " * (n - i) + "*" * (2 * i - 1))', { lvl: 3, hints: ['Пробелов `n - i`, звёздочек `2 * i - 1`.'] })
      ]
    },

    '10-34': Object.assign(control([18, 19, 20, 22, 23, 24, 27, 28, 29, 30], 'Итоговая контрольная работа за год: типы и ввод, ветвления, циклы, строки, списки и функции. Два варианта — выбери свой.', 10), { games: [{ test: 'final', label: 'Итоговый тест по Python' }] }),

    // ================================================================ 11 класс
    '11-27': {
      hero: '🏭',
      story: 'Instagram — это объекты «Пользователь», «Пост», «Комментарий», у каждого свои данные и действия. ООП позволяет описывать программы так же, как мы видим мир: через объекты и их поведение. Без ООП не обходится ни один крупный проект.',
      intro: '`class Имя:` — шаблон. `__init__(self, …)` — конструктор, `self.атрибут` — данные объекта, методы — функции внутри класса.\n`obj = Имя(…)` — создание объекта. `obj.метод()` — вызов.\nАтрибут класса — общий для всех объектов. `__str__` — как объект печатается.',
      games: [{ game: 'duel' }],
      steps: [
        { pic: '🧩', title: 'Класс как чертёж', text: 'Модель «Пользователь» в соцсети: какие данные и действия у объекта.', lang: 'text', code: 'Класс User\n  данные:    login, followers, posts\n  действия:  follow(other), publish(text), __str__()' },
        { pic: '📸', title: 'Пост в соцсети', text: 'Данные + действия в одном объекте.', code: 'class Post:\n    def __init__(self, author, text):\n        self.author = author\n        self.text = text\n        self.likes = 0\n        self.comments = []\n\n    def like(self):\n        self.likes += 1\n\n    def comment(self, who, text):\n        self.comments.append(f"{who}: {text}")\n\n    def __str__(self):\n        return f"{self.author}: {self.text} ❤️{self.likes} 💬{len(self.comments)}"\n\np = Post("aigul", "Сегодня на Сулайман-Тоо!")\np.like(); p.like()\np.comment("nurai", "Красота!")\nprint(p)\nprint(p.comments)' }
      ],
      mistakes: [
        { bad: 'class Post:\n    comments = []\n    def add(self, c):\n        self.comments.append(c)\na = Post()\nb = Post()\na.add("привет")\nprint(b.comments)', good: 'class Post:\n    def __init__(self):\n        self.comments = []\n    def add(self, c):\n        self.comments.append(c)\na = Post()\nb = Post()\na.add("привет")\nprint(b.comments)', why: 'Список в теле класса — общий для всех объектов: комментарий появился у чужого поста. Свои данные объекта создавай в `__init__`.' }
      ],
      skills: ['Описываю класс с атрибутами и методами', 'Создаю объекты и вызываю методы', 'Использую `__str__` и атрибуты класса'],
      tasks: [
        O('class C:\n    n = 0\n    def __init__(self):\n        C.n += 1\nC(); C(); C()\nprint(C.n)', '3'),
        O('class P:\n    def __init__(self, x):\n        self.x = x\n    def __str__(self):\n        return f"P({self.x})"\nprint(P(7), [str(P(1))])', "P(7) ['P(1)']"),
        C('Где создают список, свой для каждого объекта?', ['В `__init__` через `self.список = []`', 'В теле класса', 'В глобальной переменной', 'В любом методе']),
        P('Класс `Timer(seconds)` с методами `tick()` (уменьшает на 1, не ниже 0) и `__str__` в формате мм:сс. Введи секунды и число тиков, выведи таймер.', [['125\n5', '02:00'], ['3\n10', '00:00']],
          'class Timer:\n    def __init__(self, seconds):\n        self.s = seconds\n\n    def tick(self):\n        self.s = max(0, self.s - 1)\n\n    def __str__(self):\n        return f"{self.s // 60:02d}:{self.s % 60:02d}"\n\nt = Timer(int(input()))\nfor i in range(int(input())):\n    t.tick()\nprint(t)', { must: [['class\\s+Timer', 'Нужен класс Timer.'], ['__str__', 'Нужен __str__.']], hints: ['Формат `{x:02d}`.'] }),
        P('Класс `Cart` с методами `add(name, price, qty=1)`, `total()` и `__len__` (число позиций). Вводятся «товар цена количество» до «стоп»; выведи число позиций и итог.', [['чай 20 5\nсок 60 2\nстоп', '2 220'], ['стоп', '0 0']],
          'class Cart:\n    def __init__(self):\n        self.items = []\n\n    def add(self, name, price, qty=1):\n        self.items.append((name, price, qty))\n\n    def total(self):\n        return sum(p * q for n, p, q in self.items)\n\n    def __len__(self):\n        return len(self.items)\n\nc = Cart()\nline = input()\nwhile line != "стоп":\n    n, p, q = line.split()\n    c.add(n, int(p), int(q))\n    line = input()\nprint(len(c), c.total())', { lvl: 3, must: [['class\\s+Cart', 'Нужен класс Cart.'], ['__len__', 'Нужен __len__.']], hints: ['Храни позиции кортежами `(name, price, qty)`.'] })
      ]
    },

    '11-28': {
      hero: '🧬',
      story: 'В игре есть персонажи: воин, маг, лучник. У всех есть здоровье и имя (общее), но атакуют они по-разному. Наследование убирает повторы, инкапсуляция защищает данные, полиморфизм позволяет командовать всеми одинаково: «атакуй!».',
      intro: '**Наследование:** `class Mage(Hero):` — получает всё от Hero; `super().__init__(…)`; переопределение методов.\n**Инкапсуляция:** `self.__hp` — закрытый атрибут; доступ через методы, которые проверяют данные.\n**Полиморфизм:** одинаковый метод у разных классов — цикл вызывает `h.attack()`, не зная конкретного класса.\n`isinstance(obj, Класс)` — проверка типа с учётом наследования.',
      steps: [
        { pic: '🌳', title: 'Иерархия классов', text: 'Общее — в родителе, особенное — в потомках.', lang: 'text', code: 'Hero (name, __hp, attack → 5)\n ├── Warrior (attack → 12)\n └── Mage (mana, attack → 20 при мане ≥ 10)' },
        { pic: '⚔️', title: 'Отряд героев', text: 'Один цикл — разные атаки.', code: 'class Hero:\n    def __init__(self, name, hp):\n        self.name = name\n        self.__hp = hp\n\n    def hp(self):\n        return self.__hp\n\n    def hurt(self, dmg):\n        self.__hp = max(0, self.__hp - dmg)\n\n    def attack(self):\n        return 5\n\nclass Warrior(Hero):\n    def attack(self):\n        return 12\n\nclass Mage(Hero):\n    def __init__(self, name, hp, mana):\n        super().__init__(name, hp)\n        self.mana = mana\n\n    def attack(self):\n        if self.mana >= 10:\n            self.mana -= 10\n            return 20\n        return 2\n\nteam = [Warrior("Манас", 100), Mage("Айчурек", 70, 15), Hero("Новичок", 50)]\nfor h in team:\n    print(f"{h.name:<9} урон {h.attack()}")\nfor h in team:\n    print(h.name, "второй удар:", h.attack())' }
      ],
      mistakes: [
        { bad: 'class Hero:\n    def __init__(self, hp):\n        self.hp = hp\n\nh = Hero(100)\nh.hp = -50\nprint(h.hp)', good: 'class Hero:\n    def __init__(self, hp):\n        self.__hp = hp\n\n    def hurt(self, d):\n        self.__hp = max(0, self.__hp - d)\n\n    def hp(self):\n        return self.__hp\n\nh = Hero(100)\nh.hurt(150)\nprint(h.hp())', why: 'Открытый атрибут можно испортить (здоровье −50). Закрытый атрибут + метод с проверкой хранит данные в порядке.' }
      ],
      skills: ['Строю иерархию классов', 'Защищаю данные закрытыми атрибутами', 'Использую полиморфизм в циклах'],
      tasks: [
        M('Соедини принцип и пример из кода.', [['Наследование', 'class Mage(Hero)'], ['Инкапсуляция', 'self.__hp и метод hurt'], ['Полиморфизм', 'h.attack() для разных героев']]),
        O('class A:\n    def who(self):\n        return "A"\nclass B(A):\n    def who(self):\n        return "B" + super().who()\nprint(B().who(), isinstance(B(), A))', 'BA True'),
        P('Классы `Shape` (метод `area()` → 0, `name()` → «фигура»), `Rect(a, b)`, `Circle(r)` (π = 3.14). Вводятся строки «rect a b» или «circle r» до «стоп». Выведи общую площадь с 2 знаками.', [['rect 2 3\ncircle 1\nстоп', '9.14'], ['стоп', '0.00']],
          'class Shape:\n    def area(self):\n        return 0\n\nclass Rect(Shape):\n    def __init__(self, a, b):\n        self.a = a\n        self.b = b\n\n    def area(self):\n        return self.a * self.b\n\nclass Circle(Shape):\n    def __init__(self, r):\n        self.r = r\n\n    def area(self):\n        return 3.14 * self.r ** 2\n\nshapes = []\nline = input()\nwhile line != "стоп":\n    p = line.split()\n    if p[0] == "rect":\n        shapes.append(Rect(float(p[1]), float(p[2])))\n    else:\n        shapes.append(Circle(float(p[1])))\n    line = input()\nprint(f"{sum(s.area() for s in shapes):.2f}")',
          { must: [['class\\s+Rect\\s*\\(\\s*Shape', 'Rect наследует Shape.'], ['class\\s+Circle\\s*\\(\\s*Shape', 'Circle наследует Shape.']], hints: ['Общая площадь — `sum(s.area() for s in shapes)` — это и есть полиморфизм.'] }),
        P('Класс `Account` с закрытым `__balance`, методами `deposit(x)` (x > 0), `withdraw(x)` (только если хватает, иначе возвращает False) и `balance()`. Вводятся «+ x» / «- x» до «стоп». Печатай False при неудачном снятии, в конце — баланс.', [['+ 100\n- 30\n- 500\nстоп', 'False\n70'], ['- 1\nстоп', 'False\n0']],
          'class Account:\n    def __init__(self):\n        self.__balance = 0\n\n    def deposit(self, x):\n        if x > 0:\n            self.__balance += x\n\n    def withdraw(self, x):\n        if x > self.__balance:\n            return False\n        self.__balance -= x\n        return True\n\n    def balance(self):\n        return self.__balance\n\na = Account()\nline = input()\nwhile line != "стоп":\n    op, x = line.split()\n    if op == "+":\n        a.deposit(int(x))\n    elif not a.withdraw(int(x)):\n        print(False)\n    line = input()\nprint(a.balance())', { lvl: 3, must: [['self\\.__balance', 'Баланс должен быть закрытым: self.__balance.']], hints: ['withdraw возвращает True/False.'] }),
        C('Что даёт полиморфизм?', ['Работать с разными объектами через одинаковые методы', 'Скрывать данные', 'Копировать класс', 'Ускорять программу'])
      ]
    },

    '11-29': {
      hero: '🪟',
      story: 'Программа в консоли пугает обычного пользователя. Окно с кнопками — понятно всем. Tkinter встроен в Python и позволяет за полчаса сделать настоящее приложение: калькулятор, конвертер, заметки.\n*Окна здесь работают в учебной модели tkinter прямо на странице урока.*',
      intro: '`root = tk.Tk()`, `root.title()`. Виджеты: `Label`, `Entry`, `Button(command=функция)`, `Frame`. Размещение: `pack()`, `grid(row, column)`.\nПоле: `e.get()`, `e.delete(0, "end")`, `e.insert(0, текст)`. Надпись: `label.config(text=…)`.\nСообщения: `messagebox.showinfo`, `showerror`. В конце — `root.mainloop()`.\nООП + GUI: окно-приложение удобно оформить классом.',
      steps: [
        { pic: '🪟', title: 'Окно за 6 строк', text: 'Минимальное приложение: надпись, поле, кнопка.', lang: 'tk', code: 'import tkinter as tk\nroot = tk.Tk()\nroot.title("Привет")\ntk.Label(root, text="Как тебя зовут?").pack()\nname = tk.Entry(root)\nname.pack()\nout = tk.Label(root, text="")\nout.pack()\ntk.Button(root, text="OK", command=lambda: out.config(text="Привет, " + name.get())).pack()\nroot.mainloop()' },
        { pic: '🧮', title: 'Калькулятор-класс', text: 'Приложение как класс: виджеты — атрибуты, обработчики — методы.', lang: 'tk', code: 'import tkinter as tk\n\nclass Calc:\n    def __init__(self, root):\n        root.title("Калькулятор")\n        self.a = tk.Entry(root)\n        self.a.grid(row=0, column=0)\n        self.b = tk.Entry(root)\n        self.b.grid(row=0, column=1)\n        self.res = tk.Label(root, text="Результат")\n        self.res.grid(row=2, column=0)\n        tk.Button(root, text="+", command=self.add).grid(row=1, column=0)\n        tk.Button(root, text="×", command=self.mul).grid(row=1, column=1)\n\n    def nums(self):\n        return float(self.a.get()), float(self.b.get())\n\n    def add(self):\n        x, y = self.nums()\n        self.res.config(text=str(x + y))\n\n    def mul(self):\n        x, y = self.nums()\n        self.res.config(text=str(x * y))\n\nroot = tk.Tk()\nCalc(root)\nroot.mainloop()' }
      ],
      mistakes: [
        { lang: 'tk', bad: 'import tkinter as tk\nroot = tk.Tk()\nlabel = tk.Label(root, text="0")\nlabel.pack()\ntk.Button(root, text="+1", command=lambda: label.config(text=label.cget("text") + 1)).pack()\nroot.mainloop()', good: 'import tkinter as tk\nroot = tk.Tk()\nlabel = tk.Label(root, text="0")\nlabel.pack()\ntk.Button(root, text="+1", command=lambda: label.config(text=str(int(label.cget("text")) + 1))).pack()\nroot.mainloop()', why: 'Текст надписи — строка. К строке нельзя прибавить число: переведи `int(…)`, а результат обратно `str(…)`.' }
      ],
      skills: ['Строю окно из виджетов pack/grid', 'Оформляю приложение классом', 'Обрабатываю события и ошибки ввода'],
      tasks: [
        C('Как передать кнопке метод объекта как обработчик?', ['`command=self.add`', '`command=self.add()`', '`command="add"`', '`command=add(self)`']),
        K('Конвертер температуры: поле, кнопка «В Фаренгейты», надпись. По нажатию: F = C·9/5 + 32 с 1 знаком.', TK0, [{ fill: ['100'], press: 'В Фаренгейты', want: '212.0' }, { fill: ['-40'], press: 'В Фаренгейты', want: '-40.0' }],
          'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root)\ne.pack()\nres = tk.Label(root, text="")\nres.pack()\n\ndef conv():\n    c = float(e.get())\n    res.config(text=f"{c * 9 / 5 + 32:.1f}")\n\ntk.Button(root, text="В Фаренгейты", command=conv).pack()\nroot.mainloop()', { hints: ['`f"{c * 9 / 5 + 32:.1f}"`'] }),
        K('Счётчик-класс: класс `App` с атрибутом count, надпись «0», кнопки «+» и «Сброс».', TK0, [{ press: '+', want: '1' }, { press: 'Сброс', want: '0' }],
          'import tkinter as tk\n\nclass App:\n    def __init__(self, root):\n        self.count = 0\n        self.lab = tk.Label(root, text="0")\n        self.lab.pack()\n        tk.Button(root, text="+", command=self.inc).pack()\n        tk.Button(root, text="Сброс", command=self.reset).pack()\n\n    def inc(self):\n        self.count += 1\n        self.lab.config(text=str(self.count))\n\n    def reset(self):\n        self.count = 0\n        self.lab.config(text="0")\n\nroot = tk.Tk()\nApp(root)\nroot.mainloop()', { must: [['class\\s+App', 'Оформи приложение классом App.']], hints: ['Атрибут `self.count`, методы-обработчики `inc` и `reset`.'] }),
        K('Проверка пароля: поле, кнопка «Проверить», надпись: «надёжный», если ≥ 8 символов и есть цифра, иначе «слабый».', TK0, [{ fill: ['abc12345'], press: 'Проверить', want: 'надёжный' }, { fill: ['abc'], press: 'Проверить', want: 'слабый' }],
          'import tkinter as tk\nroot = tk.Tk()\ne = tk.Entry(root)\ne.pack()\nres = tk.Label(root, text="")\nres.pack()\n\ndef check():\n    p = e.get()\n    ok = len(p) >= 8 and any(c.isdigit() for c in p)\n    res.config(text="надёжный" if ok else "слабый")\n\ntk.Button(root, text="Проверить", command=check).pack()\nroot.mainloop()', { lvl: 3, hints: ['`any(c.isdigit() for c in p)`'] }),
        M('Соедини метод и действие.', [['`e.get()`', 'прочитать поле'], ['`label.config(text=…)`', 'изменить надпись'], ['`grid(row=…, column=…)`', 'разместить по сетке'], ['`root.mainloop()`', 'запустить окно']])
      ]
    },

    '11-30': {
      hero: '🌐',
      story: 'Твоя программа может работать не только на твоём компьютере, а на сервере — и открываться в браузере у любого человека в мире. Для этого есть веб-фреймворки. **Flask** — маленький, понятный и очень популярный: на нём начинались Pinterest и LinkedIn-сервисы.\n*Сервер здесь работает в учебной модели прямо в уроке: нажми «Запустить сервер» и открывай страницы в мини-браузере.*',
      intro: '**Клиент** (браузер) отправляет **запрос** по адресу → **сервер** находит функцию для этого адреса → функция возвращает **ответ** (HTML).\n`from flask import Flask` → `app = Flask(__name__)`.\n`@app.route("/")` над функцией — эта функция отвечает на адрес «/». Функция возвращает строку с HTML.\nПараметры в адресе: `@app.route("/hello/<name>")` → `def hello(name):`. Число: `<int:n>`.\nЗапуск: `app.run(debug=True)` → http://127.0.0.1:5000.',
      steps: [
        { pic: '🌐', title: 'Первый сайт на Flask', text: 'Запусти сервер, открой «/» и «/about» в мини-браузере.', lang: 'flask', code: 'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/")\ndef index():\n    return "<h1>Привет из Flask!</h1><a href=\'/about\'>О сайте</a>"\n\n@app.route("/about")\ndef about():\n    return "<p>Сайт сделан на Python 🐍</p><a href=\'/\'>Назад</a>"\n\nif __name__ == "__main__":\n    app.run(debug=True)' },
        { pic: '🧩', title: 'Параметры в адресе', text: 'Попробуй адреса /hello/Айгерим и /square/12.', lang: 'flask', path: '/hello/Айгерим', code: 'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/hello/<name>")\ndef hello(name):\n    return f"<h2>Салам, {name}! 👋</h2>"\n\n@app.route("/square/<int:n>")\ndef square(n):\n    return f"{n}² = {n * n}"\n\napp.run()' }
      ],
      mistakes: [
        { lang: 'flask', bad: 'from flask import Flask\napp = Flask(__name__)\n\ndef index():\n    return "Главная"\n\napp.run()', good: 'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/")\ndef index():\n    return "Главная"\n\napp.run()', why: 'Без декоратора `@app.route("/")` Flask не знает, какой адрес обслуживает функция, — страница вернёт 404.' }
      ],
      skills: ['Объясняю схему клиент — сервер — запрос — ответ', 'Создаю маршруты @app.route', 'Передаю параметры через адрес'],
      tasks: [
        R('Расставь шаги обработки запроса.', ['Браузер отправляет запрос по адресу', 'Flask находит маршрут', 'Функция формирует HTML', 'Сервер отправляет ответ', 'Браузер показывает страницу']),
        C('Что делает `@app.route("/about")`?', ['Связывает функцию с адресом /about', 'Запускает сервер', 'Создаёт файл about.html', 'Удаляет страницу']),
        F('Сделай сайт: на «/» — заголовок «Моя школа», на «/contacts» — текст «г. Ош».', FL0, [{ path: '/', want: 'Моя школа' }, { path: '/contacts', want: 'г. Ош' }],
          'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/")\ndef index():\n    return "<h1>Моя школа</h1>"\n\n@app.route("/contacts")\ndef contacts():\n    return "<p>г. Ош</p>"\n\napp.run()', { hints: ['Два маршрута — две функции с декораторами.'] }),
        F('Маршрут `/hello/<name>` отвечает «Привет, имя!».', FL0, [{ path: '/hello/Нурай', want: 'Привет, Нурай!' }, { path: '/hello/Ош', want: 'Привет, Ош!' }],
          'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/hello/<name>")\ndef hello(name):\n    return f"Привет, {name}!"\n\napp.run()', { hints: ['`@app.route("/hello/<name>")` и параметр функции `name`.'] }),
        F('Маршрут `/table/<int:n>` выводит таблицу умножения на n: строки «n x i = …» для i от 1 до 3, каждая в `<p>`.', FL0, [{ path: '/table/7', want: '7 x 3 = 21' }, { path: '/table/2', want: '2 x 2 = 4' }],
          'from flask import Flask\napp = Flask(__name__)\n\n@app.route("/table/<int:n>")\ndef table(n):\n    rows = ""\n    for i in range(1, 4):\n        rows += f"<p>{n} x {i} = {n * i}</p>"\n    return rows\n\napp.run()', { lvl: 3, hints: ['Собери HTML-строку в цикле.', '`<int:n>` передаст число.'] })
      ]
    },

    '11-31': {
      hero: '🗄',
      story: 'Настоящий сайт хранит данные: посты, заказы, комментарии. Сегодня соединяем три технологии: **Flask** (сервер), **шаблоны** (HTML с подстановкой данных) и **SQLite** (база данных). Так устроено большинство веб-приложений.',
      intro: '**Шаблон:** `render_template_string("<li>{{ name }}</li>", name=…)`; цикл `{% for x in items %}…{% endfor %}`, условие `{% if … %}…{% else %}…{% endif %}`.\n**Параметры запроса:** `/search?q=python` → `request.args.get("q", "")`.\n**SQLite:** `db = sqlite3.connect("site.db")`, `db.execute("SELECT …")`, `.fetchall()` → список кортежей; `db.execute("INSERT … VALUES (?, ?)", (a, b))` — знаки `?` защищают от SQL-инъекций; `db.commit()`.',
      steps: [
        { pic: '📝', title: 'Заметки: Flask + SQLite + шаблон', text: 'Запусти сервер, открой /notes и попробуй форму добавления.', lang: 'flask', path: '/notes', code: 'from flask import Flask, request, render_template_string\nimport sqlite3\n\napp = Flask(__name__)\ndb = sqlite3.connect("notes.db")\ndb.execute("CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, text TEXT)")\ndb.execute("INSERT INTO notes (text) VALUES (?)", ("Купить тетради",))\ndb.commit()\n\nPAGE = ("<h2>Мои заметки</h2>"\n        "<ul>{% for n in notes %}<li>{{ n[1] }}</li>{% endfor %}</ul>"\n        "<form action=\'/add\'><input name=\'text\'><button>Добавить</button></form>")\n\n@app.route("/notes")\ndef notes():\n    rows = db.execute("SELECT id, text FROM notes").fetchall()\n    return render_template_string(PAGE, notes=rows)\n\n@app.route("/add")\ndef add():\n    t = request.args.get("text", "").strip()\n    if t:\n        db.execute("INSERT INTO notes (text) VALUES (?)", (t,))\n        db.commit()\n    return notes()\n\napp.run()' },
        { pic: '🔍', title: 'Поиск по базе', text: 'Открой /search?q=а — параметр запроса.', lang: 'flask', path: '/search?q=а', code: 'from flask import Flask, request\nimport sqlite3\n\napp = Flask(__name__)\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT)")\nfor t in ["Манас", "Джамиля", "Белый пароход"]:\n    db.execute("INSERT INTO books (title) VALUES (?)", (t,))\n\n@app.route("/search")\ndef search():\n    q = request.args.get("q", "")\n    rows = db.execute("SELECT title FROM books WHERE title LIKE ?", ("%" + q + "%",)).fetchall()\n    return "<br>".join(r[0] for r in rows) or "Ничего не найдено"\n\napp.run()' }
      ],
      mistakes: [
        { bad: 'import sqlite3\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE u (name TEXT)")\nname = "x\'); DROP TABLE u; --"\ndb.execute("INSERT INTO u VALUES (\'" + name + "\')")', good: 'import sqlite3\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE u (name TEXT)")\nname = "x\'); DROP TABLE u; --"\ndb.execute("INSERT INTO u VALUES (?)", (name,))\nprint(db.execute("SELECT name FROM u").fetchall())', why: 'Склеивать запрос из ввода пользователя — путь к SQL-инъекции. Знаки `?` передают данные отдельно от кода запроса.' }
      ],
      skills: ['Использую шаблоны с циклами и условиями', 'Читаю параметры запроса request.args', 'Работаю с SQLite безопасно через ?'],
      tasks: [
        C('Зачем в SQL-запросе писать `?` вместо подстановки строки?', ['Защита от SQL-инъекций', 'Так быстрее', 'Иначе не работает SELECT', 'Для красоты']),
        O('import sqlite3\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE t (x INTEGER)")\nfor v in [5, 2, 9]:\n    db.execute("INSERT INTO t (x) VALUES (?)", (v,))\nprint(db.execute("SELECT MAX(x), COUNT(*) FROM t").fetchone())', '(9, 3)'),
        F('Шаблон: маршрут «/» выводит список `<li>` из списка `fruits = ["яблоко", "урюк", "дыня"]` через render_template_string и цикл `{% for %}`.', 'from flask import Flask, render_template_string\napp = Flask(__name__)\nfruits = ["яблоко", "урюк", "дыня"]\n', [{ path: '/', want: 'яблоко урюк дыня' }],
          'from flask import Flask, render_template_string\napp = Flask(__name__)\nfruits = ["яблоко", "урюк", "дыня"]\n\n@app.route("/")\ndef index():\n    return render_template_string("<ul>{% for f in items %}<li>{{ f }}</li>{% endfor %}</ul>", items=fruits)\n\napp.run()', { must: [['\\{%\\s*for', 'Используй цикл {% for %} в шаблоне.']], hints: ['`render_template_string("…{% for f in items %}<li>{{ f }}</li>{% endfor %}…", items=fruits)`'] }),
        F('Маршрут `/greet` читает параметр `?name=` (по умолчанию «гость») и отвечает «Здравствуйте, имя!».', 'from flask import Flask, request\napp = Flask(__name__)\n', [{ path: '/greet?name=Айгерим', want: 'Здравствуйте, Айгерим!' }, { path: '/greet', want: 'Здравствуйте, гость!' }],
          'from flask import Flask, request\napp = Flask(__name__)\n\n@app.route("/greet")\ndef greet():\n    name = request.args.get("name", "гость")\n    return f"Здравствуйте, {name}!"\n\napp.run()', { hints: ['`request.args.get("name", "гость")`'] }),
        F('Каталог: таблица books (title, year) в SQLite с тремя книгами; маршрут `/books` выводит «название (год)» по возрастанию года, каждую в `<p>`.', 'from flask import Flask\nimport sqlite3\napp = Flask(__name__)\ndb = sqlite3.connect(":memory:")\n', [{ path: '/books', want: 'Джамиля (1958) Белый пароход (1970) Манас (1995)' }],
          'from flask import Flask\nimport sqlite3\napp = Flask(__name__)\ndb = sqlite3.connect(":memory:")\ndb.execute("CREATE TABLE books (title TEXT, year INTEGER)")\nfor t, y in [("Манас", 1995), ("Джамиля", 1958), ("Белый пароход", 1970)]:\n    db.execute("INSERT INTO books VALUES (?, ?)", (t, y))\n\n@app.route("/books")\ndef books():\n    rows = db.execute("SELECT title, year FROM books ORDER BY year").fetchall()\n    return "".join(f"<p>{t} ({y})</p>" for t, y in rows)\n\napp.run()', { lvl: 3, hints: ['Создай таблицу и вставь три книги через `?`.', '`ORDER BY year` и сборка HTML.'] })
      ]
    },

    '11-32': {
      hero: '🚀',
      story: 'Итоговый проект года — твоё собственное приложение на Python. Веб-сайт на Flask с базой данных, настольная программа на Tkinter, игра или бот — выбирай. Это первая строчка твоего портфолио программиста.',
      intro: '**Варианты:** сайт-каталог (Flask + SQLite), трекер задач (Tkinter + файлы), викторина с рейтингом, игра на turtle, анализатор данных (CSV/JSON).\n**Требования:** ООП или функции, структуры данных, работа с файлами или БД, обработка ошибок, понятный интерфейс, README (что делает и как запустить).\n**Git:** храни проект в репозитории на GitHub — так делают все разработчики.',
      criteria: ['**5** — работающее приложение, ООП/функции, данные сохраняются (файл/БД), ошибки обработаны, есть README и репозиторий', '**4** — работает, но нет одного требования', '**3** — минимальная версия', 'Защита: 3 минуты + демонстрация.'],
      steps: [
        { pic: '🗺', title: 'План проекта', text: 'Пример плана для сайта-каталога.', lang: 'text', code: 'Идея:      каталог книг школьной библиотеки\nДанные:    SQLite, таблица books(id, title, author, year)\nСтраницы:  / — список, /book/<id> — карточка, /search?q= — поиск\nКод:       Flask, шаблоны, функции доступа к БД\nПроверка:  пустой поиск, нет такой книги (404), длинные названия\nREADME:    что делает, как запустить: python app.py' },
        { pic: '🧱', title: 'Каркас сайта-каталога', text: 'Стартовый код — запусти и продолжай.', lang: 'flask', path: '/', code: 'from flask import Flask, render_template_string\nimport sqlite3\n\napp = Flask(__name__)\ndb = sqlite3.connect("library.db")\ndb.execute("CREATE TABLE IF NOT EXISTS books (id INTEGER PRIMARY KEY, title TEXT, author TEXT)")\ndb.execute("INSERT INTO books (title, author) VALUES (?, ?)", ("Джамиля", "Ч. Айтматов"))\n\n@app.route("/")\ndef index():\n    books = db.execute("SELECT id, title, author FROM books").fetchall()\n    return render_template_string("<h1>Библиотека</h1>{% for b in books %}<p><a href=\'/book/{{ b[0] }}\'>{{ b[1] }}</a> — {{ b[2] }}</p>{% endfor %}", books=books)\n\n@app.route("/book/<int:i>")\ndef book(i):\n    b = db.execute("SELECT title, author FROM books WHERE id = ?", (i,)).fetchone()\n    if b is None:\n        return "Книга не найдена"\n    return f"<h2>{b[0]}</h2><p>Автор: {b[1]}</p><a href=\'/\'>Назад</a>"\n\napp.run()' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Весь проект — один файл на 600 строк без функций', good: 'Функции/классы по смыслу, README, проект в репозитории', why: 'Код читают люди. Структура и документация делают проект понятным для проверяющего и для тебя самого через месяц.' }
      ],
      skills: ['Планирую проект: идея, данные, интерфейс', 'Собираю приложение из изученных технологий', 'Оформляю README и храню код в Git'],
      tasks: [
        R('Расставь этапы итогового проекта.', ['Идея и план', 'Модель данных', 'Основной код', 'Обработка ошибок', 'README и репозиторий', 'Защита']),
        F('Каталог: страница `/book/<int:i>` выдаёт название книги из списка `books = ["Манас", "Джамиля"]` (нумерация с 1) или «Книга не найдена».', 'from flask import Flask\napp = Flask(__name__)\nbooks = ["Манас", "Джамиля"]\n', [{ path: '/book/2', want: 'Джамиля' }, { path: '/book/5', want: 'Книга не найдена' }],
          'from flask import Flask\napp = Flask(__name__)\nbooks = ["Манас", "Джамиля"]\n\n@app.route("/book/<int:i>")\ndef book(i):\n    if 1 <= i <= len(books):\n        return f"<h2>{books[i - 1]}</h2>"\n    return "Книга не найдена"\n\napp.run()', { hints: ['Проверь границы: `1 <= i <= len(books)`.'] }),
        P('Трекер задач с файлом: в `tasks.txt` задачи по строке. Вводится команда «add текст» или «done номер»; выполни её, перепиши файл и выведи задачи с номерами.', [['add Сделать README', '1. Купить тетради\n2. Сделать README', { files: { 'tasks.txt': 'Купить тетради\n' }, fileOut: { 'tasks.txt': 'Купить тетради\nСделать README\n' } }], ['done 1', '', { files: { 'tasks.txt': 'Купить тетради\n' }, fileOut: { 'tasks.txt': '' } }]],
          'with open("tasks.txt") as f:\n    tasks = [line.strip() for line in f if line.strip()]\ncmd, arg = input().split(" ", 1)\nif cmd == "add":\n    tasks.append(arg)\nelif cmd == "done":\n    tasks.pop(int(arg) - 1)\nwith open("tasks.txt", "w") as f:\n    for t in tasks:\n        f.write(t + "\\n")\nfor i, t in enumerate(tasks, 1):\n    print(f"{i}. {t}")', { lvl: 3, hints: ['Прочитай файл в список, измени список, перепиши файл целиком.'] }),
        C('Что должно быть в README проекта?', ['Что делает программа и как её запустить', 'Пароли от базы', 'Только название', 'Ничего']),
        C('Зачем хранить проект в репозитории GitHub?', ['История изменений, резервная копия и портфолио', 'Чтобы программа работала быстрее', 'Так требует Python', 'Незачем'])
      ]
    },

    '11-33': {
      hero: '🎤',
      story: 'Защита итогового проекта — как питч стартапа или собеседование в IT-компанию: показать продукт, объяснить решения, ответить на вопросы. Умение презентовать свою работу ценится не меньше, чем умение писать код.',
      intro: '**План защиты (3 мин):** проблема и идея → демонстрация (самое интересное) → как устроено (структура, технологии) → трудности и как решил → что дальше.\n**Вопросы комиссии:** почему выбрал такую структуру данных? что будет при неверном вводе? как бы ты масштабировал проект?\n**Оценка:** работоспособность, качество кода, сложность, оформление, презентация.',
      steps: [
        { pic: '⏱', title: 'Тайминг', text: 'Распределяем 3 минуты.', code: 'parts = [("Проблема и идея", 30), ("Демонстрация", 75), ("Как устроено", 40), ("Трудности", 20), ("Планы", 15)]\nt = 0\nfor name, sec in parts:\n    t += sec\n    print(f"{name:<17}{sec:>4} с  (до {t // 60}:{t % 60:02d})")' },
        { pic: '❓', title: 'Готовимся к вопросам', text: 'Запиши 5 вопросов, которые тебе могут задать, и ответы на них. Особенно — про ошибки и ограничения проекта: честный ответ «не успел, но сделал бы так» ценится высоко.' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Читать код с экрана строчку за строчкой', good: 'Показать работу программы, а в коде — только 1–2 интересных места', why: 'Комиссии интересен результат и твои решения, а не чтение кода вслух.' }
      ],
      skills: ['Презентую проект за 3 минуты', 'Объясняю технические решения', 'Отвечаю на вопросы о коде и ограничениях'],
      tasks: [
        R('Расставь части защиты.', ['Проблема и идея', 'Демонстрация', 'Как устроено', 'Трудности', 'Планы']),
        C('Что лучше показать на защите?', ['Работу программы и 1–2 интересных места в коде', 'Весь код построчно', 'Только слайды без программы', 'Ничего']),
        P('Оценка проекта: вводятся баллы (0–10) по критериям: работоспособность, код, сложность, оформление, презентация. Веса 3, 2, 2, 1, 2. Выведи итог из 100 (целое).', [['10 8 7 9 8', '85'], ['10 10 10 10 10', '100']],
          'w = [3, 2, 2, 1, 2]\na = list(map(int, input().split()))\nprint(sum(x * k for x, k in zip(a, w)))', { hints: ['`zip(a, w)` соединит баллы и веса.'] }),
        C('Комиссия спрашивает о недоработке. Как лучше ответить?', ['Честно: не успел, но сделал бы так-то', 'Сказать, что всё идеально', 'Промолчать', 'Сменить тему']),
        M('Соедини вопрос комиссии и тему ответа.', [['Почему словарь, а не список?', 'выбор структуры данных'], ['Что будет при вводе букв?', 'обработка ошибок'], ['Как добавить 10 000 пользователей?', 'масштабирование']])
      ]
    },

    '11-34': Object.assign(control([18, 19, 20, 22, 23, 24, 27, 28], 'Итоговая контрольная работа за год: структуры данных, функции и рекурсия, поиск, файлы, исключения и ООП. Два варианта — выбери свой.', 10), { games: [{ test: 'final', label: 'Итоговый тест по Python' }] })
  });
})();
