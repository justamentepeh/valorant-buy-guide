/* VALORANT Pistol Buy Guide - lógica da aplicação.
   Scripts clássicos, sem módulos, de propósito: assim o guia também abre direto do arquivo, sem servidor. */
(() => {
  'use strict';

  /* Anti-clickjacking (o GitHub Pages não permite o header frame-ancestors).
     Esconde primeiro e só depois tenta sair do iframe: nem todo navegador gera erro quando bloqueia a saída. */
  if (window.top !== window.self) {
    document.documentElement.hidden = true;
    try {
      window.top.location.replace(window.self.location.href);
    } catch { /* saída bloqueada: a página continua escondida */ }
    return;
  }

  const DB = window.BUY_GUIDE_DATA;
  const KITS = window.VBG_KITS;
  const TEXT = window.VBG_TEXT;
  if (!DB?.agents?.length || !KITS || !TEXT) throw new Error('Base de dados ausente.');

  /* ===== Constantes ===== */
  const BUDGET = 800;
  const ALL = 'Todos';
  const PENDING = 'Pendente';
  const GRADES = ['Recomendada', 'Boa', 'Aceitável', 'Ruim'];
  const GRADE_RANK = { Recomendada: 0, Boa: 1, 'Aceitável': 2, Pendente: 3, Ruim: 4 };
  const GRADE_TEXT = {
    Recomendada: 'gradeRecomendada',
    Boa: 'gradeBoa',
    'Aceitável': 'gradeAceitavel',
    Ruim: 'gradeRuim',
    Pendente: 'gradePendente',
  };
  const GROUP_TEXT = { Recomendada: 'groupRecomendada', Boa: 'groupBoa', 'Aceitável': 'groupAceitavel' };
  const MAX_BUYS = 10;
  const PLAIN_NOTE_RE = /^Preferência /; // notas que só repetem o mapa e o site: não são mostradas
  const ROLES = {
    Duelista: { text: 'roleDuelist', uuid: 'dbe8757e-9e92-4ed4-b39f-9dfc589691d4' },
    Controlador: { text: 'roleController', uuid: '4ee40330-ecdd-4f2f-98a8-eb1243428373' },
    Iniciador: { text: 'roleInitiator', uuid: '1b47567f-8f7b-444b-aae3-b0c634622d10' },
    Sentinela: { text: 'roleSentinel', uuid: '5fc02f99-4091-4486-a531-98459a3e95e9' },
  };
  const PISTOLS = [
    { id: 'Classic', price: 0, uuid: '29a0cfab-485b-f5d5-779a-b59f85e204a8' },
    { id: 'Shorty', price: 300, uuid: '42da8ccc-40d5-affc-beec-15aa47b42eda' },
    { id: 'Frenzy', price: 450, uuid: '44d4e95c-4157-0037-81b2-17841bf2e8e3' },
    { id: 'Ghost', price: 500, uuid: '1baa85b4-4c70-1284-64bb-6481dfc3bb4e' },
    { id: 'Bandit', price: 600, uuid: '410b2e0b-4ceb-1321-1727-20858f7f3477' },
    { id: 'Sheriff', price: 800, uuid: 'e336c6b8-418d-9340-d77f-7a9e4cfe0702' },
  ];
  const ARMOR = [
    { id: 'none', price: 0, caption: 'noArmor' },
    { id: 'light', price: 400, caption: 'lightArmor', name: 'nameLight', uuid: '4dec83d5-4902-9ab3-bed6-a7a390761157' },
    { id: 'regen', price: 650, caption: 'regenArmor', name: 'nameRegen', uuid: 'b1b9086d-41bd-a516-5d29-e3b34a6f1644' },
  ];
  const THREE_SITE_MAPS = ['Haven', 'Lotus'];
  const MEDIA_CDN = 'https://media.valorant-api.com/';

  const STORAGE_KEY = 'valorant-buy-guide-user-v3';
  const BACKUP_APP = 'VALORANT Buy Guide';
  const LIMITS = { overrides: 10000, custom: 500, name: 110, importBytes: 2 * 1024 * 1024 };
  const OVERRIDE_KEY_RE = /^([A-Za-z0-9/ ]{1,24})\|(CT|TR)\|([A-Za-z0-9_-]{1,64})$/;
  const CUSTOM_ID_RE = /^custom-\d{1,16}(?:-\d{1,4})?$/;
  const UNSAFE_CHARS_RE = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

  /* ===== Utilitários ===== */
  const ui = Object.fromEntries(Array.from(document.querySelectorAll('[id]'), node => [node.id, node]));
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (cls, text) => {
    const node = el('button', cls, text);
    node.type = 'button';
    return node;
  };
  /* Minúsculas e sem acento; normalize() também tira a pontuação. */
  const unaccent = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normalize = s => unaccent(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const abbrev = s => s.replace(/[^a-zA-Z]/g, '').slice(0, 2).toUpperCase();
  const isPlainObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);

  const AGENTS = new Map(DB.agents.map(agent => [agent.name, agent]));
  const PISTOL_BY_ID = new Map(PISTOLS.map(p => [p.id, p]));
  const PISTOL_BY_NAME = new Map(PISTOLS.map(p => [normalize(p.id), p]));
  const ARMOR_BY_ID = new Map(ARMOR.map(a => [a.id, a]));
  const ARMOR_BY_NAME = new Map(ARMOR.filter(a => a.name).flatMap(a => TEXT[a.name].map(name => [normalize(name), a])));

  /* ===== Validação estrita de tudo que vem do localStorage ou de arquivos importados ===== */
  function cleanText(value, max) {
    return typeof value === 'string' ? value.replace(UNSAFE_CHARS_RE, '').replace(/\s+/g, ' ').trim().slice(0, max) : '';
  }

  function sanitizeOverrides(raw) {
    const out = Object.create(null);
    if (!isPlainObject(raw)) return out;
    let count = 0;
    for (const [key, grade] of Object.entries(raw)) {
      if (count >= LIMITS.overrides) break;
      const match = OVERRIDE_KEY_RE.exec(key);
      if (!match || !AGENTS.has(match[1]) || (grade !== null && !GRADES.includes(grade))) continue;
      out[key] = grade;
      count++;
    }
    return out;
  }

  function sanitizeCustom(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    const seen = new Set();
    for (const item of raw.slice(0, LIMITS.custom)) {
      if (!isPlainObject(item) || typeof item.id !== 'string' || !CUSTOM_ID_RE.test(item.id) || seen.has(item.id)) continue;
      const { id, agent, side } = item;
      const name = cleanText(item.name, LIMITS.name);
      const cost = Number(item.cost);
      if (!name || !AGENTS.has(agent) || (side !== 'CT' && side !== 'TR')) continue;
      if (!Number.isInteger(cost) || cost < 0 || cost > BUDGET) continue;
      seen.add(id);
      const rating = GRADES.includes(item.rating) ? item.rating : null;
      out.push({ id, agent, side, name, cost, rating, selected: false, custom: true });
    }
    return out;
  }

  function sanitizePrefs(raw) {
    const prefs = isPlainObject(raw) ? raw : {};
    return {
      agent: AGENTS.has(prefs.agent) ? prefs.agent : 'Jett',
      side: prefs.side === 'TR' ? 'TR' : 'CT',
      map: DB.maps.includes(prefs.map) ? prefs.map : ALL,
      lang: prefs.lang === 'en' ? 'en' : 'pt',
    };
  }

  /* Versões antigas gravavam a mesma compra a cada clique em "Salvar nota": cópias idênticas viram uma só. */
  function dropCopies(custom, overrides) {
    const seen = new Set();
    return custom.filter(b => {
      const key = [b.agent, b.side, normalize(b.name), b.cost, gradeIn(overrides, b.agent, b.side, b)].join('|');
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function sanitizeStore(raw) {
    const data = isPlainObject(raw) ? raw : {};
    const overrides = sanitizeOverrides(data.overrides);
    return { overrides, custom: dropCopies(sanitizeCustom(data.custom), overrides), prefs: sanitizePrefs(data.prefs) };
  }

  function readStorage() {
    try {
      const text = localStorage.getItem(STORAGE_KEY);
      return text && text.length <= LIMITS.importBytes ? JSON.parse(text) : null;
    } catch {
      return null; // armazenamento bloqueado ou corrompido: começa do zero
    }
  }

  function save() {
    store.prefs = { agent: state.agent, side: state.side, map: state.map, lang };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch { /* modo privado ou sem espaço: segue sem gravar */ }
  }

  /* ===== Estado ===== */
  const store = sanitizeStore(readStorage());
  let lang = store.prefs.lang;
  let screen = 'agents';
  let roleFilter = ALL;
  let preview = store.prefs.agent;
  /* loadedId: compra equipada cujos itens não fecham com o preço (texto livre); fica identificada pelo id. */
  const state = {
    agent: store.prefs.agent, side: store.prefs.side, map: store.prefs.map, site: ALL,
    weapon: 'Classic', armor: 'none', qty: {}, loadedId: '',
  };

  const t = key => TEXT[key]?.[lang === 'en' ? 1 : 0] ?? key;
  const fill = (key, values) => t(key).replace(/\{(\w+)\}/g, (_, name) => values[name]);
  const gradeLabel = grade => t(GRADE_TEXT[grade]);
  const roleName = role => t(ROLES[role].text);
  const sideName = () => t(state.side === 'CT' ? 'defense' : 'attack');
  const mapName = () => (state.map === ALL ? t('allMaps') : state.map);

  let toastTimer = 0;
  function notify(message, error = false) {
    ui.toast.textContent = message;
    ui.toast.classList.toggle('error', error);
    ui.toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('visible'), 2400);
  }

  function setActive(buttons, isActive) {
    for (const node of buttons) {
      const active = isActive(node);
      node.classList.toggle('active', active);
      node.setAttribute('aria-pressed', String(active));
    }
  }

  /* ===== Compras: notas, itens e ordem ===== */
  function buildKey(agent, side, id) {
    return `${agent}|${side}|${id}`;
  }

  function gradeIn(overrides, agent, side, build) {
    const key = buildKey(agent, side, build.id);
    return (key in overrides ? overrides[key] : build.rating) || PENDING;
  }

  function buildsOf(agent, side) {
    const custom = store.custom.filter(b => b.agent === agent && b.side === side);
    return custom.length ? [...AGENTS.get(agent)[side], ...custom] : AGENTS.get(agent)[side];
  }

  /* Kit do agente com nomes oficiais PT/EN e um índice apelido -> habilidade (singular e plural). */
  const kitCache = new Map();
  function kitOf(agent) {
    let kit = kitCache.get(agent);
    if (kit) return kit;
    const { abilities } = AGENTS.get(agent);
    const items = (KITS[agent] || []).map(item => {
      const [en, pt] = abilities[item.slot] || [];
      return { ...item, names: { pt: pt || item.label, en: en || item.api[0] || item.label } };
    });
    const index = new Map();
    const learn = (name, item) => {
      const token = normalize(name);
      const forms = token.endsWith('s') ? [token, token.slice(0, -1), `${token}s`] : [token, `${token}s`];
      for (const form of forms) if (!index.has(form)) index.set(form, item);
    };
    for (const item of items) for (const alias of item.aliases) learn(alias, item);
    for (const item of items) for (const name of [item.names.pt, item.names.en]) learn(name, item);
    kit = { items, index };
    kitCache.set(agent, kit);
    return kit;
  }

  const loadoutCost = ({ weapon, armor, qty }) => PISTOL_BY_ID.get(weapon).price + ARMOR_BY_ID.get(armor).price
    + kitOf(state.agent).items.reduce((sum, item) => sum + (qty[item.id] || 0) * item.price, 0);

  const loadoutKey = ({ weapon, armor, qty }) =>
    `${weapon}|${armor}|${kitOf(state.agent).items.map(item => qty[item.id] || 0).join(',')}`;

  function loadoutName({ weapon, armor, qty }, language = lang) {
    const parts = [weapon];
    if (armor !== 'none') parts.push(TEXT[ARMOR_BY_ID.get(armor).name][language === 'en' ? 1 : 0]);
    for (const item of kitOf(state.agent).items) {
      const count = qty[item.id];
      if (count) parts.push((count > 1 ? `${count}× ` : '') + item.names[language]);
    }
    return parts.join(' + ');
  }

  /* Lê o nome de uma compra ("Ghost + 2 Smokes") do agente atual e devolve os itens equipáveis. */
  const planCache = new Map();
  function decodeBuild(name) {
    const cacheKey = `${state.agent}|${name}`;
    let plan = planCache.get(cacheKey);
    if (plan) return plan;
    const { index } = kitOf(state.agent);
    plan = { weapon: 'Classic', armor: 'none', qty: {}, unknown: false };
    for (const part of name.replace(/\s*\((?:Full Utility|Full Setup)\)/gi, '').split(' + ')) {
      if (!part.trim()) continue;
      let token = normalize(part);
      if (PISTOL_BY_NAME.has(token)) { plan.weapon = PISTOL_BY_NAME.get(token).id; continue; }
      if (ARMOR_BY_NAME.has(token)) { plan.armor = ARMOR_BY_NAME.get(token).id; continue; }
      if (token === 'dash' && state.agent === 'Jett') continue; // habilidade grátis citada no nome
      let count = 1;
      if (!index.has(token)) {
        const amount = /^(\d+)\s*(?:x\s*)?(.+)$/.exec(token);
        if (amount) [count, token] = [Number(amount[1]), amount[2]];
        if (token.startsWith('segunda bang')) token = 'bang';
      }
      const item = index.get(token);
      if (item) plan.qty[item.id] = (plan.qty[item.id] || 0) + count;
      else plan.unknown = true;
    }
    plan.cost = loadoutCost(plan);
    plan.key = loadoutKey(plan);
    planCache.set(cacheKey, plan);
    return plan;
  }

  /* Compras do agente/lado atual, já ordenadas e com nota e itens calculados.
     Só são refeitas quando alguma nota ou compra personalizada muda (revision). */
  let revision = 0;
  const entryCache = new Map();
  function currentEntries() {
    const cacheKey = `${state.agent}|${state.side}`;
    let entries = entryCache.get(cacheKey);
    if (entries) return entries;
    entries = buildsOf(state.agent, state.side).map(build => {
      const plan = decodeBuild(build.name);
      return {
        build,
        plan,
        grade: gradeIn(store.overrides, state.agent, state.side, build),
        exact: !plan.unknown && plan.cost === build.cost,
        sortName: unaccent(build.name),
      };
    }).sort((x, y) => GRADE_RANK[x.grade] - GRADE_RANK[y.grade]
      || Number(y.build.selected) - Number(x.build.selected)
      || y.build.cost - x.build.cost
      || (x.sortName < y.sortName ? -1 : Number(x.sortName > y.sortName)));
    entryCache.set(cacheKey, entries);
    return entries;
  }

  function entryName(entry) {
    if (lang === 'pt' || !entry.exact) return entry.build.name;
    entry.nameEn ??= loadoutName(entry.plan, 'en');
    return entry.nameEn;
  }

  const loadedEntry = () => (state.loadedId && currentEntries().find(e => e.build.id === state.loadedId)) || null;
  const matchingEntries = () => {
    const key = loadoutKey(state);
    return currentEntries().filter(e => e.exact && e.plan.key === key);
  };
  const equippedEntry = () => loadedEntry() || matchingEntries()[0] || null;

  function ratingsChanged() {
    revision++;
    entryCache.clear();
    save();
    renderProgress();
  }

  /* ===== Imagens: assets/ primeiro, CDN como reserva =====
     Se a pasta assets/ não existir, o primeiro erro inverte a ordem e evita uma falha por imagem. */
  const media = { source: '', failed: false, localOk: false, localFailed: false };

  function mediaUrls(path) {
    const local = `assets/${path}`;
    const remote = MEDIA_CDN + path;
    return media.localFailed && !media.localOk ? [remote, local] : [local, remote];
  }
  const agentUrls = (agent, file) => mediaUrls(`agents/${AGENTS.get(agent).uuid}/${file}.png`);
  const abilityUrls = (agent, slot) => agentUrls(agent, `abilities/${slot}/displayicon`);
  const pistolUrls = pistol => mediaUrls(`weapons/${pistol.uuid}/displayicon.png`);
  const armorUrls = armor => mediaUrls(`gear/${armor.uuid}/displayicon.png`);
  const roleUrls = role => mediaUrls(`agents/roles/${ROLES[role].uuid}/displayicon.png`);

  /* Link do rodapé: explica de onde vêm as imagens e avisa quando nenhuma carregou. */
  function renderArtStatus() {
    ui.artStatus.textContent = t(!media.source && media.failed ? 'artFailed' : 'artAbout');
  }

  function artLoaded(url) {
    const source = url.startsWith(MEDIA_CDN) ? 'online' : 'local';
    if (source === 'local') media.localOk = true;
    if (media.source) return;
    media.source = source;
    renderArtStatus();
  }

  function artUnavailable() {
    if (media.source) return;
    media.failed = true;
    renderArtStatus();
  }

  /* Tenta cada endereço em ordem até um carregar; desiste se a imagem deixar de ser necessária. */
  function applySources(img, urls, onSuccess, onFailure, isWanted = () => true) {
    let next = 0;
    const attempt = () => {
      if (!isWanted()) return;
      if (next < urls.length) img.src = urls[next++];
      else onFailure?.();
    };
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      artLoaded(img.src);
      if (isWanted()) onSuccess?.(img);
    };
    img.onerror = () => {
      if (!img.src.startsWith(MEDIA_CDN)) media.localFailed = true;
      attempt();
    };
    attempt();
  }

  /* Imagem com texto de reserva: o texto some quando a arte carrega e fica se todas as fontes falharem. */
  function artFrame(cls, fallbackText, alt, urls) {
    const frame = el('span', cls);
    const fallback = el('span', 'image-fallback', fallbackText);
    const img = el('img');
    img.alt = alt;
    img.decoding = 'async';
    frame.append(fallback, img);
    applySources(img, urls, () => { fallback.hidden = true; }, () => img.remove());
    return frame;
  }

  /* Imagem simples: se todas as fontes falharem, entra o desenho de reserva. */
  function artImage(alt, urls, drawFallback) {
    const img = el('img');
    img.alt = alt;
    img.decoding = 'async';
    applySources(img, urls, null, () => img.replaceWith(...drawFallback()));
    return img;
  }

  /* SVGs construídos via createElementNS (compatível com Trusted Types). */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  function svgEl(viewBox, shapes) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    for (const [name, value] of Object.entries({ viewBox, fill: 'none', 'aria-hidden': 'true' })) svg.setAttribute(name, value);
    for (const [tag, attrs] of shapes) {
      const shape = document.createElementNS(SVG_NS, tag);
      for (const [name, value] of Object.entries(attrs)) shape.setAttribute(name, value);
      svg.append(shape);
    }
    return svg;
  }

  const STROKE = { stroke: 'currentColor', 'stroke-width': '4' };
  const gunGraphic = () => svgEl('0 0 170 70', [
    ['path', { d: 'M7 24h129l12 10v10H76L64 65H41l4-22-38-3z', fill: 'currentColor', opacity: '.84' }],
    ['path', { d: 'M128 18h34v8h-34zm-67 19h29v4H61z', fill: 'currentColor' }],
  ]);
  const SHIELD_SHAPES = {
    none: [['path', { d: 'M29 5L52 14V34L29 60 6 34V14z', ...STROKE, 'stroke-dasharray': '5 5' }]],
    light: [
      ['path', { d: 'M29 4 52 14V36L29 60 6 36V14z', ...STROKE }],
      ['path', { d: 'M17 21h24v6H17zm9-12h6v35h-6z', fill: 'currentColor' }],
    ],
    regen: [
      ['circle', { cx: '29', cy: '32', r: '25', ...STROKE }],
      ['path', { d: 'M29 10L46 32 29 54 12 32z', ...STROKE }],
      ['path', { d: 'M29 21v22M18 32h22', ...STROKE }],
    ],
  };
  const shieldGraphic = id => svgEl('0 0 58 65', SHIELD_SHAPES[id]);

  /* ===== Cor da página =====
     A cor oficial do agente pinta a página inteira; o CSS tira dela os outros tons. */
  const themeColor = document.querySelector('meta[name="theme-color"]');
  function paint(agent) {
    const { color } = AGENTS.get(agent);
    document.documentElement.style.setProperty('--agent', color);
    themeColor.content = color;
  }

  /* ===== Tela 1: agentes ===== */
  const roster = new Map();
  const rosterEmpty = el('p', 'empty');

  /* Os cards são criados uma única vez; busca e filtro só escondem ou mostram. */
  function initRoster() {
    const fragment = document.createDocumentFragment();
    for (const { name, role, color } of DB.agents) {
      const card = button('agent-card');
      card.dataset.name = name;
      card.style.setProperty('--own', color);
      const rated = el('small');
      card.append(artFrame('avatar-frame', abbrev(name), '', agentUrls(name, 'displayicon')), el('b', null, name), rated);
      card.addEventListener('mouseenter', () => scheduleHero(name));
      card.addEventListener('focus', () => showHero(name));
      card.addEventListener('click', () => openShop(name));
      roster.set(name, { name, role, card, rated, share: 100, search: normalize(name) });
      fragment.append(card);
    }
    rosterEmpty.hidden = true;
    fragment.append(rosterEmpty);
    ui.agentGrid.replaceChildren(fragment);
  }

  function initRoleFilters() {
    for (const node of ui.roleFilters.children) {
      const { role } = node.dataset;
      if (ROLES[role]) node.prepend(artImage('', roleUrls(role), () => []));
    }
  }

  /* Quanto do guia já tem nota. No card, a porcentagem só aparece quando falta alguma. */
  let progress = { revision: -1 };
  function renderProgress() {
    if (progress.revision !== revision) {
      progress = { revision, done: 0, total: 0 };
      for (const item of roster.values()) {
        const grades = ['CT', 'TR'].flatMap(side =>
          buildsOf(item.name, side).map(build => gradeIn(store.overrides, item.name, side, build)));
        const done = grades.filter(grade => grade !== PENDING).length;
        item.share = grades.length ? Math.floor(done * 100 / grades.length) : 0;
        item.rated.textContent = `${item.share}%`;
        item.rated.hidden = item.share === 100;
        progress.done += done;
        progress.total += grades.length;
      }
    }
    ui.globalProgress.textContent = fill('ratedTotal', progress);
    renderHeroShare();
  }

  function renderHeroShare() {
    const { share } = roster.get(preview);
    ui.heroRated.textContent = fill('ratedShare', { n: share });
    ui.heroRated.hidden = share === 100;
  }

  function filterRoster() {
    const query = normalize(ui.agentSearch.value);
    const visible = [];
    for (const item of roster.values()) {
      const show = (roleFilter === ALL || item.role === roleFilter) && item.search.includes(query);
      item.card.hidden = !show;
      if (show) visible.push(item.name);
    }
    ui.agentCount.textContent = fill('agentCount', { n: visible.length });
    rosterEmpty.textContent = t('notFound');
    rosterEmpty.hidden = visible.length > 0;
    setActive(ui.roleFilters.children, node => node.dataset.role === roleFilter);
    if (visible.length) showHero(visible.includes(preview) ? preview : visible[0]);
  }

  /* Painel do agente: hover com atraso curto e troca de imagem só depois de decodificada (sem piscar). */
  let heroTimer = 0;
  let heroRequest = 0;
  let heroShown = '';

  function scheduleHero(name) {
    clearTimeout(heroTimer);
    if (name !== preview) heroTimer = setTimeout(() => showHero(name), 35);
  }

  function showHero(name) {
    clearTimeout(heroTimer);
    const shown = `${name}|${lang}`;
    if (heroShown === shown) return;
    const sameAgent = heroShown.startsWith(`${name}|`);
    heroShown = shown;

    const { role } = AGENTS.get(name);
    ui.heroName.textContent = name;
    ui.heroRole.textContent = roleName(role);
    if (sameAgent) {
      renderHeroShare();
      return;
    }

    roster.get(preview)?.card.classList.remove('is-preview');
    roster.get(name).card.classList.add('is-preview');
    preview = name;
    paint(name);
    renderHeroShare();
    if (ui.heroRoleIcon.dataset.role !== role) {
      ui.heroRoleIcon.dataset.role = role;
      ui.heroRoleIcon.replaceChildren(artImage('', roleUrls(role), () => []));
    }

    /* Carrega fora da tela; se outro agente for pedido no meio do caminho, a resposta antiga é ignorada. */
    const request = ++heroRequest;
    const isWanted = () => request === heroRequest;
    const { heroBg, heroPortrait, heroFallback } = ui;
    applySources(new Image(), agentUrls(name, 'background'), img => {
      heroBg.src = img.src;
      heroBg.hidden = false;
    }, () => { heroBg.hidden = true; }, isWanted);

    if (heroPortrait.hidden) heroFallback.textContent = name;
    heroPortrait.classList.add('is-swapping');
    applySources(new Image(), agentUrls(name, 'fullportrait'), img => {
      const swap = () => {
        if (!isWanted()) return;
        heroPortrait.src = img.src;
        heroPortrait.alt = name;
        heroPortrait.hidden = false;
        heroPortrait.classList.remove('is-swapping');
        heroFallback.hidden = true;
      };
      img.decode().then(swap, swap);
    }, () => {
      heroPortrait.hidden = true;
      heroPortrait.classList.remove('is-swapping');
      heroFallback.textContent = name;
      heroFallback.hidden = false;
      artUnavailable();
    }, isWanted);
  }

  /* ===== Tela 2: compras do agente ===== */
  const pistolNodes = new Map();
  const shieldNodes = new Map();
  let freeRow = null;
  let skillNodes = [];
  let buyNodes = [];
  let splitParts = [];
  let splitRest = null;
  let skillsAgent = '';
  let avatarAgent = '';
  let shopContext = '';

  const freeAbility = agent => AGENTS.get(agent).abilities.ability2?.[lang === 'en' ? 0 : 1] || t('freeAbility');
  const gunImage = pistol => artImage('', pistolUrls(pistol), () => [gunGraphic()]);

  function equip({ weapon, armor, qty }, loadedId = '') {
    Object.assign(state, { weapon, armor, qty: { ...qty }, loadedId });
  }

  function equipEntry(entry) {
    if (!entry.exact) notify(t('incompatible'));
    equip(entry.plan, entry.exact ? '' : entry.build.id);
  }

  function clearCart() {
    equip({ weapon: 'Classic', armor: 'none', qty: {} });
  }

  function setCart(change) {
    const next = { weapon: state.weapon, armor: state.armor, qty: state.qty, ...change };
    if (loadoutCost(next) > BUDGET) {
      notify(t('overspend'), true);
      return;
    }
    equip(next);
    renderShop();
  }

  /* Se a pistol não couber com o que já está no carrinho, tira o escudo e, se preciso, as habilidades. */
  function selectPistol(weapon) {
    const next = { weapon, armor: state.armor, qty: state.qty };
    if (loadoutCost(next) > BUDGET) {
      next.armor = 'none';
      if (loadoutCost(next) > BUDGET) next.qty = {};
      notify(t('adjustedBudget'));
    }
    setCart(next);
  }

  function changeQty(item, delta) {
    const count = Math.max(0, Math.min(item.max, (state.qty[item.id] || 0) + delta));
    setCart({ qty: { ...state.qty, [item.id]: count } });
  }

  /* Pistols e escudos são criados uma vez; depois só texto e classes mudam. */
  function initShop() {
    for (const pistol of PISTOLS) {
      const { id } = pistol;
      const tile = button('gun-tile');
      tile.dataset.weapon = id;
      const graphic = el('span', 'gun-graphic');
      graphic.append(gunImage(pistol));
      const price = el('span', 'gun-price');
      const grade = el('span', 'gun-grade');
      tile.append(graphic, el('strong', null, id), price, grade);
      tile.addEventListener('click', () => selectPistol(id));
      const inHand = el('span');
      inHand.append(gunImage(pistol));
      pistolNodes.set(id, { tile, price, grade, inHand });
      ui.pistolGrid.append(tile);
      ui.cartGun.append(inHand);
    }

    for (const armor of ARMOR) {
      const tile = button('shield');
      tile.dataset.armor = armor.id;
      const title = el('strong');
      const price = el('span');
      tile.append(
        armor.uuid ? artImage('', armorUrls(armor), () => [shieldGraphic(armor.id)]) : shieldGraphic(armor.id),
        title,
        price,
      );
      tile.addEventListener('click', () => setCart({ armor: state.armor === armor.id ? 'none' : armor.id }));
      shieldNodes.set(armor.id, { tile, title, price });
      ui.armorGrid.append(tile);
    }
  }

  function renderHeader() {
    const { name, role } = AGENTS.get(state.agent);
    paint(name);
    ui.shopAgentName.textContent = name;
    ui.shopAgentRole.textContent = roleName(role);
    if (avatarAgent !== name) {
      avatarAgent = name;
      ui.shopAvatar.replaceChildren(artFrame('avatar-frame', abbrev(name), '', agentUrls(name, 'displayicon')));
    }
    setActive(ui.sideTabs.children, node => node.dataset.side === state.side);
  }

  function renderSites() {
    const sites = state.map === ALL ? [] : ['A', 'B', ...(THREE_SITE_MAPS.includes(state.map) ? ['C'] : [])];
    if (!sites.includes(state.site)) state.site = ALL;
    ui.siteSelect.replaceChildren(new Option(t('allSites'), ALL), ...sites.map(site => new Option(`${t('site')} ${site}`, site)));
    ui.siteSelect.hidden = !sites.length;
    ui.siteSelect.value = state.site;
    ui.mapSelect.value = state.map;
  }

  /* Regra de mapa que cita uma compra não cadastrada: os itens saem do próprio nome. */
  function looseEntry(name) {
    const plan = decodeBuild(name);
    return { build: { id: '', name, cost: plan.cost }, plan, exact: !plan.unknown };
  }

  /* Regras do mapa/bombsite escolhidos, já ligadas à compra correspondente. */
  function activeMapRules() {
    if (state.map === ALL) return [];
    return AGENTS.get(state.agent).mapRules
      .filter(rule => rule.side === state.side && rule.map === state.map
        && (state.site === ALL || rule.site === state.site || rule.site === ALL))
      .map(rule => ({
        ...rule,
        entry: currentEntries().find(e => normalize(e.build.name) === normalize(rule.buy)) || looseEntry(rule.buy),
      }));
  }

  /* ----- Barra dos 800: cada item pago ocupa a largura do seu preço; o que sobra fica vazado. ----- */
  function sizePart(part, price) {
    part.style.flexGrow = price;
    part.classList.toggle('off', !price);
  }

  function splitPart(price, urls) {
    const part = el('i');
    sizePart(part, price);
    if (urls) part.append(artImage('', urls, () => []));
    return part;
  }

  function restPart(price) {
    const part = splitPart(price);
    part.classList.add('rest');
    return part;
  }

  function splitBar({ exact, plan, build }) {
    const parts = [];
    if (exact) {
      const pistol = PISTOL_BY_ID.get(plan.weapon);
      const armor = ARMOR_BY_ID.get(plan.armor);
      if (pistol.price) parts.push(splitPart(pistol.price));
      if (armor.price) parts.push(splitPart(armor.price, armorUrls(armor)));
      for (const item of kitOf(state.agent).items) {
        for (let n = 0; n < (plan.qty[item.id] || 0); n++) parts.push(splitPart(item.price, abilityUrls(state.agent, item.slot)));
      }
    } else if (build.cost) {
      parts.push(splitPart(build.cost)); // texto livre: só o total é conhecido
    }
    const bar = el('span', 'split');
    bar.setAttribute('aria-hidden', 'true');
    bar.append(...parts, restPart(BUDGET - build.cost));
    return bar;
  }

  /* ----- O que comprar ----- */
  function buyRow(entry, note) {
    const row = button('buy');
    const gun = el('span', 'buy-gun');
    gun.append(gunImage(PISTOL_BY_ID.get(entry.plan.weapon)));
    row.append(gun, el('strong', null, entryName(entry)), el('b', null, String(entry.build.cost)), splitBar(entry));
    if (note) row.append(el('small', null, note));
    row.addEventListener('click', () => {
      equipEntry(entry);
      renderShop();
    });
    buyNodes.push({ row, entry });
    return row;
  }

  /* Indicadas para o mapa primeiro (cada site no seu título); depois por nota, sem repetir as que já saíram em cima.
     Fecham a lista as escolhidas que não têm nota boa. */
  function renderBuys(entries, rules) {
    const isRated = e => GRADE_RANK[e.grade] <= GRADE_RANK['Aceitável'];
    const best = entries.filter(e => isRated(e) || e.build.selected)
      .filter(e => !rules.some(rule => rule.entry === e)).slice(0, MAX_BUYS);
    const groups = [
      ...Object.entries(GROUP_TEXT).map(([grade, key]) => [t(key), best.filter(e => e.grade === grade)]),
      [t('groupPicked'), best.filter(e => !isRated(e))],
    ].filter(([, list]) => list.length);

    buyNodes = [];
    const nodes = rules.flatMap(({ map, site, entry, text }) => [
      el('h2', null, fill('groupMap', { map }) + (site === ALL ? '' : `, ${t('site').toLowerCase()} ${site}`)),
      buyRow(entry, PLAIN_NOTE_RE.test(text[0]) ? '' : text[lang === 'en' ? 1 : 0]),
    ]);
    for (const [title, list] of groups) nodes.push(el('h2', nodes.length ? 'more' : null, title), ...list.map(entry => buyRow(entry)));
    ui.buyList.replaceChildren(...(nodes.length ? nodes : [el('p', 'empty', t('noBest'))]));
    ui.btnGuide.textContent = fill('viewAll', { n: entries.length });
  }

  /* ----- Montagem ----- */
  /* Nota de cada pistol: a da melhor compra com ela; sem nota boa, vale a compra já escolhida antes. */
  function pistolTier(best, picked) {
    const grade = best ? best.grade : PENDING;
    if (picked && GRADE_RANK[grade] > GRADE_RANK['Aceitável']) return ['escolhida', t('picked')];
    return [normalize(grade), gradeLabel(grade)];
  }

  function renderPistols(entries, rules) {
    for (const { id, price } of PISTOLS) {
      const node = pistolNodes.get(id);
      const own = entries.filter(e => e.plan.weapon === id);
      const [tier, label] = rules.some(rule => rule.entry.plan.weapon === id)
        ? ['recomendada', fill('mapPick', { map: state.map })]
        : pistolTier(own[0], own.find(e => e.build.selected));
      node.tile.className = `gun-tile tier-${tier}`;
      node.price.textContent = price ? String(price) : t('free');
      node.grade.textContent = label;
    }
  }

  function renderShields() {
    for (const { id, price, caption } of ARMOR) {
      const node = shieldNodes.get(id);
      node.title.textContent = t(caption);
      node.price.textContent = price ? String(price) : '';
    }
  }

  function skillRow(key, slot) {
    const row = el('div', 'skill');
    const title = el('strong');
    const price = el('span', 'skill-price');
    row.append(artFrame('skill-image', key, '', abilityUrls(state.agent, slot)), title, el('kbd', null, key), price);
    return { row, title, price };
  }

  /* As habilidades (e os pedaços da barra dos 800) só são recriadas ao trocar de agente. */
  function initAbilities() {
    skillsAgent = state.agent;
    const { items } = kitOf(state.agent);
    freeRow = skillRow('E', 'ability2');
    skillNodes = items.map(item => {
      const node = skillRow(item.shortcut, item.slot);
      const minus = button(null, '−');
      const plus = button(null, '+');
      const count = el('b');
      minus.addEventListener('click', () => changeQty(item, -1));
      plus.addEventListener('click', () => changeQty(item, 1));
      const counter = el('div', 'skill-counter');
      counter.append(minus, count, plus);
      node.row.append(counter);
      return { ...node, item, minus, count, plus };
    });
    ui.abilityGrid.replaceChildren(freeRow.row, ...skillNodes.map(node => node.row));

    /* Um pedaço para cada item possível; fora da compra ele tem largura zero, e a troca é animada. */
    const part = (urls, priceNow) => {
      const node = splitPart(0, urls);
      node.append(el('b'));
      return { node, priceNow };
    };
    splitParts = [
      part(null, () => PISTOL_BY_ID.get(state.weapon).price),
      ...ARMOR.filter(armor => armor.price).map(armor => part(armorUrls(armor), () => (state.armor === armor.id ? armor.price : 0))),
      ...items.flatMap(item => Array.from({ length: item.max }, (_, n) =>
        part(abilityUrls(state.agent, item.slot), () => (state.qty[item.id] > n ? item.price : 0)))),
    ];
    splitRest = restPart(BUDGET);
    ui.cartSplit.replaceChildren(...splitParts.map(({ node }) => node), splitRest);
  }

  function renderAbilities() {
    if (skillsAgent !== state.agent) initAbilities();
    freeRow.title.textContent = freeAbility(state.agent);
    freeRow.price.textContent = t('free');
    for (const { item, price, title, minus, plus } of skillNodes) {
      const name = item.slot === 'ability2' ? fill('extraCharge', { name: item.names[lang] }) : item.names[lang];
      price.textContent = String(item.price);
      title.textContent = name;
      minus.setAttribute('aria-label', `${t('remove')} ${name}`);
      plus.setAttribute('aria-label', `${t('purchase')} ${name}`);
    }
  }

  /* O botão de salvar só aparece quando há o que salvar: nota trocada ou compra que ainda não está na lista. */
  function renderSaveButton() {
    const entry = equippedEntry();
    ui.saveCurrentGrade.hidden = entry !== null && entry.grade === ui.currentGrade.value;
  }

  /* Parte da compra montada: única coisa que muda a cada clique em pistol, escudo ou habilidade. */
  function renderCart() {
    for (const [id, { tile, inHand }] of pistolNodes) {
      tile.setAttribute('aria-pressed', String(state.weapon === id));
      inHand.hidden = state.weapon !== id;
    }
    for (const [id, { tile }] of shieldNodes) tile.setAttribute('aria-pressed', String(state.armor === id));
    for (const { item, row, minus, count, plus } of skillNodes) {
      const amount = state.qty[item.id] || 0;
      row.classList.toggle('has-skill', amount > 0);
      minus.disabled = amount === 0;
      plus.disabled = amount >= item.max;
      count.textContent = `${amount}/${item.max}`;
    }

    const key = loadoutKey(state);
    for (const { row, entry } of buyNodes) {
      const isOn = entry.exact ? !state.loadedId && entry.plan.key === key : entry.build.id === state.loadedId && state.loadedId !== '';
      row.setAttribute('aria-pressed', String(isOn));
    }

    const cost = loadoutCost(state);
    for (const { node, priceNow } of splitParts) {
      const price = priceNow();
      sizePart(node, price);
      if (price) node.lastChild.textContent = String(price);
    }
    sizePart(splitRest, BUDGET - cost);

    const entry = equippedEntry();
    ui.creditsRemaining.textContent = String(BUDGET - cost);
    ui.cartBuildName.textContent = entry ? entryName(entry) : loadoutName(state);
    ui.currentGrade.value = entry ? entry.grade : PENDING;
    renderSaveButton();
  }

  /* Agente, lado, mapa, idioma ou notas mudaram? Redesenha tudo. Senão, só o carrinho. */
  function renderShop() {
    if (screen !== 'shop') return;
    const context = [state.agent, state.side, state.map, state.site, lang, revision].join('|');
    if (context !== shopContext) {
      shopContext = context;
      renderSites();
      const entries = currentEntries();
      const rules = activeMapRules();
      renderHeader();
      renderBuys(entries, rules);
      renderPistols(entries, rules);
      renderShields();
      renderAbilities();
      if (dialog === ui.guideDrawer) renderDrawer();
    }
    renderCart();
  }

  /* ===== Navegação ===== */
  const TITLE = document.title;
  let rosterScroll = 0;

  /* O conteúdo é atualizado antes de a tela aparecer: um cálculo de layout em vez de dois.
     Ao voltar, a lista de agentes reaparece na mesma altura, com o foco no agente que estava aberto. */
  function setScreen(next) {
    const inShop = next === 'shop';
    screen = next;
    if (inShop) {
      rosterScroll = window.scrollY; // lida antes de a página mudar: depois custaria um layout a mais
      showHero(state.agent);
      renderShop();
    } else {
      renderProgress();
      filterRoster();
    }
    ui.selection.hidden = inShop;
    ui.shop.hidden = !inShop;
    document.title = inShop ? `${state.agent} | ${TITLE}` : TITLE;
    window.scrollTo({ top: inShop ? 0 : rosterScroll, behavior: 'instant' });
    (inShop ? ui.shopAgentName : roster.get(preview).card).focus({ preventScroll: true });
  }

  function equipBest() {
    const best = currentEntries().find(e => e.grade === 'Recomendada' || e.build.selected);
    if (best) equipEntry(best);
    else clearCart();
  }

  function openShop(name) {
    state.agent = name;
    equipBest();
    save();
    window.history.pushState({ shop: true }, '');
    setScreen('shop');
  }

  /* Fecha a janela aberta; sem nenhuma, volta das compras para os agentes. */
  function goBack() {
    if (closeDialog() || screen !== 'shop') return;
    setScreen('agents');
    if (window.history.state?.shop) window.history.back();
  }

  /* Voltar do navegador (ou o gesto do celular): fecha a janela aberta ou volta aos agentes, em vez de sair do site. */
  function onHistory() {
    const wantsShop = window.history.state?.shop === true;
    if (wantsShop === (screen === 'shop')) return;
    if (wantsShop) setScreen('shop');
    else if (closeDialog()) window.history.pushState({ shop: true }, '');
    else setScreen('agents');
  }

  function changeSide(side) {
    if (side === state.side) return;
    state.side = side;
    equipBest();
    save();
    renderShop();
  }

  /* ===== Janelas =====
     Uma por vez. Com ela aberta, o resto da página fica inerte e parado; ao fechar, o foco volta para onde estava. */
  const page = document.documentElement;
  const backdrop = $$('body > header, body > main, body > footer');
  let dialog = null;
  let opener = null;

  function openDialog(node, first) {
    opener = document.activeElement;
    dialog = node;
    /* Reserva o lugar da barra de rolagem: sem isso a página pula para o lado no Windows. */
    page.style.scrollbarGutter = window.innerWidth > page.clientWidth ? 'stable' : '';
    page.style.overflow = 'hidden';
    for (const part of backdrop) part.inert = true;
    ui.drawerScrim.hidden = node !== ui.guideDrawer;
    node.hidden = false;
    first.focus();
  }

  function closeDialog() {
    if (!dialog) return false;
    dialog.hidden = true;
    ui.drawerScrim.hidden = true;
    dialog = null;
    page.style.scrollbarGutter = '';
    page.style.overflow = '';
    for (const part of backdrop) part.inert = false;
    opener?.focus({ preventScroll: true });
    return true;
  }

  /* ===== Notas e lista completa ===== */
  function rate(build, grade) {
    store.overrides[buildKey(state.agent, state.side, build.id)] = grade === PENDING ? null : grade;
  }

  function addCustomBuild(id, name, cost, grade) {
    if (store.custom.length >= LIMITS.custom) {
      notify(t('customLimit'), true);
      return false;
    }
    const rating = GRADES.includes(grade) ? grade : null;
    store.custom.push({ id, agent: state.agent, side: state.side, name, cost, rating, selected: false, custom: true });
    return true;
  }

  /* A nota vai para a compra que está na tela; se ela ainda não existe, é cadastrada com o nome em português. */
  function saveCurrentGrade() {
    const grade = ui.currentGrade.value;
    const loaded = loadedEntry();
    const targets = loaded ? [loaded] : matchingEntries();
    if (targets.length) {
      for (const { build } of targets) rate(build, grade);
    } else {
      const id = `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      if (!addCustomBuild(id, loadoutName(state, 'pt'), loadoutCost(state), grade)) return;
    }
    ratingsChanged();
    renderShop();
    notify(t('ratingSaved'));
  }

  function openDrawer() {
    renderDrawer();
    openDialog(ui.guideDrawer, ui.btnCloseDrawer);
  }

  function renderDrawer() {
    const filter = ui.drawerGradeFilter.value;
    const entries = currentEntries().filter(({ grade }) => filter === 'Todas' || grade === filter);
    ui.drawerTitle.textContent = `${state.agent}, ${sideName().toLowerCase()}`;
    ui.drawerCount.textContent = fill(entries.length === 1 ? 'oneBuy' : 'buyCount', { n: entries.length });

    const gradeSelect = el('select');
    gradeSelect.append(...[PENDING, ...GRADES].map(grade => new Option(gradeLabel(grade), grade)));
    const action = (name, cls) => {
      const node = button(cls, t(name));
      node.dataset.action = name;
      return node;
    };
    const rows = entries.map(entry => {
      const { build, grade } = entry;
      const name = entryName(entry);
      const row = el('div', 'drawer-item');
      row.dataset.id = build.id;
      const head = el('div', 'drawer-item-head');
      head.append(el('strong', null, name), el('b', null, String(build.cost)));
      const select = gradeSelect.cloneNode(true);
      select.setAttribute('aria-label', name);
      select.value = grade;
      const controls = el('div', 'drawer-item-controls');
      controls.append(select, action('equip', 'solid'));
      if (build.custom) controls.append(action('delete', 'link'));
      row.append(head, controls);
      return row;
    });
    const rating = document.activeElement.closest('.drawer-item')?.dataset.id;
    ui.drawerList.replaceChildren(...(rows.length ? rows : [el('p', 'empty', t('optionsEmpty'))]));
    /* Mudar uma nota reordena a lista: quem usa o teclado continua na mesma compra. */
    rows.find(row => row.dataset.id === rating)?.querySelector('select').focus({ preventScroll: true });
  }

  const drawerEntry = target => {
    const id = target.closest('.drawer-item')?.dataset.id;
    return currentEntries().find(e => e.build.id === id);
  };

  function onDrawerChange(event) {
    const entry = drawerEntry(event.target);
    if (!entry) return;
    rate(entry.build, event.target.value);
    ratingsChanged();
    renderShop();
    notify(t('ratingSaved'));
  }

  function onDrawerClick(event) {
    const action = event.target.closest('button')?.dataset.action;
    const entry = action && drawerEntry(event.target);
    if (!entry) return;
    if (action === 'equip') {
      closeDialog();
      equipEntry(entry);
      renderShop();
    } else if (window.confirm(t('deleteConfirm'))) {
      const { id } = entry.build;
      store.custom = store.custom.filter(b => b.id !== id);
      delete store.overrides[buildKey(state.agent, state.side, id)];
      ratingsChanged();
      renderShop();
    }
  }

  function addCustom(event) {
    event.preventDefault();
    const name = cleanText(ui.newBuyTitle.value, LIMITS.name);
    const cost = Number(ui.newBuyCost.value);
    if (!name || !Number.isInteger(cost) || cost < 0 || cost > BUDGET) {
      notify(t('invalidData'), true);
      return;
    }
    if (buildsOf(state.agent, state.side).some(b => normalize(b.name) === normalize(name))) {
      notify(t('duplicated'), true);
      return;
    }
    if (!addCustomBuild(`custom-${Date.now()}`, name, cost, ui.newBuyRating.value)) return;
    ratingsChanged();
    closeDialog();
    ui.customForm.reset();
    renderShop();
    openDrawer();
    notify(t('buySaved'));
  }

  function resetEdits() {
    if (!window.confirm(t('resetConfirm'))) return;
    store.overrides = Object.create(null);
    store.custom = [];
    ratingsChanged();
    renderShop();
    notify(t('resetDone'));
  }

  /* ===== Backup e cópia ===== */
  function exportData() {
    const backup = {
      app: BACKUP_APP,
      version: DB.version,
      exportedAt: new Date().toISOString(),
      overrides: store.overrides,
      custom: store.custom,
      prefs: store.prefs,
    };
    const href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const link = el('a');
    link.href = href;
    link.download = 'valorant-buy-guide-backup.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    notify(t('exported'));
  }

  function restoreBackup(text) {
    let backup;
    try {
      backup = JSON.parse(text);
    } catch {
      notify(t('fileInvalid'), true);
      return;
    }
    if (!isPlainObject(backup) || backup.app !== BACKUP_APP || !isPlainObject(backup.overrides) || !Array.isArray(backup.custom)) {
      notify(t('fileUnknown'), true);
      return;
    }
    if (!window.confirm(t('confirmImport'))) return;
    const clean = sanitizeStore({ overrides: backup.overrides, custom: backup.custom });
    store.overrides = clean.overrides;
    store.custom = clean.custom;
    ratingsChanged();
    renderShop();
    notify(t('imported'));
  }

  function importData(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > LIMITS.importBytes) {
      notify(t('fileTooLarge'), true);
      return;
    }
    if (!/\.json$/i.test(file.name)) {
      notify(t('fileNotJson'), true);
      return;
    }
    file.text().then(restoreBackup, () => notify(t('fileUnreadable'), true));
  }

  async function copyCurrent() {
    const entry = equippedEntry();
    const message = [
      'VALORANT Pistol Buy Guide',
      `${state.agent} | ${sideName()} | ${mapName()}`,
      entry ? entryName(entry) : loadoutName(state),
      `${loadoutCost(state)} CR`,
      `${t('rating')}: ${gradeLabel(entry ? entry.grade : PENDING)}`,
    ].join('\n');
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(message);
      } else {
        const area = el('textarea');
        area.value = message;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.append(area);
        area.select();
        document.execCommand('copy');
        area.remove();
      }
      notify(t('copied'));
    } catch {
      window.prompt(t('copyPrompt'), message);
    }
  }

  /* ===== Idioma, janelas e eventos ===== */
  function applyLanguage() {
    document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR';
    for (const node of $$('[data-i18n]')) node.textContent = t(node.dataset.i18n);
    for (const node of $$('[data-i18n-label]')) node.setAttribute('aria-label', t(node.dataset.i18nLabel));
    for (const node of $$('[data-i18n-placeholder]')) node.placeholder = t(node.dataset.i18nPlaceholder);
    setActive(ui.langToggle.children, node => node.dataset.lang === lang);
    renderArtStatus();
    renderProgress();
    if (screen === 'shop') renderShop();
    else filterRoster();
  }

  function showImageHelp() {
    ui.imageHelpStatus.textContent = t({ local: 'artLocal', online: 'artOnline' }[media.source] || 'artNone');
    openDialog(ui.imageHelp, ui.imageHelpClose);
  }

  function onKeydown(event) {
    const key = (event.key || '').toLowerCase();
    if (key === 'escape') {
      goBack();
      return;
    }
    const typing = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    const inModal = dialog === ui.customModal || dialog === ui.imageHelp;
    if (typing || inModal || event.ctrlKey || event.metaKey || event.altKey) return;
    if (key === 'b') {
      event.preventDefault();
      if (screen === 'agents') openShop(preview);
      else goBack();
    } else if (key === '/' && screen === 'agents') {
      event.preventDefault();
      ui.agentSearch.focus();
    }
  }

  function bindEvents() {
    const onClick = (node, handler) => node.addEventListener('click', handler);
    const onPick = (group, attribute, handler) => onClick(group, event => {
      const value = event.target.closest('button')?.dataset[attribute];
      if (value) handler(value);
    });

    onClick(ui.navHome, goBack);
    onClick(ui.artStatus, showImageHelp);
    onPick(ui.langToggle, 'lang', value => {
      if (value === lang) return;
      lang = value;
      save();
      applyLanguage();
    });
    onClick(ui.btnExport, exportData);
    onClick(ui.btnImport, () => ui.fileImport.click());
    ui.fileImport.addEventListener('change', importData);

    ui.agentSearch.addEventListener('input', filterRoster);
    onPick(ui.roleFilters, 'role', value => {
      roleFilter = value;
      filterRoster();
    });
    onClick(ui.lockAgent, () => openShop(preview));

    onClick(ui.btnBack, goBack);
    onPick(ui.sideTabs, 'side', changeSide);
    ui.mapSelect.addEventListener('change', () => {
      state.map = ui.mapSelect.value;
      state.site = ALL;
      save();
      renderShop();
    });
    ui.siteSelect.addEventListener('change', () => {
      state.site = ui.siteSelect.value;
      renderShop();
    });
    onClick(ui.btnClearCart, () => {
      clearCart();
      renderShop();
    });
    onClick(ui.btnCopyBuild, copyCurrent);
    onClick(ui.saveCurrentGrade, saveCurrentGrade);
    ui.currentGrade.addEventListener('change', renderSaveButton);

    onClick(ui.btnGuide, openDrawer);
    onClick(ui.btnCloseDrawer, closeDialog);
    onClick(ui.drawerScrim, closeDialog);
    ui.drawerGradeFilter.addEventListener('change', renderDrawer);
    ui.drawerList.addEventListener('change', onDrawerChange);
    onClick(ui.drawerList, onDrawerClick);
    onClick(ui.btnReset, resetEdits);
    onClick(ui.btnAddBuild, () => {
      closeDialog();
      openDialog(ui.customModal, ui.newBuyTitle);
    });
    ui.customForm.addEventListener('submit', addCustom);

    for (const [modal, ...closers] of [[ui.customModal, ui.btnModalClose, ui.btnCancelModal], [ui.imageHelp, ui.imageHelpClose]]) {
      onClick(modal, event => {
        if (event.target === modal || closers.includes(event.target)) closeDialog();
      });
    }
    document.addEventListener('keydown', onKeydown);
    window.addEventListener('popstate', onHistory);
  }

  /* ===== Início ===== */
  ui.mapSelect.append(...DB.maps.map(map => new Option(map, map)));
  initRoleFilters();
  initRoster();
  initShop();
  bindEvents();
  applyLanguage();
  window.history.scrollRestoration = 'manual'; // recarregar volta ao topo da lista de agentes
  if (window.history.state?.shop) window.history.replaceState(null, '');
  setTimeout(artUnavailable, 8000);
})();
