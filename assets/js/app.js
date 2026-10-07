
/* ---------------- Constantes ---------------- */
var PALETTE = ["#E5484D","#E56B5D","#E87922","#C96A3D","#D49A00","#B89B16","#46A758","#3E7C59","#2AAFA3","#258F9C","#3478F6","#2997C8","#3158B7","#5750C9","#7E57C2","#9B51C7","#C23A9A","#D9468A","#C94F76","#9A6842","#59636E","#7A7F87","#52606D","#7A5C9E"];
var DEFAULT_CATEGORIES = [
  { id: "estudos", name: "Estudos", color: PALETTE[0] },
  { id: "trabalho", name: "Trabalho", color: PALETTE[1] },
  { id: "pessoal", name: "Pessoal", color: PALETTE[2] },
  { id: "projetos", name: "Projetos", color: PALETTE[3] }
];
var NOTE_COLORS = ["#FFF3A3","#FFD1DC","#C9E7FF","#D4F5D4","#FFDDB3","#E3D7FF"];
var ACCENT_PRESETS = {
  blue:   { light: "#007AFF", dark: "#0A84FF" },
  indigo: { light: "#5856D6", dark: "#5E5CE6" },
  purple: { light: "#AF52DE", dark: "#BF5AF2" },
  pink:   { light: "#FF2D55", dark: "#FF375F" },
  red:    { light: "#FF3B30", dark: "#FF453A" },
  orange: { light: "#FF9500", dark: "#FF9F0A" },
  green:  { light: "#34C759", dark: "#32D74B" },
  teal:   { light: "#30B0C7", dark: "#40C8DE" }
};
function hexToRgba(hex, alpha){
  var h = hex.replace("#","");
  var r = parseInt(h.substring(0,2),16), g = parseInt(h.substring(2,4),16), b = parseInt(h.substring(4,6),16);
  return "rgba("+r+","+g+","+b+","+alpha+")";
}
function applyAccentColor(){
  var preset = ACCENT_PRESETS[state.accentColor] || ACCENT_PRESETS.blue;
  var hex = state.theme === "dark" ? preset.dark : preset.light;
  document.documentElement.style.setProperty("--accent", hex);
  document.documentElement.style.setProperty("--accent-soft", hexToRgba(hex, state.theme === "dark" ? 0.22 : 0.12));
}
var FIN_DEFAULT_CATEGORIES = [
  { id: "alimentacao", name: "Alimentação", color: PALETTE[4], budget: null },
  { id: "transporte", name: "Transporte", color: PALETTE[0], budget: null },
  { id: "moradia", name: "Moradia", color: PALETTE[5], budget: null },
  { id: "lazer", name: "Lazer", color: PALETTE[3], budget: null },
  { id: "faculdade", name: "Faculdade", color: PALETTE[7], budget: null },
  { id: "salario", name: "Salário", color: PALETTE[2], budget: null },
  { id: "outros", name: "Outros", color: PALETTE[6], budget: null }
];
var WEEKDAYS = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
var MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
var WEEKDAY_LONG = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];

var ICONS = {
  dashboard: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  calendar: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  tasks: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  sun: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  plus: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  x: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  trash: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  check: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><polyline points="20 6 9 17 4 12"/></svg>',
  left: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="15 18 9 12 15 6"/></svg>',
  right: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="9 18 15 12 9 6"/></svg>',
  wallet: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',
  notes: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></svg>'
};

/* ---------------- Helpers de data ---------------- */
function pad(n){ return String(n).padStart(2,"0"); }
function toISO(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function todayISO(){ return toISO(new Date()); }
function fromISO(iso){ var p = iso.split("-").map(Number); return new Date(p[0], p[1]-1, p[2]); }
function formatLongDate(iso){ var d = fromISO(iso); return WEEKDAY_LONG[d.getDay()]+", "+d.getDate()+" de "+MONTHS[d.getMonth()].toLowerCase(); }
function formatShortDate(iso){ var d = fromISO(iso); return pad(d.getDate())+" "+MONTHS[d.getMonth()].slice(0,3).toLowerCase(); }
function formatContextualDate(iso){
  var target = fromISO(iso);
  var todayDate = fromISO(today);
  var diff = Math.round((target - todayDate) / 86400000);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff >= 2 && diff <= 7) return ["dom","seg","ter","qua","qui","sex","sáb"][target.getDay()];
  return formatShortDate(iso);
}
function addMonthsToISO(iso, n){
  var d = fromISO(iso);
  var targetY = d.getFullYear();
  var targetM = d.getMonth() + n;
  while (targetM > 11) { targetM -= 12; targetY++; }
  var daysInTarget = new Date(targetY, targetM+1, 0).getDate();
  var finalDay = Math.min(d.getDate(), daysInTarget);
  return toISO(new Date(targetY, targetM, finalDay));
}
function addDaysToISO(iso, n){
  var d = fromISO(iso);
  return toISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}
function easterSunday(year){
  // Algoritmo gregoriano de Meeus/Jones/Butcher.
  var a = year % 19, b = Math.floor(year / 100), c = year % 100;
  var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var month = Math.floor((h + l - 7 * m + 114) / 31);
  var day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
function getPortoAlegreHolidays(year){
  var easter = easterSunday(year);
  function shiftedEaster(days){ return toISO(new Date(year, easter.getMonth(), easter.getDate() + days)); }
  var holidays = [
    { date: year+"-01-01", name: "Confraternização Universal", scope: "Nacional" },
    { date: year+"-02-02", name: "Nossa Senhora dos Navegantes e Iemanjá", scope: "Porto Alegre" },
    { date: shiftedEaster(-2), name: "Sexta-feira da Paixão", scope: "Porto Alegre" },
    { date: year+"-04-21", name: "Tiradentes", scope: "Nacional" },
    { date: year+"-05-01", name: "Dia do Trabalho", scope: "Nacional" },
    { date: shiftedEaster(60), name: "Corpus Christi", scope: "Porto Alegre" },
    { date: year+"-09-07", name: "Independência do Brasil", scope: "Nacional" },
    { date: year+"-09-20", name: "Revolução Farroupilha", scope: "Rio Grande do Sul" },
    { date: year+"-10-12", name: "Nossa Senhora Aparecida", scope: "Nacional" },
    { date: year+"-11-02", name: "Finados", scope: "Nacional" },
    { date: year+"-11-15", name: "Proclamação da República", scope: "Nacional" },
    { date: year+"-11-20", name: "Dia da Consciência Negra", scope: "Nacional" },
    { date: year+"-12-25", name: "Natal", scope: "Nacional" }
  ];
  return holidays;
}
function makeId(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); return "id-"+Math.random().toString(36).slice(2,11); }
function escapeHtml(s){ var d = document.createElement("div"); d.innerText = s == null ? "" : s; return d.innerHTML; }
function formatBRL(n){
  n = Math.round((n + Number.EPSILON) * 100) / 100;
  var neg = n < 0;
  var parts = Math.abs(n).toFixed(2).split(".");
  var withThousands = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (neg ? "-" : "") + "R$ " + withThousands + "," + parts[1];
}

/* ---------------- Armazenamento: cache local + nuvem (Supabase) ---------------- */

// >>> COLE AQUI OS DADOS DO SEU PROJETO SUPABASE (Project Settings > API) <<<
var SUPABASE_URL = "https://weggoskpexqhtpuiimgh.supabase.co";
var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ2dvc2twZXhxaHRwdWlpbWdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMjg3ODMsImV4cCI6MjEwNDgwNDc4M30.xmFGUnnOP5LN2oqaiBHHSCaoFWjb9rOyBcAph4szeZ8";

var supabaseClient = (window.supabase && SUPABASE_URL.indexOf("http") === 0 && SUPABASE_ANON_KEY.length > 20)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

var currentUser = null;
var authError = "";
var authBusy = false;

var storageOK = true;
try { localStorage.setItem("__test__","1"); localStorage.removeItem("__test__"); } catch(e){ storageOK = false; }

function loadJSON(key, fallback){
  if (!storageOK) return fallback;
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(e){ return fallback; }
}
function save(key, value){
  if (!storageOK) return;
  try { localStorage.setItem(key, JSON.stringify(value)); } catch(e){}
}

async function fetchKV(key){
  if (!supabaseClient || !currentUser) return undefined;
  try {
    var res = await supabaseClient
      .from("kv_store")
      .select("value")
      .eq("user_id", currentUser.id)
      .eq("key", key)
      .maybeSingle();
    if (res.error) {
      console.error("Erro ao carregar "+key+" do Supabase:", res.error);
      return undefined;
    }
    if (!res.data) return undefined;
    return res.data.value;
  } catch(e){
    console.error("Erro ao carregar "+key+" do Supabase:", e);
    return undefined;
  }
}
async function saveKV(key, value){
  if (!supabaseClient || !currentUser) return false;
  try {
    var res = await supabaseClient.from("kv_store").upsert({
      user_id: currentUser.id,
      key: key,
      value: value,
      updated_at: new Date().toISOString()
    });
    if (res.error) {
      console.error("Erro ao salvar "+key+" no Supabase:", res.error);
      return false;
    }
    return true;
  } catch(e){
    console.error("Erro ao salvar "+key+" no Supabase:", e);
    return false;
  }
}

// Carrega: tenta a nuvem primeiro (e já atualiza o cache local); se falhar, usa o cache local
async function loadData(key, fallback){
  var local = loadJSON(key, fallback);
  if (supabaseClient) {
    var remote = await fetchKV(key);
    if (remote !== undefined) { save(key, remote); return remote; }
  }
  return local;
}
// Salva: grava local na hora e manda pra nuvem em segundo plano
function persist(key, value){
  save(key, value);
  if (supabaseClient && currentUser) {
    saveKV(key, value).then(function(ok){
      if (ok) {
        syncStatus = "ok";
      } else {
        syncStatus = "error";
      }
      // Não recria a interface durante edição de notas: o contenteditable
      // precisa permanecer no DOM para não perder foco/cursor.
      if (key !== "agenda-notes" && !state.catManager && !state.modal && !state.finModal && !state.holidayModal) renderShell();
    });
  }
}

/* ---------------- Estado ---------------- */
var today = todayISO();
var loaded = false;
var notesDirtyFromRemote = false;
var noteDragState = null;
var noteResizeState = null;
var syncStatus = supabaseClient ? "connecting" : "not-configured"; // connecting | ok | error | not-configured
var state = {
  theme: "light",
  view: "dashboard",
  tasks: [],
  categories: DEFAULT_CATEGORIES,
  calMonth: (function(){ var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })(),
  taskFilter: { cat: "all", status: "pending" },
  taskCatFilterOpen: false,
  modal: null, // { editingId: string|null, defaultDate: string|null }
  finCategories: FIN_DEFAULT_CATEGORIES,
  finTransactions: [],
  finMonth: (function(){ var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })(),
  finFilter: { cat: "all", type: "all" },
  finModal: null, // { editingId: string|null }
  catManager: null, // 'task' | 'fin' | null
  notes: [],
  userHolidays: [],
  holidayModal: null, // { editingId: string|null }
  accentColor: "blue"
};

function catById(id){ return state.categories.find(function(c){ return c.id === id; }) || state.categories[0]; }
function finCatById(id){ return state.finCategories.find(function(c){ return c.id === id; }) || state.finCategories[0]; }
function categoriesAlpha(list){ return list.slice().sort(function(a,b){ return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }); }); }

function saveTasks(){ persist("agenda-tasks", state.tasks); }
function saveCategories(){ persist("agenda-categories", state.categories); }
function saveTheme(){ persist("agenda-theme", state.theme); }
function saveFinCategories(){ persist("agenda-fin-categories", state.finCategories); }
function saveFinTransactions(){ persist("agenda-fin-transactions", state.finTransactions); }
function saveNotes(){ persist("agenda-notes", state.notes); }
function saveUserHolidays(){ persist("agenda-holidays", state.userHolidays); }
function saveAccentColor(){ persist("agenda-accent-color", state.accentColor); }

async function initApp(){
  if (supabaseClient) {
    var sessionResult = await supabaseClient.auth.getSession();
    if (sessionResult.error) {
      authError = "Não foi possível verificar a sessão.";
      renderLogin();
      return;
    }
    currentUser = sessionResult.data.session ? sessionResult.data.session.user : null;
    if (!currentUser) {
      loaded = false;
      renderLogin();
      return;
    }
    renderShell(); // mostra tela de carregamento enquanto busca na nuvem
  }
  try {
    var r = await Promise.all([
      loadData("agenda-theme", "light"),
      loadData("agenda-tasks", []),
      loadData("agenda-categories", DEFAULT_CATEGORIES),
      loadData("agenda-fin-transactions", []),
      loadData("agenda-fin-categories", FIN_DEFAULT_CATEGORIES),
      loadData("agenda-notes", []),
      loadData("agenda-accent-color", "blue"),
      loadData("agenda-holidays", [])
    ]);
    state.theme = r[0]; state.tasks = r[1]; state.categories = r[2]; state.finTransactions = r[3]; state.finCategories = r[4]; state.notes = r[5]; state.accentColor = r[6]; state.userHolidays = Array.isArray(r[7]) ? r[7] : [];
    var migrated = false;
    state.notes.forEach(function(n, i){
      if (n.x === undefined || n.x === null) {
        n.x = 20 + (i % 4) * 240;
        n.y = 20 + Math.floor(i / 4) * 240;
        migrated = true;
      }
      if (n.y === undefined || n.y === null) { n.y = 20 + Math.floor(i / 4) * 240; migrated = true; }
      if (n.w === undefined || n.w === null) { n.w = 220; migrated = true; }
      if (n.h === undefined || n.h === null) { n.h = 220; migrated = true; }
      if (n.color == null) { n.color = NOTE_COLORS[i % NOTE_COLORS.length]; migrated = true; }
      if (n.contentHtml == null) { n.contentHtml = escapeHtml(n.content || "").replace(/\n/g, "<br>"); migrated = true; }
    });
    if (migrated) saveNotes();
    syncStatus = supabaseClient ? "ok" : "not-configured";
  } catch(e) {
    syncStatus = supabaseClient ? "error" : "not-configured";
  }
  loaded = true;
  renderShell();
  subscribeRealtime();
}

function subscribeRealtime(){
  if (!supabaseClient) return;
  supabaseClient.channel("kv_store_changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "kv_store" }, function(payload){
      var row = payload.new || payload.old;
      if (!row) return;
      var key = row.key, value = payload.new ? payload.new.value : null;
      if (key === "agenda-theme" && value != null) state.theme = value;
      else if (key === "agenda-tasks") { state.tasks = value || []; save(key, state.tasks); }
      else if (key === "agenda-categories") { state.categories = value || DEFAULT_CATEGORIES; save(key, state.categories); }
      else if (key === "agenda-fin-transactions") { state.finTransactions = value || []; save(key, state.finTransactions); }
      else if (key === "agenda-fin-categories") { state.finCategories = value || FIN_DEFAULT_CATEGORIES; save(key, state.finCategories); }
      else if (key === "agenda-notes") {
        // Durante a edição de uma nota, não substitui o estado/DOM local por
        // um evento realtime que possa chegar enquanto o usuário digita.
        var ae = document.activeElement;
        var editingNote = ae && ae.closest ? ae.closest(".aa-note-body") : null;
        var gesturing = noteDragState || noteResizeState;
        if (!editingNote && !gesturing) {
          state.notes = value || [];
          save(key, state.notes);
          notesDirtyFromRemote = false;
        } else {
          // Marca para atualizar assim que o usuário terminar de editar.
          notesDirtyFromRemote = true;
        }
      }
      else if (key === "agenda-accent-color" && value != null) { state.accentColor = value; save(key, state.accentColor); }
      else if (key === "agenda-holidays") { state.userHolidays = value || []; save(key, state.userHolidays); }
      // Só evita o re-render se o usuário estiver de fato editando/arrastando uma nota.
      var activeEl = document.activeElement;
      var isEditingNote = activeEl && activeEl.closest ? activeEl.closest(".aa-note-body") : null;
      if (key !== "agenda-notes" || (!isEditingNote && !noteDragState && !noteResizeState)) renderShell();
    })
    .subscribe();
}



/* ---------------- Componentes de HTML ---------------- */
function groupByCategory(taskList){
  var groups = {};
  taskList.forEach(function(t){
    if (!groups[t.category]) groups[t.category] = [];
    groups[t.category].push(t);
  });
  var catIds = Object.keys(groups);
  catIds.sort(function(a,b){ return catById(a).name.localeCompare(catById(b).name, "pt-BR", { sensitivity: "base" }); });
  return catIds.map(function(id){ return { cat: catById(id), tasks: groups[id] }; });
}
function noDateGroupedHTML(taskList, opts){
  var groups = groupByCategory(taskList);
  opts = Object.assign({}, opts || {}, { compactCategory: true });
  // Mantemos o agrupamento por categoria na ordem, mas sem cabeçalhos:
  // a própria tag de cada tarefa identifica a categoria.
  return groups.map(function(g){
    return g.tasks.map(function(t){ return taskRowHTML(t, opts); }).join("");
  }).join("");
}

function taskRowHTML(t, opts){
  opts = opts || {};
  var cat = catById(t.category);
  var dateBadge = "";
  if (opts.showDate && t.date) {
    var displayDate = opts.contextualDate ? formatContextualDate(t.date) : formatShortDate(t.date);
    dateBadge = '<span class="aa-date-badge '+(opts.overdue?"overdue":"")+'">'+displayDate+'</span>';
  }
  return (
    '<div class="aa-task-row" tabindex="0" data-task-id="'+t.id+'" aria-label="'+escapeHtml(t.title)+'">' +
      '<button class="aa-check '+(t.done?"done":"")+'" data-action="toggle-done" data-id="'+t.id+'">'+(t.done?ICONS.check:"")+'</button>' +
      (opts.compactCategory ? '' : '<span class="aa-dot" style="background:'+cat.color+'"></span>') +
      '<span class="aa-task-content">' +
        '<span class="aa-task-title '+(t.done?"done":"")+'" data-action="edit-task" data-id="'+t.id+'">'+escapeHtml(t.title)+'</span>' +
        (t.notes ? '<span class="aa-task-notes">'+escapeHtml(t.notes)+'</span>' : '') +
      '</span>' +
      '<span class="aa-task-meta">' +
        '<span class="aa-cat-chip" style="background:'+cat.color+'">'+escapeHtml(cat.name)+'</span>' +
        dateBadge +
      '</span>' +
      '<button class="aa-del-btn" data-action="delete-task" data-id="'+t.id+'">'+ICONS.trash+'</button>' +
    '</div>'
  );
}

function renderLogin(){
  var app = document.getElementById("app");
  document.documentElement.setAttribute("data-theme", "light");
  app.innerHTML =
    '<div class="aa-auth-page">' +
      '<form class="aa-auth-card" id="auth-login-form">' +
        '<h1>Agenda</h1>' +
        '<p>Entre para acessar sua agenda em qualquer dispositivo.</p>' +
        '<div class="aa-auth-field"><label for="auth-email">E-mail</label><input id="auth-email" type="email" autocomplete="email" required></div>' +
        '<div class="aa-auth-field"><label for="auth-password">Senha</label><input id="auth-password" type="password" autocomplete="current-password" required></div>' +
        '<button class="aa-auth-btn" type="submit" '+(authBusy?'disabled':'')+'>'+(authBusy?'Entrando…':'Entrar')+'</button>' +
        '<div class="aa-auth-error">'+escapeHtml(authError)+'</div>' +
      '</form>' +
    '</div>';
}

function renderShell(){
  var app = document.getElementById("app");

  if (!loaded) {
    document.documentElement.setAttribute("data-theme", state.theme);
    app.innerHTML = '<div class="aa-loading">Sincronizando com a nuvem…</div>';
    return;
  }

  var statusLabel = syncStatus === "ok" ? "Sincronizado" : syncStatus === "connecting" ? "Conectando…" : syncStatus === "error" ? "Sem conexão com a nuvem" : "Modo local";
  var currentAccentHex = state.theme === "dark" ? (ACCENT_PRESETS[state.accentColor]||ACCENT_PRESETS.blue).dark : (ACCENT_PRESETS[state.accentColor]||ACCENT_PRESETS.blue).light;
  var accentSwatches = Object.keys(ACCENT_PRESETS).map(function(key){
    var hex = state.theme === "dark" ? ACCENT_PRESETS[key].dark : ACCENT_PRESETS[key].light;
    return '<button type="button" class="aa-accent-swatch '+(state.accentColor===key?"selected":"")+'" style="background:'+hex+'" data-action="set-accent" data-accent="'+key+'" title="'+key+'"></button>';
  }).join("");

  app.innerHTML =
    '<div class="aa-sidebar">' +
      '<div class="aa-brand">Agenda</div>' +
      '<nav class="aa-nav">' +
        navBtn("dashboard","dashboard","Painel") +
        navBtn("calendar","calendar","Calendário") +
        navBtn("finance","wallet","Finanças") +
        navBtn("notes","notes","Notas") +
        navBtn("tasks","tasks","Tarefas") +
      '</nav>' +
      '<div class="aa-settings">' +
        '<button class="aa-settings-trigger '+(settingsOpen?"open":"")+'" data-action="toggle-settings" aria-expanded="'+(settingsOpen?"true":"false")+'" aria-label="Abrir opções">' +
          '<span class="aa-settings-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
          '<span class="aa-settings-label">Opções</span>' +
          '<svg class="aa-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</button>' +
        (settingsOpen ? '<div class="aa-settings-panel">' +
          '<button class="aa-settings-item" data-action="toggle-theme">' +
            '<span class="aa-settings-item-icon">'+(state.theme==="light" ? ICONS.moon : ICONS.sun)+'</span>' +
            '<span class="aa-settings-item-label">'+(state.theme==="light" ? "Modo escuro" : "Modo claro")+'</span>' +
          '</button>' +
          '<button class="aa-settings-item" data-action="toggle-accent-picker">' +
            '<span class="aa-settings-color" style="background:'+currentAccentHex+'"></span>' +
            '<span class="aa-settings-item-label">Cor de destaque</span>' +
            '<span class="aa-settings-item-value">'+state.accentColor+'</span>' +
          '</button>' +
          (accentPickerOpen ? '<div class="aa-accent-dropdown">'+accentSwatches+'</div>' : '') +
          '<div class="aa-settings-divider"></div>' +
          '<div class="aa-settings-item aa-settings-sync">' +
            '<span class="aa-settings-item-icon">'+(syncStatus==="error"?'!':'☁')+'</span>' +
            '<span class="aa-settings-item-label">'+statusLabel+'</span>' +
          '</div>' +
          (currentUser ? '<div class="aa-settings-divider"></div><button class="aa-settings-item aa-settings-logout" data-action="logout"><span class="aa-settings-item-icon">↪</span><span class="aa-settings-item-label">Sair</span></button>' : '') +
        '</div>' : '') +
      '</div>' +
    '</div>' +
    '<div class="aa-main">' +
      (syncStatus === "not-configured" ? '<div class="aa-banner">Sincronização com a nuvem não configurada — dados salvos só neste navegador.</div>' : "") +
      '<header class="aa-topbar">' +
        '<div>' +
          '<h1>'+viewTitle()+'</h1>' +
          '<p>'+formatLongDate(today)+'</p>' +
        '</div>' +
        (state.view === "notes" ? "" : '<button class="aa-add-btn" data-action="open-add">'+ICONS.plus+' '+(state.view==="finance"?"Nova transação":"Nova tarefa")+'</button>') +
      '</header>' +
      '<div class="aa-content" id="content"></div>' +
    '</div>' +
    (state.modal ? modalHTML() : (state.finModal ? finModalHTML() : (state.holidayModal ? holidayModalHTML() : "")));

  document.documentElement.setAttribute("data-theme", state.theme);
  applyAccentColor();
  renderContent();
}

function navBtn(view, icon, label){
  return '<button class="aa-nav-btn '+(state.view===view?"active":"")+'" data-action="set-view" data-view="'+view+'">'+ICONS[icon]+'<span class="aa-label">'+label+'</span></button>';
}
function viewTitle(){
  if (state.view === "dashboard") return "Painel";
  if (state.view === "calendar") return "Calendário";
  if (state.view === "finance") return "Finanças";
  if (state.view === "notes") return "Notas";
  return "Tarefas";
}

function renderContent(){
  var el = document.getElementById("content");
  if (state.view === "dashboard") el.innerHTML = dashboardHTML();
  else if (state.view === "calendar") el.innerHTML = calendarHTML();
  else if (state.view === "finance") el.innerHTML = financeHTML();
  else if (state.view === "notes") { el.innerHTML = notesHTML(); setupNoteResizeObservers(); }
  else el.innerHTML = tasksViewHTML();
}

/* ---------------- Painel ---------------- */
function getWeekEndISO(){
  var d = fromISO(today);
  var dow = d.getDay(); // 0 (dom) .. 6 (sáb)
  var end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (6 - dow));
  return toISO(end);
}

function dashboardHTML(){
  var todays = state.tasks.filter(function(t){ return t.date === today && !t.done; });
  var overdue = state.tasks.filter(function(t){ return t.date && t.date < today && !t.done; });
  var noDate = state.tasks.filter(function(t){ return !t.date && !t.done; });
  var weekEnd = getWeekEndISO();
  var next7End = toISO(new Date(fromISO(today).getFullYear(), fromISO(today).getMonth(), fromISO(today).getDate() + 7));
  var thisWeek = state.tasks
    .filter(function(t){ return t.date && t.date > today && t.date <= weekEnd && !t.done; })
    .sort(function(a,b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  // Mostra no mesmo painel o que vem depois desta semana, desde que esteja
  // dentro dos próximos 7 dias a partir de hoje.
  var upcoming = state.tasks
    .filter(function(t){ return t.date && t.date > weekEnd && t.date <= next7End && !t.done; })
    .sort(function(a,b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var pending = state.tasks.filter(function(t){ return !t.done; }).length;
  var doneToday = state.tasks.filter(function(t){ return t.done && t.date === today; }).length;

  return (
    '<div class="aa-stats-row">' +
      statCard(todays.length, "para hoje") +
      statCard(thisWeek.length, "restantes na semana") +
      statCard(overdue.length, "atrasadas") +
      statCard(doneToday, "concluídas hoje") +
    '</div>' +
    '<div class="aa-panels">' +
      '<div class="aa-panel aa-panel-link" data-action="goto-view" data-view="tasks">' +
        '<h2>Sem data '+ICONS.right+'</h2>' +
        (noDate.length ? noDateGroupedHTML(noDate) : '<div class="empty">Nada por aqui.</div>') +
        '<div class="aa-quickadd" data-action="noop">' +
          '<input type="text" id="quickadd-nodate-input" placeholder="Adicionar tarefa sem data…">' +
          '<button data-action="quick-add-nodate">Adicionar</button>' +
        '</div>' +
      '</div>' +
      '<div class="aa-panel aa-panel-link" data-action="goto-view" data-view="calendar">' +
        '<h2>Hoje '+ICONS.right+'</h2>' +
        (todays.length ? todays.map(function(t){ return taskRowHTML(t); }).join("") : '<div class="empty">Nada marcado para hoje.</div>') +
        '<div class="aa-quickadd" data-action="noop">' +
          '<input type="text" id="quickadd-input" placeholder="Adicionar tarefa rápida para hoje…">' +
          '<button data-action="quick-add">Adicionar</button>' +
        '</div>' +
      '</div>' +
      '<div class="aa-panel aa-panel-link" data-action="goto-view" data-view="calendar">' +
        '<h2>Essa semana '+ICONS.right+'</h2>' +
        (thisWeek.length ? thisWeek.map(function(t){ return taskRowHTML(t, { showDate: true, contextualDate: true }); }).join("") : '<div class="empty">Nada mais marcado para essa semana.</div>') +
        '<div class="aa-panel-divider"></div>' +
        '<h2 class="aa-panel-subheading">A seguir</h2>' +
        (upcoming.length ? upcoming.map(function(t){ return taskRowHTML(t, { showDate: true, contextualDate: true }); }).join("") : '<div class="empty">Nada programado para os próximos dias.</div>') +
      '</div>' +
      '<div class="aa-panel aa-panel-link" data-action="goto-view" data-view="calendar">' +
        '<h2>Atrasadas '+ICONS.right+'</h2>' +
        (overdue.length ? overdue.map(function(t){ return taskRowHTML(t, { showDate: true, overdue: true }); }).join("") : '<div class="empty">Nenhuma tarefa atrasada.</div>') +
      '</div>' +
      '<div class="aa-panel aa-panel-link" data-action="goto-view" data-view="finance" style="grid-column: span 2">' +
        '<h2>Saldo mês a mês '+ICONS.right+'</h2>' +
        balanceHistoryHTML() +
      '</div>' +
    '</div>'
  );
}
function statCard(num, lbl){
  return '<div class="aa-stat-card"><div class="num">'+num+'</div><div class="lbl">'+lbl+'</div></div>';
}

/* ---------------- Calendário ---------------- */
function calendarHTML(){
  var y = state.calMonth.y, m = state.calMonth.m;
  var firstOfMonth = new Date(y, m, 1);
  var daysInMonth = new Date(y, m+1, 0).getDate();
  var leading = firstOfMonth.getDay();
  var daysInPrevMonth = new Date(y, m, 0).getDate();

  var cells = [];
  for (var i = leading - 1; i >= 0; i--) cells.push({ day: daysInPrevMonth - i, outside: true, iso: null });
  for (var d = 1; d <= daysInMonth; d++) cells.push({ day: d, outside: false, iso: toISO(new Date(y, m, d)) });
  var nextDay = 1;
  while (cells.length % 7 !== 0) { cells.push({ day: nextDay++, outside: true, iso: null }); }

  var tasksByDate = {};
  state.tasks.forEach(function(t){
    if (!t.date) return;
    if (!tasksByDate[t.date]) tasksByDate[t.date] = [];
    tasksByDate[t.date].push(t);
  });
  var holidaysByDate = {};
  getPortoAlegreHolidays(y).forEach(function(holiday){
    if (!holidaysByDate[holiday.date]) holidaysByDate[holiday.date] = [];
    holidaysByDate[holiday.date].push(holiday);
  });
  state.userHolidays.forEach(function(holiday){
    var holidayDate = holiday.date || "";
    var dateForYear = holiday.yearly && /^\d{4}-\d{2}-\d{2}$/.test(holidayDate)
      ? y+holidayDate.slice(4)
      : holidayDate;
    if (dateForYear.slice(0,4) !== String(y)) return;
    if (holiday.yearly && dateForYear.slice(5,7) === "02" && dateForYear.slice(8,10) === "29" && !((y%4===0 && y%100!==0) || y%400===0)) return;
    if (!holidaysByDate[dateForYear]) holidaysByDate[dateForYear] = [];
    holidaysByDate[dateForYear].push({ name: holiday.name, scope: "Pessoal", id: holiday.id });
  });

  var grid = WEEKDAYS.map(function(w){ return '<div class="aa-cal-weekday">'+w+'</div>'; }).join("");
  grid += cells.map(function(c){
    var dayTasks = c.iso ? (tasksByDate[c.iso] || []) : [];
    var dayHolidays = c.iso ? (holidaysByDate[c.iso] || []) : [];
    var visible = dayTasks.slice(0,3);
    var extra = dayTasks.length - visible.length;
    var chips = visible.map(function(t){
      var cat = catById(t.category);
      return '<span class="aa-cal-chip '+(t.done?"done":"")+'" style="background:'+cat.color+'" data-action="edit-task" data-id="'+t.id+'" data-stop="1" title="'+escapeHtml(t.title)+'">'+escapeHtml(t.title)+'</span>';
    }).join("");
    var holidayChips = dayHolidays.map(function(holiday){
      return '<span class="aa-cal-holiday '+(holiday.id?'custom':'')+'" '+(holiday.id?'data-action="edit-user-holiday" data-id="'+escapeHtml(holiday.id)+'"':'')+' data-stop="1" title="Feriado — '+escapeHtml(holiday.scope)+(holiday.id?' · clique para editar':'')+'">'+escapeHtml(holiday.name)+'</span>';
    }).join("");
    var more = extra > 0 ? '<span class="aa-cal-more">+'+extra+' mais</span>' : "";
    return (
      '<div class="aa-cal-cell '+(c.outside?"outside":"")+'" '+(c.iso ? 'data-action="add-on-day" data-date="'+c.iso+'"' : "")+'>' +
        '<span class="aa-cal-daynum '+(c.iso===today?"today":"")+'">'+c.day+'</span>' +
        '<div class="aa-cal-tasks">'+holidayChips+chips+more+'</div>' +
      '</div>'
    );
  }).join("");

  return (
    '<div class="aa-cal-header">' +
      '<h2>'+MONTHS[m].toLowerCase()+' '+y+'</h2>' +
      '<div class="aa-cal-nav">' +
        '<button type="button" class="aa-cal-add-holiday" data-action="open-holiday-modal" title="Adicionar feriado pessoal">+ Feriado</button>' +
        '<button data-action="prev-month">'+ICONS.left+'</button>' +
        '<button data-action="next-month">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-cal-grid">'+grid+'</div>'
  );
}

/* ---------------- Lista de tarefas ---------------- */
function tasksViewHTML(){
  var f = state.taskFilter;
  var list = state.tasks
    .filter(function(t){ return f.cat === "all" || t.category === f.cat; })
    .filter(function(t){ if (f.status === "all") return true; if (f.status === "pending") return !t.done; return t.done; })
    .sort(function(a,b){
      if (a.date && b.date) return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });

  var statusFilters =
    filterChip("pending","Pendentes", f.status==="pending","status") +
    filterChip("done","Concluídas", f.status==="done","status") +
    filterChip("all","Todas", f.status==="all","status");

  var selectedCat = f.cat === "all" ? null : catById(f.cat);
  var categoryLabel = selectedCat ? selectedCat.name : "Todas categorias";
  var categoryDot = selectedCat ? '<span class="aa-dot" style="background:'+selectedCat.color+';width:7px;height:7px"></span>' : '';
  var categoryOptions = '<button type="button" class="aa-category-filter-option '+(f.cat==="all"?"selected":"")+'" data-action="filter-cat" data-value="all">' +
    '<span class="aa-dot" style="background:var(--text-muted);width:7px;height:7px"></span>' +
    '<span class="aa-category-filter-option-label">Todas categorias</span>' +
    (f.cat==="all" ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
  '</button>';
  categoryOptions += categoriesAlpha(state.categories).map(function(c){
    var active = f.cat === c.id;
    return '<button type="button" class="aa-category-filter-option '+(active?"selected":"")+'" data-action="filter-cat" data-value="'+c.id+'" title="'+escapeHtml(c.name)+'">' +
      '<span class="aa-dot" style="background:'+c.color+';width:7px;height:7px"></span>' +
      '<span class="aa-category-filter-option-label">'+escapeHtml(c.name)+'</span>' +
      (active ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
    '</button>';
  }).join("");

  var categoryFilter =
    '<div class="aa-category-filter">' +
      '<button type="button" class="aa-category-filter-btn '+(state.taskCatFilterOpen?"open":"")+'" data-action="toggle-task-cat-filter" aria-expanded="'+(state.taskCatFilterOpen?"true":"false")+'" title="Filtrar por categoria">' +
        categoryDot +
        '<span class="aa-category-filter-label">'+escapeHtml(categoryLabel)+'</span>' +
        '<svg class="aa-category-filter-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
      '</button>' +
      (state.taskCatFilterOpen ? '<div class="aa-category-filter-menu">'+categoryOptions+'</div>' : '') +
    '</div>';

  var filters =
    '<div class="aa-status-filters">'+statusFilters+'</div>' +
    categoryFilter +
    '<button type="button" class="aa-catmgr-link aa-task-filter-manager" data-action="open-cat-manager" data-kind="task">Gerenciar categorias</button>';

  var noDateList = list.filter(function(t){ return !t.date; });
  var withDateList = list.filter(function(t){ return t.date; });
  var noDateRows = noDateList.length ? noDateGroupedHTML(noDateList, { showDate: true }) : '<div class="empty" style="padding:16px 0">Nenhuma tarefa sem data.</div>';
  var withDateRows = withDateList.length ? withDateList.map(function(t){ return taskRowHTML(t, { showDate: true }); }).join("") : '<div class="empty" style="padding:16px 0">Nenhuma tarefa com data.</div>';

  return '<div class="aa-filters">'+filters+'</div>' +
    '<h2 class="aa-section-title">Sem data</h2><div class="aa-task-list" style="margin-bottom:22px">'+noDateRows+'</div>' +
    '<h2 class="aa-section-title">Com data</h2><div class="aa-task-list">'+withDateRows+'</div>';
}
function filterChip(value, label, active, kind){
  var action = kind === "status" ? "filter-status" : "filter-cat";
  return '<button class="aa-filter-chip '+(active?"active":"")+'" data-action="'+action+'" data-value="'+value+'">'+label+'</button>';
}

/* ---------------- Finanças ---------------- */
function getFinMonthTransactions(){
  var prefix = state.finMonth.y + "-" + pad(state.finMonth.m + 1);
  return state.finTransactions.filter(function(t){ return t.date && t.date.indexOf(prefix) === 0; });
}

function finRowHTML(t){
  var cat = finCatById(t.category);
  var sign = t.type === "income" ? "+ " : "− ";
  return (
    '<div class="aa-task-row">' +
      '<span class="aa-dot" style="background:'+cat.color+'"></span>' +
      '<span class="aa-task-title" data-action="edit-fin" data-id="'+t.id+'">'+escapeHtml(t.description)+'</span>' +
      '<span class="aa-cat-chip" style="background:'+cat.color+'">'+escapeHtml(cat.name)+'</span>' +
      '<span class="aa-date-badge">'+formatShortDate(t.date)+'</span>' +
      '<span class="aa-fin-amount '+t.type+'">'+sign+formatBRL(t.amount)+'</span>' +
      '<button class="aa-del-btn" data-action="delete-fin" data-id="'+t.id+'">'+ICONS.trash+'</button>' +
    '</div>'
  );
}

function balanceHistoryHTML(){
  var baseD = new Date();
  var months = [];
  for (var i = 5; i >= 0; i--) months.push(new Date(baseD.getFullYear(), baseD.getMonth() - i, 1));
  var data = months.map(function(d){
    var prefix = d.getFullYear() + "-" + pad(d.getMonth()+1);
    var tx = state.finTransactions.filter(function(t){ return t.date && t.date.indexOf(prefix) === 0; });
    var inc = tx.filter(function(t){ return t.type === "income"; }).reduce(function(s,t){ return s+t.amount; }, 0);
    var exp = tx.filter(function(t){ return t.type === "expense"; }).reduce(function(s,t){ return s+t.amount; }, 0);
    return { label: MONTHS[d.getMonth()].slice(0,3)+" "+d.getFullYear(), balance: inc - exp };
  });
  var maxAbs = data.reduce(function(mx,d){ return Math.max(mx, Math.abs(d.balance)); }, 0);
  return data.map(function(d){
    var pct = maxAbs > 0 ? Math.max(3, Math.round((Math.abs(d.balance)/maxAbs)*100)) : 0;
    var positive = d.balance >= 0;
    return (
      '<div class="aa-bar-row">' +
        '<div class="aa-bar-label">'+d.label+'</div>' +
        '<div class="aa-bar-track"><div class="aa-bar-fill" style="width:'+pct+'%;background:'+(positive ? "var(--success)" : "var(--danger)")+'"></div></div>' +
        '<div class="aa-bar-value">'+(positive?"+ ":"− ")+formatBRL(Math.abs(d.balance))+'</div>' +
      '</div>'
    );
  }).join("");
}

/* ---------------- Notas soltas ---------------- */
function formatNoteDate(ts){
  var d = new Date(ts);
  return pad(d.getDate())+" "+MONTHS[d.getMonth()].slice(0,3).toLowerCase()+", "+pad(d.getHours())+":"+pad(d.getMinutes());
}
function notesHTML(){
  // Largura disponível do canvas: notas nunca podem nascer (ou ficar) fora da tela.
  var contentEl = document.getElementById("content");
  var availW = contentEl ? contentEl.clientWidth : 0;
  if (!availW) availW = Math.max(320, window.innerWidth - 60);

  var maxY = state.notes.reduce(function(m,n){
    var h = Math.min(n.h || 220, 600);
    return Math.max(m, (n.y||0) + h);
  }, 0);
  var canvasHeight = Math.max(520, maxY + 60);
  var cards = state.notes.map(function(n){
    var contentHtml = n.contentHtml;
    if (contentHtml == null) {
      contentHtml = escapeHtml(n.content || "").replace(/\n/g, "<br>");
    }
    // Ajusta largura/posição ao espaço real, sem gravar no estado (só exibição).
    var w = Math.max(150, Math.min(n.w || 220, availW));
    var x = Math.max(0, Math.min(n.x || 0, Math.max(0, availW - w)));
    var y = Math.max(0, n.y || 0);
    var h = Math.max(130, n.h || 220);
    var color = n.color || NOTE_COLORS[0];
    var colorOptions = NOTE_COLORS.map(function(c){
      return '<button type="button" class="aa-note-color-option '+(c===color?"selected":"")+'" style="background:'+c+'" data-action="set-note-color" data-id="'+n.id+'" data-color="'+c+'" title="Escolher cor"></button>';
    }).join("");
    return (
      '<div class="aa-note-card" data-id="'+n.id+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background:'+hexToRgba(color, 0.7)+'">' +
        '<div class="aa-note-handle">' +
          '<span class="aa-note-date">'+formatNoteDate(n.updatedAt)+'</span>' +
          '<div class="aa-note-handle-actions">' +
            '<button type="button" class="aa-note-tool" data-action="add-note-checkbox" data-id="'+n.id+'" title="Adicionar checkbox"><span style="font-size:16px;line-height:1">☑</span></button>' +
            '<div style="position:relative">' +
              '<button type="button" class="aa-note-tool" data-action="toggle-note-color" data-id="'+n.id+'" title="Escolher cor"><span class="aa-note-color-dot" style="background:'+color+'"></span></button>' +
              (noteColorOpenId === n.id ? '<div class="aa-note-color-menu">'+colorOptions+'</div>' : '') +
            '</div>' +
            '<button class="aa-del-btn" data-action="delete-note" data-id="'+n.id+'" title="Excluir nota">'+ICONS.trash+'</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-note-body" contenteditable="true" data-id="'+n.id+'" data-placeholder="Escreva algo…">'+contentHtml+'</div>' +
        '<div class="aa-note-resize" data-id="'+n.id+'"></div>' +
      '</div>'
    );
  }).join("");
  return (
    '<div class="aa-quickadd" style="margin-bottom:16px;max-width:520px">' +
      '<input type="text" id="note-quickadd-input" placeholder="Nova nota rápida…">' +
      '<button data-action="quick-add-note">Adicionar</button>' +
    '</div>' +
    (state.notes.length ? "" : '<div class="empty">Nenhuma nota ainda.</div>') +
    '<div class="aa-notes-canvas" style="height:'+canvasHeight+'px">' + cards + '</div>'
  );
}
function setupNoteResizeObservers(){
  // Substituído pela alça .aa-note-resize (ver handlers de pointer):
  // o ResizeObserver disparava no primeiro observe, gerando gravações
  // sem mudança real, e vazava observers a cada re-render.
}

function financeHTML(){
  var y = state.finMonth.y, m = state.finMonth.m;
  var monthTx = getFinMonthTransactions();
  var income = monthTx.filter(function(t){ return t.type === "income"; }).reduce(function(s,t){ return s + t.amount; }, 0);
  var expense = monthTx.filter(function(t){ return t.type === "expense"; }).reduce(function(s,t){ return s + t.amount; }, 0);
  var balance = income - expense;

  var spentByCat = {};
  monthTx.filter(function(t){ return t.type === "expense"; }).forEach(function(t){
    spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
  });
  var catIds = Object.keys(spentByCat).sort(function(a,b){ return spentByCat[b] - spentByCat[a]; });
  var maxSpend = catIds.reduce(function(mx,id){ return Math.max(mx, spentByCat[id], finCatById(id).budget || 0); }, 0);

  var barsHTML = catIds.length ? catIds.map(function(catId){
    var cat = finCatById(catId);
    var spent = spentByCat[catId];
    var pct = maxSpend > 0 ? Math.max(3, Math.round((spent / maxSpend) * 100)) : 0;
    var overBudget = cat.budget != null && spent > cat.budget;
    var budgetText = cat.budget != null ? (' / '+formatBRL(cat.budget)) : " · defina um orçamento";
    return (
      '<div class="aa-bar-row" data-action="edit-budget" data-id="'+cat.id+'" title="Clique para definir o orçamento">' +
        '<div class="aa-bar-label"><span class="aa-dot" style="background:'+cat.color+'"></span>'+escapeHtml(cat.name)+'</div>' +
        '<div class="aa-bar-track"><div class="aa-bar-fill" style="width:'+pct+'%;background:'+(overBudget ? "var(--danger)" : cat.color)+'"></div></div>' +
        '<div class="aa-bar-value">'+formatBRL(spent)+budgetText+'</div>' +
      '</div>'
    );
  }).join("") : '<div class="empty">Nenhum gasto registrado nesse mês.</div>';

  var filters =
    finFilterChip("all","Todas","filter-fin-type", state.finFilter.type === "all") +
    finFilterChip("expense","Saídas","filter-fin-type", state.finFilter.type === "expense") +
    finFilterChip("income","Entradas","filter-fin-type", state.finFilter.type === "income") +
    '<span class="aa-filter-sep"></span>' +
    finFilterChip("all","Todas categorias","filter-fin-cat", state.finFilter.cat === "all");
  filters += categoriesAlpha(state.finCategories).map(function(c){
    var active = state.finFilter.cat === c.id;
    var style = active ? ' style="background:'+c.color+';border-color:'+c.color+';color:#fff"' : "";
    return '<button class="aa-filter-chip '+(active?"active":"")+'"'+style+' data-action="filter-fin-cat" data-value="'+c.id+'">'+escapeHtml(c.name)+'</button>';
  }).join("");

  var listTx = monthTx
    .filter(function(t){ return state.finFilter.type === "all" || t.type === state.finFilter.type; })
    .filter(function(t){ return state.finFilter.cat === "all" || t.category === state.finFilter.cat; })
    .sort(function(a,b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var rows = listTx.length ? listTx.map(finRowHTML).join("") : '<div class="empty" style="padding:16px 0">Nenhuma transação aqui.</div>';

  return (
    '<div class="aa-cal-header">' +
      '<h2>'+MONTHS[m].toLowerCase()+' '+y+'</h2>' +
      '<div class="aa-cal-nav">' +
        '<button data-action="prev-fin-month">'+ICONS.left+'</button>' +
        '<button data-action="next-fin-month">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-stats-row">' +
      statCard(formatBRL(income), "entradas") +
      statCard(formatBRL(expense), "saídas") +
      statCard(formatBRL(balance), "saldo") +
    '</div>' +
    '<div class="aa-panel" style="margin-bottom:18px">' +
      '<h2>Saldo nos últimos 6 meses</h2>' +
      balanceHistoryHTML() +
    '</div>' +
    '<div class="aa-panel" style="margin-bottom:18px">' +
      '<h2>Gastos por categoria <span style="font-weight:400;color:var(--text-muted);font-size:11.5px">(clique numa barra para definir orçamento)</span></h2>' +
      barsHTML +
    '</div>' +
    '<div class="aa-filters">'+filters+'<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="fin" style="margin-left:auto">Gerenciar categorias</button></div>' +
    '<div class="aa-task-list">'+rows+'</div>'
  );
}
function finFilterChip(value, label, action, active){
  return '<button class="aa-filter-chip '+(active?"active":"")+'" data-action="'+action+'" data-value="'+value+'">'+label+'</button>';
}

/* ---------------- Modal de tarefa ---------------- */
function modalHTML(){
  var editing = state.modal.editingId ? state.tasks.find(function(t){ return t.id === state.modal.editingId; }) : null;
  var title = editing ? editing.title : "";
  var notes = editing ? (editing.notes || "") : "";
  var category = editing ? editing.category : state.categories[0].id;
  var hasDate = editing ? !!editing.date : !!state.modal.defaultDate;
  var date = editing ? (editing.date || today) : (state.modal.defaultDate || today);

  var catChips = categoriesAlpha(state.categories).map(function(c){
    return '<button type="button" class="aa-cat-pick '+(c.id===category?"selected":"")+'" data-cat="'+c.id+'" data-action="pick-category" title="'+escapeHtml(c.name)+'"><span class="aa-dot" style="background:'+c.color+';width:7px;height:7px"></span>'+escapeHtml(c.name)+'</button>';
  }).join("") + '<button type="button" class="aa-cat-pick aa-cat-pick-new" data-action="toggle-new-cat">+ Nova</button>';

  return (
    '<div class="aa-modal-overlay" data-action="close-modal">' +
      '<div class="aa-modal aa-task-modal" data-action="noop">' +
        '<h3>'+(editing?"Editar tarefa":"Nova tarefa")+'<button class="aa-modal-close" data-action="close-modal">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label>Título</label>' +
          '<input type="text" id="modal-title" value="'+escapeHtml(title)+'" placeholder="O que precisa ser feito?"></div>' +
        '<div class="aa-field"><label>Notas (opcional)</label>' +
          '<textarea id="modal-notes" rows="2" placeholder="Detalhes, links, lembretes…">'+escapeHtml(notes)+'</textarea></div>' +
        '<div class="aa-field"><label>Categoria</label>' +
          '<div class="aa-cat-row" id="modal-cat-row" data-selected="'+category+'">'+catChips+'</div>' +
          '<div class="aa-new-cat-row" id="modal-new-cat-row">' +
            '<input type="text" id="modal-new-cat-name" placeholder="Nome da categoria">' +
            '<button type="button" data-action="create-category">Criar</button>' +
          '</div>' +
          '<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="task">Gerenciar categorias</button>' +
        '</div>' +
        '<div class="aa-field"><label>Data</label>' +
          '<input type="date" id="modal-date" value="'+date+'" '+(hasDate?"":"disabled")+'>' +
          '<label class="aa-switch-row" for="modal-nodate"><span>Sem data definida</span>' +
            '<span class="aa-switch"><input type="checkbox" id="modal-nodate" '+(hasDate?"":"checked")+'><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span>' +
          '</label>' +
        '</div>' +
        (editing ? "" :
        '<div class="aa-field" id="modal-repeat-field" style="'+(hasDate?"":"display:none")+'">' +
          '<label>Repetir</label>' +
          '<select id="modal-repeat">' +
            '<option value="none">Não repete</option>' +
            '<option value="daily">Diariamente (30 dias)</option>' +
            '<option value="weekly">Semanalmente (12 semanas)</option>' +
            '<option value="monthly">Mensalmente (12 meses)</option>' +
          '</select>' +
        '</div>') +
        '<div class="aa-modal-actions">' +
          (editing ? '<button class="aa-cancel-btn" data-action="delete-task-modal" data-id="'+editing.id+'">'+ICONS.trash+' Excluir</button>' : '<span></span>') +
          '<button class="aa-save-btn" data-action="save-task">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function holidayModalHTML(){
  var editing = state.holidayModal && state.holidayModal.editingId
    ? state.userHolidays.find(function(h){ return h.id === state.holidayModal.editingId; })
    : null;
  var defaultDate = toISO(new Date(state.calMonth.y, state.calMonth.m, 1));
  return (
    '<div class="aa-modal-overlay" data-action="close-holiday-modal">' +
      '<div class="aa-modal aa-holiday-modal" data-action="noop">' +
        '<h3>'+(editing?'Editar feriado pessoal':'Novo feriado pessoal')+'<button type="button" class="aa-modal-close" data-action="close-holiday-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label for="holiday-name">Nome</label><input id="holiday-name" type="text" maxlength="80" value="'+escapeHtml(editing?editing.name:'')+'" placeholder="Ex.: Aniversário da família"></div>' +
        '<div class="aa-field"><label for="holiday-date">Data</label><input id="holiday-date" type="date" value="'+(editing?escapeHtml(editing.date):defaultDate)+'"></div>' +
        '<label class="aa-holiday-repeat"><input id="holiday-yearly" type="checkbox" '+(editing&&editing.yearly?'checked':'')+'> Repetir todos os anos</label>' +
        '<div class="aa-modal-actions">' +
          (editing?'<button type="button" class="aa-cancel-btn" data-action="delete-user-holiday" data-id="'+escapeHtml(editing.id)+'">'+ICONS.trash+' Excluir</button>':'<span></span>') +
          '<button type="button" class="aa-save-btn" data-action="save-user-holiday">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

/* ---------------- Gerenciador de categorias ---------------- */
var colorPickerFor = null;
var colorPickerKind = null;
var colorPickerDraft = "#3478F6";
var colorPickerHexEnterApplied = false;
var colorPickerH = 210;
var colorPickerS = 0.78;
var colorPickerV = 0.96;
var colorPickerDrag = null;
var accentPickerOpen = false;
var settingsOpen = false;

function clamp01(n){ return Math.max(0, Math.min(1, n)); }
function hexToRgb(hex){
  var h = String(hex || "").replace("#", "");
  if (h.length === 3) h = h.split("").map(function(x){ return x+x; }).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}
function rgbToHsv(r,g,b){
  r/=255; g/=255; b/=255;
  var max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min, h=0, s=max===0?0:d/max;
  if (d !== 0) {
    if (max===r) h=((g-b)/d)%6;
    else if (max===g) h=(b-r)/d+2;
    else h=(r-g)/d+4;
    h*=60; if(h<0) h+=360;
  }
  return {h:h,s:s,v:max};
}
function hsvToHex(h,s,v){
  var c=v*s, x=c*(1-Math.abs((h/60)%2-1)), m=v-c, r=0,g=0,b=0;
  if(h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;} else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;}
  return "#"+[r,g,b].map(function(n){ return Math.round((n+m)*255).toString(16).padStart(2,"0"); }).join("").toUpperCase();
}
function setColorPickerFromHex(hex){
  var rgb=hexToRgb(hex) || {r:52,g:120,b:246};
  var hsv=rgbToHsv(rgb.r,rgb.g,rgb.b);
  colorPickerH=hsv.h; colorPickerS=hsv.s; colorPickerV=hsv.v;
  colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV);
}
function updateColorPickerUI(){
  var picker=document.querySelector(".aa-catmgr-color-picker");
  if(!picker) return;
  var wheel=picker.querySelector(".aa-color-wheel");
  var sv=picker.querySelector(".aa-color-sv");
  var wheelCursor=picker.querySelector(".aa-color-wheel-cursor");
  var svCursor=picker.querySelector(".aa-color-sv-cursor");
  var preview=picker.querySelector(".aa-color-picker-preview-swatch");
  var hex=picker.querySelector(".aa-color-picker-hex");
  var hue=(colorPickerH/360)*Math.PI*2-Math.PI/2;
  var radius=70;
  if(wheel && wheelCursor){ wheelCursor.style.left=(88+Math.cos(hue)*radius)+"px"; wheelCursor.style.top=(88+Math.sin(hue)*radius)+"px"; wheelCursor.style.background=colorPickerDraft; }
  if(sv){ sv.style.setProperty("--picker-h", colorPickerH); }
  if(sv && svCursor){ svCursor.style.left=(colorPickerS*100)+"%"; svCursor.style.top=((1-colorPickerV)*100)+"%"; svCursor.style.background=colorPickerDraft; }
  if(preview) preview.style.background=colorPickerDraft;
  if(hex) hex.value=colorPickerDraft;
}
function updateColorPickerFromWheel(e){
  var el=document.querySelector(".aa-color-wheel"); if(!el) return;
  var r=el.getBoundingClientRect(), x=e.clientX-(r.left+r.width/2), y=e.clientY-(r.top+r.height/2);
  var deg=Math.atan2(y,x)*180/Math.PI+90; if(deg<0) deg+=360;
  colorPickerH=deg; colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV); colorPickerHexEnterApplied=false; updateColorPickerUI();
}
function updateColorPickerFromSV(e){
  var el=document.querySelector(".aa-color-sv"); if(!el) return;
  var r=el.getBoundingClientRect();
  colorPickerS=clamp01((e.clientX-r.left)/r.width);
  colorPickerV=clamp01(1-(e.clientY-r.top)/r.height);
  colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV); updateColorPickerUI();
}

function manageCatModalHTML(kind){
  var cats = kind === "fin" ? state.finCategories : state.categories;
  var rows = cats.map(function(c){
    var picker = colorPickerFor === c.id ? (
      '<div class="aa-catmgr-color-picker" data-kind="'+kind+'" data-id="'+c.id+'">' +
        '<div class="aa-color-wheel" data-color-picker-part="hue"><span class="aa-color-wheel-cursor"></span><span class="aa-color-wheel-center"></span></div>' +
        '<div class="aa-color-sv" data-color-picker-part="sv"><span class="aa-color-sv-cursor"></span></div>' +
        '<div class="aa-color-picker-preview">' +
          '<span class="aa-color-picker-preview-swatch"></span>' +
          '<input type="text" class="aa-color-picker-hex" value="'+colorPickerDraft+'" maxlength="7" spellcheck="false" aria-label="Código hexadecimal da cor">' +
        '</div>' +
        '<div class="aa-color-picker-actions">' +
          '<button type="button" class="aa-color-picker-cancel" data-action="cancel-cat-color">Cancelar</button>' +
          '<button type="button" class="aa-color-picker-apply" data-action="apply-cat-color" data-kind="'+kind+'" data-id="'+c.id+'">Aplicar</button>' +
        '</div>' +
      '</div>'
    ) : "";
    return (
      '<div class="aa-catmgr-row">' +
        '<button type="button" class="aa-catmgr-swatch" style="background:'+c.color+'" data-action="toggle-cat-color-picker" data-kind="'+kind+'" data-id="'+c.id+'" title="Clique para escolher a cor"></button>' +
        '<input type="text" class="aa-catmgr-name" value="'+escapeHtml(c.name)+'" data-kind="'+kind+'" data-id="'+c.id+'">' +
        (kind === "fin" ? '<span class="aa-catmgr-budget">'+(c.budget != null ? formatBRL(c.budget) : "—")+'</span>' : '') +
        '<button class="aa-del-btn" data-action="delete-cat" data-kind="'+kind+'" data-id="'+c.id+'">'+ICONS.trash+'</button>' +
      '</div>' + picker
    );
  }).join("");

  return (
    '<div class="aa-modal-overlay aa-catmgr-overlay" data-action="close-cat-manager">' +
      '<div class="aa-modal aa-catmgr-modal" data-action="noop">' +
        '<h3>Categorias<button class="aa-modal-close" data-action="close-cat-manager">'+ICONS.x+'</button></h3>' +
        '<div class="aa-catmgr-list">' + rows + '</div>' +
        '<div class="aa-catmgr-add">' +
          '<input type="text" id="catmgr-new-name" placeholder="Nova categoria">' +
          '<button type="button" data-action="add-cat-manager" data-kind="'+kind+'">Adicionar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}
function openCatManager(kind, preserveScrollTop){
  var old = document.querySelector(".aa-catmgr-overlay");
  var oldList = old ? old.querySelector(".aa-catmgr-list") : null;
  var scrollTop = typeof preserveScrollTop === "number" ? preserveScrollTop : (oldList ? oldList.scrollTop : 0);

  state.catManager = kind;
  if (old) old.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", manageCatModalHTML(kind));

  var newList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
  if (newList) {
    newList.scrollTop = scrollTop;
    requestAnimationFrame(function(){ newList.scrollTop = scrollTop; });
  }
}
function closeCatManager(){
  state.catManager = null;
  colorPickerFor = null;
  var old = document.querySelector(".aa-catmgr-overlay");
  if (old) old.remove();
}

/* ---------------- Modal de transação ---------------- */
function finModalHTML(){
  var editing = state.finModal.editingId ? state.finTransactions.find(function(t){ return t.id === state.finModal.editingId; }) : null;
  var desc = editing ? editing.description : "";
  var amount = editing ? editing.amount : "";
  var type = editing ? editing.type : "expense";
  var category = editing ? editing.category : state.finCategories[0].id;
  var date = editing ? editing.date : today;

  var catChips = categoriesAlpha(state.finCategories).map(function(c){
    return '<button type="button" class="aa-cat-pick '+(c.id===category?"selected":"")+'" data-cat="'+c.id+'" data-action="pick-fin-category" title="'+escapeHtml(c.name)+'"><span class="aa-dot" style="background:'+c.color+';width:7px;height:7px"></span>'+escapeHtml(c.name)+'</button>';
  }).join("") + '<button type="button" class="aa-cat-pick aa-cat-pick-new" data-action="toggle-new-fin-cat">+ Nova</button>';

  return (
    '<div class="aa-modal-overlay" data-action="close-fin-modal">' +
      '<div class="aa-modal aa-fin-modal" data-action="noop">' +
        '<h3>'+(editing?"Editar transação":"Nova transação")+'<button class="aa-modal-close" data-action="close-fin-modal">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label>Descrição</label>' +
          '<input type="text" id="fin-desc" value="'+escapeHtml(desc)+'" placeholder="Ex: Mercado, salário…"></div>' +
        '<div class="aa-field"><label>Tipo</label>' +
          '<div class="aa-type-toggle" id="fin-type-toggle" data-selected="'+type+'">' +
            '<button type="button" class="aa-type-btn '+(type==="expense"?"selected":"")+'" data-type="expense" data-action="toggle-fin-type">Saída</button>' +
            '<button type="button" class="aa-type-btn '+(type==="income"?"selected":"")+'" data-type="income" data-action="toggle-fin-type">Entrada</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-field"><label>Valor (R$)</label>' +
          '<input type="number" id="fin-amount" step="0.01" min="0" value="'+(amount!==""?amount:"")+'" placeholder="0,00"></div>' +
        '<div class="aa-field"><label>Categoria</label>' +
          '<div class="aa-cat-row" id="fin-cat-row" data-selected="'+category+'">'+catChips+'</div>' +
          '<div class="aa-new-cat-row" id="fin-new-cat-row">' +
            '<input type="text" id="fin-new-cat-name" placeholder="Nome da categoria">' +
            '<input type="number" id="fin-new-cat-budget" placeholder="Orçamento (opcional)" style="max-width:130px">' +
            '<button type="button" data-action="create-fin-category">Criar</button>' +
          '</div>' +
          '<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="fin">Gerenciar categorias</button>' +
        '</div>' +
        '<div class="aa-field"><label>Data</label><input type="date" id="fin-date" value="'+date+'"></div>' +
        (editing ? "" :
        '<div class="aa-field aa-installment-field">' +
          '<label class="aa-switch-row aa-installment-toggle" for="fin-parcel-check">' +
            '<span class="aa-installment-copy"><strong>Compra parcelada</strong><small>Dividir o valor total em parcelas mensais</small></span>' +
            '<span class="aa-switch"><input type="checkbox" id="fin-parcel-check"><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span>' +
          '</label>' +
          '<div id="fin-parcel-count-row" class="aa-parcel-count-row">' +
            '<label for="fin-parcel-count">Número de parcelas</label>' +
            '<div class="aa-parcel-count-control"><input type="number" id="fin-parcel-count" min="2" max="60" value="2"><span>x</span></div>' +
          '</div>' +
        '</div>') +
        '<div class="aa-modal-actions">' +
          (editing ? '<button class="aa-cancel-btn" data-action="delete-fin-modal" data-id="'+editing.id+'">'+ICONS.trash+' Excluir</button>' : '<span></span>') +
          '<button class="aa-save-btn" data-action="save-fin">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function openFinModal(editingId){
  state.finModal = { editingId: editingId || null };
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", finModalHTML());
  var descInput = document.getElementById("fin-desc");
  if (descInput) descInput.focus();
}
function closeFinModal(){
  state.finModal = null;
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
}
function saveFinFromModal(){
  var descInput = document.getElementById("fin-desc");
  var desc = descInput.value.trim();
  if (!desc) { descInput.focus(); return; }
  var amountInput = document.getElementById("fin-amount");
  var amount = parseFloat(amountInput.value);
  if (!amount || amount <= 0) { amountInput.focus(); return; }
  var type = document.getElementById("fin-type-toggle").getAttribute("data-selected");
  var category = document.getElementById("fin-cat-row").getAttribute("data-selected");
  var dateVal = document.getElementById("fin-date").value || today;

  if (state.finModal.editingId) {
    var t = state.finTransactions.find(function(x){ return x.id === state.finModal.editingId; });
    t.description = desc; t.amount = amount; t.type = type; t.category = category; t.date = dateVal;
  } else {
    var parcelCheck = document.getElementById("fin-parcel-check");
    var isParcel = parcelCheck && parcelCheck.checked;
    var n = isParcel ? Math.min(60, Math.max(2, parseInt(document.getElementById("fin-parcel-count").value, 10) || 2)) : 1;
    if (isParcel && n >= 2) {
      var groupId = makeId();
      var perInstallment = Math.floor((amount / n) * 100) / 100;
      var accounted = 0;
      for (var i = 0; i < n; i++) {
        var isLast = i === n - 1;
        var thisAmount = isLast ? Math.round((amount - accounted) * 100) / 100 : perInstallment;
        accounted += thisAmount;
        state.finTransactions.push({
          id: makeId(), description: desc+" ("+(i+1)+"/"+n+")", amount: thisAmount, type: type, category: category,
          date: addMonthsToISO(dateVal, i), installmentGroupId: groupId, installmentIndex: i+1, installmentTotal: n
        });
      }
    } else {
      state.finTransactions.push({ id: makeId(), description: desc, amount: amount, type: type, category: category, date: dateVal, installmentGroupId: null, installmentIndex: null, installmentTotal: null });
    }
  }
  saveFinTransactions();
  closeFinModal();
  renderContent();
}
function deleteFinById(id){
  var t = state.finTransactions.find(function(x){ return x.id === id; });
  if (!t) return;
  if (t.installmentGroupId) {
    var all = window.confirm("Essa é a parcela "+t.installmentIndex+"/"+t.installmentTotal+" de uma compra parcelada.\n\nOK = excluir TODAS as parcelas dessa compra\nCancelar = excluir só essa parcela");
    if (all) {
      state.finTransactions = state.finTransactions.filter(function(x){ return x.installmentGroupId !== t.installmentGroupId; });
    } else {
      state.finTransactions = state.finTransactions.filter(function(x){ return x.id !== id; });
    }
  } else {
    state.finTransactions = state.finTransactions.filter(function(x){ return x.id !== id; });
  }
  saveFinTransactions();
}

/* ---------------- Ações ---------------- */
function openModal(editingId, defaultDate){
  state.modal = { editingId: editingId || null, defaultDate: defaultDate || null };
  renderModalOnly();
}
function closeModal(){
  state.modal = null;
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
}
function openHolidayModal(editingId){
  state.holidayModal = { editingId: editingId || null };
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", holidayModalHTML());
  var nameInput = document.getElementById("holiday-name");
  if (nameInput) nameInput.focus();
}
function closeHolidayModal(){
  state.holidayModal = null;
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  if (loaded) renderContent();
}
function saveUserHolidayFromModal(){
  var nameInput = document.getElementById("holiday-name");
  var dateInput = document.getElementById("holiday-date");
  var name = nameInput.value.trim();
  var date = dateInput.value;
  if (!name) { nameInput.focus(); return; }
  if (!date) { dateInput.focus(); return; }
  var yearly = document.getElementById("holiday-yearly").checked;
  if (state.holidayModal.editingId) {
    var existing = state.userHolidays.find(function(h){ return h.id === state.holidayModal.editingId; });
    if (existing) { existing.name = name; existing.date = date; existing.yearly = yearly; }
  } else {
    state.userHolidays.push({ id: makeId(), name: name, date: date, yearly: yearly });
  }
  closeHolidayModal();
  saveUserHolidays();
  renderContent();
}
function deleteUserHoliday(id){
  var holiday = state.userHolidays.find(function(h){ return h.id === id; });
  if (!holiday || !window.confirm('Excluir o feriado pessoal “'+holiday.name+'”?')) return;
  state.userHolidays = state.userHolidays.filter(function(h){ return h.id !== id; });
  closeHolidayModal();
  saveUserHolidays();
  renderContent();
}
function renderModalOnly(){
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", modalHTML());
  var titleInput = document.getElementById("modal-title");
  if (titleInput) titleInput.focus();
}

function saveTaskFromModal(){
  var titleInput = document.getElementById("modal-title");
  var title = titleInput.value.trim();
  if (!title) { titleInput.focus(); return; }
  var notes = document.getElementById("modal-notes").value.trim();
  var catRow = document.getElementById("modal-cat-row");
  var category = catRow.getAttribute("data-selected");
  var noDate = document.getElementById("modal-nodate").checked;
  var dateVal = document.getElementById("modal-date").value || today;

  if (state.modal.editingId) {
    var t = state.tasks.find(function(x){ return x.id === state.modal.editingId; });
    t.title = title; t.notes = notes; t.category = category; t.date = noDate ? null : dateVal;
  } else {
    var repeatSelect = document.getElementById("modal-repeat");
    var repeat = (!noDate && repeatSelect) ? repeatSelect.value : "none";
    if (repeat !== "none") {
      var count = repeat === "daily" ? 30 : 12;
      var groupId = makeId();
      for (var i = 0; i < count; i++) {
        var occDate = repeat === "daily" ? addDaysToISO(dateVal, i) : repeat === "weekly" ? addDaysToISO(dateVal, i*7) : addMonthsToISO(dateVal, i);
        state.tasks.push({
          id: makeId(), title: title, notes: notes, category: category, date: occDate, done: false,
          recurrenceGroupId: groupId, recurrenceIndex: i
        });
      }
    } else {
      state.tasks.push({ id: makeId(), title: title, notes: notes, category: category, date: noDate ? null : dateVal, done: false, recurrenceGroupId: null, recurrenceIndex: null });
    }
  }
  saveTasks();
  closeModal();
  renderContent();
}

function deleteTaskById(id){
  var t = state.tasks.find(function(x){ return x.id === id; });
  if (!t) return;
  if (t.recurrenceGroupId) {
    var all = window.confirm("Essa tarefa faz parte de uma repetição.\n\nOK = excluir essa e todas as futuras dessa série\nCancelar = excluir só essa");
    if (all) {
      state.tasks = state.tasks.filter(function(x){ return !(x.recurrenceGroupId === t.recurrenceGroupId && x.recurrenceIndex >= t.recurrenceIndex); });
    } else {
      state.tasks = state.tasks.filter(function(x){ return x.id !== id; });
    }
  } else {
    state.tasks = state.tasks.filter(function(x){ return x.id !== id; });
  }
  saveTasks();
}

/* ---------------- Autenticação ---------------- */
document.addEventListener("submit", async function(e){
  if (e.target.id !== "auth-login-form" || !supabaseClient) return;
  e.preventDefault();
  var email = document.getElementById("auth-email").value.trim();
  var password = document.getElementById("auth-password").value;
  authBusy = true;
  authError = "";
  renderLogin();
  try {
    var result = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (result.error) {
      authError = "E-mail ou senha incorretos.";
      authBusy = false;
      renderLogin();
      return;
    }
    currentUser = result.data.user;
    authBusy = false;
    authError = "";
    await initApp();
  } catch (err) {
    authBusy = false;
    authError = "Não foi possível entrar. Tente novamente.";
    renderLogin();
  }
});

/* ---------------- Atalhos de teclado ---------------- */
document.addEventListener("keydown", function(e){
  if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

  var row = e.target.closest ? e.target.closest(".aa-task-row[data-task-id]") : null;
  if (!row) return;

  var tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select" || e.target.isContentEditable) return;

  var taskId = row.getAttribute("data-task-id");
  var task = state.tasks.find(function(t){ return t.id === taskId; });
  if (!task) return;

  e.preventDefault();
  task.done = !task.done;
  saveTasks();
  renderContent();
});

/* ---------------- Delegação de eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-action]");
  if (!el) return;
  var action = el.getAttribute("data-action");

  if (action === "toggle-settings") {
    settingsOpen = !settingsOpen;
    accentPickerOpen = false;
    renderShell();
  } else if (action === "logout") {
    settingsOpen = false;
    if (!supabaseClient) return;
    supabaseClient.auth.signOut().then(function(){
      currentUser = null;
      loaded = false;
      authError = "";
      renderLogin();
    });
  } else if (action === "set-view" || action === "goto-view") {
    state.view = el.getAttribute("data-view");
    accentPickerOpen = false;
    settingsOpen = false;
    renderShell();
  } else if (action === "toggle-theme") {
    state.theme = state.theme === "light" ? "dark" : "light";
    saveTheme();
    accentPickerOpen = false;
    renderShell();
  } else if (action === "toggle-done") {
    var t = state.tasks.find(function(x){ return x.id === el.getAttribute("data-id"); });
    if (t) { t.done = !t.done; saveTasks(); renderContent(); }
  } else if (action === "delete-task") {
    deleteTaskById(el.getAttribute("data-id"));
    renderContent();
  } else if (action === "edit-task") {
    openModal(el.getAttribute("data-id"), null);
  } else if (action === "open-add") {
    if (state.view === "finance") openFinModal(null);
    else openModal(null, state.view === "calendar" ? null : today);
  } else if (action === "add-on-day") {
    if (e.target.closest('[data-stop="1"]')) return;
    openModal(null, el.getAttribute("data-date"));
  } else if (action === "open-holiday-modal") {
    openHolidayModal(null);
  } else if (action === "edit-user-holiday") {
    openHolidayModal(el.getAttribute("data-id"));
  } else if (action === "close-holiday-modal") {
    closeHolidayModal();
  } else if (action === "save-user-holiday") {
    saveUserHolidayFromModal();
  } else if (action === "delete-user-holiday") {
    deleteUserHoliday(el.getAttribute("data-id"));
  } else if (action === "close-modal") {
    closeModal();
  } else if (action === "save-task") {
    saveTaskFromModal();
  } else if (action === "delete-task-modal") {
    deleteTaskById(el.getAttribute("data-id"));
    closeModal();
    renderContent();
  } else if (action === "pick-category") {
    var row = document.getElementById("modal-cat-row");
    row.setAttribute("data-selected", el.getAttribute("data-cat"));
    row.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-cat") === el.getAttribute("data-cat"));
    });
  } else if (action === "toggle-new-cat") {
    document.getElementById("modal-new-cat-row").classList.toggle("show");
    var input = document.getElementById("modal-new-cat-name");
    if (input) input.focus();
  } else if (action === "create-category") {
    var nameInput = document.getElementById("modal-new-cat-name");
    var name = nameInput.value.trim();
    if (!name) return;
    var used = state.categories.map(function(c){ return c.color; });
    var color = PALETTE.find(function(p){ return used.indexOf(p) === -1; }) || PALETTE[state.categories.length % PALETTE.length];
    var cat = { id: makeId(), name: name, color: color };
    state.categories.push(cat);
    saveCategories();
    var row = document.getElementById("modal-cat-row");
    row.setAttribute("data-selected", cat.id);
    var newChip = '<button type="button" class="aa-cat-pick selected" data-cat="'+cat.id+'" data-action="pick-category"><span class="aa-dot" style="background:'+cat.color+';width:7px;height:7px"></span>'+escapeHtml(cat.name)+'</button>';
    row.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){ btn.classList.remove("selected"); });
    document.querySelector('[data-action="toggle-new-cat"]').insertAdjacentHTML("beforebegin", newChip);
    nameInput.value = "";
    document.getElementById("modal-new-cat-row").classList.remove("show");
  } else if (action === "quick-add") {
    var qi = document.getElementById("quickadd-input");
    var title = qi.value.trim();
    if (!title) return;
    state.tasks.push({ id: makeId(), title: title, category: state.categories[0].id, date: today, done: false });
    saveTasks();
    renderContent();
  } else if (action === "quick-add-nodate") {
    var qni = document.getElementById("quickadd-nodate-input");
    var ndTitle = qni.value.trim();
    if (!ndTitle) return;
    state.tasks.push({ id: makeId(), title: ndTitle, category: state.categories[0].id, date: null, done: false });
    saveTasks();
    renderContent();
  } else if (action === "quick-add-note") {
    var noteInput = document.getElementById("note-quickadd-input");
    var noteContent = noteInput.value.trim();
    if (!noteContent) return;
    var nidx = state.notes.length;
    var qaContent = document.getElementById("content");
    var qaAvailW = (qaContent && qaContent.clientWidth) || Math.max(320, window.innerWidth - 60);
    var qaW = Math.min(220, Math.max(150, qaAvailW - 40));
    var perRow = Math.max(1, Math.floor(qaAvailW / (qaW + 20)));
    state.notes.push({
      id: makeId(), content: noteContent, contentHtml: escapeHtml(noteContent), updatedAt: Date.now(),
      x: 20 + (nidx % perRow) * (qaW + 20), y: 20 + Math.floor(nidx / perRow) * 240,
      w: qaW, h: 220, color: NOTE_COLORS[nidx % NOTE_COLORS.length]
    });
    saveNotes();
    renderContent();
  } else if (action === "toggle-note-color") {
    noteColorOpenId = noteColorOpenId === el.getAttribute("data-id") ? null : el.getAttribute("data-id");
    renderContent();
  } else if (action === "set-note-color") {
    var colorNote = state.notes.find(function(n){ return n.id === el.getAttribute("data-id"); });
    if (!colorNote) return;
    colorNote.color = el.getAttribute("data-color");
    noteColorOpenId = null;
    saveNotes();
    renderContent();
  } else if (action === "add-note-checkbox") {
    var checkboxNoteId = el.getAttribute("data-id");
    var checkboxBody = document.querySelector('.aa-note-body[data-id="'+checkboxNoteId+'"]');
    if (!checkboxBody) return;
    // Se o foco estava num rótulo de checkbox, window.getSelection() não reflete
    // a posição do cursor. Nesse caso, insere logo após a linha em foco.
    var activeRow = lastFocusedCheckRow && checkboxBody.contains(lastFocusedCheckRow) ? lastFocusedCheckRow : null;
    if (activeRow) {
      insertNoteCheckboxAfterRow(checkboxBody, activeRow);
    } else {
      insertNoteCheckboxAtCaret(checkboxBody);
    }
    saveNoteBody(checkboxBody);
  } else if (action === "delete-note") {
    state.notes = state.notes.filter(function(n){ return n.id !== el.getAttribute("data-id"); });
    saveNotes();
    renderContent();
  } else if (action === "toggle-accent-picker") {
    accentPickerOpen = !accentPickerOpen;
    renderShell();
  } else if (action === "set-accent") {
    state.accentColor = el.getAttribute("data-accent");
    saveAccentColor();
    accentPickerOpen = false;
    renderShell();
  } else if (action === "prev-month") {
    var cm = state.calMonth;
    state.calMonth = cm.m === 0 ? { y: cm.y - 1, m: 11 } : { y: cm.y, m: cm.m - 1 };
    renderContent();
  } else if (action === "next-month") {
    var cm2 = state.calMonth;
    state.calMonth = cm2.m === 11 ? { y: cm2.y + 1, m: 0 } : { y: cm2.y, m: cm2.m + 1 };
    renderContent();
  } else if (action === "filter-status") {
    state.taskFilter.status = el.getAttribute("data-value");
    state.taskCatFilterOpen = false;
    renderContent();
  } else if (action === "toggle-task-cat-filter") {
    state.taskCatFilterOpen = !state.taskCatFilterOpen;
    renderContent();
  } else if (action === "filter-cat") {
    state.taskFilter.cat = el.getAttribute("data-value");
    state.taskCatFilterOpen = false;
    renderContent();
  } else if (action === "edit-fin") {
    openFinModal(el.getAttribute("data-id"));
  } else if (action === "delete-fin") {
    deleteFinById(el.getAttribute("data-id"));
    renderContent();
  } else if (action === "close-fin-modal") {
    closeFinModal();
  } else if (action === "save-fin") {
    saveFinFromModal();
  } else if (action === "delete-fin-modal") {
    deleteFinById(el.getAttribute("data-id"));
    closeFinModal();
    renderContent();
  } else if (action === "toggle-fin-type") {
    var toggle = document.getElementById("fin-type-toggle");
    toggle.setAttribute("data-selected", el.getAttribute("data-type"));
    toggle.querySelectorAll(".aa-type-btn").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-type") === el.getAttribute("data-type"));
    });
  } else if (action === "pick-fin-category") {
    var frow = document.getElementById("fin-cat-row");
    frow.setAttribute("data-selected", el.getAttribute("data-cat"));
    frow.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-cat") === el.getAttribute("data-cat"));
    });
  } else if (action === "toggle-new-fin-cat") {
    document.getElementById("fin-new-cat-row").classList.toggle("show");
    var finp = document.getElementById("fin-new-cat-name");
    if (finp) finp.focus();
  } else if (action === "create-fin-category") {
    var fNameInput = document.getElementById("fin-new-cat-name");
    var fName = fNameInput.value.trim();
    if (!fName) return;
    var fBudgetInput = document.getElementById("fin-new-cat-budget");
    var fBudgetVal = parseFloat(fBudgetInput.value);
    var fUsed = state.finCategories.map(function(c){ return c.color; });
    var fColor = PALETTE.find(function(p){ return fUsed.indexOf(p) === -1; }) || PALETTE[state.finCategories.length % PALETTE.length];
    var fCat = { id: makeId(), name: fName, color: fColor, budget: (fBudgetVal && fBudgetVal > 0) ? fBudgetVal : null };
    state.finCategories.push(fCat);
    saveFinCategories();
    var frow2 = document.getElementById("fin-cat-row");
    frow2.setAttribute("data-selected", fCat.id);
    var fChip = '<button type="button" class="aa-cat-pick selected" data-cat="'+fCat.id+'" data-action="pick-fin-category"><span class="aa-dot" style="background:'+fCat.color+';width:7px;height:7px"></span>'+escapeHtml(fCat.name)+'</button>';
    frow2.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){ btn.classList.remove("selected"); });
    document.querySelector('[data-action="toggle-new-fin-cat"]').insertAdjacentHTML("beforebegin", fChip);
    fNameInput.value = ""; fBudgetInput.value = "";
    document.getElementById("fin-new-cat-row").classList.remove("show");
  } else if (action === "prev-fin-month") {
    var fm = state.finMonth;
    state.finMonth = fm.m === 0 ? { y: fm.y - 1, m: 11 } : { y: fm.y, m: fm.m - 1 };
    renderContent();
  } else if (action === "next-fin-month") {
    var fm2 = state.finMonth;
    state.finMonth = fm2.m === 11 ? { y: fm2.y + 1, m: 0 } : { y: fm2.y, m: fm2.m + 1 };
    renderContent();
  } else if (action === "filter-fin-type") {
    state.finFilter.type = el.getAttribute("data-value");
    renderContent();
  } else if (action === "filter-fin-cat") {
    state.finFilter.cat = el.getAttribute("data-value");
    renderContent();
  } else if (action === "edit-budget") {
    var bCat = finCatById(el.getAttribute("data-id"));
    var bInput = window.prompt("Orçamento mensal para "+bCat.name+" (R$). Deixe vazio para remover:", bCat.budget != null ? String(bCat.budget) : "");
    if (bInput === null) return;
    var bVal = parseFloat(bInput.replace(",", "."));
    bCat.budget = (bInput.trim() !== "" && !isNaN(bVal) && bVal > 0) ? bVal : null;
    saveFinCategories();
    renderContent();
  } else if (action === "open-cat-manager") {
    colorPickerFor = null;
    openCatManager(el.getAttribute("data-kind"));
  } else if (action === "close-cat-manager") {
    closeCatManager();
  } else if (action === "toggle-cat-color-picker") {
    var tid = el.getAttribute("data-id"), tkind = el.getAttribute("data-kind");
    var currentList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var currentScrollTop = currentList ? currentList.scrollTop : 0;
    if (colorPickerFor === tid) {
      colorPickerFor = null; colorPickerKind = null;
      colorPickerHexEnterApplied = false;
      openCatManager(tkind, currentScrollTop);
    } else {
      var tarr = tkind === "fin" ? state.finCategories : state.categories;
      var tcat = tarr.find(function(c){ return c.id === tid; });
      if (!tcat) return;
      colorPickerFor = tid; colorPickerKind = tkind; colorPickerHexEnterApplied = false; setColorPickerFromHex(tcat.color);
      openCatManager(tkind, currentScrollTop);
      updateColorPickerUI();
    }
  } else if (action === "cancel-cat-color") {
    var cancelList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var cancelScrollTop = cancelList ? cancelList.scrollTop : 0;
    colorPickerFor = null; colorPickerKind = null;
    colorPickerHexEnterApplied = false;
    openCatManager(state.catManager, cancelScrollTop);
  } else if (action === "apply-cat-color") {
    var akind = el.getAttribute("data-kind"), aid = el.getAttribute("data-id");
    var aarr = akind === "fin" ? state.finCategories : state.categories;
    var acat = aarr.find(function(c){ return c.id === aid; });
    var applyList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var applyScrollTop = applyList ? applyList.scrollTop : 0;
    if (acat) {
      acat.color = colorPickerDraft;
      if (akind === "fin") saveFinCategories(); else saveCategories();
      colorPickerFor = null; colorPickerKind = null;
      colorPickerHexEnterApplied = false;
      openCatManager(akind, applyScrollTop);
    }
  } else if (action === "pick-cat-color") {
    /* Mantido para compatibilidade com versões antigas do HTML. */
    var pkind = el.getAttribute("data-kind"), pid = el.getAttribute("data-id"), pcolor = el.getAttribute("data-color");
    var parr = pkind === "fin" ? state.finCategories : state.categories;
    var pcat = parr.find(function(c){ return c.id === pid; });
    if (pcat) {
      var pickList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
      var pickScrollTop = pickList ? pickList.scrollTop : 0;
      pcat.color = pcolor;
      if (pkind === "fin") saveFinCategories(); else saveCategories();
      colorPickerFor = null;
      openCatManager(pkind, pickScrollTop);
    }
  } else if (action === "delete-cat") {
    var dkind = el.getAttribute("data-kind"), did = el.getAttribute("data-id");
    var darr = dkind === "fin" ? state.finCategories : state.categories;
    if (darr.length <= 1) { window.alert("Precisa manter pelo menos uma categoria."); return; }
    var used = dkind === "fin" ? state.finTransactions.some(function(t){ return t.category === did; }) : state.tasks.some(function(t){ return t.category === did; });
    if (used) {
      var okDel = window.confirm("Essa categoria está em uso. Os itens dela serão movidos para a primeira categoria da lista. Continuar?");
      if (!okDel) return;
      var fallback = darr.find(function(c){ return c.id !== did; }).id;
      if (dkind === "fin") { state.finTransactions.forEach(function(t){ if (t.category === did) t.category = fallback; }); saveFinTransactions(); }
      else { state.tasks.forEach(function(t){ if (t.category === did) t.category = fallback; }); saveTasks(); }
    }
    var deleteList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var deleteScrollTop = deleteList ? deleteList.scrollTop : 0;
    if (dkind === "fin") { state.finCategories = darr.filter(function(c){ return c.id !== did; }); saveFinCategories(); }
    else { state.categories = darr.filter(function(c){ return c.id !== did; }); saveCategories(); }
    openCatManager(dkind, deleteScrollTop);
    renderContent();
  } else if (action === "add-cat-manager") {
    var akind = el.getAttribute("data-kind");
    var nameInput = document.getElementById("catmgr-new-name");
    var aName = nameInput.value.trim();
    if (!aName) return;
    var arr2 = akind === "fin" ? state.finCategories : state.categories;
    var used2 = arr2.map(function(c){ return c.color; });
    var color2 = PALETTE.find(function(p){ return used2.indexOf(p) === -1; }) || PALETTE[arr2.length % PALETTE.length];
    var newCat = akind === "fin" ? { id: makeId(), name: aName, color: color2, budget: null } : { id: makeId(), name: aName, color: color2 };
    arr2.push(newCat);
    if (akind === "fin") saveFinCategories(); else saveCategories();
    var addList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var addScrollTop = addList ? addList.scrollTop : 0;
    openCatManager(akind, addScrollTop);
  }
});

document.addEventListener("pointerdown", function(e){
  var hue = e.target.closest("[data-color-picker-part=\"hue\"]");
  var sv = e.target.closest("[data-color-picker-part=\"sv\"]");
  if (hue) { colorPickerDrag = "hue"; updateColorPickerFromWheel(e); e.preventDefault(); }
  else if (sv) { colorPickerDrag = "sv"; updateColorPickerFromSV(e); e.preventDefault(); }
});
document.addEventListener("pointermove", function(e){
  if (colorPickerDrag === "hue") updateColorPickerFromWheel(e);
  else if (colorPickerDrag === "sv") updateColorPickerFromSV(e);
});
document.addEventListener("pointerup", function(){ colorPickerDrag = null; });

document.addEventListener("input", function(e){
  if (!e.target.classList || !e.target.classList.contains("aa-color-picker-hex")) return;
  var rgb = hexToRgb(e.target.value);
  if (!rgb) return;
  var hsv = rgbToHsv(rgb.r,rgb.g,rgb.b);
  colorPickerH=hsv.h; colorPickerS=hsv.s; colorPickerV=hsv.v; colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV);
  colorPickerHexEnterApplied=false;
  updateColorPickerUI();
});

function saveCatManagerName(input){
  if (!input) return;
  var kind = input.getAttribute("data-kind");
  var id = input.getAttribute("data-id");
  var newName = input.value.trim();
  if (!newName) return;
  var arr = kind === "fin" ? state.finCategories : state.categories;
  var cat = arr.find(function(c){ return c.id === id; });
  if (cat && cat.name !== newName) {
    cat.name = newName;
    if (kind === "fin") saveFinCategories(); else saveCategories();
  }
}

document.addEventListener("focusout", function(e){
  if (e.target.classList && e.target.classList.contains("aa-catmgr-name")) {
    saveCatManagerName(e.target);
  }
  if (e.target.classList && e.target.classList.contains("aa-note-body")) {
    saveNoteBody(e.target);
  }
  if (e.target.classList && e.target.classList.contains("aa-note-check-label-input")) {
    var outBody = e.target.closest(".aa-note-body");
    if (outBody) saveNoteBody(outBody);
  }
  // Se chegou mudança remota enquanto editávamos, sincroniza agora.
  if (notesDirtyFromRemote && state.view === "notes") {
    setTimeout(function(){
      var ae = document.activeElement;
      if (ae && ae.closest && ae.closest(".aa-note-body")) return;
      if (noteDragState || noteResizeState) return;
      notesDirtyFromRemote = false;
      var cached = loadJSON("agenda-notes", null);
      if (cached) { state.notes = cached; renderContent(); }
    }, 300);
  }
});

var noteSaveTimer = null;
function scheduleNoteSave(){
  clearTimeout(noteSaveTimer);
  noteSaveTimer = setTimeout(function(){
    noteSaveTimer = null;
    saveNotes();
  }, 350);
}

function saveNoteBody(body){
  var noteId = body.getAttribute("data-id");
  var note = state.notes.find(function(n){ return n.id === noteId; });
  if (!note) return;

  var clone = body.cloneNode(true);
  clone.querySelectorAll(".aa-note-check").forEach(function(input){
    if (input.checked) input.setAttribute("checked", "checked");
    else input.removeAttribute("checked");
  });
  clone.querySelectorAll(".aa-note-check-label-input").forEach(function(input){
    input.setAttribute("value", input.value);
  });

  note.contentHtml = clone.innerHTML;
  note.content = body.innerText;
  note.updatedAt = Date.now();

  // Salva localmente imediatamente, mas envia para a nuvem com debounce.
  // Assim, digitar não dispara uma sincronização a cada tecla.
  save("agenda-notes", state.notes);
  scheduleNoteSave();
}

var savedNoteRange = null;
var lastFocusedCheckRow = null;

document.addEventListener("focusin", function(e){
  if (e.target.classList && e.target.classList.contains("aa-note-check-label-input")) {
    lastFocusedCheckRow = e.target.closest(".aa-note-check-row");
  } else if (e.target.classList && e.target.classList.contains("aa-note-body")) {
    lastFocusedCheckRow = null;
  }
});

function rememberNoteSelection(){
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  var node = sel.anchorNode;
  var body = node && node.nodeType === 3 ? node.parentElement : node;
  if (!body) return;
  var noteBody = body.closest ? body.closest(".aa-note-body") : null;
  if (noteBody) {
    // Cursor em texto livre: invalida a referência à linha de checkbox.
    lastFocusedCheckRow = null;
    savedNoteRange = {
      body: noteBody,
      range: sel.getRangeAt(0).cloneRange()
    };
  }
}

function insertNoteCheckboxAfterRow(body, row){
  var newRow = document.createElement("div");
  newRow.className = "aa-note-check-row";
  newRow.setAttribute("contenteditable", "false");
  newRow.innerHTML = '<input type="checkbox" class="aa-note-check"><input type="text" class="aa-note-check-label-input" value="" placeholder="" autocomplete="off">';
  row.parentNode.insertBefore(newRow, row.nextSibling);

  var label = newRow.querySelector(".aa-note-check-label-input");
  var range = document.createRange();
  range.selectNodeContents(label);
  range.collapse(false);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  savedNoteRange = { body: body, range: range.cloneRange() };
  label.focus();
}

function insertNoteCheckboxAtCaret(body){
  var row = document.createElement("div");
  row.className = "aa-note-check-row";
  row.setAttribute("contenteditable", "false");
  row.innerHTML = '<input type="checkbox" class="aa-note-check"><input type="text" class="aa-note-check-label-input" value="" placeholder="" autocomplete="off">';

  var range = null;
  if (savedNoteRange && savedNoteRange.body === body) {
    range = savedNoteRange.range.cloneRange();
  }

  if (range && body.contains(range.startContainer)) {
    range.deleteContents();
    range.insertNode(row);
  } else {
    body.appendChild(row);
  }

  var label = row.querySelector(".aa-note-check-label-input");
  var newRange = document.createRange();
  newRange.selectNodeContents(label);
  newRange.collapse(false);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(newRange);
  savedNoteRange = { body: body, range: newRange.cloneRange() };
  label.focus();
}

var noteColorOpenId = null;
function finishNoteGesture(){
  if (noteDragState) {
    var dCard = document.querySelector('.aa-note-card[data-id="'+noteDragState.id+'"]');
    if (dCard) { dCard.classList.remove("dragging"); dCard.style.zIndex = ""; }
    noteDragState = null;
    saveNotes();
  }
  if (noteResizeState) {
    var rCard = document.querySelector('.aa-note-card[data-id="'+noteResizeState.id+'"]');
    if (rCard) { rCard.classList.remove("resizing"); rCard.style.zIndex = ""; }
    noteResizeState = null;
    saveNotes();
  }
}

document.addEventListener("pointerdown", function(e){
  // --- Redimensionar ---
  var grip = e.target.closest(".aa-note-resize");
  if (grip) {
    var rCard = grip.closest(".aa-note-card");
    if (!rCard) return;
    var rId = rCard.getAttribute("data-id");
    var rNote = state.notes.find(function(n){ return n.id === rId; });
    if (!rNote) return;
    noteResizeState = {
      id: rId,
      startX: e.clientX, startY: e.clientY,
      startW: rCard.offsetWidth, startH: rCard.offsetHeight
    };
    rCard.classList.add("resizing");
    rCard.style.zIndex = 50;
    if (grip.setPointerCapture) { try { grip.setPointerCapture(e.pointerId); } catch(err){} }
    e.preventDefault();
    return;
  }

  // --- Arrastar ---
  var handle = e.target.closest(".aa-note-handle");
  if (!handle || e.target.closest(".aa-del-btn") || e.target.closest(".aa-note-tool") || e.target.closest(".aa-note-color-menu")) return;
  var card = handle.closest(".aa-note-card");
  if (!card) return;
  var id = card.getAttribute("data-id");
  var note = state.notes.find(function(n){ return n.id === id; });
  var canvas = document.querySelector(".aa-notes-canvas");
  if (!note || !canvas) return;
  var canvasRect = canvas.getBoundingClientRect();
  // Usa a posição real do card (pode estar clampada), não o valor bruto do estado.
  noteDragState = {
    id: id,
    offsetX: e.clientX - card.getBoundingClientRect().left,
    offsetY: e.clientY - card.getBoundingClientRect().top
  };
  card.classList.add("dragging");
  card.style.zIndex = 50;
  if (handle.setPointerCapture) { try { handle.setPointerCapture(e.pointerId); } catch(err){} }
  e.preventDefault();
});

document.addEventListener("pointermove", function(e){
  if (noteResizeState) {
    var rCard = document.querySelector('.aa-note-card[data-id="'+noteResizeState.id+'"]');
    var rNote = state.notes.find(function(n){ return n.id === noteResizeState.id; });
    var rCanvas = document.querySelector(".aa-notes-canvas");
    if (!rCard || !rNote || !rCanvas) return;
    var maxW = rCanvas.clientWidth - rCard.offsetLeft;
    var newW = Math.max(150, Math.min(noteResizeState.startW + (e.clientX - noteResizeState.startX), maxW));
    var newH = Math.max(130, noteResizeState.startH + (e.clientY - noteResizeState.startY));
    rNote.w = Math.round(newW); rNote.h = Math.round(newH);
    rCard.style.width = newW + "px";
    rCard.style.height = newH + "px";
    save("agenda-notes", state.notes);
    return;
  }

  if (!noteDragState) return;
  var canvas = document.querySelector(".aa-notes-canvas");
  var card = document.querySelector('.aa-note-card[data-id="'+noteDragState.id+'"]');
  var note = state.notes.find(function(n){ return n.id === noteDragState.id; });
  if (!canvas || !card || !note) return;
  var canvasRect = canvas.getBoundingClientRect();
  var newX = e.clientX - canvasRect.left - noteDragState.offsetX;
  var newY = e.clientY - canvasRect.top - noteDragState.offsetY;
  var maxX = canvas.clientWidth - card.offsetWidth;
  newX = Math.max(0, Math.min(newX, maxX > 0 ? maxX : 0));
  newY = Math.max(0, newY);
  note.x = Math.round(newX); note.y = Math.round(newY);
  card.style.left = newX + "px";
  card.style.top = newY + "px";
  save("agenda-notes", state.notes);
});

document.addEventListener("pointerup", finishNoteGesture);
document.addEventListener("pointercancel", finishNoteGesture);

document.addEventListener("change", function(e){
  if (e.target.id === "modal-nodate") {
    document.getElementById("modal-date").disabled = e.target.checked;
    var repeatField = document.getElementById("modal-repeat-field");
    if (repeatField) repeatField.style.display = e.target.checked ? "none" : "block";
  }
  if (e.target.id === "fin-parcel-check") {
    document.getElementById("fin-parcel-count-row").classList.toggle("show", e.target.checked);
  }
});

document.addEventListener("input", function(e){
  if (!e.target.classList) return;
  if (e.target.classList.contains("aa-note-body")) {
    saveNoteBody(e.target);
  } else if (e.target.classList.contains("aa-note-check-label-input")) {
    var lblBody = e.target.closest(".aa-note-body");
    if (lblBody) saveNoteBody(lblBody);
  }
});

document.addEventListener("change", function(e){
  if (e.target.classList && e.target.classList.contains("aa-note-check")) {
    var checkLabel = e.target.nextElementSibling;
    if (checkLabel) checkLabel.classList.toggle("done", e.target.checked);
    var checkBody = e.target.closest(".aa-note-body");
    if (checkBody) saveNoteBody(checkBody);
  }
});

document.addEventListener("selectionchange", rememberNoteSelection);

document.addEventListener("keydown", function(e){
  if (e.key === "Enter" && e.target.classList && (e.target.classList.contains("aa-note-check-label-input") || e.target.classList.contains("aa-note-check-label"))) {
    e.preventDefault();
    var row = e.target.closest(".aa-note-check-row");
    var body = e.target.closest(".aa-note-body");
    if (row && body) {
      var labelValue = e.target.classList.contains("aa-note-check-label-input")
        ? e.target.value.trim()
        : e.target.innerText.trim();

      // Checkbox vazia: anula a checkbox e continua em texto corrido.
      if (!labelValue) {
        var parent = row.parentNode;
        var next = row.nextSibling;
        row.remove();

        var textNode = document.createTextNode("");
        if (next) parent.insertBefore(textNode, next);
        else parent.appendChild(textNode);

        var range = document.createRange();
        range.setStart(textNode, 0);
        range.collapse(true);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        savedNoteRange = { body: body, range: range.cloneRange() };

        saveNoteBody(body);
      } else {
        insertNoteCheckboxAfterRow(body, row);
        saveNoteBody(body);
      }
    }
    return;
  }

  if (e.key === "Backspace" && e.target.classList && e.target.classList.contains("aa-note-check-label-input") && e.target.value === "") {
    var emptyRow = e.target.closest(".aa-note-check-row");
    var emptyBody = e.target.closest(".aa-note-body");
    if (emptyRow && emptyBody) {
      e.preventDefault();
      var prev = emptyRow.previousElementSibling;
      emptyRow.remove();
      if (prev) {
        var prevInput = prev.querySelector(".aa-note-check-label-input");
        if (prevInput) prevInput.focus();
      }
      saveNoteBody(emptyBody);
    }
    return;
  }

  // Backspace no início de uma linha de texto logo abaixo de uma checkbox:
  // o contenteditable apagaria o bloco inteiro. Em vez disso, move o foco
  // para o rótulo da checkbox anterior.
  if (e.key === "Backspace" && e.target.classList && e.target.classList.contains("aa-note-body")) {
    var bsSel = window.getSelection();
    if (bsSel && bsSel.rangeCount && bsSel.isCollapsed && bsSel.anchorOffset === 0) {
      var bsNode = bsSel.anchorNode;
      var bsEl = bsNode && bsNode.nodeType === 3 ? bsNode.parentElement : bsNode;
      var bsBlock = bsEl;
      while (bsBlock && bsBlock !== e.target && bsBlock.parentElement !== e.target) {
        bsBlock = bsBlock.parentElement;
      }
      var bsPrev = null;
      if (bsNode && bsNode.parentElement === e.target) bsPrev = bsNode.previousSibling;
      else if (bsBlock) bsPrev = bsBlock.previousSibling;
      if (bsPrev && bsPrev.nodeType === 1 && bsPrev.classList && bsPrev.classList.contains("aa-note-check-row")) {
        e.preventDefault();
        var bsInput = bsPrev.querySelector(".aa-note-check-label-input");
        if (bsInput) {
          bsInput.focus();
          bsInput.setSelectionRange(bsInput.value.length, bsInput.value.length);
        }
        return;
      }
    }
  }

  if (e.key === "Enter") {
    if (state.catManager && e.target.closest('.aa-catmgr-overlay')) {
      e.preventDefault();

      // Campo hexadecimal: primeiro Enter aplica a cor e mantém o picker aberto;
      // o segundo Enter fecha o gerenciamento.
      if (e.target.classList && e.target.classList.contains('aa-color-picker-hex')) {
        if (!colorPickerHexEnterApplied) {
          var hex = e.target.value.trim();
          var rgb = hexToRgb(hex);
          if (rgb) {
            var hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
            colorPickerH = hsv.h; colorPickerS = hsv.s; colorPickerV = hsv.v;
            colorPickerDraft = hsvToHex(colorPickerH, colorPickerS, colorPickerV);
            var hexKind = colorPickerKind;
            var hexId = colorPickerFor;
            var hexArr = hexKind === "fin" ? state.finCategories : state.categories;
            var hexCat = hexArr.find(function(c){ return c.id === hexId; });
            if (hexCat) {
              hexCat.color = colorPickerDraft;
              if (hexKind === "fin") saveFinCategories(); else saveCategories();
              colorPickerHexEnterApplied = true;
              updateColorPickerUI();
            }
          }
          return;
        }
        closeCatManager();
        return;
      }

      // Enter no nome: salva e fecha.
      if (e.target.classList && e.target.classList.contains('aa-catmgr-name')) {
        saveCatManagerName(e.target);
        closeCatManager();
        return;
      }

      // Enter no campo de nova categoria: adiciona e fecha.
      if (e.target.id === "catmgr-new-name") {
        var addCatBtn = document.querySelector('[data-action="add-cat-manager"]');
        if (addCatBtn) addCatBtn.click();
        closeCatManager();
        return;
      }

      // Enter em qualquer outra área do gerenciamento: fecha.
      closeCatManager();
      return;
    }

    if (e.target.id === "quickadd-input") document.querySelector('[data-action="quick-add"]').click();
    if (e.target.id === "quickadd-nodate-input") document.querySelector('[data-action="quick-add-nodate"]').click();
    if (e.target.id === "note-quickadd-input") document.querySelector('[data-action="quick-add-note"]').click();
    if (e.target.id === "modal-title") document.querySelector('[data-action="save-task"]').click();
    if (e.target.id === "modal-new-cat-name") document.querySelector('[data-action="create-category"]').click();
    if (e.target.id === "fin-desc" || e.target.id === "fin-amount") document.querySelector('[data-action="save-fin"]').click();
    if (e.target.id === "fin-new-cat-name") document.querySelector('[data-action="create-fin-category"]').click();
  }
  if (e.key === "Enter" && state.holidayModal && (e.target.id === "holiday-name" || e.target.id === "holiday-date")) {
    e.preventDefault();
    saveUserHolidayFromModal();
  }
  if (e.key === "Escape" && state.modal) closeModal();
  if (e.key === "Escape" && state.finModal) closeFinModal();
  if (e.key === "Escape" && state.holidayModal) closeHolidayModal();
});

/* ---------------- Início ---------------- */
initApp();
