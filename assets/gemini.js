/* SKAi Photo Magic — Gemini BYOK client.
   Ключ хранится только в localStorage этого браузера.
   Фото отправляются напрямую с устройства в Google Gemini API. */
(function () {
  'use strict';
  var KEY_NAME = 'skai_gemini_key_v1';
  var MODEL_NAME = 'skai_gemini_model_v1';
  var BASE = 'https://generativelanguage.googleapis.com/v1beta/';
  // Порядок перебора моделей, умеющих возвращать картинку.
  var MODELS = [
    'gemini-2.5-flash-image',
    'gemini-3.1-flash-image',
    'gemini-3.1-flash-lite-image',
    'gemini-nano-banana-2.1',
    'gemini-nano-banana-3',
    'gemini-3-pro-image',
    'gemini-2.0-flash-preview-image-generation'
  ];

  function getKey() { try { return localStorage.getItem(KEY_NAME) || ''; } catch (e) { return ''; } }
  function setKey(k) { try { if (k) localStorage.setItem(KEY_NAME, k.trim()); else localStorage.removeItem(KEY_NAME); } catch (e) {} }
  function savedModel() { try { return localStorage.getItem(MODEL_NAME) || ''; } catch (e) { return ''; } }
  function rememberModel(m) { try { localStorage.setItem(MODEL_NAME, m); } catch (e) {} }

  function headers(key) { return { 'Content-Type': 'application/json', 'x-goog-api-key': key }; }

  function errFrom(status, json) {
    var msg = (json && json.error && json.error.message) || ('HTTP ' + status);
    var e = new Error(msg);
    e.status = status;
    e.apiMessage = msg;
    return e;
  }

  async function readJson(res) {
    var t = await res.text();
    try { return JSON.parse(t); } catch (e) { return { raw: t }; }
  }

  /* Проверка ключа: список моделей. Возвращает {ok, message, imageModels:[...]} */
  async function checkKey(key) {
    key = (key || '').trim();
    if (!key) return { ok: false, message: 'Вставьте ключ в поле.' };
    var res;
    try {
      res = await fetch(BASE + 'models?pageSize=200', { headers: { 'x-goog-api-key': key } });
    } catch (e) {
      return { ok: false, message: 'Нет связи с Google. Проверьте интернет и попробуйте ещё раз.' };
    }
    var json = await readJson(res);
    if (!res.ok) {
      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return { ok: false, message: 'Ключ не подошёл. Проверьте, что он скопирован полностью из Google AI Studio.' };
      }
      return { ok: false, message: 'Google ответил ошибкой: ' + ((json.error && json.error.message) || res.status) };
    }
    var names = (json.models || []).map(function (m) { return String(m.name || '').replace(/^models\//, ''); });
    var img = MODELS.filter(function (m) { return names.indexOf(m) !== -1; });
    var extra = names.filter(function (n) { return /image/i.test(n) && img.indexOf(n) === -1 && !/embed|veo|imagen/i.test(n); });
    return { ok: true, imageModels: img.concat(extra), message: 'Ключ работает!' };
  }

  function extractImage(json) {
    // generateContent
    var cands = json.candidates || [];
    for (var i = 0; i < cands.length; i++) {
      var parts = (cands[i].content && cands[i].content.parts) || [];
      for (var j = 0; j < parts.length; j++) {
        var inl = parts[j].inlineData || parts[j].inline_data;
        if (inl && inl.data) return { mime: inl.mimeType || inl.mime_type || 'image/png', data: inl.data };
      }
    }
    // interactions API
    if (json.output_image && json.output_image.data) return { mime: json.output_image.mime_type || 'image/png', data: json.output_image.data };
    var found = null;
    (function walk(o) {
      if (found || !o || typeof o !== 'object') return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 1000) { found = { mime: o.mime_type || o.mimeType || 'image/png', data: o.data }; return; }
      Object.keys(o).forEach(function (k) { walk(o[k]); });
    })(json);
    return found;
  }

  function textOf(json) {
    var out = [];
    (json.candidates || []).forEach(function (c) {
      ((c.content && c.content.parts) || []).forEach(function (p) { if (p.text) out.push(p.text); });
    });
    return out.join(' ').trim();
  }

  function blockReason(json) {
    if (json.promptFeedback && json.promptFeedback.blockReason) return json.promptFeedback.blockReason;
    var c = (json.candidates || [])[0];
    if (c && c.finishReason && c.finishReason !== 'STOP') return c.finishReason;
    return '';
  }

  async function callGenerateContent(model, key, prompt, images, aspect) {
    var parts = [{ text: prompt }];
    images.forEach(function (im) { parts.push({ inline_data: { mime_type: im.mime, data: im.data } }); });
    var body = { contents: [{ role: 'user', parts: parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } };
    if (aspect) body.generationConfig.imageConfig = { aspectRatio: aspect };
    var res = await fetch(BASE + 'models/' + model + ':generateContent', { method: 'POST', headers: headers(key), body: JSON.stringify(body) });
    var json = await readJson(res);
    if (!res.ok && aspect && res.status === 400) {
      // imageConfig может не поддерживаться моделью — повторим без него
      delete body.generationConfig.imageConfig;
      res = await fetch(BASE + 'models/' + model + ':generateContent', { method: 'POST', headers: headers(key), body: JSON.stringify(body) });
      json = await readJson(res);
    }
    if (!res.ok) throw errFrom(res.status, json);
    return json;
  }

  async function callInteractions(model, key, prompt, images) {
    var input = [{ type: 'text', text: prompt }];
    images.forEach(function (im) { input.push({ type: 'image', data: im.data, mime_type: im.mime }); });
    var res = await fetch(BASE + 'interactions', { method: 'POST', headers: headers(key), body: JSON.stringify({ model: model, input: input }) });
    var json = await readJson(res);
    if (!res.ok) throw errFrom(res.status, json);
    return json;
  }

  /* Генерация. images: [{mime, data(base64 без префикса)}]
     Возвращает {src, model} или бросает ошибку с понятным текстом. */
  async function generate(prompt, images, opts) {
    opts = opts || {};
    var key = getKey();
    if (!key) { var e0 = new Error('NO_KEY'); e0.code = 'NO_KEY'; throw e0; }
    var order = MODELS.slice();
    var sm = savedModel();
    if (sm) { order = [sm].concat(order.filter(function (m) { return m !== sm; })); }
    if (opts.available && opts.available.length) {
      order = order.filter(function (m) { return opts.available.indexOf(m) !== -1; }).concat(opts.available.filter(function (m) { return order.indexOf(m) === -1; }));
    }
    var lastErr = null, sawNotFound = 0;
    for (var i = 0; i < order.length; i++) {
      var model = order[i];
      if (opts.onModel) opts.onModel(model, i);
      var json = null;
      try {
        json = await callGenerateContent(model, key, prompt, images, opts.aspect);
      } catch (e) {
        if (e.status === 404 || (e.status === 400 && /not found|not supported|unknown model/i.test(e.apiMessage || ''))) {
          // попробуем новый Interactions API для этой же модели
          try { json = await callInteractions(model, key, prompt, images); }
          catch (e2) {
            if (e2.status === 401 || e2.status === 403 || e2.status === 429) { lastErr = e2; if (e2.status !== 403 || /quota|limit/i.test(e2.apiMessage)) break; }
            sawNotFound++; lastErr = e2.status ? e2 : e; continue;
          }
        } else {
          lastErr = e;
          if (!e.status) { e.userMessage = 'Нет связи с Google Gemini. Проверьте интернет.'; throw e; }
          if (e.status === 400 && /API key not valid|API_KEY_INVALID/i.test(e.apiMessage)) { e.userMessage = 'Ключ Gemini недействителен. Откройте «Подключить Gemini» и проверьте ключ.'; throw e; }
          if (e.status === 401 || (e.status === 403 && !/quota/i.test(e.apiMessage))) { e.userMessage = 'Google не принял ключ. Проверьте ключ в разделе «Подключить Gemini».'; throw e; }
          if (e.status === 429) { e.userMessage = 'Бесплатный лимит Gemini на сейчас исчерпан. Попробуйте позже или скопируйте готовую команду и сделайте картинку в приложении Gemini.'; throw e; }
          if (e.status >= 500) { continue; }
          continue;
        }
      }
      var img = extractImage(json);
      if (img) {
        rememberModel(model);
        return { src: 'data:' + img.mime + ';base64,' + img.data, model: model };
      }
      var br = blockReason(json);
      var txt = textOf(json);
      lastErr = new Error(br || txt || 'no image');
      lastErr.userMessage = br
        ? 'Gemini не стал создавать эту картинку (ограничение безопасности). Попробуйте другое фото или стиль.'
        : 'Gemini ответил текстом, но без картинки. Попробуйте ещё раз или выберите другой стиль.';
      // если модель вернула только текст — попробуем следующую
    }
    var err = lastErr || new Error('failed');
    if (!err.userMessage) {
      if (sawNotFound && sawNotFound >= order.length - 1) err.userMessage = 'Не удалось найти доступную модель генерации изображений для этого ключа. Скопируйте готовую команду и используйте её в приложении Gemini.';
      else err.userMessage = 'Не получилось создать картинку: ' + (err.apiMessage || err.message || 'ошибка') + '. Попробуйте ещё раз.';
    }
    throw err;
  }

  /* Подготовка фото: уменьшение до maxSide и JPEG, чтобы запрос был лёгким. */
  function fileToImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { resolve({ img: img, url: url }); };
      img.onerror = function () {
        // fallback через FileReader (некоторые форматы)
        URL.revokeObjectURL(url);
        var fr = new FileReader();
        fr.onload = function () {
          var im2 = new Image();
          im2.onload = function () { resolve({ img: im2, url: fr.result }); };
          im2.onerror = function () { reject(new Error('Не удалось открыть это изображение. Выберите фото в формате JPG или PNG.')); };
          im2.src = fr.result;
        };
        fr.onerror = function () { reject(new Error('Не удалось прочитать файл.')); };
        fr.readAsDataURL(file);
      };
      img.src = url;
    });
  }

  async function preparePhoto(file, maxSide) {
    maxSide = maxSide || 1280;
    var r = await fileToImage(file);
    var img = r.img;
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var s = Math.min(1, maxSide / Math.max(w, h));
    var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(h * s));
    var c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, 0, 0, cw, ch);
    var preview = c.toDataURL('image/jpeg', 0.9);
    var full = c.toDataURL('image/jpeg', 0.92);
    if (r.url && r.url.indexOf('blob:') === 0) URL.revokeObjectURL(r.url);
    return { preview: preview, mime: 'image/jpeg', data: full.split(',')[1], width: cw, height: ch, canvas: c };
  }

  window.SKAI_GEMINI = {
    MODELS: MODELS,
    getKey: getKey, setKey: setKey,
    checkKey: checkKey,
    generate: generate,
    preparePhoto: preparePhoto,
    fileToImage: fileToImage
  };
})();
