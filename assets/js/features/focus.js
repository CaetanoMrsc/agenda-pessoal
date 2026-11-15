/* Foco: cronômetro Pomodoro ligado a uma tarefa e hábitos diários.

   Coleções sincronizadas:
   - `agenda-focus-sessions`: [{ id, taskId, title, category, date (AAAA-MM-DD), start (ms), minutes }]
     title e category são copiados da tarefa, para o relatório não depender dela existir.
   - `agenda-habits`: [{ id, name, color, days: [AAAA-MM-DD, …] }]  (dias em que o hábito foi feito)

   O cronômetro em andamento fica só neste aparelho (localStorage), para
   sobreviver a um recarregamento da página. */

var FOCUS_TIMER_KEY = "agenda-device-focus-timer";
var FOCUS_MINUTES_KEY = "agenda-device-focus-minutes";
var FOCUS_OPTIONS = [15, 25, 50];
var FOCUS_BREAKS = { 15: 3, 25: 5, 50: 10 };
var ISO_DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

var focusMinutes = (function(){
  try { var stored = parseInt(localStorage.getItem(FOCUS_MINUTES_KEY), 10); return FOCUS_OPTIONS.indexOf(stored) !== -1 ? stored : 25; } catch(e){ return 25; }
})();
// { mode: "focus" | "break" | "done", taskId, title, category, minutes, endsAt, pausedLeft (ms ou null), owner }
var focusTimer = null;
var focusTicker = null;
var focusReportDays = 7; // 7, 30 ou 0 (tudo)
var focusBaseTitle = document.title;

function validFocusSessions(value){
  return validRecords(value).filter(function(s){
    return typeof s.id === "string" && typeof s.minutes === "number" && s.minutes > 0 && ISO_DAY_RE.test(s.date || "");
  });
}
function validHabits(value){
  return validRecords(value).filter(function(h){ return typeof h.id === "string" && typeof h.name === "string"; }).map(function(h){
    return {
      id: h.id, name: h.name,
      color: typeof h.color === "string" ? h.color : PALETTE[0],
      days: (Array.isArray(h.days) ? h.days : []).filter(function(d){ return ISO_DAY_RE.test(d || ""); })
    };
  });
}

function formatDuration(minutes){
  minutes = Math.round(minutes);
  if (minutes < 60) return minutes + " min";
  var h = Math.floor(minutes / 60), m = minutes % 60;
  return h + "h" + (m ? " " + pad(m) : "");
}
function formatClock(ms){
  var total = Math.max(0, Math.ceil(ms / 1000));
  return pad(Math.floor(total / 60)) + ":" + pad(total % 60);
}

/* ---------------- Cronômetro ---------------- */
function focusOwnerId(){ return currentUser ? currentUser.id : "local"; }
function focusTimeLeft(){
  if (!focusTimer) return 0;
  return focusTimer.pausedLeft != null ? focusTimer.pausedLeft : focusTimer.endsAt - Date.now();
}
function storeFocusTimer(){
  try {
    if (focusTimer && focusTimer.mode !== "done") localStorage.setItem(FOCUS_TIMER_KEY, JSON.stringify(focusTimer));
    else localStorage.removeItem(FOCUS_TIMER_KEY);
  } catch(e){}
}
// Chamado depois de os dados carregarem: retoma o cronômetro que estava rodando neste aparelho.
function restoreFocusTimer(){
  if (focusTimer) return;
  try {
    var stored = JSON.parse(localStorage.getItem(FOCUS_TIMER_KEY) || "null");
    if (!stored || stored.owner !== focusOwnerId() || typeof stored.endsAt !== "number") return;
    focusTimer = stored;
    startFocusTicker();
  } catch(e){}
}
function startFocusTicker(){
  clearInterval(focusTicker);
  focusTicker = setInterval(tickFocus, 500);
  tickFocus();
}
// Só limpa a memória (troca de conta / saída): o que está salvo no aparelho continua para o dono.
function suspendFocusTimer(){
  clearInterval(focusTicker);
  focusTicker = null;
  focusTimer = null;
  renderFocusWidget();
  document.title = focusBaseTitle;
}

function startFocus(taskId){
  if (!loaded) return;
  if (focusTimer && focusTimer.mode === "focus") stopFocus(true);
  var task = taskId ? state.tasks.find(function(t){ return t.id === taskId; }) : null;
  focusTimer = {
    mode: "focus",
    taskId: task ? task.id : null,
    title: task ? task.title : "Foco livre",
    category: task ? task.category : null,
    minutes: focusMinutes,
    endsAt: Date.now() + focusMinutes * 60000,
    pausedLeft: null,
    owner: focusOwnerId()
  };
  storeFocusTimer();
  startFocusTicker();
  refreshFocusViews();
}
function toggleFocusPause(){
  if (!focusTimer || focusTimer.mode === "done") return;
  if (focusTimer.pausedLeft != null) { focusTimer.endsAt = Date.now() + focusTimer.pausedLeft; focusTimer.pausedLeft = null; }
  else focusTimer.pausedLeft = Math.max(0, focusTimer.endsAt - Date.now());
  storeFocusTimer();
  tickFocus();
  refreshFocusViews();
}
// Encerrar antes da hora: o tempo já focado (a partir de 1 min) entra no relatório.
function stopFocus(silent){
  if (!focusTimer) return;
  var timer = focusTimer;
  if (timer.mode === "focus") {
    var elapsed = Math.round((timer.minutes * 60000 - focusTimeLeft()) / 60000);
    if (elapsed >= 1) {
      recordFocusSession(timer, elapsed);
      if (!silent) showToast("Foco encerrado: " + formatDuration(elapsed) + " em “" + timer.title + "”");
    }
  }
  clearInterval(focusTicker);
  focusTicker = null;
  focusTimer = null;
  storeFocusTimer();
  document.title = focusBaseTitle;
  refreshFocusViews();
}
function recordFocusSession(timer, minutes){
  state.focusSessions.push({
    id: makeId(), taskId: timer.taskId, title: timer.title, category: timer.category,
    date: todayISO(), start: Date.now() - minutes * 60000, minutes: minutes
  });
  saveFocusSessions();
}
function focusBeep(){
  try {
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    var ctx = new Ctx();
    [0, 0.22].forEach(function(delay){
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + delay + 0.18);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay); osc.stop(ctx.currentTime + delay + 0.2);
    });
    setTimeout(function(){ ctx.close(); }, 800);
  } catch(e){}
}
function tickFocus(){
  if (!focusTimer) return;
  if (!loaded || focusTimer.owner !== focusOwnerId()) { suspendFocusTimer(); return; }
  var left = focusTimeLeft();
  if (left <= 0 && focusTimer.mode === "focus") {
    recordFocusSession(focusTimer, focusTimer.minutes);
    focusBeep();
    showToast("Pomodoro concluído: " + formatDuration(focusTimer.minutes) + " em “" + focusTimer.title + "”. Hora da pausa.");
    var rest = FOCUS_BREAKS[focusTimer.minutes] || 5;
    focusTimer.mode = "break";
    focusTimer.breakMinutes = rest;
    focusTimer.endsAt = Date.now() + rest * 60000;
    focusTimer.pausedLeft = null;
    storeFocusTimer();
    refreshFocusViews();
    left = focusTimeLeft();
  } else if (left <= 0 && focusTimer.mode === "break") {
    focusTimer.mode = "done";
    focusBeep();
    storeFocusTimer();
    refreshFocusViews();
  }
  var clock = focusTimer.mode === "done" ? "00:00" : formatClock(left);
  document.querySelectorAll("[data-focus-clock]").forEach(function(el){ el.textContent = clock; });
  document.title = focusTimer.mode === "done" ? focusBaseTitle : clock + " · " + (focusTimer.mode === "break" ? "Pausa" : focusTimer.title);
  if (!document.getElementById("aa-focus-widget")) renderFocusWidget();
}

/* Cartão flutuante com o cronômetro: fica fora do #app, visível em qualquer tela. */
function renderFocusWidget(){
  var el = document.getElementById("aa-focus-widget");
  var visible = !!focusTimer && loaded && state.view !== "focus";
  document.documentElement.classList.toggle("aa-has-focus-widget", visible);
  if (!visible) { if (el) el.remove(); return; }
  if (!el) {
    el = document.createElement("div");
    el.id = "aa-focus-widget";
    el.setAttribute("role", "timer");
    document.body.appendChild(el);
  }
  var t = focusTimer;
  var paused = t.pausedLeft != null;
  var label = t.mode === "focus" ? escapeHtml(t.title) : t.mode === "break" ? "Pausa" : "Pausa encerrada";
  el.className = "aa-focus-widget " + t.mode + (paused ? " paused" : "");
  el.innerHTML =
    '<button type="button" class="aa-focus-widget-main" data-action="goto-view" data-view="focus" title="Abrir a tela Foco">' +
      '<span class="aa-focus-widget-clock" data-focus-clock>'+(t.mode === "done" ? "00:00" : formatClock(focusTimeLeft()))+'</span>' +
      '<span class="aa-focus-widget-title">'+label+'</span>' +
    '</button>' +
    (t.mode === "done"
      ? '<button type="button" class="aa-focus-widget-btn text" data-action="focus-again">Novo foco</button>'
      : '<button type="button" class="aa-focus-widget-btn" data-action="focus-pause" aria-label="'+(paused ? "Continuar" : "Pausar")+'" title="'+(paused ? "Continuar" : "Pausar")+'">'+(paused ? ICONS.play : ICONS.pause)+'</button>') +
    '<button type="button" class="aa-focus-widget-btn" data-action="focus-stop" aria-label="Encerrar" title="Encerrar">'+(t.mode === "focus" ? ICONS.stop : ICONS.x)+'</button>';
}
function refreshFocusViews(){
  renderFocusWidget();
  if (loaded && (state.view === "focus" || state.view === "dashboard" || state.view === "tasks")) renderContent();
}

/* ---------------- Relatório ---------------- */
function focusSessionsSince(days){
  if (!days) return state.focusSessions;
  var cutoff = addDaysToISO(today, -(days - 1));
  return state.focusSessions.filter(function(s){ return s.date >= cutoff; });
}
function focusTotal(list){ return list.reduce(function(sum, s){ return sum + s.minutes; }, 0); }
// [{ id, name, color, minutes }] em ordem decrescente de tempo.
function focusByCategory(list){
  var groups = {};
  list.forEach(function(s){
    var cat = s.category ? state.categories.find(function(c){ return c.id === s.category; }) : null;
    var key = cat ? cat.id : "__none";
    if (!groups[key]) groups[key] = { id: key, name: cat ? cat.name : (s.category ? "Categoria removida" : "Sem tarefa"), color: cat ? cat.color : "var(--line-strong)", minutes: 0 };
    groups[key].minutes += s.minutes;
  });
  return Object.keys(groups).map(function(k){ return groups[k]; }).sort(function(a,b){ return b.minutes - a.minutes; });
}

/* ---------------- Hábitos ---------------- */
function habitById(id){ return state.habits.find(function(h){ return h.id === id; }) || null; }
// Sequência atual: dias seguidos até hoje (ou até ontem, se hoje ainda não foi marcado).
function habitStreak(habit){
  var done = {};
  habit.days.forEach(function(d){ done[d] = true; });
  var cursor = done[today] ? today : addDaysToISO(today, -1);
  var count = 0;
  while (done[cursor]) { count++; cursor = addDaysToISO(cursor, -1); }
  return count;
}
function habitBestStreak(habit){
  var days = habit.days.slice().sort();
  var best = 0, run = 0, previous = null;
  days.forEach(function(d){
    if (d === previous) return;
    run = previous && addDaysToISO(previous, 1) === d ? run + 1 : 1;
    if (run > best) best = run;
    previous = d;
  });
  return best;
}
function toggleHabitDay(id, iso){
  var habit = habitById(id);
  if (!habit || iso > today) return;
  var index = habit.days.indexOf(iso);
  if (index === -1) { habit.days.push(iso); habit.days.sort(); }
  else habit.days.splice(index, 1);
  saveHabits();
  renderContent();
}
function addHabit(name){
  name = String(name || "").trim();
  if (!name) return;
  var used = state.habits.map(function(h){ return h.color; });
  var color = PALETTE.find(function(p){ return used.indexOf(p) === -1; }) || PALETTE[state.habits.length % PALETTE.length];
  state.habits.push({ id: makeId(), name: name.slice(0, 60), color: color, days: [] });
  saveHabits();
}
var HABIT_DELETE = { remove: true }; // valor do botão Excluir (não se confunde com um nome digitado)
function editHabit(id){
  var habit = habitById(id);
  if (!habit) return;
  showDialog({
    title: "Hábito",
    input: { label: "Nome", value: habit.name, placeholder: "Ex.: Academia" },
    actions: [{ label: "Cancelar", value: null }, { label: "Excluir", value: HABIT_DELETE, kind: "danger" }, { label: "Salvar", value: "save", kind: "primary" }]
  }).then(function(result){
    if (result === null || !loaded) return;
    var current = habitById(id);
    if (!current) return;
    if (result === HABIT_DELETE) {
      var index = state.habits.indexOf(current);
      state.habits.splice(index, 1);
      saveHabits();
      renderContent();
      showToast("Hábito excluído", { label: "Desfazer", run: function(){
        if (!loaded || habitById(current.id)) return;
        state.habits.splice(Math.min(index, state.habits.length), 0, current);
        saveHabits();
        renderContent();
      }});
      return;
    }
    var name = String(result).trim();
    if (name && name !== current.name) { current.name = name.slice(0, 60); saveHabits(); renderContent(); }
  });
}

/* ---------------- Eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "focus-start") {
    // Na tela Foco o botão usa a tarefa escolhida na lista; nas linhas, a própria tarefa.
    var select = document.getElementById("focus-task-select");
    if (focusTimer && focusTimer.mode === "focus" && el.hasAttribute("data-id") && focusTimer.taskId === el.getAttribute("data-id")) {
      showToast("Esta tarefa já está em foco.");
      return;
    }
    startFocus(el.hasAttribute("data-id") ? el.getAttribute("data-id") : (select ? select.value : null));
  } else if (action === "focus-pause") toggleFocusPause();
  else if (action === "focus-stop") stopFocus(false);
  else if (action === "focus-again") startFocus(focusTimer ? focusTimer.taskId : null);
  else if (action === "focus-minutes") {
    focusMinutes = parseInt(el.getAttribute("data-value"), 10) || 25;
    try { localStorage.setItem(FOCUS_MINUTES_KEY, String(focusMinutes)); } catch(err){}
    renderContent();
  } else if (action === "focus-report-days") {
    focusReportDays = parseInt(el.getAttribute("data-value"), 10) || 0;
    renderContent();
  } else if (action === "focus-delete-session") {
    var sessionId = el.getAttribute("data-id");
    var index = state.focusSessions.findIndex(function(s){ return s.id === sessionId; });
    if (index < 0) return;
    var removed = state.focusSessions.splice(index, 1)[0];
    saveFocusSessions();
    renderContent();
    showToast("Sessão removida do relatório", { label: "Desfazer", run: function(){
      if (!loaded || state.focusSessions.some(function(s){ return s.id === removed.id; })) return;
      state.focusSessions.splice(Math.min(index, state.focusSessions.length), 0, removed);
      saveFocusSessions();
      renderContent();
    }});
  } else if (action === "habit-toggle") toggleHabitDay(el.getAttribute("data-id"), el.getAttribute("data-date"));
  else if (action === "habit-edit") editHabit(el.getAttribute("data-id"));
  else if (action === "habit-add") {
    var input = document.getElementById("habit-quickadd-input");
    if (!input || !input.value.trim()) { if (input) input.focus(); return; }
    addHabit(input.value);
    input.value = "";
    renderContent();
    var next = document.getElementById("habit-quickadd-input");
    if (next) next.focus();
  }
});
document.addEventListener("keydown", function(e){
  if (e.key === "Enter" && e.target.id === "habit-quickadd-input") {
    e.preventDefault();
    var button = document.querySelector('[data-action="habit-add"]');
    if (button) button.click();
  }
});
