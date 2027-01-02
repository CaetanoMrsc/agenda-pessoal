/* ---------------- Estado ---------------- */
var today = todayISO();
var loaded = false;
var appLoadGeneration = 0;
var appLoadingUserId = null;
var realtimeChannel = null;
var notesDirtyFromRemote = false;
var pendingRemoteNotes = null;
var noteDragState = null;
var noteResizeState = null;
var syncStatus = supabaseClient ? "connecting" : "not-configured"; // connecting | ok | error | not-configured
var state = {
  theme: deviceTheme(),
  view: "dashboard",
  tasks: [],
  categories: DEFAULT_CATEGORIES,
  calMonth: (function(){ var d = new Date(); return { y: d.getFullYear(), m: d.getMonth() }; })(),
  taskFilter: { cat: "all", status: "pending", scope: "categories", course: "all" }, // scope: "categories" | "college"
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
  courses: [], // disciplinas da faculdade (features/courses.js)
  courseModal: null, // { editingId: string|null }
  dayModal: null, // { date } — painel do dia aberto no calendário
  focusSessions: [], // sessões de Pomodoro concluídas (features/focus.js)
  habits: [], // hábitos diários, semanais ou mensais (features/focus.js)
  workouts: [], // treinos (features/training.js)
  trainingSelected: null, // id do treino em destaque (null = o mais recente)
  trainingType: "all",
  accentColor: DEFAULT_ACCENT
};

/* Categorias arquivadas (archived: true) saem das listas de escolha e dos filtros,
   mas continuam valendo para os itens que já as usam. */
function activeCats(list){ return list.filter(function(c){ return !c.archived; }); }
// Lista para um seletor: as ativas e, se estiver arquivada, a que já está escolhida.
function pickableCats(list, selectedId){ return list.filter(function(c){ return !c.archived || c.id === selectedId; }); }
function defaultTaskCategory(){ return activeCats(state.categories)[0] || state.categories[0]; }
function defaultFinCategory(){ return activeCats(state.finCategories)[0] || state.finCategories[0]; }
function catById(id){ return state.categories.find(function(c){ return c.id === id; }) || defaultTaskCategory(); }
function finCatById(id){ return state.finCategories.find(function(c){ return c.id === id; }) || defaultFinCategory(); }
function categoriesAlpha(list){ return list.slice().sort(function(a,b){ return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }); }); }

function saveTasks(){ persist("agenda-tasks", state.tasks); }
function saveCategories(){ persist("agenda-categories", state.categories); }
function saveTheme(){ persist("agenda-theme", state.theme); }
function saveFinCategories(){ persist("agenda-fin-categories", state.finCategories); }
function saveFinTransactions(){ persist("agenda-fin-transactions", state.finTransactions); }
function saveNotes(){ persist("agenda-notes", state.notes); }
function saveUserHolidays(){ persist("agenda-holidays", state.userHolidays); }
function saveDashboardDismissedHolidays(){ persist("agenda-dashboard-holiday-dismissals", state.dashboardDismissedHolidays); }
// Tema Mile High (dez/2026): a cor de destaque antiga vira o laranja Broncos uma vez por conta.
function accentMigrated(){ try { return localStorage.getItem("agenda-device-accent-mh:" + (currentUser ? currentUser.id : "local")) === "1"; } catch(e){ return false; } }
function markAccentMigrated(){ try { localStorage.setItem("agenda-device-accent-mh:" + (currentUser ? currentUser.id : "local"), "1"); } catch(e){} }
function saveAccentColor(){ persist("agenda-accent-color", state.accentColor); }
function saveCourses(){ persist("agenda-courses", state.courses); }
function saveFocusSessions(){ persist("agenda-focus-sessions", state.focusSessions); }
function saveHabits(){ persist("agenda-habits", state.habits); }

function cloneCategories(categories, fallback){
  var valid = Array.isArray(categories) ? categories.filter(function(category){
    return category && typeof category === "object" && typeof category.id === "string" && typeof category.name === "string";
  }) : [];
  return (valid.length ? valid : (fallback || DEFAULT_CATEGORIES)).map(function(category){ return Object.assign({}, category); });
}

function validRecords(value){
  return Array.isArray(value) ? value.filter(function(item){ return item && typeof item === "object" && !Array.isArray(item); }) : [];
}

function resetAccountState(){
  state.theme = deviceTheme();
  state.view = "dashboard";
  state.tasks = [];
  state.categories = cloneCategories(DEFAULT_CATEGORIES);
  state.taskFilter = { cat: "all", status: "pending", scope: "categories", course: "all" };
  state.taskCatFilterOpen = false;
  state.finTransactions = [];
  state.finCategories = cloneCategories(FIN_DEFAULT_CATEGORIES);
  state.finFilter = { cat: "all", type: "all" };
  state.notes = [];
  state.userHolidays = [];
  state.dashboardDismissedHolidays = [];
  state.courses = [];
  state.courseModal = null;
  state.dayModal = null;
  state.focusSessions = [];
  state.habits = [];
  state.workouts = [];
  state.trainingSelected = null;
  state.trainingType = "all";
  if (typeof closeTrainingDialog === "function") closeTrainingDialog();
  if (typeof suspendFocusTimer === "function") suspendFocusTimer();
  if (typeof closeRewind === "function") closeRewind();
  state.accentColor = DEFAULT_ACCENT;
  state.modal = null;
  state.finModal = null;
  state.holidayModal = null;
  state.catManager = null;
  notesDirtyFromRemote = false;
  pendingRemoteNotes = null;
  noteDragState = null;
  noteResizeState = null;
  // Um "Desfazer" pendente não pode ser aplicado em outra conta.
  if (typeof hideToast === "function") hideToast();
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
  var authGeneration = appLoadGeneration;
  if (supabaseClient) {
    try {
      sessionResult = await supabaseClient.auth.getSession();
    } catch(e) {
      if (authGeneration !== appLoadGeneration) return;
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
    if (authGeneration !== appLoadGeneration) return;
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
      loadData("agenda-theme", null),
      loadData("agenda-tasks", []),
      loadData("agenda-categories", DEFAULT_CATEGORIES),
      loadData("agenda-fin-transactions", []),
      loadData("agenda-fin-categories", FIN_DEFAULT_CATEGORIES),
      loadData("agenda-notes", []),
      loadData("agenda-accent-color", DEFAULT_ACCENT),
      loadData("agenda-holidays", []),
      loadData("agenda-dashboard-holiday-dismissals", []),
      loadData("agenda-courses", []),
      loadData("agenda-focus-sessions", []),
      loadData("agenda-habits", []),
      loadData("agenda-workouts", [])
    ]);
    if (generation !== appLoadGeneration || (supabaseClient && (!currentUser || currentUser.id !== ownerId))) return;
    state.theme = (r[0] === "dark" || r[0] === "light") ? r[0] : deviceTheme();
    state.tasks = validRecords(r[1]);
    state.categories = cloneCategories(r[2], DEFAULT_CATEGORIES);
    state.finTransactions = validRecords(r[3]);
    state.finCategories = cloneCategories(r[4], FIN_DEFAULT_CATEGORIES);
    state.notes = validRecords(r[5]);
    state.accentColor = ACCENT_PRESETS[r[6]] ? r[6] : DEFAULT_ACCENT;
    state.userHolidays = validRecords(r[7]);
    state.dashboardDismissedHolidays = Array.isArray(r[8]) ? r[8].filter(function(key){ return typeof key === "string"; }) : [];
    state.courses = validCourses(r[9]);
    state.focusSessions = validFocusSessions(r[10]);
    state.habits = validHabits(r[11]);
    state.workouts = validWorkouts(r[12]);
    if (state.accentColor !== DEFAULT_ACCENT && r[6] !== DEFAULT_ACCENT && ["amber", "graphite"].indexOf(state.accentColor) !== -1 && !accentMigrated()) {
      state.accentColor = DEFAULT_ACCENT;
      saveAccentColor();
    }
    markAccentMigrated();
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
  ensureCourseCategories(false); // disciplinas antigas ganham a sua categoria de tarefas
  renderShell();
  restoreFocusTimer();
  subscribeRealtime(ownerId);
}

function unsubscribeRealtime(){
  if (realtimeChannel && supabaseClient) {
    supabaseClient.removeChannel(realtimeChannel);
    realtimeChannel = null;
  }
}

function applyPendingRemoteNotes(preserveId){
  if (!pendingRemoteNotes || noteDragState || noteResizeState) return false;
  var remoteNotes = pendingRemoteNotes;
  pendingRemoteNotes = null;
  notesDirtyFromRemote = false;
  if (!Array.isArray(remoteNotes)) return false;

  // Aplica o snapshot remoto inteiro, preservando o cartão que estava em uso.
  var localNote = preserveId ? state.notes.find(function(note){ return note.id === preserveId; }) : null;
  state.notes = remoteNotes.slice();
  if (localNote) {
    var index = state.notes.findIndex(function(note){ return note.id === preserveId; });
    if (index < 0) state.notes.push(localNote);
    else state.notes[index] = localNote;
  }
  saveNotes();
  renderShell();
  return true;
}

/* O aviso do Supabase tem limite de tamanho (1.024 KB): acima dele chega só com os campos
   curtos, sem o `value`. Isso não é uma lista vazia: busca o valor completo na tabela.
   Se algo for salvo aqui durante a busca, ela é descartada, porque a gravação gera outro aviso. */
var REFETCH_WAIT_MS = 400;
var REFETCH_RETRY_MS = 5000;
var REFETCH_TRIES = 4;
var refetchTimers = Object.create(null);
function refetchRemote(userId, key, attempt){
  attempt = attempt || 1;
  clearTimeout(refetchTimers[key]);
  refetchTimers[key] = setTimeout(async function(){
    var active = function(){ return loaded && currentUser && currentUser.id === userId; };
    if (!active()) return;
    var queueKey = userId+":"+key;
    await (saveQueues[queueKey] || Promise.resolve()); // primeiro termina o que está sendo salvo
    var version = saveVersions[queueKey];
    var remote = await fetchKV(key, userId);
    if (!active() || version !== saveVersions[queueKey]) return;
    if (remote.ok) { if (remote.found && remote.value != null) applyRemoteChange(key, remote.value); }
    else if (attempt < REFETCH_TRIES) refetchRemote(userId, key, attempt + 1);
  }, attempt === 1 ? REFETCH_WAIT_MS : REFETCH_RETRY_MS);
}

// Aplica neste aparelho um valor que mudou na nuvem.
function applyRemoteChange(key, value){
  var localValue = key === "agenda-theme" ? state.theme :
    key === "agenda-tasks" ? state.tasks :
    key === "agenda-categories" ? state.categories :
    key === "agenda-fin-transactions" ? state.finTransactions :
    key === "agenda-fin-categories" ? state.finCategories :
    key === "agenda-notes" ? state.notes :
    key === "agenda-accent-color" ? state.accentColor :
    key === "agenda-holidays" ? state.userHolidays :
    key === "agenda-dashboard-holiday-dismissals" ? state.dashboardDismissedHolidays :
    key === "agenda-courses" ? state.courses :
    key === "agenda-focus-sessions" ? state.focusSessions :
    key === "agenda-habits" ? state.habits :
    key === "agenda-workouts" ? state.workouts : undefined;
  // Chave que esta tela não usa (ex.: agenda-nfl-games, do widget): não redesenha nada.
  if (localValue === undefined) return;
  if (stableJson(localValue) === stableJson(value)) return;
  if (key === "agenda-theme" && value != null) { state.theme = value === "dark" ? "dark" : "light"; save(key, state.theme); }
  else if (key === "agenda-tasks") { state.tasks = validRecords(value); save(key, state.tasks); }
  else if (key === "agenda-categories") { state.categories = cloneCategories(value, DEFAULT_CATEGORIES); save(key, state.categories); }
  else if (key === "agenda-fin-transactions") { state.finTransactions = validRecords(value); save(key, state.finTransactions); }
  else if (key === "agenda-fin-categories") { state.finCategories = cloneCategories(value, FIN_DEFAULT_CATEGORIES); save(key, state.finCategories); }
  else if (key === "agenda-notes") {
    // Durante a edição de uma nota, não substitui o estado/DOM local por
    // um evento realtime que possa chegar enquanto o usuário digita.
    var ae = document.activeElement;
    var editingNote = ae && ae.closest ? ae.closest(".aa-note-body") : null;
    var gesturing = noteDragState || noteResizeState;
    if (!editingNote && !gesturing) {
      state.notes = validRecords(value);
      save(key, state.notes);
      notesDirtyFromRemote = false;
    } else {
      // Marca para atualizar assim que o usuário terminar de editar.
      pendingRemoteNotes = Array.isArray(value) ? value : [];
      notesDirtyFromRemote = true;
    }
  }
  else if (key === "agenda-accent-color" && value != null) { state.accentColor = ACCENT_PRESETS[value] ? value : DEFAULT_ACCENT; save(key, state.accentColor); }
  else if (key === "agenda-holidays") { state.userHolidays = validRecords(value); save(key, state.userHolidays); }
  else if (key === "agenda-dashboard-holiday-dismissals") { state.dashboardDismissedHolidays = Array.isArray(value) ? value.filter(function(item){ return typeof item === "string"; }) : []; save(key, state.dashboardDismissedHolidays); }
  else if (key === "agenda-courses") { state.courses = validCourses(value); save(key, state.courses); ensureCourseCategories(false); }
  else if (key === "agenda-focus-sessions") { state.focusSessions = validFocusSessions(value); save(key, state.focusSessions); }
  else if (key === "agenda-habits") { state.habits = validHabits(value); save(key, state.habits); }
  else if (key === "agenda-workouts") { state.workouts = validWorkouts(value); save(key, state.workouts); }
  // Só evita o re-render se o usuário estiver de fato editando/arrastando uma nota.
  var activeEl = document.activeElement;
  var isEditingNote = activeEl && activeEl.closest ? activeEl.closest(".aa-note-body") : null;
  if (key !== "agenda-notes" || (!isEditingNote && !noteDragState && !noteResizeState)) renderShell();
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
      if (payload.new && value == null) refetchRemote(userId, key);
      else applyRemoteChange(key, value);
    })
    .subscribe();
}
