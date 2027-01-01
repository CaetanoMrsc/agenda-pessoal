/* Tela Foco: cronômetro Pomodoro, tempo por categoria, hábitos e rewinds do mês. */
var HABIT_GRID = 14; // dias, semanas ou meses em cada linha

// Tarefas abertas para o seletor: atrasadas e de hoje primeiro, depois por data, sem data no fim.
function focusTaskOptionsHTML(selectedId){
  var open = state.tasks.filter(function(t){ return !t.done; }).sort(function(a,b){
    return (a.date || "9999") < (b.date || "9999") ? -1 : (a.date || "9999") > (b.date || "9999") ? 1 : 0;
  }).slice(0, 80);
  return '<option value="">Foco livre (sem tarefa)</option>' + open.map(function(t){
    var when = t.date ? (t.date === today ? "hoje" : formatDayMonth(t.date)) : "sem data";
    return '<option value="'+t.id+'"'+(t.id === selectedId ? " selected" : "")+'>'+escapeHtml(t.title)+' · '+when+'</option>';
  }).join("");
}

function focusTimerPanelHTML(){
  var t = focusTimer;
  var running = !!t && t.mode !== "done";
  var paused = running && t.pausedLeft != null;
  var clock = running ? formatClock(focusTimeLeft()) : pad(focusMinutes) + ":00";
  var status = !t ? "Escolha uma tarefa e comece."
    : t.mode === "focus" ? (paused ? "Pausado · " : "Em foco · ") + escapeHtml(t.title)
    : t.mode === "break" ? "Pausa de " + (t.breakMinutes || 5) + " min. Levante, alongue, beba água."
    : "Pausa encerrada. Pronto para outro?";
  var minuteOptions = FOCUS_OPTIONS.map(function(m){
    return '<button type="button" class="aa-seg-btn'+(m === focusMinutes ? " active" : "")+'" data-action="focus-minutes" data-value="'+m+'" aria-pressed="'+(m === focusMinutes)+'"'+(running ? " disabled" : "")+'>'+m+' min</button>';
  }).join("");
  var buttons = running
    ? '<button type="button" class="aa-save-btn" data-action="focus-pause">'+(paused ? "Continuar" : "Pausar")+'</button>' +
      '<button type="button" class="aa-dialog-btn" data-action="focus-stop">'+(t.mode === "focus" ? "Encerrar" : "Pular pausa")+'</button>'
    : '<button type="button" class="aa-save-btn" data-action="focus-start">'+ICONS.play+' Iniciar foco</button>';
  return '<section class="aa-focus-panel'+(t ? " "+t.mode : "")+(paused ? " paused" : "")+'" aria-label="Cronômetro">' +
    '<div class="aa-focus-clock" data-focus-clock role="timer" aria-live="off">'+clock+'</div>' +
    '<p class="aa-focus-status">'+status+'</p>' +
    (running ? '' :
      '<select id="focus-task-select" class="aa-select aa-focus-task" aria-label="Tarefa do foco">'+focusTaskOptionsHTML(t ? t.taskId : null)+'</select>') +
    '<div class="aa-focus-controls">' +
      '<div class="aa-segmented" role="group" aria-label="Duração">'+minuteOptions+'</div>' +
      '<div class="aa-focus-buttons">'+buttons+'</div>' +
    '</div>' +
  '</section>';
}

function focusReportHTML(){
  var todaySessions = state.focusSessions.filter(function(s){ return s.date === today; });
  var week = focusSessionsSince(7), month = focusSessionsSince(30);
  var kpis =
    kpiHTML("Hoje", formatDuration(focusTotal(todaySessions)), todaySessions.length + (todaySessions.length === 1 ? " sessão" : " sessões")) +
    kpiHTML("7 dias", formatDuration(focusTotal(week)), week.length + (week.length === 1 ? " sessão" : " sessões")) +
    kpiHTML("30 dias", formatDuration(focusTotal(month)), month.length + (month.length === 1 ? " sessão" : " sessões"));
  var list = focusSessionsSince(focusReportDays);
  var groups = focusByCategory(list);
  var max = groups.length ? groups[0].minutes : 0;
  var total = focusTotal(list);
  var bars = groups.length ? groups.map(function(g){
    return '<div class="aa-spend-row">' +
      '<span class="aa-spend-head"><span class="aa-spend-name">'+escapeHtml(g.name)+'</span>' +
        '<span class="aa-spend-value"><span class="aa-muted">'+Math.round(g.minutes / total * 100)+'%</span>'+formatDuration(g.minutes)+'</span></span>' +
      '<span class="aa-spend-track"><span style="width:'+Math.max(2, Math.round(g.minutes / max * 100))+'%;background:'+uiColor(g.color)+'"></span></span>' +
    '</div>';
  }).join("") : '<div class="aa-empty">Nenhuma sessão de foco neste período.</div>';
  var periods = [[7, "7 dias"], [30, "30 dias"], [0, "Tudo"]].map(function(p){
    return '<button type="button" class="aa-seg-btn'+(focusReportDays === p[0] ? " active" : "")+'" data-action="focus-report-days" data-value="'+p[0]+'" aria-pressed="'+(focusReportDays === p[0])+'">'+p[1]+'</button>';
  }).join("");
  var recent = state.focusSessions.slice().sort(function(a,b){ return (b.start || 0) - (a.start || 0); }).slice(0, 6);
  var recentHTML = recent.length ? recent.map(function(s){
    return '<div class="aa-focus-session">' +
      '<span class="aa-focus-session-date">'+formatDayMonth(s.date)+'</span>' +
      '<span class="aa-cat-name">'+escapeHtml(s.title || "Foco livre")+'</span>' +
      '<span class="aa-focus-session-min">'+formatDuration(s.minutes)+'</span>' +
      '<button type="button" class="aa-del-btn" data-action="focus-delete-session" data-id="'+s.id+'" aria-label="Remover sessão" title="Remover do relatório">'+ICONS.x+'</button>' +
    '</div>';
  }).join("") : '';
  return '<section class="aa-focus-report" aria-label="Relatório de foco">' +
    '<div class="aa-kpis aa-kpis-3">'+kpis+'</div>' +
    '<div class="aa-col-head aa-col-head-tools aa-focus-report-head"><h2 class="aa-mono">Tempo por categoria</h2><div class="aa-segmented" role="group" aria-label="Período">'+periods+'</div></div>' +
    '<div class="aa-spend">'+bars+'</div>' +
    (recentHTML ? '<div class="aa-col-block">'+columnHeadHTML("focus-recent-h", "Sessões recentes")+'<div class="aa-focus-sessions">'+recentHTML+'</div></div>' : '') +
  '</section>';
}

// Texto do quadrado: inicial do dia da semana, dia da segunda-feira ou inicial do mês.
function habitCellText(freq, period){
  var d = fromISO(period);
  return freq === "daily" ? { mark: WEEKDAYS[d.getDay()].charAt(0), label: WEEKDAYS[d.getDay()] + " " + formatDayMonth(period) }
    : freq === "weekly" ? { mark: String(d.getDate()), label: "Semana de " + formatDayMonth(period) + " a " + formatDayMonth(addDaysToISO(period, 6)) }
    : { mark: MONTHS[d.getMonth()].charAt(0), label: MONTHS[d.getMonth()] + " de " + d.getFullYear() };
}
// Seletor de frequência e, no semanal e no mensal, de quantas vezes. A escolha fica no próprio elemento.
function habitFreqHTML(freq, goal){
  var unit = HABIT_FREQS[freq];
  return '<div class="aa-habit-freq" data-freq="'+freq+'" data-goal="'+goal+'">' +
    '<div class="aa-segmented" role="group" aria-label="Frequência">' + HABIT_FREQ_ORDER.map(function(f){
      return '<button type="button" class="aa-seg-btn'+(f === freq ? " active" : "")+'" data-action="habit-freq" data-value="'+f+'" aria-pressed="'+(f === freq)+'">'+HABIT_FREQS[f].label+'</button>';
    }).join("") + '</div>' +
    (unit.max > 1 ? '<div class="aa-stepper" role="group" aria-label="Quantas vezes '+unit.per+'">' +
      '<button type="button" data-action="habit-goal" data-value="-1" aria-label="Menos uma vez"'+(goal <= 1 ? " disabled" : "")+'>−</button>' +
      '<span class="aa-stepper-value" aria-live="polite">'+goal+'×</span>' +
      '<button type="button" data-action="habit-goal" data-value="1" aria-label="Mais uma vez"'+(goal >= unit.max ? " disabled" : "")+'>+</button>' +
      '<span class="aa-stepper-unit">'+unit.per+'</span></div>' : '') +
  '</div>';
}
function readHabitFreq(el){ return { freq: el.getAttribute("data-freq"), goal: Number(el.getAttribute("data-goal")) }; }

// Dias do período aberto, para marcar um a um (metas acima de 1).
function habitPickHTML(habit, count){
  var period = habitPick.period, end = shiftHabitPeriod(habit.freq, period, 1);
  var cells = "";
  // O mês começa na coluna do dia da semana, como no Calendário; a semana já começa na segunda.
  if (habit.freq === "monthly") for (var i = fromISO(period).getDay(); i > 0; i--) cells += "<span></span>";
  for (var iso = period; iso < end; iso = addDaysToISO(iso, 1)) {
    var on = habit.days.indexOf(iso) !== -1, d = fromISO(iso);
    var label = WEEKDAYS[d.getDay()] + " " + formatDayMonth(iso);
    cells += '<button type="button" class="aa-habit-pick-day'+(on ? " done" : "")+(iso === today ? " today" : "")+'" style="--cat:'+uiColor(habit.color)+'" data-action="habit-toggle-day" data-id="'+habit.id+'" data-date="'+iso+'" aria-pressed="'+on+'" aria-label="'+label+'"'+(iso > today ? " disabled" : "")+'>' +
      '<span aria-hidden="true">'+WEEKDAYS[d.getDay()].charAt(0)+'</span><strong aria-hidden="true">'+d.getDate()+'</strong></button>';
  }
  return '<div class="aa-habit-pick" role="group" aria-label="Dias de '+escapeHtml(habit.name)+'">' +
    '<div class="aa-habit-pick-head"><span>'+habitCellText(habit.freq, period).label+' · <strong>'+count+' de '+habit.goal+'</strong></span>' +
      '<button type="button" class="aa-text-btn" data-action="habit-pick" data-id="'+habit.id+'" data-date="'+period+'">Fechar</button></div>' +
    '<div class="aa-habit-pick-days">'+cells+'</div></div>';
}
function habitRowHTML(habit){
  var freq = HABIT_FREQS[habit.freq], counts = habitCounts(habit), many = habit.goal > 1;
  var open = many && habitPick && habitPick.id === habit.id ? habitPick.period : null;
  var name = escapeHtml(habit.name);
  var now = habitPeriod(habit.freq, today);
  var cells = "";
  for (var i = HABIT_GRID - 1; i >= 0; i--) {
    var period = shiftHabitPeriod(habit.freq, now, -i);
    var text = habitCellText(habit.freq, period);
    var count = counts[period] || 0, done = count >= habit.goal;
    var label = text.label + ": " + (many ? count + " de " + habit.goal : done ? "feito" : "não feito");
    cells += '<button type="button" class="aa-habit-day'+(done ? " done" : count ? " part" : "")+(period === now ? " today" : "")+(period === open ? " open" : "")+'" style="--cat:'+uiColor(habit.color)+(count && !done ? ';--part:'+Math.round(count / habit.goal * 100)+'%' : '')+'" data-action="'+(many ? "habit-pick" : "habit-toggle")+'" data-id="'+habit.id+'" data-date="'+period+'" '+(many ? 'aria-expanded="'+(period === open)+'"' : 'aria-pressed="'+done+'"')+' aria-label="'+name+' · '+label+'" title="'+label+'">' +
      '<span class="aa-habit-day-letter" aria-hidden="true">'+text.mark+'</span></button>';
  }
  var streak = habitStreak(habit), best = habitBestStreak(habit);
  return '<div class="aa-habit">' +
    '<button type="button" class="aa-course-title aa-habit-name" data-action="habit-edit" data-id="'+habit.id+'" title="Renomear, mudar a frequência ou excluir"><span class="aa-cat-tick" style="background:'+uiColor(habit.color)+'"></span><span class="aa-cat-name">'+name+'</span>'+(many ? '<span class="aa-habit-goal" title="'+habit.goal+' vezes '+freq.per+'">'+habit.goal+'×</span>' : '')+'</button>' +
    '<div class="aa-habit-days" role="group" aria-label="Histórico de '+name+'">'+cells+'</div>' +
    '<div class="aa-habit-streak'+(streak >= 3 ? " hot" : "")+'"><span class="aa-course-figure">'+streak+'</span>' +
      '<span class="aa-habit-streak-label">'+(streak === 1 ? freq.one : freq.many)+(best > streak ? ' · recorde '+best : '')+'</span></div>' +
    (open ? habitPickHTML(habit, counts[open] || 0) : '') +
  '</div>';
}

function habitsSectionHTML(){
  var doneNow = state.habits.filter(habitDoneNow).length;
  var onlyDaily = state.habits.every(function(h){ return h.freq === "daily"; });
  var groups = HABIT_FREQ_ORDER.map(function(f){
    var list = state.habits.filter(function(h){ return h.freq === f; });
    if (!list.length) return "";
    return (onlyDaily ? "" : '<h3 class="aa-mono aa-habit-group">'+HABIT_FREQS[f].group+'</h3>') + list.map(habitRowHTML).join("");
  }).join("");
  return '<h2 class="aa-section-title aa-mono">Hábitos<span class="aa-section-count">'+(state.habits.length ? doneNow+'/'+state.habits.length+(onlyDaily ? ' hoje' : ' em dia') : '0')+'</span></h2>' +
    (state.habits.length ? '<div class="aa-habit-list">'+groups+'</div>'
      : '<div class="aa-empty">Nenhum hábito ainda. Crie um abaixo e marque quando fizer.</div>') +
    '<div class="aa-habit-new">' +
      '<div class="aa-quickadd aa-habit-add">' +
        '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
        '<input type="text" id="habit-quickadd-input" aria-label="Novo hábito" placeholder="Novo hábito — ex.: Academia, Leitura" maxlength="60">' +
        '<button type="button" data-action="habit-add">Adicionar</button>' +
      '</div>' +
      habitFreqHTML(habitNew.freq, habitNew.goal) +
    '</div>';
}

// Hábitos de hoje, para a coluna "Hoje" do Painel.
function todayHabitsHTML(){
  if (!state.habits.length) return "";
  return '<div class="aa-today-habits" role="group" aria-label="Hábitos de hoje">' +
    '<div class="aa-mono aa-muted aa-today-classes-head">Hábitos</div>' +
    '<div class="aa-habit-chips">' + state.habits.map(function(h){
      // Com meta acima de 1, a caixa é o dia de hoje e o texto mostra quanto já foi no período.
      var many = h.goal > 1, met = habitDoneNow(h);
      var done = many ? h.days.indexOf(today) !== -1 : met;
      var count = many ? (habitCounts(h)[habitPeriod(h.freq, today)] || 0) + "/" + h.goal + " " : "";
      var streak = habitStreak(h);
      return '<button type="button" class="aa-habit-chip'+(done ? " done" : "")+(met ? " met" : "")+'" style="--cat:'+uiColor(h.color)+'" data-action="'+(many ? "habit-toggle-day" : "habit-toggle")+'" data-id="'+h.id+'" data-date="'+today+'" aria-pressed="'+done+'">' +
        '<span class="aa-habit-box" aria-hidden="true">'+(done ? ICONS.check : "")+'</span>' +
        '<span class="aa-cat-name">'+escapeHtml(h.name)+'</span>' +
        (h.freq === "daily" ? '' : '<span class="aa-habit-chip-freq">'+count+HABIT_FREQS[h.freq].now+'</span>') +
        (streak ? '<span class="aa-habit-chip-streak" title="'+streak+' '+(streak === 1 ? HABIT_FREQS[h.freq].one : HABIT_FREQS[h.freq].many)+'">'+streak+'</span>' : '') +
      '</button>';
    }).join("") + '</div></div>';
}

function focusHTML(){
  return '<div class="aa-focus-top">' + focusTimerPanelHTML() + focusReportHTML() + '</div>' + habitsSectionHTML() + rewindSectionHTML();
}
