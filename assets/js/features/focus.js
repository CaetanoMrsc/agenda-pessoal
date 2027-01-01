/* Foco: cronômetro Pomodoro ligado a uma tarefa e hábitos (diários, semanais ou mensais).

   Coleções sincronizadas:
   - `agenda-focus-sessions`: [{ id, taskId, title, category, date (AAAA-MM-DD), start (ms), minutes }]
     title e category são copiados da tarefa, para o relatório não depender dela existir.
   - `agenda-habits`: [{ id, name, color, freq, goal, days: [AAAA-MM-DD, …] }]  (dias em que o hábito foi feito)
     freq é "daily" (padrão), "weekly" ou "monthly". Os dias não mudam com ela: um hábito semanal
     está feito quando a semana (segunda a domingo) tem `goal` dias marcados; o mensal, quando o
     mês tem. goal é 1 se faltar, e sempre 1 no diário.

   O cronômetro em andamento fica só neste aparelho (localStorage), para
   sobreviver a um recarregamento da página. */

var FOCUS_TIMER_KEY = "agenda-device-focus-timer";
var FOCUS_MINUTES_KEY = "agenda-device-focus-minutes";
var FOCUS_OPTIONS = [15, 25, 50];
var FOCUS_BREAKS = { 15: 3, 25: 5, 50: 10 };
// one/many: unidade da sequência; now: o período atual, como aparece nos textos.
var HABIT_FREQS = {
  daily: { label: "Diário", group: "Diários", one: "dia seguido", many: "dias seguidos", now: "hoje", max: 1 },
  weekly: { label: "Semanal", group: "Semanais", one: "semana seguida", many: "semanas seguidas", now: "esta semana", per: "por semana", max: 7 },
  monthly: { label: "Mensal", group: "Mensais", one: "mês seguido", many: "meses seguidos", now: "este mês", per: "por mês", max: 31 }
};
var HABIT_FREQ_ORDER = ["daily", "weekly", "monthly"];
var habitNew = { freq: "daily", goal: 1 }; // escolha do campo "Novo hábito"
var habitPick = null; // { id, period }: período aberto para escolher os dias (metas acima de 1)
function habitGoal(freq, value){
  value = Math.floor(Number(value)) || 1;
  return Math.min(HABIT_FREQS[freq].max, Math.max(1, value));
}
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
    var freq = HABIT_FREQS[h.freq] ? h.freq : "daily";
    return {
      id: h.id, name: h.name,
      color: typeof h.color === "string" ? h.color : PALETTE[0],
      freq: freq,
      goal: habitGoal(freq, h.goal),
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
/* Período de uma data, identificado pelo primeiro dia dele: o próprio dia, a
   segunda-feira da semana ou o dia 1º do mês. */
function habitPeriod(freq, iso){
  if (freq === "weekly") return addDaysToISO(iso, -((fromISO(iso).getDay() + 6) % 7));
  if (freq === "monthly") return iso.slice(0, 8) + "01";
  return iso;
}
function shiftHabitPeriod(freq, period, n){
  if (freq === "weekly") return addDaysToISO(period, n * 7);
  if (freq === "monthly") { var d = fromISO(period); return toISO(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
  return addDaysToISO(period, n);
}
// Dias diferentes marcados em cada período: { "AAAA-MM-DD": quantos }
function habitCounts(habit){
  var counts = {}, seen = {};
  habit.days.forEach(function(d){
    if (seen[d]) return;
    seen[d] = true;
    var period = habitPeriod(habit.freq, d);
    counts[period] = (counts[period] || 0) + 1;
  });
  return counts;
}
// Períodos em que a meta foi cumprida: { "AAAA-MM-DD": true }
function habitDonePeriods(habit){
  var counts = habitCounts(habit), done = {};
  Object.keys(counts).forEach(function(p){ if (counts[p] >= habit.goal) done[p] = true; });
  return done;
}
function habitDoneNow(habit){ return !!habitDonePeriods(habit)[habitPeriod(habit.freq, today)]; }
// Sequência atual: períodos seguidos até o atual (ou até o anterior, se o atual ainda não foi marcado).
function habitStreak(habit){
  var done = habitDonePeriods(habit);
  var cursor = habitPeriod(habit.freq, today);
  if (!done[cursor]) cursor = shiftHabitPeriod(habit.freq, cursor, -1);
  var count = 0;
  while (done[cursor]) { count++; cursor = shiftHabitPeriod(habit.freq, cursor, -1); }
  return count;
}
function habitBestStreak(habit){
  var best = 0, run = 0, previous = null;
  Object.keys(habitDonePeriods(habit)).sort().forEach(function(p){
    run = previous && shiftHabitPeriod(habit.freq, previous, 1) === p ? run + 1 : 1;
    if (run > best) best = run;
    previous = p;
  });
  return best;
}
/* Meta 1: marca ou desmarca o período da data. No período atual grava o dia de hoje; num
   período passado, a data recebida. Desmarcar tira todos os dias daquele período. */
function toggleHabitPeriod(id, iso){
  var habit = habitById(id);
  if (!habit || iso > today) return;
  var period = habitPeriod(habit.freq, iso);
  var inPeriod = habit.days.filter(function(d){ return habitPeriod(habit.freq, d) === period; });
  if (!inPeriod.length) {
    habit.days.push(period === habitPeriod(habit.freq, today) ? today : iso);
    habit.days.sort();
  } else {
    habit.days = habit.days.filter(function(d){ return inPeriod.indexOf(d) === -1; });
    // Mais de um dia de uma vez (o hábito já foi diário): dá para voltar atrás.
    if (inPeriod.length > 1) showToast(inPeriod.length + " dias desmarcados", { label: "Desfazer", run: function(){
      var current = loaded && habitById(id);
      if (!current) return;
      inPeriod.forEach(function(d){ if (current.days.indexOf(d) === -1) current.days.push(d); });
      current.days.sort();
      saveHabits();
      renderContent();
    }});
  }
  saveHabits();
  renderContent();
}
// Metas acima de 1: marca ou desmarca só aquele dia.
function toggleHabitDay(id, iso){
  var habit = habitById(id);
  if (!habit || iso > today) return;
  if (habit.days.indexOf(iso) === -1) { habit.days.push(iso); habit.days.sort(); }
  else habit.days = habit.days.filter(function(d){ return d !== iso; });
  saveHabits();
  renderContent();
}
function addHabit(name, freq, goal){
  name = String(name || "").trim();
  if (!name) return;
  var used = state.habits.map(function(h){ return h.color; });
  var color = PALETTE.find(function(p){ return used.indexOf(p) === -1; }) || PALETTE[state.habits.length % PALETTE.length];
  state.habits.push({ id: makeId(), name: name.slice(0, 60), color: color, freq: freq, goal: habitGoal(freq, goal), days: [] });
  saveHabits();
}
var HABIT_DELETE = { remove: true }; // valor do botão Excluir (não se confunde com um nome digitado)
function editHabit(id){
  var habit = habitById(id);
  if (!habit) return;
  showDialog({
    title: "Hábito",
    input: { label: "Nome", value: habit.name, placeholder: "Ex.: Academia" },
    extra: {
      html: '<div class="aa-field"><span class="aa-dialog-extra-label">Frequência</span>' + habitFreqHTML(habit.freq, habit.goal) + '</div>',
      read: function(overlay){ return readHabitFreq(overlay.querySelector(".aa-habit-freq")); }
    },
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
    var name = result.text.trim().slice(0, 60) || current.name;
    var freq = result.extra.freq, goal = habitGoal(freq, result.extra.goal);
    if (name === current.name && freq === current.freq && goal === current.goal) return;
    current.name = name;
    current.freq = freq;
    current.goal = goal;
    saveHabits();
    renderContent();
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
  } else if (action === "habit-toggle") toggleHabitPeriod(el.getAttribute("data-id"), el.getAttribute("data-date"));
  else if (action === "habit-toggle-day") toggleHabitDay(el.getAttribute("data-id"), el.getAttribute("data-date"));
  else if (action === "habit-pick") {
    var pick = { id: el.getAttribute("data-id"), period: el.getAttribute("data-date") };
    habitPick = habitPick && habitPick.id === pick.id && habitPick.period === pick.period ? null : pick;
    renderContent();
  }
  else if (action === "habit-edit") editHabit(el.getAttribute("data-id"));
  else if (action === "habit-freq" || action === "habit-goal") {
    // Troca só o seletor, sem redesenhar a tela: o nome já digitado continua no campo.
    var box = el.closest(".aa-habit-freq"), chosen = readHabitFreq(box);
    if (action === "habit-freq") chosen.freq = el.getAttribute("data-value");
    else chosen.goal += Number(el.getAttribute("data-value"));
    chosen.goal = habitGoal(chosen.freq, chosen.goal);
    if (box.closest(".aa-habit-new")) habitNew = chosen;
    var value = el.getAttribute("data-value");
    box.outerHTML = habitFreqHTML(chosen.freq, chosen.goal);
    var root = document.querySelector(".aa-dialog .aa-habit-freq") || document.querySelector(".aa-habit-new .aa-habit-freq");
    var same = root.querySelector('[data-action="'+action+'"][data-value="'+value+'"]');
    if (same.disabled) same = root.querySelector('[data-action="habit-goal"]:not(:disabled)');
    same.focus({ preventScroll: true });
  } else if (action === "habit-add") {
    var input = document.getElementById("habit-quickadd-input");
    if (!input || !input.value.trim()) { if (input) input.focus(); return; }
    addHabit(input.value, habitNew.freq, habitNew.goal);
    habitNew = { freq: "daily", goal: 1 };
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
