/* SKAi Photo Magic — общий интерфейс студии и отдельных приложений */
(function () {
  'use strict';
  var G = window.SKAI_GEMINI, C = window.SKAI_COLORING;
  var body = document.body;
  var ROOT = body.getAttribute('data-root') || '';
  var PAGE = body.getAttribute('data-app') || 'studio';
  var A = ROOT + 'assets/img/';

  var MODES = [
    { id: 'coloring', code: '/coloringpage', title: 'Раскраска по фото', short: 'Раскраска', img: 'card-coloring.webp', free: true, page: 'coloring/',
      desc: 'Превратите любое фото в чёрно-белую раскраску. Работает сразу и бесплатно, даже без интернета.' },
    { id: 'petplush', code: '/petplush', title: 'Плюшевый питомец', short: 'Плюшевый питомец', img: 'card-petplush.webp', page: 'pet-plush/',
      desc: 'Превратите фото питомца в милую плюшевую игрушку.' },
    { id: 'drawing', code: '/drawingtolife', title: 'Оживи детский рисунок', short: 'Оживи рисунок', img: 'card-drawing.webp', page: 'drawing-to-life/',
      desc: 'Детский рисунок становится объёмным героем.' },
    { id: 'family', code: '/3dmovie', title: 'Семейный 3D-мультфильм', short: 'Семейный 3D', img: 'card-family3d.webp', page: 'family-3d/', multi: 6,
      desc: 'Загрузите от 1 до 6 фото членов семьи — получится постер 3D-мультфильма.' },
    { id: 'dollme', code: '/dollme', title: 'Твоя кукла-копия', short: 'Кукла-копия', img: 'card-dollme.webp', page: 'doll-me/',
      desc: 'Превратите фото в коллекционную куклу-копию.' },
    { id: 'figure', code: '/actionfigure', title: 'Коллекционная 3D-фигурка в коробке', short: '3D-фигурка', img: 'card-actionfigure.webp',
      desc: 'Фигурка по фото в красивой блистерной коробке с аксессуарами.' },
    { id: 'lego', code: '/legome', title: 'LEGO-герой по фото', short: 'LEGO-герой', img: 'card-legome.webp',
      desc: 'Герой из пластиковых кубиков, похожий на человека с фото.' },
    { id: 'stickers', code: '/stickerpack', title: 'Стикерпак для WhatsApp', short: 'Стикерпак', img: 'card-stickerpack.webp',
      desc: 'Набор стикеров с разными эмоциями по одному фото.' },
    { id: 'santa', code: '/letterfromsanta', title: 'Именное письмо от Деда Мороза', short: 'Письмо от Деда Мороза', img: 'card-santa.webp', santa: true,
      desc: 'Праздничное именное письмо под печать A4. Фото можно добавить по желанию.' },
    { id: 'qazaq', code: '/qazaq3d', title: 'Портрет в казахском 3D-стиле', short: 'Казахский 3D', img: 'card-qazaq3d.webp',
      desc: 'Современный 3D-портрет с национальным орнаментом и горами Казахстана.' }
  ];
  var STANDALONE = ['coloring', 'petplush', 'drawing', 'family', 'dollme'];

  var STYLES = {
    coloring: [
      { id: 'clean', label: 'Чистая контурная раскраска', p: 'a clean black-and-white coloring book page with bold clear outlines and large areas to color' },
      { id: 'kids', label: 'Для малышей (крупные формы)', p: 'a very simple coloring page for small children, thick outlines, few large shapes, no tiny details' },
      { id: 'detail', label: 'Детальная для взрослых', p: 'an intricate detailed adult coloring book page with fine decorative line patterns' }
    ],
    petplush: [
      { id: 'soft', label: 'Мягкий плюш', p: 'an adorable soft plush toy version of the pet, fluffy minky fabric, embroidered cute eyes, sitting on a cozy pastel background, studio product photo' },
      { id: 'ami', label: 'Вязаный амигуруми', p: 'a handmade crocheted amigurumi yarn toy version of the pet, visible knit stitches, cute round proportions, soft lighting' },
      { id: 'key', label: 'Плюшевый брелок', p: 'a small cute plush keychain version of the pet with a metal key ring and clasp, hanging, product photo on pastel background' },
      { id: 'pillow', label: 'Подушка-обнимашка', p: 'a soft huggable plush pillow shaped like the pet, printed and embroidered details, lying on a cozy bed, warm light' }
    ],
    drawing: [
      { id: 'pixar', label: '3D-мультфильм Pixar', p: 'a charming 3D animated movie character in modern Pixar-like style, bringing the child\'s drawing to life, faithful to the drawing\'s shapes, colors and idea, cinematic lighting' },
      { id: 'plush', label: 'Плюшевая игрушка', p: 'a soft plush toy recreation of the character from the child\'s drawing, keeping its colors and features, cozy product photo' },
      { id: 'real', label: 'Реалистичный зверёк/герой', p: 'a realistic, lifelike version of the creature or hero from the child\'s drawing, keeping the design, colors and personality of the drawing, natural lighting, detailed' },
      { id: 'fairy', label: 'Сказочная иллюстрация', p: 'a magical fairy-tale storybook illustration of the character from the child\'s drawing, keeping its design, dreamy colors, sparkles' }
    ],
    family: [
      { id: 'poster', label: 'Постер 3D-мультфильма Pixar', p: 'a vibrant 3D animated movie poster in modern Pixar-like style' },
      { id: 'winter', label: 'Зимний сказочный лес', p: 'a 3D animated movie scene in a magical snowy fairy-tale winter forest with glowing lights and gentle snowfall' },
      { id: 'mount', label: 'Современные горы Казахстана', p: 'a 3D animated movie scene in the beautiful mountains of Kazakhstan at golden hour, with subtle Kazakh ornamental patterns on clothing' },
      { id: 'space', label: 'Космическое приключение', p: 'a 3D animated space adventure movie scene, family as friendly astronauts among colorful planets and stars' },
      { id: 'evening', label: 'Уютный семейный вечер', p: 'a warm cozy 3D animated family evening at home, soft lamp light, tea and blankets, happy together' }
    ],
    dollme: [
      { id: 'lol', label: 'Кукла L.O.L. Surprise', p: 'a collectible fashion doll in the style of L.O.L. Surprise dolls: big sparkling eyes, oversized head, stylish mini outfit and cute accessories, glossy 3D toy render' },
      { id: 'barbie', label: 'Барби в подарочной коробке', p: 'a collectible fashion doll resembling the person, standing inside an elegant pink gift box with a clear window, with accessories and the name printed on the box, premium glossy toy product photo' },
      { id: 'funko', label: 'Фигурка Funko Pop', p: 'a vinyl collectible figure in Funko Pop style with a big head, black button eyes and simplified cute features, inside its collector box with a clear window, product photo' },
      { id: 'bratz', label: 'Кукла Bratz', p: 'a fashion doll in Bratz style: big glossy lips, dramatic expressive eyes, bold trendy outfit, glossy 3D render, fashionable background' },
      { id: 'chibi', label: 'Милая Чиби-кукла', p: 'an adorable kawaii chibi mini doll copy of the person, big head, tiny body, cute shiny eyes, soft 3D render, pastel background' }
    ],
    figure: [
      { id: 'classic', label: 'Классическая коробка', p: 'a collectible 3D action figure of the person inside a colorful blister toy box packaging, with small accessories matching their personality, glossy premium toy product render' },
      { id: 'hero', label: 'Супергерой', p: 'a collectible 3D superhero action figure of the person with a cape, inside a dynamic blister toy box with accessories, glossy toy render' },
      { id: 'prof', label: 'Профессия', p: 'a collectible 3D action figure of the person dressed for their favorite profession, inside a blister toy box with profession accessories, glossy toy render' }
    ],
    lego: [
      { id: 'mini', label: 'Минифигурка', p: 'a glossy plastic building-block minifigure version of the person, brick-built hair and outfit matching the photo, standing on a colorful brick base, toy product photo' },
      { id: 'scene', label: 'Сцена из кубиков', p: 'a brick-built toy scene with a plastic building-block minifigure version of the person and brick-built surroundings, bright playful toy photo' }
    ],
    stickers: [
      { id: '3d', label: '3D-мультяшные стикеры', p: 'a sticker pack sheet of 9 die-cut stickers with white borders showing the same character in 3D cartoon style with different emotions: happy, laughing, surprised, sad, angry, sleepy, in love, thinking, celebrating, pastel background' },
      { id: 'chibi', label: 'Чиби-стикеры', p: 'a sticker pack sheet of 9 cute chibi die-cut stickers with white borders of the person with different emotions and gestures, kawaii style, pastel background' }
    ],
    santa: [
      { id: 'classic', label: 'Классическое письмо', p: 'a beautifully illustrated festive letter from Santa Claus (Ded Moroz) on cream paper with golden ornaments, snowflakes and gifts, with space and lines for the letter text' },
      { id: 'kaz', label: 'С казахским колоритом', p: 'a beautifully illustrated festive letter from Ayaz Ata on cream paper decorated with golden Kazakh ornamental patterns, snowflakes and gifts, winter magic' }
    ],
    qazaq: [
      { id: 'mount', label: 'Горы и орнамент', p: 'a modern 3D animated portrait in Pixar-like style of the person wearing elegant modern clothing with beautiful Kazakh national ornamental patterns in gold and turquoise, majestic mountains of Kazakhstan in the background, warm cinematic light' },
      { id: 'ethno', label: 'Современный этно-стиль', p: 'a modern 3D animated portrait in Pixar-like style of the person in stylish contemporary fashion combined with Kazakh national ornaments and jewelry, soft studio background with ornamental pattern' },
      { id: 'steppe', label: 'Степь на закате', p: 'a modern 3D animated portrait in Pixar-like style of the person in the golden Kazakh steppe at sunset, elegant clothing with national ornament details, proud and warm mood' }
    ]
  };

  var state = { mode: null, style: {}, photos: [], result: null, resultCanvas: null, art: null, srcCanvas: null, busy: false, available: null, aiColor: false };

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function modeById(id) { for (var i = 0; i < MODES.length; i++) if (MODES[i].id === id) return MODES[i]; return MODES[0]; }
  function toast(t) { var el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(function () { el.classList.remove('show'); }, 2200); }

  /* ---------- header / contacts / modal ---------- */
  function headerHtml() {
    return '<header class="top wrap">' +
      '<a class="brand" href="' + ROOT + '"><img src="' + A + 'icon-192.png" alt="SKAi"><span>SKAi Photo Magic<small>Студия фото-превращений</small></span></a>' +
      '<button class="keybtn" id="keyBtn" type="button">🔑 Подключить Gemini</button>' +
      '</header>';
  }
  function contactsHtml() {
    return '<section class="contacts" id="contacts"><h2>Для приобретения или создания подобных приложений и игр обращайтесь</h2>' +
      '<div class="cqr">' +
      '<div class="cq"><img src="' + A + 'qr-instagram.png" alt="QR-код Instagram @skaibynadezhda" width="150" height="150"><a class="btn btn-pink" href="https://www.instagram.com/skaibynadezhda/" target="_blank" rel="noopener">Instagram @skaibynadezhda</a></div>' +
      '<div class="cq"><img src="' + A + 'qr-whatsapp.png" alt="QR-код WhatsApp +7 776 022 12 92" width="150" height="150"><a class="btn btn-teal" href="https://wa.me/77760221292" target="_blank" rel="noopener">WhatsApp +7 776 022 12 92</a></div>' +
      '</div></section><div class="foot">SKAi · Фото-превращения · <a class="footlink" href="' + ROOT + 'privacy/">Политика конфиденциальности</a></div>';
  }
  function modalHtml() {
    return '<div class="modal" id="keyModal" role="dialog" aria-modal="true" aria-labelledby="keyTitle"><div class="sheet">' +
      '<button class="x" type="button" id="keyClose" aria-label="Закрыть">✕</button>' +
      '<h2 id="keyTitle">Подключите свой Gemini за 30 секунд</h2>' +
      '<p class="note">Для ИИ-превращений используется ваш собственный бесплатный ключ Google Gemini. Раскраска по фото работает и без ключа.</p>' +
      '<ol class="ksteps">' +
      '<li><b class="n">1</b><div><b>Откройте Google AI Studio</b><p>Войдите в свой аккаунт Google и нажмите «Create API key».</p><a class="btn btn-soft" style="margin-top:8px" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Открыть aistudio.google.com/apikey ↗</a></div></li>' +
      '<li><b class="n">2</b><div><b>Скопируйте ключ</b><p>Ключ выглядит как длинная строка букв и цифр. Скопируйте его целиком.</p></div></li>' +
      '<li><b class="n">3</b><div><b>Вставьте ключ сюда и нажмите «Проверить ключ»</b><p>Ключ сохранится только на этом устройстве.</p></div></li>' +
      '</ol>' +
      '<label class="field">Ваш ключ Gemini<div class="keyrow"><input type="password" id="keyInput" autocomplete="off" spellcheck="false" placeholder="Вставьте ключ"><button class="btn btn-soft" type="button" id="keyShow">👁</button></div></label>' +
      '<div class="row"><button class="btn btn-primary" type="button" id="keyCheck">Проверить ключ</button><button class="btn btn-gold" type="button" id="keySave">Сохранить</button><button class="btn btn-soft" type="button" id="keyDelete">Удалить ключ</button></div>' +
      '<div class="msg" id="keyMsg"></div>' +
      '<div class="privacy">🔒 <span>Фото не сохраняются на серверах — остаются только у вас. Ключ хранится только в памяти этого браузера, а фото при генерации уходят напрямую с вашего устройства в Google Gemini.</span></div>' +
      '</div></div><div class="toast" id="toast"></div>';
  }

  function refreshKeyBtn() {
    var b = $('#keyBtn'); if (!b) return;
    if (G.getKey()) { b.textContent = '✅ Gemini подключён'; b.classList.add('ok'); }
    else { b.textContent = '🔑 Подключить Gemini'; b.classList.remove('ok'); }
  }
  function openKey() { $('#keyModal').classList.add('open'); $('#keyInput').value = G.getKey(); showMsg('#keyMsg', '', ''); setTimeout(function () { $('#keyInput').focus(); }, 100); }
  function closeKey() { $('#keyModal').classList.remove('open'); }
  function showMsg(sel, text, kind) { var m = $(sel); if (!m) return; m.textContent = text || ''; m.className = 'msg' + (text ? ' show ' + (kind || 'info') : ''); }

  function bindShell() {
    $('#keyBtn').addEventListener('click', openKey);
    $('#keyClose').addEventListener('click', closeKey);
    $('#keyModal').addEventListener('click', function (e) { if (e.target === this) closeKey(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeKey(); });
    $('#keyShow').addEventListener('click', function () { var i = $('#keyInput'); i.type = i.type === 'password' ? 'text' : 'password'; });
    $('#keyCheck').addEventListener('click', async function () {
      var k = $('#keyInput').value.trim();
      showMsg('#keyMsg', 'Проверяем ключ…', 'info');
      var r = await G.checkKey(k);
      if (r.ok) {
        G.setKey(k); state.available = r.imageModels;
        refreshKeyBtn();
        showMsg('#keyMsg', '✅ Ключ работает!' + (r.imageModels.length ? ' Доступны модели изображений: ' + r.imageModels.slice(0, 3).join(', ') + '.' : ' Модели изображений будут подобраны автоматически при первой генерации.'), 'ok');
      } else showMsg('#keyMsg', '❌ ' + r.message, 'err');
    });
    $('#keySave').addEventListener('click', function () {
      var k = $('#keyInput').value.trim();
      if (!k) { showMsg('#keyMsg', 'Вставьте ключ в поле.', 'err'); return; }
      G.setKey(k); refreshKeyBtn(); showMsg('#keyMsg', 'Ключ сохранён на этом устройстве.', 'ok');
      setTimeout(closeKey, 700);
    });
    $('#keyDelete').addEventListener('click', function () { G.setKey(''); $('#keyInput').value = ''; refreshKeyBtn(); showMsg('#keyMsg', 'Ключ удалён с этого устройства.', 'info'); });
    refreshKeyBtn();
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      navigator.serviceWorker.register(ROOT + 'sw.js').catch(function () {});
    }
  }

  /* ---------- studio shell ---------- */
  function studioTop() {
    var cards = MODES.map(function (m) {
      return '<button class="mode" type="button" data-mode="' + m.id + '">' + (m.free ? '<span class="free">Бесплатно</span>' : '') +
        '<img src="' + A + m.img + '" alt="' + esc(m.title) + '" loading="lazy"><div class="mt"><b>' + esc(m.title) + '</b><code>' + m.code + '</code></div></button>';
    }).join('');
    var sa = STANDALONE.map(function (id) {
      var m = modeById(id);
      return '<a class="sa" href="' + ROOT + m.page + '"><img src="' + A + m.img + '" alt="' + esc(m.title) + '" loading="lazy"><div><b>' + esc(m.title) + '</b><span>Открыть отдельно →</span></div></a>';
    }).join('');
    return '<section class="hero wrap">' +
      '<div><h1>SKAi Photo Magic — <em>Студия фото-превращений</em></h1>' +
      '<p>Сделайте фото или выберите его из галереи, выберите волшебный режим — и получите готовую картинку. Без сложных запросов: всё уже настроено.</p>' +
      '<div class="badges"><span class="badge">🎨 Раскраска — бесплатно и офлайн</span><span class="badge">🔑 Свой бесплатный ключ Gemini</span><span class="badge">🔒 Фото остаются только у вас</span></div>' +
      '<div class="row"><a class="btn btn-gold" href="#studio">Начать превращение ✨</a><a class="btn btn-soft" href="#apps">Отдельные приложения</a></div></div>' +
      '<div class="hero-img"><img src="' + A + 'hero-studio.webp" alt="Волшебная 3D-студия фото-превращений SKAi" width="1280" height="720"></div>' +
      '</section>' +
      '<section class="wrap" id="studio"><h2 class="section-title">Выберите режим<small>10 волшебных превращений в одной студии</small></h2><div class="modes" id="modes">' + cards + '</div></section>' +
      '<div class="wrap" id="panelHost"></div>' +
      '<section class="wrap" id="apps"><h2 class="section-title dark">Каждое приложение — отдельно<small>У каждого своя ссылка, удобно отправлять в WhatsApp</small></h2><div class="standalone">' + sa + '</div></section>' +
      '<section class="wrap"><h2 class="section-title dark">Как это работает</h2><div class="steps3">' +
      '<div class="s3"><b>1</b><h3>Получите бесплатный ключ</h3><p>Один раз создайте свой ключ Gemini в Google AI Studio за 30 секунд. Для раскраски ключ не нужен.</p></div>' +
      '<div class="s3"><b>2</b><h3>Добавьте фото</h3><p>Сфотографируйте или выберите фото из галереи. Для семейного постера можно добавить до 6 фото.</p></div>' +
      '<div class="s3"><b>3</b><h3>Получите результат</h3><p>Выберите стиль и нажмите «Создать». Скачайте картинку или распечатайте на A4.</p></div>' +
      '</div></section>';
  }

  function pageTop(m) {
    return '<section class="page-head wrap"><img src="' + A + m.img + '" alt="' + esc(m.title) + '">' +
      '<div><a class="back" href="' + ROOT + '">← Вся студия SKAi Photo Magic</a><h1>' + esc(document.body.getAttribute('data-title') || m.title) + '</h1>' +
      '<p>' + esc(m.desc) + '</p><div class="badges">' + (m.free ? '<span class="badge">🎨 Бесплатно, без ключа и офлайн</span>' : '<span class="badge">🔑 Свой бесплатный ключ Gemini</span>') + '<span class="badge">🔒 Фото остаются только у вас</span><span class="badge"><code style="font-weight:900">' + m.code + '</code></span></div></div></section>' +
      '<div class="wrap" id="panelHost"></div>';
  }

  /* ---------- panel ---------- */
  function uploadHtml(m) {
    var multi = !!m.multi;
    return '<div class="step">Шаг 1 · ' + (m.santa ? 'Фото (по желанию)' : 'Фото') + '</div>' +
      '<div class="drop" id="drop">' +
      (multi ? '<div class="thumbs" id="thumbs"></div>' : '<img class="preview" id="preview" alt="Выбранное фото" hidden>') +
      '<p id="dropText">' + (multi ? 'Добавьте от 1 до 6 фото членов семьи' : (m.id === 'drawing' ? 'Сфотографируйте рисунок или выберите фото рисунка' : 'Перетащите фото сюда или выберите способ')) + '</p>' +
      '<div class="upbtns"><button class="btn btn-primary" type="button" id="camBtn">📷 Сделать фото</button><button class="btn btn-soft" type="button" id="galBtn">🖼️ ' + (multi ? 'Выбрать фото' : 'Из галереи') + '</button></div>' +
      '<input class="hidden-input" type="file" id="camInput" accept="image/*" capture="' + (m.id === 'drawing' ? 'environment' : 'user') + '">' +
      '<input class="hidden-input" type="file" id="galInput" accept="image/*"' + (multi ? ' multiple' : '') + '>' +
      '</div>';
  }

  function stylesHtml(m) {
    var list = STYLES[m.id] || [];
    if (!state.style[m.id]) state.style[m.id] = list[0] && list[0].id;
    return '<div class="step">Шаг 2 · Выберите стиль</div><div class="pills" id="styles">' + list.map(function (s) {
      return '<button class="pill' + (state.style[m.id] === s.id ? ' active' : '') + '" type="button" data-style="' + s.id + '">' + esc(s.label) + '</button>';
    }).join('') + '</div>';
  }

  function coloringControls() {
    return '<div class="step">Настройки раскраски</div>' +
      slider('thickness', 'Толщина линий', 1, 6, 0.5, 2) +
      slider('detail', 'Детализация', 1, 10, 1, 6) +
      slider('clean', 'Чистота фона', 0, 10, 1, 5) +
      slider('softness', 'Инверсия / мягкость', 0, 10, 1, 2) +
      '<label class="check"><input type="checkbox" id="invert"> Инверсия (белые линии на тёмном фоне)</label>' +
      '<label class="check"><input type="checkbox" id="frame"> Декоративная рамка A4 для печати</label>' +
      '<label class="field">Имя на раскраске (по желанию)<input type="text" id="capName" maxlength="40" placeholder="Например: Алия"></label>';
  }
  function slider(id, label, min, max, step, val) {
    return '<div class="slider"><label for="' + id + '"><span>' + label + '</span><span id="' + id + 'V">' + val + '</span></label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"></div>';
  }

  function renderPanel(id) {
    var m = modeById(id);
    state.mode = m.id; state.photos = []; state.result = null; state.art = null; state.srcCanvas = null;
    var isColor = m.id === 'coloring';
    var extra = '';
    if (m.id === 'family') extra = '<label class="field">Название на постере (по желанию)<input type="text" id="posterTitle" maxlength="40" placeholder="Например: Наша семья"></label>';
    if (m.santa) extra = '<div class="step">Имя и возраст</div><div class="fields2"><label class="field">Имя ребёнка<input type="text" id="kidName" maxlength="30" placeholder="Например: Алихан"></label><label class="field">Возраст<input type="number" id="kidAge" min="1" max="17" placeholder="7"></label></div>';
    if (m.id === 'dollme') extra = '<label class="field">Имя на коробке (по желанию)<input type="text" id="dollName" maxlength="30" placeholder="Например: Аружан"></label>';

    var left = uploadHtml(m) + (isColor ? '' : stylesHtml(m)) + extra + (isColor ? coloringControls() : '');
    var actions = '';
    if (isColor) {
      actions = '<div class="row"><button class="btn btn-gold" type="button" id="aiColorBtn">✨ ИИ-раскраска через Gemini</button></div><p class="note">Обычная раскраска создаётся сразу на вашем устройстве — бесплатно и без ключа. ИИ-режим нужен только для художественной раскраски и требует ключ Gemini.</p>';
    } else {
      actions = '<div class="step">Шаг 3 · Создайте</div><button class="btn btn-primary btn-lg" type="button" id="genBtn">✨ Создать волшебство</button>' +
        '<div class="row"><button class="btn btn-soft" type="button" id="copyBtn">📋 Скопировать готовую команду (если без ключа)</button></div>' +
        '<p class="note">Без ключа: скопируйте готовую команду, откройте Gemini или ChatGPT, прикрепите фото и вставьте команду.</p>' +
        '<div class="privacy">🔒 <span>Фото не сохраняются на серверах — остаются только у вас.</span></div>';
    }
    var html = '<section class="panel" id="panel"><h2>' + esc(m.title) + ' <code style="font-size:15px;color:#7a4bd6">' + m.code + '</code></h2><p class="lead">' + esc(m.desc) + '</p>' +
      '<div class="work"><div>' + left + actions + '<div class="msg" id="workMsg"></div></div>' +
      '<div><div class="step">Результат</div><div class="result" id="result"><div class="placeholder"><span class="big">✨</span>' + (isColor ? 'Здесь появится раскраска' : 'Здесь появится готовая картинка') + '</div></div>' +
      '<div class="row" id="resActions" hidden></div><div id="printArea" hidden></div></div></div></section>';
    $('#panelHost').innerHTML = html;
    bindPanel(m);
    if (PAGE === 'studio') {
      document.querySelectorAll('.mode').forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-mode') === m.id); });
    }
  }

  function bindPanel(m) {
    var cam = $('#camInput'), gal = $('#galInput');
    $('#camBtn').addEventListener('click', function () { cam.value = ''; cam.click(); });
    $('#galBtn').addEventListener('click', function () { gal.value = ''; gal.click(); });
    cam.addEventListener('change', function () { addFiles(cam.files, m); });
    gal.addEventListener('change', function () { addFiles(gal.files, m); });
    var drop = $('#drop');
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files, m); });

    var st = $('#styles');
    if (st) st.addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      state.style[m.id] = b.getAttribute('data-style');
      st.querySelectorAll('.pill').forEach(function (p) { p.classList.toggle('active', p === b); });
    });

    if (m.id === 'coloring') {
      ['thickness', 'detail', 'clean', 'softness'].forEach(function (id) {
        $('#' + id).addEventListener('input', function () { $('#' + id + 'V').textContent = this.value; scheduleColor(); });
      });
      ['invert', 'frame', 'capName'].forEach(function (id) { $('#' + id).addEventListener('input', scheduleColor); });
      $('#aiColorBtn').addEventListener('click', function () { generateAI(m, true); });
    } else {
      $('#genBtn').addEventListener('click', function () { generateAI(m, false); });
      $('#copyBtn').addEventListener('click', function () { copyPrompt(m); });
    }
  }

  async function addFiles(files, m) {
    files = Array.prototype.slice.call(files || []).filter(function (f) { return /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name); });
    if (!files.length) { showMsg('#workMsg', 'Выберите файл изображения (JPG, PNG или WEBP).', 'err'); return; }
    showMsg('#workMsg', '', '');
    try {
      if (m.multi) {
        for (var i = 0; i < files.length; i++) {
          if (state.photos.length >= m.multi) { showMsg('#workMsg', 'Можно добавить не больше ' + m.multi + ' фото.', 'info'); break; }
          state.photos.push(await G.preparePhoto(files[i], 1024));
        }
        renderThumbs(m);
      } else {
        var p = await G.preparePhoto(files[0], m.id === 'coloring' ? 1600 : 1280);
        state.photos = [p];
        var pv = $('#preview'); pv.src = p.preview; pv.hidden = false;
        $('#dropText').textContent = 'Фото выбрано. Можно заменить его другим.';
        if (m.id === 'coloring') {
          state.srcCanvas = p.canvas;
          runColor();
        }
      }
    } catch (e) { showMsg('#workMsg', e.message || 'Не удалось открыть фото.', 'err'); }
  }

  function renderThumbs(m) {
    var t = $('#thumbs');
    t.innerHTML = state.photos.map(function (p, i) {
      return '<div class="thumb"><img src="' + p.preview + '" alt="Фото ' + (i + 1) + '"><button type="button" data-rm="' + i + '" aria-label="Убрать фото ' + (i + 1) + '">✕</button><i>' + (i + 1) + '</i></div>';
    }).join('');
    t.querySelectorAll('[data-rm]').forEach(function (b) {
      b.addEventListener('click', function () { state.photos.splice(+b.getAttribute('data-rm'), 1); renderThumbs(m); });
    });
    $('#dropText').textContent = state.photos.length ? 'Добавлено фото: ' + state.photos.length + ' из ' + m.multi : 'Добавьте от 1 до 6 фото членов семьи';
  }

  /* ---------- coloring ---------- */
  var colorTimer = null;
  function scheduleColor() { clearTimeout(colorTimer); colorTimer = setTimeout(runColor, 180); }
  function colorOpts() {
    return {
      thickness: +$('#thickness').value, detail: +$('#detail').value, clean: +$('#clean').value,
      softness: +$('#softness').value, invert: $('#invert').checked
    };
  }
  function runColor() {
    if (!state.srcCanvas) return;
    var res = $('#result');
    var t0 = performance.now();
    var art;
    try { art = C.makeLineArt(state.srcCanvas, colorOpts()); }
    catch (e) { showMsg('#workMsg', 'Не удалось обработать фото: ' + e.message, 'err'); return; }
    state.art = art;
    state.aiColor = false;
    var out = composed();
    state.resultCanvas = out;
    var srcUrl = state.photos[0].preview;
    var outUrl = out.toDataURL('image/png');
    state.result = outUrl;
    res.innerHTML = '<div class="compare" id="cmp"><img src="' + srcUrl + '" alt="Исходное фото">' +
      '<div class="after" id="cmpAfter"><img src="' + outUrl + '" alt="Раскраска"></div>' +
      '<div class="handle" id="cmpHandle"></div><span class="tag l">Фото</span><span class="tag r">Раскраска</span></div>';
    bindCompare();
    var ra = $('#resActions'); ra.hidden = false;
    ra.innerHTML = '<button class="btn btn-primary" type="button" id="dlBtn">⬇️ Скачать PNG</button><button class="btn btn-teal" type="button" id="printBtn">🖨️ Печать A4</button><button class="btn btn-soft" type="button" id="showOnly">👁️ Только раскраска</button>';
    $('#dlBtn').addEventListener('click', function () { downloadCanvas(composed(), 'skai-raskraska.png'); });
    $('#printBtn').addEventListener('click', function () { printCanvas(composed()); });
    $('#showOnly').addEventListener('click', function () {
      var a = $('#cmpAfter'); if (!a) return;
      a.style.clipPath = a.style.clipPath === 'inset(0px)' ? '' : 'inset(0px)';
      if (a.style.clipPath) { a.style.clipPath = 'inset(0 0 0 0)'; }
      setCompare(a.style.clipPath ? 0 : 50);
    });
    showMsg('#workMsg', 'Готово за ' + Math.round(performance.now() - t0) + ' мс. Двигайте ползунок, чтобы сравнить с фото.', 'ok');
  }
  function composed() {
    var frame = $('#frame') && $('#frame').checked;
    var name = $('#capName') ? $('#capName').value : '';
    if (!frame && !name.trim()) return state.art;
    return C.composeA4(state.art, { frame: frame, name: name });
  }
  function setCompare(pct) {
    var after = $('#cmpAfter'), h = $('#cmpHandle'); if (!after) return;
    pct = Math.max(0, Math.min(100, pct));
    after.style.clipPath = 'inset(0 0 0 ' + pct + '%)';
    h.style.left = pct + '%';
  }
  function bindCompare() {
    var cmp = $('#cmp'); if (!cmp) return;
    setCompare(50);
    var drag = false;
    function move(e) {
      var r = cmp.getBoundingClientRect();
      var x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
      setCompare(x / r.width * 100);
    }
    cmp.addEventListener('pointerdown', function (e) { drag = true; cmp.setPointerCapture(e.pointerId); move(e); });
    cmp.addEventListener('pointermove', function (e) { if (drag) move(e); });
    cmp.addEventListener('pointerup', function () { drag = false; });
    cmp.addEventListener('pointercancel', function () { drag = false; });
  }

  function downloadCanvas(c, name) {
    c.toBlob(function (b) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    }, 'image/png');
  }
  function downloadSrc(src, name) {
    fetch(src).then(function (r) { return r.blob(); }).then(function (b) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    });
  }
  function printCanvas(c) {
    var area = $('#printArea');
    area.innerHTML = '<img src="' + c.toDataURL('image/png') + '" alt="Раскраска A4">';
    var img = area.querySelector('img');
    var go = function () { window.print(); };
    if (img.complete) setTimeout(go, 50); else img.onload = go;
  }
  function printImage(src) {
    var im = new Image();
    im.onload = function () {
      var c = document.createElement('canvas');
      // помещаем на белый лист A4
      var W = 1754, H = Math.round(W * Math.SQRT2);
      var land = im.width > im.height * 1.15;
      c.width = land ? H : W; c.height = land ? W : H;
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      var m = 60, sc = Math.min((c.width - 2 * m) / im.width, (c.height - 2 * m) / im.height);
      ctx.drawImage(im, (c.width - im.width * sc) / 2, (c.height - im.height * sc) / 2, im.width * sc, im.height * sc);
      printCanvas(c);
    };
    im.src = src;
  }

  /* ---------- prompts & AI ---------- */
  function styleOf(m) {
    var list = STYLES[m.id] || [];
    var id = state.style[m.id];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return list[0];
  }
  function val(id) { var e = $('#' + id); return e ? e.value.trim() : ''; }

  function buildPrompt(m, aiColor) {
    var s = styleOf(m);
    var keep = ' Preserve the identity, face shape, hairstyle, skin tone and recognizable features of the people or pet in the photo. ';
    var tail = ' High quality, joyful, clean composition. Do not add watermarks.';
    switch (m.id) {
      case 'coloring':
        return 'Turn the attached photo into ' + (s ? s.p : 'a clean black-and-white coloring book page') + '. Pure white background, crisp black outlines only, no gray shading, no color, no text.' + tail;
      case 'petplush':
        return 'Transform the pet in the attached photo into ' + s.p + '. Keep the pet\'s colors, markings, fur pattern and distinctive features so it is clearly recognizable.' + tail;
      case 'drawing':
        return 'Bring the child\'s drawing in the attached image to life as ' + s.p + '. Stay faithful to what the child drew.' + tail;
      case 'family': {
        var t = val('posterTitle');
        var n = state.photos.length;
        return 'Create ' + s.p + ' featuring ALL the family members from the ' + n + ' attached photo(s) together in one image. ' + keep +
          'Include every person from every attached photo exactly once, keep their ages and relationships natural, warm happy expressions.' +
          (t ? ' Add the title text "' + t + '" in beautiful large 3D movie-poster lettering at the top, spelled exactly like this.' : ' No text.') + tail;
      }
      case 'dollme': {
        var dn = val('dollName');
        return 'Turn the person in the attached photo into ' + s.p + '.' + keep +
          (dn ? ' If there is a box, print the name "' + dn + '" on it, spelled exactly like this.' : ' No text or brand logos.') + tail;
      }
      case 'figure': {
        return 'Turn the person in the attached photo into ' + s.p + '.' + keep + 'No brand logos.' + tail;
      }
      case 'lego':
        return 'Turn the person in the attached photo into ' + s.p + '. Keep hairstyle, hair color and clothing colors recognizable. No logos.' + tail;
      case 'stickers':
        return 'Create ' + s.p + '.' + keep + 'No text.' + tail;
      case 'santa': {
        var nm = val('kidName') || 'друг', age = val('kidAge');
        var hasPhoto = state.photos.length > 0;
        return 'Create ' + s.p + '. Portrait A4 orientation. ' +
          (hasPhoto ? 'Include a cute 3D animated portrait of the child from the attached photo in a corner of the letter, keeping the child recognizable. ' : '') +
          'Write the letter text in Russian, correctly spelled, warm and kind: a greeting "Дорогой(ая) ' + nm + '!' + (age ? ' Тебе уже ' + age + '!' : '') + '", a short New Year message praising the child for kindness and wishing happiness, health and fulfilled wishes, and the signature "Дед Мороз". Make the text clearly readable.' + tail;
      }
      case 'qazaq':
        return 'Create ' + s.p + '.' + keep + 'No text.' + tail;
    }
    return s ? s.p : '';
  }

  async function copyPrompt(m) {
    var text = buildPrompt(m, false);
    var full = 'Прикрепите ' + (m.multi ? 'фото членов семьи' : 'фото') + ' и используйте эту команду:\n\n' + text;
    try { await navigator.clipboard.writeText(full); toast('Готовая команда скопирована'); showMsg('#workMsg', '📋 Команда скопирована. Откройте Gemini или ChatGPT, прикрепите фото и вставьте команду.', 'ok'); }
    catch (e) {
      var ta = document.createElement('textarea'); ta.value = full; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Готовая команда скопирована'); } catch (e2) { prompt('Скопируйте команду:', full); }
      ta.remove();
    }
  }

  async function generateAI(m, aiColor) {
    if (state.busy) return;
    if (!state.photos.length && !m.santa) { showMsg('#workMsg', 'Сначала добавьте фото.', 'err'); return; }
    if (m.santa && !val('kidName')) { showMsg('#workMsg', 'Напишите имя ребёнка для письма.', 'err'); return; }
    if (!G.getKey()) {
      showMsg('#workMsg', 'Для ИИ-генерации подключите свой бесплатный ключ Gemini. Или скопируйте готовую команду.', 'info');
      openKey();
      return;
    }
    state.busy = true;
    var res = $('#result');
    res.innerHTML = '<div class="loader"><div class="spin"></div><div>Создаём волшебство…<br><small>Обычно это занимает 10–40 секунд</small></div></div>';
    $('#resActions').hidden = true;
    showMsg('#workMsg', '', '');
    var btn = $('#genBtn') || $('#aiColorBtn'); if (btn) btn.disabled = true;
    try {
      var imgs = state.photos.map(function (p) { return { mime: p.mime, data: p.data }; });
      var aspect = (m.santa || m.id === 'coloring') ? (m.santa ? '3:4' : null) : null;
      var out = await G.generate(buildPrompt(m, aiColor), imgs, { available: state.available, aspect: aspect });
      state.result = out.src;
      res.innerHTML = '<img src="' + out.src + '" alt="Готовая картинка">';
      var ra = $('#resActions'); ra.hidden = false;
      ra.innerHTML = '<button class="btn btn-primary" type="button" id="dlBtn">⬇️ Скачать</button>' +
        (m.santa || m.id === 'coloring' ? '<button class="btn btn-teal" type="button" id="printBtn">🖨️ Печать A4</button>' : '') +
        '<button class="btn btn-soft" type="button" id="againBtn">🔁 Создать ещё раз</button>' +
        (m.id === 'coloring' ? '<button class="btn btn-gold" type="button" id="backFree">🎨 Вернуть бесплатную раскраску</button>' : '');
      $('#dlBtn').addEventListener('click', function () { downloadSrc(out.src, 'skai-' + m.id + '.png'); });
      if ($('#printBtn')) $('#printBtn').addEventListener('click', function () { printImage(out.src); });
      $('#againBtn').addEventListener('click', function () { generateAI(m, aiColor); });
      if ($('#backFree')) $('#backFree').addEventListener('click', runColor);
      showMsg('#workMsg', '✨ Готово! Модель: ' + out.model, 'ok');
    } catch (e) {
      res.innerHTML = '<div class="placeholder"><span class="big">🪄</span>Картинка пока не создана</div>';
      if (e.code === 'NO_KEY') openKey();
      showMsg('#workMsg', e.userMessage || e.message || 'Ошибка генерации.', 'err');
    } finally {
      state.busy = false;
      if (btn) btn.disabled = false;
    }
  }

  /* ---------- init ---------- */
  function init() {
    var mount = $('#app');
    var pageMode = { coloring: 'coloring', petplush: 'petplush', drawing: 'drawing', family: 'family', dollme: 'dollme' }[PAGE];
    mount.innerHTML = headerHtml() + (PAGE === 'studio' ? studioTop() : pageTop(modeById(pageMode))) + '<div class="wrap">' + contactsHtml() + '</div>' + modalHtml();
    bindShell();
    if (PAGE === 'studio') {
      var initial = 'coloring';
      var h = (location.hash || '').replace('#', '');
      MODES.forEach(function (mm) { if (h === mm.id || h === mm.code.replace('/', '')) initial = mm.id; });
      renderPanel(initial);
      $('#modes').addEventListener('click', function (e) {
        var b = e.target.closest('.mode'); if (!b) return;
        renderPanel(b.getAttribute('data-mode'));
        history.replaceState(null, '', '#' + b.getAttribute('data-mode'));
        $('#panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    } else {
      renderPanel(pageMode);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
