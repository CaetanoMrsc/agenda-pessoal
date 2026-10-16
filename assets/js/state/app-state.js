/* ---------------- Estado ---------------- */
var today = todayISO();
var loaded = false;
var appLoadGeneration = 0;
var appLoadingUserId = null;
var realtimeChannel = null;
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
  dashboardDismissedHolidays: [],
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
function saveDashboardDismissedHolidays(){ persist("agenda-dashboard-holiday-dismissals", state.dashboardDismissedHolidays); }
function saveAccentColor(){ persist("agenda-accent-color", state.accentColor); }

function cloneCategories(categories){
  return categories.map(function(category){ return Object.assign({}, category); });
}

function resetAccountState(){
  state.theme = "light";
  state.view = "dashboard";
  state.tasks = [];
  state.categories = cloneCategories(DEFAULT_CATEGORIES);
  state.taskFilter = { cat: "all", status: "pending" };
  state.taskCatFilterOpen = false;
  state.finTransactions = [];
  state.finCategories = cloneCategories(FIN_DEFAULT_CATEGORIES);
  state.finFilter = { cat: "all", type: "all" };
  state.notes = [];
  state.userHolidays = [];
  state.dashboardDismissedHolidays = [];
  state.accentColor = "blue";
  state.modal = null;
  state.finModal = null;
  state.holidayModal = null;
  state.catManager = null;
  notesDirtyFromRemote = false;
  noteDragState = null;
  noteResizeState = null;
}

async function initApp(){
  if (!supabaseClient) {
    appLoadGeneration++;
    appLoadingUserId = null;
    currentUser = null;
    loaded = false;
    resetAccountState();
    authError = "Não foi possível iniciar a autenticação. Confira a conexão e a configuração do Supabase.";
    renderLogin();
    return;
  }
  var sessionResult = null;
  if (supabaseClient) {
    sessionResult = await supabaseClient.auth.getSession();
    if (sessionResult.error) {
      appLoadGeneration++;
      unsubscribeRealtime();
      currentUser = null;
      loaded = false;
      appLoadingUserId = null;
      resetAccountState();
      authError = "Não foi possível verificar a sessão.";
      renderLogin();
      return;
    }
    currentUser = sessionResult.data.session ? sessionResult.data.session.user : null;
    if (!currentUser) {
      appLoadGeneration++;
      unsubscribeRealtime();
      appLoadingUserId = null;
      loaded = false;
      resetAccountState();
      renderLogin();
      return;
    }
    if (!loaded && appLoadingUserId === currentUser.id) return;
  }
  var ownerId = currentUser ? currentUser.id : null;
  var generation = ++appLoadGeneration;
  cloudLoadErrors = Object.create(null);
  appLoadingUserId = ownerId;
  loaded = false;
  resetAccountState();
  if (supabaseClient) renderShell(); // mostra tela de carregamento enquanto busca na nuvem
  try {
    var r = await Promise.all([
      loadData("agenda-theme", "light"),
      loadData("agenda-tasks", []),
      loadData("agenda-categories", DEFAULT_CATEGORIES),
      loadData("agenda-fin-transactions", []),
      loadData("agenda-fin-categories", FIN_DEFAULT_CATEGORIES),
      loadData("agenda-notes", []),
      loadData("agenda-accent-color", "blue"),
      loadData("agenda-holidays", []),
      loadData("agenda-dashboard-holiday-dismissals", [])
    ]);
    if (generation !== appLoadGeneration || (supabaseClient && (!currentUser || currentUser.id !== ownerId))) return;
    state.theme = r[0]; state.tasks = r[1]; state.categories = cloneCategories(Array.isArray(r[2]) ? r[2] : DEFAULT_CATEGORIES); state.finTransactions = r[3]; state.finCategories = cloneCategories(Array.isArray(r[4]) ? r[4] : FIN_DEFAULT_CATEGORIES); state.notes = r[5]; state.accentColor = r[6]; state.userHolidays = Array.isArray(r[7]) ? r[7] : []; state.dashboardDismissedHolidays = Array.isArray(r[8]) ? r[8] : [];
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
    syncStatus = !supabaseClient ? "not-configured" : (Object.keys(cloudLoadErrors).length ? "error" : "ok");
  } catch(e) {
    if (generation !== appLoadGeneration) return;
    syncStatus = supabaseClient ? "error" : "not-configured";
  }
  if (generation !== appLoadGeneration || (supabaseClient && (!currentUser || currentUser.id !== ownerId))) return;
  appLoadingUserId = null;
  loaded = true;
  renderShell();
  subscribeRealtime(ownerId);
}

function unsubscribeRealtime(){
  if (realtimeChannel && supabaseClient) {
    supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

function subscribeRealtime(userId){
  unsubscribeRealtime();
  if (!supabaseClient || !userId || !currentUser || currentUser.id !== userId) return;
  realtimeChannel = supabaseClient.channel("kv_store_changes:"+userId)
    .on("postgres_changes", { event: "*", schema: "public", table: "kv_store" }, function(payload){
      var row = payload.new || payload.old;
      if (!row) return;
      if (!currentUser || currentUser.id !== userId || row.user_id !== userId) return;
      var key = row.key, value = payload.new ? payload.new.value : null;
      var localValue = key === "agenda-theme" ? state.theme :
        key === "agenda-tasks" ? state.tasks :
        key === "agenda-categories" ? state.categories :
        key === "agenda-fin-transactions" ? state.finTransactions :
        key === "agenda-fin-categories" ? state.finCategories :
        key === "agenda-notes" ? state.notes :
        key === "agenda-accent-color" ? state.accentColor :
        key === "agenda-holidays" ? state.userHolidays :
        key === "agenda-dashboard-holiday-dismissals" ? state.dashboardDismissedHolidays : undefined;
      if (payload.new && stableJson(localValue) === stableJson(value)) return;
      if (key === "agenda-theme" && value != null) state.theme = value;
      else if (key === "agenda-tasks") { state.tasks = value || []; save(key, state.tasks); }
      else if (key === "agenda-categories") { state.categories = value || cloneCategories(DEFAULT_CATEGORIES); save(key, state.categories); }
      else if (key === "agenda-fin-transactions") { state.finTransactions = value || []; save(key, state.finTransactions); }
      else if (key === "agenda-fin-categories") { state.finCategories = value || cloneCategories(FIN_DEFAULT_CATEGORIES); save(key, state.finCategories); }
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
      else if (key === "agenda-dashboard-holiday-dismissals") { state.dashboardDismissedHolidays = value || []; save(key, state.dashboardDismissedHolidays); }
      // Só evita o re-render se o usuário estiver de fato editando/arrastando uma nota.
      var activeEl = document.activeElement;
      var isEditingNote = activeEl && activeEl.closest ? activeEl.closest(".aa-note-body") : null;
      if (key !== "agenda-notes" || (!isEditingNote && !noteDragState && !noteResizeState)) renderShell();
    })
    .subscribe();
}
