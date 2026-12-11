/* Каталог цветов — единый клиентский скрипт. Порядок исходных подключений сохранён. */

/* ========== 01. flower-celebration.js ========== */
/* Botanical Bloom — a one-shot celebration. No dependencies or network. */
(() => {
  'use strict';
  let stopActive = null;
  let sprites = null;
  const motion = () => window.matchMedia('(prefers-reduced-motion: reduce)');
  const rand = (a,b) => a + Math.random()*(b-a);
  const palette = [
    ['#fff3f1','#f3a5bd','#b94d82','#fbe6a6'],
    ['#f9efff','#c8a9e3','#8060b0','#ffedb9'],
    ['#fffaf0','#f5d6a0','#cd9552','#fff1ac'],
    ['#fffdfa','#ece9ed','#bcb7cd','#f5d176'],
    ['#fff0dd','#ffb18b','#d66a75','#ffe8a0']
  ];
  function sprite(draw) {
    const c=document.createElement('canvas'); c.width=c.height=128;
    const g=c.getContext('2d'); g.translate(64,64); draw(g); return c;
  }
  function petal(g,r,len,w,colors) {
    const p=g.createLinearGradient(-w, -r, w, -r-len);
    p.addColorStop(0,colors[2]); p.addColorStop(.43,colors[1]); p.addColorStop(1,colors[0]);
    g.beginPath(); g.moveTo(0,-r);
    g.bezierCurveTo(-w,-r-len*.38,-w*1.12,-r-len*.88,0,-r-len);
    g.bezierCurveTo(w*1.12,-r-len*.88,w,-r-len*.38,0,-r);
    g.fillStyle=p; g.fill(); g.strokeStyle='rgba(255,255,255,.55)'; g.lineWidth=1.15; g.stroke();
    g.beginPath(); g.moveTo(0,-r-4); g.quadraticCurveTo(-w*.26,-r-len*.48,-w*.16,-r-len*.83);
    g.strokeStyle='rgba(255,255,255,.34)'; g.lineWidth=1.5; g.stroke();
  }
  function flower(colors,layered) { return sprite(g=>{
    g.shadowColor='rgba(73,50,59,.20)'; g.shadowBlur=3; g.shadowOffsetY=2;
    const n=layered?9:5;
    for(let i=0;i<n;i++){g.save();g.rotate(i*2*Math.PI/n);petal(g,1,51,layered?17:29,colors);g.restore();}
    g.shadowBlur=0;g.shadowOffsetY=0;
    if(layered)for(let i=0;i<7;i++){g.save();g.rotate((i+.5)*2*Math.PI/7);petal(g,0,31,14,colors);g.restore();}
    const p=g.createRadialGradient(-3,-4,1,0,0,12);p.addColorStop(0,'#fffbe1');p.addColorStop(.5,colors[3]);p.addColorStop(1,'#a97b3d');
    g.beginPath();g.arc(0,0,layered?8:11,0,2*Math.PI);g.fillStyle=p;g.fill();
    for(let i=0;i<9;i++){g.beginPath();g.arc(6*Math.cos(i*2*Math.PI/9),6*Math.sin(i*2*Math.PI/9),1.25,0,2*Math.PI);g.fillStyle='#fffae5';g.fill();}
  }); }
  function petalSprite(colors) { return sprite(g=>{g.translate(0,27);petal(g,0,73,28,colors);}); }
  function leaf() {return sprite(g=>{
    g.rotate(.6); const p=g.createLinearGradient(-25,-40,30,40);p.addColorStop(0,'#e5efb7');p.addColorStop(.4,'#a7c77f');p.addColorStop(1,'#527746');
    g.beginPath();g.moveTo(0,43);g.bezierCurveTo(-45,15,-26,-30,0,-51);g.bezierCurveTo(32,-27,45,14,0,43);g.fillStyle=p;g.fill();g.strokeStyle='#e6efc6';g.lineWidth=1.4;g.stroke();
    g.beginPath();g.moveTo(0,40);g.quadraticCurveTo(-8,-4,0,-40);g.strokeStyle='rgba(246,255,213,.65)';g.lineWidth=2;g.stroke();
  });}
  function getSprites(){return sprites ||= {flowers:palette.map((p,i)=>flower(p,i%2===1)),petals:palette.map(petalSprite),leaf:leaf()};}
  function play(){
    if(stopActive)stopActive();
    const mq=motion(); if(mq.matches||document.hidden||!document.body)return;
    const canvas=document.createElement('canvas'); const ctx=canvas.getContext('2d');if(!ctx)return;
    canvas.setAttribute('aria-hidden','true');canvas.id='botanical-bloom-canvas';
    Object.assign(canvas.style,{position:'fixed',inset:'0',width:'100%',height:'100%',pointerEvents:'none',zIndex:'2147483647'});
    document.body.appendChild(canvas);
    const art=getSprites();let w,h,dpr,raf=0,stopped=false;
    function resize(){w=window.innerWidth;h=window.innerHeight;dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);}
    resize();
    const count=w<600?44:64; const particles=[];
    for(let i=0;i<count;i++){
      const side=i%2===0?1:-1;const wave=Math.floor(i/2)%3; const kind=Math.random();
      const image=kind<.46?art.flowers[i%5]:kind<.84?art.petals[i%5]:art.leaf;
      const size=kind<.46?rand(23,39):kind<.84?rand(15,27):rand(15,24);
      particles.push({side,image,size,delay:wave*.16+rand(0,.14),life:rand(2.15,2.85),x:rand(-.018,.06),y:rand(.69,.86),vx:rand(.065,.25),vy:rand(.89,1.1),gravity:rand(.76,1.02),rot:rand(-Math.PI,Math.PI),spin:rand(-1.6,1.6),phase:rand(0,Math.PI*2),drift:rand(.006,.021)});
    }
    function stop(){if(stopped)return;stopped=true;cancelAnimationFrame(raf);canvas.remove();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',onVisibility);if(mq.removeEventListener)mq.removeEventListener('change',onMotion);else mq.removeListener?.(onMotion);if(stopActive===stop)stopActive=null;}
    function onVisibility(){if(document.hidden)stop();} function onMotion(){if(mq.matches)stop();}
    stopActive=stop;window.addEventListener('resize',resize,{passive:true});document.addEventListener('visibilitychange',onVisibility);if(mq.addEventListener)mq.addEventListener('change',onMotion);else mq.addListener?.(onMotion);
    let start=null;
    function frame(now){if(stopped)return;if(start===null)start=now;const elapsed=(now-start)/1000;ctx.clearRect(0,0,w,h);let remaining=false;
      for(const p of particles){const t=elapsed-p.delay;if(t>=p.life)continue;remaining=true;if(t<0)continue;
        // Bounded side arcs keep the order card legible. Time-based motion.
        const inward=p.x+p.vx*(1-Math.exp(-1.9*t))/.95;
        const sway=Math.sin(t*3+p.phase)*p.drift*Math.min(t,1);
        const x=(p.side===1?inward+sway:1-inward-sway)*w;
        const y=(p.y-p.vy*t+.5*p.gravity*t*t)*h;
        const alpha=Math.min(1,t/.12,Math.max(0,(p.life-t)/.55));
        const size=p.size*(.76+.24*Math.min(1,t/.22));
        ctx.save();ctx.translate(x,y);ctx.rotate(p.rot+p.spin*t+Math.sin(t*2.7+p.phase)*.18);ctx.scale(.78+.22*Math.cos(t*2+p.phase),1);ctx.globalAlpha=alpha;ctx.drawImage(p.image,-size/2,-size/2,size,size);ctx.restore();
      }
      if(remaining&&elapsed<3.6)raf=requestAnimationFrame(frame);else stop();
    }
    raf=requestAnimationFrame(frame);
  }
  window.FlowerCelebration=Object.freeze({play,stop(){stopActive?.();}});
})();
;

/* ========== 02. catalog-data.js ========== */
globalThis.FLOWER_CATALOG_DATA = [
  { id: 'CL01', isHit: true, category: 'Калибрахоа', subtype: 'Простые', title: 'Conga Pink Kiss', image: './flower/no-photo.svg?v=2' },
  { id: '19', category: 'Калибрахоа', subtype: 'Без подвида', title: 'Калибрахоа Colibri Double Violet замена Aloha Purple', image: './flower/no-photo.svg?v=2' },
  { id: 'CL02', isNew: true, category: 'Калибрахоа', subtype: 'Махровые', title: 'Double Grapefruit', image: './flower/no-photo.svg?v=2' },
  { id: 'PT01', category: 'Петунии', subtype: 'Ампельные', title: 'Shock Wave Denim', image: './flower/no-photo.svg?v=2' },
  { id: 'CL03', category: 'Калибрахоа', subtype: 'Простые', title: 'Strawberry Parfait', image: './flower/no-photo.svg?v=2' },
  { id: 'PT02', category: 'Петунии', subtype: 'Ампельные', title: 'Tidal Wave Silver', image: './flower/no-photo.svg?v=2' },
  { id: 'CL04', category: 'Калибрахоа', subtype: 'Махровые', title: 'Double Desert Rose', image: './flower/no-photo.svg?v=2' },
  { id: 'PT03', category: 'Петунии', subtype: 'Ампельные', title: 'Purple Tie-Dye', image: './flower/no-photo.svg?v=2' },
  { id: 'BG01', category: 'Бегонии', subtype: 'Махровые', title: 'Нежно-розовая', image: './flower/no-photo.svg?v=2' },
  { id: 'LB01', category: 'Лобелии', subtype: 'Ампельные', title: 'Голубая россыпь', image: './flower/no-photo.svg?v=2' },
  { id: 'LB02', category: 'Лобелии', subtype: 'Кустовые', title: 'Riviera Marine Blue', image: './flower/no-photo.svg?v=2' }
];
;

/* ========== 03. catalog-model.js ========== */
(function (root) {
  'use strict';
  const normalizeText = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ru').replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();
  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  function safeImage(value) {
    const text = clean(value);
    if (/^(?:\.\/)?flower\/no-photo\.svg(?:\?v=\d+)?$/.test(text)) return true;
    return /^(https?:\/\/|(?:\.\/)?assets\/)/i.test(text) && !/[<>"\x00-\x1f]/.test(text) && !text.includes('..');
  }
  function normalizeCatalog(rows) {
    if (!Array.isArray(rows) || !rows.length) throw new Error('Каталог пуст. Добавьте хотя бы одну строку.');
    if (rows.length > 5000) throw new Error('В одном файле можно загрузить до 5000 цветов.');
    const seen = new Set();
    return rows.map((row, index) => {
      const id = clean(row.id);
      if (!id || seen.has(id)) throw new Error(`Строка ${index + 2}: ID отсутствует или повторяется.`);
      seen.add(id);
      const category = clean(row.category);
      const title = clean(row.title);
      if (!category) throw new Error(`Строка ${index + 2}: укажите раздел (category).`);
      if (!title) throw new Error(`Строка ${index + 2}: укажите название.`);
      if (!safeImage(row.image)) throw new Error(`Строка ${index + 2}: фото должно быть ссылкой https:// или файлом assets/.`);
      return { id, category, subtype: clean(row.subtype) || 'Без подвида', title, image: clean(row.image) };
    });
  }
  const getCategories = rows => [...new Set(rows.map(row => row.category))];
  const getSubtypes = (rows, category) => [...new Set(rows.filter(row => !category || row.category === category).map(row => row.subtype))];
  function filterProducts(rows, options = {}) {
    const words = normalizeText(options.query).split(' ').filter(Boolean);
    const favorites = new Set(options.favorites || []);
    const filtered = rows.filter(row =>
      (!options.category || row.category === options.category) &&
      (!options.subtype || row.subtype === options.subtype) &&
      (!options.favoritesOnly || favorites.has(row.id)) &&
      words.every(word => normalizeText(`${row.title} ${row.category} ${row.subtype} ${row.id}`).includes(word)));
    return options.sort === 'name' ? filtered.sort((a, b) => a.title.localeCompare(b.title, 'ru')) : filtered;
  }
  function parseCatalogCSV(input) {
    const source = String(input).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const first = source.split('\n')[0];
    const delimiter = first.includes(';') ? ';' : first.includes('\t') ? '\t' : ',';
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < source.length; i++) {
      const character = source[i];
      if (character === '"') {
        if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
        else quoted = !quoted;
      } else if (character === delimiter && !quoted) { row.push(cell); cell = ''; }
      else if (character === '\n' && !quoted) {
        row.push(cell);
        if (row.some(value => value.trim())) rows.push(row);
        row = []; cell = '';
      } else cell += character;
    }
    if (quoted) throw new Error('В таблице не закрыты кавычки. Проверьте CSV.');
    row.push(cell);
    if (row.some(value => value.trim())) rows.push(row);
    const aliases = { id: 'id', 'ид': 'id', 'номер': 'id', category: 'category', 'раздел': 'category', subtype: 'subtype', 'подвид': 'subtype', title: 'title', 'название': 'title', image: 'image', 'фото': 'image' };
    const headers = (rows.shift() || []).map(value => aliases[normalizeText(value)]);
    if (!['id', 'category', 'title', 'image'].every(key => headers.includes(key))) throw new Error('Нужны столбцы: ID, Раздел, Подвид, Название, Фото.');
    return normalizeCatalog(rows.map(cells => Object.fromEntries(headers.flatMap((key, index) => key ? [[key, cells[index]]] : []))));
  }
  function sanitizeCart(value, rows) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const ids = new Set(rows.map(row => row.id));
    return Object.fromEntries(Object.entries(value).filter(([id, qty]) => ids.has(id) && Number.isInteger(Number(qty)) && Number(qty) > 0).map(([id, qty]) => [id, Math.min(99, Number(qty))]));
  }
  function changeQuantity(cart, id, delta, rows) {
    const next = sanitizeCart(cart, rows);
    if (!rows.some(row => row.id === id)) return next;
    const qty = Math.max(0, Math.min(99, (next[id] || 0) + delta));
    if (qty) next[id] = qty;
    else delete next[id];
    return next;
  }
  const api = { normalizeText, normalizeCatalog, getCategories, getSubtypes, filterProducts, parseCatalogCSV, sanitizeCart, changeQuantity };
  root.FlowerCatalog = api;
  if (typeof module !== 'undefined') module.exports = api;
})(globalThis);
;

/* ========== 04. flower-config.js ========== */
// Публичный URL отдельного веб-приложения Apps Script каталога цветов.
// Пока адрес пуст, работает только локальный демонстрационный режим.
// Отдельный опубликованный адрес цветов, не адрес томатов.
window.FLOWER_CATALOG_ENDPOINT = "https://script.google.com/macros/s/AKfycbwoi-LHoVguEZ6QxNoeAI2BfyLkcCtDbvB8mYruneev1fc57t7mV-Mzj-Pq-8CmZ0voJQ/exec";
;

/* ========== 05. flower-prototype.js ========== */
/* Read-only data boundary. Demo and online catalogues never share cached data or carts. */
(() => {
  const DATA_KEY = 'flowerCatalogDataV2';
  const SOURCE = 'flowers-catalog-20444989-v2';
  const PHOTO_PLACEHOLDER = './flower/no-photo.svg?v=2';
  const configuredEndpoint = String(window.FLOWER_CATALOG_ENDPOINT || '').trim();
  const isOnline = Boolean(configuredEndpoint);
  const cacheKey = isOnline ? 'flowerOnlineCatalogCacheV2' : 'flowerCatalogCacheV1';
  const cartKey = isOnline ? 'flowerOnlineCartV1' : 'flowerCart';
  const cartRemovalsKey = isOnline ? 'flowerOnlineCartRemovalsV1' : 'flowerCartRemovalsV1';
  const model = window.FlowerCatalog;
  let custom = null, onlineProducts = [];
  if (!isOnline) {
    try { custom = model.normalizeCatalog(JSON.parse(localStorage.getItem(DATA_KEY) || 'null')); }
    catch { /* The bundled example is used if no valid table was imported. */ }
  }
  function getProducts() {
    if (isOnline) return onlineProducts;
    return (custom || window.FLOWER_CATALOG_DATA).map(product => ({
      ...product,
      description: '',
      available: true,
      price: Number(product.price) || 100,
      isHit: product.isHit === true,
      isNew: product.isNew === true,
    }));
  }
  function remoteEndpoint() {
    let url;
    try { url = new URL(configuredEndpoint); }
    catch { throw new Error('Укажите адрес веб-приложения Apps Script.'); }
    if (url.origin !== 'https://script.google.com' ||
        !/^\/(?:macros\/s|a\/macros\/[^/]+\/s)\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) ||
        url.username || url.password || url.search || url.hash) {
      throw new Error('Нужен адрес Apps Script каталога цветов, заканчивающийся на /exec.');
    }
    return url;
  }
  function readOnlyRequest(url, options) {
    if (String(options.method || 'GET').toUpperCase() !== 'GET') {
      throw new Error('Оформление заказов пока не подключено.');
    }
    const request = new URL(url, location.href);
    const expected = new URL('./flower-prototype-api', location.href);
    if (request.origin !== expected.origin || request.pathname !== expected.pathname ||
        [...request.searchParams.keys()].some(key => !['availability','refresh','_'].includes(key)) ||
        (request.searchParams.has('availability') && request.searchParams.get('availability') !== '1')) {
      throw new Error('Доступно только чтение каталога цветов.');
    }
    return request;
  }
  function clean(value) {
    return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  }
  function itemId(value, seen) {
    const id = String(value ?? '').trim();
    if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id)) ||
        Number(id) <= 0 || String(Number(id)) !== id || seen.has(id)) {
      throw new Error('В каталоге неверный или повторяющийся номер сорта.');
    }
    seen.add(id);
    return id;
  }
  function productImage(value) {
    try {
      const url = new URL(String(value || '').trim());
      if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
    } catch { /* Фото отсутствует. */ }
    return PHOTO_PLACEHOLDER;
  }
  function acceptOnlineResponse(data, availabilityOnly) {
    if (!data || data.source !== SOURCE) throw new Error('Этот адрес не относится к каталогу цветов.');
    if (data.seasonClosed === true && data.code === 'SEASON_CLOSED') {
      onlineProducts = [];
      return {source: SOURCE, success: false, seasonClosed: true, code: 'SEASON_CLOSED'};
    }
    if (data.success !== true) throw new Error('Не удалось прочитать каталог цветов из таблицы.');
    const seen = new Set();
    if (availabilityOnly) {
      if (!Array.isArray(data.availability)) throw new Error('Некорректное наличие цветов.');
      const availability = data.availability.map(item => {
        if (!item || typeof item.available !== 'boolean') throw new Error('Некорректное наличие цветов.');
        return {id: itemId(item.id, seen), available: item.available};
      });
      return {source: SOURCE, success: true, availability};
    }
    if (!Array.isArray(data.products) || data.products.length > 5000) throw new Error('Некорректный каталог цветов.');
    const products = data.products.map(item => {
      if (!item || !clean(item.title) || typeof item.available !== 'boolean' ||
          typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price <= 0) {
        throw new Error('Некорректные данные сорта.');
      }
      return {
        id: itemId(item.id, seen), title: clean(item.title), image: productImage(item.image),
        price: item.price, available: item.available, category: clean(item.category),
        subtype: '', description: '', isHit: false, isNew: false
      };
    });
    onlineProducts = products;
    const interval=(value,fallback)=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:fallback;
    return {source: SOURCE, success: true, products,
      availabilityRefreshSeconds:interval(data.availabilityRefreshSeconds,0),
      catalogFullRefreshSeconds:interval(data.catalogFullRefreshSeconds,60)};
  }
  async function readOnline(request, timeoutMs) {
    const endpoint = remoteEndpoint();
    const availabilityOnly = request.searchParams.get('availability') === '1';
    if (availabilityOnly) endpoint.searchParams.set('availability', '1');
    if (request.searchParams.has('refresh')) endpoint.searchParams.set('refresh', '1');
    if (request.searchParams.has('_')) endpoint.searchParams.set('_', String(Date.now()));
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.max(1, Number(timeoutMs) || 12000));
    try {
      const response = await fetch(endpoint.href, {
        method: 'GET', credentials: 'omit', redirect: 'follow', cache: 'no-store', signal: controller.signal
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return acceptOnlineResponse(await response.json(), availabilityOnly);
    } catch (error) {
      if (error?.name === 'AbortError') {
        const timeoutError = new Error('Сервер отвечает слишком долго');
        timeoutError.code = 'REQUEST_TIMEOUT';
        throw timeoutError;
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
  function requireDemoMode() {
    if (isOnline) throw new Error('Онлайн-каталог изменяется только в Google Таблице.');
  }
  window.FlowerPrototype = Object.freeze({
    getProducts, isOnline, source: SOURCE, cacheKey, cartKey, cartRemovalsKey, photoPlaceholder: PHOTO_PLACEHOLDER,
    async readRequest(url, options = {}, timeoutMs = 12000) {
      const request = readOnlyRequest(url, options);
      if (isOnline) return readOnline(request, timeoutMs);
      const products = getProducts();
      if (request.searchParams.get('availability') === '1') return { availability: products.map(({ id, available }) => ({ id, available })) };
      return { products, availabilityRefreshSeconds: 0, catalogFullRefreshSeconds: 0 };
    },
    replace(rows) {
      requireDemoMode();
      const next = model.normalizeCatalog(rows);
      localStorage.setItem(DATA_KEY, JSON.stringify(next));
      custom = next;
      localStorage.removeItem(cacheKey);
      return getProducts();
    },
    restore() {
      requireDemoMode();
      localStorage.removeItem(DATA_KEY);
      localStorage.removeItem(cacheKey);
      custom = null;
      return getProducts();
    },
  });
})();
;

/* Botanical Smart Photo 2.0 — presentation URLs only, source data unchanged. */
function flowerPhotoUrl(value, size = '') {
  const source = String(value || '');
  try {
    const url = new URL(source);
    if (url.origin !== 'https://server-flower.duckdns.org' || url.username || url.password ||
        !/^\/api\/files\/[^/]+\/[^/]+\/[^/]+$/.test(url.pathname) ||
        url.searchParams.has('token') || url.searchParams.has('__vpn_test')) return source;
    if (size === '400x0' || size === '800x0') url.searchParams.set('thumb', size);
    else url.searchParams.delete('thumb');
    return url.href;
  } catch { return source; }
}
function flowerPhotoFallback(img, original, placeholder) {
  const current = img.getAttribute('src');
  if (!current || current === placeholder) return;
  const full = flowerPhotoUrl(original);
  if (full && current !== full) img.src = full;
  else if (placeholder) img.src = placeholder;
}

/* ========== 06. flower-ui.js ========== */
/* Only flower grouping, table import and tile-to-original-popup controls. */
(() => {
  let category = '', subtype = '', currentProducts = [], activeCard = null, purchaseObserver = null;
  let popupPhotoGeneration = 0, popupPhotoLoader = null;
  function cancelPopupPhoto() {
    popupPhotoGeneration++;
    if (popupPhotoLoader) { popupPhotoLoader.onload = popupPhotoLoader.onerror = null; popupPhotoLoader.removeAttribute('src'); popupPhotoLoader = null; }
  }
  const $ = id => document.getElementById(id);
  const model = window.FlowerCatalog;
  // Переносим одну и ту же кнопку, сохраняя её обработчик и счётчик.
  function positionSavedOrdersBanner(wide) {
    const header = document.querySelector('.header');
    const banner = $('savedOrdersBanner');
    if (!header || !banner) return;
    if (wide && banner.parentElement !== header) header.append(banner);
    if (!wide && banner.parentElement === header) header.after(banner);
  }
  const wideHeader = window.matchMedia?.('(min-width: 700px)');
  if (wideHeader) {
    positionSavedOrdersBanner(wideHeader.matches);
    wideHeader.addEventListener?.('change', event => positionSavedOrdersBanner(event.matches));
  }
  let panelPressPending = null;
  function afterPanelPress(control, action, stillCurrent) {
    if (!control || typeof action !== 'function') return;
    const available = () => control.isConnected !== false && !control.disabled && !control.hidden &&
      control.getAttribute?.('aria-disabled') !== 'true' &&
      (!control.getClientRects || control.getClientRects().length > 0);
    if (panelPressPending || !available()) return;
    const mobile = window.matchMedia?.('(pointer: coarse), (max-width: 700px)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!mobile || reduced) { action(0); return; }
    const duration = 100;
    panelPressPending = control;
    control.classList.add('flower-panel-press');
    setTimeout(() => {
      panelPressPending = null;
      control.classList.remove('flower-panel-press');
      if (typeof stillCurrent === 'function' ? stillCurrent() : available()) action(duration);
    }, duration);
  }
  function buttons(container, values, active, select) {
    const fragment = document.createDocumentFragment();
    for (const value of ['', ...values]) {
      const button = document.createElement('button');
      button.type = 'button';
      const label = document.createElement('span');
      label.textContent = value || 'Все';
      button.append(label);
      button.setAttribute('aria-pressed', String(value === active));
      button.setAttribute('aria-label', value || 'Все цветы');
      button.title = value || 'Все цветы';
      button.className = 'flower-filter' + (!value ? ' flower-filter-all' : '') + (value === active ? ' active' : '');
      button.addEventListener('click', () => select(value, button));
      fragment.appendChild(button);
    }
    container.replaceChildren(fragment);
  }
  function formatTileTitle(title) {
    if (title.querySelector('.flower-replacement')) return;
    const words = [...title.querySelectorAll('.product-title-word')];
    const replacementAt = words.findIndex(word => /^замена:?$/iu.test(word.textContent.trim()));
    if (replacementAt <= 0 || replacementAt >= words.length - 1) return;
    const suffix = document.createElement('span');
    suffix.className = 'flower-replacement';
    suffix.textContent = words.slice(replacementAt).map(word => word.textContent).join(' ');
    words.slice(replacementAt).forEach(word => word.remove());
    title.appendChild(suffix);
  }
  // Порядок фильтров не зависит от расположения строк в Google Таблице.
  const FLOWER_SECTION_ORDER = Object.freeze([
    'Петунии',
    'Калибрахоа',
    'Колеусы',
    'Пеларгонии',
    'Бегонии',
    'Хризантемы',
    'Фуксии',
    'Вербены',
    'Немезии',
    'Остеоспермумы',
    'Бакопы',
    'Георгины',
    'Алиссумы',
    'Лантаны',
    'Ангелонии',
    'Лобелии',
    'Биденсы',
    'Диасции',
    'Сцеволы',
    'Гвоздики',
    'Гелиотропы',
    'Джеймсбриттении',
    'Аргирантемумы',
    'Декоративно-лиственные',
    'Суккуленты',
    'Пряные и ароматные',
    'Другие цветущие',
  ]);
  const sectionRank = new Map(FLOWER_SECTION_ORDER.map((name, index) => [name, index]));
  function sortCategories(values) {
    const otherRank = sectionRank.get('Другие цветущие');
    const rank = name => sectionRank.get(name) ?? otherRank - 0.5;
    return [...values].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ru'));
  }
  function renderCategories(rows = currentProducts) {
    currentProducts = rows;
    const categories = sortCategories(model.getCategories(rows).filter(Boolean));
    if (!categories.includes(category)) category = '';
    subtype = '';
    buttons($('flowerCategories'), categories, category, (value, control) => {
      afterPanelPress(control, () => {
        category = value; subtype = ''; renderCategories(); applyProductSearch();
        const menu = $('flowerCategoryMenu'), toggle = $('flowerCategoryToggle');
        if (menu?.open) {
          menu.open = false;
          toggle.setAttribute('aria-expanded', 'false');
          toggle.focus({preventScroll: true});
        }
      });
    });
    $('flowerCategoryLabel').textContent = category;
    $('flowerCategoryLabel').hidden = !category;
    $('flowerSubtypes').replaceChildren();
    $('flowerSubtypes').hidden = true;
    document.querySelectorAll('.product-title').forEach(formatTileTitle);
  }
  function syncPurchase() {
    if (!activeCard?.isConnected) return;
    const source = activeCard.querySelector('.product-right');
    const clone = source.cloneNode(true);
    clone.classList.add('flower-popup-controls');
    const unavailable = activeCard.dataset.available === 'false';
    const inCart = !unavailable && getCartQuantity(activeCard.dataset.productId) > 0;
    $('popup').classList.toggle('flower-popup-in-cart', inCart);
    clone.querySelector('.controls').hidden = !inCart;
    const addButton = clone.querySelector('.add-btn');
    addButton.hidden = inCart;
    if (unavailable) {
      addButton.textContent = 'НЕТ В НАЛИЧИИ';
      addButton.setAttribute('aria-label', 'Нет в наличии');
      addButton.disabled = true;
    }
    for (const name of ['minus', 'plus', 'add-btn']) {
      clone.querySelector('.' + name).addEventListener('click', event => {
        event.stopPropagation();
        activeCard.querySelector('.' + name).click();
        syncPurchase();
      });
    }
    $('flowerPurchase').replaceChildren(clone);
  }
  function openProduct(product, card) {
    purchaseObserver?.disconnect();
    activeCard = card;
    $('popup').dataset.available = card.dataset.available;
    const replacement = card.querySelector('.flower-replacement');
    if (replacement) {
      const mainTitle = [...card.querySelectorAll('.product-title-word')].map(word => word.textContent).join(' ');
      $('popupTitle').replaceChildren(document.createTextNode(mainTitle + ' '), replacement.cloneNode(true));
    }
    const image = $('popupImage');
    cancelPopupPhoto();
    const generation = popupPhotoGeneration;
    image.alt = product.title;
    const original = flowerPhotoUrl(product.image);
    const medium = flowerPhotoUrl(original, '800x0');
    const thumb = flowerPhotoUrl(original, '400x0');
    const placeholder = window.FlowerPrototype?.photoPlaceholder;
    const tile = card.querySelector('.product-image img');
    const preview = tile?.complete && tile.naturalWidth > 0 && tile.getAttribute('src') !== placeholder
      ? tile.getAttribute('src') : '';
    image.onerror = () => flowerPhotoFallback(image, original, placeholder);
    image.src = preview || medium || placeholder;
    if (preview && medium !== preview) {
      const loader = popupPhotoLoader = new Image();
      loader.decoding = 'async';
      loader.fetchPriority = 'high';
      loader.onload = async () => {
        if (typeof loader.decode === 'function') await loader.decode().catch(() => undefined);
        if (generation !== popupPhotoGeneration) return;
        image.src = medium;
        popupPhotoLoader = null;
      };
      loader.onerror = () => { if (generation === popupPhotoGeneration) popupPhotoLoader = null; };
      loader.src = medium;
    }
    const canOpenOriginal = original !== thumb && /^https:\/\//.test(original);
    image.tabIndex = canOpenOriginal ? 0 : -1;
    image.classList.toggle('flower-photo-original-link', canOpenOriginal);
    if (canOpenOriginal) {
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', product.title + ' — открыть оригинал фотографии');
      image.title = 'Открыть оригинал фотографии';
      image.onclick = () => window.open(original, '_blank', 'noopener,noreferrer');
      image.onkeydown = event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); image.onclick(); }
      };
    } else {
      image.removeAttribute('role'); image.removeAttribute('aria-label'); image.removeAttribute('title');
      image.onclick = image.onkeydown = null;
    }
    syncPurchase();
    purchaseObserver = new MutationObserver(syncPurchase);
    purchaseObserver.observe(card.querySelector('.product-right'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled', 'aria-label', 'class'] });
  }
  function openData() {
    const online = window.FlowerPrototype?.isOnline === true;
    $('flowerDataTitle').textContent = online ? 'Важная информация' : 'Таблица каталога';
    $('flowerDemoDataActions').hidden = online;
    $('flowerDataStatus').hidden = online;
    $('flowerDataDialog').showModal();
  }
  function refreshAfterImport(rows) {
    category = ''; subtype = '';
    $('searchInput').value = '';
    applyCatalogProducts(rows);
    renderCategories(rows);
    applyProductSearch();
    updateCart();
  }
  $('closeFlowerData').addEventListener('click', () => afterPanelPress($('closeFlowerData'), () => {
    if ($('flowerDataDialog').open) $('flowerDataDialog').close();
  }));
  $('flowerDataDialog').addEventListener('click', event => {
    if (event.target !== event.currentTarget) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) event.currentTarget.close();
  });
  $('downloadFlowerCSV').addEventListener('click', () => {
    const quote = value => '"' + String(value).replace(/"/g, '""') + '"';
    const rows = [['ID', 'Раздел', 'Подвид', 'Название', 'Фото'], ...currentProducts.map(p => [p.id, p.category, p.subtype, p.title, p.image])];
    const text = '\ufeff' + rows.map(row => row.map(quote).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a'); link.href = url; link.download = 'Каталог Цветов.csv'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  $('flowerCSV').addEventListener('change', async event => {
    const file = event.target.files[0]; if (!file) return;
    const status = $('flowerDataStatus'); status.classList.remove('error');
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Таблица должна быть меньше 5 МБ.');
      const rows = model.parseCatalogCSV(await file.text());
      refreshAfterImport(window.FlowerPrototype.replace(rows));
      status.textContent = `Загружено: ${rows.length}. Разделы и подвиды обновлены.`;
    } catch (error) { status.textContent = error.message; status.classList.add('error'); }
    event.target.value = '';
  });
  $('restoreFlowerDemo').addEventListener('click', () => {
    refreshAfterImport(window.FlowerPrototype.restore());
    $('flowerDataStatus').classList.remove('error');
    $('flowerDataStatus').textContent = 'Пример восстановлен.';
  });
  document.addEventListener('keydown', event => {
    if (event.target.classList?.contains('product') && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault(); event.target.click();
    }
  });
  window.FlowerUI = { renderCategories, formatTileTitle, openProduct, openData, afterPanelPress,
    closeProduct: () => { cancelPopupPhoto(); purchaseObserver?.disconnect(); purchaseObserver = null; activeCard = null; },
    matches: card => (!category || card.dataset.flowerCategory === category) && (!subtype || card.dataset.flowerSubtype === subtype),
    matchesProduct: product => (!category || product.category === category) && (!subtype || product.subtype === subtype),
    hasSelection: () => Boolean(category || subtype),
    resetFilters: () => { category = ''; subtype = ''; renderCategories(); },
  };
})();
;

/* ========== 07. flower-orders.js ========== */
/* Отдельная запись заказов цветов; публичный A:F остаётся в flower-prototype.js. */
(() => {
  'use strict';
  const source = 'flowers-catalog-20444989-v2';
  const ordersSource = 'flowers-orders-20444989-v1';
  const seasonId = 'flowers-2026-2027';
  const endpoint = String(window.FLOWER_CATALOG_ENDPOINT || '').trim();
  const actions = new Set(['order_submit','order_lookup','chat_summaries','chat_activate',
    'chat_history','chat_send','chat_read','chat_recover','chat_attachment','chat_verify_access','realtime_session','chat_push_subscribe']);
  const orderIdPattern = /^(?:#27\d{3,9}|F-\d{4}-\d{6,9})$/;
  const tokenPattern = /^[A-Za-z0-9_-]{43}$/;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const statuses = new Set(['unpaid','debt','paid','issued']);
  const temporaryReadCodes = new Set(['SERVER_UNAVAILABLE','CHAT_UNAVAILABLE','ORDERS_CONFIG_UNAVAILABLE','BUSY','REQUEST_TIMEOUT','NETWORK_ERROR']);
  let cachedConfig = null, configAt = 0, configRequest = null;

  function failure(message, code = 'FLOWER_ORDER_API') {
    return Object.assign(new Error(message), {code});
  }
  function isTemporaryReadFailure(error) {
    return temporaryReadCodes.has(typeof error==='string'?error:error?.code);
  }
  function serverUrl() {
    let url;
    try { url = new URL(endpoint); } catch { throw failure('Оформление в макете недоступно.', 'ORDERS_OFFLINE'); }
    if (url.origin !== 'https://script.google.com' ||
        !/^\/(?:macros\/s|a\/macros\/[^/]+\/s)\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) ||
        url.username || url.password || url.search || url.hash) {
      throw failure('Нужен адрес отдельного веб-приложения цветов.');
    }
    return url;
  }
  async function readJson(url, options, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url.href, {
        ...options, signal:controller.signal, credentials:'omit', redirect:'follow',
        cache:'no-store', referrerPolicy:'no-referrer',
      });
      if (!response.ok) throw failure('Сервис заказов временно недоступен.','NETWORK_ERROR');
      return await response.json();
    } catch (error) {
      if (error?.name === 'AbortError') throw failure('Сервер отвечает слишком долго.', 'REQUEST_TIMEOUT');
      if(error?.code)throw error;
      throw failure(error?.message||'Не удалось получить ответ сервера цветов.','NETWORK_ERROR');
    } finally {
      clearTimeout(timer);
    }
  }
  async function getConfig({fresh = false} = {}) {
    if (!fresh && cachedConfig && Date.now() - configAt < 15000) return cachedConfig;
    if (configRequest) return configRequest;
    const url = serverUrl();
    url.searchParams.set('chat','1');
    url.searchParams.set('action','config');
    configRequest = (async () => {
      const data = await readJson(url, {method:'GET'}, 12000);
      if(data?.source===source&&data.success===false&&data.code==='ORDERS_CONFIG_UNAVAILABLE')
        throw failure(data.message||data.error||'Настройки временно недоступны.','ORDERS_CONFIG_UNAVAILABLE');
      if (data?.source !== source || data.ordersSource !== ordersSource ||
          data.apiVersion !== ordersSource || data.seasonId !== seasonId || data.success !== true ||
          typeof data.prepared !== 'boolean' || typeof data.ordersEnabled !== 'boolean' ||
          typeof data.chatEnabled !== 'boolean') {
        throw failure('Сервер не относится к этому сезону каталога цветов.');
      }
      cachedConfig = Object.freeze({...data});
      configAt = Date.now();
      return cachedConfig;
    })();
    try { return await configRequest; }
    finally { configRequest = null; }
  }
  async function post(action, payload, {timeoutMs = 30000, retry = false} = {}) {
    if (!actions.has(action)) throw failure('Неизвестное действие каталога цветов.');
    // Chat / realtime requests are authenticated and checked by Apps Script.
    // A separate public settings request must not delay every chat operation.
    if (action === 'order_submit' || action === 'order_lookup') {
      const config = await getConfig();
      if (!config.prepared) throw failure('Владелец ещё не подготовил заказы цветов.', 'ORDERS_NOT_PREPARED');
      if (action === 'order_submit') {
        if (!config.ordersEnabled && !retry) throw failure('Каталог закрыт.', 'ORDERS_PAUSED');
        if (!uuidPattern.test(String(payload?.clientRequestId || ''))) throw failure('Не удалось сохранить идентификатор отправки.');
      }
    }
    const result = await readJson(serverUrl(), {
      method:'POST', body:JSON.stringify({...payload, source:ordersSource, action}),
    }, timeoutMs);
    if (result?.source !== source || result.ordersSource !== ordersSource || typeof result.success !== 'boolean') {
      throw failure('Не получено подтверждение от сервера цветов.');
    }
    return result;
  }
  function requestId() {
    if (typeof window.crypto?.randomUUID === 'function') return window.crypto.randomUUID();
    if (typeof window.crypto?.getRandomValues !== 'function') throw failure('Браузер не поддерживает безопасное оформление.');
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2,'0')).join('');
    return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
  }
  function isOrderId(value) { return typeof value === 'string' && orderIdPattern.test(value); }
  function normalizeOrderId(value) {
    let id=String(value||'').trim().toUpperCase();
    if (/^27\d{3,9}$/.test(id)) id='#'+id;
    return isOrderId(id)?id:'';
  }
  function isToken(value) { return typeof value === 'string' && tokenPattern.test(value); }
  function proof(order) {
    if (order?.seasonId !== seasonId || !isOrderId(order.orderId) || !isToken(order.chatToken)) return null;
    return {orderId:order.orderId,chatToken:order.chatToken};
  }
  function proofs(orders) { return (orders || []).map(proof).filter(Boolean).slice(0,10); }
  function normalizeItems(items) {
    if (!Array.isArray(items)) throw failure('Не получен состав заказа.');
    const seen = new Set();
    return items.map(item => {
      if (!item || typeof item.id !== 'string' || !/^[1-9]\d*$/.test(item.id) || seen.has(item.id) ||
          typeof item.title !== 'string' || !item.title.trim() ||
          typeof item.price !== 'number' || !Number.isFinite(item.price) || item.price < 0 ||
          !Number.isSafeInteger(item.qty) || item.qty <= 0) throw failure('Некорректный состав заказа.');
      seen.add(item.id);
      return {id:item.id,title:item.title,price:item.price,qty:item.qty};
    });
  }
  function receivingCity(value) {
    const text=typeof value==='string'?value.trim().replace(/\s+/g,' '):'';
    if (/^Самовывоз$/i.test(text)) return '';
    return text.replace(/^Отправка(?:\s*[•·:–—-]\s*|\s+|$)/i,'').trim();
  }
  function orderPayload(payload) {
    const addon = payload.mode === 'addon';
    const items = normalizeItems((payload.items || []).map(item => ({
      id:String(item.id),title:String(item.title || ''),price:Number(item.price),qty:Number(item.qty)
    }))).sort((a,b) => Number(a.id) - Number(b.id));
    if (!items.length || items.some(item => item.qty > 999)) throw failure('Проверьте количество цветов в заказе.');
    // Этот формат используется и для проверки уже записанной квитанции.
    // Старое тело отправляем без изменений; новая форма уже передаёт город.
    const common = {name:String(payload.name || ''),phone:String(payload.phone || ''),
      pickup:String(payload.pickup || ''),orderLabel:String(payload.orderLabel || ''),
      mode:addon?'addon':'normal',selectedOrderId:addon?payload.selectedOrderId:'',items};
    if (addon) {
      if (!isOrderId(payload.selectedOrderId)) throw failure('Выберите заказ для дозаказа.');
      if (payload.phoneAddon === true) {
        if (!/^(?:7|8)?\d{10}$/.test(common.phone.replace(/\D/g,'')) || payload.chatToken)
          throw failure('Проверьте телефон для дозаказа.');
        common.phoneAddon = true;
      } else {
        if (!isToken(payload.chatToken)) throw failure('Нет подтверждённого доступа к выбранному заказу.');
        common.chatToken = payload.chatToken;
      }
    } else if (payload.customerOrderProof) {
      const {orderId,chatToken}=payload.customerOrderProof;
      if(!isOrderId(orderId)||!isToken(chatToken))throw failure('Нет подтверждённого доступа к сохранённому заказу.');
      common.customerOrderProof={orderId,chatToken};
    }
    return common;
  }
  function normalizeSnapshot(order) {
    const money = key => typeof order?.[key] === 'number' && Number.isFinite(order[key]) && order[key]>=0;
    if (order?.seasonId !== seasonId || !isOrderId(order.orderId) ||
        !Number.isFinite(Date.parse(order.revision)) || !Number.isFinite(Date.parse(order.createdAt)) ||
        typeof order.name !== 'string' || !order.name.trim() || typeof order.pickup !== 'string' ||
        !statuses.has(order.status) || typeof order.statusLabel !== 'string' ||
        typeof order.issued !== 'boolean' || !money('total') || !money('prepayment') || !money('debt')) {
      throw failure('Не получена полная подтверждённая карточка заказа.');
    }
    const items = normalizeItems(order.items);
    if (order.itemCount !== items.reduce((sum,item)=>sum+item.qty,0) || order.varietyCount !== items.length ||
        Math.abs(order.total-items.reduce((sum,item)=>sum+Math.round(item.price*100)*item.qty,0)/100)>0.011) {
      throw failure('Получен неполный состав заказа.');
    }
    return {seasonId,orderId:order.orderId,title:'ЗАКАЗ '+order.orderId,mode:'normal',
      name:order.name,pickup:receivingCity(order.pickup),orderLabel:String(order.orderLabel || ''),
      createdAt:order.createdAt,revision:order.revision,items,total:order.total,totalItems:order.itemCount,
      prepayment:order.prepayment,debt:order.debt,issued:order.issued,status:order.status,statusLabel:order.statusLabel,
      syncState:'confirmed'};
  }
  function mergeOrder(orders, snapshot, {chatToken, phone, requestId, summary} = {}) {
    const confirmed = normalizeSnapshot(snapshot);
    if (!isToken(chatToken)) throw failure('Не получен ключ доступа к заказу.');
    const index = orders.findIndex(order => order.orderId === confirmed.orderId);
    const old = index>=0?orders[index]:null;
    if (old && old.chatToken !== chatToken) throw failure('Заказ принадлежит другому ключу.');
    const newer = !old || Date.parse(confirmed.revision) >= Date.parse(old.revision);
    const next = {...old,...(newer?confirmed:{}),schemaVersion:3,chatToken,
      phone:phone || old?.phone || '',requestIds:Array.from(new Set([...(old?.requestIds || []),...(requestId?[requestId]:[])]))};
    if (newer && summary && summary.orderId === next.orderId) {
      next.chatActive = summary.isActive === true;
      next.unread = Math.max(0, Number(summary.unread) || 0);
      next.unreadTechnical = summary.unreadTechnical === true;
      next.lastMessage = typeof summary.lastMessage === 'string' ? summary.lastMessage : '';
      next.lastAt = typeof summary.lastAt === 'string' ? summary.lastAt : '';
      next.lastMessageId=typeof summary.lastMessageId==='string'?summary.lastMessageId:'';
      next.lastIncomingAt=typeof summary.lastIncomingAt==='string'?summary.lastIncomingAt:next.lastAt;
      next.lastIncomingMessageId=typeof summary.lastIncomingMessageId==='string'?summary.lastIncomingMessageId:'';
      if(Number.isFinite(summary.attachmentRemainingBytes)&&summary.attachmentRemainingBytes>=0)
        next.attachmentRemainingBytes=summary.attachmentRemainingBytes;
      if(Number.isFinite(summary.attachmentBytes)&&summary.attachmentBytes>=0)
        next.attachmentBytes=summary.attachmentBytes;
    }
    const result = [...orders];
    if (index >= 0) result[index] = next;
    else result.unshift(next);
    return result.slice(0,10);
  }
  function reconcileSummaries(orders, requested, response) {
    if (response?.success===false && isTemporaryReadFailure(response.code))
      throw failure(response.message||response.error||'Не удалось обновить заказы.',response.code);
    if (response?.success !== true || response.seasonId !== seasonId ||
        !Array.isArray(response.summaries) || !Array.isArray(response.summaryFailures)) {
      throw failure('Не удалось подтвердить состояние заказов.');
    }
    let updated = [...orders];
    const latest = new Map(requested.map(order=>[order.orderId,order]));
    for (const old of requested) {
      const current = updated.find(order=>order.orderId===old.orderId);
      // Только те заказы, по которым начался запрос. Новую локальную запись
      // или более позднее подтверждение нельзя перетереть поздним ответом.
      if (current !== latest.get(old.orderId) || !proof(old)) continue;
      const matches = response.summaries.filter(entry=>entry?.order?.orderId===old.orderId);
      const errors = response.summaryFailures.filter(entry=>entry?.orderId===old.orderId);
      if (matches.length===1 && !errors.length) {
        try {
          if (matches[0].summary?.orderId !== old.orderId) throw failure('Несовпадение заказа.');
          updated=mergeOrder(updated,matches[0].order,{chatToken:old.chatToken,summary:matches[0].summary});
          continue;
        } catch { /* Неполный ответ не подтверждает состояние. */ }
      }
      // Как в томатах: только явное подтверждение Sheets, без противоречивой
      // карточки в том же ответе, удаляет локальное сохранение заказа.
      if (!matches.length && errors.length===1 && errors[0].code==='ORDER_NOT_FOUND') {
        updated=updated.filter(order=>order!==current);
        continue;
      }
      // Как в исходном каталоге: временный сбой не отменяет последний
      // подтверждённый снимок и не создаёт новую ревизию заказа.
      if(!matches.length&&errors.length===1&&isTemporaryReadFailure(errors[0].code))continue;
      const permanent = !matches.length && errors.length===1 && errors[0].code==='CHAT_ACCESS_DENIED';
      updated=updated.map(order=>order===current?{...order,syncState:permanent?'unavailable':'stale'}:order);
    }
    return updated;
  }
  function statusText(order) {
    if (order.syncState === 'unavailable') return 'ЗАКАЗ НЕДОСТУПЕН';
    return order.statusLabel || '';
  }
  window.FlowerOrders=Object.freeze({isOnline:!!endpoint,source,ordersSource,seasonId,getConfig,post,requestId,
    orderPayload,mergeOrder,reconcileSummaries,proof,proofs,isOrderId,normalizeOrderId,isToken,statusText,receivingCity,isTemporaryReadFailure});
})();
;

/* ========== 08. flower-photo-cache.js ========== */
/* Persistent cache for public product photographs only. */
(() => {
  const serviceWorker = navigator.serviceWorker;
  if (!serviceWorker || !window.isSecureContext) return;
  let urls = [], lastPublishedController = null, lastPublishedUrls = null;

  function publicPhoto(value) {
    try {
      const url = new URL(value);
      if (url.protocol === 'https:' && url.origin !== location.origin &&
          !url.username && !url.password && !url.searchParams.has('__vpn_test')) return url.href;
    } catch { /* Missing photo / local placeholder. */ }
    return '';
  }

  function publish(warm = false) {
    const controller = serviceWorker.controller;
    if (!controller) return false;
    try { controller.postMessage({ type: 'flower-product-photos', urls, warm, diagnostics:Boolean(window.BotanicalPerf) }); }
    catch { return false; }
    lastPublishedController = controller; lastPublishedUrls = urls;
    return true;
  }

  function invalidatePhoto(value) {
    const url = publicPhoto(value);
    if (urls.includes(publicPhoto(flowerPhotoUrl(url)))) {
      try { serviceWorker.controller?.postMessage({ type: 'flower-photo-invalid', url }); }
      catch { /* The browser may have already replaced the worker. */ }
    }
  }

  window.FlowerPhotoCache = {
    updateProducts(products) {
      const next = [...new Set(products.map(product => publicPhoto(flowerPhotoUrl(product.image))).filter(Boolean))];
      if (next.length === urls.length && next.every((url, index) => url === urls[index])) return;
      urls = next;
      publish(false);
    },
    invalidatePhoto,
    async prefetch(batch, refresh = false) {
      const controller = serviceWorker.controller;
      if (!controller || typeof MessageChannel !== 'function') return null;
      // Messages are FIFO from this client: publish the exact public allowlist first.
      if ((lastPublishedController !== controller || lastPublishedUrls !== urls) && !publish(false)) return null;
      return new Promise(resolve => {
        const channel = new MessageChannel();
        const finish = value => { clearTimeout(timer); channel.port1.close(); resolve(value); };
        const timer = setTimeout(() => finish(null), 45000);
        channel.port1.onmessage = event => finish(event.data?.protocol === 3 && Array.isArray(event.data.results) ? event.data.results : null);
        try { controller.postMessage({type:'flower-photo-prefetch', protocol:3, urls:batch, refresh}, [channel.port2]); }
        catch { channel.port2.close(); finish(null); }
      });
    },
  };

  serviceWorker.addEventListener('controllerchange', () => {
    publish(false);
    if (warmRemainingProductImages.state) warmRemainingProductImages();
  });
  serviceWorker.addEventListener('message', event => {
    if (event.data?.type === 'flower-photo-observed') window.BotanicalPerf?.cacheObserved?.(event.data);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') publish();
  });
  serviceWorker.register('./sw.js?v=20261210-recovery11', { scope: './' }).catch(() => undefined);


})();
;

/* ========== 09. script.js ========== */
function vibrate(ms = 20) {
  if ("vibrate" in navigator) {
    navigator.vibrate(ms);
  }
}

let products = [];

const CATALOG_API_URL =
  "./flower-prototype-api";
const CATALOG_CACHE_KEY = window.FlowerPrototype?.cacheKey || "flowerCatalogCacheV1";
const CART_STORAGE_KEY = window.FlowerPrototype?.cartKey || "flowerCart";
const CATALOG_CLIENT_LOOKUP_VERSION = "flowers-orders-v1";
const CATALOG_CACHE_TTL = 60 * 1000;
const CATALOG_VISIBLE_REFRESH_INTERVAL = 60 * 1000;
const CATALOG_AVAILABILITY_REFRESH_INTERVAL = 60 * 1000;
const CATALOG_REQUEST_TIMEOUT = 30 * 1000;
const CATALOG_AVAILABILITY_REQUEST_TIMEOUT = 6500;
const CATALOG_RESUME_REFRESH_AFTER = 0;
// The Apps Script stores the idempotent receipt before it starts the slower
// chat/Firestore relay.  Stop waiting for that relay after 12 seconds and ask
// for the same clientRequestId again: the retry returns the stored receipt and
// can never create a second order or add-on.
const ORDER_SUBMIT_REQUEST_TIMEOUT = 12 * 1000;
const ADDON_SUBMIT_REQUEST_TIMEOUT = 12 * 1000;
const ORDER_RECOVERY_REQUEST_TIMEOUT = 30 * 1000;

let catalogReady = false;
let catalogLastSuccessfulRefreshAt = 0;
let catalogRefreshPromise = null;
let catalogAvailabilityRefreshPromise = null;
let catalogAvailabilityRefreshInterval = CATALOG_AVAILABILITY_REFRESH_INTERVAL;
let catalogAvailabilityRefreshTimer = null;
let catalogFullRefreshInterval = CATALOG_VISIBLE_REFRESH_INTERVAL;
let catalogFullRefreshTimer = null;
let catalogRefreshDeferredForChat = false;
let catalogLastLoadSource = "none";

const ONLINE_ORDERS = window.FlowerOrders?.isOnline === true;
const SAVED_ORDERS_KEY = ONLINE_ORDERS ? "flowerOnlineSavedOrdersV1" : "flowerSavedOrders";
const SAVED_ORDERS_LIMIT = 10;
const ORDER_DRAFT_KEY = ONLINE_ORDERS ? "flowerOnlineOrderDraftV1" : "flowerOrderDraft";
const PENDING_ORDER_REQUEST_KEY = ONLINE_ORDERS ? "flowerOnlinePendingOrderV1" : "flowerPendingOrderRequest";
const PENDING_SHEET_KEY = ONLINE_ORDERS ? "flowerOnlinePendingSheetV1" : "flowerPendingSheet";
const CART_REMOVALS_KEY = window.FlowerPrototype?.cartRemovalsKey || "flowerCartRemovalsV1";
let rejectedOrderItems = [];
const RESET_VERSIONS_KEY = "flowerAppliedResetVersionsV2";
const LEGACY_RESET_VERSION_KEY = "flowerResetVersion";
const STORAGE_RESET_SCHEDULE = [
  {
    version: "2026-season-start",
    date: new Date("2026-09-19T00:00:00+03:00").getTime(),
  },
  {
    version: "2027-06-01",
    date: new Date("2027-06-01T00:00:00+03:00").getTime(),
  },
];

function readAppliedResetVersions() {
  const applied = new Set();

  try {
    const saved = JSON.parse(localStorage.getItem(RESET_VERSIONS_KEY) || "[]");
    if (Array.isArray(saved)) saved.forEach((version) => applied.add(String(version)));
  } catch (error) {
    localStorage.removeItem(RESET_VERSIONS_KEY);
  }

  const legacyVersion = localStorage.getItem(LEGACY_RESET_VERSION_KEY);
  if (legacyVersion) applied.add(legacyVersion);
  return applied;
}

function runScheduledStorageReset(now = Date.now()) {
  // Доступ к оформленному заказу и неподтверждённая отправка не истекают
  // по календарю локального демонстрационного макета.
  if (ONLINE_ORDERS) return false;
  const applied = readAppliedResetVersions();
  const due = STORAGE_RESET_SCHEDULE.filter(
    (reset) => now >= reset.date && !applied.has(reset.version),
  );
  if (!due.length) return false;

  due.forEach((reset) => applied.add(reset.version));
  try {
    localStorage.setItem(RESET_VERSIONS_KEY, JSON.stringify(Array.from(applied)));
  } catch (error) {
    return false;
  }

  [
    SAVED_ORDERS_KEY,
    CART_STORAGE_KEY,
    ORDER_DRAFT_KEY,
    PENDING_SHEET_KEY,
    PENDING_ORDER_REQUEST_KEY,
    CART_REMOVALS_KEY,
    LEGACY_RESET_VERSION_KEY,
  ].forEach((key) => localStorage.removeItem(key));

  if ("caches" in window) {
    void caches.delete("flower-order-png-v1");
  }

  return true;
}

runScheduledStorageReset();

function lockBody() {
  document.body.style.overflow = "hidden";
}

function unlockBody() {
  document.body.style.overflow = "";
}

function formatPhoneInput(phone) {
  let value = String(phone || "").replace(/\D/g, "");
  if (value.length === 2 && value[1] === "7" && value[0] !== "7") {
    value = "7" + value[0];
  }
  if (value.startsWith("8")) value = "7" + value.slice(1);
  if (!value.startsWith("7")) value = "7" + value;
  value = value.substring(0, 11);
  let result = "+7";
  if (value.length > 1) result += " (" + value.substring(1, 4);
  if (value.length >= 5) result += ") " + value.substring(4, 7);
  if (value.length >= 8) result += "-" + value.substring(7, 9);
  if (value.length >= 10) result += "-" + value.substring(9, 11);
  return result;
}

function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "");

  if (digits.length !== 11) return phone;

  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

function normalizeSearchText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/\s+/g, " ")
    .trim();
}

const EN_KEYBOARD_LAYOUT = "qwertyuiop[]asdfghjkl;'zxcvbnm,.";
const RU_KEYBOARD_LAYOUT = "йцукенгшщзхъфывапролджэячсмитьбю";

function convertKeyboardLayout(value) {
  return Array.from(String(value || "").toLowerCase())
    .map((character) => {
      let index = EN_KEYBOARD_LAYOUT.indexOf(character);
      if (index !== -1) return RU_KEYBOARD_LAYOUT[index];

      index = RU_KEYBOARD_LAYOUT.indexOf(character);
      if (index !== -1) return EN_KEYBOARD_LAYOUT[index];

      return character;
    })
    .join("");
}

function getSearchVariants(value) {
  const normalized = normalizeSearchText(value);
  const converted = normalizeSearchText(convertKeyboardLayout(normalized));

  return Array.from(new Set([normalized, converted])).filter(Boolean);
}

function formatVarietyCount(count) {
  const mod100 = count % 100;
  const mod10 = count % 10;

  if (mod100 >= 11 && mod100 <= 14) return count + " сортов";
  if (mod10 === 1) return count + " сорт";
  if (mod10 >= 2 && mod10 <= 4) return count + " сорта";
  return count + " сортов";
}

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function loadSavedOrders() {
  try {
    const value = JSON.parse(localStorage.getItem(SAVED_ORDERS_KEY) || "[]");
    if (!Array.isArray(value)) return [];

    return value
      .filter((order) => order && order.orderId && Array.isArray(order.items) &&
        (!ONLINE_ORDERS || window.FlowerOrders.proof(order)))
      .map(order => ONLINE_ORDERS ? {...order, pickup:window.FlowerOrders.receivingCity(order.pickup), syncState:"stale"} : order)
      .slice(0, SAVED_ORDERS_LIMIT);
  } catch (error) {
    localStorage.removeItem(SAVED_ORDERS_KEY);
    return [];
  }
}

let savedOrders = loadSavedOrders();

function persistSavedOrders() {
  localStorage.setItem(
    SAVED_ORDERS_KEY,
    JSON.stringify(savedOrders.slice(0, SAVED_ORDERS_LIMIT)),
  );
}

function replaceOnlineSavedOrders(nextOrders) {
  // Сначала сохраняем ключ доступа и только потом обновляем экран.
  localStorage.setItem(SAVED_ORDERS_KEY, JSON.stringify(nextOrders));
  savedOrders = nextOrders;
  renderSavedOrdersSummary();
  if (typeof window.onFlowerOrdersUpdated_ === "function") window.onFlowerOrdersUpdated_();
}

function mergeSavedOrderItems(currentItems, addedItems) {
  const merged = new Map();

  [...currentItems, ...addedItems].forEach((item) => {
    const key = String(item.id);
    const previous = merged.get(key);

    if (previous) {
      previous.qty += Number(item.qty) || 0;
      if (item.title) previous.title = item.title;
      if (Number.isFinite(Number(item.price))) previous.price = Number(item.price);
    } else {
      merged.set(key, {
        id: item.id,
        title: String(item.title || ""),
        price: Number(item.price) || 0,
        qty: Number(item.qty) || 0,
      });
    }
  });

  return Array.from(merged.values()).filter((item) => item.qty > 0);
}

function saveOrderSnapshot(snapshot) {
  if (ONLINE_ORDERS) {
    if (!snapshot.serverOrder || snapshot.serverOrder.orderId !== snapshot.orderId)
      throw new Error("Не получена подтверждённая карточка заказа");
    replaceOnlineSavedOrders(window.FlowerOrders.mergeOrder(savedOrders, snapshot.serverOrder, {
      chatToken:snapshot.chatToken, phone:snapshot.phone, requestId:snapshot.clientRequestId,
    }));
    return;
  }
  const orderId = String(snapshot.orderId || "").trim();
  if (!orderId) return;

  const requestId = String(snapshot.clientRequestId || "").trim();
  const existingIndex = savedOrders.findIndex(
    (order) => String(order.orderId) === orderId,
  );

  let nextOrder = {
    schemaVersion: 2,
    seasonId: String(snapshot.seasonId || ""),
    orderId,
    title: String(snapshot.title || "ЗАКАЗ " + orderId),
    mode: snapshot.mode === "addon" ? "addon" : "normal",
    orderLabel: String(snapshot.orderLabel || ""),
    name: String(snapshot.name || ""),
    phone: String(snapshot.phone || ""),
    pickup: String(snapshot.pickup || ""),
    createdAt: snapshot.createdAt || new Date().toISOString(),
    dateLabel: String(snapshot.dateLabel || ""),
    total: Number(snapshot.total) || 0,
    totalItems: Number(snapshot.totalItems) || 0,
    items: (snapshot.items || []).map((item) => ({
      id: item.id,
      title: String(item.title || ""),
      price: Number(item.price) || 0,
      qty: Number(item.qty) || 0,
    })),
    lastSubmissionMode: snapshot.mode === "addon" ? "addon" : "normal",
    lastSubmissionRequestId: requestId,
    lastSubmissionTotal: Number(snapshot.total) || 0,
    lastSubmissionItems: (snapshot.items || []).map((item) => ({
      id: item.id,
      title: String(item.title || ""),
      price: Number(item.price) || 0,
      qty: Number(item.qty) || 0,
    })),
    requestIds: requestId ? [requestId] : [],
  };

  const confirmedNewOrder = snapshot.confirmedNewOrder === true && snapshot.mode !== "addon";
  if (confirmedNewOrder) {
    Object.assign(nextOrder, { status: "unpaid", statusLabel: "НЕ ОПЛАЧЕНО",
      prepayment: 0, debt: nextOrder.total, issued: false });
  }

  if (existingIndex !== -1) {
    const existing = savedOrders[existingIndex];
    const requestIds = Array.isArray(existing.requestIds)
      ? existing.requestIds.map(String)
      : [];

    if (requestId && requestIds.includes(requestId)) return;

    if (nextOrder.mode === "addon") {
      const confirmedOrderTotal = snapshot.orderTotal == null
        ? NaN : Number(snapshot.orderTotal);
      nextOrder = {
        ...existing,
        ...nextOrder,
        title: existing.title || "ЗАКАЗ " + orderId,
        mode: "normal",
        total: Number.isFinite(confirmedOrderTotal)
          ? confirmedOrderTotal
          : (Number(existing.total) || 0) + nextOrder.total,
        totalItems: (Number(existing.totalItems) || 0) + nextOrder.totalItems,
        items: mergeSavedOrderItems(existing.items || [], nextOrder.items),
        requestIds: requestId
          ? Array.from(new Set([...requestIds, requestId]))
          : requestIds,
      };
    }

    savedOrders.splice(existingIndex, 1);
  }

  savedOrders.unshift(nextOrder);
  savedOrders = savedOrders.slice(0, SAVED_ORDERS_LIMIT);
  persistSavedOrders();
  renderSavedOrdersSummary();
  if (confirmedNewOrder && typeof window.initializeSubmittedOrderStatus_ === "function") {
    window.initializeSubmittedOrderStatus_(nextOrder);
  }
  if (snapshot.mode === "addon" && typeof window.refreshChatSummaries_ === "function") {
    // The server has confirmed the add-on: refresh the payment status now,
    // instead of waiting for the next background polling interval.
    void window.refreshChatSummaries_();
  }
}

function createClientRequestId() {
  if (ONLINE_ORDERS) return window.FlowerOrders.requestId();
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return (
    Date.now().toString(36) +
    "-" +
    Math.random().toString(36).slice(2) +
    "-" +
    Math.random().toString(36).slice(2)
  );
}

function getOrderRequestSignature(payload) {
  if (ONLINE_ORDERS) return JSON.stringify(window.FlowerOrders.orderPayload(payload));
  return JSON.stringify({
    name: payload.name,
    phone: payload.phone,
    pickup: payload.pickup,
    mode: payload.mode,
    selectedOrderId: payload.selectedOrderId || "",
    selectedOrderColumn: payload.selectedOrderColumn || "",
    orderLabel: payload.orderLabel || "",
    items: (payload.items || [])
      .map((item) => ({ id: String(item.id), qty: Number(item.qty) || 0 }))
      .sort((a, b) => a.id.localeCompare(b.id, "ru", { numeric: true })),
  });
}

function readPendingOrderRequest() {
  try {
    const pending = JSON.parse(
      localStorage.getItem(PENDING_ORDER_REQUEST_KEY) || "null",
    );

    return pending && pending.id ? pending : ONLINE_ORDERS && pending ? {invalid:true} : null;
  } catch (error) {
    if (ONLINE_ORDERS) return {invalid:true};
    localStorage.removeItem(PENDING_ORDER_REQUEST_KEY);
    return null;
  }
}

function getPendingOrderPayload(pending) {
  if (!pending) return null;
  if (ONLINE_ORDERS) {
    try {
      if (!pending.id || !pending.payload ||
          getOrderRequestSignature(pending.payload) !== pending.signature) return null;
      return window.FlowerOrders.orderPayload(pending.payload);
    } catch { return null; }
  }

  if (pending.payload && typeof pending.payload === "object") {
    return pending.payload;
  }

  try {
    const payload = JSON.parse(String(pending.signature || ""));
    return payload && typeof payload === "object" ? payload : null;
  } catch (error) {
    return null;
  }
}

function getComparableOrderItems(items) {
  return (items || [])
    .map((item) => ({ id: String(item.id), qty: Number(item.qty) || 0 }))
    .filter((item) => item.id && item.qty > 0)
    .sort((a, b) => a.id.localeCompare(b.id, "ru", { numeric: true }));
}

function normalizeComparablePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function getRetryablePendingOrderRequest(phone, items) {
  const pending = readPendingOrderRequest();
  const payload = getPendingOrderPayload(pending);

  if (!pending || !payload) return null;
  if (
    normalizeComparablePhone(payload.phone) !== normalizeComparablePhone(phone)
  ) {
    return null;
  }

  const pendingItems = JSON.stringify(getComparableOrderItems(payload.items));
  const currentItems = JSON.stringify(getComparableOrderItems(items));

  return pendingItems === currentItems ? { ...pending, payload } : null;
}

function getOrCreateClientRequestId(payload, displayItems = []) {
  const signature = getOrderRequestSignature(payload);

  const pending = readPendingOrderRequest();
  if (pending && pending.signature === signature) {
    return String(pending.id);
  }
  if (ONLINE_ORDERS && pending) throw new Error("Сначала проверьте прежнюю отправку.");

  const id = createClientRequestId();
  const savedDisplayItems = (displayItems || []).map((item) => ({
    id: item.id,
    title: String(item.title || ""),
    price: Number(item.price) || 0,
    qty: Number(item.qty) || 0,
  }));
  localStorage.setItem(
    PENDING_ORDER_REQUEST_KEY,
    JSON.stringify({
      id,
      signature,
      payload: JSON.parse(signature),
      displayItems: savedDisplayItems,
      createdAt: new Date().toISOString(),
    }),
  );
  if (ONLINE_ORDERS) {
    renderSavedOrdersSummary();
    window.onFlowerOrdersUpdated_?.();
  }
  return id;
}

function commitConfirmedOrderCart(currentCart, submittedItems, requestId) {
  const itemKey = item => ONLINE_ORDERS ? JSON.stringify([String(item.id),String(item.title || "")]) : String(item.id);
  const submittedById = new Map();
  (submittedItems || []).forEach((item) => {
    const key = itemKey(item);
    submittedById.set(key, (submittedById.get(key) || 0) + (Number(item.qty) || 0));
  });

  let remaining = (currentCart || []).map((item) => {
    const submittedQty = submittedById.get(itemKey(item)) || 0;
    return { ...item, qty: Math.max(0, (Number(item.qty) || 0) - submittedQty) };
  }).filter((item) => item.qty > 0);

  if (ONLINE_ORDERS) {
    const pending = readPendingOrderRequest();
    if (!pending || pending.id !== requestId) return currentCart;
    const before = JSON.stringify(currentCart || []);
    if (pending.cartCommit) {
      // Если ответ уже обрабатывался до перезагрузки, не вычитаем позиции
      // повторно и не перезаписываем последующие изменения корзины.
      remaining = pending.cartCommit.before === before ? pending.cartCommit.after : currentCart;
    } else {
      localStorage.setItem(PENDING_ORDER_REQUEST_KEY,JSON.stringify({...pending,cartCommit:{before,after:remaining}}));
    }
  }
  if (remaining.length) {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(remaining));
  } else {
    localStorage.removeItem(CART_STORAGE_KEY);
  }
  clearClientRequestId(requestId);
  return remaining;
}

function clearClientRequestId(requestId) {
  try {
    const pending = JSON.parse(
      localStorage.getItem(PENDING_ORDER_REQUEST_KEY) || "null",
    );

    if (!pending || String(pending.id) === String(requestId)) {
      localStorage.removeItem(PENDING_ORDER_REQUEST_KEY);
    }
  } catch (error) {
    localStorage.removeItem(PENDING_ORDER_REQUEST_KEY);
  }
  if (ONLINE_ORDERS) {
    renderSavedOrdersSummary();
    window.onFlowerOrdersUpdated_?.();
  }
}
function getClientLookupUrl(phone, requestTime = Date.now()) {
  return (
    CATALOG_API_URL +
    "?phone=" + encodeURIComponent(phone) +
    "&_=" + encodeURIComponent(String(requestTime))
  );
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 12000) {
  if (window.FlowerPrototype) return window.FlowerPrototype.readRequest(url, options, timeoutMs);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error("HTTP " + response.status);
    }

    return await response.json();
  } catch (error) {
    if (error && error.name === "AbortError") {
      const timeoutError = new Error("Сервер отвечает слишком долго");
      timeoutError.code = "REQUEST_TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

async function sendOrderWithRecovery(orderPayload, onRecovery, retry = false) {
  const requestBody = JSON.stringify(orderPayload);
  const requestOptions = {
    method: "POST",
    body: requestBody,
  };
  const initialTimeout = String(orderPayload?.mode || "").toLowerCase() === "addon"
    ? ADDON_SUBMIT_REQUEST_TIMEOUT
    : ORDER_SUBMIT_REQUEST_TIMEOUT;
  if (ONLINE_ORDERS) {
    // Повторяем только временные сбои, с неизменным телом и ID.
    const temporary = code => ["REQUEST_TIMEOUT", "NETWORK_ERROR", "BUSY",
      "SERVER_UNAVAILABLE", "ORDERS_CONFIG_UNAVAILABLE", "CHAT_UNAVAILABLE"].includes(code);
    let result;
    try {
      result = await window.FlowerOrders.post("order_submit", orderPayload, {timeoutMs:initialTimeout,retry});
      if (result?.success !== false || !temporary(result.code)) return result;
    } catch (error) {
      if (!temporary(error?.code)) throw error;
    }
    if (typeof onRecovery === "function") onRecovery();
    if (navigator.onLine === false || document.hidden) {
      throw Object.assign(new Error("Ожидаем восстановления связи"), {code:"NETWORK_ERROR"});
    }
    return window.FlowerOrders.post("order_submit", orderPayload, {
      timeoutMs:ORDER_RECOVERY_REQUEST_TIMEOUT,retry:true,
    });
  }

  try {
    return await fetchJsonWithTimeout(
      CATALOG_API_URL,
      requestOptions,
      initialTimeout,
    );
  } catch (error) {
    if (error?.code !== "REQUEST_TIMEOUT") throw error;
    if (typeof onRecovery === "function") onRecovery();
    // Повторяем тот же запрос с тем же clientRequestId. Сервер вернёт уже
    // сохранённый результат и не создаст второй заказ или второй дозаказ.
    return fetchJsonWithTimeout(
      CATALOG_API_URL,
      requestOptions,
      ORDER_RECOVERY_REQUEST_TIMEOUT,
    );
  }
}

function getOrderResultError(result) {
  if (result?.success === true && result.orderId) return null;
  const error = new Error(result?.error || "Сервер не вернул номер заказа");
  if (result?.success === false && result.writeState === "not_written") {
    error.code = "ORDER_NOT_WRITTEN";
    error.serverCode = result.code;
    error.unavailableItems = Array.isArray(result.unavailableItems)
      ? result.unavailableItems.filter((item) => item && typeof item.id === "string")
      : [];
  }
  return error;
}

function readCatalogCache(allowExpired = false) {
  try {
    const cached = JSON.parse(localStorage.getItem(CATALOG_CACHE_KEY) || "null");
    if (!cached || !cached.savedAt || !cached.data) return null;
    if (window.FlowerPrototype?.isOnline && cached.data.source !== window.FlowerPrototype.source) return null;

    const isFresh = Date.now() - cached.savedAt < CATALOG_CACHE_TTL;
    return isFresh || allowExpired ? cached.data : null;
  } catch (error) {
    localStorage.removeItem(CATALOG_CACHE_KEY);
    return null;
  }
}

function writeCatalogCache(data) {
  try {
    if (isSeasonClosedResponse(data)) {
      localStorage.removeItem(CATALOG_CACHE_KEY);
      return;
    }

    localStorage.setItem(
      CATALOG_CACHE_KEY,
      JSON.stringify({ savedAt: Date.now(), data }),
    );
  } catch (error) {
    console.warn("Каталог не удалось сохранить в кэш", error);
  }
}

async function loadCatalogData({ forceNetwork = false } = {}) {
  if (!forceNetwork) {
    const freshCache = readCatalogCache();
    if (freshCache) {
      catalogLastLoadSource = "fresh-cache";
      return freshCache;
    }
  }

  try {
    const refreshUrl = forceNetwork
      ? `${CATALOG_API_URL}?refresh=${Date.now()}`
      : CATALOG_API_URL;
    const data = await fetchJsonWithTimeout(
      refreshUrl,
      forceNetwork ? { cache: "no-store" } : {},
      CATALOG_REQUEST_TIMEOUT,
    );
    catalogLastLoadSource = "network";
    writeCatalogCache(data);
    return data;
  } catch (error) {
    if (forceNetwork) throw error;

    const fallbackCache = readCatalogCache(true);
    if (fallbackCache) {
      catalogLastLoadSource = "fallback-cache";
      return fallbackCache;
    }
    throw error;
  }
}

/* ELEMENTS */

const catalog = document.getElementById("catalog");

const cartItems = document.getElementById("cartItems");

const sheetItems = document.getElementById("sheetItems");

const cartModal = document.getElementById("cartModal");

const checkoutModal = document.getElementById("checkoutModal");

const sheetModal = document.getElementById("sheetModal");

const popup = document.getElementById("popup");

const popupBox = document.querySelector(".popup-box");

const cartBox = document.querySelector(".cart-box");

const checkoutBox = document.querySelector(".checkout-box");

const sheetBox = document.querySelector(".sheet-box");

const accessibleDialogs = [
  "cartModal",
  "checkoutModal",
  "clientModal",
  "orderSelectModal",
  "orderLabelModal",
  "savedOrdersModal",
  "sheetModal",
  "popup",
  "shareChannelModal",
  "orderChatModal",
  "restoreOrderModal",
]
  .map((id) => document.getElementById(id))
  .filter(Boolean);

const dialogFocusReturn = new WeakMap();
let activeAccessibleDialog = null;

function isDialogVisible(dialog) {
  return !dialog.hidden && getComputedStyle(dialog).display !== "none";
}

function getTopVisibleDialog() {
  return accessibleDialogs.filter(isDialogVisible).at(-1) || null;
}

function getDialogFocusables(dialog) {
  return Array.from(
    dialog.querySelectorAll(
      'button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"]), [role="button"]',
    ),
  ).filter((element) => {
    const style = getComputedStyle(element);
    return !element.hidden && style.display !== "none" && style.visibility !== "hidden";
  });
}

function getPreferredDialogFocus(dialog) {
  const preferredById = {
    cartModal: "cartBackBtn",
    checkoutModal: "checkoutBackBtn",
    clientModal: "newOrderBtn",
    orderSelectModal: "closeOrderSelectBtn",
    orderLabelModal: "orderLabelInput",
    savedOrdersModal: "closeSavedOrdersBtn",
    sheetModal: "saveBtn",
    popup: "popupBack",
    shareChannelModal: "closeShareChannel",
    orderChatModal: "closeOrderChat",
    restoreOrderModal: "closeRestoreOrder",
  };

  const preferred = document.getElementById(preferredById[dialog.id]);
  if (preferred && getComputedStyle(preferred).display !== "none") return preferred;
  return getDialogFocusables(dialog)[0] || dialog;
}

function syncDialogAccessibility() {
  const topDialog = getTopVisibleDialog();

  accessibleDialogs.forEach((dialog) => {
    dialog.setAttribute("aria-hidden", isDialogVisible(dialog) ? "false" : "true");
  });

  if (topDialog === activeAccessibleDialog) return;

  const previousDialog = activeAccessibleDialog;
  activeAccessibleDialog = topDialog;

  if (topDialog) {
    if (!dialogFocusReturn.has(topDialog)) {
      dialogFocusReturn.set(topDialog, document.activeElement);
    }

    requestAnimationFrame(() => {
      if (getTopVisibleDialog() !== topDialog) return;
      // Do not steal focus if the user already tapped a field during opening.
      if ((topDialog === checkoutModal || topDialog === cartModal) && topDialog.contains(document.activeElement)) return;
      const target = getPreferredDialogFocus(topDialog);
      if (topDialog === checkoutModal || topDialog === cartModal) target?.focus({preventScroll:true});
      else target?.focus();
    });
    return;
  }

  if (previousDialog) {
    const returnTarget = dialogFocusReturn.get(previousDialog);
    dialogFocusReturn.delete(previousDialog);
    const fallback = document.getElementById("openCartBtn");
    requestAnimationFrame(() => {
      const target = returnTarget && document.contains(returnTarget)
        ? returnTarget
        : fallback;
      target?.focus();
    });
  }
}

function closeTopDialogFromKeyboard(dialog) {
  if (dialog.id === "cartModal") document.getElementById("cartBackBtn").click();
  else if (dialog.id === "checkoutModal") document.getElementById("checkoutBackBtn").click();
  else if (dialog.id === "popup") document.getElementById("popupBack").click();
  else if (dialog.id === "savedOrdersModal") document.getElementById("closeSavedOrdersBtn").click();
  else if (dialog.id === "orderSelectModal") document.getElementById("closeOrderSelectBtn").click();
  else if (dialog.id === "orderLabelModal") document.getElementById("closeOrderLabelModal").click();
  else if (dialog.id === "shareChannelModal") document.getElementById("closeShareChannel").click();
  else if (dialog.id === "orderChatModal") document.getElementById("closeOrderChat").click();
  else if (dialog.id === "restoreOrderModal") document.getElementById("closeRestoreOrder").click();
  else if (dialog.id === "clientModal") {
    dialog.style.display = "none";
    checkoutModal.style.display = "flex";
    lockBody();
  } else if (dialog.id === "sheetModal") {
    if (savedSheetMode) document.getElementById("closeSavedOrderCardBtn").click();
    else if (phoneAddonReceiptVisible) document.getElementById("saveBtn").click();
  }
}

document.addEventListener("keydown", (event) => {
  const dialog = getTopVisibleDialog();
  if (!dialog) return;

  if (event.key === "Escape") {
    if (orderSending) return;
    event.preventDefault();
    closeTopDialogFromKeyboard(dialog);
    return;
  }

  if (event.key !== "Tab") return;
  const focusables = getDialogFocusables(dialog);

  if (!focusables.length) return;
  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

const dialogObserver = new MutationObserver(syncDialogAccessibility);
accessibleDialogs.forEach((dialog) => {
  dialogObserver.observe(dialog, {
    attributes: true,
    attributeFilter: ["style", "hidden"],
  });
});
syncDialogAccessibility();

function isSeasonClosedResponse(data) {
  return Boolean(
    data &&
      !Array.isArray(data) &&
      (data.seasonClosed === true ||
        data.code === "SEASON_CLOSED" ||
        data.status === "season_closed"),
  );
}

function showCatalogSeasonClosed(fromSubmission = false) {
  document.getElementById("catalog").style.display = "none";
  document.getElementById("catalogClosed").style.display = "block";
  document.getElementById("loadingScreen")?.remove();
  document.querySelector(".header")?.classList.add("season-closed");
  document.getElementById("loadingBlocker")?.remove();

  [
    "cartModal",
    "checkoutModal",
    "clientModal",
    "orderSelectModal",
    "orderLabelModal",
  ].forEach((id) => {
    const modal = document.getElementById(id);
    if (modal) modal.style.display = "none";
  });

  orderSending = false;
  unlockBody();

  if (fromSubmission) {
    showToast("Сезон закрыт. Заказ не был отправлен");
  }
}

function showCatalogSeasonOpen() {
  document.getElementById("catalog").style.removeProperty("display");
  document.getElementById("catalogClosed").style.display = "none";
  document.querySelector(".header")?.classList.remove("season-closed");
  scheduleCatalogWindow();
}

const catalogPdfLink = document.getElementById("catalogPdfLink");

catalogPdfLink?.addEventListener("click", (event) => {
  if (catalogPdfLink.getAttribute("href") === "#") {
    event.preventDefault();
    showToast("PDF-каталог будет добавлен позже");
  }
});

/* CART */

let cart = [];

let catalogScrollPosition = 0;

const savedCart = localStorage.getItem(CART_STORAGE_KEY);

if (savedCart) {
  try {
    const parsedCart = JSON.parse(savedCart);
    cart = Array.isArray(parsedCart) ? parsedCart : [];
  } catch (error) {
    localStorage.removeItem(CART_STORAGE_KEY);
  }
}

function getCartQuantity(productId) {
  const item = cart.find((cartItem) => String(cartItem.id) === String(productId));
  return item ? Number(item.qty) || 0 : 0;
}

function changeCartQuantity(productId, delta) {
  const index = cart.findIndex(
    (item) => String(item.id) === String(productId),
  );

  if (index === -1) return false;

  cart[index].qty = Math.max(0, (Number(cart[index].qty) || 0) + delta);

  if (cart[index].qty === 0) {
    cart.splice(index, 1);
  }

  updateCart();
  return true;
}

function syncProductCardsFromCart() {
  const quantities = new Map(cart.map(item => [String(item.id), Number(item.qty) || 0]));
  document.querySelectorAll(".product").forEach((card) => {
    const inCart = quantities.get(String(card.dataset.productId)) || 0;
    if (cardQuantitySnapshot.get(card) === inCart) return;
    const button = card.querySelector(".add-btn");
    const stamp = card.querySelector(".cart-stamp");

    if (!button || card.classList.contains("out-of-stock")) return;
    cardQuantitySnapshot.set(card, inCart);

    card.classList.toggle("in-cart", inCart > 0);
    button.classList.remove("added");
    button.textContent = inCart > 0 ? "+ Ещё" : "Добавить";
    button.setAttribute(
      "aria-label",
      inCart > 0 ? "Добавить ещё. В корзине " + inCart : "Добавить в корзину",
    );

    if (stamp) {
      stamp.textContent = inCart > 0 ? "Добавлено " + inCart : "";
      stamp.setAttribute("aria-hidden", inCart > 0 ? "false" : "true");
    }

    if (typeof card.setDisplayedQuantity === "function") {
      card.setDisplayedQuantity(inCart > 0 ? inCart : 1);
    }
  });
}

const cardQuantitySnapshot = new WeakMap();

function getCatalogProductsFromResponse(data) {
  const rows = Array.isArray(data) ? data : Array.isArray(data?.products) ? data.products : null;
  const placeholder = window.FlowerPrototype?.isOnline && window.FlowerPrototype.photoPlaceholder;
  if (!rows || !placeholder) return rows;
  // Старый снимок каталога остаётся пригодным, но локальная заглушка
  // отображается в новой версии без подписи.
  return rows.map(product => product?.image === "./flower/no-photo.svg?v=1"
    ? { ...product, image: placeholder } : product);
}

function getCatalogAvailabilityFromResponse(data) {
  const source = Array.isArray(data)
    ? data
    : data && Array.isArray(data.availability)
      ? data.availability
      : null;

  if (!source) return null;

  return new Map(
    source.map((item) => [String(item.id), item.available === true]),
  );
}

function normalizeCatalogAvailabilityRefreshSeconds(value, minimum = 30) {
  if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds < 0) return null;
  return seconds === 0 ? 0 : Math.min(2147483, Math.max(minimum, Math.ceil(seconds)));
}

function scheduleCatalogAvailabilityRefresh() {
  if (catalogAvailabilityRefreshTimer !== null) clearInterval(catalogAvailabilityRefreshTimer);
  catalogAvailabilityRefreshTimer = null;
  if (catalogAvailabilityRefreshInterval > 0) {
    catalogAvailabilityRefreshTimer = setInterval(() => {
      void refreshCatalogAvailabilityInBackground();
    }, catalogAvailabilityRefreshInterval);
  }
}

function configureCatalogAvailabilityRefresh(data) {
  if (!data || !Object.prototype.hasOwnProperty.call(data, "availabilityRefreshSeconds")) return;
  const seconds = normalizeCatalogAvailabilityRefreshSeconds(data.availabilityRefreshSeconds);
  if (seconds === null || seconds * 1000 === catalogAvailabilityRefreshInterval) return;
  catalogAvailabilityRefreshInterval = seconds * 1000;
  scheduleCatalogAvailabilityRefresh();
}

function scheduleCatalogFullRefresh() {
  if (catalogFullRefreshTimer !== null) clearInterval(catalogFullRefreshTimer);
  catalogFullRefreshTimer = null;
  if (catalogFullRefreshInterval > 0) {
    catalogFullRefreshTimer = setInterval(() => {
      void refreshCatalogInBackground();
    }, catalogFullRefreshInterval);
  }
}

function configureCatalogFullRefresh(data) {
  if (!data || !Object.prototype.hasOwnProperty.call(data, "catalogFullRefreshSeconds")) return;
  const seconds = normalizeCatalogAvailabilityRefreshSeconds(data.catalogFullRefreshSeconds, 60);
  if (seconds === null || seconds * 1000 === catalogFullRefreshInterval) return;
  catalogFullRefreshInterval = seconds * 1000;
  scheduleCatalogFullRefresh();
}

function deferCatalogRefreshWhileChatOpen() {
  const chatModal = document.getElementById("orderChatModal");
  const pendingReceiptVisible = isDialogVisible(sheetModal) && !savedSheetMode;
  if ((!chatModal || chatModal.hidden) && !pendingReceiptVisible) return false;

  catalogRefreshDeferredForChat = true;
  return true;
}

async function refreshCatalogAvailabilityInBackground() {
  if (document.hidden || orderSending || !catalogReady || !products.length) {
    return null;
  }
  if (window.FlowerPrototype?.isOnline && (catalogPopupPending || isDialogVisible(popup))) return null;
  if (deferCatalogRefreshWhileChatOpen()) return null;
  if (catalogRefreshPromise) return catalogRefreshPromise;
  if (catalogAvailabilityRefreshPromise) {
    return catalogAvailabilityRefreshPromise;
  }

  catalogAvailabilityRefreshPromise = (async () => {
    const url =
      `${CATALOG_API_URL}?availability=1&_=${encodeURIComponent(Date.now())}`;
    const data = await fetchJsonWithTimeout(
      url,
      { cache: "no-store" },
      CATALOG_AVAILABILITY_REQUEST_TIMEOUT,
    );
    if (window.FlowerPrototype?.isOnline && (catalogPopupPending || isDialogVisible(popup))) return null;
    if (deferCatalogRefreshWhileChatOpen()) return null;

    if (isSeasonClosedResponse(data)) {
      catalogReady = false;
      showCatalogSeasonClosed();
      return null;
    }

    const availability = getCatalogAvailabilityFromResponse(data);
    if (!availability) {
      throw new Error("Сервер вернул некорректную доступность сортов");
    }

    const nextProducts = products.map((product) => {
      const id = String(product.id);
      return availability.has(id)
        ? { ...product, available: availability.get(id) }
        : product;
    });

    return applyCatalogProducts(nextProducts, {
      notify: true,
      preserveViewport: true,
    });
  })()
    .catch((error) => {
      // Этот короткий запрос лишь ускоряет фоновое обновление. Google Apps
      // Script иногда отвечает 404 после долгого редиректа или не укладывается
      // в срок. В таком случае оставляем уже подтверждённые данные: основной
      // минутный refresh продолжает работать и не засоряем консоль ожидаемой
      // сетевой ошибкой.
      if (
        error?.code !== "REQUEST_TIMEOUT" &&
        !/^HTTP (404|429|5\d\d)$/.test(String(error?.message || ""))
      ) {
        console.warn("Доступность сортов не обновилась", error);
      }
      return null;
    })
    .finally(() => {
      catalogAvailabilityRefreshPromise = null;
    });

  return catalogAvailabilityRefreshPromise;
}

function getCatalogSignature(list) {
  return JSON.stringify(
    (list || []).map((product) => [
      String(product.id),
      String(product.title || ""),
      String(product.description || ""),
      String(product.category || ""),
      String(product.subtype || ""),
      String(product.image || ""),
      Number(product.price) || 0,
      product.available === true,
      product.isHit === true,
      product.isNew === true,
    ]),
  );
}

let cartRemovalNotices = readCartRemovalNotices();

function readCartRemovalNotices() {
  try {
    const value = JSON.parse(localStorage.getItem(CART_REMOVALS_KEY) || "[]");
    return Array.isArray(value)
      ? [...new Set(value.filter((name) => typeof name === "string" && name.trim()))]
      : [];
  } catch (error) {
    return [];
  }
}

function renderCartRemovalNotice() {
  const banner = document.getElementById("cartRemovalNotice");
  const list = document.getElementById("cartRemovalList");
  if (!banner || !list) return;
  list.replaceChildren();
  cartRemovalNotices.forEach((name) => {
    const item = document.createElement("li");
    item.textContent = name;
    list.appendChild(item);
  });
  banner.hidden = cartRemovalNotices.length === 0;
}

function rememberCartRemovals(names) {
  if (!names.length) return;
  cartRemovalNotices = [...new Set([...cartRemovalNotices, ...names])];
  try {
    localStorage.setItem(CART_REMOVALS_KEY, JSON.stringify(cartRemovalNotices));
  } catch (error) {
    console.warn("Уведомление корзины сохранено только до закрытия страницы", error);
  }
  renderCartRemovalNotice();
}

document.getElementById("dismissCartRemovalNotice")?.addEventListener("click", () => {
  cartRemovalNotices = [];
  try {
    localStorage.removeItem(CART_REMOVALS_KEY);
  } catch (error) {
    console.warn("Не удалось сохранить закрытие уведомления корзины", error);
  }
  renderCartRemovalNotice();
});
renderCartRemovalNotice();

function syncCartWithCatalog(nextProducts) {
  // Не меняем корзину, пока сервер подтверждает уже отправленный состав.
  if (readPendingOrderRequest() || rejectedOrderItems.length) {
    return { removed: [], priceChanges: [] };
  }
  const freshById = new Map(
    nextProducts.map((product) => [String(product.id), product]),
  );
  const removed = [];
  const priceChanges = [];

  const previousCart = JSON.stringify(cart);
  cart = cart.flatMap((item) => {
    const fresh = freshById.get(String(item.id));
    // Online row numbers may move when the owner inserts or sorts spreadsheet rows.
    // Never carry a quantity over to a different variety with the same number.
    const differentVariety = window.FlowerPrototype?.isOnline && fresh &&
      String(fresh.title || "").trim().toLowerCase() !== String(item.title || "").trim().toLowerCase();

    if (!fresh || fresh.available !== true || differentVariety) {
      removed.push(String(item.title || item.id));
      return [];
    }

    const previousPrice = Number(item.price) || 0;
    const nextPrice = Number(fresh.price) || 0;

    if (previousPrice !== nextPrice) {
      priceChanges.push({
        title: String(fresh.title || item.title || item.id),
        previousPrice,
        nextPrice,
      });
    }

    return [
      {
        ...fresh,
        qty: Math.max(1, Number(item.qty) || 1),
      },
    ];
  });

  rememberCartRemovals(removed);
  if (JSON.stringify(cart) !== previousCart) updateCart();
  return { removed, priceChanges };
}

function notifyCatalogCartChanges({ removed, priceChanges }) {
  const messages = [];

  if (removed.length === 1) {
    messages.push(`Сорт «${removed[0]}» закончился и удалён из корзины`);
  } else if (removed.length > 1) {
    messages.push(`Закончились сорта и удалены из корзины: ${removed.length}`);
  }

  if (priceChanges.length === 1) {
    const change = priceChanges[0];
    messages.push(
      `Цена «${change.title}» обновилась: ` +
        `${change.previousPrice.toLocaleString("ru-RU")} → ` +
        `${change.nextPrice.toLocaleString("ru-RU")} ₽`,
    );
  } else if (priceChanges.length > 1) {
    messages.push(`Цены в корзине обновились: ${priceChanges.length}`);
  }

  if (messages.length) showToast(`🌷 ${messages.join(". ")}`);
}

function captureCatalogViewport() {
  const firstVisibleCard = Array.from(document.querySelectorAll(".product")).find(
    (card) => {
      if (card.style.display === "none") return false;
      const rect = card.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < window.innerHeight;
    },
  );

  return {
    scrollY: window.scrollY,
    productId: firstVisibleCard?.dataset.productId || "",
    offsetTop: firstVisibleCard?.getBoundingClientRect().top || 0,
  };
}

function restoreCatalogViewport(viewport) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const anchor = viewport.productId
        ? Array.from(document.querySelectorAll(".product")).find(
            (card) => card.dataset.productId === viewport.productId,
          )
        : null;

      if (anchor && anchor.style.display !== "none") {
        const delta = anchor.getBoundingClientRect().top - viewport.offsetTop;
        window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: "auto" });
        return;
      }

      window.scrollTo({ top: viewport.scrollY, behavior: "auto" });
    });
  });
}

function applyCatalogProducts(
  nextProducts,
  { notify = false, preserveViewport = false } = {},
) {
  const previousSignature = getCatalogSignature(products);
  const nextSignature = getCatalogSignature(nextProducts);
  const catalogChanged = previousSignature !== nextSignature;
  const viewport = preserveViewport && catalogChanged ? captureCatalogViewport() : null;

  if (catalogChanged) products = nextProducts;
  window.FlowerPhotoCache?.updateProducts(products);
  const cartChanges = syncCartWithCatalog(products);

  if (catalogChanged || !catalog.children.length) {
    renderProducts(viewport);
    applyProductSearch();
  }

  if (viewport && catalogChanged) restoreCatalogViewport(viewport);
  if (notify) notifyCatalogCartChanges(cartChanges);

  return {
    catalogChanged,
    availableCount: products.filter((product) => product.available === true).length,
    ...cartChanges,
  };
}

/* PRODUCTS */

function fitProductTitles(root = document) {
  const titles = root === document && titleFitObserver
    ? [...visibleTitleCards].flatMap(card => Array.from(card.querySelectorAll(".product-title")))
    : Array.from(root.querySelectorAll(".product-title"));
  const viewportWidth = window.innerWidth;
  const candidates = [];
  for (const title of titles) {
    const card = title.closest(".product");
    if (card && card.style.display === "none") continue;
    const availableWidth = title.clientWidth;
    const words = title.querySelectorAll(".product-title-word");
    if (!availableWidth || !words.length) continue;
    const previous = measuredTitleWidths.get(title);
    if (previous?.width === availableWidth && previous.viewportWidth === viewportWidth) continue;
    candidates.push({title,availableWidth,words});
  }
  // Сначала сбрасываем размеры всей видимой группы, затем читаем геометрию,
  // и только после всех измерений записываем новые размеры. Не чередуем
  // запись/принудительный пересчёт layout сотни раз на одном экране.
  for (const {title} of candidates) title.style.removeProperty("font-size");
  const fitted = [];
  for (const {title,availableWidth,words} of candidates) {
    const baseSize = Number.parseFloat(getComputedStyle(title).fontSize) || 16;
    let widestWord = 0;

    words.forEach((word) => {
      widestWord = Math.max(widestWord, word.getBoundingClientRect().width);
    });

    measuredTitleWidths.set(title,{width:availableWidth,viewportWidth});
    if (widestWord > availableWidth) {
      const fittedSize = Math.max(16,Math.floor((baseSize * availableWidth * 0.96) / widestWord * 10) / 10);
      fitted.push({title,fittedSize});
    }
  }
  for (const {title,fittedSize} of fitted) title.style.setProperty("font-size",fittedSize + "px","important");
}

let titleFitObserver = null;
const visibleTitleCards = new Set();
const measuredTitleWidths = new WeakMap();
let titleFitFrame = null;

function scheduleProductTitleFitting() {
  if (titleFitFrame !== null) return;
  titleFitFrame = requestAnimationFrame(() => {
    titleFitFrame = null;
    fitProductTitles();
  });
}

function observeProductTitleFitting(newCards) {
  if (newCards && titleFitObserver) {
    newCards.forEach(card => titleFitObserver.observe(card));
    return;
  }
  if (titleFitObserver) {
    titleFitObserver.disconnect();
  }
  titleFitObserver = null;
  visibleTitleCards.clear();

  if (!("IntersectionObserver" in window)) {
    fitProductTitles();
    return;
  }

  titleFitObserver = new IntersectionObserver(
    (entries, observer) => {
      if (observer !== titleFitObserver) return;
      for (const entry of entries) {
        if (entry.isIntersecting && entry.target.isConnected) visibleTitleCards.add(entry.target);
        else visibleTitleCards.delete(entry.target);
      }
      if (visibleTitleCards.size) scheduleProductTitleFitting();
    },
    {
      rootMargin: "250px 0px",
    },
  );

  document.querySelectorAll(".product").forEach((card) => {
    titleFitObserver.observe(card);
  });
}

let titleResizeTimer = null;

window.addEventListener("resize", () => {
  clearTimeout(titleResizeTimer);

  titleResizeTimer = setTimeout(() => {
    scheduleProductTitleFitting();
  }, 100);
});


function testProductImageHost(productList, timeoutMs = 5000) {
  const testImageUrl = String(
    productList?.find((product) => product?.image)?.image || ""
  ).trim();

  if (!testImageUrl) {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    const image = new Image();
    let finished = false;

    const finish = (result) => {
      if (finished) return;
      finished = true;

      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;

      resolve(result);
    };

    const timer = setTimeout(() => {
      finish(false);
    }, timeoutMs);

    image.onload = () => finish(true);
    image.onerror = () => finish(false);

    const url = new URL(testImageUrl, window.location.href);

    // Реальная проверка сети, а не старой картинки из кэша
    url.searchParams.set("__vpn_test", Date.now().toString());

    image.src = url.href;
  });
}

/* Botanical Adaptive Prefetch — block user scroll during the preparation overlay. */
(() => {
  const root = document.documentElement;
  const screen = document.getElementById('loadingScreen');
  if (!screen) { root.classList.remove('flower-catalog-preparing'); return; }
  const stop = event => { if (screen.isConnected && event.cancelable) event.preventDefault(); };
  const stopKeys = event => {
    if (!screen.isConnected || event.target?.closest?.('button, input, textarea, select')) return;
    if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) event.preventDefault();
  };
  document.addEventListener('touchmove', stop, {passive:false, capture:true});
  document.addEventListener('wheel', stop, {passive:false, capture:true});
  document.addEventListener('keydown', stopKeys, true);
  const observer = new MutationObserver(() => {
    if (screen.isConnected) return;
    observer.disconnect();
    root.classList.remove('flower-catalog-preparing');
    document.removeEventListener('touchmove', stop, true);
    document.removeEventListener('wheel', stop, true);
    document.removeEventListener('keydown', stopKeys, true);
    // Continue the already-started cache queue after the overlay closes.
    if (catalogReady) warmRemainingProductImages();
  });
  observer.observe(screen.parentNode, {childList:true});
})();

function waitForInitialProductImages(limit = 24, timeoutMs = 8000) {
  const all = [...catalog.querySelectorAll('.product-image img')];
  const firstVisible = all.findIndex(image => {
    const r = image.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  });
  const start = Math.max(0, firstVisible);
  const images = all.slice(start, start + limit);
  // Recovered positions may be close to the end of the mounted window.
  for (let i = start - 1; i >= 0 && images.length < limit; i--) images.push(all[i]);
  images.forEach((image, i) => {
    image.loading = 'eager';
    const r = image.getBoundingClientRect();
    image.fetchPriority = (r.bottom > 0 && r.top < innerHeight) || i < 4 ? 'high' : 'auto';
  });
  return new Promise(resolve => {
    let timer, finished = false;
    const cleanup = [];
    const done = new Set(), decoding = new Set();
    const finish = timedOut => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      cleanup.forEach(fn => fn());
      const loaded = images.filter(img => img.complete && img.naturalWidth > 0 &&
        (img.getAttribute('src') !== window.FlowerPrototype?.photoPlaceholder ||
          img.dataset.photoUrl === window.FlowerPrototype?.photoPlaceholder || !window.FlowerPrototype?.isOnline)).length;
      resolve({total:images.length, loaded, failed:images.length-loaded, timedOut});
    };
    const check = () => { if (done.size === images.length) finish(false); };
    for (const img of images) {
      const settle = async () => {
        // The existing error handler may replace a failed thumbnail with its original.
        // Wait for that replacement rather than treating the first error as final.
        if (finished || !img.complete || done.has(img) || decoding.has(img)) return;
        decoding.add(img);
        if (img.naturalWidth && typeof img.decode === 'function') await img.decode().catch(() => undefined);
        decoding.delete(img);
        if (finished || !img.complete) return;
        done.add(img); check();
      };
      const afterEvent = () => queueMicrotask(settle);
      img.addEventListener('load', afterEvent);
      img.addEventListener('error', afterEvent);
      cleanup.push(() => {img.removeEventListener('load', afterEvent);img.removeEventListener('error', afterEvent);});
      if (img.complete) queueMicrotask(settle);
    }
    timer = setTimeout(() => finish(true), timeoutMs);
    check();
  });
}

function showCatalogConnectionError(message) {
  const loadingScreen = document.getElementById("loadingScreen");
  const loadingText = loadingScreen?.querySelector(".loading-text");
  const loadingFlower = document.getElementById("loadingFlower");

  if (loadingScreen && loadingText) {
    loadingScreen.classList.remove("is-finishing");
    loadingText.classList.add("loading-error");
    loadingText.innerHTML =
      "<strong>Нет связи</strong>" +
      `<span>${escapeHtml(message)}</span>` +
      '<button type="button" onclick="location.reload()">Повторить</button>';

    if (loadingFlower) {
      loadingFlower.classList.remove("is-breathing");
    }
    return;
  }

  catalog.innerHTML =
    '<div class="catalog-load-error">' +
      '<div class="catalog-load-error-icon">🍅</div>' +
      "<strong>Нет связи</strong>" +
      `<span>${escapeHtml(message)}</span>` +
      '<button type="button" onclick="location.reload()">Повторить</button>' +
    "</div>";
}

// Botanical Smart Cache 1.1 — bounded recovery, independent of Smart Render.
// A slot is refilled immediately when its own cache write completes; no batch barrier.
// No new Image(), DOM nodes, or fixed delay between successful requests.
function warmRemainingProductImages() {
  const state = warmRemainingProductImages.state ||= {
    ready:new Set(), attempts:new Map(), active:new Set(), scheduled:false,
    lastY:window.scrollY, direction:1, inactive:false, controller:null,
    blocked:null, limit:8, ceiling:12, epoch:null, previousRate:null,
    suspect:new Set(), recoveryAttempts:new Map(), retryAt:new Map(), retryTimer:null,
    recovered:new Set(), recoveryWrites:0, reconciled:false, reconciling:false,
    list:[], signature:'', peak:0, failed:0, quotaFailures:0
  };
  if (state.scheduled) return;
  state.scheduled = true;
  queueMicrotask(() => {
    state.scheduled = false;
    if (!products.length || document.hidden || state.inactive || navigator.onLine === false ||
        document.querySelector('.header')?.classList.contains('season-closed') ||
        document.querySelector('#loadingScreen .loading-error')) return;
    const controller = navigator.serviceWorker?.controller;
    if (!controller || !window.FlowerPhotoCache) return; // Normal <img> loading remains available.
    if (state.controller !== controller) {
      state.controller = controller; state.blocked = null; state.attempts.clear();state.recoveryAttempts.clear();
      state.epoch = null; state.previousRate = null; state.limit=8; state.ceiling=12;
      state.reconciled=false; state.retryAt.clear();
    }
    const all = [...new Set(products.map(p=>flowerPhotoUrl(p.image,'400x0')).filter(url=>/^https:\/\//i.test(url)))];
    const signature = all.join('\n');
    if (signature !== state.signature) {
      state.signature = signature; state.list = all; state.reconciled=false;
      const allowed = new Set(all);
      for (const url of state.ready) if (!allowed.has(url)) state.ready.delete(url);
      for (const map of [state.attempts,state.recoveryAttempts,state.retryAt])
        for (const url of map.keys()) if (!allowed.has(url)) map.delete(url);
      for (const set of [state.suspect,state.recovered])
        for (const url of set) if (!allowed.has(url)) set.delete(url);
    }
    if (state.blocked) return;
    const list = catalogRenderedProducts;
    const visibleId = captureCatalogViewport().productId;
    const index = Math.max(0, list.findIndex(p=>String(p.id)===visibleId));
    const ordered = state.direction > 0
      ? [...list.slice(index), ...list.slice(0,index).reverse()]
      : [...list.slice(0,index+1).reverse(), ...list.slice(index+1)];
    const candidates = [...new Set([...ordered.map(p=>flowerPhotoUrl(p.image,'400x0')), ...all])];
    const eligible = new Set(all);
    function tune(result) {
      if (!result?.ok) {
        state.failed++;
        if (result?.reason==='quota' && ++state.quotaFailures>=2) state.blocked='quota';
        else if (result?.reason==='storage') state.blocked='storage';
        state.limit=Math.max(6,state.limit-2); state.epoch=null; state.previousRate=null;
        return;
      }
      if (result.source!=='network') return; // Cache hits cannot inflate network throughput.
      const now=performance.now();
      const epoch=state.epoch ||= {start:now,count:0,limit:state.limit};
      if (epoch.limit!==state.limit) {state.epoch=null;return;}
      if (++epoch.count<16 || now-epoch.start<500) return;
      const rate=(epoch.count-1)*1000/Math.max(1,now-epoch.start);
      if (state.previousRate!==null && rate<state.previousRate*0.9) {
        state.limit=Math.max(6,state.limit-2); state.ceiling=state.limit; state.previousRate=null;
      } else {
        state.previousRate=rate;
        if (state.limit<state.ceiling) state.limit=Math.min(state.ceiling,state.limit+2);
      }
      state.epoch=null;
    }
    let nextRetry = Infinity;
    for (const url of candidates) {
      if (state.active.size>=state.limit) break;
      if (!eligible.has(url) || state.ready.has(url) || state.active.has(url)) continue;
      const recovery=state.suspect.has(url);
      if (recovery ? (state.recoveryAttempts.get(url)||0)>=2 : (state.attempts.get(url)||0)>=2) continue;
      const retryAt=state.retryAt.get(url)||0;
      if (retryAt>Date.now()) {nextRetry=Math.min(nextRetry,retryAt);continue;}
      state.retryAt.delete(url);
      if (recovery) state.recoveryAttempts.set(url,(state.recoveryAttempts.get(url)||0)+1);
      state.active.add(url); state.peak=Math.max(state.peak,state.active.size);
      window.BotanicalPerf?.prefetchStart(1);
      void (async () => {
        let result=null;
        try {
          const results=await window.FlowerPhotoCache.prefetch([url],recovery);
          result=results?.find(item=>item.url===url)||null;
          // A normal request already in flight cannot clear a subsequently reported decode error.
          if (controller===state.controller && state.list.includes(url)) {
            if (result?.ok && (recovery || !state.suspect.has(url))) {
              state.ready.add(url); state.attempts.delete(url); state.retryAt.delete(url);
              if (recovery) {state.suspect.delete(url);state.recovered.add(url);state.recoveryWrites++;}
            } else if (controller===navigator.serviceWorker?.controller) {
              if (!results) state.blocked='worker-unavailable';
              else if (!recovery && !state.suspect.has(url)) state.attempts.set(url,(state.attempts.get(url)||0)+1);
              if (!result?.ok) state.retryAt.set(url,Date.now()+(recovery?1000:350));
            }
            tune(result);
          }
          if (result) window.BotanicalPerf?.cacheObserved?.(result,true);
        } catch {
          if (!recovery) state.attempts.set(url,(state.attempts.get(url)||0)+1);
          state.retryAt.set(url,Date.now()+1000);
        } finally {
          state.active.delete(url);
          window.BotanicalPerf?.prefetchEnd(1,result?.ok?1:0);
          warmRemainingProductImages();
        }
      })();
    }
    if (Number.isFinite(nextRetry) && !state.retryTimer) {
      state.retryTimer=setTimeout(()=>{state.retryTimer=null;warmRemainingProductImages();},Math.max(1,nextRetry-Date.now()));
    }
    // One final disk reconciliation per list/recovery cycle. No polling and no infinite retry.
    if (!state.active.size && !Number.isFinite(nextRetry) && !state.reconciled && !state.reconciling && !state.blocked) {
      state.reconciled=true; state.reconciling=true;
      const checkedSignature=state.signature;
      void (async()=>{
        try {
          const keys=new Set((await (await caches.open('flower-product-images-v1')).keys()).map(k=>k.url));
          if (state.signature!==checkedSignature || state.controller!==controller) return;
          for (const url of state.list) {
            if (!keys.has(url)) state.ready.delete(url);
            else if (!state.suspect.has(url)) state.ready.add(url);
          }
        } catch { /* Optional storage; normal image loading still works. */ }
        finally {state.reconciling=false;warmRemainingProductImages();}
      })();
    }
  });
}
window.addEventListener('scroll', () => {
  const state = warmRemainingProductImages.state;
  if (!state) return;
  const y=window.scrollY;
  if (y!==state.lastY) state.direction=y>state.lastY?1:-1;
  state.lastY=y;
  // Reprioritize the next free slot; never cancel or pause the running downloads.
  if (state.active.size<state.limit) warmRemainingProductImages();
}, {passive:true});
document.addEventListener('visibilitychange', () => {
  if (warmRemainingProductImages.state && !document.hidden) warmRemainingProductImages();
});
window.addEventListener('online', () => {
  const state=warmRemainingProductImages.state;
  if (state) {state.attempts.clear();state.recoveryAttempts.clear();state.retryAt.clear();state.reconciled=false; if(state.blocked==='worker-unavailable')state.blocked=null;warmRemainingProductImages();}
});
window.addEventListener('pagehide', () => {
  const state=warmRemainingProductImages.state; if(state)state.inactive=true;
});
window.addEventListener('pageshow', () => {
  const state=warmRemainingProductImages.state; if(state){state.inactive=false;warmRemainingProductImages();}
});
// Called only by the actual tile error handler, not by removed/retired image nodes.
// A fallback original remains visible while the thumbnail gets bounded recovery in the background.
function requestCatalogPhotoRecovery(url) {
  warmRemainingProductImages();
  const state=warmRemainingProductImages.state;
  if (!state || !url) return;
  if (!state.suspect.has(url)) {
    state.suspect.add(url); state.ready.delete(url); state.reconciled=false;
    state.retryAt.set(url,Date.now()+350);
  }
  warmRemainingProductImages();
}
window.BotanicalCacheStatus = (cacheKeys = null) => {
  const s=warmRemainingProductImages.state;
  if(!s)return null;
  const keys=Array.isArray(cacheKeys)?new Set(cacheKeys):null;
  return {total:s.list.length,confirmed:s.list.filter(url=>s.ready.has(url)).length,
    actualCached:keys?s.list.filter(url=>keys.has(url)).length:null,
    inFlight:s.active.size,limit:s.limit,peak:s.peak,failed:s.failed,
    exhausted:s.list.filter(url=>!s.ready.has(url)&&(s.suspect.has(url)?(s.recoveryAttempts.get(url)||0)>=2:(s.attempts.get(url)||0)>=2)).length,
    suspect:s.list.filter(url=>s.suspect.has(url)).length,
    recoveryAttempts:[...s.recoveryAttempts.values()].reduce((a,b)=>a+b,0),
    recoveryWrites:s.recoveryWrites,recovered:s.recovered.size,reconciled:s.reconciled&&!s.reconciling,
    blocked:s.blocked,controlled:Boolean(navigator.serviceWorker?.controller)};
};

function renderProducts(viewport = null) {
  window.FlowerUI?.renderCategories?.(products);
  const selection = typeof searchInput === 'undefined'
    ? products : matchingCatalogProducts(normalizeSearchText(searchInput.value));
  if (!viewport || !refreshMountedCatalogProducts(selection)) resetCatalogTiles(selection, viewport);
}

const CATALOG_INITIAL_COUNT = 24;
let catalogRenderedProducts = [];
let catalogWindowStart = 0, catalogWindowEnd = 0;
let catalogColumns = 2, catalogRowGap = 9, catalogEstimate = 320;
let catalogRowHeights = new Map(), catalogCards = new Map();
let catalogTopSpacer = null, catalogBottomSpacer = null;
let catalogLayoutWidth = 0, catalogLastScroll = 0, catalogRenderFrame = 0;
let catalogAnimateInitial = true;
let catalogPriorityStart = 0, catalogPriorityEnd = 8;
let catalogPopupPending = false;
const catalogSizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
  if (!catalogTopSpacer?.isConnected) return;
  measureCatalogRows();
}) : null;

const productSearchIndex = new WeakMap();

function productSearchText(product) {
  if (!productSearchIndex.has(product)) {
    productSearchIndex.set(product, normalizeSearchText(`
${product.id}
#${product.id}
№${product.id}
${product.title}
${product.description}
${product.category || ""}
${product.subtype || ""}
${product.available === true ? "" : "нет в наличии недоступен"}
`));
  }
  return productSearchIndex.get(product);
}

function catalogGeometry() {
  const style = getComputedStyle(catalog);
  const columns = style.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
  const gap = parseFloat(style.rowGap) || 0;
  const width = catalog.clientWidth;
  return {columns: Math.max(1, Math.min(3, columns || (innerWidth >= 560 ? 3 : 2))), gap, width};
}
function configureCatalogGeometry() {
  const g = catalogGeometry();
  catalogColumns = g.columns;
  catalogRowGap = g.gap;
  catalogLayoutWidth = g.width;
  catalogEstimate = Math.max(230, (g.width - (g.columns - 1) * g.gap) / g.columns + 151);
}
function catalogRowCount() { return Math.ceil(catalogRenderedProducts.length / catalogColumns); }
function catalogRowHeight(row) { return catalogRowHeights.get(row) ?? catalogEstimate; }
function catalogOffset(row) {
  let height = 0;
  for (let i = 0; i < row; i++) height += catalogRowHeight(i) + catalogRowGap;
  return height;
}
function catalogContentTop() {
  return catalog.getBoundingClientRect().top + (parseFloat(getComputedStyle(catalog).paddingTop) || 0);
}
function catalogRowAt(offset) {
  const count = catalogRowCount();
  let y = 0;
  for (let row = 0; row < count; row++) {
    y += catalogRowHeight(row) + catalogRowGap;
    if (offset < y) return row;
  }
  return Math.max(0, count - 1);
}
function measureCatalogRows() {
  if (!catalogCards.size || !catalog.clientWidth) return;
  const heights = new Map();
  for (const [index, card] of catalogCards) {
    const row = Math.floor(index / catalogColumns);
    const height = card.offsetHeight;
    if (height > 0) heights.set(row, Math.max(height, heights.get(row) || 0));
  }
  for (const [row, height] of heights) catalogRowHeights.set(row, height);
}
function makeCatalogSpacer() {
  const spacer = document.createElement('div');
  spacer.className = 'catalog-smart-spacer';
  spacer.setAttribute('aria-hidden', 'true');
  spacer.hidden = true;
  return spacer;
}
function sizeCatalogSpacers(start, end) {
  const firstRow = Math.floor(start / catalogColumns);
  const lastRow = Math.ceil(end / catalogColumns);
  const totalRows = catalogRowCount();
  const top = firstRow ? Math.max(0, catalogOffset(firstRow) - catalogRowGap) : 0;
  const bottom = lastRow < totalRows ? Math.max(0, catalogOffset(totalRows) - catalogOffset(lastRow) - catalogRowGap) : 0;
  catalogTopSpacer.hidden = firstRow === 0;
  catalogTopSpacer.style.height = top + 'px';
  catalogBottomSpacer.hidden = lastRow >= totalRows;
  catalogBottomSpacer.style.height = bottom + 'px';
}
function releaseCatalogCard(card) {
  titleFitObserver?.unobserve(card);
  visibleTitleCards.delete(card);
  catalogSizeObserver?.unobserve(card);
  const image = card.querySelector('.product-image img');
  if (image) { image.removeAttribute('src'); image.removeAttribute('srcset'); }
  card.remove();
}
function mountCatalogWindow(startRow, endRow, preserve = true) {
  const start = startRow * catalogColumns;
  const end = Math.min(catalogRenderedProducts.length, endRow * catalogColumns);
  if (start === catalogWindowStart && end === catalogWindowEnd && catalogTopSpacer?.isConnected) return;
  measureCatalogRows();
  // Retain already-visible DOM nodes, including loaded pictures and controls.
  const anchor = preserve ? [...catalogCards.entries()].find(([index, card]) => {
    if (index < start || index >= end) return false;
    const r = card.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight;
  })?.[1] : null;
  const anchorTop = anchor?.getBoundingClientRect().top;
  for (const [index, card] of catalogCards) {
    if (index < start || index >= end) { releaseCatalogCard(card); catalogCards.delete(index); }
  }
  // Only build new runs; never detach existing overlapping cards.
  const newCards = [];
  let index = start;
  while (index < end) {
    if (catalogCards.has(index)) { index++; continue; }
    let next = index + 1;
    while (next < end && !catalogCards.has(next)) next++;
    const cards = createCatalogCards(index, next);
    const fragment = document.createDocumentFragment();
    cards.forEach((card, i) => { catalogCards.set(index + i, card); fragment.append(card); newCards.push(card); });
    catalog.insertBefore(fragment, catalogCards.get(next) || catalogBottomSpacer);
    index = next;
  }
  catalogWindowStart = start;
  catalogWindowEnd = end;
  sizeCatalogSpacers(start, end);
  syncProductCardsFromCart();
  if (newCards.length) {
    observeProductTitleFitting(titleFitObserver ? newCards : null);
    newCards.forEach(card => catalogSizeObserver?.observe(card));
  }
  measureCatalogRows();
  if (anchor?.isConnected && anchorTop !== undefined) {
    const delta = anchor.getBoundingClientRect().top - anchorTop;
    if (Math.abs(delta) > 2) window.scrollBy({top: delta, behavior:'auto'});
  }
  catalogAnimateInitial = false;
}
function windowForCatalogRow(row, before, after) {
  const total = catalogRowCount();
  const minimumRows = Math.ceil(CATALOG_INITIAL_COUNT / catalogColumns);
  const start = Math.max(0, row - before);
  const end = Math.min(total, Math.max(row + after + 1, start + minimumRows));
  return [start, end];
}
// A price/stock refresh with unchanged order should not reload visible photos
// or recreate controls for products whose data has not changed.
function refreshMountedCatalogProducts(selection) {
  if (!catalogTopSpacer?.isConnected || selection.length !== catalogRenderedProducts.length ||
      !selection.every((p,i) => String(p.id) === String(catalogRenderedProducts[i].id))) return false;
  const geometry = catalogGeometry();
  if (geometry.columns !== catalogColumns || Math.abs(geometry.width - catalogLayoutWidth) > 2 || geometry.gap !== catalogRowGap) return false;
  const old = catalogRenderedProducts;
  catalogRenderedProducts = selection;
  const added = [];
  for (const [index, card] of catalogCards) {
    if (getCatalogSignature([old[index]]) === getCatalogSignature([selection[index]])) continue;
    const next = createCatalogCards(index, index + 1)[0];
    // The existing purchase closure is bound to the old data, so only this card
    // is replaced. Others keep their image and control nodes intact.
    card.before(next);
    releaseCatalogCard(card);
    catalogCards.set(index, next);
    added.push(next);
  }
  if (added.length) {
    observeProductTitleFitting(titleFitObserver ? added : null);
    added.forEach(card => catalogSizeObserver?.observe(card));
  }
  syncProductCardsFromCart();
  measureCatalogRows();
  return true;
}
function resetCatalogTiles(selection, viewport = null) {
  for (const card of catalogCards.values()) releaseCatalogCard(card);
  catalogCards.clear();
  titleFitObserver?.disconnect();
  titleFitObserver = null;
  visibleTitleCards.clear();
  catalogSizeObserver?.disconnect();
  const keepMeasurements = viewport && selection.length === catalogRenderedProducts.length &&
    selection.every((p,i) => String(p.id) === String(catalogRenderedProducts[i].id));
  const oldColumns = catalogColumns, oldWidth = catalogLayoutWidth;
  catalogRenderedProducts = selection;
  catalogWindowStart = catalogWindowEnd = -1;
  configureCatalogGeometry();
  if (!keepMeasurements || oldColumns !== catalogColumns || Math.abs(oldWidth - catalogLayoutWidth) > 2) catalogRowHeights.clear();
  catalogTopSpacer = makeCatalogSpacer(); catalogBottomSpacer = makeCatalogSpacer();
  catalog.classList.add('catalog-smart-render');
  catalog.replaceChildren(catalogTopSpacer, catalogBottomSpacer);
  if (!selection.length) { catalogWindowStart = catalogWindowEnd = 0; return; }
  const anchorIndex = viewport?.productId ? selection.findIndex(p => String(p.id) === viewport.productId) : -1;
  const anchorRow = anchorIndex >= 0 ? Math.floor(anchorIndex / catalogColumns) : 0;
  const screenRows = Math.max(2, Math.ceil(innerHeight / catalogEstimate));
  catalogPriorityStart = anchorRow * catalogColumns;
  catalogPriorityEnd = (anchorRow + screenRows + 1) * catalogColumns;
  mountCatalogWindow(...windowForCatalogRow(anchorRow, screenRows * 2, screenRows * 3), false);
}
function appendCatalogBatchIfNear(force = false) {
  if (!catalogReady || !catalogRenderedProducts.length || !catalogTopSpacer?.isConnected || !catalog.clientWidth || document.hidden) return;
  // The product popup uses its original card as the source for purchase actions.
  if (document.body.style.overflow === 'hidden' || isDialogVisible(popup)) return;
  const geometry = catalogGeometry();
  if (geometry.columns !== catalogColumns || Math.abs(geometry.width - catalogLayoutWidth) > 2 || geometry.gap !== catalogRowGap) {
    const anchor = captureCatalogViewport();
    resetCatalogTiles(catalogRenderedProducts, anchor);
    restoreCatalogViewport(anchor);
    return;
  }
  const y = window.scrollY, direction = y >= catalogLastScroll ? 1 : -1;
  catalogLastScroll = y;
  const contentTop = catalogContentTop();
  const viewportTop = Math.max(0, -contentTop);
  const viewportBottom = Math.max(0, innerHeight - contentTop);
  const first = catalogRowAt(viewportTop), last = catalogRowAt(viewportBottom);
  const startRow = Math.floor(catalogWindowStart / catalogColumns), endRow = Math.ceil(catalogWindowEnd / catalogColumns);
  const totalRows = catalogRowCount();
  const screenRows = Math.max(2, Math.ceil(innerHeight / catalogEstimate));
  // Hysteresis: update only when nearing the edge of the buffered window.
  if (!force && (startRow === 0 || first - startRow >= screenRows) && (endRow === totalRows || endRow - last > screenRows)) return;
  let before = screenRows * (direction < 0 ? 3 : 2);
  let after = screenRows * (direction > 0 ? 3 : 2);
  let [start, end] = windowForCatalogRow(first, before, after + (last - first));
  catalogPriorityStart = first * catalogColumns;
  catalogPriorityEnd = (last + 1) * catalogColumns;
  const focused = document.activeElement?.closest?.('.product');
  if (focused && catalog.contains(focused)) {
    const focusedIndex = Number(focused.dataset.smartIndex);
    const focusedRow = Math.floor(focusedIndex / catalogColumns);
    if (focusedRow < start || focusedRow >= end) document.activeElement?.blur();
  }
  mountCatalogWindow(start, end);
}
function scheduleCatalogWindow() {
  if (catalogRenderFrame) return;
  catalogRenderFrame = requestAnimationFrame(() => { catalogRenderFrame = 0; appendCatalogBatchIfNear(true); });
}
window.addEventListener('resize', scheduleCatalogWindow, {passive:true});

function createCatalogCards(start, end) {
  const displayedProducts = catalogRenderedProducts.slice(start, end);
  const newCards = [];

  displayedProducts.forEach((product, offset) => {
    const productIndex = start + offset;
    const cleanTitle = product.title;

    const card = document.createElement("div");

    card.className = "product";

    if (catalogAnimateInitial && productIndex < 8) {
      card.classList.add("product-enter");
      card.style.setProperty("--enter-delay", productIndex * 35 + "ms");
    }

    card.dataset.productId = String(product.id);
    card.dataset.smartIndex = String(productIndex);
    card.dataset.flowerCategory = product.category || "";
    card.dataset.flowerSubtype = product.subtype || "";
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", product.title);
    card.tabIndex = 0;
    card.dataset.available = product.available === true ? "true" : "false";

    card.dataset.search = productSearchText(product);

    card.innerHTML = `

  <div class="product-number">
    ${escapeHtml(product.id)}
  </div>

  <div class="product-image">

  <img
    src="${escapeHtml(flowerPhotoUrl(product.image, '400x0'))}"
    data-photo-url="${escapeHtml(flowerPhotoUrl(product.image, '400x0'))}"
    alt="${escapeHtml(product.title)}"
    width="104"
    height="116"
    loading="eager"
    fetchpriority="${productIndex >= catalogPriorityStart && productIndex < catalogPriorityEnd ? "high" : "auto"}"
    decoding="async"
  >

</div>

  <div class="product-info">

   <div class="product-title">
  ${escapeHtml(cleanTitle)}
</div>

${product.available === true ? "" : '<div class="badge-stock">Нет в наличии</div>'}

<div class="cart-stamp" aria-live="polite" aria-hidden="true"></div>
  </div>

  <div class="product-right">

    <div class="product-price">
      ${escapeHtml(product.price)} ₽
    </div>

    <div class="controls">

      <button class="minus" aria-label="Уменьшить количество">
        −
      </button>

      <span class="qty">

  <span class="qty-value">
    1
  </span>

</span>

      <button class="plus" aria-label="Увеличить количество">
        +
      </button>

    </div>

    <button class="add-btn">
      Добавить
    </button>

  </div>

`;

    const titleEl = card.querySelector(".product-title");
    const titleLength = String(product.title || "").length;
    const titleWords = String(product.title || "").trim().split(/\s+/);

    titleEl.replaceChildren();

    titleWords.forEach((wordText) => {
      const word = document.createElement("span");

      word.className = "product-title-word";
      word.textContent = wordText;
      titleEl.appendChild(word);
    });

    if (titleLength > 24) titleEl.classList.add("title-long");
    if (titleLength > 40) titleEl.classList.add("title-very-long");
    window.FlowerUI?.formatTileTitle?.(titleEl);

    let qty = 1;

    let qtyAnimating = false;

    const qtyBubble = card.querySelector(".qty");

    const qtyText = card.querySelector(".qty-value");

    const addBtn = card.querySelector(".add-btn");

    const plusBtn = card.querySelector(".plus");

    const minusBtn = card.querySelector(".minus");

    card.setDisplayedQuantity = (value) => {
      qty = Math.max(1, Number(value) || 1);
      qtyText.textContent = String(qty);
    };

    /* PLUS */

    card.querySelector(".plus").addEventListener("click", (e) => {
      e.stopPropagation();
      press(e.currentTarget);
      vibrate(15);

      if (qtyAnimating) return;

      const cartQty = getCartQuantity(product.id);

      if (cartQty > 0) {
        qtyBubble.classList.add("qty-bounce");
        changeCartQuantity(product.id, 1);

        setTimeout(() => {
          qtyBubble.classList.remove("qty-bounce");
        }, 220);

        return;
      }

      qtyAnimating = true;

      qty++;

      const oldValue = qtyText.textContent;

      qtyText.innerHTML = `
  <span class="qty-inner old">
    ${oldValue}
  </span>

  <span class="qty-inner new">
    ${qty}
  </span>
`;

      qtyBubble.classList.add("qty-bounce");

      setTimeout(() => {
        qtyBubble.classList.remove("qty-bounce");

        qtyText.textContent = qty;

        qtyAnimating = false;
      }, 220);
    });

    /* MINUS */

    card.querySelector(".minus").addEventListener("click", (e) => {
      e.stopPropagation();
      press(e.currentTarget);
      vibrate(15);
      if (qtyAnimating) return;

      const cartQty = getCartQuantity(product.id);

      if (cartQty > 0) {
        qtyBubble.classList.add("qty-bounce");
        changeCartQuantity(product.id, -1);

        setTimeout(() => {
          qtyBubble.classList.remove("qty-bounce");
        }, 220);

        return;
      }

      qtyAnimating = true;

      if (qty > 1) {
        qty--;

        qtyText.innerHTML = `
  <span class="qty-inner new">
    ${qty}
  </span>
`;

        qtyBubble.classList.add("qty-bounce");

        setTimeout(() => {
          qtyBubble.classList.remove("qty-bounce");

          qtyText.textContent = qty;

          qtyAnimating = false;
        }, 220);
      } else {
        qtyAnimating = false;
      }
    });

    if (!product.available) {
      addBtn.textContent = "Добавить";

      qtyText.textContent = "0";

      addBtn.disabled = true;

      plusBtn.disabled = true;

      minusBtn.disabled = true;

      card.classList.add("out-of-stock");
      card.setAttribute("aria-disabled", "true");
    }
    /* ADD BUTTON */

    card.querySelector(".add-btn").addEventListener("click", (e) => {
      e.stopPropagation();
      press(e.currentTarget);
      const cartQty = getCartQuantity(product.id);
      addToCart(product, cartQty > 0 ? 1 : qty);
      vibrate(15);
      // Same desktop keyboard workflow as the tomato catalogue. Do not steal
      // focus from a product modal or open a software keyboard on touch devices.
      if (hasDesktopSearchQuery() && canUseDesktopCatalogSearch()) {
        searchInput.focus({ preventScroll: true });
        searchInput.select();
      }
    });

    /* POPUP */

    card.addEventListener("click", (e) => {
      if (e.target.closest(".controls") || e.target.closest(".add-btn")) {
        return;
      }

      if (catalogPopupPending || isDialogVisible(popup)) return;
      catalogPopupPending = true;
      press(card);
      lockBody();

      setTimeout(() => {
        popup.style.display = "flex";
        catalogPopupPending = false;
      }, 140);

      popupBox.classList.add("modal-open-soft");

      setTimeout(() => {
        popupBox.classList.remove("modal-open-soft");
      }, 300);


      document.getElementById("popupTitle").textContent = product.title;

      document.getElementById("popupDescription").textContent =
        product.description;
      window.FlowerUI?.openProduct(product, card);
    });

    const img = card.querySelector(".product-image img");
    const imageBox = card.querySelector(".product-image");

    if (img && imageBox) {
      const showImage = () => {
        const source=img.getAttribute('src');
        if (!source || !img.naturalWidth) return;
        if (img.dataset.failedThumb && source===flowerPhotoUrl(product.image)) {
          window.BotanicalPerf?.photoOutcome('fallbackLoaded',img.dataset.photoUrl);
        } else if (source===img.dataset.photoUrl) {
          window.BotanicalPerf?.photoOutcome('primaryLoaded',img.dataset.photoUrl);
        }
        imageBox.classList.remove("image-failed");
        imageBox.classList.add("image-ready");
        img.classList.add("loaded");
      };
      const showImageFallback = () => {
        const source=img.getAttribute('src');
        if (!source || !img.complete || img.naturalWidth>0) return;
        const placeholder=window.FlowerPrototype?.isOnline && window.FlowerPrototype.photoPlaceholder;
        if (source===placeholder) return;
        const full=flowerPhotoUrl(product.image), thumb=img.dataset.photoUrl;
        if (source===thumb && thumb!==full) {
          img.dataset.failedThumb='1';
          window.BotanicalPerf?.photoOutcome('thumbnailError',thumb);
          requestCatalogPhotoRecovery(thumb);
        } else {
          window.BotanicalPerf?.photoOutcome('originalError',thumb);

        }
        img.classList.remove("loaded");
        imageBox.classList.remove("image-ready");
        imageBox.classList.add("image-failed");
        flowerPhotoFallback(img, product.image, placeholder);
      };

      img.addEventListener("load", showImage);
      img.addEventListener("error", showImageFallback);
      if (img.getAttribute("src") && img.complete) {
        if (img.naturalWidth > 0) {
          showImage();
        } else {
          showImageFallback();
        }
      }
    }

    newCards.push(card);
  });
  return newCards;
}

function restoreCatalogAfterChat() {
  if (catalogRefreshDeferredForChat) {
    catalogRefreshDeferredForChat = false;
    void refreshCatalogInBackground();
  }
  if (!catalog || catalog.children.length || !products.length) return false;

  renderProducts();
  applyProductSearch();
  return true;
}

window.restoreCatalogAfterChat = restoreCatalogAfterChat;

/* ADD TO CART */

function addToCart(product, qty) {
  const existing = cart.find((item) => {
    return String(item.id) === String(product.id);
  });

  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({
      ...product,
      qty,
    });
  }

  updateCart();
}

/* UPDATE CART */

function updateCart() {
  const totalItems = cart.reduce((sum, item) => {
    return sum + item.qty;
  }, 0);

  const totalPrice = cart.reduce((sum, item) => {
    return sum + item.price * item.qty;
  }, 0);

  document.getElementById("cartCount").textContent = `${totalItems} шт.`;

  const cartPrice = document.getElementById("cartPrice");
  const formattedTotalPrice = `${totalPrice.toLocaleString("ru-RU")} ₽`;
  const priceChanged = cartPrice.textContent.trim() !== formattedTotalPrice;

  cartPrice.textContent = formattedTotalPrice;

  if (priceChanged) {
    cartPrice.classList.remove("price-pop");

    void cartPrice.offsetWidth;

    cartPrice.classList.add("price-pop");
  }

  document.getElementById("cartFooterCount").textContent = `${totalItems} шт.`;

  document.getElementById("cartFooterPrice").textContent =
    `${totalPrice.toLocaleString("ru-RU")} ₽`;

  const checkoutBtn = document.getElementById("checkoutBtn");

  const isCartEmpty = cart.length === 0 && !(ONLINE_ORDERS && readPendingOrderRequest());
  checkoutBtn.disabled = isCartEmpty;
  checkoutBtn.classList.toggle("disabled-btn", isCartEmpty);
  checkoutBtn.setAttribute("aria-disabled", isCartEmpty ? "true" : "false");

  renderCart();
  syncProductCardsFromCart();

  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

/* RENDER CART */

function getItemsInCatalogOrder(items) {
  return [...(items || [])].sort((a, b) =>
    String(a.id).localeCompare(String(b.id), "ru", { numeric: true }),
  );
}

function renderCart() {
  cartItems.innerHTML = "";

  getItemsInCatalogOrder(cart).forEach((item) => {
    const div = document.createElement("div");

    div.className = "cart-item";

    div.innerHTML = `

      <div class="cart-item-main">
        <img class="cart-item-image" src="${escapeHtml(flowerPhotoUrl(item.image, '400x0'))}" alt="" width="44" height="44" loading="lazy" decoding="async">
        <div class="cart-item-title">${escapeHtml(item.title)}</div>
      </div>

      <div class="cart-controls">

        <button class="minus" aria-label="Уменьшить количество">
          −
        </button>

        <span class="cart-qty">
        ${Number(item.qty) || 0}
        </span>

        <button class="plus" aria-label="Увеличить количество">
          +
        </button>

      </div>

    `;

    const image = div.querySelector(".cart-item-image");
    const placeholder = window.FlowerPrototype?.photoPlaceholder;
    if (image && placeholder) {
      const usePlaceholder = () => {
        flowerPhotoFallback(image, item.image, placeholder);
      };
      image.addEventListener("error", usePlaceholder);
      if (image.complete && !image.naturalWidth) usePlaceholder();
    }

    /* PLUS */

    div.querySelector(".plus").addEventListener("click", () => {
      item.qty++;

      updateCart();
    });

    /* MINUS */

    div.querySelector(".minus").addEventListener("click", () => {
      item.qty--;

      if (item.qty <= 0) {
        cart = cart.filter((cartItem) => {
          return cartItem.id !== item.id;
        });
      }

      updateCart();
    });

    cartItems.appendChild(div);
  });
}

/* OPEN CART */

let cartOpening = false;
function openCartFrom(control) {
  if (cartOpening || isDialogVisible(cartModal)) return;
  window.FlowerUI.afterPanelPress(control, (pressDelay) => {
    if (cartOpening || isDialogVisible(cartModal)) return;
    cartOpening = true;
    vibrate(15);
    void refreshCatalogAvailabilityInBackground();

    catalogScrollPosition = window.scrollY;
    sessionStorage.setItem("flowerCatalogScroll", String(catalogScrollPosition));

    lockBody();

    setTimeout(() => {
      cartModal.style.display = "flex";
      cartOpening = false;
    }, 110 - pressDelay);

    cartBox.classList.add("modal-open-heavy");

    setTimeout(() => {
      cartBox.classList.remove("modal-open-heavy");
    }, 700);
  });
}
document.getElementById("openCartBtn").onclick = () => openCartFrom(document.getElementById("openCartBtn"));

/* CHECKOUT */

let checkoutOpening = false;
document.getElementById("checkoutBtn").onclick = () => {
  if (!ONLINE_ORDERS) {
    showToast("Это макет. Оформление ещё не подключено.");
    return;
  }
  if (checkoutOpening || orderSending || !isDialogVisible(cartModal) ||
      (!cart.length && !readPendingOrderRequest())) return;
  window.FlowerUI.afterPanelPress(document.getElementById("checkoutBtn"), (pressDelay) => {
    if (checkoutOpening || orderSending || !isDialogVisible(cartModal) ||
        (!cart.length && !readPendingOrderRequest())) return;
    checkoutOpening = true;
    vibrate(20);
    void refreshCatalogAvailabilityInBackground();
    prepareCheckoutForOpen();
    if (pressDelay) cartBox.classList.add("flower-checkout-switch");
    cartBox.classList.add("modal-hide");

    setTimeout(() => {
      cartModal.style.display = "none";

      unlockBody();

      cartBox.classList.remove("modal-hide", "flower-checkout-switch");

      checkoutModal.style.display = "flex";
      lockBody();

      checkoutBox.classList.add("modal-open-medium");
      checkoutOpening = false;
      resumePendingFlowerOrder();

      setTimeout(() => {
        checkoutBox.classList.remove("modal-open-medium");
      }, 650);
    }, 180 - pressDelay);
  });
};

async function checkFreshOrderAvailability() {
  let config;
  try {
    config = await window.FlowerOrders.getConfig();
    if (!config.prepared || !config.ordersEnabled) {
      // Приём мог быть включён владельцем уже после открытия формы.
      config = await window.FlowerOrders.getConfig({fresh:true});
    }
  } catch {
    const error = new Error("Не удалось проверить доступность оформления. Заказ не отправлен. Попробуйте ещё раз.");
    error.code = "ORDER_AVAILABILITY_UNAVAILABLE";
    throw error;
  }
  if (!config.prepared || !config.ordersEnabled) {
    const error = new Error((config.prepared ? "Каталог закрыт." : "Заказы ещё подготавливаются.") +
      " Заказ не отправлен.");
    error.code = "ORDER_AVAILABILITY_PAUSED";
    throw error;
  }
}

async function submitOrder(options = {}) {

  if (!ONLINE_ORDERS) return;
  if (orderSending) return;

  orderSending = true;

  const btn = document.getElementById("createOrderBtn");
  const orderSubmitError = document.getElementById("orderSubmitError");

  if (orderSubmitError) orderSubmitError.hidden = true;

  const nameInput = document.getElementById("clientName");

  const phoneInput = document.getElementById("clientPhone");

  if (foundClient) {
    setCheckoutIdentityFieldsVisible(false);
  }

  btn.classList.add("loading-btn");
  btn.disabled = true;
  btn.setAttribute("aria-busy", "true");

  btn.innerHTML = '<div class="loading-spinner"></div>';

  const blocker = document.createElement("div");

blocker.id = "loadingBlocker";

blocker.style.cssText = `
position:fixed;
inset:0;
z-index:999999;
background:transparent;
background: rgba(0,0,0,0.02);
touch-action:none;
`;

document.body.appendChild(blocker);

  const pendingRequest = options.pendingRequest || readPendingOrderRequest();
  const pendingPayload = getPendingOrderPayload(pendingRequest);

  let name = pendingPayload
    ? String(pendingPayload.name || "").trim()
    : nameInput.value.trim();

  let phone = pendingPayload
    ? String(pendingPayload.phone || "").trim()
    : phoneInput.value.trim();

  let pickupText = pendingPayload
    ? String(pendingPayload.pickup || "").trim()
    : getReceivingText();

  const selected = clientOrders.find(order => order.orderId === selectedOrderId);
  const selectedProof = window.FlowerOrders.proof(savedOrders.find(order=>order.orderId===selectedOrderId));
  let customerOrderProof;
  const phoneAddon = pendingPayload ? pendingPayload.phoneAddon === true : orderMode === "addon" && selected?.phoneAddon === true;
  if (orderMode === "addon" && selected && !phoneAddon && !pendingPayload) {
    name = selected.order.name;
    phone = formatPhone(foundClient?.phone || phone);
    pickupText = selected.order.pickup;
  } else if (orderMode === "normal" && !pendingPayload) {
    const samePhone = value => normalizeComparablePhone(value) === normalizeComparablePhone(phone);
    const customer = foundClient && samePhone(foundClient.phone) ? foundClient : null;
    const savedOrder = savedOrders.find(order => customer?.orders?.some(entry => entry.orderId === order.orderId) &&
      window.FlowerOrders.proof(order)) || savedOrders.find(order => order.syncState !== "unavailable" &&
        samePhone(order.phone) && window.FlowerOrders.proof(order));
    customerOrderProof = window.FlowerOrders.proof(savedOrder);
    // Для самостоятельного заказа сохраняем введённые данные.
  }

  const payloadItems = pendingPayload ? pendingPayload.items || [] : cart;
  const pendingDisplayItems = Array.isArray(pendingRequest?.displayItems)
    ? pendingRequest.displayItems
    : [];
  const submittedItems = payloadItems.map((payloadItem) => {
    const cartItem = pendingPayload && payloadItem.title ? payloadItem : pendingDisplayItems.find(
      (item) => String(item.id) === String(payloadItem.id),
    ) || cart.find(
      (item) => String(item.id) === String(payloadItem.id),
    );

    return {
      id: payloadItem.id,
      title: cartItem ? cartItem.title : String(payloadItem.title || ""),
      price: cartItem
        ? Number(cartItem.price) || 0
        : Number(payloadItem.price) || 0,
      qty: Number(payloadItem.qty) || 0,
    };
  });

  const totalItems = submittedItems.reduce((sum, item) => {
    return sum + item.qty;
  }, 0);

  let submittedOrderLabel = pendingPayload
    ? String(pendingPayload.orderLabel || "")
    : orderLabel;

  let orderPayload, clientRequestId;
  try {
    if (pendingRequest && !pendingPayload) throw new Error("Не удалось прочитать прежнюю отправку.");
    if (!pendingRequest && orderMode === "normal" && savedOrders.length >= SAVED_ORDERS_LIMIT)
      throw new Error("Достигнут предел сохранённых заказов. Сохраните личные коды доступа и обратитесь к продавцу.");
    orderPayload = pendingPayload ? {...pendingPayload} : window.FlowerOrders.orderPayload({
      name,phone,pickup:pickupText,mode:orderMode,selectedOrderId,
      chatToken:phoneAddon?undefined:selectedProof?.chatToken,phoneAddon,customerOrderProof,orderLabel,items:submittedItems,
    });
    // Для новой отправки проверяем приём до сохранения идентификатора.
    // Уже сохранённую отправку проверяем с прежним ID даже при закрытом приёме.
    if (!pendingRequest) await checkFreshOrderAvailability();
    clientRequestId = pendingRequest ? String(pendingRequest.id) : getOrCreateClientRequestId(orderPayload,submittedItems);
    orderPayload.clientRequestId = clientRequestId;
  } catch (error) {
    blocker.remove();
    orderSending = false;
    resetCheckoutSubmitButton();
    foundClient = null;
    setCheckoutIdentityFieldsVisible(true);
    if (orderSubmitError) {
      orderSubmitError.textContent = error.message || "Не удалось подготовить отправку.";
      orderSubmitError.hidden = false;
    }
    return;
  }

  return sendOrderWithRecovery(orderPayload, () => {
    if (!orderSubmitError) return;
    orderSubmitError.textContent = orderPayload.mode === "addon"
      ? "Проверяем подтверждение дозаказа…"
      : "Проверяем подтверждение заказа…";
    orderSubmitError.hidden = false;
  }, Boolean(pendingRequest))
    .then((result) => {
      const resultError = getOrderResultError(result);
      if (resultError) throw resultError;

      const publicAddon = orderPayload.phoneAddon === true;
      if (publicAddon) {
        if (result.mode !== 'addon' || result.phoneAddon !== true || result.orderId !== orderPayload.selectedOrderId ||
            result.seasonId !== window.FlowerOrders.seasonId || result.chatToken || result.order ||
            !Number.isFinite(result.addedTotal) || Math.abs(result.addedTotal - submittedItems.reduce((sum,item)=>sum+Math.round(item.price*100)*item.qty,0)/100)>0.011)
          throw new Error('Сервер не подтвердил дозаказ.');
      } else if (result.mode !== orderPayload.mode || result.order?.orderId !== result.orderId ||
          !window.FlowerOrders.isToken(result.chatToken) ||
          (orderPayload.mode === "addon" && (result.orderId !== orderPayload.selectedOrderId || result.chatToken !== orderPayload.chatToken))) {
        throw new Error("Сервер не подтвердил выбранный заказ.");
      }
      if (result.mode === "addon" || result.mode === "normal") {
        orderMode = result.mode;
      }

      const orderId = result.orderId;
      // Полная карточка из Sheets, не сложение локального старого состава.
      const serverOrder = result.order;
      if (!publicAddon) {
        name = serverOrder.name;
        pickupText = window.FlowerOrders.receivingCity(serverOrder.pickup);
        submittedOrderLabel = serverOrder.orderLabel || "";
      } else submittedOrderLabel = "";
      const displayItems = orderMode === "addon" ? submittedItems : serverOrder.items;
      const displayCount = orderMode === "addon" ? totalItems : serverOrder.itemCount;
      const serverAddedTotal = Number(result.addedTotal ?? result.total);
      if (!Number.isFinite(serverAddedTotal)) throw new Error("Не получена сумма отправки.");
      const confirmedTotalPrice = orderMode === "addon" ? serverAddedTotal : serverOrder.total;
      const confirmedOrderTotal = publicAddon ? null : serverOrder.total;
      if (!publicAddon) saveOrderSnapshot({
        orderId, phone, clientRequestId, seasonId:result.seasonId,
        chatToken:result.chatToken, serverOrder,
      });

      lastOrderId = orderId;
      lastAddonReceiptForChat = orderMode === "addon" && !publicAddon
        ? {orderId, requestId:clientRequestId, items:orderPayload.items.map(item=>({...item}))}
        : null;
      const today = orderMode === "addon" ? new Date() : new Date(serverOrder.createdAt);

      document.getElementById("clientModal").style.display = "none";
      unlockBody();

      document.getElementById("orderSelectModal").style.display = "none";
      unlockBody();

      document.getElementById("sheetTitle").textContent =
        orderMode === "addon"
          ? "ДОЗАКАЗ " + orderId
          : "ЗАКАЗ " + orderId;

      document.getElementById("sheetDate").innerHTML =
        today.toLocaleDateString("ru-RU");

      document.getElementById("sheetOrderLabel").textContent = submittedOrderLabel;


      document.getElementById("sheetClient").innerHTML = sheetClientMarkup(name, phone, pickupText);

      setSheetAddonSummary({
        isAddon: orderMode === "addon",
        addedTotal: confirmedTotalPrice,
        orderTotal: confirmedOrderTotal,
      });

      document.getElementById("sheetTotalItems").textContent = `${displayCount} шт.`;
      document.getElementById("sheetSyncState").hidden = true;

      // Эта временная копия для окна отправки не является подтверждением:
      // основной заказ с ключом уже сохранён выше.
      try {
      localStorage.removeItem(ORDER_DRAFT_KEY);
      localStorage.setItem(
        PENDING_SHEET_KEY,
        JSON.stringify({
          title: document.getElementById("sheetTitle").textContent,
          date: today.toLocaleDateString("ru-RU"),
          client: sheetClientMarkup(name, phone, pickupText),
          total: `${confirmedTotalPrice.toLocaleString("ru-RU")} ₽`,
          totalItems: `${displayCount} шт.`,
          orderId: orderId,
          mode: orderMode,
          addedTotal: confirmedTotalPrice,
          orderTotal: confirmedOrderTotal,
          items: displayItems,
          ...(lastAddonReceiptForChat ? {addonItems:lastAddonReceiptForChat.items} : {}),
          requestId:clientRequestId,
          ...(publicAddon ? {phoneAddon:true,clientFields:{name,phone,pickup:pickupText}} : {}),
          orderLabel:submittedOrderLabel,
        }),
      );
      } catch { /* Заказ и ключ уже сохранены; продолжаем оформление. */ }

      fillSheetItems(displayItems);

      btn.innerHTML = `
  <div class="success-check">
    ✓
  </div>
`;
      navigator.vibrate?.([80, 50, 80]);
      cart = commitConfirmedOrderCart(cart, submittedItems, clientRequestId);
      setTimeout(() => {
        document.getElementById("loadingBlocker")?.remove();

        checkoutModal.style.display = "none";

        resetCheckoutAfterSuccessfulOrder();

        unlockBody();

        sheetModal.style.display = "flex";
        generatedFile = null;
        document.getElementById("saveBtn").style.display = "flex";

        lockBody();

        updateCart();

        savedSheetMode = false;
        document.getElementById("savedSheetActions").hidden = true;
        document.querySelector(".sheet-message").style.display = "block";
        document.querySelector(".sheet-buttons").style.display = "flex";
        setPhoneAddonReceiptUI_(publicAddon);

        document.body.style.overflow = "hidden";

         try {
          window.FlowerCelebration?.play();
        } catch (error) {
          console.warn("Не удалось показать цветочный салют", error);
        }
        
        if (publicAddon) return; // Уже отправлено продавцу, старый чат не открываем.
        const pngToken = ++sheetGenerationToken;
        const savedOrderForPng = savedOrders.find(
          (order) => String(order.orderId) === String(orderId),
        );
        createSheetPngFile({
          orderId,
          cacheKey: getSavedOrderPngCacheKey(savedOrderForPng) + "|receipt:" + clientRequestId,
          token: pngToken,
        })
          .then((file) => {
            if (!file || pngToken !== sheetGenerationToken) return;
            generatedFile = file;
            window.onFlowerOrderPngReady_?.();
          })
          .catch((error) => {
            console.error("Не удалось подготовить карточку заказа", error);
            if (pngToken === sheetGenerationToken) {
              showToast("Заказ создан, но карточку не удалось подготовить");
            }
          });
      }, 900);
    })

    .catch((err) => {

      console.error("Не удалось создать заказ", err);
      document.getElementById("loadingBlocker")?.remove();

      if (err && err.code === "SEASON_CLOSED") {
        showCatalogSeasonClosed(true);
        return;
      }

      orderSending = false;

      btn.classList.remove("loading-btn");
      btn.disabled = false;
      btn.removeAttribute("aria-busy");

      if (err?.code === "ORDER_NOT_WRITTEN") {
        clearClientRequestId(clientRequestId);
        foundClient = null;
        setCheckoutIdentityFieldsVisible(true);
        nameInput.value = name;
        phoneInput.value = phone;
        btn.textContent = "Создать заказ";
        if (orderSubmitError) {
          orderSubmitError.textContent = err.serverCode === "CUSTOMER_ACCESS_REQUIRED"
            ? err.message + ". Корзина сохранена."
            : "Заказ не записан. " + err.message + ". Исправьте состав или данные и отправьте снова.";
          orderSubmitError.hidden = false;
        }
        rejectedOrderItems = err.unavailableItems || [];
        const removeButton = document.getElementById("removeUnavailableOrderItems");
        if (removeButton) removeButton.hidden = !rejectedOrderItems.length;
        if (err.serverCode === "SEASON_CLOSED") showCatalogSeasonClosed(true);
        showToast("Заказ не записан. Проверьте сообщение в форме оформления.");
        return;
      }

      btn.textContent = "Повторить сейчас";

      if (orderSubmitError) {
        orderSubmitError.textContent = "Подтверждение пока не получено. Отправка сохранена. Каталог повторит проверку при возвращении связи или следующем открытии.";
        orderSubmitError.hidden = false;
      }

      showToast("Ожидаем подтверждения заказа. Отправка сохранена.");
    });
}

/* CREATE ORDER */

document.getElementById("createOrderBtn").onclick = async () => {
  if (!ONLINE_ORDERS || orderSending) return;
  const pendingRequest = readPendingOrderRequest();
  if (pendingRequest && getPendingOrderPayload(pendingRequest)) {
    await submitOrder({ pendingRequest });
    return;
  }
  if (pendingRequest) {
    showToast("Сохранённую отправку не удалось прочитать. Не создавайте заказ заново — проверьте его у продавца.");
    return;
  }
  if (!validateCheckoutForm()) return;
  if (!cart.length) { showToast("Добавьте цветы в корзину."); return; }
  foundClient = null;
  orderMode = "normal";
  selectedOrderId = null;
  selectedOrderColumn = null;
  orderLabel = "";

  const phone = document.getElementById("clientPhone").value.trim().replace(/\D/g, "");

  orderSending = true;

  const btn = document.getElementById("createOrderBtn");
  const orderSubmitError = document.getElementById("orderSubmitError");

  if (orderSubmitError) orderSubmitError.hidden = true;

  btn.classList.add("loading-btn");
  btn.disabled = true;
  btn.setAttribute("aria-busy", "true");

  btn.innerHTML = '<div class="loading-spinner"></div>';

  const nameInput = document.getElementById("clientName");

  const phoneInput = document.getElementById("clientPhone");

  try {
    const proofs = window.FlowerOrders.proofs(savedOrders);
    // Поиск по телефону всегда доступен, полные карточки только по ключу.
    const data = await window.FlowerOrders.post("order_lookup", {phone,orders:proofs,phoneAddonLookup:true}, {timeoutMs:30000});

    if (isSeasonClosedResponse(data)) {
      showCatalogSeasonClosed(true);
      return;
    }

    if (
      !data ||
      Array.isArray(data) ||
      data.success !== true || data.lookupVersion !== CATALOG_CLIENT_LOOKUP_VERSION
    ) {
      const versionError = new Error(
        "Сервер поиска клиентов не обновлён"
      );
      versionError.code = "CLIENT_LOOKUP_VERSION_MISMATCH";
      throw versionError;
    }

    if (data.phoneAddonEnabled !== true || !Array.isArray(data.addonCandidates)) {
      const error = new Error('Сначала обновите сервер заказов.');
      error.code = 'CLIENT_LOOKUP_VERSION_MISMATCH'; throw error;
    }
    if (data.found === true || data.addonCandidates.length) {
      if (!Array.isArray(data.orders) || (data.found === true && (!data.orders.length ||
          !Number.isSafeInteger(data.orderCount) || normalizeComparablePhone(data.phone)!==normalizeComparablePhone(phone))))
        throw new Error("Не получены сохранённые заказы.");
      let confirmed = savedOrders;
      for (const entry of data.orders) {
        const access = proofs.find(proof => proof.orderId === entry.orderId);
        if (!access || entry.order?.orderId !== entry.orderId) throw new Error("Не подтверждён доступ к заказу.");
        confirmed=window.FlowerOrders.mergeOrder(confirmed,entry.order,{chatToken:access.chatToken,phone:formatPhone(data.phone)});
      }
      replaceOnlineSavedOrders(confirmed);
      orderSending = false;

      foundClient = {...data,name:nameInput.value.trim(),phone,pickup:getReceivingText()};
      clientOrders = data.orders.map(entry => ({
        ...entry, totalQty:entry.order.itemCount, issued:entry.order.issued,
      }));
      for (const candidate of data.addonCandidates) {
        if (!window.FlowerOrders.isOrderId(candidate?.orderId) || candidate.issued !== false ||
            clientOrders.some(entry=>entry.orderId===candidate.orderId)) continue;
        clientOrders.push({orderId:candidate.orderId,title:String(candidate.title||'Заказ'),issued:false,phoneAddon:true});
      }
      updateAddonOrderAvailability_();
      const city = window.FlowerOrders.receivingCity(foundClient.pickup);

      document.getElementById("clientFoundInfo").innerHTML = `

  <div class="client-info-card">

  <div class="client-row">
  <span class="client-icon person-icon"></span>
  <span>${escapeHtml(foundClient.name)}</span>
</div>

<div class="client-row">
  <span class="client-icon phone-icon"></span>
  <span>${escapeHtml(formatPhone(foundClient.phone))}</span>
</div>

${city ? `<div class="client-row">
  <span class="client-icon map-icon"></span>
  <span>${escapeHtml(city)}</span>
</div>` : ""}

  <div class="client-orders">

  <span
    class="client-icon order-icon"
  ></span>

   Предыдущих заказов:
  ${clientOrders.length}

</div>

</div>

  <div class="client-next-order">
    <div class="client-next-order-title">
      ${getAddonEligibleOrders_().length ? "Как оформить корзину?" : "Оформить отдельный заказ"}
    </div>
  </div>

`;
      document.getElementById("clientModal").style.display = "flex";
      lockBody();
      btn.classList.remove("loading-btn");

      btn.disabled = false;
  btn.removeAttribute("aria-busy");

  btn.innerHTML = "Создать заказ";
      return;
    }
  } catch (err) {
    const availabilityError = err?.code === "ORDER_AVAILABILITY_UNAVAILABLE" ||
      err?.code === "ORDER_AVAILABILITY_PAUSED";
    if (!availabilityError) console.error("Не удалось проверить клиента", err);

    orderSending = false;
    btn.classList.remove("loading-btn");
    btn.disabled = false;
    btn.removeAttribute("aria-busy");
    btn.innerHTML = "Создать заказ";

    if (availabilityError) {
      if (orderSubmitError) {
        orderSubmitError.textContent = err.message;
        orderSubmitError.hidden = false;
      } else showToast(err.message);
      return;
    }
    showToast(
      err && err.code === "CLIENT_LOOKUP_VERSION_MISMATCH"
        ? "⚠️ Сервер каталога не обновлён. Заказ не отправлен"
        : "⚠️ Не удалось проверить номер. Повторите ещё раз",
    );
    return;
  }

  orderMode = "normal";

  orderSending = false;

  await submitOrder();

  return;
};

/* SAVE */

function downloadOrderPng(file) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

let orderShareInProgress = false;

function setOrderShareInProgress_(value) {
  orderShareInProgress = Boolean(value);
  const button = document.getElementById("saveBtn");
  if (!button) return;

  button.setAttribute("aria-disabled", String(orderShareInProgress));
  if (orderShareInProgress) {
    button.setAttribute("aria-busy", "true");
    button.style.pointerEvents = "none";
  } else {
    button.removeAttribute("aria-busy");
    button.style.pointerEvents = "";
  }
}

function restorePendingSheetAfterCancelledShare_(pendingSheetBackup) {
  if (!pendingSheetBackup || localStorage.getItem(PENDING_SHEET_KEY)) return;
  localStorage.setItem(PENDING_SHEET_KEY, pendingSheetBackup);
}

async function shareOrderCardToMax_() {
  // Защита от двойного тапа, пока системное окно MAX открывается или закрывается.
  if (orderShareInProgress) return;

  if (!generatedFile) {
    showToast("⏳ Карточка ещё создаётся");
    return;
  }

  setOrderShareInProgress_(true);

  // Сначала помечаем карточку завершённой, затем передаём управление MAX.
  // Мобильный браузер может быть приостановлен сразу после navigator.share(),
  // поэтому очистка только после await оставляла окно для повторной отправки.
  const pendingSheetBackup = localStorage.getItem(PENDING_SHEET_KEY);
  localStorage.removeItem(PENDING_SHEET_KEY);
  let shareCompleted = false;

  const hour = new Date().getHours();
  let greeting;

  if (hour >= 5 && hour <= 10) {
    greeting = "Доброе утро";
  } else if (hour >= 11 && hour <= 17) {
    greeting = "Добрый день";
  } else if (hour >= 18 && hour <= 22) {
    greeting = "Добрый вечер";
  } else {
    greeting = "Доброй ночи";
  }

  const shareData = {
    files: [generatedFile],
    title: "Заказ черенков цветов",
    text: `${greeting}! Заказ черенков цветов для подтверждения и оплаты. 🌷`,
  };

  try {
    if (
      navigator.share &&
      (!navigator.canShare || navigator.canShare({ files: [generatedFile] }))
    ) {
      await navigator.share(shareData);
    } else {
      downloadOrderPng(generatedFile);
    }

    shareCompleted = true;
    setTimeout(() => location.reload(), 300);
  } catch (error) {
    if (error && error.name === "AbortError") {
      restorePendingSheetAfterCancelledShare_(pendingSheetBackup);
      return;
    }

    console.warn("Системная отправка недоступна, сохраняем PNG", error);
    try {
      downloadOrderPng(generatedFile);
      shareCompleted = true;
      setTimeout(() => location.reload(), 300);
    } catch (downloadError) {
      restorePendingSheetAfterCancelledShare_(pendingSheetBackup);
      console.error("Не удалось отправить карточку", downloadError);
      showToast("Не удалось открыть карточку для отправки");
    }
  } finally {
    // После успешной передачи оставляем защиту до перезагрузки страницы.
    // При отмене или ошибке пользователь может безопасно попробовать ещё раз.
    if (!shareCompleted) setOrderShareInProgress_(false);
  }
}

function setPhoneAddonReceiptUI_(active) {
  phoneAddonReceiptVisible = Boolean(active);
  const button = document.getElementById('saveBtn');
  const label = button.querySelector('span');
  if (label) label.textContent = active ? 'Готово' : 'Отправить заказ';
  const notice = document.querySelector('.sheet-message');
  notice.querySelector('strong').textContent = active ? 'Дозаказ отправлен 🌷' : 'Заказ сформирован 🌷';
  notice.querySelector('p:not(.sheet-contact)').textContent = active
    ? 'Добавленные сорта записаны и отправлены продавцу в чат. Для просмотра старой переписки восстановите доступ к заказу.'
    : 'Пожалуйста, отправьте карточку заказа продавцу.';
}
document.getElementById("saveBtn").onclick = async () => {
  if (phoneAddonReceiptVisible) {
    try { localStorage.removeItem(PENDING_SHEET_KEY); } catch { /* No new write. */ }
    setPhoneAddonReceiptUI_(false);
    ++sheetGenerationToken; generatedFile = null;
    sheetModal.style.display = 'none'; unlockBody();
    updateCart(); return;
  }
  if (orderShareInProgress) return;
  if (typeof openOrderShareChooser_ === "function") {
    openOrderShareChooser_(lastOrderId);
    return;
  }
  await shareOrderCardToMax_();
};

/* CLOSE MODALS */

cartModal.addEventListener("click", (e) => {
  if (e.target === cartModal) {
    cartBox.classList.add("modal-hide");

    setTimeout(() => {
      cartModal.style.display = "none";

      unlockBody();

      cartBox.classList.remove("modal-hide");
    }, 200);
  }
});

checkoutModal.addEventListener("click", (e) => {

  if (orderSending) return;

  if (e.target === checkoutModal) {
    checkoutBox.classList.add("modal-hide");

    setTimeout(() => {
      checkoutModal.style.display = "none";

      unlockBody();

      checkoutBox.classList.remove("modal-hide");
    }, 200);
  }

});

popup.addEventListener("click", (e) => {
  if (e.target === popup) {
    popupBox.classList.add("modal-hide");

    requestAnimationFrame(() => {
      setTimeout(() => {
        popup.style.display = "none";
        window.FlowerUI?.closeProduct?.();
        document.getElementById("popupImage")?.removeAttribute("src");
        unlockBody();
        scheduleCatalogWindow();

        popupBox.classList.remove("modal-hide");
      }, 200);
    });
  }
});
const receivingMethodField = document.getElementById("receivingMethodField");
const receivingPickup = document.getElementById("receivingPickup");
const receivingShipping = document.getElementById("receivingShipping");
const receivingPickupNote = document.getElementById("receivingPickupNote");
const receivingShippingDetails = document.getElementById("receivingShippingDetails");
const receivingCity = document.getElementById("receivingCity");

const nameInput = document.getElementById("clientName");

const phoneInput = document.getElementById("clientPhone");

let foundClient = null;

let clientOrders = [];

let selectedOrderColumn = null;

let selectedOrderId = null;

let orderMode = "normal";

let orderLabel = "";

let orderSending = false;

document.getElementById("removeUnavailableOrderItems")?.addEventListener("click", () => {
  if (orderSending || readPendingOrderRequest()) return;
  const matchesRejected = item => rejectedOrderItems.some(rejected =>
    String(rejected.id)===String(item.id) && (!ONLINE_ORDERS || !rejected.title || rejected.title===item.title));
  const removed = cart
    .filter(matchesRejected)
    .map((item) => String(item.title || item.id));
  cart = cart.filter((item) => !matchesRejected(item));
  rememberCartRemovals(removed);
  updateCart();
  rejectedOrderItems = [];
  document.getElementById("removeUnavailableOrderItems").hidden = true;
  checkoutModal.style.display = "none";
  cartModal.style.display = "flex";
  lockBody();
});

function resetCheckoutSubmitButton() {
  const button = document.getElementById("createOrderBtn");
  if (!button) return;

  button.classList.remove("loading-btn");
  button.disabled = false;
  button.removeAttribute("aria-busy");
  button.textContent = "Создать заказ";
  const removeButton = document.getElementById("removeUnavailableOrderItems");
  if (removeButton) removeButton.hidden = true;

  const orderSubmitError = document.getElementById("orderSubmitError");
  if (orderSubmitError) {
    orderSubmitError.hidden = true;
    orderSubmitError.textContent = "";
  }
}

function prepareCheckoutForOpen() {
  if (!orderSending) resetCheckoutSubmitButton();
  if (!foundClient) setCheckoutIdentityFieldsVisible(true);
  if (!orderSending && rejectedOrderItems.length) {
    const status = document.getElementById("orderSubmitError");
    const removeButton = document.getElementById("removeUnavailableOrderItems");
    if (status) {
      status.textContent = "Заказ не записан. Недоступны: " +
        rejectedOrderItems.map((item) => item.title || item.id).join(", ") +
        ". Удалите недоступное и проверьте состав.";
      status.hidden = false;
    }
    if (removeButton) removeButton.hidden = false;
  }
  if (!orderSending && readPendingOrderRequest()) {
    const button = document.getElementById("createOrderBtn");
    const status = document.getElementById("orderSubmitError");
    const pending = getPendingOrderPayload(readPendingOrderRequest());
    if (button) button.textContent = "Повторить сейчас";
    if (status) {
      status.textContent = pending
        ? "Проверяем подтверждение предыдущего заказа автоматически."
        : "Не удалось прочитать сохранённую отправку. Обратитесь к продавцу, не создавая заказ повторно.";
      status.hidden = false;
    }
    if (button && !pending) button.disabled = true;
  }
}

/* Botanical Order Recovery — только сохранённая, ранее начатая отправка.
   Без фонового опроса; возобновление по событиям видимого приложения. */
function resumePendingFlowerOrder(openCheckout = false) {
  if (!ONLINE_ORDERS || orderSending || document.hidden || navigator.onLine === false) return false;
  if (document.getElementById("loadingScreen") || document.querySelector("dialog[open]")) return false;
  const pendingRequest = readPendingOrderRequest();
  const payload = getPendingOrderPayload(pendingRequest);
  if (!payload) return false;
  const top = getTopVisibleDialog();
  if (top !== checkoutModal) {
    if (!openCheckout || top || checkoutOpening) return false;
    prepareCheckoutForOpen();
    checkoutModal.style.display = "flex";
    lockBody();
  }
  // submitOrder использует сохранённый payload, а не изменённые поля формы.
  document.getElementById("clientName").value = payload.name;
  document.getElementById("clientPhone").value = payload.phone;
  void submitOrder({pendingRequest});
  return true;
}

function resetCheckoutAfterSuccessfulOrder() {
  orderSending = false;
  foundClient = null;
  clientOrders = [];
  selectedOrderColumn = null;
  selectedOrderId = null;
  orderMode = "normal";
  orderLabel = "";

  nameInput.value = "";
  phoneInput.value = "+7";
  receivingCity.value = "";
  setReceivingMethod("pickup");

  [nameInput, phoneInput, receivingCity].forEach(clearCheckoutFieldError);
  setCheckoutIdentityFieldsVisible(true);
  resetCheckoutSubmitButton();

  const orderLabelInput = document.getElementById("orderLabelInput");
  if (orderLabelInput) orderLabelInput.value = "";
}

const checkoutErrorTargets = new Map([
  [nameInput, document.getElementById("clientNameError")],
  [phoneInput, document.getElementById("clientPhoneError")],
  [receivingCity, document.getElementById("receivingCityError")],
]);

function setCheckoutFieldError(control, message) {
  const error = checkoutErrorTargets.get(control);
  control.classList.add("input-error");
  control.setAttribute("aria-invalid", "true");
  control.closest(".checkout-field")?.classList.add("has-error");
  if (error) error.textContent = message;
}

function clearCheckoutFieldError(control) {
  const error = checkoutErrorTargets.get(control);
  control.classList.remove("input-error");
  control.removeAttribute("aria-invalid");
  control.closest(".checkout-field")?.classList.remove("has-error");
  if (error) error.textContent = "";
}

function getReceivingMethod() {
  return receivingShipping.checked ? "shipping" : "pickup";
}

function getReceivingCity() {
  return receivingCity.value.trim().replace(/\s+/g, " ");
}

function getReceivingText() {
  return getReceivingMethod() === "shipping" ? getReceivingCity() : "";
}

function sheetClientMarkup(name, phone, pickup) {
  const city = window.FlowerOrders.receivingCity(pickup);

  const cityLine = city ? `
    <div class="sheet-client-row sheet-pickup">
      <span class="client-icon map-icon" aria-hidden="true"></span>
      <span>${escapeHtml(city)}</span>
    </div>
  ` : "";

  return `
    <div class="sheet-client-row">
      <span class="client-icon person-icon" aria-hidden="true"></span>
      <span>${escapeHtml(name)}</span>
    </div>

    <div class="sheet-client-row">
      <span class="client-icon phone-icon" aria-hidden="true"></span>
      <span>${escapeHtml(phone)}</span>
    </div>

    ${cityLine}
  `;
}

function syncReceivingFields() {
  const shipping = getReceivingMethod() === "shipping";
  const visible = !receivingMethodField.hidden;
  receivingPickupNote.hidden = shipping;
  receivingShippingDetails.hidden = !shipping;
  receivingPickup.disabled = !visible;
  receivingShipping.disabled = !visible;
  receivingCity.required = visible && shipping;
  receivingCity.disabled = !visible || !shipping;
  if (!receivingCity.required) clearCheckoutFieldError(receivingCity);
}

function setReceivingMethod(method) {
  receivingShipping.checked = method === "shipping";
  receivingPickup.checked = !receivingShipping.checked;
  syncReceivingFields();
}

function validateCheckoutForm() {
  [nameInput, phoneInput, receivingCity].forEach(clearCheckoutFieldError);

  const errors = [];
  const name = nameInput.value.trim();
  const nameRegex = /^[A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё\s.'’\-]*$/;
  const phoneDigits = phoneInput.value.replace(/\D/g, "");

  if (name.length < 2 || name.length > 120 || !nameRegex.test(name)) {
    errors.push([nameInput, "Укажите имя буквами"]);
  }

  if (phoneDigits.length !== 11 || phoneDigits[0] !== "7") {
    errors.push([phoneInput, "Введите номер полностью"]);
  }

  if (getReceivingMethod() === "shipping") {
    const city = getReceivingCity();
    if (!city) errors.push([receivingCity, "Укажите город"]);
    else if (city.length > 120) errors.push([receivingCity, "Название города слишком длинное"]);
  }

  errors.forEach(([control, message]) => setCheckoutFieldError(control, message));

  if (errors.length > 0) {
    errors[0][0].focus({ preventScroll: false });
    return false;
  }

  return true;
}

function setCheckoutIdentityFieldsVisible(visible) {
  document.getElementById("clientNameField").hidden = !visible;
  document.getElementById("clientPhoneField").hidden = !visible;
  receivingMethodField.hidden = !visible;
  syncReceivingFields();
}

let cardDownloaded = false;

let generatedFile = null;

let lastOrderId = "";
// Подтверждённая квитанция дозаказа для явной отправки в чат.
let lastAddonReceiptForChat = null;
let savedSheetMode = false;
let phoneAddonReceiptVisible = false;
let sheetGenerationToken = 0;
const sheetPngCache = new Map();
const SHEET_PNG_CACHE_LIMIT = 10;

function getSavedOrderPngCacheKey(order) {
  // Новая ревизия от фонового опроса не означает, что карточка изменилась.
  return JSON.stringify([
    "flower-catalog-order-v7", order?.orderId, order?.title, order?.createdAt, order?.dateLabel,
    order?.name, order?.phone, order?.pickup, order?.orderLabel,
    order?.total, order?.totalItems,
    (order?.items || []).map(item => [item.id, item.title, item.qty, item.price]),
    order?.requestIds || [],
  ]);
}

function getCachedSheetPng(cacheKey) {
  if (!cacheKey || !sheetPngCache.has(cacheKey)) return null;
  const file = sheetPngCache.get(cacheKey);
  sheetPngCache.delete(cacheKey);
  sheetPngCache.set(cacheKey, file);
  return file;
}

function cacheSheetPng(cacheKey, file) {
  if (!cacheKey || !file) return;
  sheetPngCache.delete(cacheKey);
  sheetPngCache.set(cacheKey, file);
  while (sheetPngCache.size > SHEET_PNG_CACHE_LIMIT)
    sheetPngCache.delete(sheetPngCache.keys().next().value);
}

function resolveWithin(promise, timeoutMs, fallbackValue = null) {
  return new Promise((resolve) => {
    let finished = false;
    const finish = (value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => finish(fallbackValue), timeoutMs);
    Promise.resolve(promise).then(finish, () => finish(fallbackValue));
  });
}

function dataUrlToBlob(dataUrl) {
  const commaIndex = dataUrl.indexOf(",");
  const header = dataUrl.slice(0, commaIndex);
  const mimeMatch = header.match(/^data:([^;]+)/);
  const binary = atob(dataUrl.slice(commaIndex + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: mimeMatch ? mimeMatch[1] : "image/png" });
}

async function canvasToPngBlob(canvas) {
  if (typeof canvas.toBlob === "function") {
    const blob = await resolveWithin(
      new Promise(resolve => canvas.toBlob(resolve, "image/png")),
      900,
      null,
    );
    if (blob) return blob;
  }
  return dataUrlToBlob(canvas.toDataURL("image/png"));
}

function makeOrderPngFile(blob, orderId) {
  const safeOrderId = String(orderId || "order").replace(/[^0-9A-Za-zА-Яа-я_-]/g, "");
  return new File([blob], `order-${safeOrderId || "order"}.png`, { type: "image/png" });
}

function drawRoundedCanvasRect(context, x, y, width, height, radius) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function wrapCanvasText(context, value, maxWidth) {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  if (!text) return [];
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const candidate = line ? line + " " + word : word;
    if (context.measureText(candidate).width <= maxWidth) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    if (context.measureText(word).width <= maxWidth) {
      line = word;
      continue;
    }
    for (const character of Array.from(word)) {
      if (line && context.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function readOrderPngData(sheet) {
  const text = selector => String(sheet.querySelector(selector)?.textContent || "").trim();
  const shown = selector => {
    const node = sheet.querySelector(selector);
    return node && !node.hidden;
  };
  const quantity = value => {
    const digits = String(value || "").trim().match(/^\d+(?:\s+\d+)*/)?.[0].replace(/\s/g, "");
    return (Number(digits) || 0) + " шт.";
  };
  const clientNode = sheet.querySelector("#sheetClient");
  const customerRows = clientNode?.querySelectorAll(".sheet-client-row:not(.sheet-pickup)");
  const customer = customerRows?.length
    ? Array.from(customerRows, row => row.textContent.trim()).filter(Boolean)
    : String(clientNode?.innerText || "").split(/\n+/).map(line => line.trim()).filter(Boolean);
  const pickup = text(".sheet-pickup");
  if (!customerRows?.length && pickup && customer[customer.length - 1] === pickup) customer.pop();
  return {
    title: text("#sheetTitle"), date: text("#sheetDate"), label: text("#sheetOrderLabel"),
    total: text("#sheetTotal"), caption: shown("#sheetTotalCaption") ? text("#sheetTotalCaption") : "",
    customer, pickup,
    items: Array.from(sheet.querySelectorAll("#sheetItems .sheet-chip"), chip => ({
      id: String(chip.querySelector(".sheet-sort-number")?.textContent || "").trim(),
      title: String(chip.querySelector(".sheet-name")?.textContent || "").trim(),
      qty: quantity(chip.querySelector(".sheet-qty")?.textContent),
    })),
    grandTotal: shown("#sheetGrandTotal") ? text("#sheetGrandTotalValue") : "",
    totalItems: quantity(text("#sheetTotalItems")),
    // У сохранённого заказа этот блок скрыт на экране, но входит в PNG.
    noticeTitle: text(".sheet-message > strong"),
    noticeBody: text(".sheet-message > p:not(.sheet-contact)"),
    noticeContact: text(".sheet-message .sheet-contact"),
  };
}

// Рисуем только подтверждённую карточку в одном canvas. Нет клонирования DOM
// каталога, фотографий, сетевых запросов, ожидания Cache API или внешнего сервиса.
async function drawLocalOrderPng(orderId) {
  const sheet = document.getElementById("sheetBox");
  if (!sheet) throw new Error("Карточка заказа не найдена");

  const data = readOrderPngData(sheet);

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Canvas недоступен");

  const width = 520;
  const pad = 20;
  const contentWidth = width - pad * 2;

  const font = (size, weight = 700) =>
    `${weight} ${size}px "Fira Sans", "Segoe UI", Arial, sans-serif`;

  const measure = (value, size, weight = 700) => {
    context.font = font(size, weight);
    return context.measureText(String(value || "")).width;
  };

  const wrap = (value, maxWidth, size, weight = 700) => {
    context.font = font(size, weight);
    return wrapCanvasText(context, String(value || ""), Math.max(32, maxWidth));
  };

  const colors = {
    page: "#f8f6eb",
    pageShadow: "#d8ddc8",

    headerA: "#fffef3",
    headerB: "#f4efdb",
    headerC: "#e6ebce",
    headerD: "#b5c795",

    headerStroke: "#a6b58c",
    headerInner: "#ffffffdd",
    headerInner2: "#dce5c580",
    lilacGlow: "rgba(225, 204, 233, 0.45)",
    warmGlow: "rgba(255, 228, 160, 0.28)",

    title: "#43533c",
    brand: "#53694b",
    muted: "#66705f",
    text: "#353a31",

    priceA: "#fffdf3",
    priceB: "#f8ebc2",
    priceC: "#ebd39b",
    priceD: "#d2b374",
    priceStroke: "#c6a665",
    priceText: "#80591d",

    blushA: "#fff8f1",
    blushB: "#f3e2e0",
    blushC: "#e4cad8",
    blushStroke: "#cbb2c3",
    blushText: "#785569",

    clientA: "#fffef9",
    clientB: "#f6f5e9",
    clientC: "#e8ecda",
    clientStroke: "#c6d2b7",

    numberA: "#fffdf3",
    numberB: "#f8ebc2",
    numberC: "#ebd39b",
    numberD: "#d2b374",
    numberStroke: "#d1b16b",
    numberText: "#725419",

    totalA: "#fffdf3",
    totalB: "#f8edcf",
    totalC: "#ecdbab",
    totalD: "#ddc58c",
    totalStroke: "#c6ad75",
    totalText: "#725419",

    noticeA: "#fffef8",
    noticeB: "#f3f4e8",
    noticeC: "#e4ebd4",
    noticeStroke: "#c6d2b7",
    noticeTitle: "#43533c",
    noticeText: "#53694b",

    line: "#d2dcc6",
  };

  // Полная подпись в PNG, независимо от CSS-многоточия на экране.
  const priceSize = Math.min(23, 23 * (contentWidth * .42 - 28) / Math.max(1, measure(data.total, 23, 900)));
  const captionText = String(data.caption || "").toUpperCase();
  const priceW = Math.min(contentWidth * .42, Math.max(126,
    measure(data.total, priceSize, 900) + 28,
    captionText ? measure(captionText, 13, 700) + 24 : 0));
  const priceH = captionText ? 70 : 52;
  const titleLines = wrap(data.title, contentWidth - priceW - 48, 26, 900);
  const dateWidth = measure(data.date, 18, 700);
  const labelText = String(data.label || "").trim();
  const hasLabel = Boolean(labelText);
  const labelMaxWidth = contentWidth - 36 - dateWidth - 10;
  const labelBelow = hasLabel && labelMaxWidth < 100;
  const labelAvailable = labelBelow ? contentWidth - 36 : labelMaxWidth;
  const labelFontSize = 15;
  const labelWeight = 800;
  const labelLineHeight = 19;
  const labelLines = hasLabel ? wrap(labelText, labelAvailable - 26, labelFontSize, labelWeight) : [];
  const labelW = hasLabel ? Math.min(labelAvailable,
    Math.max(...labelLines.map(line => measure(line, labelFontSize, labelWeight))) + 26) : 0;
  const labelH = hasLabel ? labelLines.length * labelLineHeight + 10 : 0;
  const metaOffset = Math.max(40 + titleLines.length * 30, 14 + priceH) + 8;
  const metaHeight = labelBelow ? 22 + 6 + labelH : Math.max(22, labelH);

  const clientLines = [
    ...data.customer.map((line, index) => ({ value: String(line || "").trim(), type: index === 0 ? "person" : "phone" })),
    ...(data.pickup ? [{ value: String(data.pickup).trim(), type: "map" }] : []),
  ].filter(row => row.value).map(row => ({ ...row, lines: wrap(row.value, contentWidth - 58, 18, 800) }));

  const numberWidth = Math.max(
    40,
    ...data.items.map(item => measure(item.id, 17, 800) + 18)
  );
  const qtyWidth = Math.max(
    70,
    ...data.items.map(item => measure(item.qty, 20, 800))
  );
  const nameWidth = contentWidth - numberWidth - qtyWidth - 24;

  const rows = data.items.map(item => {
    const lines = wrap(item.title, nameWidth, 18, 700);
    const height = Math.max(34, lines.length * 23 + 12);
    return { ...item, lines, height };
  });

  const noticeTitleLines = wrap(data.noticeTitle, contentWidth - 32, 20, 800);
  const noticeBodyLines = wrap(data.noticeBody, contentWidth - 32, 17, 600);
  const noticeContactLines = wrap(data.noticeContact, contentWidth - 32, 17, 800);

  const headerHeight = metaOffset + metaHeight + 16;
  // Единые размеры для расчёта высоты и отрисовки — без лишнего места под телефоном.
  const clientTop = 10;
  const clientBottom = 7;
  const clientLineHeight = 22;
  const clientRowGap = 3;
  const clientRowHeight = row => Math.max(22, row.lines.length * clientLineHeight);
  const clientHeight = Math.max(48, clientTop + clientBottom +
    clientLines.reduce((sum, row) => sum + clientRowHeight(row), 0) +
    Math.max(0, clientLines.length - 1) * clientRowGap);
  const clientListGap = 8;
  const totalNoticeGap = 6;
  const grandTotalHeight = data.grandTotal ? 42 : 0;
  const listHeadingHeight = 26;
  const rowsHeight = rows.reduce((sum, row) => sum + row.height, 0);
  const totalHeight = 56;
  const noticeSections = [
    { lines: noticeTitleLines, size: 20, weight: 800, ink: colors.noticeTitle, lineHeight: 25 },
    { lines: noticeBodyLines, size: 17, weight: 600, ink: colors.noticeText, lineHeight: 22 },
    { lines: noticeContactLines, size: 17, weight: 800, ink: colors.noticeTitle, lineHeight: 22, divider: true },
  ].filter(section => section.lines.length);
  const noticeHeight = noticeSections.length ? 28 + noticeSections.reduce((sum, section, index) =>
    sum + section.lines.length * section.lineHeight + (index ? (section.divider ? 12 : 8) : 0), 0) : 0;

  const logicalHeight =
    pad +
    headerHeight +
    14 +
    clientHeight +
    clientListGap +
    listHeadingHeight +
    rowsHeight +
    14 +
    grandTotalHeight +
    totalHeight +
    (noticeHeight ? totalNoticeGap + noticeHeight : 0) +
    pad;

  const pixelScale = Math.min(
    2,
    16384 / logicalHeight,
    Math.sqrt(10000000 / (width * logicalHeight))
  );

  canvas.width = Math.max(1, Math.floor(width * pixelScale));
  canvas.height = Math.max(1, Math.floor(logicalHeight * pixelScale));

  context.fillStyle = colors.page;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const scale = Math.min(canvas.width / width, canvas.height / logicalHeight);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  context.textBaseline = "top";

  function roundedPath(x, y, w, h, r) {
    drawRoundedCanvasRect(context, x, y, w, h, r);
  }

  function drawText(lines, x, y, size, weight, color, lineHeight, align = "left") {
    context.font = font(size, weight);
    context.fillStyle = color;
    context.textAlign = align;
    lines.forEach((line, index) => {
      context.fillText(line, x, y + index * lineHeight);
    });
  }

  function linearFill(x, y, w, h, r, stops, stroke = null, shadow = null) {
    context.save();
    if (shadow) {
      context.shadowColor = shadow.color;
      context.shadowBlur = shadow.blur;
      context.shadowOffsetX = shadow.x || 0;
      context.shadowOffsetY = shadow.y || 0;
    }
    roundedPath(x, y, w, h, r);
    const g = context.createLinearGradient(x, y, x, y + h);
    stops.forEach(([offset, color]) => g.addColorStop(offset, color));
    context.fillStyle = g;
    context.fill();
    context.restore();

    if (stroke) {
      context.save();
      roundedPath(x, y, w, h, r);
      context.strokeStyle = stroke;
      context.lineWidth = 1;
      context.stroke();
      context.restore();
    }
  }

  function glossyOuter(x, y, w, h, r) {
    linearFill(
      x, y, w, h, r,
      [
        [0, colors.headerA],
        [0.34, colors.headerB],
        [0.68, colors.headerC],
        [1, colors.headerD],
      ],
      colors.headerStroke,
      { color: "rgba(83,105,75,0.22)", blur: 9, y: 3 }
    );

    // внутренний светлый контур
    context.save();
    roundedPath(x + 2, y + 2, w - 4, h - 4, Math.max(1, r - 3));
    context.strokeStyle = colors.headerInner;
    context.lineWidth = 2;
    context.stroke();
    context.restore();

    context.save();
    roundedPath(x + 4, y + 4, w - 8, h - 8, Math.max(1, r - 5));
    context.strokeStyle = colors.headerInner2;
    context.lineWidth = 1;
    context.stroke();
    context.restore();

    // блик
    context.save();
    roundedPath(x, y, w, h, r);
    context.clip();

    const gloss = context.createLinearGradient(x, y, x + w * 0.45, y + h * 0.22);
    gloss.addColorStop(0, "rgba(255,255,255,0.58)");
    gloss.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gloss;
    context.beginPath();
    context.moveTo(x + 12, y + 18);
    context.quadraticCurveTo(x + 10, y + 6, x + 30, y + 6);
    context.lineTo(x + w * 0.62, y + 6);
    context.quadraticCurveTo(x + w * 0.44, y + 12, x + 20, y + 28);
    context.closePath();
    context.fill();

    // сиреневый отблеск
    const lilac = context.createRadialGradient(
      x + w * 0.84, y + 10, 4,
      x + w * 0.84, y + 10, w * 0.34
    );
    lilac.addColorStop(0, colors.lilacGlow);
    lilac.addColorStop(1, "rgba(225, 204, 233, 0)");
    context.fillStyle = lilac;
    context.fillRect(x, y, w, h);

    // теплый нижний отблеск
    const warm = context.createRadialGradient(
      x + 26, y + h - 10, 6,
      x + 26, y + h - 10, w * 0.4
    );
    warm.addColorStop(0, colors.warmGlow);
    warm.addColorStop(1, "rgba(255, 228, 160, 0)");
    context.fillStyle = warm;
    context.fillRect(x, y, w, h);

    context.restore();
  }

  function drawPricePill(x, y, w, h, text, caption = "") {
    linearFill(
      x, y, w, h, 14,
      [
        [0, colors.priceA],
        [0.3, colors.priceB],
        [0.66, colors.priceC],
        [1, colors.priceD],
      ],
      colors.priceStroke,
      { color: "rgba(114,84,25,0.16)", blur: 6, y: 2 }
    );

    context.save();
    roundedPath(x + 2, y + 2, w - 4, h - 4, 12);
    context.strokeStyle = "rgba(255,249,228,0.95)";
    context.lineWidth = 1.7;
    context.stroke();
    context.restore();

    context.save();
    context.beginPath();
    context.moveTo(x + 14, y + 8);
    context.lineTo(x + w - 18, y + 8);
    context.strokeStyle = "rgba(255,255,255,0.75)";
    context.lineWidth = 2;
    context.lineCap = "round";
    context.stroke();
    context.restore();

    drawText([text], x + w / 2, y + 14, priceSize, 900, colors.priceText, 28, "center");
    if (caption) drawText([caption], x + w / 2, y + 43, 13, 700, colors.priceText, 18, "center");
  }

  function drawBlushPill(x, y, w, h, lines) {
    linearFill(
      x, y, w, h, 10,
      [
        [0, colors.blushA],
        [0.45, colors.blushB],
        [1, colors.blushC],
      ],
      colors.blushStroke,
      { color: "rgba(120,85,105,0.12)", blur: 4, y: 1 }
    );

    context.save();
    roundedPath(x + 1.5, y + 1.5, w - 3, h - 3, 8);
    context.strokeStyle = "rgba(255,255,255,0.85)";
    context.lineWidth = 1;
    context.stroke();
    context.restore();

    drawText(lines, x + 13, y + 5, labelFontSize, labelWeight, colors.blushText, labelLineHeight);
  }

  function drawSoftCard(x, y, w, h) {
    linearFill(
      x, y, w, h, 16,
      [
        [0, colors.clientA],
        [0.65, colors.clientB],
        [1, colors.clientC],
      ],
      colors.clientStroke,
      { color: "rgba(83,105,75,0.10)", blur: 4, y: 2 }
    );

    context.save();
    roundedPath(x + 1.5, y + 1.5, w - 3, h - 3, 14);
    context.strokeStyle = "rgba(255,255,255,0.9)";
    context.lineWidth = 1;
    context.stroke();
    context.restore();
  }

  function drawGoldPanel(x, y, w, h) {
    linearFill(
      x, y, w, h, 14,
      [
        [0, colors.totalA],
        [0.4, colors.totalB],
        [0.76, colors.totalC],
        [1, colors.totalD],
      ],
      colors.totalStroke,
      { color: "rgba(114,84,25,0.15)", blur: 5, y: 2 }
    );

    context.save();
    roundedPath(x + 2, y + 2, w - 4, h - 4, 12);
    context.strokeStyle = "rgba(255,249,228,0.95)";
    context.lineWidth = 1.8;
    context.stroke();
    context.restore();
  }

  function drawPersonIcon(x, y) {
    context.save();
    context.strokeStyle = colors.brand;
    context.lineWidth = 1.8;
    context.lineCap = "round";
    context.beginPath();
    context.arc(x + 6, y + 5, 4.2, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.moveTo(x, y + 18);
    context.quadraticCurveTo(x, y + 10, x + 6, y + 10);
    context.quadraticCurveTo(x + 12, y + 10, x + 12, y + 18);
    context.stroke();
    context.restore();
  }

  function drawPhoneIcon(x, y) {
    context.save();
    context.strokeStyle = colors.brand;
    context.lineWidth = 1.8;
    context.lineCap = "round";
    roundedPath(x, y, 12, 18, 3);
    context.stroke();
    context.beginPath();
    context.moveTo(x + 4, y + 15);
    context.lineTo(x + 8, y + 15);
    context.stroke();
    context.restore();
  }

  function drawMapIcon(x, y) {
    context.save();
    context.strokeStyle = colors.brand;
    context.lineWidth = 1.7;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(x + 6, y);
    context.arc(x + 6, y + 6, 5, Math.PI * 1.1, Math.PI * -0.1);
    context.lineTo(x + 6, y + 18);
    context.stroke();
    context.restore();
  }

  let y = pad;

  // Header
  glossyOuter(pad, y, contentWidth, headerHeight, 22);

  drawPricePill(width - pad - priceW - 14, y + 14, priceW, priceH, data.total, captionText);

  drawText(["🌷 КАТАЛОГ ЦВЕТОВ"], pad + 18, y + 18, 11, 800, colors.brand, 14);
  drawText(titleLines, pad + 18, y + 40, 26, 900, colors.title, 30);

  const metaY = y + metaOffset;
  drawText([data.date], pad + 18, metaY + (labelBelow ? 0 : (metaHeight - 22) / 2), 18, 700, colors.muted, 22);
  if (hasLabel) {
    drawBlushPill(
      labelBelow ? pad + 18 : pad + 18 + dateWidth + 10,
      labelBelow ? metaY + 28 : metaY + (metaHeight - labelH) / 2,
      labelW, labelH, labelLines
    );
  }

  y += headerHeight + 14;

  // Client block
  drawSoftCard(pad, y, contentWidth, clientHeight);

  let clientY = y + clientTop;
  clientLines.forEach(row => {
    const iconX = pad + 16;
    const textX = pad + 42;
    if (row.type === "map") drawMapIcon(iconX, clientY + 2);
    else if (row.type === "person") drawPersonIcon(iconX, clientY + 2);
    else drawPhoneIcon(iconX, clientY + 1);
    drawText(row.lines, textX, clientY, 18, 800,
      row.type === "map" ? colors.brand : colors.text, clientLineHeight);
    clientY += clientRowHeight(row) + clientRowGap;
  });

  y += clientHeight + clientListGap;

  // List heading
  drawText(["Состав заказа"], pad, y, 16, 800, colors.brand, 20);
  drawText(["Кол-во"], width - pad, y, 14, 700, colors.muted, 18, "right");
  y += listHeadingHeight;

  // Items
  rows.forEach((row) => {
    const rowMid = y + row.height / 2;

    linearFill(
      pad, rowMid - 14, numberWidth, 28, 8,
      [
        [0, colors.numberA],
        [0.35, colors.numberB],
        [0.7, colors.numberC],
        [1, colors.numberD],
      ],
      colors.numberStroke,
      { color: "rgba(114,84,25,0.10)", blur: 2, y: 1 }
    );

    context.save();
    roundedPath(pad + 1.2, rowMid - 12.8, numberWidth - 2.4, 25.6, 6);
    context.strokeStyle = "rgba(255,248,223,0.9)";
    context.lineWidth = 1;
    context.stroke();
    context.restore();

    drawText([row.id], pad + numberWidth / 2, rowMid - 10, 17, 800, colors.numberText, 20, "center");

    const textStartY = rowMid - (row.lines.length * 23) / 2;
    drawText(row.lines, pad + numberWidth + 10, textStartY, 18, 700, colors.text, 23);

    drawText([row.qty], width - pad, rowMid - 11, 20, 800, colors.brand, 24, "right");

    y += row.height;

    context.fillStyle = colors.line;
    context.fillRect(pad, y - 1, contentWidth, 1);
  });

  y += 14;

  // Дозаказ: сохраняем общую стоимость заказа отдельно от суммы добавления.
  if (data.grandTotal) {
    drawText(["ВСЕГО В ЗАКАЗЕ"], pad + 4, y + 8, 18, 800, colors.muted, 22);
    drawText([data.grandTotal], width - pad - 4, y + 6, 22, 800, colors.priceText, 26, "right");
    y += grandTotalHeight;
  }

  // Total panel
  drawGoldPanel(pad, y, contentWidth, totalHeight);
  drawText(["ИТОГО"], pad + 18, y + 13, 18, 900, colors.totalText, 22);
  drawText([data.totalItems], width - pad - 18, y + 11, 21, 900, colors.totalText, 24, "right");

  y += totalHeight;

  // Notice: пропускаем отсутствующие строки и сохраняем контакт продавца.
  if (noticeHeight) {
    y += totalNoticeGap;
    drawSoftCard(pad, y, contentWidth, noticeHeight);
    let noticeY = y + 14;
    noticeSections.forEach((section, index) => {
      if (index && section.divider) {
        context.fillStyle = colors.line;
        context.fillRect(pad + 16, noticeY + 4, contentWidth - 32, 1);
        noticeY += 12;
      } else if (index) {
        noticeY += 8;
      }
      drawText(section.lines, pad + 16, noticeY, section.size, section.weight,
        section.ink, section.lineHeight);
      noticeY += section.lines.length * section.lineHeight;
    });
  }

  return makeOrderPngFile(await canvasToPngBlob(canvas), orderId);
}

async function createSheetPngFile({ orderId, cacheKey = "", token = sheetGenerationToken }) {
  if (token !== sheetGenerationToken) return null;
  const cachedFile = getCachedSheetPng(cacheKey);
  if (cachedFile) return cachedFile;
  const file = await drawLocalOrderPng(orderId);
  if (token !== sheetGenerationToken) return null;
  cacheSheetPng(cacheKey, file);
  return file;
}
function renderSavedOrdersSummary() {
  const banner = document.getElementById("savedOrdersBanner");
  const count = document.getElementById("savedOrdersCount");
  if (!banner || !count) return;

  const unread = typeof getOrderChatUnreadTotal_ === "function"
    ? Number(getOrderChatUnreadTotal_()) || 0
    : 0;
  count.textContent = unread ? String(unread) : "";
  count.setAttribute(
    "aria-label",
    unread ? `${unread} непрочитанных сообщений` : "",
  );
  count.hidden = unread === 0;
  banner.hidden = savedOrders.length === 0 && !(ONLINE_ORDERS && readPendingOrderRequest());
}

renderSavedOrdersSummary();

function getSavedOrderDate(order) {
  if (order.dateLabel) return order.dateLabel;

  const date = new Date(order.createdAt);
  return Number.isNaN(date.getTime())
    ? "Дата не указана"
    : date.toLocaleDateString("ru-RU");
}

function openSavedOrderFromList(control, orderId) {
  const modal = document.getElementById("savedOrdersModal");
  const currentOrder = () => isDialogVisible(modal)
    ? savedOrders.find(order => order.orderId === orderId)
    : null;
  // Фоновый ответ может заменить кнопку списка за время мобильного нажатия.
  // Проверяем актуальный заказ и видимость списка, а не удалённую кнопку.
  window.FlowerUI.afterPanelPress(control, () => {
    const order = currentOrder();
    if (order) openSavedOrderCard(order);
  }, () => Boolean(currentOrder()));
}

function renderSavedOrdersList() {
  const list = document.getElementById("savedOrdersList");
  if (!list) return;

  list.innerHTML = "";

  savedOrders.forEach((order) => {
    const card = document.createElement("article");
    card.className = "saved-order-card";

    const row = document.createElement("button");
    row.type = "button";
    row.className = "saved-order-row";

    const main = document.createElement("span");
    main.className = "saved-order-row-main";

    const sub = document.createElement("span");
    sub.className = "saved-order-row-sub";

    const title = document.createElement("span");
    title.className = "saved-order-row-title";
    title.textContent = `${order.orderId} · ${order.name || "Без имени"}`;

    const total = document.createElement("span");
    total.className = "saved-order-row-total";
    total.textContent = `${(Number(order.total) || 0).toLocaleString("ru-RU")} ₽`;

    const date = document.createElement("span");
    date.className = "saved-order-row-date";
    date.textContent = getSavedOrderDate(order);

    const status = document.createElement("strong");
    status.className = "saved-order-card-status";
    const payment = ONLINE_ORDERS ? (window.flowerPaymentView_?.(order) || order) : order;
    status.textContent = ONLINE_ORDERS ? window.FlowerOrders.statusText(payment) : order.statusLabel || "СТАТУС ОБНОВЛЯЕТСЯ";
    status.dataset.status = payment.syncState === "confirmed" ? payment.status : "unknown";

    main.append(title, total);
    sub.append(date, status);
    row.append(main, sub);
    row.addEventListener("click", () => openSavedOrderFromList(row, order.orderId));
    card.appendChild(row);

    if (typeof appendSavedOrderChatControls_ === "function") {
      appendSavedOrderChatControls_(card, order);
    }

    list.appendChild(card);
  });

  const total = document.createElement("p");
  total.className = "saved-orders-total";
  total.textContent = `Всего заказов: ${savedOrders.length}`;
  list.appendChild(total);
}

function openSavedOrders(options={}) {
  renderSavedOrdersList();
  const modal = document.getElementById("savedOrdersModal");
  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  lockBody();
  if (options.skipRefresh!==true && !window.flowerChatSummariesFresh_?.() && typeof window.refreshChatSummaries_ === "function") {
    void window.refreshChatSummaries_();
  }
}

function closeSavedOrders() {
  const modal = document.getElementById("savedOrdersModal");
  modal.style.display = "none";
  modal.setAttribute("aria-hidden", "true");
  unlockBody();
}

function setSheetAddonSummary({
  isAddon = false,
  addedTotal = 0,
  orderTotal = null,
} = {}) {
  const total = document.getElementById("sheetTotal");
  const caption = document.getElementById("sheetTotalCaption");
  const grandTotal = document.getElementById("sheetGrandTotal");
  const grandTotalValue = document.getElementById("sheetGrandTotalValue");
  const numericAddedTotal = Number(addedTotal) || 0;
  const hasOrderTotal =
    orderTotal !== null &&
    orderTotal !== undefined &&
    orderTotal !== "" &&
    Number.isFinite(Number(orderTotal));
  const numericOrderTotal = hasOrderTotal ? Number(orderTotal) : 0;

  total.textContent =
    `${isAddon ? "+" : ""}${numericAddedTotal.toLocaleString("ru-RU")} ₽`;
  caption.hidden = !isAddon;

  const showOrderTotal = isAddon && hasOrderTotal;
  grandTotal.hidden = !showOrderTotal;

  if (showOrderTotal) {
    grandTotalValue.textContent = `${numericOrderTotal.toLocaleString("ru-RU")} ₽`;
  } else {
    grandTotalValue.textContent = "";
  }
}

function fillSheetItems(items) {
  sheetItems.innerHTML = getItemsInCatalogOrder(items)
    .map((item) => {
      const title = String(item.title || "");
      return `
        <div class="sheet-chip">
          <span class="sheet-sort-number">${escapeHtml(item.id)}</span>
          <span class="sheet-name">${escapeHtml(title)}</span>
          <span class="sheet-qty">
            ${Number(item.qty) || 0} шт.
          </span>
        </div>
      `;
    })
    .join("");
}

async function generateSavedOrderPng(order) {
  const token = ++sheetGenerationToken;
  const saveButton = document.getElementById("saveSavedOrderBtn");
  saveButton.disabled = true;
  saveButton.textContent = "Подготавливаем карточку…";
  generatedFile = null;

  try {
    // Сначала браузер рисует уже заполненную карточку, затем готовим PNG.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    if (token !== sheetGenerationToken || !savedSheetMode || lastOrderId !== order.orderId) return;
    const file = await createSheetPngFile({
      orderId: order.orderId,
      cacheKey: getSavedOrderPngCacheKey(order),
      token,
    });
    if (!file || token !== sheetGenerationToken) return;

    generatedFile = file;
    saveButton.disabled = false;
    saveButton.textContent = "Сохранить в галерею";
  } catch (error) {
    console.error("Не удалось восстановить карточку", error);
    if (token === sheetGenerationToken) {
      saveButton.disabled = false;
      saveButton.textContent = "Повторить подготовку PNG";
      showToast("Карточку не удалось подготовить");
    }
  }
}

function openSavedOrderCard(order) {
  closeSavedOrders();
  savedSheetMode = true;
  lastOrderId = order.orderId;
  window.onFlowerSavedOrderCardShown_?.(order);

  document.getElementById("sheetTitle").textContent =
    order.title || "ЗАКАЗ " + order.orderId;
  document.getElementById("sheetDate").textContent = getSavedOrderDate(order);
  document.getElementById("sheetOrderLabel").textContent = order.orderLabel || "";
  document.getElementById("sheetClient").innerHTML = sheetClientMarkup(order.name, order.phone, order.pickup);
  setSheetAddonSummary({
    isAddon: false,
    addedTotal: Number(order.total) || 0,
  });
  document.getElementById("sheetTotalItems").textContent =
    `${Number(order.totalItems) || 0} шт.`;
  const syncNotice = document.getElementById("sheetSyncState");
  const confirmed = !ONLINE_ORDERS || order.syncState === "confirmed";
  const unavailable = ONLINE_ORDERS && order.syncState === "unavailable";
  syncNotice.hidden = !unavailable;
  syncNotice.textContent = unavailable ? "Заказ недоступен. Обратитесь к продавцу." : "";

  fillSheetItems(order.items);

  document.querySelector(".sheet-buttons").style.display = "none";
  document.querySelector(".sheet-message").style.display = "none";
  document.getElementById("savedSheetActions").hidden = false;
  sheetModal.style.display = "flex";
  lockBody();
  if (confirmed) generateSavedOrderPng(order);
  else {
    ++sheetGenerationToken;
    generatedFile = null;
    document.getElementById("saveSavedOrderBtn").disabled = true;
    document.getElementById("saveSavedOrderBtn").textContent = "Сохранить в галерею";
  }
}

async function saveRestoredOrderPng() {
  const order = savedOrders.find(order => order.orderId === lastOrderId);
  if (ONLINE_ORDERS && order?.syncState !== "confirmed") {
    showToast("Сначала дождитесь подтверждения заказа.");
    return;
  }
  if (!generatedFile) {
    if (order) void generateSavedOrderPng(order);
    return;
  }

  try {
    if (
      navigator.share &&
      (!navigator.canShare || navigator.canShare({ files: [generatedFile] }))
    ) {
      await navigator.share({
        files: [generatedFile],
        title: "Карточка заказа " + lastOrderId,
      });
      return;
    }

    const url = URL.createObjectURL(generatedFile);
    const link = document.createElement("a");
    link.href = url;
    link.download = generatedFile.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (error) {
    if (error && error.name !== "AbortError") {
      console.error("Не удалось сохранить карточку", error);
      showToast("Не удалось сохранить карточку");
    }
  }
}

function closeSavedOrderCard() {
  const returnToChatId = String(window.returnToOrderChatId_ || "");
  window.returnToOrderChatId_ = "";
  sheetGenerationToken++;
  savedSheetMode = false;
  generatedFile = null;
  sheetModal.style.display = "none";
  document.getElementById("savedSheetActions").hidden = true;
  document.querySelector(".sheet-buttons").style.display = "flex";
  document.querySelector(".sheet-message").style.display = "block";
  unlockBody();
  if (returnToChatId && typeof window.openOrderChat_ === "function") {
    void window.openOrderChat_(returnToChatId);
    return;
  }
  openSavedOrders();
}

document.getElementById("savedOrdersBanner").addEventListener("click", () =>
  window.FlowerUI.afterPanelPress(document.getElementById("savedOrdersBanner"), openSavedOrders));

const savedOrdersModalElement = document.getElementById("savedOrdersModal");
const closeSavedOrdersButton = document.getElementById("closeSavedOrdersBtn");

closeSavedOrdersButton.addEventListener("click", () => {
  closeSavedOrdersButton.classList.add("saved-orders-pressed");
  setTimeout(() => {
    closeSavedOrdersButton.classList.remove("saved-orders-pressed");
    closeSavedOrders();
  }, 110);
});

savedOrdersModalElement.addEventListener("click", (event) => {
  if (event.target === savedOrdersModalElement) {
    closeSavedOrders();
  }
});

document.getElementById("saveSavedOrderBtn").addEventListener("click", saveRestoredOrderPng);
document
  .getElementById("closeSavedOrderCardBtn")
  .addEventListener("click", () =>
    window.FlowerUI.afterPanelPress(document.getElementById("closeSavedOrderCardBtn"), closeSavedOrderCard));


function saveOrderDraft() {
  localStorage.setItem(
    ORDER_DRAFT_KEY,
    JSON.stringify({
      name: nameInput.value,
      phone: phoneInput.value,
      receivingMethod: getReceivingMethod(),
      city: receivingCity.value,
    }),
  );
}

function restoreOrderDraft() {
  try {
    const draft = JSON.parse(localStorage.getItem(ORDER_DRAFT_KEY) || "null");
    if (!draft) return;

    nameInput.value = draft.name || "";
    const savedPhone = String(draft.phone || "");
    const savedPhoneDigits = savedPhone.replace(/\D/g, "");
    phoneInput.value = savedPhoneDigits ? savedPhone : "+7";
    // У старых черновиков с точками выдачи сохраняем имя и телефон;
    // прежний адрес ПВЗ не превращаем в город отправки.
    receivingCity.value = typeof draft.city === "string" ? draft.city.slice(0, 120) : "";
    setReceivingMethod(draft.receivingMethod);
  } catch (error) {
    localStorage.removeItem(ORDER_DRAFT_KEY);
  }
}

setReceivingMethod("pickup");
restoreOrderDraft();

[nameInput, phoneInput, receivingCity].forEach((input) => {
  input.addEventListener("input", saveOrderDraft);
});

[receivingPickup, receivingShipping].forEach((choice) => {
  choice.addEventListener("change", () => {
    syncReceivingFields();
    saveOrderDraft();
  });
});

/* REMOVE ERROR */

nameInput.addEventListener("input", () => {
  const nameRegex = /^[A-Za-zА-Яа-яЁё\s-]+$/;

  if (nameRegex.test(nameInput.value.trim())) {
    clearCheckoutFieldError(nameInput);
  }
});

phoneInput.addEventListener("input", () => {
  const result = formatPhoneInput(phoneInput.value);
  phoneInput.value = result;

  const phoneRegex = /^\+7 \(\d{3}\) \d{3}-\d{2}-\d{2}$/;

  if (phoneRegex.test(result)) {
    clearCheckoutFieldError(phoneInput);
  }
});

receivingCity.addEventListener("input", () => {
  if (getReceivingCity()) {
    clearCheckoutFieldError(receivingCity);
  }
});

document.getElementById("popupBack").onclick = () => window.FlowerUI.afterPanelPress(document.getElementById("popupBack"), () => {
  if (!isDialogVisible(popup) || popupBox.classList.contains("modal-hide")) return;
  popupBox.classList.add("modal-hide");

  setTimeout(() => {
    popup.style.display = "none";
    window.FlowerUI?.closeProduct?.();
    document.getElementById("popupImage")?.removeAttribute("src");
    unlockBody();
    scheduleCatalogWindow();

    popupBox.classList.remove("modal-hide");
  }, 200);
});

catalog.innerHTML = `

  <div class="skeleton"></div>
  <div class="skeleton"></div>
  <div class="skeleton"></div>
  <div class="skeleton"></div>

`;


window.BotanicalPerf?.mark("catalogRequestStartMs", performance.now());
loadCatalogData()
  .then(async (data) => {
    window.BotanicalPerf?.mark("catalogDataReadyMs", performance.now());
    const initialCatalogLoadSource = catalogLastLoadSource;

    if (isSeasonClosedResponse(data)) {
      showCatalogSeasonClosed();
      return;
    }

    const catalogProducts = getCatalogProductsFromResponse(data);

    if (!catalogProducts) {
      throw new Error("Сервер вернул некорректный каталог");
    }
    configureCatalogAvailabilityRefresh(data);
    configureCatalogFullRefresh(data);

    const initialSync = applyCatalogProducts(catalogProducts, { notify: true });

    if (initialSync.availableCount === 0) {
      showCatalogSeasonClosed();
      return;
    }

    if (initialCatalogLoadSource === "fresh-cache") {
      catalogReady = true;
      catalogLastSuccessfulRefreshAt = Date.now();
    }

    const recoveredScroll = recoverSmartCatalogScroll();
    if (recoveredScroll && !document.hidden) await Promise.race([
      new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))),
      new Promise(resolve => setTimeout(resolve, 250)),
    ]);
    const initialPhotoStart = performance.now();
    const initialPhotoPromise = waitForInitialProductImages(24, 8000);
    warmRemainingProductImages(); // Use preparation time as well as the open catalogue.
    const initialImages = await initialPhotoPromise;
    window.BotanicalPerf?.mark("initialPhotosMs", performance.now() - initialPhotoStart);
    window.BotanicalPerf?.mark("initialPhotosReadyAtMs", performance.now());
    window.BotanicalPerf?.mark("initialPhotosLoaded", initialImages.loaded);
    window.BotanicalPerf?.mark("initialPhotosTotal", initialImages.total);
    window.BotanicalPerf?.mark("initialPhotosTimedOut", initialImages.timedOut);

    if (document.querySelector(".header")?.classList.contains("season-closed")) {
      return;
    }

    if (!window.FlowerPrototype?.isOnline && (
      initialImages.timedOut ||
      initialImages.failed > 0 ||
      initialImages.loaded < initialImages.total
    )) {
      showCatalogConnectionError(
        "Проверьте интернет или выключите VPN.",
      );
      return;
    }

    const minPreparationDelay = Math.max(0, 1500 - (performance.now() - (window.__botanicalPreparationStart ?? 0)));
    window.BotanicalPerf?.mark("artificialWaitMs", minPreparationDelay);
    if (minPreparationDelay) await new Promise(resolve => setTimeout(resolve, minPreparationDelay));
    if (document.querySelector(".header")?.classList.contains("season-closed")) return;
    updateCart();
    catalogReady = true;
    catalogLastSuccessfulRefreshAt = Date.now();

    const loadingFlower = document.getElementById("loadingFlower");
    const loadingScreen = document.getElementById("loadingScreen");

    const finishPreparation = () => {
      window.BotanicalPerf?.mark("overlayClosedMs", performance.now());
      loadingScreen?.remove();
      resumePendingFlowerOrder(true);
      if (!loadingScreen) warmRemainingProductImages();
      if (initialCatalogLoadSource === 'fresh-cache') void refreshCatalogInBackground();
    };
    // Один PNG: дыхание через CSS, перелёт через transform без смены src.
    if (!loadingScreen) { finishPreparation(); return; }
    if (recoveredScroll || !loadingFlower || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
      finishPreparation();
      return;
    }

    loadingFlower.classList.remove("is-breathing");

    setTimeout(() => {
      if (!loadingScreen.isConnected) return;
      const target = document.getElementById("logoFlower");
      const start = loadingFlower.getBoundingClientRect();
      const end = target?.getBoundingClientRect();
      if (!end || !start.width || !start.height || !end.width || !end.height) {
        finishPreparation();
        return;
      }

      const dx = end.left + end.width / 2 - (start.left + start.width / 2);
      const dy = end.top + end.height / 2 - (start.top + start.height / 2);
      const scale = Math.min(end.width / start.width, end.height / start.height);

      loadingScreen.classList.add("is-finishing");
      const loadingText = loadingScreen.querySelector(".loading-text");
      if (loadingText) {
        loadingText.style.opacity = "0";
        loadingText.style.transform = "translateY(6px)";
      }

      loadingFlower.style.transition = "transform 0.52s cubic-bezier(0.22,1,0.36,1)";
      loadingFlower.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${scale})`;

      setTimeout(finishPreparation, 580);
    }, 480); // Сохраняем исходную паузу для фоновой подготовки и плавности.
  })
  .catch(() => {
    showCatalogConnectionError(
      "Каталог не загрузился. Проверьте интернет или VPN.",
    );
  });

async function refreshCatalogInBackground({ minimumAge = 0 } = {}) {
  const seasonClosed = document
    .querySelector(".header")
    ?.classList.contains("season-closed");

  if (document.hidden || orderSending) return null;
  if (!catalogReady && !seasonClosed) return null;
  if (window.FlowerPrototype?.isOnline && (catalogPopupPending || isDialogVisible(popup))) return null;
  if (deferCatalogRefreshWhileChatOpen()) return null;

  const now = Date.now();

  if (now - catalogLastSuccessfulRefreshAt < minimumAge) return null;

  if (catalogRefreshPromise) return catalogRefreshPromise;

  catalogRefreshPromise = (async () => {
    const data = await loadCatalogData({ forceNetwork: true });
    if (window.FlowerPrototype?.isOnline && (catalogPopupPending || isDialogVisible(popup))) return null;
    if (deferCatalogRefreshWhileChatOpen()) return null;

    if (isSeasonClosedResponse(data)) {
      catalogReady = false;
      showCatalogSeasonClosed();
      return null;
    }

    const nextProducts = getCatalogProductsFromResponse(data);
    if (!nextProducts) throw new Error("Сервер вернул некорректный каталог");
    configureCatalogAvailabilityRefresh(data);
    configureCatalogFullRefresh(data);

    const syncResult = applyCatalogProducts(nextProducts, {
      notify: true,
      preserveViewport: true,
    });

    if (syncResult.availableCount === 0) {
      catalogReady = false;
      showCatalogSeasonClosed();
      return null;
    }

    if (seasonClosed) showCatalogSeasonOpen();
    catalogReady = true;
    if (syncResult.catalogChanged && (warmRemainingProductImages.state || seasonClosed)) warmRemainingProductImages();
    catalogLastSuccessfulRefreshAt = Date.now();
    return syncResult;
  })()
    .catch((error) => {
      console.warn("Фоновое обновление каталога не удалось", error);
      return null;
    })
    .finally(() => {
      catalogRefreshPromise = null;
    });

  return catalogRefreshPromise;
}

scheduleCatalogFullRefresh();

scheduleCatalogAvailabilityRefresh();

document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;

  const chatModal =
    document.getElementById("orderChatModal");

  // Возврат из выбора фото / PDF в чат.
  // Каталог в этот момент обновлять не нужно.
  if (chatModal && !chatModal.hidden) {
    return;
  }

  void refreshCatalogInBackground({
    minimumAge: CATALOG_RESUME_REFRESH_AFTER
  });
});

window.addEventListener("pageshow", () => {
  void refreshCatalogInBackground({ minimumAge: CATALOG_RESUME_REFRESH_AFTER });
  resumePendingFlowerOrder(true);
});

window.addEventListener("online", () => {
  void refreshCatalogInBackground();
  resumePendingFlowerOrder(true);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) resumePendingFlowerOrder(true);
});

const searchInput = document.getElementById("searchInput");

const clearSearchBtn = document.getElementById("clearSearch");

const searchResultCount = document.getElementById("searchResultCount");
const catalogEmpty = document.getElementById("catalogEmpty");
const resetCatalogFilters = document.getElementById("resetCatalogFilters");


let searchFrame = 0;

/* Botanical Smart Search 1.0 — desktop quick entry from Tomato. */
function hasDesktopSearchQuery() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    Boolean(searchInput.value.trim());
}

function canUseDesktopCatalogSearch() {
  return catalogReady && !document.hidden && catalog.clientWidth > 0 &&
    !catalogPopupPending && document.body.style.overflow !== "hidden" &&
    !document.querySelector("dialog[open]") &&
    !document.querySelector(".header")?.classList.contains("season-closed") &&
    !document.getElementById("flowerCategoryMenu")?.open && !getTopVisibleDialog();
}

function matchingCatalogProducts(normalizedSearch) {
  const searchVariants = getSearchVariants(normalizedSearch);
  const numericMatch = normalizedSearch.match(/^(?:#|№)?(\d+)$/);
  if (!normalizedSearch && !window.FlowerUI?.hasSelection()) return products;
  return products.filter(product => {
    const matchesSearch = !normalizedSearch ? true : numericMatch
      ? String(product.id) === numericMatch[1]
      : searchVariants.some(variant => productSearchText(product).includes(variant));
    return matchesSearch && (!window.FlowerUI || window.FlowerUI.matchesProduct(product));
  });
}

function applyProductSearch() {
  searchFrame = 0;

  const normalizedSearch = normalizeSearchText(searchInput.value);

  clearSearchBtn.style.display = normalizedSearch ? "block" : "none";
  const selection = matchingCatalogProducts(normalizedSearch);
  const visibleCount = selection.length;
  const sameSelection = selection.length === catalogRenderedProducts.length &&
    selection.every((product, index) => product === catalogRenderedProducts[index]);
  if (!sameSelection) {
    try { sessionStorage.removeItem(SMART_SCROLL_KEY); } catch {}
    resetCatalogTiles(selection);
  }

  const hasActiveSelection = Boolean(normalizedSearch || window.FlowerUI?.hasSelection());

  searchResultCount.textContent = hasActiveSelection
    ? "Найдено: " + formatVarietyCount(visibleCount)
    : "";
  searchResultCount.classList.toggle("visible", hasActiveSelection);
  catalogEmpty.hidden = !(hasActiveSelection && visibleCount === 0);
  catalog.setAttribute("aria-busy", "false");


  scheduleProductTitleFitting();
  if (warmRemainingProductImages.state) warmRemainingProductImages();
}

searchInput.addEventListener("input", () => {
  if (searchFrame) cancelAnimationFrame(searchFrame);
  searchFrame = requestAnimationFrame(applyProductSearch);
});

searchInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.repeat || event.isComposing || event.keyCode === 229 ||
      !hasDesktopSearchQuery() || !canUseDesktopCatalogSearch()) return;
  event.preventDefault();

  // Flush pending input before counting. The virtualised DOM contains only
  // a window of the full results, so never count .product elements here.
  if (searchFrame) cancelAnimationFrame(searchFrame);
  applyProductSearch();
  if (catalogRenderedProducts.length !== 1) return;
  const product = catalogRenderedProducts[0];
  if (product.available !== true) return;
  const card = catalogCards.get(0);
  if (!card?.isConnected || String(card.dataset.productId) !== String(product.id) ||
      !card.getClientRects().length) return;
  const addButton = card.querySelector(".add-btn");
  if (addButton && !addButton.disabled) addButton.click();
});

function clearSearch() {
  searchInput.value = "";

  if (clearSearchBtn) {
    clearSearchBtn.style.display = "none";
  }

  applyProductSearch();
}

clearSearchBtn.addEventListener("click", () => {
  setTimeout(() => {
    clearSearch();
  }, 80);
});


resetCatalogFilters.addEventListener("click", () => {
  window.FlowerUI?.resetFilters();
  searchInput.value = "";
  clearSearchBtn.style.display = "none";
  applyProductSearch();
  searchInput.focus();
});
// Preserve a lightweight catalogue anchor in sessionStorage. No network or polling.
const SMART_SCROLL_KEY = 'flowerSmartRenderScrollV1';
let smartScrollWriteAt = 0;
function saveSmartCatalogScroll(force = false) {
  if (!catalogReady || !catalogTopSpacer?.isConnected || document.getElementById('loadingScreen') || document.body.style.overflow === 'hidden') return;
  if (searchInput.value.trim() || window.FlowerUI?.hasSelection()) return;
  if (!force && Date.now() - smartScrollWriteAt < 400) return;
  smartScrollWriteAt = Date.now();
  try {
    const view = captureCatalogViewport();
    if (view.productId) {
      view.title = catalogRenderedProducts.find(p => String(p.id) === view.productId)?.title || '';
      sessionStorage.setItem(SMART_SCROLL_KEY, JSON.stringify(view));
    }
    else if (window.scrollY < 100) sessionStorage.removeItem(SMART_SCROLL_KEY);
  } catch { /* Optional recovery only. */ }
}
function recoverSmartCatalogScroll() {
  try {
    if (performance.getEntriesByType('navigation')[0]?.type !== 'reload' || new URL(location.href).searchParams.has('chat')) return;
    const view = JSON.parse(sessionStorage.getItem(SMART_SCROLL_KEY) || 'null');
    if (!view?.productId || !catalogRenderedProducts.some(p => String(p.id) === view.productId && (!view.title || p.title === view.title))) return false;
    if (searchInput.value.trim() || window.FlowerUI?.hasSelection()) return;
    resetCatalogTiles(catalogRenderedProducts, view);
    restoreCatalogViewport(view);
    return true;
  } catch { /* Normal startup remains available. */ }
  return false;
}
window.addEventListener('pagehide', () => saveSmartCatalogScroll(true));

const backToTopBtn = document.getElementById("backToTopBtn");
let backToTopFrame = 0;

function updateBackToTopVisibility() {
  backToTopFrame = 0;
  backToTopBtn?.classList.toggle("visible", window.scrollY > 700);
  appendCatalogBatchIfNear();
  saveSmartCatalogScroll();
}

window.addEventListener('scroll', () => {
  if (backToTopFrame) return;
  backToTopFrame = requestAnimationFrame(updateBackToTopVisibility);
}, { passive: true });

backToTopBtn?.addEventListener("click", () => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });
});

setTimeout(() => {
  if (document.querySelector(".header")?.classList.contains("season-closed")) {
    return;
  }

  const infoTag = document.getElementById("infoToggle");

  if (!infoTag || document.hidden || document.getElementById("flowerDataDialog")?.open ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = infoTag.getBoundingClientRect();
  if (!rect.width || rect.bottom <= 0 || rect.top >= window.innerHeight) return;

  infoTag.classList.add("info-tag-attention");
  setTimeout(() => infoTag.classList.remove("info-tag-attention"), 1250);
}, 6000);

const infoToggle = document.getElementById("infoToggle");

infoToggle.addEventListener("click", () => {
  infoToggle.classList.remove("info-tag-attention");
  window.FlowerUI.afterPanelPress(infoToggle, () => {
    if (!document.getElementById("flowerDataDialog").open) window.FlowerUI.openData();
  });
});

function showToast(text) {
  const toast = document.getElementById("toast");

  toast.textContent = text;

  toast.classList.add("show");

  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function getAddonEligibleOrders_() {
  return clientOrders.filter((order) => order && order.issued === false &&
    (!ONLINE_ORDERS || order.phoneAddon === true || window.FlowerOrders.proof(savedOrders.find(entry=>entry.orderId===order.orderId))));
}

function updateAddonOrderAvailability_() {
  const button = document.getElementById("addonOrderBtn");
  button.hidden = getAddonEligibleOrders_().length === 0;
  button.style.display = button.hidden ? "none" : "";
}

newOrderBtn.onclick = () => window.FlowerUI.afterPanelPress(newOrderBtn, () => {
  selectedOrderId = null;
  selectedOrderColumn = null;
  orderMode = "normal";

  document.getElementById("clientModal").style.display = "none";

  document.getElementById("orderLabelModal").style.display = "flex";
  lockBody();

  document.getElementById("orderLabelTitle").textContent =
    "🌷 Новый заказ";
});

document.getElementById("closeOrderLabelModal").onclick = () => window.FlowerUI.afterPanelPress(document.getElementById("closeOrderLabelModal"), () => {
  document.getElementById("orderLabelModal").style.display = "none";

  document.getElementById("clientModal").style.display = "flex";
});

document.getElementById("createLabeledOrderBtn").onclick = () => {
  orderLabel = document.getElementById("orderLabelInput").value.trim();

  orderMode = "normal";
  selectedOrderId = null;
  selectedOrderColumn = null;

  document.getElementById("orderLabelModal").style.display = "none";

  submitOrder();
};

document.getElementById("addonOrderBtn").onclick = () => {
  const eligibleOrders = getAddonEligibleOrders_();
  if (!eligibleOrders.length) {
    showToast("Нет заказов для дозаказа. Оформите новый заказ.");
    return;
  }
  orderMode = "addon";

  if (eligibleOrders.length === 1) {
    selectedOrderId = eligibleOrders[0].orderId || null;
    selectedOrderColumn = eligibleOrders[0].column || null;
    document.getElementById("clientModal").style.display = "none";

    submitOrder();

    return;
  }

  window.FlowerUI.afterPanelPress(document.getElementById("addonOrderBtn"), showOrderSelectModal);
};

function showOrderSelectModal() {
  document.getElementById("closeOrderSelectBtn").onclick = () => window.FlowerUI.afterPanelPress(document.getElementById("closeOrderSelectBtn"), () => {
    vibrate(15);

    document.getElementById("orderSelectModal").style.display = "none";

    document.getElementById("clientModal").style.display = "flex";
  });

  const list = document.getElementById("orderSelectList");

  list.innerHTML = "";

  getAddonEligibleOrders_().forEach((order) => {
    const card = document.createElement("button");

    card.className = "order-select-card";
    card.type = "button";

    const parts = String(order.header || "").split("  ");

    const title = order.title || parts[3] || "Свой заказ";

    const label = order.label || "";

    const orderIdText = order.orderId
      ? " • " + order.orderId
      : "";

    card.innerHTML = `

      <div class="order-select-top">

        <div>${escapeHtml(title)}${escapeHtml(orderIdText)}</div>

        ${order.phoneAddon ? '' : `<div class="order-select-qty">${Number(order.totalQty)||0} шт.</div>`}

      </div>

      ${label ? `<div class="order-select-label">${escapeHtml(label)}</div>` : ""}

    `;

    card.onclick = () => {
      if (order.issued !== false) {
        showToast("Этот заказ уже выдан. Оформите новый заказ.");
        return;
      }
      selectedOrderColumn = order.column;
      selectedOrderId = order.orderId || null;

      document.getElementById("orderSelectModal").style.display = "none";

      document.getElementById("clientModal").style.display = "none";

      submitOrder();
    };

    list.appendChild(card);
  });

  document.getElementById("orderSelectModal").style.display = "flex";
  lockBody();
}

document.getElementById("cartBackBtn").onclick = () => window.FlowerUI.afterPanelPress(document.getElementById("cartBackBtn"), () => {
  if (!isDialogVisible(cartModal) || cartBox.classList.contains("modal-hide")) return;
  cartBox.classList.add("modal-hide");

  setTimeout(() => {
    cartModal.style.display = "none";

    unlockBody();

    cartBox.classList.remove("modal-hide");

    const savedPosition = Number(
      sessionStorage.getItem("flowerCatalogScroll") || catalogScrollPosition,
    );

    requestAnimationFrame(() => {
      window.scrollTo({ top: savedPosition, behavior: "auto" });
    });
  }, 200);
});

document.getElementById("checkoutBackBtn").onclick = () => window.FlowerUI.afterPanelPress(document.getElementById("checkoutBackBtn"), () => {

  if (orderSending || !isDialogVisible(checkoutModal) || checkoutBox.classList.contains("modal-hide")) return;

  checkoutBox.classList.add("modal-hide");

  setTimeout(() => {
    checkoutModal.style.display = "none";
    checkoutBox.classList.remove("modal-hide");
    cartModal.style.display = "flex";
    lockBody();
    cartBox.classList.add("modal-open-medium");
    setTimeout(() => cartBox.classList.remove("modal-open-medium"), 450);
  }, 200);

});

let pendingSheetData = null;

try {
  const pendingSheet = localStorage.getItem(PENDING_SHEET_KEY);
  pendingSheetData = pendingSheet ? JSON.parse(pendingSheet) : null;
} catch (error) {
  localStorage.removeItem(PENDING_SHEET_KEY);
}

if (ONLINE_ORDERS && pendingSheetData) {
  // Восстанавливаем только незавершённую отправку уже сохранённого заказа.
  // Обновление страницы не отменяет обязательный выбор канала.
  const owner = savedOrders.find(order => order.orderId === pendingSheetData.orderId);
  const publicReceipt = pendingSheetData.phoneAddon === true && pendingSheetData.mode === 'addon' &&
    window.FlowerOrders.isOrderId(pendingSheetData.orderId) && pendingSheetData.clientFields &&
    typeof pendingSheetData.requestId === 'string';
  if ((!publicReceipt && (!window.FlowerOrders.proof(owner) || !owner.requestIds?.includes(pendingSheetData.requestId))) ||
      !Array.isArray(pendingSheetData.items)) {
    pendingSheetData = null;
    localStorage.removeItem(PENDING_SHEET_KEY);
  }
}

if (pendingSheetData) {
  const data = pendingSheetData;

  document.getElementById("sheetTitle").textContent = data.title;
  lastOrderId = data.orderId || "";

  document.getElementById("sheetDate").textContent = data.date;

  const restoredOrderForPng = savedOrders.find(order => order.orderId === data.orderId);
  document.getElementById("sheetClient").innerHTML = data.phoneAddon === true
    ? sheetClientMarkup(data.clientFields.name,data.clientFields.phone,data.clientFields.pickup)
    : restoredOrderForPng ? sheetClientMarkup(restoredOrderForPng.name, restoredOrderForPng.phone, restoredOrderForPng.pickup)
    : data.client;
  document.getElementById("sheetOrderLabel").textContent = data.orderLabel || "";
  document.getElementById("sheetSyncState").hidden = true;

  setSheetAddonSummary({
    isAddon: data.mode === "addon",
    addedTotal: Number.isFinite(Number(data.addedTotal))
      ? Number(data.addedTotal)
      : Number(String(data.total || "").replace(/\D/g, "")) || 0,
    orderTotal: data.phoneAddon === true ? null : data.orderTotal,
  });

  const receiptItems = Array.isArray(data.items) ? data.items : [];
  document.getElementById("sheetTotalItems").textContent =
    `${receiptItems.reduce((sum, item) => sum + (Number(item.qty) || 0), 0)} шт.`;

  fillSheetItems(receiptItems);

  savedSheetMode = false;
  document.getElementById("savedSheetActions").hidden = true;
  document.querySelector(".sheet-message").style.display = "block";
  document.querySelector(".sheet-buttons").style.display = "flex";
  sheetModal.style.display = "flex";

  lockBody();

  document.getElementById("saveBtn").style.display = "flex";

  generatedFile = null;
  setPhoneAddonReceiptUI_(data.phoneAddon === true);
  const pngToken = ++sheetGenerationToken;
  if (data.phoneAddon !== true) createSheetPngFile({
    orderId: data.orderId || "order",
    cacheKey: getSavedOrderPngCacheKey(restoredOrderForPng) + "|receipt:" + data.requestId,
    token: pngToken,
  })
    .then((file) => {
      if (!file || pngToken !== sheetGenerationToken) return;
      generatedFile = file;
      window.onFlowerOrderPngReady_?.();
    })
    .catch((error) => {
      console.error("Не удалось подготовить сохраненную карточку", error);
      if (pngToken === sheetGenerationToken) {
        showToast("Карточку заказа не удалось подготовить");
      }
    });
}

function press(btn) {
  btn.classList.remove("pressed");

  void btn.offsetWidth;

  btn.classList.add("pressed");

  setTimeout(() => {
    btn.classList.remove("pressed");
  }, 120);
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("button");

  if (!btn) return;

  press(btn);
});
;

/* ========== 10. flower-pocketbase.js ========== */
/* Scoped subscriptions and the server-validated text route; order facts remain in Sheets. */
(() => {
  if (typeof window==='undefined') return;
  const origin='https://server-flower.duckdns.org';
  const season='flowers-2026-2027';
  function readOrderFacts(value,orderId) {
    const r=value?.record;
    if(!['create','update'].includes(value?.action)||!r||r.season_id!==season||
       r.order_id!==orderId||r.deleted!==false||typeof r.issued!=='boolean')return null;
    const at=typeof r.confirmed_at==='string'?Date.parse(r.confirmed_at.replace(' ','T')):NaN;
    const {total_minor:total,prepayment_minor:prepaid,debt_minor:debt,item_count:items,variety_count:varieties}=r;
    if(!Number.isFinite(at)||![total,prepaid,debt,items,varieties].every(n=>Number.isSafeInteger(n)&&n>=0)||
       debt!==Math.max(0,total-prepaid))return null;
    const status=r.issued?'issued':prepaid>0?(debt>0?'debt':'paid'):'unpaid';
    if(r.status!==status)return null;
    return {at,total:total/100,prepayment:prepaid/100,debt:debt/100,items,varieties,status};
  }
  function readMessage(value,orderId) {
    const r=value?.record,p=r?.payload;
    if(!['create','update'].includes(value?.action)||!p||p.seasonId!==season||
       p.orderId!==orderId||typeof p.messageId!=='string'||!p.messageId||p.messageId!==r.message_key||
       !['client','seller','system'].includes(p.sender)||p.sender!==r.sender||
       !['text','attachment','order_card','payment_card','system'].includes(p.type)||p.type!==r.kind||
       typeof p.text!=='string'||!Number.isFinite(Date.parse(p.createdAt)))return null;
    return {...p,readByClient:r.read_by_client===true,readBySeller:r.read_by_seller===true};
  }
  function readPaymentOrderEvent(value,orderId) {
    const row=readMessage(value,orderId),p=row?.snapshot;
    if(!row||row.sender!=='system'||row.type!=='system'||p?.kind!=='payment_status'||
       p.orderId!==orderId||p.seasonId!==season||typeof p.issued!=='boolean'||
       !Number.isFinite(Date.parse(p.createdAt))||!Number.isFinite(Date.parse(p.revision)))return null;
    const amounts=[p.total,p.prepayment,p.debt].map(n=>Number.isFinite(n)?Math.round(n*100):NaN);
    if(![...amounts,p.itemCount,p.varietyCount].every(n=>Number.isSafeInteger(n)&&n>=0)||
       amounts[2]!==Math.max(0,amounts[0]-amounts[1]))return null;
    const status=p.issued?'issued':amounts[1]>0?(amounts[2]>0?'debt':'paid'):'unpaid';
    if(status!==p.status)return null;
    return {action:'update',record:{season_id:season,order_id:orderId,deleted:false,status,issued:p.issued,
      total_minor:amounts[0],prepayment_minor:amounts[1],debt_minor:amounts[2],item_count:p.itemCount,
      variety_count:p.varietyCount,confirmed_at:new Date(Math.max(Date.parse(row.createdAt),Date.parse(p.revision))).toISOString(),
      snapshot:{orderId,seasonId:season,createdAt:p.createdAt}}};
  }
  function readPaymentBundle(value,orderId){
    const record=value?.record,packet=record?.snapshot?.realtimePayment;
    if(!packet||!record||!['create','update'].includes(value?.action)||record.order_id!==orderId||record.season_id!==season)return null;
    const event={action:'create',record:packet},payment=readPaymentOrderEvent(event,orderId)?.record;
    if(!payment||payment.snapshot.createdAt!==record.snapshot.createdAt||
       !['status','issued','total_minor','prepayment_minor','debt_minor','item_count','variety_count'].every(key=>payment[key]===record[key]))return null;
    return event;
  }
  function confirmedText(value,orderId) {
    if(!value||value.seasonId!==season||value.orderId!==orderId||value.type!=='text'||
       !['client','seller'].includes(value.sender)||value.snapshot!=null||value.attachment!=null||
       typeof value.text!=='string'||!value.text||value.text.length>2000||
       typeof value.clientMessageId!=='string'||!/^[A-Za-z0-9._:-]{10,160}$/.test(value.clientMessageId)||
       typeof value.eventId!=='string'||!(value.sender==='client'?/^msg_[A-Za-z0-9_-]{32}$/:/^seller_[A-Za-z0-9_-]{32}$/).test(value.eventId)||
       value.messageId!==value.eventId+'_0'||!Number.isFinite(Date.parse(value.createdAt)))return null;
    return {seasonId:season,orderId,messageId:value.messageId,eventId:value.eventId,sender:value.sender,
      type:'text',text:value.text,createdAt:value.createdAt,clientMessageId:value.clientMessageId,
      snapshot:null,attachment:null,readByClient:value.readByClient===true,readBySeller:value.readBySeller===true};
  }
  function mergeMessages(rows,incoming) {
    const result=new Map((rows||[]).map(row=>[row.messageId,row]));
    for(const row of incoming) {
      const previous=result.get(row.messageId);
      result.set(row.messageId,{...previous,...row,
        createdAt:previous?.createdAt||row.createdAt,
        readByClient:previous?.readByClient===true||row.readByClient===true,
        readBySeller:previous?.readBySeller===true||row.readBySeller===true});
    }
    return [...result.values()].sort((a,b)=>Date.parse(a.createdAt)-Date.parse(b.createdAt));
  }
  function connect({authorize,role,onEvent,onState}) {
    if(typeof window.EventSource!=='function')return ()=>{};
    let stopped=false,source=null,session=null,timer=null,attempt=0,epoch=0,ready=false,readyAt=0,abort=null,quickRecoveryUsed=false;
    const state=value=>{if(ready!==value){ready=value;readyAt=value?Date.now():0;onState(value);}};
    const clear=()=>{
      epoch++;
      clearTimeout(timer);timer=null;
      if(abort)abort.abort();abort=null;
      if(source)source.close();source=null;
      state(false);
    };
    const retry=(healthyDisconnect=false)=>{
      clear();
      if(!stopped)timer=setTimeout(start,healthyDisconnect?250:Math.min(60000,15000*Math.pow(2,Math.min(attempt++,2))));
    };
    async function start(){
      if(stopped)return;
      const current=++epoch;
      try{
        if(!session||session.until<=Date.now()+30000){
          const next=await authorize();
          if(stopped||current!==epoch)return;
          if(next?.success!==true||next.role!==role||next.apiBase!==origin||next.seasonId!==season||
             next.expiresIn!==900||typeof next.token!=='string'||!next.token||/\s/.test(next.token)||
             (role!=='seller'&&!/^[a-z0-9]{15}$/.test(next.orderRecordId)))throw Error('realtime unavailable');
          session={token:next.token,id:next.orderRecordId,until:Date.now()+840000,fastText:next.fastText===true};
        }
        if(stopped||current!==epoch)return;
        const topics=role==='seller'?['flower_orders/*','flower_messages/*']:
          ['flower_orders/'+session.id,...(role==='chat'?['flower_messages/*']:[])];
        const stream=new window.EventSource(origin+'/api/realtime');
        source=stream;
        timer=setTimeout(()=>{if(current===epoch)retry();},12000);
        // Idle SSE connections close normally. Reconnect promptly once, but
        // keep backoff when a connection cannot become or stay healthy.
        stream.onerror=()=>{
          if(current!==epoch)return;
          if(ready&&Date.now()-readyAt>=30000)quickRecoveryUsed=false;
          const quick=ready&&!quickRecoveryUsed;
          if(quick)quickRecoveryUsed=true;
          retry(quick);
        };
        for(const topic of topics)stream.addEventListener(topic,event=>{
          if(stopped||current!==epoch||!ready)return;
          try{
            const value=JSON.parse(event.data),record=value.record;
            const isOrder=topic.startsWith('flower_orders/');
            if(!['create','update','delete'].includes(value.action)||!record||
               (isOrder?record.season_id:record.payload?.seasonId)!==season)return;
            if(role!=='seller'&&(isOrder?record.id!==session.id:record.order!==session.id))return;
            onEvent(isOrder?'order':'message',value);
          }catch{}
        });
        stream.addEventListener('PB_CONNECT',async event=>{
          if(stopped||current!==epoch||!event.lastEventId)return;
          try{
            abort=new AbortController();
            const response=await fetch(origin+'/api/realtime',{
              method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
              headers:{Authorization:session.token,'Content-Type':'application/json'},
              body:JSON.stringify({clientId:event.lastEventId,subscriptions:topics}),signal:abort.signal,
            });
            if(stopped||current!==epoch)return;
            if(response.status!==204){if(response.status===401||response.status===403)session=null;throw Error('subscription unavailable');}
            clearTimeout(timer);abort=null;attempt=0;state(true);
            timer=setTimeout(()=>{if(current===epoch){clear();void start();}},Math.max(1000,session.until-Date.now()));
          }catch{if(current===epoch)retry();}
        });
      }catch{if(current===epoch)retry();}
    }
    void start();
    const stop=()=>{stopped=true;clear();session=null;};
    async function fastRequest(path,orderId,body) {
      if(stopped||!session?.fastText||session.until<=Date.now()||role==='state'||
         (path!=='send_text'&&!ready)||
         !/^(?:#27\d{3,9}|F-\d{4}-\d{6,9})$/.test(orderId))return null;
      const current=session,controller=new AbortController();
      const timeout=setTimeout(()=>controller.abort(),2500);
      try{
        const response=await fetch(origin+'/api/flowers/'+path,{method:'POST',credentials:'omit',
          cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
          headers:{Authorization:current.token,'Content-Type':'application/json'},
          body:JSON.stringify({orderId,...body}),signal:controller.signal});
        if(stopped||session!==current)return null;
        const result=await response.json().catch(()=>null);
        if(result?.code==='MESSAGE_CONFLICT')throw Object.assign(Error('Message conflict'),{code:'MESSAGE_CONFLICT'});
        if(response.status===401||response.status===403||response.status===404||result?.code==='FAST_TEXT_UNAVAILABLE')current.fastText=false;
        return response.ok&&result?.success===true?result:null;
      }catch(error){if(error?.code==='MESSAGE_CONFLICT')throw error;return null;}
      finally{clearTimeout(timeout);}
    }
    stop.sendText=async(orderId,clientMessageId,text)=>{
      const result=await fastRequest('send_text',orderId,{clientMessageId,text});
      const message=confirmedText(result?.message,orderId);
      const expected=typeof text==='string'?text.replace(/\r\n/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g,'').trim():'';
      if(!message||message.sender!==(role==='chat'?'client':'seller')||
         message.clientMessageId!==clientMessageId||message.text!==expected)return null;
      return {success:true,message,duplicate:result.duplicate===true};
    };
    stop.pendingTexts=async orderId=>{
      const result=await fastRequest('pending_text',orderId,{});
      return Array.isArray(result?.messages)?result.messages.map(row=>confirmedText(row,orderId)).filter(Boolean):[];
    };
    return stop;
  }
  window.FlowerPocketBase=Object.freeze({connect,readMessage,mergeMessages,readOrderFacts,readPaymentOrderEvent,readPaymentBundle});
})();
;

/* ========== 11. flower-chat.js ========== */
/* Только клиентский чат цветов. Ни MAX, ни чтение карточки не открывают переписку. */
(() => {
  'use strict';
  const api = window.FlowerOrders;
  if (!api?.isOnline) return;
  const $ = id => document.getElementById(id);
  function bindPanelButton(id, action) {
    const control = $(id);
    control.addEventListener('click', () => window.FlowerUI.afterPanelPress(control, action));
  }
  const money = value => Number(value || 0).toLocaleString('ru-RU') + ' ₽';
  const chatModal = $('orderChatModal'), shareModal = $('shareChannelModal');
  const restoreModal = $('restoreOrderModal'), messagesEl = $('orderChatMessages');
  const composer = $('orderChatComposer'), input = $('orderChatInput'), fileInput = $('orderChatFile');
  const send = $('sendOrderChatMessage'), attachButton = $('orderChatAttachButton');
  const allowedFiles = new Set(['image/jpeg','image/png','image/webp','application/pdf']);
  const SELLER_DELAY = 6000;
  const CHAT_FALLBACK_INTERVAL = 15000;
  const cachedChats = new Map(), chatOutbox = new Map();
  const attachmentLoads=new Map();
  let attachmentNetwork=Promise.resolve(),attachmentViewerGeneration=0;
  const historyRequests = new Map();
  const ATTACHMENT_FILE_MAX = 1048576; // hard per-file limit, not a chat send gate
  const historyCacheKey = orderId => 'flowerOnlineChatHistoryV1:'+api.seasonId+':'+orderId;
  let summaryRequest = null, session = null, shareId = '', listSignature = '', detailSignature = '';
  let summaryFallbackFailures=0,summaryFallbackAfter=0;
  let chatPollTimer = null;
  const realtimeWatches=new Map(), realtimeDirty=new Set(), summaryDirty=new Set(), realtimePayments=new Map();
  // Message, preview and unread share the same order-scoped realtime facts.
  // Keep the read boundary separate from the Sheets order revision.
  const realtimeChats=new Map();
  const time=value=>Date.parse(value||'')||0;
  const messagePreview=row=>row.text||(row.type==='order_card'?'Карточка заказа':row.type==='payment_card'?'Реквизиты для оплаты':row.attachment?'Вложение':'');
  const isTechnicalCompanion=row=>row.sender==='system'&&['order_card','payment_card'].includes(row.type)&&
    typeof row.eventId==='string'&&row.snapshot?.notificationId===row.eventId+'_0'&&row.messageId!==row.snapshot.notificationId;
  function chatFacts(order){
    let state=realtimeChats.get(order.orderId);
    if(!state||state.token!==order.chatToken||state.birth!==order.createdAt){
      state={token:order.chatToken,birth:order.createdAt,readAt:0,rows:new Map()};
      realtimeChats.set(order.orderId,state);
    }
    return state;
  }
  function summaryView(order){
    const state=realtimeChats.get(order.orderId);
    if(!state||state.token!==order.chatToken||state.birth!==order.createdAt||order.syncState==='unavailable')return order;
    const baseAt=time(order.lastAt),events=new Set(),rows=[...state.rows.values()];
    const baseIncomingAt=time(order.lastIncomingAt??order.lastAt);
    const lastIncoming=state.rows.get(order.lastIncomingMessageId);
    const baseRead=baseIncomingAt<=state.readAt||lastIncoming?.locallyRead||lastIncoming?.readByClient;
    let lastAt=order.lastAt,lastMessage=order.lastMessage;
    const baseTechnical=!baseRead&&order.unreadTechnical===true;
    let unreadTechnical=baseTechnical;
    for(const row of rows){
      // Cards and requisites are part of the same technical notification.
      // The leading text owns both the preview and the unread indicator.
      if(isTechnicalCompanion(row))continue;
      const at=time(row.createdAt);
      if(at>=time(lastAt)){lastAt=row.createdAt;lastMessage=messagePreview(row);}
      if(row.sender!=='client'&&!row.readByClient&&!row.locallyRead&&at>state.readAt&&
        (baseRead||time(row.sourceAt||row.createdAt)>baseAt)){
        if(row.sender==='system')unreadTechnical=true;
        else events.add(row.eventId||row.messageId);
      }
    }
    return {...order,lastAt,lastMessage,unreadTechnical,
      unread:(baseRead?0:Number(order.unread)||0)+events.size+Number(unreadTechnical&&!baseTechnical)};
  }
  function paintChatSummary(){
    renderSavedOrdersSummary();
    if(visible($('savedOrdersModal'))){
      const signature=savedChatListSignature();
      if(signature!==listSignature){listSignature=signature;renderSavedOrdersList();}
    }
  }
  function rememberRead(order){
    const state=chatFacts(order),summary=summaryView(order);
    state.readAt=Math.max(state.readAt,time(summary.lastAt));
    for(const row of state.rows.values())row.locallyRead=true;
    paintChatSummary();
  }
  function rememberMessage(order,message){
    const state=chatFacts(order),previous=state.rows.get(message.messageId);
    // Archive updates may carry a different timestamp for the same text.
    // Its position and read boundary must remain stable.
    state.rows.set(message.messageId,{...previous,...message,
      createdAt:previous?.createdAt||message.createdAt,
      sourceAt:message.createdAt,
      locallyRead:previous?.locallyRead===true,
      readByClient:previous?.readByClient===true||message.readByClient===true});
    if(session?.access.orderId===order.orderId&&session.active&&!session.warning&&!session.initialWaiting&&!document.hidden)
      rememberRead(order);
    else paintChatSummary();
  }
  let realtimeTimer=null;
  function paymentView(order) {
    const facts=realtimePayments.get(order.orderId);
    if(!facts||facts.token!==order.chatToken||facts.createdAt!==order.createdAt||
       order.syncState==='unavailable'||!(facts.at>Date.parse(order.revision))||
       facts.total!==order.total||facts.items!==order.totalItems||facts.varieties!==order.items?.length)return order;
    // Display only; a scoped payment event cannot replace the actual order.
    return {...order,status:facts.status,statusLabel:facts.label,syncState:'confirmed'};
  }
  window.flowerPaymentView_=paymentView;
  function applyRealtimePayment(id,access,event) {
    const owner=getOrder(id);
    if(!owner||owner.chatToken!==access.chatToken||owner.syncState==='unavailable')return;
    const facts=window.FlowerPocketBase?.readOrderFacts?.(event,id);
    if(!facts||!(facts.at>Date.parse(owner.revision))||facts.at<=(realtimePayments.get(id)?.at||0)||
       facts.total!==owner.total||facts.items!==owner.totalItems||facts.varieties!==owner.items?.length||
       (event.record.snapshot?.createdAt&&event.record.snapshot.createdAt!==owner.createdAt))return;
    const previous=paymentView(owner);
    const label=facts.status==='paid'?'ОПЛАЧЕНО':facts.status==='issued'?'ВЫДАНО':
      facts.status==='debt'?'ТРЕБУЕТСЯ ДОПЛАТА '+money(facts.debt):'НЕ ОПЛАЧЕНО';
    realtimePayments.set(id,{...facts,token:access.chatToken,createdAt:owner.createdAt,label});
    if(previous.status===facts.status&&previous.statusLabel===label)return;
    if(session?.access.orderId===id&&session.access.chatToken===access.chatToken)updateChatHeader(owner);
    if(visible($('savedOrdersModal')))renderSavedOrdersList();
  }
  function applyRealtimeMessage(id,event){
    const current=session,owner=getOrder(id),watch=realtimeWatches.get(id);
    const transport=window.FlowerPocketBase,message=transport?.readMessage(event,id);
    if(!owner||owner.syncState==='unavailable'||!owner.chatActive||watch?.access.chatToken!==owner.chatToken||
       !message||Date.parse(message.createdAt)<Date.parse(owner.createdAt)-5000)return false;
    rememberMessage(owner,message);
    const priorCache=readCachedChat(watch.access);
    if(priorCache?.active){
      saveConfirmedHistory(watch.access,{summary:{isActive:true},messages:[message]});
    }
    if(!current||current.access.orderId!==id||!current.active||
       (!current.historyVerified&&!(watch?.role==='chat'&&watch.ready))||
       current.warning||owner?.chatToken!==current.access.chatToken||owner.syncState==='unavailable')return true;
    const before=current.initialHistory||[];
    const previous=before.find(row=>row.messageId===message.messageId);
    const rows=transport.mergeMessages(before,[chatFacts(owner).rows.get(message.messageId)]);
    // Text may already be durably accepted on the VPS and waiting for Sheets.
    // Structured facts come from Sheets. Paint either event without rereading.
    renderHistory(current,rows);
    const sending=chatOutbox.get(id);
    if(message.sender==='client'&&sending?.access.chatToken===current.access.chatToken&&
       sending.inFlightMessageId===message.clientMessageId){
      sending.inFlightMessageId=null;sending.sendAttempt=(sending.sendAttempt||0)+1;
      sending.busy=false;sending.retryDelay=0;chatOutbox.delete(id);
      current.pushWelcomeAfterSend=true;
      configureComposer(current);scheduleChatPolling(current);
      if(readPendingChat(id))queueChatDrain(current,0);
      void maybeShowChatPush(current);
    }
    if(current.historyVerified&&!priorCache?.active)saveConfirmedHistory(current.access,{summary:{isActive:true},messages:rows});
    refreshAttachmentHint(current);configureComposer(current);
    if(message.sender!=='client'&&!message.readByClient&&!previous){
      current.unread=Math.max(1,Number(current.unread)||0);
      if(current.historyVerified)void markChatRead(current);
    }
    return true;
  }
  function scheduleRealtimeFlush(){
    if(document.hidden||realtimeTimer!==null)return;
    realtimeTimer=setTimeout(flushRealtime,180);
  }
  function realtimeSignal(id){
    realtimeDirty.add(id);
    const watch=realtimeWatches.get(id);
    if(watch)watch.synced=false;
    scheduleRealtimeFlush();
  }
  function summarySignal(id){
    summaryDirty.add(id);
    scheduleRealtimeFlush();
  }
  function sameRealtimeOrder(id,event){
    const owner=getOrder(id),record=event?.record,p=record?.snapshot;
    if(!owner||owner.syncState!=='confirmed'||!window.FlowerPocketBase?.readOrderFacts(event,id)||
       p?.orderId!==id||p.seasonId!==api.seasonId||p.createdAt!==owner.createdAt||
       typeof record.chat_active!=='boolean'||record.chat_active!==Boolean(owner.chatActive))return false;
    // PocketBase may update its order record when merely relaying a message.
    // Do not request Sheets again unless actual order facts changed.
    const itemKey=items=>Array.isArray(items)?JSON.stringify(items.map(x=>[String(x.id),x.title,x.price,x.qty])
      .sort((a,b)=>a[0].localeCompare(b[0]))):null;
    return p.name===owner.name&&api.receivingCity(p.pickup)===owner.pickup&&String(p.orderLabel||'')===String(owner.orderLabel||'')&&
      p.total===owner.total&&p.prepayment===owner.prepayment&&p.debt===owner.debt&&p.itemCount===owner.totalItems&&
      p.status===owner.status&&p.statusLabel===owner.statusLabel&&p.issued===owner.issued&&
      itemKey(p.items)!==null&&itemKey(p.items)===itemKey(owner.items);
  }
  function textEvent(message){
    return {action:'create',record:{message_key:message.messageId,sender:message.sender,kind:'text',
      payload:message,read_by_client:message.readByClient===true,read_by_seller:message.readBySeller===true}};
  }
  function pullPendingRealtimeText(current){
    if(session!==current||!current.active||current.warning)return;
    const id=current.access.orderId,watch=realtimeWatches.get(id);
    if(!watch?.ready||watch.role!=='chat'||watch.access.chatToken!==current.access.chatToken||
       !watch.stop.pendingTexts||watch.pendingTextsPulled)return;
    watch.pendingTextsPulled=true;
    void watch.stop.pendingTexts(id).then(rows=>{
      if(session!==current||realtimeWatches.get(id)!==watch)return;
      for(const row of rows)applyRealtimeMessage(id,textEvent(row));
    }).catch(()=>{});
  }
  async function flushRealtime(){
    realtimeTimer=null;
    if(document.hidden)return;
    const current=session;
    if(current&&realtimeDirty.has(current.access.orderId)&&!current.warning){
      if(!current.loading&&!current.busy){
        realtimeDirty.delete(current.access.orderId);
        void loadChat(current);
      }
    }
    const other=[...new Set([...summaryDirty,...[...realtimeDirty].filter(id=>id!==current?.access.orderId||current.warning)])];
    // An active history response already contains the order summary; avoid a
    // parallel summary call when the same chat is being reconciled.
    const requested=other.filter(id=>id!==current?.access.orderId||(!current.loading&&!current.busy));
    if(requested.length&&!summaryRequest){
      requested.forEach(id=>{summaryDirty.delete(id);realtimeDirty.delete(id);});
      void refreshSummaries(new Set(requested));
    }
    if((realtimeDirty.size||summaryDirty.size)&&realtimeTimer===null)realtimeTimer=setTimeout(flushRealtime,500);
  }
  function syncRealtimeWatches(){
    const transport=window.FlowerPocketBase;
    if(!transport)return;
    const wanted=new Map();
    for(const order of savedOrders){
      const access=api.proof(order);
      // Like the tomato catalog: visibility stops fallback polling, not an
      // already authorized realtime connection. No new subscriptions in a hidden tab.
      if(access&&order.syncState!=='unavailable'&&(!document.hidden||realtimeWatches.has(access.orderId)))
        wanted.set(access.orderId,{access,role:order.chatActive?'chat':'state'});
    }
    for(const [id,watch] of realtimeWatches){
      const next=wanted.get(id);
      if(!next||next.role!==watch.role||next.access.chatToken!==watch.access.chatToken){
        realtimeWatches.delete(id);watch.stop();
      }
    }
    for(const [id,entry] of wanted){
      if(realtimeWatches.has(id))continue;
      const watch={...entry,ready:false,synced:false,generation:0,pendingTextsPulled:false,stop:()=>{}};
      realtimeWatches.set(id,watch);
      watch.stop=transport.connect({
        role:entry.role,authorize:()=>api.post('realtime_session',{...entry.access,mode:entry.role},{timeoutMs:10000}),
        onEvent:(kind,event)=>{
          if(realtimeWatches.get(id)!==watch)return;
          if(kind==='order'){
            applyRealtimePayment(id,entry.access,event);
            const bundle=transport.readPaymentBundle?.(event,id);
            if(bundle&&entry.role==='chat')applyRealtimeMessage(id,bundle);
            if(!sameRealtimeOrder(id,event))summarySignal(id);
            return;
          }
          if(kind==='message'){
            const payment=transport.readPaymentOrderEvent?.(event,id);
            if(payment)applyRealtimePayment(id,entry.access,payment);
          }
          if(kind==='message'&&applyRealtimeMessage(id,event))return;
          realtimeSignal(id);
        },
        onState:ready=>{
          if(realtimeWatches.get(id)!==watch)return;
          watch.ready=ready;watch.synced=false;watch.summaryKnown=false;watch.generation++;watch.pendingTextsPulled=false;
          if(ready)realtimeSignal(id);
          if(session?.access.orderId===id){
            if(!ready)session.pendingRealtimeWatch=null;
            if(ready)pullPendingRealtimeText(session);
            scheduleChatPolling(session);
          }
        },
      });
    }
  }
  const getOrder = id => savedOrders.find(order => order.orderId === id);
  const element = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  const button = (cls, text, handler) => {
    const node = element('button',cls,text);
    node.type='button';
    node.addEventListener('click',handler);
    return node;
  };
  function visible(node) { return node && !node.hidden && getComputedStyle(node).display !== 'none'; }
  function show(node,on) { node.hidden=!on;node.setAttribute('aria-hidden',String(!on)); }
  function errorText(error) { return error?.message || 'Сервис временно недоступен. Повторите ещё раз.'; }
  function assertSuccess(result) {
    if (result?.success !== true) throw Object.assign(new Error(result?.message || result?.error || 'Сервер не подтвердил действие.'), {code:result?.code});
    return result;
  }
  function belongs(result, access) {
    assertSuccess(result);
    if (result.seasonId !== api.seasonId || result.order?.orderId !== access.orderId ||
        result.summary?.orderId !== access.orderId) throw new Error('Ответ не относится к выбранному заказу.');
    return result;
  }
  function validatedChatRows(messages,access) {
    if (!Array.isArray(messages)) throw new Error('Не получена история чата.');
    const unique=new Map();
    for (const message of messages) {
      if (message?.orderId!==access.orderId || message.seasonId!==api.seasonId ||
          typeof message.messageId!=='string') throw new Error('Ответ содержит неподтверждённое сообщение.');
      unique.set(message.messageId,message);
    }
    return [...unique.values()];
  }
  function forgetChatHistory(access) {
    cachedChats.delete(access.orderId);
    realtimeChats.delete(access.orderId);
    forgetAttachmentCache(access);
    try { localStorage.removeItem(historyCacheKey(access.orderId)); } catch {}
  }
  function readCachedChat(access) {
    try {
      const cached=cachedChats.get(access.orderId)||JSON.parse(localStorage.getItem(historyCacheKey(access.orderId))||'null');
      if (!cached || cached.orderId!==access.orderId || cached.seasonId!==api.seasonId ||
          cached.chatToken!==access.chatToken || typeof cached.active!=='boolean') return null;
      validatedChatRows(cached.messages,access);
      cachedChats.set(access.orderId,cached);
      return cached;
    } catch { return null; }
  }
  function historyCursor(cached) {
    if(!cached?.active||typeof cached.cursor!=='string')return null;
    return cached.cursor===''||cached.messages.some(row=>row.messageId===cached.cursor)?cached.cursor:null;
  }
  function historyPayload(access,cached=readCachedChat(access)) {
    const base=historyCursor(cached);
    return {base,body:base?{...access,afterMessageId:base}:access};
  }
  function healthyChatWatch(access) {
    const watch=realtimeWatches.get(access.orderId);
    return watch?.ready&&watch.role==='chat'&&watch.access.chatToken===access.chatToken?watch:null;
  }
  function chatCacheReady(access,cached) {
    return Boolean(cached?.active&&healthyChatWatch(access)?.synced&&!realtimeDirty.has(access.orderId));
  }
  function refreshAttachmentHint(current) {
    const owner=getOrder(current.access.orderId);
    const rows=current.initialHistory||[];
    const sizes=rows.filter(row=>row.attachment).map(row=>Number(row.attachment.sizeBytes));
    const used=sizes.reduce((sum,size)=>sum+(Number.isFinite(size)&&size>0?size:0),0);
    const cached=current.historyVerified||readCachedChat(current.access)?.active;
    const observed=Number.isFinite(owner?.attachmentBytes)?owner.attachmentBytes:
      Number.isFinite(owner?.attachmentRemainingBytes)?ATTACHMENT_FILE_MAX-owner.attachmentRemainingBytes:null;
    current.usedBytes=observed===null&&!cached?null:Math.max(0,used,observed??0);
  }
  function saveConfirmedHistory(access,result) {
    const owner=getOrder(access.orderId);
    if (!owner || owner.chatToken!==access.chatToken || owner.syncState==='unavailable') return;
    const active=result.summary.isActive===true;
    const rows=validatedChatRows(result.messages,access);
    const previous=active?readCachedChat(access):null;
    // Never move the catch-up cursor on SSE alone: newer events may arrive
    // before missing or not-yet-archived rows. Only an authoritative response
    // can advance it. Ignore late responses whose base was already advanced.
    let cursor=active?historyCursor(previous):null;
    if(active&&['full','delta'].includes(result.messagesMode)){
      const next=typeof result.historyCursor==='string'?result.historyCursor:null;
      if(next!==null&&(cursor===null||cursor===result._historyBase||cursor===next||
         (result._serverRows||result.messages).some(row=>row.messageId===cursor)))cursor=next;
    }
    const cached={...access,seasonId:api.seasonId,active,cursor,
      messages:active&&window.FlowerPocketBase
        ?window.FlowerPocketBase.mergeMessages(previous?.active?previous.messages:[],rows):rows};
    cachedChats.set(access.orderId,cached);
    try {
      const value=JSON.stringify(cached);
      // Не вытесняем сохранённые ключи заказов большим кэшем переписки.
      if (value.length<=250000) localStorage.setItem(historyCacheKey(access.orderId),value);
      else localStorage.removeItem(historyCacheKey(access.orderId));
    } catch {}
  }
  function fetchChatHistory(access) {
    const key=access.orderId+':'+access.chatToken;
    if(historyRequests.has(key))return historyRequests.get(key);
    const {base,body}=historyPayload(access);
    const request=api.post('chat_history',body).then(result=>({...result,_historyBase:base}));
    historyRequests.set(key,request);
    const release=()=>{if(historyRequests.get(key)===request)historyRequests.delete(key);};
    void request.then(release,release);
    return request;
  }
  function stopChatPolling() {
    if(chatPollTimer!==null)clearTimeout(chatPollTimer);
    chatPollTimer=null;
  }
  function scheduleChatPolling(current) {
    if(session!==current)return;
    stopChatPolling();
    const owner=getOrder(current.access.orderId);
    if(document.hidden||current.warning||current.loading||current.busy||
       !owner||owner.chatToken!==current.access.chatToken||owner.syncState==='unavailable')return;
    // A verified, healthy realtime chat needs no periodic history request.
    // Pending activation / failed reconciliation must still recover even if SSE is ready.
    if(current.historyVerified&&healthyChatWatch(current.access)?.synced&&
       !current.receiptPending&&!current.pollFailures&&!realtimeDirty.has(current.access.orderId))return;
    const delay=Math.min(60000,CHAT_FALLBACK_INTERVAL*2**Math.min(Math.max(0,current.pollFailures-1),2));
    chatPollTimer=setTimeout(()=>{
      chatPollTimer=null;
      if(session===current)void loadChat(current);
    },delay);
  }
  function noteChatActivity() {
    const current=session;
    if(!current||current.warning||document.hidden)return;
    current.lastActivityAt=Date.now();
    if(chatPollTimer===null)scheduleChatPolling(current);
  }
  function updateChatHeader(order) {
    if (!order) return;
    $('orderChatTitle').textContent='Чат по заказу '+order.orderId;
    $('orderChatCustomer').textContent=order.name||'';
    const status=$('orderChatStatus'),payment=paymentView(order);
    // Keep the compact chat-only badge; the saved order and payment facts
    // retain their original authoritative labels and amounts.
    const debt=payment===order?order.debt:realtimePayments.get(order.orderId)?.debt;
    status.textContent=payment.status==='debt'&&payment.syncState!=='unavailable'
      ? 'ДОПЛАТА '+money(debt) : api.statusText(payment);
    status.dataset.status=payment.syncState!=='unavailable'&&payment.statusLabel?payment.status:'unknown';
    status.hidden=!status.textContent;
  }
  function orderSignature(order) {
    return JSON.stringify(order && [order.orderId,order.name,order.orderLabel,order.pickup,order.phone,order.items,
      order.total,order.prepayment,order.debt,order.status,order.statusLabel,order.syncState]);
  }
  function savedChatListSignature(){
    return JSON.stringify(savedOrders.map(order=>{
      const summary=summaryView(order);
      return [orderSignature(paymentView(order)),summary.unread,summary.chatActive,summary.lastMessage,summary.lastAt];
    }));
  }
  window.onFlowerSavedOrderCardShown_=order=>{detailSignature=orderSignature(order);};
  function updateOrder(access,result,extra={}) {
    belongs(result,access);
    const owner=getOrder(access.orderId);
    if (!owner || owner.chatToken!==access.chatToken) return;
    replaceOnlineSavedOrders(api.mergeOrder(savedOrders,result.order,{chatToken:access.chatToken,summary:result.summary,...extra}));
  }
  function replaceReconciledOrders(next) {
    const removed=savedOrders.filter(order=>!next.some(remaining=>remaining.orderId===order.orderId));
    const removedIds=new Set(removed.map(order=>order.orderId));
    const wasOpenChat=Boolean(session&&removedIds.has(session.access.orderId));
    const wasOpenSheet=visible(sheetModal)&&removedIds.has(lastOrderId);
    replaceOnlineSavedOrders(next);
    if(!removed.length)return;
    for (const order of removed) {
      forgetChatHistory(order);
      try { localStorage.removeItem(pendingKey(order.orderId)); } catch {}
    }
    try {
      const receipt=JSON.parse(localStorage.getItem(PENDING_SHEET_KEY)||'null');
      if(receipt&&removedIds.has(receipt.orderId))localStorage.removeItem(PENDING_SHEET_KEY);
    } catch {}
    if(wasOpenSheet) {
      window.returnToOrderChatId_='';
      if(savedSheetMode)closeSavedOrderCard();
      else finishReceipt();
      showToast('Заказ удалён из таблицы.');
    } else if(wasOpenChat) {
      openSavedOrders();
      showToast('Заказ удалён из таблицы.');
    }
  }
  function forgetConfirmedDeletedOrder(expected) {
    if(!expected||getOrder(expected.orderId)!==expected)return false;
    replaceReconciledOrders(savedOrders.filter(order=>order!==expected));
    return true;
  }
  function clearDeniedChat(current) {
    if(session!==current)return;
    closeChatPushPrompt();
    releaseAttachmentViews(current);
    stopChatPolling();
    current.historyEpoch++;
    forgetChatHistory(current.access);
    current.active=false;current.canCompose=false;current.historyVerified=false;
    current.hasHistory=false;current.renderedChat=null;
    current.initialWaiting=false;current.initialHistory=null;current.initialRevealToken=null;
    messagesEl.replaceChildren();$('orderChatLoading').hidden=true;
    configureComposer(current);
    showChatError('Доступ к заказу не подтверждён.');
  }
  function rejectChatAccess(current,expected) {
    const owner=getOrder(current.access.orderId);
    if(owner===expected&&owner?.chatToken===current.access.chatToken){
      try {
        replaceOnlineSavedOrders(savedOrders.map(order=>order===owner?{...order,syncState:'unavailable'}:order));
        return;
      } catch { /* Даже если хранилище недоступно, сам чат закрываем для отправки. */ }
    }
    clearDeniedChat(current);
  }
  function updateTools() {
    const pending=Boolean(readPendingOrderRequest());
    $('retryPendingOrderBtn').hidden=!pending;
    $('flowerRetryOrderBtn').hidden=!pending;
    $('flowerRestoreOrderBtn').hidden=false;
  }
  window.onFlowerOrdersUpdated_=() => {
    updateTools();
    for (const [id,facts] of realtimePayments) {
      const owner=getOrder(id);
      if(!owner||owner.chatToken!==facts.token||owner.createdAt!==facts.createdAt||
         owner.syncState==='unavailable'||Date.parse(owner.revision)>=facts.at)realtimePayments.delete(id);
    }
    syncRealtimeWatches();
    if (session) {
      const order=getOrder(session.access.orderId);
      if (order?.chatToken===session.access.chatToken) {
        updateChatHeader(order);
        if (order.syncState==='unavailable') {
          clearDeniedChat(session);
        } else if(order.syncState==='confirmed'&&!session.historyVerified&&chatPollTimer===null) {
          scheduleChatPolling(session);
        }
      } else {
        forgetChatHistory(session.access);closeChat(false);
      }
    }
    for (const [id,cached] of cachedChats) {
      const owner=getOrder(id);
      if(!owner||owner.chatToken!==cached.chatToken||owner.syncState==='unavailable')forgetChatHistory(cached);
    }
    for(const [id,state] of realtimeChats){
      const owner=getOrder(id);
      if(!owner||owner.chatToken!==state.token||owner.createdAt!==state.birth||owner.syncState==='unavailable')realtimeChats.delete(id);
    }
    renderSavedOrdersSummary();
    if (visible($('savedOrdersModal'))) {
      const signature=savedChatListSignature();
      if (signature!==listSignature) { listSignature=signature;renderSavedOrdersList(); }
    }
    if (savedSheetMode && visible(sheetModal)) {
      const order=getOrder(lastOrderId), signature=orderSignature(order);
      if (order && signature!==detailSignature) {
        detailSignature=signature;
        openSavedOrderCard(order);
      }
    }
  };
  window.getOrderChatUnreadTotal_=() => savedOrders.reduce((total,order)=>total+
    (order.syncState==='confirmed' ? Math.max(0,Number(summaryView(order).unread)||0) : 0),0);
  async function refreshSummaries(ids=null) {
    if (summaryRequest || document.hidden || !savedOrders.length) return summaryRequest;
    const requested=savedOrders.filter(order=>api.proof(order)&&(!ids||ids.has(order.orderId)));
    if (!requested.length) return;
    const watchesAtStart=new Map(requested.map(order=>{const watch=realtimeWatches.get(order.orderId);return [order.orderId,{watch,generation:watch?.generation}];}));
    summaryRequest=(async()=>{
      try {
        const result=await api.post('chat_summaries',{orders:api.proofs(requested)});
        summaryFallbackFailures=0;summaryFallbackAfter=0;
        replaceReconciledOrders(api.reconcileSummaries(savedOrders,requested,result));
        for(const entry of result.summaries||[]){
          const id=entry.order?.orderId,start=watchesAtStart.get(id),watch=start?.watch;
          if(watch?.ready&&realtimeWatches.get(id)===watch&&watch.generation===start.generation&&!summaryDirty.has(id))watch.summaryKnown=true;
        }
      } catch (error) {
        for(const order of requested){const watch=realtimeWatches.get(order.orderId);if(watch)watch.summaryKnown=false;}
        summaryFallbackFailures++;summaryFallbackAfter=Date.now()+Math.min(120000,30000*2**Math.min(summaryFallbackFailures-1,2));
        if(api.isTemporaryReadFailure(error))return;
        // Недоступный сервер не подтверждает прежний статус. Другие и более
        // свежие локальные записи при этом не меняются.
        const next=savedOrders.map(order=>requested.includes(order)&&order.syncState==='confirmed'
          ? {...order,syncState:'stale'}:order);
        if (next.some((order,i)=>order!==savedOrders[i])) {
          try { replaceOnlineSavedOrders(next); } catch { /* Сохранённые ключи оставляем. */ }
        }
      }
    })();
    try { await summaryRequest; } finally { summaryRequest=null; }
  }
  window.refreshChatSummaries_=refreshSummaries;
  window.flowerChatSummariesFresh_=()=>savedOrders.every(order=>{
    const watch=realtimeWatches.get(order.orderId);
    return watch?.ready&&watch.summaryKnown&&!summaryDirty.has(order.orderId)&&!realtimeDirty.has(order.orderId);
  });
  window.appendSavedOrderChatControls_=(card,order)=>{
    if (!api.proof(order)) return;
    order=summaryView(order);
    if (order.syncState !== 'unavailable') {
      const link=button('saved-order-chat-link','',()=>void openChat(order.orderId,true));
      const icon=element('span','saved-order-chat-icon');
      const img=element('img');img.src='./flower/chat-icon.svg';img.alt='';icon.append(img);
      const copy=element('span','saved-order-chat-copy');
      const preview=order.lastMessage==='Оплата'?'Реквизиты для оплаты':order.lastMessage;
      copy.append(element('strong','',order.chatActive?'Чат по заказу '+order.orderId:'Написать продавцу'),
        element('small','',order.chatActive?(preview||'История переписки'):'Задать вопрос по заказу'));
      const meta=element('span','saved-order-chat-meta');
      meta.append(element('span','saved-order-chat-time',order.chatActive?dateTime(order.lastAt):''));
      if (order.syncState==='confirmed' && order.unread>0)
        meta.append(element('span','saved-order-chat-unread',order.unread));
      link.append(icon,copy,meta);
      link.append(element('span','saved-order-chat-chevron','›'));
      card.append(link);
    }
    const view=button('flower-card-link','Посмотреть карточку',()=>openSavedOrderFromList(view,order.orderId));
    card.append(view);
  };
  function closeShare() {
    show(shareModal,false);shareId='';
    if (!visible(sheetModal)) unlockBody();
  }
  window.openOrderShareChooser_=orderId=>{
    const order=getOrder(orderId);
    if (!api.proof(order)) return showToast('Заказ ещё не подтверждён.');
    if (order.syncState==='unavailable') return showToast('Заказ больше не доступен.');
    shareId=orderId;
    $('shareChannelError').hidden=true;
    $('chooseMaxChannel').disabled=!generatedFile;
    show(shareModal,true);lockBody();
  };
  window.onFlowerOrderPngReady_=()=>{ if (!shareModal.hidden) $('chooseMaxChannel').disabled=!generatedFile; };
  bindPanelButton('closeShareChannel',closeShare);
  shareModal.addEventListener('click',event=>{if(event.target===shareModal)closeShare();});
  $('chooseMaxChannel').addEventListener('click',()=>{
    if (!generatedFile || !api.proof(getOrder(shareId))) return;
    const selected=getOrder(shareId);
    if (selected.syncState==='unavailable') return showToast('Заказ больше не доступен.');
    // MAX получает только PNG. Ключ доступа остаётся за пределами карточки;
    // отправка не требует и не выполняет вызов API чата.
    if (!selected.chatActive) {
      try { replaceOnlineSavedOrders(savedOrders.map(order=>order===selected?{...order,contactChannel:'max'}:order)); }
      catch { showToast('Не удалось запомнить выбранный способ связи.'); }
    }
    closeShare();
    void shareOrderCardToMax_();
  });
  function finishReceipt() {
    closeShare();
    try { localStorage.removeItem(PENDING_SHEET_KEY); } catch { /* Подтверждённый заказ всё равно сохранён. */ }
    lastAddonReceiptForChat=null;
    ++sheetGenerationToken;generatedFile=null;
    sheetModal.style.display='none';
    if (visible(chatModal)) lockBody();else unlockBody();
    restoreCatalogAfterChat();renderSavedOrdersSummary();
  }
  $('chooseInternalChat').addEventListener('click',()=>{
    const id=shareId;
    if (!id) return;
    closeShare();
    void openChat(id,true,true);
  });
  async function retryPending() {
    if (!readPendingOrderRequest() || orderSending) return;
    if ($('flowerDataDialog').open) $('flowerDataDialog').close();
    if (visible($('savedOrdersModal'))) closeSavedOrders();
    prepareCheckoutForOpen();
    checkoutModal.style.display='flex';lockBody();
    resumePendingFlowerOrder();
  }
  bindPanelButton('retryPendingOrderBtn',retryPending);
  bindPanelButton('flowerRetryOrderBtn',retryPending);
  function openRestore() {
    if ($('flowerDataDialog').open) $('flowerDataDialog').close();
    if (visible($('savedOrdersModal'))) closeSavedOrders();
    $('restoreOrderId').value='';$('restoreOrderPhone').value='+7';
    $('restoreOrderCode').value='';$('restoreOrderProof').hidden=true;
    $('restoreOrderError').hidden=true;show(restoreModal,true);lockBody();
  }
  function closeRestore(returnToInfo=true) {
    if ($('restoreOrderSubmit').disabled) return;
    show(restoreModal,false);
    $('restoreOrderCode').value='';
    unlockBody();
    if (returnToInfo) $('flowerDataDialog').showModal();
  }
  bindPanelButton('flowerRestoreOrderBtn',()=>openRestore());
  bindPanelButton('closeRestoreOrder',()=>closeRestore());
  restoreModal.addEventListener('click',event=>{if(event.target===restoreModal)closeRestore();});
  $('restoreOrderPhone').addEventListener('input',()=>{
    $('restoreOrderPhone').value=formatPhoneInput($('restoreOrderPhone').value);
  });
  $('restoreOrderSubmit').addEventListener('click',async()=>{
    const submit=$('restoreOrderSubmit'), error=$('restoreOrderError');
    const orderId=api.normalizeOrderId($('restoreOrderId').value);
    let phone=$('restoreOrderPhone').value.replace(/\D/g,'');
    if(phone.length===10)phone='7'+phone;
    if(phone.length===11&&phone[0]==='8')phone='7'+phone.slice(1);
    error.hidden=true;
    if (!orderId || !/^7\d{10}$/.test(phone)) {
      error.textContent='Укажите номер заказа и полный номер телефона.';
      error.hidden=false;return;
    }
    let chatToken=$('restoreOrderCode').value.trim()||api.proof(getOrder(orderId))?.chatToken||'';
    const combined=/^([^:|\s]+)[:|\s]+([A-Za-z0-9_-]{43})$/.exec(chatToken);
    if (combined) {
      if (api.normalizeOrderId(combined[1])!==orderId) {
        error.textContent='Проверьте номер и личный код этого заказа.';error.hidden=false;return;
      }
      chatToken=combined[2];
    }
    if (!chatToken) {
      // Номер и телефон находят заказ, но не удостоверяют владельца.
      $('restoreOrderProof').hidden=false;
      $('restoreOrderCode').focus?.();return;
    }
    if (!api.isToken(chatToken)) {
      $('restoreOrderProof').hidden=false;
      error.textContent='Проверьте личный код заказа.';
      error.hidden=false;return;
    }
    if (!getOrder(orderId) && savedOrders.length>=10) {
      error.textContent='Достигнут предел сохранённых заказов. Обратитесь к продавцу.';error.hidden=false;return;
    }
    submit.disabled=true;
    try {
      const result=belongs(await api.post('chat_recover',{orderId,phone,chatToken}),{orderId,chatToken});
      if (result.chatToken!==chatToken) throw new Error('Не подтверждён доступ к заказу.');
      replaceOnlineSavedOrders(api.mergeOrder(savedOrders,result.order,{chatToken,phone:'+'+phone,summary:result.summary}));
      const serverRows=validatedChatRows(result.messages,{orderId,chatToken});
      if(result.messagesMode==='full')saveConfirmedHistory({orderId,chatToken},{...result,_serverRows:serverRows,
        historyCursor:typeof result.historyCursor==='string'?result.historyCursor:serverRows.at(-1)?.messageId||''});
      submit.disabled=false;closeRestore(false);openSavedOrders({skipRefresh:true});
      showToast('Заказ восстановлен.');
    } catch (err) { error.textContent=errorText(err);error.hidden=false; }
    finally {submit.disabled=false;}
  });
  const info=$('flowerDataDialog');
  new MutationObserver(()=>{
    if (!info.open) return;
    updateTools();
  }).observe(info,{attributes:true,attributeFilter:['open']});

  const pendingKey=id=>'flowerOnlinePendingChatV1:'+id;
  function readPendingChats(id) {
    try {
      const value=JSON.parse(localStorage.getItem(pendingKey(id))||'null');
      if (!value) return [];
      const entries=Array.isArray(value)?value:[value];
      return entries.map(value=>{
      if (!/^[A-Za-z0-9._:-]{10,160}$/.test(String(value.clientMessageId||'')) ||
          typeof value.text!=='string'||value.text.length>2000) return {invalid:true};
      const pending={clientMessageId:value.clientMessageId,text:value.text};
      if (value.attachment) {
        const file=value.attachment;
        if (!allowedFiles.has(file.mime)||typeof file.fileName!=='string'||
            typeof file.base64!=='string'||!file.base64||file.base64.length>1400000) return {invalid:true};
        pending.attachment={mime:file.mime,fileName:file.fileName,base64:file.base64};
      }
      if (!pending.text&&!pending.attachment) return {invalid:true};
      return {...pending,createdAt:value.createdAt||''};
      });
    } catch { return [{invalid:true}]; }
  }
  function readPendingChat(id){return readPendingChats(id)[0]||null;}
  function writePendingChats(id,rows){
    if(!rows.length)localStorage.removeItem(pendingKey(id));
    else localStorage.setItem(pendingKey(id),JSON.stringify(rows.length===1?rows[0]:rows));
  }
  function removePendingChat(id,messageId){
    writePendingChats(id,readPendingChats(id).filter(row=>row.clientMessageId!==messageId));
  }
  function clearFile(current) {
    current.fileGeneration=(current.fileGeneration||0)+1;
    current.file=null;current.preparingFile=false;fileInput.value='';$('orderChatFilePreview').hidden=true;
  }
  function configureComposer(current) {
    if (session!==current) return;
    const pending=readPendingChat(current.access.orderId);
    const enabled=current.canCompose&&!current.warning&&!current.receiptPending;
    input.disabled=!enabled;
    input.placeholder=current.active?'Введите сообщение…':'Напишите продавцу…';
    send.disabled=!enabled||(current.preparingFile===true&&!input.value.trim())||Boolean(pending?.invalid);
    send.textContent='➤';
    send.setAttribute('aria-label','Отправить');
    attachButton.hidden=false;
    const pendingFile=readPendingChats(current.access.orderId).some(row=>row.attachment);
    // One queued file at a time protects the existing localStorage outbox from overflow.
    // Never disable because history/config/aggregate quota has not loaded.
    fileInput.disabled=!enabled||pendingFile;
    attachButton.disabled=fileInput.disabled;
    attachButton.title=pendingFile?'Дождитесь отправки предыдущего вложения':'Прикрепить файл';
    const quota=$('orderChatQuota');
    quota.textContent=Number.isFinite(current.usedBytes)
      ? 'Вложения: '+Math.ceil(current.usedBytes/1024)+' КБ · до 1024 КБ на файл' : 'До 1024 КБ на файл';
    $('orderChatQuotaRow').hidden=false;
  }
  function showChatError(message,retry) {
    const node=$('orderChatError');node.textContent=message||'';node.hidden=!message;
    if (message&&retry) node.append(button('flower-order-secondary','Повторить',retry));
  }
  function closeChat(toList=true) {
    closeChatPushPrompt();
    stopChatPolling();
    const receiptPending=session?.receiptPending;
    const skipRefresh=window.flowerChatSummariesFresh_?.()===true;
    releaseAttachmentViews(session);
    session=null;show(chatModal,false);
    messagesEl.replaceChildren();input.value='';fileInput.value='';$('orderChatFilePreview').hidden=true;
    if (receiptPending && visible(sheetModal)) { lockBody();return; }
    unlockBody();restoreCatalogAfterChat();
    if (toList) openSavedOrders({skipRefresh});
  }
  function scrollChatToEnd(current) {
    if(session!==current||!visible(chatModal))return;
    messagesEl.scrollTop=messagesEl.scrollHeight;
    // Cached rows can be rendered while hidden. Repeat after layout exactly
    // as in the tomato chat, otherwise the first measured height is zero.
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{
      if(session===current&&visible(chatModal))messagesEl.scrollTop=messagesEl.scrollHeight;
    });
  }
  async function openChat(orderId,explicit=false,fromReceipt=false) {
    const order=getOrder(orderId),access=api.proof(order);
    if (!access || order.syncState==='unavailable') return showToast('Заказ недоступен.');
    const receiptPending=fromReceipt && !savedSheetMode && visible(sheetModal) && lastOrderId===orderId;
    if (visible(sheetModal) && !receiptPending) return;
    let addonReceipt=null;
    if(receiptPending&&String($('sheetTitle').textContent||'').trim().startsWith('ДОЗАКАЗ')){
      let stored=null;
      try{stored=JSON.parse(localStorage.getItem(PENDING_SHEET_KEY)||'null');}catch{}
      const memory=lastAddonReceiptForChat;
      const source=memory?.orderId===orderId?memory:stored?.mode==='addon'&&stored.orderId===orderId?stored:null;
      const items=source?.addonItems||source?.items;
      if(!source?.requestId||!order.requestIds?.includes(source.requestId)||!Array.isArray(items)||!items.length){
        showToast('Не найдена квитанция дозаказа. Заказ повторно не оформляйте.');
        return;
      }
      addonReceipt={requestId:source.requestId,items:items.map(item=>({id:String(item.id),title:String(item.title),price:Number(item.price),qty:Number(item.qty)}))};
    }
    if (visible($('savedOrdersModal'))) closeSavedOrders();
    closeChatPushPrompt();
    stopChatPolling();
    releaseAttachmentViews(session);
    const cached=readCachedChat(access);
    const cacheReady=!receiptPending&&order.chatActive===true&&chatCacheReady(access,cached);
    const verifiedCache=!receiptPending&&order.chatActive===true&&historyCursor(cached)!==null;
    const watch=realtimeWatches.get(orderId);
    const waitForRealtime=verifiedCache&&watch?.role==='chat'&&watch.access.chatToken===access.chatToken&&!watch.ready;
    const current={access,receiptPending,addonReceipt,busy:false,loading:false,active:order.chatActive===true,canCompose:!receiptPending,historyVerified:cacheReady||verifiedCache,
      pollFailures:0,historyEpoch:0,lastActivityAt:Date.now(),warning:false,file:null,
      hasHistory:false,usedBytes:null,
      pushWelcomeNeedsFirstMessage:order.contactChannel==='max'&&!order.chatActive&&!receiptPending};
    session=current;input.value='';fileInput.value='';messagesEl.replaceChildren();
    $('orderChatFilePreview').hidden=true;$('orderChatMaxWarning').hidden=true;
    updateChatHeader(order);
    showChatError('');
    if ((!receiptPending||order.chatActive===true) && cached &&
        (cached.active&&order.chatActive!==false || !cached.active&&order.chatActive!==true)) {
      renderHistory(current,window.FlowerPocketBase&&order.chatActive
        ?window.FlowerPocketBase.mergeMessages(cached.messages,[...chatFacts(order).rows.values()]):cached.messages);
    } else if(order.chatActive&&window.FlowerPocketBase&&chatFacts(order).rows.size){
      renderHistory(current,[...chatFacts(order).rows.values()]);
    } else if (!receiptPending&&order.chatActive===false) {
      // Сводка уже подтвердила, что переписка не начиналась.
      renderHistory(current,[]);
    }
    $('orderChatLoading').hidden=current.hasHistory;
    show(chatModal,true);lockBody();scrollChatToEnd(current);
    if(current.active&&!receiptPending){
      current.unread=Number(summaryView(order).unread)||0;
      rememberRead(order);
    }
    refreshAttachmentHint(current);configureComposer(current);
    if (explicit&&!receiptPending&&order.contactChannel==='max'&&!order.chatActive) {
      current.warning=true;$('orderChatLoading').hidden=true;$('orderChatMaxWarning').hidden=false;
      configureComposer(current);
      return;
    }
    pullPendingRealtimeText(current);
    if(cacheReady||waitForRealtime){
      // Cached conversation is usable while SSE connects. Its ready event
      // catches up once; if it does not connect, the existing fallback does.
      scheduleChatPolling(current);
      if(readPendingChat(orderId))queueChatDrain(current,0);
      void markChatRead(current);void maybeShowChatPush(current);
    }else{
      // A new/empty cache or an actual connection gap needs reconciliation.
      // Consume a queued signal here rather than making an identical second call.
      realtimeDirty.delete(orderId);
      void loadChat(current,receiptPending?'chat_activate':'chat_history');
    }
  }
  // Возврат из карточки — только чтение; явный выбор вызывается из кнопки.
  window.openOrderChat_=orderId=>openChat(orderId,false);
  // Botanical Push Welcome 1.2: invitation only inside a verified active chat.
  // The actual Web Push transport is unchanged; permission requires a click.
  const pushPrompt=$('flowerChatPushPrompt');
  const pushEnable=$('flowerChatPushEnable');
  const pushLater=$('flowerChatPushLater');
  const pushNotice=$('flowerChatPushNotice');
  const PUSH_DISMISS_KEY='flowerChatPushWelcomeDismissedV1';
  let pushPublicKey='',pushSubscribedOrders='',pushRegistration=null,pushConfigRequest=null;
  let pushDismissed=false,pushPromptSession=null,pushPromptBusy=false;
  function chatPushSupported(){
    return 'serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window;
  }
  function pushInvitationDismissed(){
    try{return pushDismissed||localStorage.getItem(PUSH_DISMISS_KEY)==='1';}
    catch{return pushDismissed;}
  }
  function rememberPushDismissal(){
    pushDismissed=true;
    try{localStorage.setItem(PUSH_DISMISS_KEY,'1');}catch{}
  }
  function setPushNotice(message=''){
    if(!pushNotice)return;
    pushNotice.textContent=message;
    pushNotice.hidden=!message;
  }
  function closeChatPushPrompt(){
    pushPromptSession=null;
    if(pushPrompt?.open)pushPrompt.close();
  }
  function dismissChatPushPrompt(){
    rememberPushDismissal();closeChatPushPrompt();
  }
  async function getChatPushKey(){
    if(pushPublicKey)return true;
    if(!pushConfigRequest){
      pushConfigRequest=(async()=>{
        const config=await api.getConfig();
        if(!/^[A-Za-z0-9_-]{87}$/.test(config.pushPublicKey||''))return false;
        pushPublicKey=config.pushPublicKey;return true;
      })().catch(()=>false).finally(()=>{pushConfigRequest=null;});
    }
    return pushConfigRequest;
  }
  async function registerChatPush() {
    if(!chatPushSupported()||!pushPublicKey||Notification.permission!=='granted')return false;
    const orders=api.proofs(savedOrders.filter(order=>order.syncState!=='unavailable'));
    if(!orders.length)return false;
    // Include the access proof, not only the number (a number can be reused).
    const orderList=JSON.stringify(orders.map(order=>[order.orderId,order.chatToken]).sort((a,b)=>a[0].localeCompare(b[0])));
    if(orderList===pushSubscribedOrders)return true;
    if(pushRegistration){
      await pushRegistration;
      if(orderList===pushSubscribedOrders)return true;
      return registerChatPush();
    }
    pushRegistration=(async()=>{
      let timer;
      let worker;
      try{
        worker=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>{
          timer=setTimeout(()=>reject(new Error('Service Worker не готов.')),8000);
        })]);
      }finally{clearTimeout(timer);}
      let subscription=await worker.pushManager.getSubscription();
      if(!subscription){
        const binary=atob((pushPublicKey+'=').replace(/-/g,'+').replace(/_/g,'/'));
        subscription=await worker.pushManager.subscribe({userVisibleOnly:true,
          applicationServerKey:Uint8Array.from(binary,char=>char.charCodeAt(0))});
      }
      assertSuccess(await api.post('chat_push_subscribe',{orders,subscription:subscription.toJSON()}));
      pushSubscribedOrders=orderList;
      return true;
    })().finally(()=>{pushRegistration=null;});
    return pushRegistration;
  }
  async function prepareChatPush() {
    if(!savedOrders.length||!chatPushSupported()||Notification.permission==='denied')return false;
    if(!await getChatPushKey())return false;
    if(Notification.permission==='denied')return false;
    if(Notification.permission==='granted')void registerChatPush().catch(()=>{});
    return true;
  }
  function chatPushWelcomeReady(current){
    const owner=getOrder(current.access.orderId);
    return session===current&&owner?.chatToken===current.access.chatToken&&owner.syncState!=='unavailable'&&
      current.active&&current.historyVerified&&!current.receiptPending&&!current.warning&&!current.initialWaiting&&
      !current.busy&&!current.preparingFile&&!current.file&&!input.value.trim()&&!readPendingChat(current.access.orderId)&&
      (!current.pushWelcomeNeedsFirstMessage||current.pushWelcomeAfterSend)&&
      Boolean(current.initialHistory?.length)&&!document.hidden&&visible(chatModal)&&
      !visible($('orderChatAttachmentViewer'))&&chatPushSupported();
  }
  async function maybeShowChatPush(current){
    if(!current||current.pushWelcomeChecked||current.pushWelcomePending||!chatPushWelcomeReady(current))return;
    if(Notification.permission==='denied'||(Notification.permission==='default'&&pushInvitationDismissed())){
      current.pushWelcomeChecked=true;return;
    }
    // Do not steal focus while writing. After confirmed send, the empty
    // composer may be blurred to close the mobile keyboard before the dialog.
    if(document.activeElement===input&&!current.pushWelcomeAfterSend)return;
    current.pushWelcomePending=true;
    try{
      if(!await prepareChatPush())return;
      if(!chatPushWelcomeReady(current))return;
      if(Notification.permission!=='default'||pushInvitationDismissed()){
        current.pushWelcomeChecked=true;return;
      }
      if(!pushPrompt||typeof pushPrompt.showModal!=='function'||pushPrompt.open)return;
      if(document.activeElement===input){
        if(!current.pushWelcomeAfterSend)return;
        input.blur();
      }
      pushPromptSession=current;
      setPushNotice();
      if(pushEnable){pushEnable.disabled=pushPromptBusy;pushEnable.textContent=pushPromptBusy?'Подключаем…':'Включить уведомления';}
      try{pushPrompt.showModal();current.pushWelcomeChecked=true;}catch{pushPromptSession=null;}
    }finally{current.pushWelcomePending=false;}
  }
  async function enableChatPush(fromPrompt=false){
    if(pushPromptBusy||!chatPushSupported()||!pushPublicKey)return;
    const originatingSession=pushPromptSession;
    const showing=()=>fromPrompt&&pushPrompt?.open&&pushPromptSession===originatingSession;
    pushPromptBusy=true;
    if(pushEnable){pushEnable.disabled=true;pushEnable.textContent='Подключаем…';}
    setPushNotice();
    try{
      // Do not await config or network before this call: Safari requires
      // a direct user gesture for the system permission dialog.
      const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
      if(permission==='granted'){
        if(!await registerChatPush())throw new Error('Подписка не подтверждена.');
        rememberPushDismissal();
        if(showing())closeChatPushPrompt();
        showToast('Уведомления подключены');
      }else if(permission==='denied'){
        rememberPushDismissal();
        if(showing())closeChatPushPrompt();
        showToast('Уведомления запрещены в настройках устройства.');
      }else{
        if(showing())setPushNotice('Разрешение не выдано. Можно попробовать ещё раз.');
      }
    }catch{
      const message='Не удалось подключить уведомления. Попробуйте ещё раз.';
      if(showing())setPushNotice(message);else showToast(message);
    }finally{
      pushPromptBusy=false;
      if(pushEnable){pushEnable.disabled=false;pushEnable.textContent='Включить уведомления';}
    }
  }
  pushEnable?.addEventListener('click',()=>void enableChatPush(true));
  pushLater?.addEventListener('click',dismissChatPushPrompt);
  pushPrompt?.addEventListener('cancel',event=>{event.preventDefault();dismissChatPushPrompt();});
  // Prevent the catalogue's custom modal keyboard handling from closing chat.
  // Native dialog retains focus trapping and handles Escape through cancel.
  pushPrompt?.addEventListener('keydown',event=>{
    if(event.key==='Escape'||event.key==='Tab')event.stopPropagation();
  });
  const savedModal=$('savedOrdersModal');
  if(savedModal&&typeof MutationObserver==='function'){
    // Preserve silent registration for already granted permission; never invite from the list.
    new MutationObserver(()=>{if(visible(savedModal)&&chatPushSupported()&&Notification.permission==='granted')void prepareChatPush();})
      .observe(savedModal,{attributes:true,attributeFilter:['style','aria-hidden','hidden']});
  }
  const pushOrderId=typeof window.location==='object'?new URLSearchParams(window.location.search).get('chat'):null;
  if(pushOrderId&&api.proof(getOrder(pushOrderId))){
    const url=new URL(window.location.href);
    url.searchParams.delete('chat');
    window.history.replaceState(null,'',url);
    void openChat(pushOrderId,false);
  }
  bindPanelButton('closeOrderChat',()=>visible($('orderChatAttachmentViewer'))?closeAttachmentViewer():closeChat());
  bindPanelButton('closeOrderChatAttachment',closeAttachmentViewer);
  bindPanelButton('orderChatMaxBack',()=>closeChat());
  $('orderChatMaxContinue').addEventListener('click',()=>{
    if (!session) return;
    session.warning=false;$('orderChatMaxWarning').hidden=true;
    void loadChat(session,'chat_history');
  });

  const dateTime=value=>{
    const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'';
  };
  const chatDate=value=>{
    const date=new Date(value);return Number.isFinite(date.getTime())?date.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):'';
  };
  function cardSnapshot(message,current) {
    const snapshot=message.snapshot;
    return snapshot?.orderId===current.access.orderId && snapshot.seasonId===api.seasonId?snapshot:null;
  }
  function appendOrderCard(container,message,current) {
    const snapshot=cardSnapshot(message,current);
    const card=button('chat-structured-card chat-order-card','',()=>{
      if (session!==current) return;
      const order=getOrder(current.access.orderId);
      if (!order) return;
      closeChat(false);window.returnToOrderChatId_=order.orderId;openSavedOrderCard(order);
    });
    card.disabled=message.provisional===true;
    card.append(element('span','chat-order-title','Заказ '+current.access.orderId));
    if (snapshot) {
      const customer=[snapshot.name,api.receivingCity(snapshot.pickup)].map(value=>String(value||'').trim()).filter(Boolean).join(' · ');
      if (customer) card.append(element('span','chat-order-customer',customer));
      card.append(element('span','chat-order-summary',
        'Сумма: '+money(snapshot.total)+' · Кол-во: '+Number(snapshot.itemCount||0)+' шт.'));
    } else card.append(element('span','chat-order-summary','Данные карточки не подтверждены'));
    const action=element('span','chat-order-action');
    const chevron=element('b','','›');chevron.setAttribute('aria-hidden','true');
    action.append(element('span','','Открыть заказ'),chevron);
    card.append(action,element('small','chat-message-time',dateTime(message.createdAt)));
    container.append(card);
  }
  async function copySbpText(value,host) {
    try {
      if(typeof navigator.clipboard?.writeText==='function'){
        await navigator.clipboard.writeText(value);
        return true;
      }
    } catch { /* На локальном HTTP или при запрете Clipboard API. */ }
    if(typeof document.execCommand!=='function')return false;
    const field=document.createElement('textarea'),previousFocus=document.activeElement;
    field.value=value;
    field.setAttribute('readonly','');
    field.setAttribute('aria-hidden','true');
    Object.assign(field.style,{position:'fixed',left:'0',top:'0',width:'1px',height:'1px',opacity:'0',pointerEvents:'none'});
    host.append(field);
    try {
      field.focus({preventScroll:true});
      field.select();
      field.setSelectionRange?.(0,value.length);
      return document.execCommand('copy')===true;
    } catch { return false; }
    finally { field.remove();previousFocus?.focus?.({preventScroll:true}); }
  }
  function appendPaymentCard(container,message,current) {
    const data=cardSnapshot(message,current), card=element('div','chat-structured-card chat-payment-card');
    card.append(element('span','chat-payment-label',data?.debt>0?'К ОПЛАТЕ':'ОПЛАТА ЗАКАЗА'));
    if (data) {
      card.append(element('strong','',data.debt>0?money(data.debt):'Доплата не требуется'));
      const details=element('div','chat-payment-details');
      const detail=(label,value,note=false)=>{
        if (!value) return;
        const row=element('div','chat-payment-detail'+(note?' note':''));
        row.append(element('span','',label),element('b','',value));details.append(row);
      };
      if (data.configured && data.debt>0) {
        detail('СБП',data.sbpPhone);
        const bankRow=element('div','chat-payment-detail');
        const banks=element('div','chat-payment-banks');
        for(const name of String(data.bank||'').split(/[\r\n,;|▪•·●\uFE0F]+/).map(value=>value.trim()).filter(Boolean)) {
          const item=element('div','chat-payment-bank-item');
          const normalized=name.toUpperCase().replace(/\s+/g,' ').replace(/[–—]/g,'-');
          const logo=['СБЕРБАНК','СБЕР'].includes(normalized)?'./flower/sber.png':
            ['Т-БАНК','Т БАНК','ТИНЬКОФФ'].includes(normalized)?'./flower/tbank.png':'';
          if(logo) {
            const image=element('img','chat-payment-bank-logo');image.src=logo;image.alt='';image.setAttribute('aria-hidden','true');
            item.append(image);
          }
          item.append(element('b','',name));banks.append(item);
        }
        bankRow.append(element('span','','Банк'),banks);details.append(bankRow);
        detail('Получатель',data.recipient);
      }
      if (data.paymentText) detail('Важно',data.paymentText,true);
      card.append(details);
      if (data.configured && data.debt>0 && /^\+7\d{10}$/.test(data.sbpPhone)) {
        const copy=button('chat-copy-phone','Скопировать номер СБП',async()=>{
          const owner=getOrder(current.access.orderId);
          if(session!==current||owner?.chatToken!==current.access.chatToken||owner.syncState==='unavailable')return;
          if(await copySbpText(data.sbpPhone,card)){
            copy.textContent='✓ Скопировано';
            setTimeout(()=>{copy.textContent='Скопировать номер СБП';},1600);
          } else {
            showToast('Скопируйте номер вручную.');
            window.prompt('Скопируйте номер:',data.sbpPhone);
          }
        });
        card.append(copy);
      }
    } else card.append(element('small','','Не получены подтверждённые данные оплаты.'));
    card.append(element('small','chat-message-time',dateTime(message.createdAt)));
    container.append(card);
  }
  const attachmentScope=access=>JSON.stringify([api.seasonId,access.orderId,access.chatToken]);
  const attachmentLoadKey=(access,id,mime,size)=>attachmentScope(access)+'|'+JSON.stringify([id,mime,size]);
  // Локальный ключ: этот URL никогда не запрашивается по сети.
  const attachmentCacheKey=(id,size)=>location.origin+'/__flower_chat_attachment_cache__/'+encodeURIComponent(id)+'?size='+size;
  function attachmentAccessValid(access) {
    const owner=getOrder(access.orderId);
    return !!owner&&owner.chatToken===access.chatToken&&owner.syncState!=='unavailable';
  }
  async function attachmentCacheName(access) {
    try {
      if(!globalThis.caches||!globalThis.crypto?.subtle||!globalThis.location?.origin||
         location.origin==='null')return null;
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(attachmentScope(access)));
      return 'flower-chat-attachments-v1-'+Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
    } catch {return null;}
  }
  function forgetAttachmentCache(access) {
    if(!access?.chatToken)return;
    const prefix=attachmentScope(access)+'|';
    for(const key of attachmentLoads.keys())if(key.startsWith(prefix))attachmentLoads.delete(key);
    void attachmentCacheName(access).then(name=>name&&caches.delete(name)).catch(()=>{});
  }
  function loadAttachment(current,attachment) {
    const access=current.access, id=attachment?.attachmentId, size=Number(attachment?.sizeBytes);
    if(typeof id!=='string'||!id||!allowedFiles.has(attachment.mime)||!Number.isSafeInteger(size)||
       size<1||size>1048576||!attachmentAccessValid(access))return Promise.reject(new Error('Вложение недоступно.'));
    const key=attachmentLoadKey(access,id,attachment.mime,size);
    if(attachmentLoads.has(key))return attachmentLoads.get(key);
    const pending=(async()=>{
      const name=await attachmentCacheName(access);
      let cache=null,cacheKey='';
      if(name)try {
        cache=await caches.open(name);
        cacheKey=attachmentCacheKey(id,size);
        const hit=await cache.match(cacheKey);
        if(hit){
          const blob=await hit.blob();
          if(blob.size===size&&blob.type===attachment.mime&&attachmentAccessValid(access))return blob;
        }
      }catch{cache=null;}
      // Небольшие вложения загружаются последовательно, а повторный рендер
      // использует уже начатый запрос либо готовый Blob.
      const request=attachmentNetwork.catch(()=>{}).then(async()=>{
        if(!attachmentAccessValid(access)||session?.access.chatToken!==access.chatToken||
           session?.access.orderId!==access.orderId)throw new Error('Вложение недоступно.');
        const result=assertSuccess(await api.post('chat_attachment',{...access,attachmentId:id}));
        const file=result.attachment;
        if(!file||file.attachmentId!==id||file.mime!==attachment.mime||Number(file.sizeBytes)!==size||
           typeof file.base64!=='string'||file.base64.length>1400000||!attachmentAccessValid(access))
          throw new Error('Не удалось подтвердить вложение.');
        const bytes=Uint8Array.from(atob(file.base64),char=>char.charCodeAt(0));
        if(bytes.length!==size)throw new Error('Файл загружен не полностью.');
        const blob=new Blob([bytes],{type:file.mime});
        if(cache&&attachmentLoads.get(key)===pending&&attachmentAccessValid(access))
          try{await cache.put(cacheKey,new Response(blob,{headers:{'Content-Type':file.mime}}));}catch{}
        return blob;
      });
      attachmentNetwork=request.catch(()=>{});
      return request;
    })();
    attachmentLoads.set(key,pending);
    void pending.catch(()=>{if(attachmentLoads.get(key)===pending)attachmentLoads.delete(key);});
    return pending;
  }
  function localAttachmentBlob(file) {
    if(!allowedFiles.has(file.mime)||typeof file.base64!=='string'||file.base64.length>1400000)
      throw new Error('Вложение недоступно.');
    const bytes=Uint8Array.from(atob(file.base64),char=>char.charCodeAt(0));
    if(!bytes.length||bytes.length>1048576)throw new Error('Вложение недоступно.');
    return new Blob([bytes],{type:file.mime});
  }
  function rememberSentAttachment(current,message,pending) {
    const file=pending.attachment,confirmed=message.attachment,access=current.access;
    if(!file||!confirmed?.attachmentId||confirmed.mime!==file.mime||!attachmentAccessValid(access))return;
    try {
      const blob=localAttachmentBlob(file);
      if(blob.size!==Number(confirmed.sizeBytes))return;
      const key=attachmentLoadKey(access,confirmed.attachmentId,blob.type,blob.size);
      if(attachmentLoads.has(key))return;
      const ready=Promise.resolve(blob);
      attachmentLoads.set(key,ready);
      const urls=current.attachmentUrls,pendingId='pending_'+pending.clientMessageId;
      if(urls?.has(pendingId)){
        urls.set(confirmed.attachmentId,urls.get(pendingId));
        urls.delete(pendingId);
      }
      void (async()=>{
        const name=await attachmentCacheName(access);
        if(!name||attachmentLoads.get(key)!==ready||!attachmentAccessValid(access))return;
        const cache=await caches.open(name);
        if(attachmentLoads.get(key)===ready&&attachmentAccessValid(access))
          await cache.put(attachmentCacheKey(confirmed.attachmentId,blob.size),
            new Response(blob,{headers:{'Content-Type':blob.type}}));
      })().catch(()=>{});
    } catch { /* История сможет прочитать подтверждённый файл с сервера. */ }
  }
  async function attachmentUrl(current,attachment,localFile) {
    if(session!==current||!attachmentAccessValid(current.access))throw new Error('Вложение недоступно.');
    const urls=current.attachmentUrls||(current.attachmentUrls=new Map());
    const key=attachment.attachmentId;
    if(urls.has(key))return urls.get(key);
    const blob=localFile?localAttachmentBlob(localFile):await loadAttachment(current,attachment);
    if(session!==current||!attachmentAccessValid(current.access))throw new Error('Вложение недоступно.');
    // Удалённое вложение разрешаем по метаданным текущего сообщения.
    if(!urls.has(key))urls.set(key,URL.createObjectURL(blob));
    return urls.get(key);
  }
  function closeAttachmentViewer() {
    attachmentViewerGeneration++;
    const viewer=$('orderChatAttachmentViewer');
    show(viewer,false);
    $('orderChatAttachmentContent').replaceChildren();
    for(const id of ['orderChatAttachmentOpen','orderChatAttachmentDownload']){
      const link=$(id);link.hidden=true;link.removeAttribute('href');
    }
  }
  function releaseAttachmentViews(current) {
    closeAttachmentViewer();
    for(const url of current?.attachmentUrls?.values()||[])URL.revokeObjectURL(url);
    current?.attachmentUrls?.clear();
  }
  async function openAttachment(current,attachment,localFile) {
    if(session!==current||!attachmentAccessValid(current.access))return;
    closeAttachmentViewer();
    const generation=attachmentViewerGeneration;
    const viewer=$('orderChatAttachmentViewer'),content=$('orderChatAttachmentContent');
    const filename=String(attachment.fileName||'Вложение');
    $('orderChatAttachmentTitle').textContent=filename;
    content.append(element('p','chat-attachment-viewer-note','Открываем вложение…'));
    show(viewer,true);
    $('closeOrderChatAttachment').focus?.();
    try{
      const url=await attachmentUrl(current,attachment,localFile);
      if(session!==current||generation!==attachmentViewerGeneration)return;
      if(attachment.mime.startsWith('image/')){
        const image=element('img','chat-attachment-full');image.alt=filename;image.src=url;
        content.replaceChildren(image);
      }else content.replaceChildren(element('div','chat-attachment-document','PDF'),element('p','chat-attachment-viewer-note',filename));
      const open=$('orderChatAttachmentOpen'),download=$('orderChatAttachmentDownload');
      open.href=url;open.hidden=false;
      download.href=url;download.download=filename;download.hidden=false;
    }catch{
      if(session===current&&generation===attachmentViewerGeneration)
        content.replaceChildren(button('flower-order-secondary','Открыть повторно',()=>void openAttachment(current,attachment,localFile)));
    }
  }
  function renderAttachment(current,attachment,localFile) {
    const name=String(attachment.fileName||'Вложение');
    const isImage=attachment.mime?.startsWith('image/');
    const tile=button('chat-attachment-preview','',()=>void openAttachment(current,attachment,localFile));
    tile.setAttribute('aria-label','Открыть '+name);
    const info=element('span','chat-attachment-file-info');
    const icon=element('span','chat-attachment-file-icon',isImage?'Фото':'PDF');
    const caption=element('span','chat-attachment-file-name',name);
    info.append(icon,caption);tile.append(info);
    if(isImage){
      const image=element('img','chat-attachment-image');image.alt=name;image.decoding='async';image.hidden=true;
      tile.append(image);
      image.addEventListener('error',()=>{image.hidden=true;info.hidden=false;});
      void attachmentUrl(current,attachment,localFile).then(url=>{
        if(session!==current)return;
        image.src=url;image.hidden=false;info.hidden=true;
        if(messagesEl.scrollHeight-messagesEl.scrollTop-messagesEl.clientHeight<150)scrollChatToEnd(current);
      }).catch(()=>{});
    }
    return tile;
  }
  function showInitialPreview(current,order) {
    if(current.initialWaiting || current.hasHistory || order.chatActive) return;
    current.initialWaiting=true;
    const revealToken={};
    current.initialRevealToken=revealToken;
    const now=new Date().toISOString();
    const base={orderId:order.orderId,seasonId:api.seasonId,sender:'client',createdAt:now,provisional:true};
    current.previewRows=[
      {...base,messageId:'preview_text',type:'text',text:'Здравствуйте! Направляю заказ черенков цветов для подтверждения и оплаты. 🌷'},
      {...base,messageId:'preview_order',type:'order_card',snapshot:{...order,itemCount:order.totalItems}},
    ];
    renderHistory(current,current.previewRows,true);
    // Ответ и реквизиты показываются с задержкой. Управление зависит
    // от подтверждённой активации, независимо от этой анимации.
    configureComposer(current);
    current.hasHistory=false;
    $('orderChatLoading').hidden=true;
    setTimeout(()=>{
      if(session!==current||current.initialRevealToken!==revealToken)return;
      current.initialWaiting=false;
      if(current.initialHistory)renderHistory(current,current.initialHistory);
      configureComposer(current);
      queueChatDrain(current,0);
      void markChatRead(current);
      void maybeShowChatPush(current);
    },SELLER_DELAY);
  }
  function renderHistory(current,messages,preview=false) {
    let rows=validatedChatRows(messages,current.access);
    if(!preview) {
      current.initialHistory=rows;
      if(current.initialWaiting)rows=rows.filter(message=>!(message.sender==='seller'&&message.messageId.startsWith('start_')));
    }
    const waiting=preview||current.initialWaiting===true;
    {
      for(const pending of readPendingChats(current.access.orderId)){
        if(pending.invalid)continue;
        const confirmed=rows.find(message=>message.sender==='client'&&message.clientMessageId===pending.clientMessageId);
        if(confirmed){
          rememberSentAttachment(current,confirmed,pending);
          removePendingChat(current.access.orderId,pending.clientMessageId);
        }else{
          const messageId='pending_'+pending.clientMessageId,file=pending.attachment;
          rows=[...rows,{sender:'client',type:file?'attachment':'text',text:pending.text,
            messageId,createdAt:pending.createdAt||current.pendingAt||new Date().toISOString(),
            attachment:file?{attachmentId:messageId,mime:file.mime,fileName:file.fileName}:null,
            localFile:file,pendingDelivery:'…'}];
        }
      }
    }
    const keys=rows.map(row=>JSON.stringify([row.messageId,row.sender,row.type,row.text,row.createdAt,
      row.provisional,row.pendingDelivery,row.snapshot,row.attachment]));
    const previous=current.renderedChat;
    let prefix=0;
    if(previous&&previous.waiting===waiting&&messagesEl.children.length===previous.childCount) {
      while(prefix<keys.length&&keys[prefix]===previous.entries[prefix]?.key)prefix++;
      if(prefix===keys.length&&prefix===previous.entries.length)return;
      if(waiting)prefix=0;
    }
    const stick=!current.hasHistory || messagesEl.scrollHeight-messagesEl.scrollTop-messagesEl.clientHeight<120;
    const position=messagesEl.scrollTop;
    const entries=prefix?previous.entries.slice(0,prefix):[];
    const last=entries[prefix-1];
    let previousDay=last?.day||'',childCount=last?.childCount||0;
    // Keep the existing bubbles, buttons and date dividers in place when
    // a message is appended or only the most recent optimistic row changes.
    if(!prefix)messagesEl.replaceChildren();
    else for(let count=previous.childCount;count>childCount;count--)messagesEl.removeChild(messagesEl.lastElementChild);
    for (let index=prefix;index<rows.length;index++) {
      const message=rows[index];
      const day=chatDate(message.createdAt);
      if (day && day!==previousDay) {
        messagesEl.append(element('div','chat-date-divider',day));previousDay=day;childCount++;
      }
      const sender=['client','seller','system'].includes(message.sender)?message.sender:'system';
      const row=element('div','chat-message '+sender);
      if (message.type==='order_card') appendOrderCard(row,message,current);
      else if(message.type==='payment_card') appendPaymentCard(row,message,current);
      else {
        const bubble=element('div','chat-message-bubble');
        if (sender==='seller') bubble.append(element('strong','chat-role-label','Продавец'));
        if(message.text) bubble.append(element('span','',message.text));
        if(message.attachment) bubble.append(renderAttachment(current,message.attachment,message.localFile));
        bubble.append(element('small','chat-message-time',message.pendingDelivery||dateTime(message.createdAt)));
        row.append(bubble);
      }
      messagesEl.append(row);
      entries.push({key:keys[index],day:previousDay,childCount:++childCount});
    }
    if(waiting) {
      const dots=element('div','chat-initial-dots order-chat-loading');
      dots.setAttribute('role','status');
      dots.setAttribute('aria-label',preview?'Отправляем заказ':'Ожидаем ответ');
      for(let i=0;i<3;i++) {
        const dot=element('span','','●');dot.setAttribute('aria-hidden','true');dots.append(dot);
      }
      messagesEl.append(dots);childCount++;
    }
    current.hasHistory=true;current.renderedChat={entries,waiting,childCount};
    if(stick)scrollChatToEnd(current);
    else messagesEl.scrollTop=position;
  }
  async function markChatRead(current) {
    if(session!==current||!current.active||current.initialWaiting||!current.unread||document.hidden||current.markingRead)return;
    current.markingRead=true;
    const owner=getOrder(current.access.orderId);
    if(owner)rememberRead(owner);
    try {
      const read=assertSuccess(await api.post('chat_read',current.access));
      if(read.orderId!==current.access.orderId)throw new Error('Не подтверждено чтение.');
      current.unread=0;
      const latest=getOrder(current.access.orderId),through=time(read.clientReadAt);
      if(latest?.chatToken===current.access.chatToken&&through){
        const state=chatFacts(latest);
        state.readAt=Math.max(state.readAt,through);
        const newer=[...state.rows.values()].some(row=>row.sender!=='client'&&time(row.createdAt)>through&&!row.readByClient);
        if(!newer&&time(latest.lastIncomingAt??latest.lastAt)<=through){
          try{replaceOnlineSavedOrders(savedOrders.map(order=>order===latest?{...order,unread:0,unreadTechnical:false}:order));}catch{}
        }else current.unread=1;
      }else if(!through)void refreshSummaries(new Set([current.access.orderId])); // old server compatibility
    } catch { /* Не помечаем непрочитанное без ответа сервера. */ }
    finally { current.markingRead=false; }
  }
  async function acceptHistory(current,result) {
    belongs(result,current.access);
    if(current.receiptPending&&current.addonReceipt&&
       (result.addonDelivered!==true||result.addonRequestId!==current.addonReceipt.requestId))return;
    if(!['full','delta'].includes(result.messagesMode))throw new Error('Не получена история.');
    if (session!==current) return;
    const owner=getOrder(current.access.orderId);
    if (!owner||owner.chatToken!==current.access.chatToken||owner.syncState==='unavailable')return;
    const serverRows=validatedChatRows(result.messages,current.access);
    if(result.messagesMode==='delta'){
      const cached=readCachedChat(current.access);
      if(!cached?.active||!result._historyBase||!cached.messages.some(row=>row.messageId===result._historyBase))
        throw Object.assign(new Error('Не удалось объединить историю.'),{code:'NETWORK_ERROR'});
    }
    // Older servers omit historyCursor. Derive it only from the authoritative
    // response, never from merged realtime messages.
    result={...result,_serverRows:serverRows,historyCursor:typeof result.historyCursor==='string'
      ?result.historyCursor:serverRows.at(-1)?.messageId||result._historyBase||''};
    if(result.message){
      const sent=validatedChatRows([result.message],current.access);
      result.messages=window.FlowerPocketBase.mergeMessages(serverRows,sent);
    }
    if(result.summary.isActive===true&&window.FlowerPocketBase){
      const cached=readCachedChat(current.access),state=chatFacts(owner);
      // A history request started before the SSE event must not erase the
      // message already delivered to the screen.
      result={...result,messages:window.FlowerPocketBase.mergeMessages(
        window.FlowerPocketBase.mergeMessages(cached?.active?cached.messages:[],result.messages),[...state.rows.values()])};
    }else if(result.summary.isActive!==true)realtimeChats.delete(current.access.orderId);
    updateOrder(current.access,result);
    const confirmedWatch=healthyChatWatch(current.access);
    if(confirmedWatch&&!summaryDirty.has(current.access.orderId))confirmedWatch.summaryKnown=true;
    if(session!==current)return;
    current.active=result.summary.isActive===true;
    current.historyVerified=true;
    current.pollFailures=0;
    current.canCompose=current.active||!current.receiptPending;
    // Old cached read flags are not a reason to mark the whole chat again.
    current.unread=Math.max(Number(result.summary.unread)||0,Number(summaryView(getOrder(current.access.orderId)).unread)||0);
    if(current.active&&!current.initialWaiting&&!document.hidden)rememberRead(getOrder(current.access.orderId));
    renderHistory(current,result.messages);
    saveConfirmedHistory(current.access,result);
    refreshAttachmentHint(current);
    pullPendingRealtimeText(current);
    const order=getOrder(current.access.orderId);
    updateChatHeader(order);
    if (!current.active&&current.receiptPending) {
      showChatError('Переписка ещё не начата.',()=>void loadChat(current,'chat_activate'));
    } else {
      if (current.receiptPending) {
        // Только подтверждённая история активного чата завершает отправку.
        // При потере ответа итоговая карточка остаётся для безопасного повтора.
        current.receiptPending=false;
        finishReceipt();
      }
      const pending=readPendingChat(current.access.orderId);
      showChatError('');
      configureComposer(current);
      if(pending&&!pending.invalid)queueChatDrain(current,0);
      if(current.active)void maybeShowChatPush(current);
      else closeChatPushPrompt();
      await markChatRead(current);
    }
  }
  async function loadChat(current,action=current.receiptPending?'chat_activate':'chat_history') {
    if (session!==current||current.loading||current.busy||current.warning||document.hidden) return;
    const owner=getOrder(current.access.orderId);
    if(!owner||owner.chatToken!==current.access.chatToken||owner.syncState==='unavailable')return;
    stopChatPolling();
    current.loading=true;
    const epoch=current.historyEpoch;
    const syncWatch=healthyChatWatch(current.access),syncGeneration=syncWatch?.generation;
    if (!current.hasHistory) $('orderChatLoading').hidden=false;
    configureComposer(current);
    const before=getOrder(current.access.orderId);
    if(action==='chat_activate'&&current.receiptPending&&before&&!current.addonReceipt)showInitialPreview(current,before);
    try {
      const {base,body}=historyPayload(current.access);
      const payload=action==='chat_activate'&&current.receiptPending&&current.addonReceipt
        ? {...body,addonReceipt:current.addonReceipt} : body;
      const result=action==='chat_history'?await fetchChatHistory(current.access):
        {...await api.post(action,payload),_historyBase:base};
      if(session!==current||current.historyEpoch!==epoch)return;
      if(current.receiptPending&&current.addonReceipt){
        assertSuccess(result);
        if(result.addonDelivered!==true||result.addonRequestId!==current.addonReceipt.requestId){
          showChatError('Дозаказ сохранён, но отправка в чат не подтверждена. Повторите отправку в чат.',()=>void loadChat(current,'chat_activate'));
          return;
        }
      }
      await acceptHistory(current,result);
      if(session===current&&current.historyEpoch===epoch&&current.historyVerified&&
         syncWatch&&healthyChatWatch(current.access)===syncWatch&&syncWatch.generation===syncGeneration&&
         !realtimeDirty.has(current.access.orderId))syncWatch.synced=true;
    } catch (error) {
      if (session===current&&current.historyEpoch===epoch) {
        if(error?.code==='ORDER_NOT_FOUND') {
          // Запоздалый ответ не стирает карточку и переписку, если после
          // начала запроса уже пришёл более свежий подтверждённый снимок.
          if(!forgetConfirmedDeletedOrder(before))void refreshSummaries();
          return;
        }
        if(error?.code==='CHAT_ACCESS_DENIED'){
          rejectChatAccess(current,before);
          return;
        }
        const prior=getOrder(current.access.orderId);
        const temporary=api.isTemporaryReadFailure(error)||error?.code==='FLOWER_ORDER_API';
        if(current.receiptPending&&action==='chat_activate'&&temporary&&
           prior?.chatToken===current.access.chatToken&&prior.syncState!=='unavailable'){
          // The user already chose the internal chat explicitly. Keep the
          // receipt until confirmed; retry the same idempotent activation.
          current.pollFailures++;
          current.waitingForHistory=!current.hasHistory;
          showChatError('');
          return;
        }
        if(action==='chat_history'&&!current.receiptPending&&temporary&&
           prior?.chatToken===current.access.chatToken&&prior.syncState!=='unavailable') {
          // Временная ошибка фонового чтения — не отмена доступа и не
          // новое состояние заказа. Успешный ответ или отправка сбросят счётчик.
          current.pollFailures++;
          current.active=prior.chatActive===true;
          current.canCompose=true;
          current.waitingForHistory=!current.hasHistory;
          if(!readPendingChat(current.access.orderId))showChatError('');
          return;
        }
        current.pollFailures++;
        current.active=false;
        current.canCompose=false;
        current.historyVerified=false;
        if(!current.hasHistory) {
          messagesEl.replaceChildren();current.renderedChat=null;
          current.initialWaiting=false;current.initialHistory=null;current.initialRevealToken=null;
        }
        if (!temporary&&prior===before && prior?.chatToken===current.access.chatToken) {
          try {replaceOnlineSavedOrders(savedOrders.map(order=>order===prior?
            {...order,syncState:'stale'}:order));} catch { /* Оставляем ключ. */ }
        }
        updateChatHeader(getOrder(current.access.orderId));
        showChatError(errorText(error),()=>void loadChat(current,action));
      }
    } finally {
      current.loading=false;
      if(session===current){$('orderChatLoading').hidden=!current.waitingForHistory||current.hasHistory;configureComposer(current);scheduleChatPolling(current);}
    }
  }
  attachButton.addEventListener('click',()=>{if(!fileInput.disabled)fileInput.click();});
  fileInput.addEventListener('change',async()=>{
    const current=session,file=fileInput.files?.[0];
    if (!current || !file) return;
    if (!current.canCompose||current.warning||current.receiptPending||!allowedFiles.has(file.type)||!file.size||
        (file.type==='application/pdf'&&file.size>ATTACHMENT_FILE_MAX)) {
      clearFile(current);configureComposer(current);showChatError('Выберите JPEG, PNG, WebP или PDF. Максимум 1 МБ на файл.');return;
    }
    const generation=(current.fileGeneration||0)+1;
    current.fileGeneration=generation;current.file=null;current.preparingFile=true;
    $('orderChatFileName').textContent=file.name;$('orderChatFilePreview').hidden=false;
    showChatError('');configureComposer(current);
    try {
      const prepared=await encodeFile(file);
      if(session===current&&current.fileGeneration===generation)current.file=prepared;
    } catch (error) {
      if(session===current&&current.fileGeneration===generation){clearFile(current);showChatError(errorText(error));}
    } finally {
      if(session===current){
        if(current.fileGeneration===generation)current.preparingFile=false;
        configureComposer(current);
      }
    }
  });
  $('removeOrderChatFile').addEventListener('click',()=>{if(session){clearFile(session);configureComposer(session);}});
  async function encodeFile(file) {
    const limit=ATTACHMENT_FILE_MAX;
    let blob=file,name=file.name;
    if(file.type!=='application/pdf'&&file.size>limit){
      let decoded,close=()=>{};
      try{
        try{decoded=await createImageBitmap(file,{imageOrientation:'from-image'});close=()=>decoded.close?.();}
        catch{
          const url=URL.createObjectURL(file);close=()=>URL.revokeObjectURL(url);
          decoded=new Image();await new Promise((resolve,reject)=>{decoded.onload=resolve;decoded.onerror=reject;decoded.src=url;});
        }
        let w=decoded.width||decoded.naturalWidth,h=decoded.height||decoded.naturalHeight;
        const ratio=Math.min(1,1600/Math.max(w,h));w=Math.max(1,Math.round(w*ratio));h=Math.max(1,Math.round(h*ratio));
        const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
        if(!ctx)throw Error('Не удалось подготовить фото.');
        let quality=.84;blob=null;
        for(let i=0;i<10;i++){
          canvas.width=w;canvas.height=h;ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);ctx.drawImage(decoded,0,0,w,h);
          blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));
          if(blob&&blob.type==='image/webp'&&blob.size<=Math.min(limit,350*1024))break;
          if(quality>.54)quality-=.08;else{w=Math.max(1,Math.round(w*.84));h=Math.max(1,Math.round(h*.84));}
        }
        if(blob?.type!=='image/webp')throw Error('Браузер не поддерживает сжатие фото в WebP.');
        name=(file.name||'Изображение').replace(/\.[^.]+$/,'')+'.webp';
      }finally{close();}
    }
    if(!blob||blob.size>limit)throw Error('Размер файла превышает 1 МБ.');
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return {mime:blob.type,fileName:name,base64:btoa(binary)};
  }
  function queueChatDrain(current,delay){
    const id=current.access.orderId,worker=chatOutbox.get(id);
    if(!current.canCompose||current.receiptPending||current.warning||worker?.busy||worker?.drainTimer||
       getOrder(id)?.chatToken!==current.access.chatToken||!readPendingChat(id))return;
    chatOutbox.set(id,current);
    if(document.hidden)return;
    current.drainTimer=setTimeout(()=>{current.drainTimer=null;void drainChat(current);},delay);
  }
  async function drainChat(current){
    const id=current.access.orderId,worker=chatOutbox.get(id);
    if(document.hidden||!current.canCompose||current.receiptPending||current.busy||current.warning||
       (worker!==current&&(worker?.busy||worker?.drainTimer)))return;
    const before=getOrder(id);
    if(!before||before.chatToken!==current.access.chatToken||before.syncState==='unavailable'){
      if(worker===current)chatOutbox.delete(id);
      return;
    }
    const pending=readPendingChat(id);
    if(!pending||pending.invalid){if(worker===current)chatOutbox.delete(id);return;}
    // С момента отправки поздний ответ более раннего чтения не может
    // перезаписать историю, подтверждённую отправкой сообщения.
    current.historyEpoch++;
    if(current.drainTimer){clearTimeout(current.drainTimer);current.drainTimer=null;}
    chatOutbox.set(id,current);
    if(session===current){stopChatPolling();showChatError('');}
    current.lastActivityAt=Date.now();
    current.busy=true;configureComposer(current);
    const attempt=(current.sendAttempt||0)+1;current.sendAttempt=attempt;
    let retryDelay=0,permanent=false;
    try {
      current.inFlightMessageId=pending.clientMessageId;current.pendingAt=new Date().toISOString();
      if(session===current)renderHistory(current,current.initialHistory||[]);
      const watch=realtimeWatches.get(id);
      if(!pending.attachment&&current.active&&watch?.role==='chat'&&
         watch.access.chatToken===current.access.chatToken&&watch.stop.sendText){
        const fast=await watch.stop.sendText(id,pending.clientMessageId,pending.text);
        const message=fast?.message;
        if(fast?.success===true&&message?.orderId===id&&message.seasonId===api.seasonId&&
           message.sender==='client'&&message.type==='text'&&message.clientMessageId===pending.clientMessageId){
          // PocketBase's committed queue is the safety net if this tab closes.
          // Archive immediately using the same immutable clientMessageId,
          // without making the composer or next message wait for Google.
          const owner=getOrder(id);
          if(owner?.chatToken===current.access.chatToken&&owner.syncState!=='unavailable')
            void api.post('chat_send',{...pending,...current.access,historyResponse:'receipt'}).catch(()=>{});
          if(current.sendAttempt!==attempt)return;
          removePendingChat(id,pending.clientMessageId);
          current.retryDelay=0;current.pushWelcomeAfterSend=true;
          if(!applyRealtimeMessage(id,textEvent(message))&&current.historyVerified){
            const rows=window.FlowerPocketBase.mergeMessages(current.initialHistory||[],[message]);
            current.initialHistory=rows;
            saveConfirmedHistory(current.access,{summary:{isActive:true},messages:rows});
          }
          return;
        }
      }
      const {base,body}=historyPayload(current.access);
      const result=belongs({...await api.post('chat_send',{...pending,...body}),_historyBase:base},current.access);
      if(current.sendAttempt!==attempt)return;
      if (result.message?.orderId!==current.access.orderId||result.message.clientMessageId!==pending.clientMessageId)
        throw new Error('Не получено подтверждение отправки.');
      rememberSentAttachment(current,result.message,pending);
      removePendingChat(current.access.orderId,pending.clientMessageId);
      current.retryDelay=0;
      if (session===current) {
        if(result.summary.isActive===true)current.pushWelcomeAfterSend=true;
        await acceptHistory(current,result);
      } else {
        updateOrder(current.access,result);
        const serverRows=validatedChatRows(result.messages,current.access);
        saveConfirmedHistory(current.access,{...result,_serverRows:serverRows,
          historyCursor:typeof result.historyCursor==='string'?result.historyCursor:serverRows.at(-1)?.messageId||base||'',
          messages:window.FlowerPocketBase.mergeMessages(serverRows,[result.message])});
        if(session?.access.orderId===id&&session.access.chatToken===current.access.chatToken)realtimeSignal(id);
      }
    } catch (error) {
      if(current.sendAttempt!==attempt)return;
      if(error?.code==='ORDER_NOT_FOUND'&&forgetConfirmedDeletedOrder(before)){permanent=true;return;}
      if(error?.code==='CHAT_ACCESS_DENIED'){permanent=true;rejectChatAccess(current,before);return;}
      if(['FILE_TOO_LARGE','FILE_TYPE_NOT_SUPPORTED','ATTACHMENT_LIMIT','ATTACHMENTS_DISABLED','MESSAGE_CONFLICT'].includes(error?.code)){
        permanent=true;
        if(session===current){
          showChatError(errorText(error),()=>{
            // Explicitly remove the definitively rejected file so a replacement can be chosen.
            // Preserve any unsent text; do not silently discard the outbox.
            if(session!==current)return;
            const rejected=readPendingChats(id).find(row=>row.clientMessageId===pending.clientMessageId);
            if(!rejected)return;
            if(rejected.text&&input.value.trim()){
              showChatError('Сначала сохраните набранный текст, затем повторите исправление.');return;
            }
            removePendingChat(id,pending.clientMessageId);
            if(rejected.text)input.value=rejected.text;
            renderHistory(current,current.initialHistory||[]);configureComposer(current);
            showChatError('Выберите файл заново или отправьте текст.');queueChatDrain(current,0);
          });
        }
        return;
      }
      retryDelay=current.retryDelay=Math.min(30000,Math.max(3000,(current.retryDelay||1500)*2));
    } finally {
      if(current.sendAttempt===attempt){
        current.inFlightMessageId=null;current.busy=false;
        if(chatOutbox.get(id)===current)chatOutbox.delete(id);
        if(session===current){
          if(current.historyVerified&&getOrder(current.access.orderId)?.syncState!=='unavailable')renderHistory(current,current.initialHistory||[]);
          configureComposer(current);scheduleChatPolling(current);
          void maybeShowChatPush(current);
        }
        const next=session?.access.orderId===id&&session.access.chatToken===current.access.chatToken?session:current;
        if(!permanent)queueChatDrain(next,retryDelay);
      }
    }
  }
  composer.addEventListener('submit',async event=>{
    event.preventDefault();
    const current=session;
    if(!current?.canCompose||current.receiptPending||current.warning)return;
    const text=input.value.trim(),file=current.file;
    if(current.preparingFile&&!text)return;
    if(!text&&!file){await drainChat(current);return;}
    if(readPendingChat(current.access.orderId)?.invalid)return;
    try{
      const pending={clientMessageId:api.requestId(),text,createdAt:new Date().toISOString()};
      if(file)pending.attachment=file;
      if(session!==current)return;
      writePendingChats(current.access.orderId,[...readPendingChats(current.access.orderId),pending]);
      input.value='';
      if(!current.preparingFile)clearFile(current);
      if(current.receiptPending&&!current.historyVerified&&current.previewRows)renderHistory(current,current.previewRows,true);
      else renderHistory(current,current.initialHistory||[]);
    }catch(error){if(session===current)showChatError(errorText(error));}
    finally{if(session===current)configureComposer(current);}
    await drainChat(current);
  });
  messagesEl.addEventListener('pointerdown',noteChatActivity,{passive:true});
  composer.addEventListener('pointerdown',noteChatActivity,{passive:true});
  input.addEventListener('input',()=>{
    noteChatActivity();
    if(session?.preparingFile)configureComposer(session);
  });
  input.addEventListener('blur',()=>{if(session)void maybeShowChatPush(session);});
  function resume() {
    syncRealtimeWatches();
    if (document.hidden) {
      stopChatPolling();clearTimeout(realtimeTimer);realtimeTimer=null;realtimeDirty.clear();summaryDirty.clear();
      // iOS may suspend SSE in the background without delivering onState(false).
      for(const watch of realtimeWatches.values()){watch.synced=false;watch.summaryKnown=false;watch.pendingTextsPulled=false;}
      return;
    }
    const current=session&&!session.warning?session:null;
    if(current){
      const watch=healthyChatWatch(current.access);
      if(watch){watch.synced=false;watch.pendingTextsPulled=false;}
      realtimeDirty.delete(current.access.orderId);
      pullPendingRealtimeText(current);
      // If a write/read is already in flight, let the existing dirty-signal path reconcile afterwards.
      if(current.loading||current.busy)realtimeSignal(current.access.orderId);
      else void loadChat(current);
      queueChatDrain(current,0);
    }
    const others=new Set(savedOrders.filter(order=>order.orderId!==current?.access.orderId).map(order=>order.orderId));
    if(others.size)void refreshSummaries(others);
    for(const waiting of chatOutbox.values())queueChatDrain(waiting,0);
  }
  document.addEventListener('visibilitychange',resume);
  window.addEventListener('online',resume);
  window.addEventListener('storage',event=>{
    if(event.key===SAVED_ORDERS_KEY) {
      savedOrders=loadSavedOrders();renderSavedOrdersSummary();window.onFlowerOrdersUpdated_();
      if(session&&getOrder(session.access.orderId)?.chatToken!==session.access.chatToken)closeChat();
      // Обычный интервал подтвердит состояние. Не запускаем циклический
      // опрос между двумя вкладками в ответ на каждую запись localStorage.
    } else if(event.key===PENDING_ORDER_REQUEST_KEY) {renderSavedOrdersSummary();updateTools();}
  });
  setInterval(()=>{
    if(document.hidden||Date.now()<summaryFallbackAfter)return;
    const ids=new Set(savedOrders.filter(order=>{
      const watch=realtimeWatches.get(order.orderId),active=session?.access.orderId===order.orderId&&!session.warning;
      return (!watch?.ready&&!active)||(watch?.ready&&watch.summaryKnown===false&&(!active||watch.synced));
    }).map(order=>order.orderId));
    if(ids.size)void refreshSummaries(ids);
  },30000);
  updateTools();renderSavedOrdersSummary();void refreshSummaries();syncRealtimeWatches();
})();
;

/* ========== 12. flower-experience.js ========== */
/* Flower catalog UI: reuse the catalog's existing data and cart update path. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  function initLoaderGlassDock() {
    const screen = $('loadingScreen');
    if (!screen || typeof MutationObserver !== 'function') return;

    // Наблюдаем только визуальный момент уже существующего перелёта.
    // Не меняем ни загрузку товаров/фото, ни время анимации тюльпана.
    const dock = () => {
      if (!screen.isConnected) { observer.disconnect(); return; }
      if (!screen.classList.contains('is-finishing')) return;
      observer.disconnect();
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
      const header = document.querySelector('.header');
      const rect = header?.getBoundingClientRect();
      if (!rect || !(rect.width > 0 && rect.height > 0)) return;
      const origin = screen.getBoundingClientRect();
      const geometry = {
        left: rect.left - origin.left, top: rect.top - origin.top,
        width: rect.width, height: rect.height,
      };
      for (const [name, value] of Object.entries(geometry)) {
        screen.style.setProperty('--flower-loader-dock-' + name, value + 'px');
      }
      screen.style.setProperty('--flower-loader-dock-radius', getComputedStyle(header).borderRadius || 'var(--radius-panel)');
    };
    const observer = new MutationObserver(dock);
    observer.observe(screen, {attributes: true, attributeFilter: ['class']});
    if (screen.parentElement) observer.observe(screen.parentElement, {childList: true});
    dock();
  }
  initLoaderGlassDock();

  const mainButton = $('openCartBtn');
  const mainCount = $('cartCount'), mainPrice = $('cartPrice');
  const mini = $('flowerMiniCart'), miniButton = $('flowerMiniCartButton');
  const miniCount = $('flowerMiniCount'), miniPrice = $('flowerMiniPrice');
  const categoryMenu = $('flowerCategoryMenu'), categoryToggle = $('flowerCategoryToggle');
  const categoryName = $('flowerCategoryName');
  const categoryLabel = $('flowerCategoryLabel');
  const numbersById = new Map();
  const decoratedProductCards = new WeakSet();
  let numberedProducts = null;
  if (!mainButton || !mini) return;

  function syncMiniCart() {
    miniCount.textContent = mainCount.textContent.trim();
    miniPrice.textContent = mainPrice.textContent.trim();
    miniButton.setAttribute('aria-label', 'Корзина: ' + miniCount.textContent + ', ' + miniPrice.textContent);
  }
  function updateMiniCartVisibility() {
    const rect = mainButton.getBoundingClientRect();
    const center = rect.top + rect.height / 2;
    const mainVisible = rect.width > 0 && center >= 0 && center <= window.innerHeight;
    mini.hidden = mainVisible;
    document.body.classList.toggle('flower-mini-cart-visible', !mainVisible);
  }
  function initMiniCart() {
    miniButton.addEventListener('click', () => openCartFrom(miniButton));
    const totalsObserver = new MutationObserver(syncMiniCart);
    for (const node of [mainCount, mainPrice]) totalsObserver.observe(node, {childList: true, characterData: true, subtree: true});
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(updateMiniCartVisibility, {threshold: [0, .5, 1]}).observe(mainButton);
    } else {
      window.addEventListener('scroll', updateMiniCartVisibility, {passive: true});
    }
    window.addEventListener('resize', updateMiniCartVisibility);
    syncMiniCart();
    updateMiniCartVisibility();
  }

  function initCartClear() {
    const button = $('clearCartBtn'), dialog = $('clearCartDialog');
    const canClear = () => {
      if (getTopVisibleDialog() !== cartModal || cartBox.classList.contains('modal-hide') || !cart.length) return false;
      if (orderSending || readPendingOrderRequest()) {
        showToast('Дождитесь подтверждения текущего заказа');
        return false;
      }
      return true;
    };
    const sync = () => {
      button.hidden = !cart.length;
      if (dialog.open && (button.hidden || !isDialogVisible(cartModal))) dialog.close();
    };
    const observer = new MutationObserver(sync);
    observer.observe($('cartItems'), {childList: true});
    observer.observe(cartModal, {attributes: true, attributeFilter: ['style']});
    sync();

    button.addEventListener('click', () => {
      window.FlowerUI.afterPanelPress(button, () => {
        if (!dialog.open && canClear()) dialog.showModal();
      });
    });
    dialog.addEventListener('keydown', event => {
      if (event.key === 'Escape' || event.key === 'Tab') event.stopPropagation();
    });
    $('clearCartNo').addEventListener('click', () =>
      window.FlowerUI.afterPanelPress($('clearCartNo'), () => { if (dialog.open) dialog.close(); }));
    $('clearCartYes').addEventListener('click', () => {
      if (!dialog.open) return;
      dialog.close();
      if (!canClear()) return;
      cart = [];
      rejectedOrderItems = [];
      if (cartRemovalNotices.length) $('dismissCartRemovalNotice').click();
      updateCart();
      $('cartBackBtn').focus({preventScroll: true});
      showToast('Корзина очищена');
    });
  }

  function syncCategorySelection() {
    categoryName.textContent = categoryLabel.textContent.trim() || 'Все цветы';
    categoryToggle.setAttribute('aria-label', 'Выбрать раздел. ' + categoryName.textContent);
  }
  function closeCategoryMenu(restoreFocus = false) {
    categoryMenu.open = false;
    categoryToggle.setAttribute('aria-expanded', 'false');
    if (restoreFocus) categoryToggle.focus({preventScroll: true});
  }
  function initCategoryMenu() {
    const panel = categoryMenu.querySelector('.flower-category-panel');
    const hint = document.createElement('button');
    hint.type = 'button';
    hint.className = 'flower-category-scroll-hint';
    hint.textContent = 'Ещё ↓';
    hint.setAttribute('aria-label', 'Прокрутить список к следующим категориям');
    hint.disabled = true;
    hint.setAttribute('aria-hidden', 'true');
    // Scoped styles: no separate CSS file needs to be replaced.
    const hintStyles = document.createElement('style');
    hintStyles.textContent = `
      .flower-category-panel .flower-category-scroll-hint {
        position: sticky;
        bottom: -4px;
        z-index: 2;
        display: block;
        width: 100%;
        box-sizing: border-box;
        margin: 0;
        padding: 10px 0 8px;
        text-align: center;
        font: inherit;
        font-size: 14px;
        letter-spacing: 0.5px;
        font-weight: 700;
        color: #40553a;
        background: rgba(215, 225, 205, 0.85);
        -webkit-backdrop-filter: blur(20px) saturate(180%);
        backdrop-filter: blur(20px) saturate(180%);
        border: 1px solid rgba(100, 125, 80, 0.12);
        border-radius: 12px;
        cursor: pointer;
        touch-action: manipulation;
        pointer-events: auto;
        transition: opacity 0.2s ease, transform 0.15s ease;
      }
      .flower-category-panel .flower-category-scroll-hint:active:not(:disabled) {
        transform: scale(0.97);
      }
      .flower-category-panel .flower-category-scroll-hint:focus-visible {
        outline: 2px solid #40553a;
        outline-offset: -3px;
      }
      .flower-category-panel .flower-category-scroll-hint:disabled {
        opacity: 0;
        pointer-events: none;
        cursor: default;
      }
      @media (prefers-reduced-motion: reduce) {
        .flower-category-panel .flower-category-scroll-hint {
          transition: none;
        }
      }
    `;
    document.head.appendChild(hintStyles);
    panel.appendChild(hint);

    const updateScrollHint = () => {
      const hasMore = categoryMenu.open &&
        panel.scrollHeight - panel.scrollTop - panel.clientHeight > 5;
      hint.disabled = !hasMore;
      hint.setAttribute('aria-hidden', String(!hasMore));
    };
    const updatePanelHeight = () => {
      if (!categoryMenu.open) return;
      const top = categoryToggle.getBoundingClientRect().bottom + 8;
      const available = window.innerHeight - top - (mini.hidden ? 16 : 90);
      panel.style.maxHeight = Math.max(0, Math.min(520, available)) + 'px';
      requestAnimationFrame(updateScrollHint);
    };
    hint.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (hint.disabled) return;
      panel.scrollBy({
        top: Math.max(1, Math.floor(panel.clientHeight * 0.8)),
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'auto' : 'smooth',
      });
    });
    panel.addEventListener('scroll', updateScrollHint, { passive: true });
    window.addEventListener('resize', updatePanelHeight);
    const categoryList = $('flowerCategories');
    if (categoryList) {
      new MutationObserver(() => requestAnimationFrame(updateScrollHint))
        .observe(categoryList, {childList: true, subtree: true});
    }
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(updateScrollHint);
      observer.observe(panel);
      if (categoryList) observer.observe(categoryList);
    }
    new MutationObserver(syncCategorySelection).observe(categoryLabel, {childList: true, characterData: true, subtree: true});
    categoryToggle.addEventListener('click', event => {
      event.preventDefault();
      window.FlowerUI.afterPanelPress(categoryToggle, () => {
        categoryMenu.open = !categoryMenu.open;
        categoryToggle.setAttribute('aria-expanded', String(categoryMenu.open));
      });
    });
    categoryMenu.addEventListener('toggle', () => {
      categoryToggle.setAttribute('aria-expanded', String(categoryMenu.open));
      if (categoryMenu.open) updatePanelHeight();
      else updateScrollHint();
    });
    document.addEventListener('click', event => {
      if (categoryMenu.open && !categoryMenu.contains(event.target)) closeCategoryMenu();
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !categoryMenu.open) return;
      event.preventDefault();
      closeCategoryMenu(true);
    });
    syncCategorySelection();
  }

  function productNumber(id, index) {
    // Examples until the table supplies numeric item IDs.
    const examples = {CL01: '2', CL02: '3', PT01: '4', CL03: '10', PT02: '13', CL04: '14', PT03: '15', BG01: '16', LB01: '17', LB02: '18'};
    return /^\d+$/.test(String(id)) ? String(id) : examples[id] || String(index + 1);
  }
  function prefixTitle(title, number) {
    if (!title || !number) return;
    let prefix = title.querySelector('.flower-product-number');
    if (!prefix) {
      prefix = document.createElement('span');
      prefix.className = 'flower-product-number';
      title.prepend(prefix, document.createTextNode(' '));
    }
    prefix.textContent = number;
    prefix.setAttribute('aria-label', 'Номер ' + number);
  }
  function decorateCartNumbers() {
    if (typeof cart === 'undefined') return;
    const ordered = getItemsInCatalogOrder(cart);
    $('cartItems').querySelectorAll('.cart-item').forEach((row, index) => {
      prefixTitle(row.querySelector('.cart-item-title'), numbersById.get(String(ordered[index]?.id)));
    });
  }
  function decorateProductNumbers() {
    // Keep numbers for every product, even those not yet rendered or filtered out.
    if (typeof products !== 'undefined' && numberedProducts !== products) {
      numberedProducts = products;
      numbersById.clear();
      products.forEach((product, index) => numbersById.set(String(product.id), productNumber(product.id, index)));
    }
    $('catalog').querySelectorAll('.product').forEach((card, index) => {
      if (decoratedProductCards.has(card)) return;
      decoratedProductCards.add(card);
      const number = numbersById.get(card.dataset.productId) || productNumber(card.dataset.productId, index);
      numbersById.set(card.dataset.productId, number);
      card.dataset.flowerNumber = number;
      prefixTitle(card.querySelector('.product-title'), number);
      const name = card.dataset.flowerName || card.getAttribute('aria-label');
      card.dataset.flowerName = name;
      card.setAttribute('aria-label', number + ' ' + name);
      card.querySelector('.product-right .plus')?.setAttribute('aria-label', 'Увеличить количество: ' + number + ' ' + name);
      card.querySelector('.product-right .minus')?.setAttribute('aria-label', 'Уменьшить количество: ' + number + ' ' + name);
      card.querySelector('.product-right .qty-value')?.setAttribute('aria-live', 'polite');
    });
    decorateCartNumbers();
  }
  function initProductNumbers() {
    new MutationObserver(decorateProductNumbers).observe($('catalog'), {childList: true});
    new MutationObserver(decorateCartNumbers).observe($('cartItems'), {childList: true});
    document.addEventListener('click', event => {
      const card = event.target.closest?.('.product');
      if (card) $('popup').dataset.flowerNumber = card.dataset.flowerNumber;
    }, true);
    new MutationObserver(() => prefixTitle($('popupTitle'), $('popup').dataset.flowerNumber)).observe($('popupTitle'), {childList: true});
    decorateProductNumbers();
  }

  function createCartFlower(index) {
    const variants = [
      {kind: 'pink', petals: 5, rx: 5.9, ry: 7.4, color: '#ed91af', accent: '#e875a0', line: '#ce6490', center: '#ffdf79'},
      {kind: 'sun', petals: 8, rx: 3.7, ry: 7.5, color: '#ffd36b', accent: '#f5be4e', line: '#dba445', center: '#b97932'},
      {kind: 'lilac', petals: 5, rx: 5.8, ry: 7.6, color: '#b6a0e1', accent: '#a68bd6', line: '#8e75ba', center: '#fff0ad'},
      {kind: 'blue', petals: 6, rx: 4.8, ry: 7.4, color: '#91c6ef', accent: '#76b3df', line: '#669dcb', center: '#ffe6a1'},
      {kind: 'daisy', petals: 8, rx: 3.5, ry: 7.5, color: '#fffef6', accent: '#f5f4e6', line: '#bbc6a6', center: '#edba45'},
      {kind: 'coral', petals: 5, rx: 6, ry: 7.3, color: '#ffa58d', accent: '#f58b76', line: '#df7665', center: '#fff1b1'},
    ];
    const variant = variants[index % variants.length];
    const namespace = 'http://www.w3.org/2000/svg';
    const flower = document.createElementNS(namespace, 'svg');
    flower.setAttribute('class', 'flower-cart-particle');
    flower.setAttribute('viewBox', '0 0 32 32');
    flower.setAttribute('aria-hidden', 'true');
    flower.setAttribute('focusable', 'false');
    flower.setAttribute('data-flower-kind', variant.kind);
    for (let i = 0; i < variant.petals; i++) {
      const petal = document.createElementNS(namespace, 'ellipse');
      petal.setAttribute('cx', '16');
      petal.setAttribute('cy', '9');
      petal.setAttribute('rx', variant.rx);
      petal.setAttribute('ry', variant.ry);
      petal.setAttribute('transform', `rotate(${360 * i / variant.petals} 16 16)`);
      petal.setAttribute('fill', i % 2 ? variant.accent : variant.color);
      petal.setAttribute('stroke', variant.line);
      petal.setAttribute('stroke-width', '.7');
      flower.appendChild(petal);
    }
    const center = document.createElementNS(namespace, 'circle');
    center.setAttribute('cx', '16');
    center.setAttribute('cy', '16');
    center.setAttribute('r', variant.petals === 8 ? '4.7' : '4');
    center.setAttribute('fill', variant.center);
    flower.appendChild(center);
    return flower;
  }

  function scatterCartFlowers(target) {
    const rect = target.getBoundingClientRect();
    const width = window.innerWidth || document.documentElement.clientWidth;
    const height = window.innerHeight || document.documentElement.clientHeight;
    if (!rect.width || !rect.height || rect.right < 0 || rect.left > width ||
        rect.bottom < 0 || rect.top > height) return;
    const sizes = [24, 28, 22, 26, 28, 20, 23, 25, 26];
    // Полный круг даже у края: центр слегка отступает внутрь экрана,
    // а каждый луч сокращается по своей длине, не меняя направления.
    const inset = Math.max(...sizes) / 2 + 38;
    const keepCenterVisible = (value, limit) => {
      const edge = Math.min(inset, limit / 2);
      return Math.max(edge, Math.min(limit - edge, value));
    };
    const centerX = keepCenterVisible(rect.left + rect.width / 2, width);
    const centerY = keepCenterVisible(rect.top + rect.height / 2, height);
    sizes.forEach((size, index) => {
      const flower = createCartFlower(index);
      if (typeof flower.animate !== 'function') return;
      const margin = size / 2 + 4;
      const clamp = (value, limit) => Math.max(margin, Math.min(limit - margin, value));
      const room = (position, direction, limit) => {
        if (Math.abs(direction) < .000001) return Infinity;
        return (direction > 0 ? limit - margin - position : margin - position) / direction;
      };
      const angle = -Math.PI / 2 + index * 2 * Math.PI / sizes.length;
      const x = Math.cos(angle), y = Math.sin(angle);
      const startX = clamp(centerX + x * Math.min(24, rect.width * .22), width);
      const startY = clamp(centerY + y * Math.min(13, rect.height * .25), height);
      const distance = Math.max(0, Math.min(80 + (index % 3) * 11,
        room(startX, x, width), room(startY, y, height)));
      const dx = Math.round(x * distance);
      const dy = Math.round(y * distance);
      const turn = (index % 2 ? -1 : 1) * (75 + index * 8);
      flower.style.width = flower.style.height = size + 'px';
      flower.style.left = (startX - size / 2) + 'px';
      flower.style.top = (startY - size / 2) + 'px';
      document.body.appendChild(flower);
      const animation = flower.animate([
        {transform: 'translate(0, 0) scale(.35)', opacity: 0},
        {transform: `translate(${dx * .34}px, ${dy * .34}px) rotate(${turn * .3}deg) scale(1)`, opacity: 1, offset: .28},
        {transform: `translate(${dx}px, ${dy}px) rotate(${turn}deg) scale(.65)`, opacity: 0},
      ], {duration: 890 + (index % 3) * 65, easing: 'cubic-bezier(.16,.7,.25,1)'});
      animation.onfinish = animation.oncancel = () => flower.remove();
    });
  }

  function pulseCart(target) {
    if (!target?.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    target.animate([{transform: 'scale(1)'}, {transform: 'scale(1.07)', offset: .45}, {transform: 'scale(1)'}], {duration: 260, easing: 'ease-out'});
    scatterCartFlowers(target);
  }
  function flyToCart(photo, target, origin) {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !photo?.complete || !photo.naturalWidth) return;
    const from = origin.getBoundingClientRect(), to = target.getBoundingClientRect();
    const flight = document.createElement('img');
    flight.className = 'flower-cart-flight';
    flight.src = photo.currentSrc || photo.src;
    flight.alt = '';
    flight.setAttribute('aria-hidden', 'true');
    flight.style.left = (from.left + from.width / 2 - 22) + 'px';
    flight.style.top = (from.top + from.height / 2 - 22) + 'px';
    document.body.appendChild(flight);
    if (!flight.animate) { flight.remove(); pulseCart(target); return; }
    const dx = to.left + to.width / 2 - from.left - from.width / 2;
    const dy = to.top + to.height / 2 - from.top - from.height / 2;
    const animation = flight.animate([
      {transform: 'translate(0, 0) scale(1)', opacity: 1},
      {transform: `translate(${dx * .5}px, ${dy * .5 - 65}px) scale(1.05)`, opacity: 1, offset: .5},
      {transform: `translate(${dx}px, ${dy}px) scale(.25)`, opacity: .1},
    ], {duration: 650, easing: 'cubic-bezier(.3,.7,.4,1)'});
    animation.onfinish = () => { flight.remove(); pulseCart(target); };
    animation.oncancel = () => flight.remove();
  }
  function onCatalogClick(event) {
    const action = event.target.closest?.('.add-btn, .plus');
    const card = action?.closest('.product');
    if (!card || action.disabled || document.body.style.overflow === 'hidden') return;
    const id = card.dataset.productId;
    const before = getCartQuantity(id);
    const photo = card.querySelector('.product-image img');
    // A trusted click can flush capture microtasks before the native button handler.
    // Observe this very click on the same button, after its existing handler.
    action.addEventListener('click', clicked => {
      if (clicked !== event || getCartQuantity(id) <= before) return;
      syncMiniCart();
      updateMiniCartVisibility();
      flyToCart(photo, mini.hidden ? mainButton : miniButton, photo);
    }, {once: true});
  }

  document.addEventListener('click', onCatalogClick, true);
  initMiniCart();
  initCartClear();
  initCategoryMenu();
  initProductNumbers();
})();
;

/* Botanical Crystal Touch — isolated from catalogue, cart and chat logic. */
(() => {
  function initCrystalTouch() {
    const image = document.getElementById('logoFlower');
    const tile = image?.closest('.logo-flower-wrap');
    if (!tile || tile.classList.contains('crystal-touch')) return;
    tile.classList.add('crystal-touch');
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', 'Коснуться стеклянного тюльпана');
    tile.tabIndex = 0;
    image.draggable = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let pointer = null, startX = 0, startY = 0, key = null;
    const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));
    const enabled = () => !reduced.matches && !tile.closest('.season-closed') && !document.getElementById('loadingScreen');
    function pose(x = 0, y = 0, angle = 0, scale = 1) {
      tile.style.setProperty('--crystal-x', `${x}px`);
      tile.style.setProperty('--crystal-y', `${y}px`);
      tile.style.setProperty('--crystal-angle', `${angle}deg`);
      tile.style.setProperty('--crystal-scale', scale);
    }
    function press() {
      tile.classList.remove('is-crystal-glint');
      tile.classList.add('is-crystal-pressed');
      pose(0, 1.5, 0, .94);
    }
    function finish(glint) {
      const previous = pointer;
      pointer = null;
      key = null;
      tile.classList.remove('is-crystal-pressed');
      pose();
      if (previous !== null && tile.hasPointerCapture?.(previous)) {
        try { tile.releasePointerCapture(previous); } catch {}
      }
      if (glint && enabled()) tile.classList.add('is-crystal-glint');
      else tile.classList.remove('is-crystal-glint');
    }
    tile.addEventListener('pointerdown', e => {
      if (!enabled() || pointer !== null || key !== null || !e.isPrimary || e.button !== 0) return;
      pointer = e.pointerId;
      startX = e.clientX; startY = e.clientY;
      try { tile.setPointerCapture(pointer); } catch {}
      press();
    });
    tile.addEventListener('pointermove', e => {
      if (e.pointerId !== pointer) return;
      const dx = clamp((e.clientX - startX) * .38, 12);
      const dy = clamp((e.clientY - startY) * .28, 8);
      pose(dx, dy + 1, clamp(dx * .85, 10), .96);
    });
    tile.addEventListener('pointerup', e => { if (e.pointerId === pointer) finish(true); });
    tile.addEventListener('pointercancel', e => { if (e.pointerId === pointer) finish(false); });
    tile.addEventListener('lostpointercapture', e => { if (e.pointerId === pointer) finish(false); });
    tile.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (enabled() && !e.repeat && pointer === null && key === null) { key = e.key; press(); }
    });
    tile.addEventListener('keyup', e => { if (key !== null && e.key === key) { e.preventDefault(); finish(true); } });
    tile.addEventListener('blur', () => { if (key !== null) finish(false); });
    window.addEventListener('blur', () => finish(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) finish(false); });
    tile.addEventListener('animationend', e => {
      if (e.animationName === 'crystal-touch-glint') tile.classList.remove('is-crystal-glint');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initCrystalTouch, { once: true });
  else initCrystalTouch();
})();

/* Botanical Smart Viewport 1.4 — Standalone Chat Layout — replaces Botanical Modal Fit JS.
   No requests, polling, dependencies or global scrollIntoView for forms. */
(() => {
  'use strict';
  const root = document.documentElement, body = document.body;
  const vv = window.visualViewport;
  const ids = ['cartModal','checkoutModal','clientModal','orderSelectModal','orderLabelModal',
    'savedOrdersModal','sheetModal','popup','shareChannelModal','orderChatModal',
    'restoreOrderModal','orderChatAttachmentViewer','clearCartDialog','flowerDataDialog','flowerChatPushPrompt'];
  const modals = ids.map(id => document.getElementById(id)).filter(Boolean);
  const chat = document.getElementById('orderChatModal');
  const messages = document.getElementById('orderChatMessages');
  const coarse = () => matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  const iphoneStandalone = () => /iPhone|iPod/i.test(navigator.userAgent) &&
    (navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches);
  let standaloneChat = false;
  // Measure CSS large/dynamic viewport and resolved hardware insets, not env() strings.
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden','true');
  probe.style.cssText='position:fixed;top:0;left:0;width:0;height:100vh;min-height:0;max-height:none;box-sizing:content-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);border:0;visibility:hidden;pointer-events:none;overflow:hidden';
  // Fixed, invisible measuring element; removed immediately after reading.
  const measureLarge = () => {
    const prior=probe.isConnected; if(!prior)body.appendChild(probe);
    const css=getComputedStyle(probe), large=parseFloat(css.height)||0,
      safeTop=parseFloat(css.paddingTop)||0,safeBottom=parseFloat(css.paddingBottom)||0;
    if(!prior)probe.remove();
    return {large,safeTop,safeBottom};
  };
  const resetStandaloneScroll = () => {
    if(standaloneChat&&(scrollY!==0||scrollX!==0))window.scrollTo({top:0,left:0,behavior:'instant'});
  };
  const visible = el => !!el && el.isConnected && !el.hidden &&
    !el.closest('[hidden]') && (el.tagName !== 'DIALOG' || el.open) && el.getClientRects().length > 0;
  const editable = el => el instanceof HTMLElement && !el.matches(':disabled,[readonly]') &&
    (el.isContentEditable || el.matches('textarea,input:not([type]),input[type=text],input[type=search],input[type=tel],input[type=password],input[type=email],input[type=url],input[type=number]')) && visible(el) && getComputedStyle(el).visibility!=='hidden';
  let frame = 0, lock = null, activeFit = null, keyboard = false;
  let baseline = vv?.height || innerHeight, baselineWidth = innerWidth;
  let lastGeometry = '', lastField = null, lastModal = null;
  let touch = null;
  const set = (el,key,val) => { if(el.style.getPropertyValue(key)!==val) el.style.setProperty(key,val); };
  function freeze() {
    if (lock) return;
    lock = {x:scrollX,y:scrollY};
    set(root,'--botanical-locked-top',`${-lock.y}px`);
    set(root,'--botanical-locked-left',`${-lock.x}px`);
    root.classList.add('botanical-scroll-lock');
    document.addEventListener('touchstart',startTouch,{passive:true,capture:true});
    document.addEventListener('touchmove',moveTouch,{passive:false,capture:true});
    document.addEventListener('touchend',endTouch,{passive:true,capture:true});
    document.addEventListener('touchcancel',endTouch,{passive:true,capture:true});
  }
  function thaw() {
    if (!lock) return;
    const pos = lock; lock = null;
    document.removeEventListener('touchstart',startTouch,true);
    document.removeEventListener('touchmove',moveTouch,true);
    document.removeEventListener('touchend',endTouch,true);
    document.removeEventListener('touchcancel',endTouch,true);
    endTouch();
    root.classList.remove('botanical-scroll-lock');
    root.style.removeProperty('--botanical-locked-top');
    root.style.removeProperty('--botanical-locked-left');
    // Force layout before restoration; do not override existing app navigation later.
    void body.offsetHeight;
    window.scrollTo({left:pos.x,top:pos.y,behavior:'instant'});
  }
  function topModal(list) {
    const native = list.filter(el=>el.tagName==='DIALOG');
    if(native.length) return native.at(-1);
    return list.reduce((top,el)=>{
      if(!top||top.contains(el))return el;
      if(el.contains(top))return top;
      return (Number(getComputedStyle(el).zIndex)||0)>=(Number(getComputedStyle(top).zIndex)||0)?el:top;
    },null);
  }
  function scrollContainer(el, boundary) {
    for (let p = el.parentElement; p && boundary.contains(p); p=p.parentElement) {
      if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight+1) return p;
      if (p===boundary) break;
    }
    return null;
  }
  function revealField(field, modal) {
    const scroller = scrollContainer(field,modal);
    if (!scroller) return;
    const r=field.getBoundingClientRect(), b=scroller.getBoundingClientRect();
    const top=b.top+scroller.clientTop, bottom=top+scroller.clientHeight;
    if(r.bottom>bottom-10)scroller.scrollTop+=r.bottom-bottom+10;
    else if(r.top<top+10)scroller.scrollTop-=top+10-r.top;
  }
  function resetFit() {
    if(!activeFit)return;
    activeFit.classList.remove('botanical-viewport-fit'); activeFit=null;
  }
  function update() {
    frame=0;
    if(document.hidden)return;
    const shown=modals.filter(visible), top=topModal(shown), chatOpen=shown.includes(chat);
    // Use real visibility, not aria-hidden (some legacy overlays don't update it).
    if(shown.length&&coarse())freeze();else thaw();
    let field=document.activeElement;
    if(field instanceof HTMLElement && field.closest('[role="dialog"],dialog,.saved-orders-modal') && !visible(field))field.blur();
    field=editable(document.activeElement)?document.activeElement:null;
    const h=vv?.height||innerHeight, width=vv?.width||innerWidth, offset=vv?.offsetTop||0, left=vv?.offsetLeft||0;
    const unzoomed=!vv||Math.abs(vv.scale-1)<.025;
    if(Math.abs(innerWidth-baselineWidth)>40){ baselineWidth=innerWidth; baseline=Math.max(h,innerHeight); }
    if(!field&&!keyboard&&unzoomed)baseline=h;
    const loss=Math.max(baseline,innerHeight)-h;
    const wasKeyboard=keyboard;
    keyboard=Boolean(coarse()&&unzoomed&&loss>85&&(field||keyboard));
    if(!keyboard&&!field&&unzoomed)baseline=h;
    root.classList.toggle('botanical-keyboard-open',keyboard);
    root.classList.toggle('botanical-keyboard-compact',keyboard&&h<290);
    // Mobile chat fills the largest current viewport measurement when the keyboard is closed.
    const owner=field&&[...modals].reverse().find(el=>el.contains(field)&&shown.includes(el));
    const fullMobileChat = chatOpen && coarse() && innerWidth <= 480 && unzoomed;
    // iPhone Home Screen apps can underreport every dynamic viewport metric by
    // one status-bar height. 100vh is a separate measurement. Keep the root in
    // normal flow so a fixed, shortened body cannot clip the chat.
    const useStandalone = fullMobileChat && iphoneStandalone();
    if(standaloneChat!==useStandalone){
      standaloneChat=useStandalone;
      root.classList.toggle('botanical-standalone-chat',standaloneChat);
      if(standaloneChat)resetStandaloneScroll();
    }
    if(standaloneChat)resetStandaloneScroll();
    let target = keyboard&&unzoomed
      ? (owner || (activeFit && shown.includes(activeFit) ? activeFit : null) || (chatOpen ? chat : null))
      : null;
    // WebKit can leave visualViewport.height reduced after focus has already left the composer.
    // Do not keep a stale keyboard-sized box on screen while the user is not editing.
    if(fullMobileChat && target===chat && !field)target=null;
    const fit=target&&target.tagName!=='DIALOG'?target:null;
    root.classList.toggle('botanical-chat-open',chatOpen&&keyboard&&(!fullMobileChat||Boolean(field)));
    // WebKit can report different fixed/layout/visual viewport heights after dismissal.
    // Use current measurements only (never an old portrait/keyboard baseline).
    let fullHeight=fullMobileChat&&!fit?Math.ceil(Math.max(h,innerHeight,root.clientHeight)):0;
    let unavailableBottom=0;
    if(standaloneChat&&!fit){
      const {large,safeTop}=measureLarge();
      const physical=Number(screen.height)||0;
      const portrait=innerWidth<physical&&Math.abs(Number(screen.width)-innerWidth)<8;
      // Do not guess keyboard height from screen.height or extend normal Safari.
      // Accept the physical-screen fallback only for the small portrait status-bar discrepancy.
      const candidate=Math.max(fullHeight,large);
      const screenGap=physical-candidate;
      fullHeight=Math.ceil(portrait&&screenGap>0&&screenGap<=100&&
        (safeTop===0||Math.abs(screenGap-safeTop)<=12)?physical:candidate);
      const gap=fullHeight-h;
      // If WebKit really cannot paint/tap the missing strip, keep controls
      // within its exposed viewport; do NOT add the safe inset a second time.
      if(gap>0&&gap<=100)unavailableBottom=Math.ceil(gap);
    }
    const geometry=[fit?.id||'',h,width,offset,left,keyboard,fullMobileChat,fullHeight,standaloneChat,unavailableBottom].join('|');
    const changed=geometry!==lastGeometry||field!==lastField||top!==lastModal;
    if(changed){
      // Capture BEFORE modifying the grid height. Do not jump to the bottom for a reader of older messages.
      const stick=chatOpen&&messages&&messages.scrollHeight-messages.scrollTop-messages.clientHeight<100;
      const oldTop=messages?.scrollTop||0;
      if(activeFit!==fit){resetFit();activeFit=fit;}
      chat?.classList.toggle('botanical-chat-edge',fullMobileChat);
      root.classList.toggle('botanical-chat-edge-open',fullMobileChat);
      if(standaloneChat)set(root,'--botanical-standalone-chat-height',`${fit===chat?h:fullHeight||h}px`);
      else root.style.removeProperty('--botanical-standalone-chat-height');
      if(standaloneChat)set(chat,'--botanical-chat-unavailable-bottom',`${unavailableBottom}px`);
      else chat?.style.removeProperty('--botanical-chat-unavailable-bottom');
      if(fullHeight)set(chat,'--botanical-chat-full-height',`${fullHeight}px`);
      else chat?.style.removeProperty('--botanical-chat-full-height');
      if(fit){
        set(root,'--botanical-vv-top',`${Math.max(0,offset)}px`);
        set(root,'--botanical-vv-left',`${Math.max(0,left)}px`);
        set(root,'--botanical-vv-width',`${Math.max(1,width)}px`);
        set(root,'--botanical-vv-height',`${Math.max(1,h)}px`);
        fit.classList.add('botanical-viewport-fit');
      }
      if(chatOpen&&messages&&(fullMobileChat||fit===chat||wasKeyboard!==keyboard||lastGeometry.startsWith('orderChatModal|'))){
        void messages.offsetHeight;
        messages.scrollTop=stick?messages.scrollHeight:oldTop;
      }
      if(keyboard&&field&&fit&&fit!==chat&&fit.contains(field))revealField(field,fit);
      if(keyboard&&field&&!owner&&!shown.length){
        const r=field.getBoundingClientRect();
        const bottom=offset+h;
        if(r.bottom>bottom-12)window.scrollBy({top:r.bottom-bottom+12,behavior:'instant'});
        else if(r.top<offset+8)window.scrollBy({top:r.top-offset-8,behavior:'instant'});
      }
      lastGeometry=geometry;lastField=field;lastModal=top;
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update);}
  // Observe only actual overlay state, never message or catalogue mutations.
  const observer=new MutationObserver(schedule);
  modals.forEach(el=>observer.observe(el,{attributes:true,attributeFilter:['hidden','open','style','class','aria-hidden']}));
  function focusChanged(){
    schedule();
    // Bounded recovery after WebKit's keyboard animation; no periodic timer.
    if(standaloneChat)for(const delay of [80,250,450])setTimeout(()=>{if(standaloneChat)schedule();},delay);
  }
  document.addEventListener('focusin',focusChanged);document.addEventListener('focusout',focusChanged);
  window.addEventListener('scroll',()=>{if(standaloneChat&&(scrollY||scrollX))schedule();},{passive:true});
  vv?.addEventListener('resize',schedule,{passive:true});vv?.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});window.addEventListener('pageshow',schedule);
  document.addEventListener('visibilitychange',schedule);
  // Legacy iOS: stop a vertical gesture only if no scrollable child of the top modal can consume it.
  // Never block pinch, horizontal motion, editable fields, selection or native dialog gestures.
  function startTouch(e){
    const t=e.touches[0]; touch=e.touches.length===1&&t?{x:t.clientX,y:t.clientY}:null;
  }
  function moveTouch(e){
    if(!lock||!touch||e.touches.length!==1||!e.cancelable)return;
    const t=e.touches[0], dx=t.clientX-touch.x, dy=t.clientY-touch.y;
    touch={x:t.clientX,y:t.clientY};
    if(Math.abs(dy)<Math.abs(dx)||Math.abs(dy)<1)return;
    const top=lastModal;
    if(!visible(top)||top.tagName==='DIALOG')return;
    const target=e.target instanceof Element?e.target:null;
    if(!target||target.closest('input,textarea,[contenteditable=true]')||window.getSelection()?.toString())return;
    if(top.contains(target)){
      for(let p=target;p&&top.contains(p);p=p.parentElement){
        if(/(auto|scroll)/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight+1){
          if(dy>0&&p.scrollTop>1||dy<0&&p.scrollTop+p.clientHeight<p.scrollHeight-1)return;
        }
        if(p===top)break;
      }
    }
    e.preventDefault();
  }
  function endTouch(){touch=null;}
  // Read-only, local diagnostics. Five taps on the heading within 4 seconds.
  let debugTaps=0,debugAt=0;
  function viewportSnapshot(){
    const rect=el=>{const r=el?.getBoundingClientRect();return r?{top:Math.round(r.top),bottom:Math.round(r.bottom),height:Math.round(r.height)}:null;};
    const {large,safeTop,safeBottom}=measureLarge();
    return {version:'1.4',css:getComputedStyle(root).getPropertyValue('--botanical-viewport-revision').trim(),standalone:iphoneStandalone(),standaloneLayout:standaloneChat,keyboard,
      screen:[screen.width,screen.height],inner:[innerWidth,innerHeight],root:[root.clientWidth,root.clientHeight],
      visual:vv?{height:Math.round(vv.height),top:Math.round(vv.offsetTop),scale:vv.scale}:null,
      large,safeTop,safeBottom,scrollY,bodyPosition:getComputedStyle(body).position,
      chat:rect(chat),sheet:rect(chat?.querySelector('.order-chat-sheet')),composer:rect(document.getElementById('orderChatComposer')),
      input:rect(document.getElementById('orderChatInput'))};
  }
  window.BotanicalViewport=Object.freeze({snapshot:viewportSnapshot});
  chat?.querySelector('.order-chat-heading')?.addEventListener('click',()=>{
    const now=Date.now();if(now-debugAt>4000)debugTaps=0;debugAt=now;
    if(++debugTaps<5)return;debugTaps=0;
    const data=viewportSnapshot();
    alert('Viewport '+data.version+' / CSS '+(data.css||'?')+'\n'+
      'PWA: '+data.standalone+' / layout: '+data.standaloneLayout+' / keyboard: '+data.keyboard+'\n'+
      'Screen: '+data.screen.join(' × ')+'\nInner: '+data.inner.join(' × ')+' / root: '+data.root.join(' × ')+'\n'+
      'Visual: '+(data.visual?`${data.visual.height}, top ${data.visual.top}, scale ${data.visual.scale}`:'—')+'\n'+
      '100vh: '+data.large+' / safe: '+data.safeTop+' / '+data.safeBottom+'\n'+
      'Body: '+data.bodyPosition+' / scroll: '+data.scrollY+'\n'+
      'Chat: '+data.chat?.top+'…'+data.chat?.bottom+' / sheet: '+data.sheet?.bottom+'\n'+
      'Composer: '+data.composer?.bottom+' / input: '+data.input?.bottom);
  });
  schedule();
})();
