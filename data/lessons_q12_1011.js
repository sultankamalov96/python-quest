/* I–II четверти, 10 класс (уроки 1–12): как работает веб, HTML (текст, списки, ссылки, таблицы, формы, семантика), CSS (селекторы,
   блочная модель, flexbox, адаптивность). 11 класс (уроки 1–12): JavaScript (переменные, условия, циклы, функции, массивы),
   DOM и события, формы и проверка ввода, localStorage и JSON, «Список дел», Git и GitHub.
   HTML-задания с действиями: checks[].do = [['fill', '#поле', 'значение'], ['click', '#кнопка']] — проверка «как пользователь». */
(function () {
  const { C, O, I, M, R, P, W, J, JO, control, page } = LK;
  const BLANK = page('', '');
  const html = body => page('', body);
  const withJs = (body, js) => page('', body + '\n<script>\n' + js + '\n</script>');
  Object.assign(LESSONS, {
    // ================================================================ 10 класс
    '10-1': {
      hero: '🌐',
      story: 'Каждый день ты открываешь десятки сайтов, но что происходит между нажатием Enter и появлением страницы? В этом году ты сам будешь делать сайты — значит, пора понять, как устроен веб изнутри. А начнём, как положено, с техники безопасности в компьютерном классе.',
      intro: '**Техника безопасности:** не трогать провода и розетки, не есть и не пить у компьютеров, расстояние до экрана 50–70 см, перерыв для глаз каждые 20 минут (правило 20-20-20), сообщать учителю о неисправностях.\n**Как работает веб:** **клиент** (браузер) отправляет **запрос** по **URL** → **сервер** отвечает HTML, CSS, JS, картинками → браузер **отрисовывает** страницу.\n**HTTP** — протокол запросов (GET — получить, POST — отправить данные). **HTTPS** — с шифрованием.\nURL: `https://school.kg:443/news/index.html?page=2` — протокол, домен, порт, путь, параметры.',
      steps: [
        { pic: '🔗', title: 'Разбираем URL', text: 'Из каких частей состоит адрес.', code: 'url = "https://school.kg/news/index.html?page=2&lang=ru"\nprotocol, rest = url.split("://")\ndomain, path = rest.split("/", 1)\npath, query = path.split("?")\nprint("протокол:", protocol)\nprint("домен:", domain)\nprint("путь: /" + path)\nprint("параметры:", dict(p.split("=") for p in query.split("&")))' },
        { pic: '📨', title: 'Запрос и ответ', text: 'Так выглядит обмен браузера и сервера.', lang: 'text', code: 'Браузер → сервер:\nGET /news/index.html HTTP/1.1\nHost: school.kg\n\nСервер → браузер:\nHTTP/1.1 200 OK\nContent-Type: text/html; charset=utf-8\n\n<!DOCTYPE html><html>…</html>' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Вводить пароль на сайте с адресом http://', good: 'Только https:// и замок в адресной строке', why: 'HTTP передаёт данные открытым текстом — их можно перехватить в общей сети Wi-Fi.' }
      ],
      skills: ['Соблюдаю технику безопасности в кабинете', 'Объясняю схему клиент — сервер — HTTP', 'Разбираю URL на части'],
      tasks: [
        M('Соедини часть URL и пример из https://school.kg/news?page=2.', [['Протокол', 'https'], ['Домен', 'school.kg'], ['Путь', '/news'], ['Параметры', 'page=2']]),
        C('Что делает браузер?', ['Отправляет запросы и показывает полученные страницы', 'Хранит все сайты мира', 'Создаёт домены', 'Шифрует диски']),
        M('Соедини метод HTTP и смысл.', [['GET', 'получить страницу'], ['POST', 'отправить данные формы']]),
        C('Что означает правило 20-20-20?', ['Каждые 20 минут 20 секунд смотреть на предмет в 20 футах (6 м)', 'Работать 20 часов', '20 минут без перерыва', '20 сайтов в день']),
        P('Введи URL. Выведи домен (между «://» и первым «/» или концом строки).', [['https://school.kg/news/index.html', 'school.kg'], ['http://example.com', 'example.com']],
          'u = input()\nrest = u.split("://", 1)[1]\nprint(rest.split("/")[0])', { hints: ['Сначала отрежь протокол по «://», потом возьми часть до «/».'] })
      ]
    },

    '10-2': {
      hero: '🏗',
      story: 'Любая веб-страница — от Google до сайта школы — начинается с одного и того же каркаса из десятка строк. Сегодня собираем этот каркас и учим главные теги: язык разметки HTML описывает, **что** на странице, а не **как** оно выглядит.',
      intro: '`<!DOCTYPE html>` → `<html lang="ru">` → `<head>` (служебное: `<meta charset="utf-8">`, `<meta name="viewport" …>`, `<title>`) → `<body>` (видимое).\nТеги парные `<p>…</p>` и одиночные `<br>`, `<img>`. Атрибуты: `<a href="…">`. Вложенность — как матрёшки.\nОсновные теги: `h1–h6`, `p`, `a`, `img`, `ul/ol/li`, `div`, `span`, `strong`, `em`.',
      steps: [
        { pic: '🏗', title: 'Каркас страницы', text: 'Измени title и заголовок — справа видно результат.', lang: 'html', code: '<!DOCTYPE html>\n<html lang="ru">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Мой сайт</title>\n</head>\n<body>\n  <h1>Привет, веб!</h1>\n  <p>Это моя первая страница в 10 классе.</p>\n</body>\n</html>' },
        { pic: '📦', title: 'div и span', text: '`div` — блок (с новой строки), `span` — кусочек внутри строки.', lang: 'html', code: '<div style="background:#eef">Блок div занимает всю ширину</div>\n<p>Слово <span style="color:red">span</span> — внутри строки.</p>' }
      ],
      mistakes: [
        { lang: 'html', bad: '<head>\n  <h1>Заголовок</h1>\n</head>', good: '<head>\n  <title>Заголовок вкладки</title>\n</head>\n<body>\n  <h1>Заголовок</h1>\n</body>', why: 'В head — только служебная информация. Всё видимое — в body.' }
      ],
      skills: ['Пишу каркас HTML-документа', 'Различаю head и body', 'Использую основные теги и атрибуты'],
      tasks: [
        R('Расставь строки каркаса.', ['<!DOCTYPE html>', '<html lang="ru">', '<head>', '<meta charset="utf-8">', '<title>Сайт</title>', '</head>', '<body>', '</body>', '</html>']),
        M('Соедини тег и назначение.', [['`<meta charset="utf-8">`', 'кодировка для русских букв'], ['`<title>`', 'название вкладки'], ['`<div>`', 'блок'], ['`<span>`', 'кусочек строки']]),
        W('Сделай страницу: заголовок `h1` «Школа АИЛ» и два абзаца `p`.', BLANK,
          [{ sel: 'h1', text: 'Школа АИЛ', msg: 'Нужен h1 «Школа АИЛ».' }, { sel: 'p:nth-of-type(2)', msg: 'Нужно два абзаца p.' }],
          html('<h1>Школа АИЛ</h1>\n<p>Мы учимся в Оше.</p>\n<p>У нас сильная информатика.</p>')),
        W('Добавь `div` с классом `card`, внутри — абзац со `span` класса `price`, где написано «120 сом».', BLANK,
          [{ sel: 'div.card p span.price', text: '120 сом', msg: 'Нужно div.card > p > span.price с текстом «120 сом».' }],
          html('<div class="card">\n  <p>Плов — <span class="price">120 сом</span></p>\n</div>')),
        C('Зачем нужен `<meta name="viewport">`?', ['Чтобы страница правильно выглядела на телефоне', 'Для пароля', 'Для звука', 'Для печати'])
      ]
    },

    '10-3': {
      hero: '📰',
      story: 'Новостная статья: заголовок, подзаголовки, абзацы, список фактов, ссылки на источники и фотографии. Сегодня делаем полноценную страницу-статью со всеми этими элементами.',
      intro: 'Заголовки `h1` (один) → `h2` → `h3`. Абзацы `p`. Выделение `strong`, `em`. Списки `ul`/`ol` + `li`.\nСсылки: `<a href="https://…" target="_blank">`, на свою страницу `href="about.html"`, якорь `href="#id"`, почта `mailto:`.\nИзображение: `<img src="photo.jpg" alt="Описание" width="400">` — `alt` обязателен.',
      steps: [
        { pic: '📰', title: 'Статья', text: 'Все элементы вместе.', lang: 'html', code: '<h1>Сулайман-Тоо</h1>\n<p>Гора в центре <strong>Оша</strong> — объект <em>Всемирного наследия ЮНЕСКО</em>.</p>\n<h2>Факты</h2>\n<ul>\n  <li>Высота около 1175 м</li>\n  <li>Пять вершин</li>\n</ul>\n<p><a href="https://whc.unesco.org" target="_blank">Сайт ЮНЕСКО</a></p>' },
        { pic: '🖼', title: 'Картинка и якорь', text: 'Ссылка «к фото» прокручивает страницу к разделу с id. alt виден, если картинка не загрузилась.', lang: 'html', code: '<p><a href="#photo">Перейти к фото ↓</a></p>\n<h2 id="photo">Фото</h2>\n<img src="sulaiman.jpg" alt="Гора Сулайман-Тоо на закате" width="300">\n<p><a href="mailto:info@school.kg">Написать нам</a></p>' }
      ],
      mistakes: [
        { lang: 'html', bad: '<a href="www.google.com">Google</a>', good: '<a href="https://www.google.com">Google</a>', why: 'Без https:// браузер считает адрес относительным путём на твоём сайте и не найдёт страницу.' }
      ],
      skills: ['Строю статью с заголовками и абзацами', 'Делаю списки, ссылки и изображения', 'Пишу alt для картинок'],
      tasks: [
        W('Статья: `h1` «Иссык-Куль», `h2` «Факты» и под ним маркированный список из 3 пунктов.', BLANK,
          [{ sel: 'h1', text: 'Иссык-Куль', msg: 'Нужен h1 «Иссык-Куль».' }, { sel: 'h2', text: 'Факты', msg: 'Нужен h2 «Факты».' }, { sel: 'h2 + ul li:nth-child(3)', msg: 'Сразу после h2 — ul с 3 пунктами.' }],
          html('<h1>Иссык-Куль</h1>\n<h2>Факты</h2>\n<ul><li>Не замерзает</li><li>Солёный</li><li>Глубина 668 м</li></ul>')),
        W('Ссылка «Википедия» на `https://ky.wikipedia.org`, открывается в новой вкладке, и картинка `img` с `alt`.', BLANK,
          [{ sel: 'a[href="https://ky.wikipedia.org"][target="_blank"]', text: 'Википедия', msg: 'Нужна ссылка с href и target="_blank".' }, { sel: 'img[alt]:not([alt=""])', msg: 'Нужна img с непустым alt.' }],
          html('<a href="https://ky.wikipedia.org" target="_blank">Википедия</a>\n<img src="lake.jpg" alt="Озеро Иссык-Куль">')),
        W('Нумерованный список `ol` из 3 шагов, второй шаг выделен `strong`.', BLANK,
          [{ sel: 'ol li:nth-child(2) strong', msg: 'Во втором пункте ol нужен strong.' }, { sel: 'ol li:nth-child(3)', msg: 'Нужно 3 пункта.' }],
          html('<ol><li>Открыть редактор</li><li><strong>Сохранить файл</strong></li><li>Открыть в браузере</li></ol>')),
        C('Какой атрибут обязателен для доступности картинки?', ['alt', 'width', 'title', 'class']),
        M('Соедини ссылку и куда она ведёт.', [['`href="about.html"`', 'на страницу своего сайта'], ['`href="#contacts"`', 'к разделу этой страницы'], ['`href="mailto:a@b.kg"`', 'написать письмо'], ['`href="https://…"`', 'на другой сайт']])
      ]
    },

    '10-4': {
      hero: '📝',
      story: 'Регистрация, поиск, заказ пиццы, анкета олимпиады — **формы** превращают сайт из «журнала для чтения» в инструмент. А **таблицы** аккуратно показывают расписания и прайс-листы.',
      intro: '**Таблица:** `table` → `tr` → `th`/`td`; `colspan`, `rowspan`; `thead`, `tbody`.\n**Форма:** `<form action="…" method="post">`. Поля: `<input type="text|email|password|number|date|checkbox|radio">`, `<select><option>`, `<textarea>`, `<button>`.\n`<label for="id">` связывает подпись с полем. `name` — имя данных. `required`, `placeholder`, `min`, `max`.',
      steps: [
        { pic: '📝', title: 'Форма регистрации', text: 'Попробуй нажать «Отправить» с пустыми полями — браузер сам проверит required.', lang: 'html', code: '<form>\n  <label for="name">Имя</label>\n  <input id="name" name="name" required placeholder="Айгерим"><br>\n  <label for="email">E-mail</label>\n  <input id="email" type="email" name="email" required><br>\n  <label>Класс <select name="grade"><option>10А</option><option>10Б</option></select></label><br>\n  <label><input type="checkbox" name="agree" required> Согласен с правилами</label><br>\n  <button>Отправить</button>\n</form>' },
        { pic: '🗓', title: 'Таблица', text: 'Заголовки, объединение ячеек.', lang: 'html', code: '<style>td, th { border: 1px solid #999; padding: 4px 8px; }</style>\n<table>\n  <tr><th colspan="3">Расписание 10А</th></tr>\n  <tr><th>Урок</th><th>Пн</th><th>Вт</th></tr>\n  <tr><td>1</td><td>Информатика</td><td>Физика</td></tr>\n</table>' }
      ],
      mistakes: [
        { lang: 'html', bad: 'Имя: <input type="text">', good: '<label for="n">Имя</label> <input id="n" name="name">', why: 'label делает поле доступным (экранные читалки, клик по подписи ставит курсор), а name нужен, чтобы данные ушли на сервер.' }
      ],
      skills: ['Строю таблицы с объединением ячеек', 'Создаю формы с разными типами полей', 'Связываю label и input, использую required'],
      tasks: [
        M('Соедини тип поля и назначение.', [['`type="email"`', 'адрес почты'], ['`type="password"`', 'скрытый пароль'], ['`type="number"`', 'число'], ['`type="checkbox"`', 'флажок да/нет']]),
        W('Форма: поле `input` с `id="login"` и подписью `label for="login"`, поле пароля `type="password"` и кнопка `button`.', BLANK,
          [{ sel: 'label[for="login"]', msg: 'Нужен label for="login".' }, { sel: 'input#login', msg: 'Нужен input id="login".' }, { sel: 'input[type="password"]', msg: 'Нужно поле пароля.' }, { sel: 'button', msg: 'Нужна кнопка.' }],
          html('<form>\n  <label for="login">Логин</label>\n  <input id="login" name="login">\n  <input type="password" name="pass">\n  <button>Войти</button>\n</form>')),
        W('Выпадающий список `select` с `name="grade"` и тремя вариантами `option`, обязательное поле e-mail (`required`).', BLANK,
          [{ sel: 'select[name="grade"] option:nth-child(3)', msg: 'Нужен select name="grade" с 3 вариантами.' }, { sel: 'input[type="email"][required]', msg: 'Нужно поле email с required.' }],
          html('<form>\n  <select name="grade"><option>9</option><option>10</option><option>11</option></select>\n  <input type="email" name="email" required>\n</form>')),
        W('Таблица: первая строка — одна ячейка-заголовок `th` «Прайс» на 2 столбца (`colspan="2"`), ниже 2 строки по 2 ячейки `td`.', BLANK,
          [{ sel: 'th[colspan="2"]', text: 'Прайс', msg: 'Нужен th colspan="2" «Прайс».' }, { sel: 'table tr:nth-child(3) td:nth-child(2)', msg: 'Ниже — 2 строки по 2 td.' }],
          html('<table>\n  <tr><th colspan="2">Прайс</th></tr>\n  <tr><td>Чай</td><td>20</td></tr>\n  <tr><td>Плов</td><td>120</td></tr>\n</table>'), null, { lvl: 3 }),
        C('Что делает атрибут required?', ['Не даёт отправить форму с пустым полем', 'Делает поле красным', 'Скрывает поле', 'Отправляет форму'])
      ]
    },

    '10-5': {
      hero: '🏛',
      story: 'Страница из одних `div` — как книга без глав: человек ещё разберётся, а поисковик и экранная читалка для незрячих — нет. **Семантические теги** говорят, что есть что: шапка, меню, главное, раздел, подвал.',
      intro: '`<header>` — шапка, `<nav>` — меню, `<main>` — главное содержимое (один на странице), `<section>` — смысловой раздел, `<article>` — самостоятельная статья/карточка, `<aside>` — боковая панель, `<footer>` — подвал, `<figure>` + `<figcaption>` — картинка с подписью.\nПлюсы: доступность, SEO (поиск), понятный код.',
      steps: [
        { pic: '🏛', title: 'Семантический каркас', text: 'Структура типичной страницы.', lang: 'html', code: '<style>header, nav, main, footer { padding: 6px; margin: 4px 0; border: 1px dashed #999; }</style>\n<header><h1>Блог класса</h1></header>\n<nav><a href="#">Главная</a> · <a href="#">Фото</a></nav>\n<main>\n  <article><h2>Экскурсия в Узген</h2><p>Мы посетили минарет…</p></article>\n</main>\n<footer>© 10А, 2027</footer>' },
        { pic: '🧱', title: 'section, aside, figure', text: 'Раздел с боковой панелью и картинкой с подписью.', lang: 'html', code: '<style>.wrap { display: flex; gap: 10px; } section, aside { border: 1px dashed #999; padding: 6px; } aside { width: 120px; }</style>\n<div class="wrap">\n  <section>\n    <h2>Наши проекты</h2>\n    <figure><img src="robot.jpg" alt="Робот"><figcaption>Робот-сортировщик</figcaption></figure>\n  </section>\n  <aside>Реклама кружка</aside>\n</div>' }
      ],
      mistakes: [
        { lang: 'html', bad: '<div class="header">…</div>\n<div class="menu">…</div>', good: '<header>…</header>\n<nav>…</nav>', why: 'Для частей страницы есть специальные теги — они понятны браузерам, поисковикам и экранным читалкам.' }
      ],
      skills: ['Использую семантические теги', 'Строю каркас страницы header — nav — main — footer', 'Объясняю пользу семантики'],
      tasks: [
        M('Соедини тег и назначение.', [['`<header>`', 'шапка'], ['`<nav>`', 'меню навигации'], ['`<main>`', 'главное содержимое'], ['`<footer>`', 'подвал']]),
        W('Каркас: `header` с `h1`, `nav` с двумя ссылками, `main` и `footer`.', BLANK,
          [{ sel: 'header h1', msg: 'В header нужен h1.' }, { sel: 'nav a:nth-of-type(2)', msg: 'В nav нужно две ссылки.' }, { sel: 'main', msg: 'Нужен main.' }, { sel: 'footer', msg: 'Нужен footer.' }],
          html('<header><h1>Сайт</h1></header>\n<nav><a href="#">Главная</a><a href="#">О нас</a></nav>\n<main><p>Текст</p></main>\n<footer>© 2027</footer>')),
        W('Внутри `main` две статьи `article`, у каждой заголовок `h2`.', BLANK,
          [{ sel: 'main article:nth-of-type(2) h2', msg: 'В main нужно две article с h2.' }],
          html('<main>\n  <article><h2>Новость 1</h2><p>…</p></article>\n  <article><h2>Новость 2</h2><p>…</p></article>\n</main>')),
        W('Картинка с подписью: `figure` с `img` (с alt) и `figcaption` «Минарет Узгена».', BLANK,
          [{ sel: 'figure img[alt]', msg: 'В figure нужна img с alt.' }, { sel: 'figure figcaption', text: 'Минарет Узгена', msg: 'Нужен figcaption «Минарет Узгена».' }],
          html('<figure>\n  <img src="uzgen.jpg" alt="Минарет">\n  <figcaption>Минарет Узгена</figcaption>\n</figure>'), null, { lvl: 3 }),
        C('Сколько тегов main должно быть на странице?', ['Один', 'Сколько угодно', 'Ни одного', 'По одному на раздел'])
      ]
    },

    '10-6': {
      hero: '🗂',
      story: 'Практическая работа: многостраничный сайт «Наш класс» — главная, «О нас», «Галерея», «Контакты». Все страницы связаны меню, у всех одинаковые шапка и подвал.',
      intro: '**Структура проекта:** `index.html`, `about.html`, `gallery.html`, `contacts.html`, папка `img/`.\nМеню — одинаковое на всех страницах: `<nav><a href="index.html">Главная</a> …</nav>`. Пути — относительные. Имена файлов — латиницей, маленькими буквами.',
      criteria: ['**5** — 4 страницы, общее меню, семантические теги, список, таблица, форма, картинки с alt', '**4** — 3 страницы или нет одного элемента', '**3** — 2 страницы', 'Сдать папку проекта архивом.'],
      steps: [
        { pic: '🗂', title: 'Структура папки', text: 'Так выглядит проект.', lang: 'text', code: 'site/\n├── index.html      ← главная\n├── about.html\n├── gallery.html\n├── contacts.html\n└── img/\n    ├── class.jpg\n    └── logo.png' },
        { pic: '🧭', title: 'Общее меню', text: 'Одинаковый блок на каждой странице.', lang: 'html', code: '<nav>\n  <a href="index.html">Главная</a> |\n  <a href="about.html">О нас</a> |\n  <a href="gallery.html">Галерея</a> |\n  <a href="contacts.html">Контакты</a>\n</nav>' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Файлы: «Главная Страница.html», «О НАС.html»', good: 'Файлы: index.html, about.html', why: 'Пробелы, кириллица и заглавные буквы в именах файлов ломают ссылки на сервере.' }
      ],
      skills: ['Строю многостраничный сайт', 'Связываю страницы общим меню', 'Организую файлы проекта'],
      tasks: [
        W('Меню `nav` с четырьмя ссылками: index.html, about.html, gallery.html, contacts.html.', BLANK,
          [{ sel: 'nav a[href="index.html"]', msg: 'Нужна ссылка на index.html.' }, { sel: 'nav a[href="about.html"]', msg: 'Нужна ссылка на about.html.' }, { sel: 'nav a[href="gallery.html"]', msg: 'Нужна ссылка на gallery.html.' }, { sel: 'nav a[href="contacts.html"]', msg: 'Нужна ссылка на contacts.html.' }],
          html('<nav>\n  <a href="index.html">Главная</a>\n  <a href="about.html">О нас</a>\n  <a href="gallery.html">Галерея</a>\n  <a href="contacts.html">Контакты</a>\n</nav>')),
        W('Страница «Контакты»: `main` с `h1` «Контакты» и формой обратной связи: поле email (`required`), `textarea` и кнопка.', BLANK,
          [{ sel: 'main h1', text: 'Контакты', msg: 'Нужен h1 «Контакты» в main.' }, { sel: 'form input[type="email"][required]', msg: 'Нужно обязательное поле email.' }, { sel: 'form textarea', msg: 'Нужна textarea.' }, { sel: 'form button', msg: 'Нужна кнопка.' }],
          html('<main>\n  <h1>Контакты</h1>\n  <form>\n    <input type="email" required>\n    <textarea></textarea>\n    <button>Отправить</button>\n  </form>\n</main>')),
        C('Как должна называться главная страница сайта?', ['index.html', 'main.html', 'home.htm', 'glavnaya.html']),
        C('Какой путь к картинке в папке img правильный?', ['img/class.jpg', 'C:\\site\\img\\class.jpg', '/Users/me/img/class.jpg', 'class jpg']),
        R('Расставь шаги создания многостраничного сайта.', ['Спланировать страницы и меню', 'Создать папку и файлы', 'Сделать общий каркас', 'Наполнить страницы', 'Проверить все ссылки'])
      ]
    },

    '10-7': {
      hero: '🧭',
      story: 'Перед контрольной собираем HTML в одну картину: структура документа, текст, списки, ссылки, картинки, таблицы, формы, семантика. Хорошая разметка — фундамент, на котором держится и CSS, и JavaScript.',
      intro: '**Чек-лист HTML:** каркас и meta → семантика (header, nav, main, footer) → заголовки по уровням → списки и таблицы → картинки с alt → ссылки с правильными путями → формы с label и name → вложенность и закрытие тегов.',
      steps: [
        { pic: '🗺', title: 'Всё вместе', text: 'Мини-страница со всеми элементами.', lang: 'html', code: '<header><h1>Кружок робототехники</h1></header>\n<nav><a href="#about">О нас</a> · <a href="#join">Записаться</a></nav>\n<main>\n  <section id="about"><h2>О нас</h2><ul><li>Arduino</li><li>LEGO</li></ul></section>\n  <section id="join"><h2>Записаться</h2>\n    <form><label for="n">Имя</label> <input id="n" name="n" required> <button>OK</button></form>\n  </section>\n</main>\n<footer>каб. 12</footer>' },
        { pic: '✅', title: 'Валидатор', text: 'Программа проверяет, что все открытые теги закрыты (упрощённо).', code: 'html = "<ul><li>а</li><li>б</li></ul><p>текст</p>"\nstack = []\nfor part in html.split("<")[1:]:\n    tag = part.split(">")[0]\n    if tag.startswith("/"):\n        print("закрыт", tag[1:], "ok" if stack and stack.pop() == tag[1:] else "ОШИБКА")\n    else:\n        stack.append(tag)\nprint("незакрытые:", stack)' }
      ],
      mistakes: [
        { lang: 'html', bad: '<ul>\n  <p>Пункт</p>\n</ul>', good: '<ul>\n  <li>Пункт</li>\n</ul>', why: 'Внутри ul/ol допустимы только li. Остальное — внутри li.' }
      ],
      skills: ['Строю страницу со всеми изученными элементами', 'Проверяю вложенность и закрытие тегов', 'Готов к контрольной по HTML'],
      tasks: [
        C('Что из этого — ошибка разметки?', ['<p><div>Блок в абзаце</div></p>', '<ul><li>Пункт</li></ul>', '<a href="#top">Наверх</a>', '<img src="a.jpg" alt="А">']),
        W('Раздел `section` с `id="faq"`, заголовком `h2` и списком `ul` из 2 пунктов; ссылка на него `a href="#faq"`.', BLANK,
          [{ sel: 'section#faq h2', msg: 'Нужен section id="faq" с h2.' }, { sel: 'section#faq ul li:nth-child(2)', msg: 'В разделе — ul с 2 пунктами.' }, { sel: 'a[href="#faq"]', msg: 'Нужна ссылка href="#faq".' }],
          html('<a href="#faq">Вопросы</a>\n<section id="faq">\n  <h2>Вопросы</h2>\n  <ul><li>Где?</li><li>Когда?</li></ul>\n</section>')),
        P('Проверка тегов: введи строку HTML без атрибутов. Выведи «ok», если все теги закрыты в правильном порядке (одиночные br, img, hr не учитывай), иначе «ошибка».', [['<ul><li>а</li></ul>', 'ok'], ['<p><b>а</p></b>', 'ошибка'], ['<p>а<br></p>', 'ok']],
          's = input()\nstack = []\nok = True\nfor part in s.split("<")[1:]:\n    tag = part.split(">")[0]\n    if tag in ("br", "img", "hr"):\n        continue\n    if tag.startswith("/"):\n        if not stack or stack.pop() != tag[1:]:\n            ok = False\n    else:\n        stack.append(tag)\nprint("ok" if ok and not stack else "ошибка")', { lvl: 3, hints: ['Стек: открывающий тег — положить, закрывающий — снять и сравнить.'] }),
        M('Соедини элемент и где его место.', [['`<title>`', 'в head'], ['`<h1>`', 'в body (обычно в header)'], ['`<li>`', 'внутри ul или ol'], ['`<td>`', 'внутри tr']]),
        I('Как называется атрибут, без которого поле формы не попадёт в отправленные данные?', ['name'])
      ]
    },

    '10-8': control([1, 2, 3, 4, 5, 6, 7], 'Контрольная работа за I четверть: как работает веб, структура HTML, текст, списки, ссылки, изображения, таблицы, формы, семантическая вёрстка.', 7),

    '10-9': {
      hero: '🎨',
      story: 'Тот же HTML может выглядеть как сайт банка или как сайт детского лагеря — всё решает **CSS**. Сегодня учимся подключать стили и выбирать, к каким элементам они применяются.',
      intro: '**Подключение:** внешний файл `<link rel="stylesheet" href="style.css">` (лучший способ), `<style>` в head, атрибут `style="…"` (только для исключений).\n**Правило:** `селектор { свойство: значение; }`.\n**Селекторы:** тег `p`, класс `.card`, id `#main`, вложенность `nav a`, дочерний `ul > li`, группа `h1, h2`, состояние `a:hover`, атрибут `input[type="email"]`, `:nth-child(2)`.\n**Каскад и специфичность:** id > класс > тег; при равенстве — то, что ниже.',
      steps: [
        { pic: '🎯', title: 'Селекторы', text: 'Каждое правило попадает в свои элементы.', lang: 'html', code: '<style>\n  p { color: #374151; }\n  .note { background: #fef3c7; }\n  #main-title { color: #1d4ed8; }\n  nav a { margin-right: 8px; }\n  li:nth-child(2) { font-weight: bold; }\n</style>\n<h1 id="main-title">Заголовок</h1>\n<nav><a href="#">А</a><a href="#">Б</a></nav>\n<p class="note">Заметка</p>\n<ul><li>раз</li><li>два</li><li>три</li></ul>' },
        { pic: '🥇', title: 'Кто сильнее', text: 'Специфичность: id важнее класса, класс важнее тега.', lang: 'html', code: '<style>\n  p { color: red; }\n  .x { color: green; }\n  #y { color: blue; }\n</style>\n<p class="x" id="y">Я синий: id сильнее всех</p>\n<p class="x">Я зелёный</p>\n<p>Я красный</p>' }
      ],
      mistakes: [
        { lang: 'html', bad: '<link href="style.css">', good: '<link rel="stylesheet" href="style.css">', why: 'Без rel="stylesheet" браузер не применит файл как стили.' }
      ],
      skills: ['Подключаю CSS тремя способами', 'Использую разные селекторы', 'Понимаю каскад и специфичность'],
      tasks: [
        M('Соедини селектор и что он выбирает.', [['`nav a`', 'ссылки внутри nav'], ['`ul > li`', 'пункты — прямые дети ul'], ['`.card`', 'элементы с классом card'], ['`input[type="email"]`', 'поля email']]),
        W('Сделай ссылки внутри `nav` белыми (`color: white`), а сам `nav` — с фоном `#1e3a8a`.', html('<nav><a href="#">Главная</a><a href="#">О нас</a></nav>'),
          [{ sel: 'nav', css: { backgroundColor: 'rgb\\(30, 58, 138\\)' }, msg: 'Фон nav — #1e3a8a.' }, { sel: 'nav a', css: { color: 'rgb\\(255, 255, 255\\)' }, msg: 'Ссылки в nav — белые.' }],
          page('nav { background-color: #1e3a8a; }\nnav a { color: white; }', '<nav><a href="#">Главная</a><a href="#">О нас</a></nav>')),
        W('Каждый второй пункт списка (`li:nth-child(2n)`) — с фоном `#eeeeee`.', html('<ul><li>1</li><li>2</li><li>3</li><li>4</li></ul>'),
          [{ sel: 'li:nth-child(2)', css: { backgroundColor: 'rgb\\(238, 238, 238\\)' }, msg: 'Чётные пункты — фон #eeeeee.' }, { sel: 'li:nth-child(1)', css: { backgroundColor: 'rgba\\(0, 0, 0, 0\\)' }, msg: 'Нечётные пункты — без фона.' }],
          page('li:nth-child(2n) { background-color: #eeeeee; }', '<ul><li>1</li><li>2</li><li>3</li><li>4</li></ul>'), null, { lvl: 3 }),
        C('Какой цвет будет у `<p class="a" id="b">`, если `p {red}`, `.a {green}`, `#b {blue}`?', ['синий', 'зелёный', 'красный', 'чёрный']),
        C('Какой способ подключения CSS лучший для сайта из многих страниц?', ['Внешний файл через link', 'Атрибут style у каждого тега', 'Тег style на каждой странице', 'Никакой'])
      ]
    },

    '10-10': {
      hero: '📦',
      story: 'Каждый элемент на странице — коробка. У коробки есть содержимое, внутренний отступ (как поролон в посылке), стенка и расстояние до соседних коробок. Поняв **блочную модель**, ты поймёшь 80% вёрстки.',
      intro: '**Цвета:** `color`, `background-color`; `#RRGGBB`, `rgb()`, `rgba()` (прозрачность). **Шрифты:** `font-family`, `font-size` (px, em, rem), `font-weight`, `line-height`, `text-align`.\n**Фон:** `background-image`, `linear-gradient(...)`.\n**Блочная модель:** content → `padding` → `border` → `margin`. `box-sizing: border-box` — width включает padding и border.\n`border-radius` — скругление, `box-shadow` — тень.',
      games: [{ game: 'color', label: 'Мастер цвета' }],
      steps: [
        { pic: '📦', title: 'Коробка', text: 'Поменяй padding, border, margin — смотри, как меняется блок.', lang: 'html', code: '<style>\n  .box { width: 160px; padding: 20px; border: 6px solid #6366f1; margin: 24px; background: #e0e7ff; border-radius: 10px; box-shadow: 0 4px 12px #0003; }\n</style>\n<div class="box">Содержимое</div>' },
        { pic: '🧮', title: 'Ширина коробки', text: 'Без border-box: ширина = width + 2·padding + 2·border.', code: 'width, padding, border = 160, 20, 6\nprint("Итоговая ширина:", width + 2 * padding + 2 * border, "px")\nprint("С box-sizing: border-box:", width, "px")' }
      ],
      mistakes: [
        { lang: 'css', bad: '.col { width: 50%; padding: 20px; }  /* две колонки не помещаются в строку */', good: '* { box-sizing: border-box; }\n.col { width: 50%; padding: 20px; }', why: 'Без border-box padding прибавляется к 50% — две колонки становятся шире 100% и переносятся.' }
      ],
      skills: ['Задаю цвета, шрифты и фон', 'Понимаю блочную модель', 'Использую box-sizing, border-radius, box-shadow'],
      tasks: [
        R('Расставь слои блочной модели изнутри наружу.', ['content', 'padding', 'border', 'margin']),
        I('width 200px, padding 10px, border 2px (без border-box). Какая итоговая ширина в px?', '224'),
        W('Блок `.card`: ширина 300px, `padding` 16px, рамка 2px solid, внешний отступ `margin` 20px, `box-sizing: border-box`.', html('<div class="card">Карточка</div>'),
          [{ sel: '.card', css: { width: '^300px$', paddingTop: '^16px$', borderTopWidth: '^2px$', marginTop: '^20px$', boxSizing: '^border-box$' }, msg: 'Проверь width 300px, padding 16px, border 2px, margin 20px, box-sizing border-box.' }],
          page('.card { width: 300px; padding: 16px; border: 2px solid #333; margin: 20px; box-sizing: border-box; }', '<div class="card">Карточка</div>')),
        W('Заголовок `h1`: шрифт 32px, жирность 700, по центру; фон страницы — градиент `linear-gradient` (любой).', html('<h1>Привет</h1>'),
          [{ sel: 'h1', css: { fontSize: '^32px$', fontWeight: '^700$', textAlign: '^center$' }, msg: 'У h1: font-size 32px, font-weight 700, text-align center.' }, { sel: 'body', css: { backgroundImage: 'gradient' }, msg: 'У body нужен фон linear-gradient.' }],
          page('body { background: linear-gradient(#e0f2fe, #fff); }\nh1 { font-size: 32px; font-weight: 700; text-align: center; }', '<h1>Привет</h1>'), null, { lvl: 3 }),
        C('Что делает rgba(0, 0, 0, 0.5)?', ['Чёрный цвет с прозрачностью 50%', 'Белый цвет', 'Красный', 'Невидимый текст'])
      ]
    },

    '10-11': {
      hero: '↔️',
      story: 'Раньше выровнять три блока в ряд по центру было мучением с «костылями». С появлением **Flexbox** это одна строка CSS. Сегодня — позиционирование и Flexbox: меню, карточки, центровка.',
      intro: '**position:** `static` (обычно), `relative` (сдвиг от своего места), `absolute` (относительно ближайшего позиционированного предка), `fixed` (к окну — «прилипшая» кнопка), `sticky` (липкое меню). Координаты `top/left/right/bottom`, слой `z-index`.\n**Flexbox** (у родителя `display: flex`): `flex-direction` (row/column), `justify-content` (по главной оси: flex-start, center, space-between), `align-items` (по поперечной), `gap`, `flex-wrap: wrap`; у детей `flex: 1` — растянуться.',
      steps: [
        { pic: '↔️', title: 'Flexbox-меню', text: 'Поменяй justify-content на center или space-around.', lang: 'html', code: '<style>\n  nav { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: #0f766e; padding: 10px; }\n  nav a { color: white; text-decoration: none; }\n</style>\n<nav><b style="color:white">LOGO</b><div style="display:flex;gap:12px"><a href="#">Главная</a><a href="#">Блог</a><a href="#">Контакты</a></div></nav>' },
        { pic: '📌', title: 'Позиционирование', text: 'Значок «новое» в углу карточки — absolute внутри relative.', lang: 'html', code: '<style>\n  .card { position: relative; width: 180px; height: 100px; border: 2px solid #999; border-radius: 8px; }\n  .badge { position: absolute; top: -10px; right: -10px; background: crimson; color: white; padding: 2px 8px; border-radius: 10px; }\n</style>\n<div class="card">Карточка<span class="badge">NEW</span></div>' }
      ],
      mistakes: [
        { lang: 'css', bad: '.menu a { display: flex; }  /* меню всё равно в столбик */', good: '.menu { display: flex; }', why: 'display: flex ставится у **родителя** — тогда его дети выстраиваются в ряд.' }
      ],
      skills: ['Использую position relative/absolute/fixed/sticky', 'Строю раскладки на Flexbox', 'Центрирую элементы по двум осям'],
      tasks: [
        M('Соедини свойство Flexbox и действие.', [['`justify-content`', 'выравнивание по главной оси'], ['`align-items`', 'выравнивание по поперечной оси'], ['`flex-wrap: wrap`', 'перенос на новую строку'], ['`gap`', 'промежутки между элементами']]),
        W('Меню `.menu`: flex, элементы разнесены по краям (`justify-content: space-between`), по центру по вертикали.', html('<div class="menu"><b>Лого</b><a href="#">Вход</a></div>'),
          [{ sel: '.menu', css: { display: '^flex$', justifyContent: '^space-between$', alignItems: '^center$' }, msg: '.menu: display flex, justify-content space-between, align-items center.' }],
          page('.menu { display: flex; justify-content: space-between; align-items: center; }', '<div class="menu"><b>Лого</b><a href="#">Вход</a></div>')),
        W('Карточки `.cards`: flex с переносом (`flex-wrap: wrap`) и `gap: 12px`; каждая `.card` — `flex: 1`.', html('<div class="cards"><div class="card">1</div><div class="card">2</div><div class="card">3</div></div>'),
          [{ sel: '.cards', css: { display: '^flex$', flexWrap: '^wrap$', columnGap: '^12px$' }, msg: '.cards: flex, flex-wrap wrap, gap 12px.' }, { sel: '.card', css: { flexGrow: '^1$' }, msg: '.card: flex: 1.' }],
          page('.cards { display: flex; flex-wrap: wrap; gap: 12px; }\n.card { flex: 1; }', '<div class="cards"><div class="card">1</div><div class="card">2</div><div class="card">3</div></div>')),
        W('Кнопка `.up` «прилипает» к правому нижнему углу окна: `position: fixed`, `right: 20px`, `bottom: 20px`.', html('<button class="up">↑</button>'),
          [{ sel: '.up', css: { position: '^fixed$', right: '^20px$', bottom: '^20px$' }, msg: '.up: position fixed; right 20px; bottom 20px.' }],
          page('.up { position: fixed; right: 20px; bottom: 20px; }', '<button class="up">↑</button>'), null, { lvl: 3 }),
        C('Относительно чего позиционируется элемент с position: absolute?', ['Ближайшего предка с position не static', 'Всегда окна браузера', 'Своего места в потоке', 'Ни относительно чего'])
      ]
    },

    '10-12': {
      hero: '📱',
      story: 'Больше половины посетителей заходят на сайты с телефона. Сайт, который на телефоне нужно увеличивать пальцами, теряет пользователей. **Адаптивная вёрстка** делает так, чтобы одна страница хорошо выглядела на любом экране.',
      intro: '**Подход mobile first:** сначала стили для телефона, потом `@media (min-width: …)` для больших экранов.\n**Медиазапросы:** `@media (max-width: 600px) { … }` — правила только для узких экранов.\n**Гибкие размеры:** `%`, `vw`, `rem`, `max-width: 100%` у картинок.\nОбязательно `<meta name="viewport" content="width=device-width, initial-scale=1">`.\nТочки перелома: ~600px (телефон), ~900px (планшет), ~1200px (компьютер).',
      steps: [
        { pic: '📱', title: 'Колонки → столбик', text: 'Сузь окно просмотра (или посмотри на телефоне): на узком экране колонки встают друг под друга.', lang: 'html', code: '<style>\n  .row { display: flex; gap: 10px; }\n  .col { flex: 1; background: #e0e7ff; padding: 10px; }\n  @media (max-width: 500px) {\n    .row { flex-direction: column; }\n  }\n</style>\n<div class="row"><div class="col">Колонка 1</div><div class="col">Колонка 2</div><div class="col">Колонка 3</div></div>' },
        { pic: '📏', title: 'Точки перелома', text: 'Какой макет при какой ширине.', code: 'for w in [360, 768, 1024, 1440]:\n    layout = "1 колонка" if w < 600 else "2 колонки" if w < 1000 else "3 колонки"\n    print(f"{w:>5}px → {layout}")' }
      ],
      mistakes: [
        { lang: 'css', bad: 'img { width: 1200px; }', good: 'img { max-width: 100%; height: auto; }', why: 'Картинка фиксированной ширины вылезает за экран телефона и даёт горизонтальную прокрутку.' }
      ],
      skills: ['Пишу медиазапросы', 'Делаю гибкие картинки и колонки', 'Проверяю сайт на разных ширинах'],
      tasks: [
        C('Что значит @media (max-width: 600px)?', ['Правила только для экранов не шире 600px', 'Для экранов шире 600px', 'Для печати', 'Для всех экранов']),
        W('Колонки `.row` в ряд (flex), а на экранах до 600px — столбиком (`flex-direction: column`).', page('.row { display: flex; }', '<div class="row"><div>1</div><div>2</div></div>'),
          [{ sel: '.row', width: 900, css: { flexDirection: '^row$' }, msg: 'На широком экране — в ряд.' }, { sel: '.row', width: 400, css: { flexDirection: '^column$' }, msg: 'На узком (400px) — столбиком: нужен @media (max-width: 600px).' }],
          page('.row { display: flex; }\n@media (max-width: 600px) {\n  .row { flex-direction: column; }\n}', '<div class="row"><div>1</div><div>2</div></div>'), [['@media', 'Нужен медиазапрос.']]),
        W('Картинки не шире контейнера: `img { max-width: 100%; }`.', html('<img src="photo.jpg" alt="Фото">'),
          [{ sel: 'img', css: { maxWidth: '^100%$' }, msg: 'Нужно max-width: 100% у img.' }],
          page('img { max-width: 100%; height: auto; }', '<img src="photo.jpg" alt="Фото">')),
        W('Заголовок `h1`: 40px на широком экране и 24px на экранах до 600px.', html('<h1>Сайт</h1>'),
          [{ sel: 'h1', width: 900, css: { fontSize: '^40px$' }, msg: 'На широком экране h1 — 40px.' }, { sel: 'h1', width: 400, css: { fontSize: '^24px$' }, msg: 'На узком — 24px.' }],
          page('h1 { font-size: 40px; }\n@media (max-width: 600px) {\n  h1 { font-size: 24px; }\n}', '<h1>Сайт</h1>'), null, { lvl: 3 }),
        C('Без какого тега адаптивная вёрстка не заработает на телефоне?', ['<meta name="viewport" …>', '<title>', '<footer>', '<link rel="icon">'])
      ]
    },

    // ================================================================ 11 класс
    '11-1': {
      hero: '🧳',
      story: 'Последний учебный год! В нём ты сделаешь настоящие веб-приложения: интерактивные страницы на JavaScript, сайты на Python и Flask, итоговый проект для портфолио. Начинаем с техники безопасности и «разминки»: вспоминаем HTML и CSS и учимся правильно организовывать проект.',
      intro: '**Техника безопасности** — как в 10 классе: провода, жидкости, осанка, перерывы для глаз.\n**Структура веб-проекта:** `index.html`, папки `css/` (style.css), `js/` (script.js), `img/`. Подключение: `<link rel="stylesheet" href="css/style.css">` в head, `<script src="js/script.js" defer></script>`.\n**Повторяем:** семантические теги, селекторы, блочная модель, Flexbox, медиазапросы.',
      steps: [
        { pic: '🗂', title: 'Структура проекта', text: 'Стандартная организация файлов.', lang: 'text', code: 'my-project/\n├── index.html\n├── css/\n│   └── style.css\n├── js/\n│   └── script.js\n└── img/\n    └── logo.png' },
        { pic: '🧩', title: 'HTML + CSS + JS', text: 'Три слоя страницы. Нажми кнопку.', lang: 'html', code: '<style>\n  .card { padding: 16px; border-radius: 12px; background: #eef2ff; display: flex; gap: 10px; align-items: center; }\n</style>\n<div class="card">\n  <span id="msg">Привет!</span>\n  <button onclick="document.getElementById(\'msg\').textContent = \'Привет из JavaScript! 👋\'">Нажми</button>\n</div>' }
      ],
      mistakes: [
        { lang: 'html', bad: '<head>\n  <script src="js/script.js"></script>\n</head>  <!-- скрипт ищет элементы, которых ещё нет -->', good: '<head>\n  <script src="js/script.js" defer></script>\n</head>', why: 'Без defer скрипт выполняется до загрузки страницы и не находит элементы. defer откладывает его до готовности HTML.' }
      ],
      skills: ['Соблюдаю технику безопасности', 'Организую файлы веб-проекта', 'Подключаю CSS и JS правильно'],
      tasks: [
        M('Соедини файл и что в нём.', [['index.html', 'структура и содержание'], ['style.css', 'оформление'], ['script.js', 'поведение'], ['img/', 'изображения']]),
        C('Зачем атрибут defer у тега script?', ['Скрипт выполнится после загрузки HTML', 'Скрипт ускорится', 'Скрипт отключится', 'Для красоты']),
        W('Каркас: `header` с `h1`, `main` с карточкой `.card` (flex, `gap: 10px`) и `footer`.', BLANK,
          [{ sel: 'header h1', msg: 'В header нужен h1.' }, { sel: 'main .card', css: { display: '^flex$', columnGap: '^10px$' }, msg: 'В main — .card с display flex и gap 10px.' }, { sel: 'footer', msg: 'Нужен footer.' }],
          page('.card { display: flex; gap: 10px; }', '<header><h1>Проект</h1></header>\n<main><div class="card"><span>A</span><span>B</span></div></main>\n<footer>2027</footer>')),
        C('Какой путь к стилю правильный для структуры выше?', ['css/style.css', 'style.css/css', 'C:\\css\\style.css', '/css style']),
        R('Расставь слои веб-страницы от «скелета» к «поведению».', ['HTML — структура', 'CSS — оформление', 'JavaScript — поведение'])
      ]
    },

    '11-2': {
      hero: '⚡',
      story: 'JavaScript — единственный язык, который понимает каждый браузер в мире. Кнопки, анимации, формы, игры, Google Docs и YouTube — всё это JS. Сегодня — первые шаги: переменные и типы данных.\n*Задания-функции проверяются в отдельном потоке браузера — бесконечный цикл не «повесит» страницу.*',
      intro: '**Переменные:** `let x = 5;` (можно менять), `const PI = 3.14;` (нельзя переприсвоить). `var` — устаревший.\n**Типы:** number, string (`"текст"`, `\'текст\'`, `` `шаблон ${x}` ``), boolean, null, undefined, object, array.\n`typeof x` — тип. Вывод для отладки: `console.log(x)`.\nПреобразования: `Number("5")`, `String(5)`, `parseInt("12px")`. Ловушки: `"5" + 3 = "53"`, `"5" - 3 = 2`.',
      steps: [
        { pic: '📦', title: 'let, const и типы', text: 'Запусти — увидишь вывод console.log.', lang: 'js', code: 'let score = 0;\nscore += 10;\nconst name = "Айгерим";\nconsole.log(name, score);\nconsole.log(typeof name, typeof score, typeof true, typeof undefined);' },
        { pic: '🪤', title: 'Ловушки типов', text: '+ со строкой склеивает, − переводит в число.', lang: 'js', code: 'console.log("5" + 3);\nconsole.log("5" - 3);\nconsole.log(Number("5") + 3);\nconsole.log(`Итого: ${2 + 2} сом`);' }
      ],
      mistakes: [
        { lang: 'js', bad: 'const total = 0;\ntotal = total + 5;  // TypeError', good: 'let total = 0;\ntotal = total + 5;', why: 'const нельзя переприсвоить. Для значений, которые меняются, — let.' }
      ],
      skills: ['Объявляю переменные let и const', 'Различаю типы данных JS', 'Понимаю преобразования типов'],
      tasks: [
        JO('console.log(typeof "5", typeof 5)', 'string number'),
        JO('console.log("2" + 2, "2" * 2)', '22 4'),
        JO('let a = 10;\na += 5;\nconsole.log(a)', '15'),
        C('Чем let отличается от const?', ['Значение let можно менять, const — нельзя переприсвоить', 'const быстрее', 'let — только для строк', 'Ничем']),
        J('Напиши функцию `toNumber(s)`, которая переводит строку в число (например, "42" → 42).', 'function toNumber(s) {\n  \n}', [{ expr: 'toNumber("42")', val: 42 }, { expr: 'toNumber("3.5")', val: 3.5 }], 'function toNumber(s) {\n  return Number(s);\n}', { hints: ['`return Number(s);`'] }),
        J('Напиши функцию `greet(name)`, возвращающую строку «Привет, имя!» через шаблонную строку.', 'function greet(name) {\n  \n}', [{ expr: 'greet("Ош")', val: 'Привет, Ош!' }, { expr: 'greet("Нурай")', val: 'Привет, Нурай!' }], 'function greet(name) {\n  return `Привет, ${name}!`;\n}', { hints: ['Шаблон: `` `Привет, ${name}!` ``'] })
      ]
    },

    '11-3': {
      hero: '🔀',
      story: 'Игра решает: попал или промах? Магазин: давать ли скидку? Форма: правильно ли заполнена? Условия и циклы в JavaScript похожи на Python, но со своим синтаксисом — фигурными скобками и точками с запятой.',
      intro: '**Условия:** `if (x > 0) { … } else if (…) { … } else { … }`. Сравнение: `===` (строгое, используй его!), `!==`, `>`, `<`. Логика: `&&` (и), `||` (или), `!` (не). Тернарный: `x > 0 ? "плюс" : "минус"`.\n**Циклы:** `for (let i = 0; i < 5; i++) { … }`, `while (условие) { … }`, `for (const x of массив) { … }`. `break`, `continue`.',
      steps: [
        { pic: '🔀', title: 'Условия', text: 'Оценка по баллам.', lang: 'js', code: 'function grade(score) {\n  if (score >= 90) return 5;\n  else if (score >= 75) return 4;\n  else if (score >= 50) return 3;\n  return 2;\n}\nfor (const s of [95, 80, 51, 20]) console.log(s, "→", grade(s));' },
        { pic: '🔁', title: 'Циклы', text: 'Таблица умножения на 7 и сумма чётных.', lang: 'js', code: 'for (let i = 1; i <= 5; i++) console.log(`7 × ${i} = ${7 * i}`);\nlet s = 0;\nfor (let i = 2; i <= 10; i += 2) s += i;\nconsole.log("Сумма чётных:", s);' }
      ],
      mistakes: [
        { lang: 'js', bad: 'if (age = 18) { console.log("взрослый"); }', good: 'if (age === 18) { console.log("взрослый"); }', why: '`=` — присваивание: условие всегда истинно и портит переменную. Сравнение — `===`.' },
        { lang: 'js', bad: 'console.log(0 == "", null == undefined)', good: 'console.log(0 === "", null === undefined)', why: '`==` приводит типы и даёт странные совпадения. Используй строгое `===`.' }
      ],
      skills: ['Пишу условия if/else и тернарный оператор', 'Использую циклы for, while, for…of', 'Сравниваю строго ==='],
      tasks: [
        JO('console.log(5 === "5", 5 == "5")', 'false true'),
        JO('let s = 0;\nfor (let i = 1; i <= 4; i++) s += i;\nconsole.log(s)', '10'),
        JO('console.log(true && false || true)', 'true'),
        J('Функция `fizzbuzz(n)`: "FizzBuzz", если делится на 15; "Fizz" — на 3; "Buzz" — на 5; иначе число строкой.', 'function fizzbuzz(n) {\n  \n}', [{ expr: 'fizzbuzz(15)', val: 'FizzBuzz' }, { expr: 'fizzbuzz(9)', val: 'Fizz' }, { expr: 'fizzbuzz(10)', val: 'Buzz' }, { expr: 'fizzbuzz(7)', val: '7' }],
          'function fizzbuzz(n) {\n  if (n % 15 === 0) return "FizzBuzz";\n  if (n % 3 === 0) return "Fizz";\n  if (n % 5 === 0) return "Buzz";\n  return String(n);\n}', { hints: ['Сначала проверь 15, потом 3 и 5.'] }),
        J('Функция `sumTo(n)` — сумма чисел от 1 до n циклом.', 'function sumTo(n) {\n  \n}', [{ expr: 'sumTo(100)', val: 5050 }, { expr: 'sumTo(1)', val: 1 }, { expr: 'sumTo(0)', val: 0 }],
          'function sumTo(n) {\n  let s = 0;\n  for (let i = 1; i <= n; i++) s += i;\n  return s;\n}', { hints: ['`for (let i = 1; i <= n; i++) s += i;`'] }),
        J('Функция `isPrime(n)` — true для простых чисел.', 'function isPrime(n) {\n  \n}', [{ expr: 'isPrime(7)', val: true }, { expr: 'isPrime(9)', val: false }, { expr: 'isPrime(1)', val: false }, { expr: 'isPrime(2)', val: true }],
          'function isPrime(n) {\n  if (n < 2) return false;\n  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;\n  return true;\n}', { lvl: 3, hints: ['Проверяй делители до √n: `d * d <= n`.'] })
      ]
    },

    '11-4': {
      hero: '🧰',
      story: 'Функции — инструменты, массивы — контейнеры. В JavaScript у массивов есть суперсилы: `map`, `filter`, `reduce` — одной строкой преобразовать, отфильтровать и посчитать. На них построена обработка данных в любом веб-приложении.',
      intro: '**Функции:** `function f(a, b) { return a + b; }`, стрелочные `const f = (a, b) => a + b;`, параметры по умолчанию `(x = 1)`.\n**Массивы:** `[3, 1, 2]`, `a.length`, `a[0]`, `a.push(x)`, `a.pop()`, `a.includes(x)`, `a.indexOf(x)`, `a.join(", ")`, `a.slice(1, 3)`, `a.sort((x, y) => x - y)`.\n**Методы высшего порядка:** `a.map(x => x * 2)`, `a.filter(x => x > 0)`, `a.reduce((s, x) => s + x, 0)`, `a.forEach(…)`, `a.find(…)`.',
      steps: [
        { pic: '🧰', title: 'map, filter, reduce', text: 'Цены → со скидкой → только дешевле 100 → сумма.', lang: 'js', code: 'const prices = [120, 45, 80, 200, 30];\nconst sale = prices.map(p => p * 0.9);\nconst cheap = sale.filter(p => p < 100);\nconst total = cheap.reduce((s, p) => s + p, 0);\nconsole.log(sale);\nconsole.log(cheap);\nconsole.log("Итого:", total);' },
        { pic: '🔢', title: 'Сортировка чисел', text: 'Без функции сравнения sort сортирует как строки!', lang: 'js', code: 'const a = [10, 9, 100, 1];\nconsole.log([...a].sort());\nconsole.log([...a].sort((x, y) => x - y));' }
      ],
      mistakes: [
        { lang: 'js', bad: '[10, 9, 100, 1].sort()  // [1, 10, 100, 9]', good: '[10, 9, 100, 1].sort((a, b) => a - b)  // [1, 9, 10, 100]', why: 'По умолчанию sort сравнивает строки: «100» < «9». Для чисел передай функцию сравнения.' }
      ],
      skills: ['Пишу обычные и стрелочные функции', 'Работаю с массивами и их методами', 'Использую map, filter, reduce'],
      tasks: [
        JO('console.log([1, 2, 3].map(x => x * 10))', '[10,20,30]'),
        JO('console.log([5, 12, 8].filter(x => x > 6).length)', '2'),
        JO('console.log([1, 2, 3, 4].reduce((s, x) => s + x, 0))', '10'),
        J('Функция `average(a)` — среднее значение массива (для пустого — 0).', 'function average(a) {\n  \n}', [{ expr: 'average([2, 4, 6])', val: 4 }, { expr: 'average([])', val: 0 }, { expr: 'average([5])', val: 5 }],
          'function average(a) {\n  if (a.length === 0) return 0;\n  return a.reduce((s, x) => s + x, 0) / a.length;\n}', { hints: ['`reduce` для суммы, делим на `length`.'] }),
        J('Функция `evens(a)` возвращает новый массив только из чётных чисел.', 'function evens(a) {\n  \n}', [{ expr: 'evens([1, 2, 3, 4])', val: [2, 4] }, { expr: 'evens([1, 3])', val: [] }],
          'function evens(a) {\n  return a.filter(x => x % 2 === 0);\n}', { hints: ['`a.filter(x => x % 2 === 0)`'] }),
        J('Функция `topN(a, n)` — n наибольших чисел по убыванию (исходный массив не менять).', 'function topN(a, n) {\n  \n}', [{ expr: 'topN([5, 1, 9, 3, 7], 3)', val: [9, 7, 5] }, { expr: 'topN([2], 1)', val: [2] }],
          'function topN(a, n) {\n  return [...a].sort((x, y) => y - x).slice(0, n);\n}', { lvl: 3, hints: ['Копия `[...a]`, сортировка по убыванию `(x, y) => y - x`, `slice(0, n)`.'] })
      ]
    },

    '11-5': {
      hero: '🌳',
      story: 'Страница в браузере — это дерево объектов: html → body → div → p → текст. Это **DOM** (Document Object Model). JavaScript может найти любой элемент дерева и изменить его: текст, стиль, классы — и страница сразу меняется.',
      intro: '**Поиск:** `document.getElementById("id")`, `document.querySelector(".card")` (первый), `document.querySelectorAll("li")` (все).\n**Изменение:** `el.textContent = "…"` (безопасно), `el.innerHTML` (осторожно — только свой HTML), `el.style.color = "red"`, `el.classList.add/remove/toggle("active")`, `el.setAttribute("src", …)`.\n**Создание:** `const li = document.createElement("li"); li.textContent = "…"; ul.append(li);`, удаление `el.remove()`.',
      steps: [
        { pic: '🌳', title: 'Меняем страницу из JS', text: 'Скрипт находит элементы и меняет их.', lang: 'html', code: '<h2 id="title">Старый заголовок</h2>\n<ul id="list"></ul>\n<script>\n  document.getElementById("title").textContent = "Новый заголовок ✨";\n  const list = document.getElementById("list");\n  for (const fruit of ["яблоко", "урюк", "дыня"]) {\n    const li = document.createElement("li");\n    li.textContent = fruit;\n    list.append(li);\n  }\n  document.querySelector("h2").style.color = "teal";\n</script>' },
        { pic: '🎨', title: 'Классы вместо стилей', text: 'classList.toggle включает и выключает класс — удобно для тем, подсветки, меню.', lang: 'html', code: '<style>.hot { background: #fee2e2; font-weight: bold; }</style>\n<p class="item">Чай</p><p class="item">Плов</p><p class="item">Самса</p>\n<script>\n  const items = document.querySelectorAll(".item");\n  items.forEach((p, i) => { if (i % 2 === 1) p.classList.add("hot"); });\n  items[0].remove();\n  console.log("Осталось:", document.querySelectorAll(".item").length);\n</script>' }
      ],
      mistakes: [
        { lang: 'js', bad: 'comment.innerHTML = userText;', good: 'comment.textContent = userText;', why: 'innerHTML выполнит HTML-код из ввода пользователя (атака XSS). Для текста пользователя — textContent.' }
      ],
      skills: ['Нахожу элементы getElementById и querySelector', 'Меняю текст, стили и классы', 'Создаю и удаляю элементы'],
      tasks: [
        M('Соедини метод и действие.', [['`querySelector(".card")`', 'первый элемент с классом card'], ['`querySelectorAll("li")`', 'все пункты списков'], ['`classList.toggle("dark")`', 'включить/выключить класс'], ['`createElement("p")`', 'создать новый абзац']]),
        W('Скрипт: найди `#title` и замени его текст на «Привет, DOM!».', withJs('<h1 id="title">…</h1>', '// твой код здесь'),
          [{ sel: '#title', text: '^Привет, DOM!$', msg: 'Текст #title должен стать «Привет, DOM!».' }],
          withJs('<h1 id="title">…</h1>', 'document.getElementById("title").textContent = "Привет, DOM!";'), [['getElementById|querySelector', 'Найди элемент через getElementById или querySelector.']]),
        W('Скрипт: добавь в список `#list` три пункта `li`: «Ош», «Бишкек», «Нарын».', withJs('<ul id="list"></ul>', '// твой код здесь'),
          [{ sel: '#list li:nth-child(3)', text: 'Нарын', msg: 'В #list должно быть 3 пункта, третий — «Нарын».' }],
          withJs('<ul id="list"></ul>', 'const list = document.getElementById("list");\nfor (const c of ["Ош", "Бишкек", "Нарын"]) {\n  const li = document.createElement("li");\n  li.textContent = c;\n  list.append(li);\n}'), [['createElement', 'Создай элементы через createElement.']]),
        W('Скрипт: всем элементам `.price` добавь класс `sale` (через querySelectorAll и classList).', withJs('<p class="price">100</p><p class="price">200</p>', '// твой код здесь'),
          [{ sel: '.price:nth-of-type(2).sale', msg: 'У обоих .price должен появиться класс sale.' }],
          withJs('<p class="price">100</p><p class="price">200</p>', 'document.querySelectorAll(".price").forEach(p => p.classList.add("sale"));'), [['querySelectorAll', 'Используй querySelectorAll.']], { lvl: 3 }),
        C('Почему для текста пользователя используют textContent, а не innerHTML?', ['innerHTML выполнит чужой HTML/скрипт — уязвимость XSS', 'textContent быстрее печатает', 'innerHTML не работает', 'Нет разницы'])
      ]
    },

    '11-6': {
      hero: '👆',
      story: 'Клик по кнопке, ввод в поле, отправка формы, нажатие клавиши — это **события**. Интерактивная страница «слушает» события и реагирует: счётчик лайков, живой поиск, проверка пароля при вводе.',
      intro: '`el.addEventListener("click", () => { … })` — подписаться на событие.\n**События:** `click`, `input` (каждое изменение поля), `change`, `submit` (отправка формы — `e.preventDefault()`, чтобы страница не перезагрузилась), `keydown`, `mouseover`.\nОбъект события `e`: `e.target` — где произошло, `e.key` — какая клавиша.\nЗначение поля: `input.value`.',
      steps: [
        { pic: '❤️', title: 'Счётчик лайков', text: 'Нажимай на кнопку.', lang: 'html', code: '<button id="like">❤️ <span id="n">0</span></button>\n<script>\n  let n = 0;\n  document.getElementById("like").addEventListener("click", () => {\n    n++;\n    document.getElementById("n").textContent = n;\n  });\n</script>' },
        { pic: '⌨️', title: 'Живой ввод', text: 'Текст появляется при вводе — событие input.', lang: 'html', code: '<input id="name" placeholder="Имя">\n<p id="hello">Привет!</p>\n<script>\n  document.getElementById("name").addEventListener("input", e => {\n    document.getElementById("hello").textContent = "Привет, " + e.target.value + "!";\n  });\n</script>' }
      ],
      mistakes: [
        { lang: 'js', bad: 'btn.addEventListener("click", show());', good: 'btn.addEventListener("click", show);', why: 'С `show()` функция выполнится сразу, а не по клику. Передавай саму функцию — без скобок.' }
      ],
      skills: ['Подписываюсь на события addEventListener', 'Читаю значение полей в обработчике', 'Отменяю перезагрузку формы preventDefault'],
      tasks: [
        M('Соедини событие и когда оно происходит.', [['click', 'нажатие мышью'], ['input', 'каждое изменение текста в поле'], ['submit', 'отправка формы'], ['keydown', 'нажатие клавиши']]),
        W('Кнопка `#btn` и счётчик `#count` («0»): каждый клик увеличивает число на 1.', withJs('<button id="btn">+1</button>\n<span id="count">0</span>', '// твой код здесь'),
          [{ sel: '#count', do: [['click', '#btn'], ['click', '#btn'], ['click', '#btn']], text: '^3$', msg: 'После трёх кликов в #count должно быть 3.' }],
          withJs('<button id="btn">+1</button>\n<span id="count">0</span>', 'let n = 0;\ndocument.getElementById("btn").addEventListener("click", () => {\n  n++;\n  document.getElementById("count").textContent = n;\n});'), [['addEventListener', 'Используй addEventListener.']]),
        W('Поле `#a`, поле `#b`, кнопка `#sum` и результат `#out`: по клику в #out — сумма чисел.', withJs('<input id="a"> + <input id="b">\n<button id="sum">=</button>\n<span id="out"></span>', '// твой код здесь'),
          [{ sel: '#out', do: [['fill', '#a', '2'], ['fill', '#b', '3'], ['click', '#sum']], text: '^5$', msg: 'Для 2 и 3 в #out должно быть 5.' }],
          withJs('<input id="a"> + <input id="b">\n<button id="sum">=</button>\n<span id="out"></span>', 'document.getElementById("sum").addEventListener("click", () => {\n  const a = Number(document.getElementById("a").value);\n  const b = Number(document.getElementById("b").value);\n  document.getElementById("out").textContent = a + b;\n});'), null, { hints: ['Значения полей — строки: переведи `Number(...)`.'] }),
        W('Живой счётчик символов: при вводе в `#text` в `#len` показывается длина текста.', withJs('<textarea id="text"></textarea>\n<span id="len">0</span>', '// твой код здесь'),
          [{ sel: '#len', do: [['fill', '#text', 'Привет']], text: '^6$', msg: 'После ввода «Привет» в #len должно быть 6.' }],
          withJs('<textarea id="text"></textarea>\n<span id="len">0</span>', 'document.getElementById("text").addEventListener("input", e => {\n  document.getElementById("len").textContent = e.target.value.length;\n});'), [['input', 'Слушай событие input.']], { lvl: 3 }),
        C('Зачем в обработчике submit писать e.preventDefault()?', ['Чтобы страница не перезагрузилась', 'Чтобы отправить форму', 'Чтобы очистить поля', 'Для ускорения'])
      ]
    },

    '11-7': {
      hero: '🧮',
      story: 'Практическая работа: интерактивная страница — калькулятор или онлайн-тест. Всё, что изучили: HTML-разметка, CSS-оформление, JavaScript с событиями и DOM. Готовая страница — первый настоящий веб-продукт в портфолио.',
      intro: 'Вариант 1 — **калькулятор**: два поля, кнопки +, −, ×, ÷, результат, защита от деления на ноль и пустых полей.\nВариант 2 — **тест**: 5 вопросов с вариантами (radio), кнопка «Проверить», результат и подсветка верных ответов.',
      criteria: ['**5** — работает без ошибок, проверка ввода, аккуратный CSS, код разделён на функции', '**4** — работает, но нет проверки ввода или CSS', '**3** — базовая функциональность', 'Сдать папку проекта.'],
      steps: [
        { pic: '🧮', title: 'Калькулятор', text: 'Попробуй разделить на ноль.', lang: 'html', code: '<input id="a" type="number"> <input id="b" type="number">\n<div><button data-op="+">+</button><button data-op="-">−</button><button data-op="*">×</button><button data-op="/">÷</button></div>\n<p id="res">Результат</p>\n<script>\n  function calc(a, b, op) {\n    if (op === "/" && b === 0) return "Делить на ноль нельзя";\n    return { "+": a + b, "-": a - b, "*": a * b, "/": a / b }[op];\n  }\n  document.querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {\n    const a = Number(document.getElementById("a").value);\n    const b = Number(document.getElementById("b").value);\n    document.getElementById("res").textContent = calc(a, b, btn.dataset.op);\n  }));\n</script>' },
        { pic: '📝', title: 'Мини-тест', text: 'Выбери ответы и нажми «Проверить».', lang: 'html', code: '<p>2 + 2 = ? <label><input type="radio" name="q1" value="4">4</label> <label><input type="radio" name="q1" value="5">5</label></p>\n<p>Столица Кыргызстана? <label><input type="radio" name="q2" value="Бишкек">Бишкек</label> <label><input type="radio" name="q2" value="Ош">Ош</label></p>\n<button id="check">Проверить</button> <b id="res"></b>\n<script>\n  const right = { q1: "4", q2: "Бишкек" };\n  document.getElementById("check").addEventListener("click", () => {\n    let ok = 0;\n    for (const q in right) {\n      const sel = document.querySelector(`input[name="${q}"]:checked`);\n      if (sel && sel.value === right[q]) ok++;\n    }\n    document.getElementById("res").textContent = ok + " из 2";\n  });\n</script>' }
      ],
      mistakes: [
        { lang: 'js', bad: 'res.textContent = a / b;  // при b = 0 → Infinity', good: 'res.textContent = b === 0 ? "Делить на ноль нельзя" : a / b;', why: 'В JS деление на ноль не вызывает ошибку, а даёт Infinity. Проверяй сам.' }
      ],
      skills: ['Собираю интерактивную страницу из HTML, CSS и JS', 'Разделяю логику на функции', 'Проверяю ввод пользователя'],
      tasks: [
        J('Функция `calc(a, b, op)` для +, -, *, /; при делении на 0 возвращает "ошибка".', 'function calc(a, b, op) {\n  \n}', [{ expr: 'calc(2, 3, "+")', val: 5 }, { expr: 'calc(7, 2, "-")', val: 5 }, { expr: 'calc(4, 5, "*")', val: 20 }, { expr: 'calc(9, 3, "/")', val: 3 }, { expr: 'calc(1, 0, "/")', val: 'ошибка' }],
          'function calc(a, b, op) {\n  if (op === "/" && b === 0) return "ошибка";\n  if (op === "+") return a + b;\n  if (op === "-") return a - b;\n  if (op === "*") return a * b;\n  return a / b;\n}', { hints: ['Сначала проверь деление на ноль.'] }),
        W('Калькулятор на странице: поля `#a`, `#b`, кнопка `#mul` и `#res` — произведение по клику.', withJs('<input id="a"> <input id="b"> <button id="mul">×</button> <span id="res"></span>', '// твой код здесь'),
          [{ sel: '#res', do: [['fill', '#a', '6'], ['fill', '#b', '7'], ['click', '#mul']], text: '^42$', msg: 'Для 6 и 7 в #res должно быть 42.' }],
          withJs('<input id="a"> <input id="b"> <button id="mul">×</button> <span id="res"></span>', 'document.getElementById("mul").addEventListener("click", () => {\n  const a = Number(document.getElementById("a").value);\n  const b = Number(document.getElementById("b").value);\n  document.getElementById("res").textContent = a * b;\n});')),
        J('Функция `score(answers, correct)` — сколько ответов совпало с правильными (массивы одинаковой длины).', 'function score(answers, correct) {\n  \n}', [{ expr: 'score(["a", "b", "c"], ["a", "c", "c"])', val: 2 }, { expr: 'score([], [])', val: 0 }],
          'function score(answers, correct) {\n  return answers.filter((x, i) => x === correct[i]).length;\n}', { hints: ['`filter((x, i) => x === correct[i])`'] }),
        W('Тест: после клика по `#check` в `#result` — «3 из 3», если в полях `#q1`, `#q2`, `#q3` введено 4, 9, 16 (ответы на 2², 3², 4²).', withJs('<input id="q1"> <input id="q2"> <input id="q3">\n<button id="check">Проверить</button>\n<p id="result"></p>', '// твой код здесь'),
          [{ sel: '#result', do: [['fill', '#q1', '4'], ['fill', '#q2', '9'], ['fill', '#q3', '16'], ['click', '#check']], text: '3 из 3', msg: 'При верных ответах в #result — «3 из 3».' }],
          withJs('<input id="q1"> <input id="q2"> <input id="q3">\n<button id="check">Проверить</button>\n<p id="result"></p>', 'const correct = ["4", "9", "16"];\ndocument.getElementById("check").addEventListener("click", () => {\n  const got = ["q1", "q2", "q3"].map(id => document.getElementById(id).value.trim());\n  const ok = got.filter((x, i) => x === correct[i]).length;\n  document.getElementById("result").textContent = ok + " из 3";\n});'), null, { lvl: 3 }),
        C('Что вернёт 1 / 0 в JavaScript?', ['Infinity', 'Ошибку', '0', 'NaN'])
      ]
    },

    '11-8': control([2, 3, 4, 5, 6], 'Контрольная работа за I четверть: JavaScript — переменные и типы, условия и циклы, функции и массивы, DOM и события.', 7),

    '11-9': {
      hero: '🛂',
      story: 'Регистрация: «пароль слишком короткий», «e-mail введён неверно», «пароли не совпадают». Хорошая форма объясняет ошибку **сразу** и понятно. Проверка в браузере экономит время пользователя, а проверка на сервере защищает от злоумышленников.',
      intro: '**HTML-проверка:** `required`, `type="email"`, `minlength`, `maxlength`, `min`, `max`, `pattern`.\n**JS-проверка:** в обработчике `submit`: `e.preventDefault()`, проверяем поля, показываем ошибки рядом с полями.\n**Регулярные выражения:** `/^\\S+@\\S+\\.\\S+$/.test(email)`, `/\\d/.test(pass)` — есть цифра.\n⚠️ Проверку в браузере можно обойти — на сервере проверять обязательно ещё раз.',
      steps: [
        { pic: '🛂', title: 'Проверка формы', text: 'Отправь форму с ошибками и без.', lang: 'html', code: '<form id="f">\n  <input id="email" placeholder="email"> <small id="e1" style="color:red"></small><br>\n  <input id="pass" type="password" placeholder="пароль"> <small id="e2" style="color:red"></small><br>\n  <button>Регистрация</button>\n</form>\n<p id="ok"></p>\n<script>\n  document.getElementById("f").addEventListener("submit", e => {\n    e.preventDefault();\n    const email = document.getElementById("email").value;\n    const pass = document.getElementById("pass").value;\n    const errEmail = /^\\S+@\\S+\\.\\S+$/.test(email) ? "" : "Неверный e-mail";\n    const errPass = pass.length >= 8 && /\\d/.test(pass) ? "" : "Минимум 8 символов и цифра";\n    document.getElementById("e1").textContent = errEmail;\n    document.getElementById("e2").textContent = errPass;\n    document.getElementById("ok").textContent = !errEmail && !errPass ? "Готово ✅" : "";\n  });\n</script>' },
        { pic: '🔍', title: 'Регулярные выражения', text: 'Короткие шаблоны для проверки строк.', lang: 'js', code: 'const tests = ["aigul@gmail.com", "aigul.gmail.com", "a@b.kg"];\nfor (const s of tests) console.log(s, /^\\S+@\\S+\\.\\S+$/.test(s));\nconsole.log("есть цифра:", /\\d/.test("pass1"));\nconsole.log("телефон:", /^\\+996\\d{9}$/.test("+996555123456"));' }
      ],
      mistakes: [
        { lang: 'text', bad: 'Проверять данные только в браузере', good: 'Проверять в браузере (удобство) и на сервере (безопасность)', why: 'Злоумышленник может отправить запрос в обход страницы. Сервер должен проверять всё сам.' }
      ],
      skills: ['Использую HTML-атрибуты проверки', 'Проверяю поля в обработчике submit', 'Применяю регулярные выражения'],
      tasks: [
        J('Функция `isEmail(s)`: есть одна «@», до неё и после неё есть символы, после «@» есть точка не в конце.', 'function isEmail(s) {\n  \n}', [{ expr: 'isEmail("aigul@gmail.com")', val: true }, { expr: 'isEmail("aigul.gmail.com")', val: false }, { expr: 'isEmail("@mail.ru")', val: false }, { expr: 'isEmail("a@b.")', val: false }],
          'function isEmail(s) {\n  return /^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(s);\n}', { hints: ['Регулярное выражение: `/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/`'] }),
        J('Функция `passwordErrors(p)` возвращает массив ошибок: "короткий" (меньше 8), "нет цифры", "нет буквы" (латинской или русской).', 'function passwordErrors(p) {\n  \n}', [{ expr: 'passwordErrors("abc")', val: ['короткий', 'нет цифры'] }, { expr: 'passwordErrors("abcdefg1")', val: [] }, { expr: 'passwordErrors("12345678")', val: ['нет буквы'] }],
          'function passwordErrors(p) {\n  const e = [];\n  if (p.length < 8) e.push("короткий");\n  if (!/\\d/.test(p)) e.push("нет цифры");\n  if (!/[a-zа-яё]/i.test(p)) e.push("нет буквы");\n  return e;\n}', { hints: ['Собирай ошибки в массив по очереди.'] }),
        W('Форма `#f` с полем `#age`: при отправке, если возраст не число от 14 до 18, в `#err` — «Возраст 14–18», иначе пусто. Отправка не перезагружает страницу.', withJs('<form id="f"><input id="age"><button>OK</button></form>\n<p id="err"></p>', '// твой код здесь'),
          [{ sel: '#err', do: [['fill', '#age', '25'], ['submit', '#f']], text: 'Возраст 14–18', msg: 'Для 25 в #err должно быть «Возраст 14–18».' }, { sel: '#err', do: [['fill', '#age', '16'], ['submit', '#f']], text: '^$', msg: 'Для 16 #err должен быть пустым.' }],
          withJs('<form id="f"><input id="age"><button>OK</button></form>\n<p id="err"></p>', 'document.getElementById("f").addEventListener("submit", e => {\n  e.preventDefault();\n  const a = Number(document.getElementById("age").value);\n  document.getElementById("err").textContent = a >= 14 && a <= 18 ? "" : "Возраст 14–18";\n});'), [['preventDefault', 'Отмени перезагрузку: e.preventDefault().']], { lvl: 3 }),
        M('Соедини атрибут HTML и проверку.', [['`required`', 'поле не пустое'], ['`minlength="8"`', 'не короче 8 символов'], ['`type="email"`', 'похоже на e-mail'], ['`max="100"`', 'число не больше 100']]),
        C('Почему проверки в браузере недостаточно?', ['Её можно обойти, отправив запрос напрямую на сервер', 'Браузер медленный', 'Пользователи не любят проверки', 'Достаточно'])
      ]
    },

    '11-10': {
      hero: '💾',
      story: 'Закрыл вкладку — и всё набранное пропало? Чтобы сайт «помнил» настройки, черновики и списки дел даже после перезагрузки, есть **localStorage** — маленькое хранилище в браузере. А чтобы хранить там массивы и объекты, их превращают в текст формата **JSON**.',
      intro: '**localStorage:** `localStorage.setItem("key", "строка")`, `getItem("key")` (null, если нет), `removeItem`, `clear`. Хранит только строки, ~5 МБ, у каждого сайта своё.\n**JSON** — текстовый формат данных: `{"name": "Айгерим", "tasks": ["А", "Б"], "done": true}`.\n`JSON.stringify(obj)` — объект → строка; `JSON.parse(str)` — строка → объект.\nНе храни в localStorage пароли и секреты.',
      steps: [
        { pic: '🔄', title: 'JSON туда и обратно', text: 'Объект → текст → объект.', lang: 'js', code: 'const user = { name: "Айгерим", grade: 11, hobbies: ["код", "шахматы"] };\nconst text = JSON.stringify(user);\nconsole.log(text);\nconst back = JSON.parse(text);\nconsole.log(back.hobbies[1]);' },
        { pic: '💾', title: 'Запоминаем тему', text: 'Выбор сохраняется между перезагрузками (если браузер разрешает хранилище).', lang: 'html', code: '<button id="t">Сменить тему</button>\n<p id="info"></p>\n<script>\n  let dark = false;\n  try { dark = localStorage.getItem("dark") === "1"; } catch (e) {}\n  function show() {\n    document.body.style.background = dark ? "#111" : "#fff";\n    document.body.style.color = dark ? "#eee" : "#111";\n    document.getElementById("info").textContent = dark ? "Тёмная тема" : "Светлая тема";\n  }\n  document.getElementById("t").addEventListener("click", () => {\n    dark = !dark;\n    try { localStorage.setItem("dark", dark ? "1" : "0"); } catch (e) {}\n    show();\n  });\n  show();\n</script>' }
      ],
      mistakes: [
        { lang: 'js', bad: 'localStorage.setItem("tasks", ["А", "Б"]);\n// сохранится строка "А,Б" — массив потерян', good: 'localStorage.setItem("tasks", JSON.stringify(["А", "Б"]));\nconst tasks = JSON.parse(localStorage.getItem("tasks") || "[]");', why: 'localStorage хранит только строки. Массивы и объекты переводи в JSON и обратно.' }
      ],
      skills: ['Сохраняю и читаю данные localStorage', 'Перевожу объекты в JSON и обратно', 'Знаю, что нельзя хранить в браузере'],
      tasks: [
        JO('console.log(JSON.stringify({ a: 1, b: [2, 3] }))', '{"a":1,"b":[2,3]}'),
        JO('console.log(JSON.parse("[1, 2, 3]").length)', '3'),
        J('Функция `saveList(list)` возвращает строку JSON массива, а `loadList(text)` — массив обратно (для пустой строки или null — пустой массив).', 'function saveList(list) {\n  \n}\nfunction loadList(text) {\n  \n}', [{ expr: 'saveList(["А", "Б"])', val: '["А","Б"]' }, { expr: 'loadList(\'["x"]\')', val: ['x'] }, { expr: 'loadList(null)', val: [] }, { expr: 'loadList("")', val: [] }],
          'function saveList(list) {\n  return JSON.stringify(list);\n}\nfunction loadList(text) {\n  return text ? JSON.parse(text) : [];\n}', { hints: ['`JSON.stringify` и `JSON.parse`; пустое → `[]`.'] }),
        J('Функция `addTask(json, title)` получает JSON-строку массива задач `{title, done}`, добавляет новую задачу (done: false) и возвращает новую JSON-строку.', 'function addTask(json, title) {\n  \n}', [{ expr: 'addTask("[]", "Купить хлеб")', val: '[{"title":"Купить хлеб","done":false}]' }, { expr: 'JSON.parse(addTask(\'[{"title":"А","done":true}]\', "Б")).length', val: 2 }],
          'function addTask(json, title) {\n  const list = JSON.parse(json || "[]");\n  list.push({ title, done: false });\n  return JSON.stringify(list);\n}', { lvl: 3, hints: ['parse → push → stringify.'] }),
        C('Что нельзя хранить в localStorage?', ['Пароли и секретные ключи', 'Выбранную тему', 'Черновик комментария', 'Список дел'])
      ]
    },

    '11-11': {
      hero: '✅',
      story: 'Практическая работа: веб-приложение «Список дел» — классика, с которой начинают все фронтенд-разработчики. Добавление, отметка «сделано», удаление, счётчик, сохранение в localStorage. После неё ты сможешь сделать любое приложение-список: покупки, привычки, оценки.',
      intro: '**Архитектура:** массив задач `tasks = [{title, done}]` — «источник правды» → функция `render()` перерисовывает список по массиву → обработчики меняют массив и вызывают `render()` и `save()`.\nСохранение: `localStorage.setItem("tasks", JSON.stringify(tasks))`, загрузка — при старте.',
      criteria: ['**5** — добавление, отметка, удаление, счётчик, сохранение, защита от пустой задачи, аккуратный CSS', '**4** — нет сохранения или удаления', '**3** — только добавление', 'Сдать папку проекта или ссылку GitHub Pages.'],
      steps: [
        { pic: '✅', title: 'Готовый «Список дел»', text: 'Добавляй, отмечай, удаляй.', lang: 'html', code: '<style>.done { text-decoration: line-through; color: #999; } li { cursor: pointer; } button.x { margin-left: 8px; }</style>\n<form id="f"><input id="title" placeholder="Новое дело"><button>Добавить</button></form>\n<ul id="list"></ul>\n<p id="count"></p>\n<script>\n  let tasks = [];\n  try { tasks = JSON.parse(localStorage.getItem("tasks") || "[]"); } catch (e) {}\n  function save() { try { localStorage.setItem("tasks", JSON.stringify(tasks)); } catch (e) {} }\n  function render() {\n    const ul = document.getElementById("list");\n    ul.innerHTML = "";\n    tasks.forEach((t, i) => {\n      const li = document.createElement("li");\n      li.textContent = t.title;\n      if (t.done) li.className = "done";\n      li.addEventListener("click", () => { t.done = !t.done; save(); render(); });\n      const x = document.createElement("button");\n      x.textContent = "✕"; x.className = "x";\n      x.addEventListener("click", e => { e.stopPropagation(); tasks.splice(i, 1); save(); render(); });\n      li.append(x);\n      ul.append(li);\n    });\n    document.getElementById("count").textContent = "Осталось: " + tasks.filter(t => !t.done).length;\n  }\n  document.getElementById("f").addEventListener("submit", e => {\n    e.preventDefault();\n    const input = document.getElementById("title");\n    const title = input.value.trim();\n    if (!title) return;\n    tasks.push({ title, done: false });\n    input.value = "";\n    save(); render();\n  });\n  render();\n</script>' },
        { pic: '🧠', title: 'Логика без страницы', text: 'Сначала проверяем функции с данными, потом подключаем к DOM.', lang: 'js', code: 'let tasks = [];\nconst add = (list, title) => [...list, { title, done: false }];\nconst toggle = (list, i) => list.map((t, k) => (k === i ? { ...t, done: !t.done } : t));\ntasks = add(tasks, "ДЗ по алгебре");\ntasks = add(tasks, "Тренировка");\ntasks = toggle(tasks, 0);\nconsole.log(JSON.stringify(tasks));\nconsole.log("Осталось:", tasks.filter(t => !t.done).length);' }
      ],
      mistakes: [
        { lang: 'js', bad: '// меняем только DOM: li.classList.add("done") — после перезагрузки всё пропало', good: '// меняем массив tasks, затем save() и render()', why: 'Данные — в массиве, DOM — лишь их отображение. Иначе страница и данные расходятся.' }
      ],
      skills: ['Строю приложение по схеме «данные → render»', 'Добавляю, изменяю и удаляю элементы списка', 'Сохраняю состояние в localStorage'],
      tasks: [
        W('Форма `#f` с полем `#title` и список `#list`: при отправке непустая задача добавляется в список как `li`, поле очищается.', withJs('<form id="f"><input id="title"><button>Добавить</button></form>\n<ul id="list"></ul>', '// твой код здесь'),
          [{ sel: '#list li', do: [['fill', '#title', 'Сделать ДЗ'], ['submit', '#f']], text: 'Сделать ДЗ', msg: 'После отправки в #list должен появиться li «Сделать ДЗ».' }],
          withJs('<form id="f"><input id="title"><button>Добавить</button></form>\n<ul id="list"></ul>', 'document.getElementById("f").addEventListener("submit", e => {\n  e.preventDefault();\n  const input = document.getElementById("title");\n  const t = input.value.trim();\n  if (!t) return;\n  const li = document.createElement("li");\n  li.textContent = t;\n  document.getElementById("list").append(li);\n  input.value = "";\n});'), [['preventDefault', 'Отмени перезагрузку формы.']]),
        W('Пустую задачу добавлять нельзя: при отправке пустого поля список `#list` остаётся пустым, а в `#err` — «Введите задачу».', withJs('<form id="f"><input id="title"><button>Добавить</button></form>\n<ul id="list"></ul>\n<p id="err"></p>', '// твой код здесь'),
          [{ sel: '#err', do: [['fill', '#title', '   '], ['submit', '#f']], text: 'Введите задачу', msg: 'Для пустой задачи в #err — «Введите задачу».' }, { sel: '#list:empty', msg: 'Список должен остаться пустым.' }],
          withJs('<form id="f"><input id="title"><button>Добавить</button></form>\n<ul id="list"></ul>\n<p id="err"></p>', 'document.getElementById("f").addEventListener("submit", e => {\n  e.preventDefault();\n  const t = document.getElementById("title").value.trim();\n  if (!t) { document.getElementById("err").textContent = "Введите задачу"; return; }\n  document.getElementById("err").textContent = "";\n  const li = document.createElement("li");\n  li.textContent = t;\n  document.getElementById("list").append(li);\n});')),
        J('Функция `toggle(tasks, i)` возвращает новый массив, где у задачи i значение done изменено на противоположное (исходный не менять).', 'function toggle(tasks, i) {\n  \n}', [{ expr: 'toggle([{ title: "А", done: false }], 0)', val: [{ title: 'А', done: true }] }, { expr: 'toggle([{ title: "А", done: true }, { title: "Б", done: false }], 1)[1].done', val: true }],
          'function toggle(tasks, i) {\n  return tasks.map((t, k) => (k === i ? { ...t, done: !t.done } : t));\n}', { lvl: 3, hints: ['`map` и копия объекта `{ ...t, done: !t.done }`.'] }),
        J('Функция `remaining(tasks)` — сколько задач не выполнено.', 'function remaining(tasks) {\n  \n}', [{ expr: 'remaining([{ done: true }, { done: false }, { done: false }])', val: 2 }, { expr: 'remaining([])', val: 0 }],
          'function remaining(tasks) {\n  return tasks.filter(t => !t.done).length;\n}', { hints: ['`filter(t => !t.done).length`'] }),
        C('Что является «источником правды» в приложении «Список дел»?', ['Массив tasks', 'Элементы li на странице', 'CSS', 'Кнопка «Добавить»'])
      ]
    },

    '11-12': {
      hero: '🌿',
      story: 'Что делать, если вчера всё работало, а сегодня сломалось? Как работать над одним проектом вдесятером? Программисты всего мира используют **Git** — систему контроля версий, и **GitHub** — сайт, где хранятся миллионы проектов (и Linux, и Python, и этот тренажёр!).',
      intro: '**Git** хранит историю изменений проекта: каждый **коммит** — снимок с описанием.\nКоманды: `git init` (начать), `git status` (что изменилось), `git add файл` (подготовить), `git commit -m "сообщение"` (сохранить снимок), `git log` (история), `git push` (отправить на GitHub), `git pull` (получить изменения), `git clone url` (скачать проект).\n**Ветки** (`git branch`, `git checkout -b`) — параллельная работа. **Pull request** — предложить изменения.\n**GitHub Pages** — бесплатная публикация сайта из репозитория.',
      steps: [
        { pic: '🌿', title: 'Цикл работы с Git', text: 'Типичный день разработчика.', lang: 'text', code: '$ git status\n  modified: index.html\n$ git add index.html\n$ git commit -m "Добавил форму обратной связи"\n$ git push\n  → изменения на GitHub' },
        { pic: '🕰', title: 'История как машина времени', text: 'Модель: коммиты — снимки проекта, можно вернуться к любому.', code: 'history = []\ndef commit(files, message):\n    history.append((message, dict(files)))\n\nproject = {"index.html": "v1"}\ncommit(project, "Первая версия")\nproject["index.html"] = "v2 с ошибкой"\ncommit(project, "Добавил меню")\nfor i, item in enumerate(history):\n    print(i, item[0], item[1])\nproject = dict(history[0][1])\nprint("Откатились:", project)' }
      ],
      mistakes: [
        { lang: 'text', bad: 'git commit -m "изменения"  /  git commit -m "asdf"', good: 'git commit -m "Исправил проверку e-mail в форме регистрации"', why: 'Сообщение коммита — для людей: через месяц по нему нужно понять, что и зачем изменено.' },
        { lang: 'text', bad: 'Закоммитить файл с паролем от базы данных', good: 'Секреты — в .env, а .env — в .gitignore', why: 'Всё, что попало в публичный репозиторий, может прочитать любой. Удалить из истории очень трудно.' }
      ],
      skills: ['Объясняю, что такое контроль версий и коммит', 'Использую основные команды Git', 'Публикую проект на GitHub и GitHub Pages'],
      tasks: [
        R('Расставь команды в порядке работы над изменением.', ['git status', 'git add index.html', 'git commit -m "Добавил форму"', 'git push']),
        M('Соедини команду и действие.', [['git clone', 'скачать репозиторий'], ['git commit', 'сохранить снимок изменений'], ['git push', 'отправить на GitHub'], ['git pull', 'получить изменения других']]),
        C('Какое сообщение коммита лучше?', ['«Исправил ошибку деления на ноль в калькуляторе»', '«исправления»', '«asdf»', '«...»']),
        C('Что делать с файлом паролей в проекте?', ['Добавить его в .gitignore и не коммитить', 'Закоммитить, репозиторий же мой', 'Переименовать', 'Отправить в README']),
        P('Модель Git: вводятся команды «commit сообщение» или «log», до «стоп». На log выведи все сообщения коммитов с номерами (с 1) в формате «1: сообщение».', [['commit Первая версия\ncommit Добавил меню\nlog\nстоп', '1: Первая версия\n2: Добавил меню'], ['log\nстоп', '']],
          'history = []\nline = input()\nwhile line != "стоп":\n    if line.startswith("commit "):\n        history.append(line[7:])\n    elif line == "log":\n        for i, m in enumerate(history, 1):\n            print(f"{i}: {m}")\n    line = input()', { hints: ['Сообщение — всё после «commit »: `line[7:]`.'] })
      ]
    }
  });
})();
