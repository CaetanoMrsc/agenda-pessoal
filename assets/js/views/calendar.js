/* Calendar view */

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
    if (nflDuplicatesEvent({ id: holiday.id, name: holiday.name, date: dateForYear })) return; // o jogo já aparece
    if (!holidaysByDate[dateForYear]) holidaysByDate[dateForYear] = [];
    holidaysByDate[dateForYear].push({ name: holiday.name, scope: "Pessoal", id: holiday.id });
  });

  // Jogos do Broncos (ESPN), um por dia.
  ensureNflData(false);
  var gamesByDate = {};
  nflGamesBetween(toISO(new Date(y, m, 1)), toISO(new Date(y, m + 1, 0))).forEach(function(g){ gamesByDate[g.date] = g; });

  // Dia escolhido (no celular a lista dele aparece embaixo do mês): o tocado, senão hoje, senão o dia 1.
  var monthKey = y+"-"+pad(m+1);
  var selected = state.calSelected && state.calSelected.slice(0, 7) === monthKey ? state.calSelected
    : today.slice(0, 7) === monthKey ? today : monthKey+"-01";

  var grid = WEEKDAYS.map(function(w){ return '<div class="aa-cal-weekday">'+w+'</div>'; }).join("");
  grid += cells.map(function(c){
    var dayTasks = c.iso ? (tasksByDate[c.iso] || []) : [];
    var dayHolidays = c.iso ? (holidaysByDate[c.iso] || []) : [];
    var visible = dayTasks.slice(0,3);
    var extra = dayTasks.length - visible.length;
    var chips = visible.map(function(t){
      var cat = catById(t.category);
      return '<span class="aa-cal-chip '+(t.done?"done":"")+'" style="--cat:'+uiColor(cat.color)+'" data-action="edit-task" data-id="'+t.id+'" data-stop="1" title="'+escapeHtml(t.title)+'">'+escapeHtml(t.title)+'</span>';
    }).join("");
    var holidayChips = dayHolidays.map(function(holiday){
      return '<span class="aa-cal-holiday '+(holiday.id?'custom':'')+'" '+(holiday.id?'data-action="edit-user-holiday" data-id="'+escapeHtml(holiday.id)+'"':'')+' data-stop="1" title="Feriado — '+escapeHtml(holiday.scope)+(holiday.id?' · clique para editar':'')+'">'+escapeHtml(holiday.name)+'</span>';
    }).join("");
    var more = extra > 0 ? '<span class="aa-cal-more">+'+extra+(extra === 1 ? " tarefa" : " tarefas")+'</span>' : "";
    var game = c.iso ? gamesByDate[c.iso] : null;
    var gameChip = game ? '<span class="aa-cal-game'+(game.state === "in" ? " live" : "")+'" title="'+escapeHtml(NFL_TEAM.fullName+" "+nflMatchup(game)+(game.state === "post" ? " · "+nflResult(game) : ""))+'">' +
      escapeHtml(NFL_TEAM.name+" "+nflMatchup(game)) +
      (game.state === "post" ? nflBadgeHTML(game, false) : game.state === "in" ? ' <span class="aa-cal-game-result">ao vivo</span>' : '') +
    '</span>' : "";
    // Versão do celular: um pontinho por item, na cor dele (até 5).
    var marks = dayHolidays.map(function(h){ return { color: h.id ? "var(--accent)" : "var(--line-strong)" }; })
      .concat(game ? [{ color: "var(--nfl, #FB4F14)" }] : [])
      .concat(dayTasks.map(function(t){ return { color: uiColor(catById(t.category).color), done: t.done }; }));
    var marksHTML = marks.slice(0, 5).map(function(mk){ return '<span class="aa-cal-mark'+(mk.done ? " done" : "")+'" style="--mark:'+mk.color+'"></span>'; }).join("") +
      (marks.length > 5 ? '<span class="aa-cal-mark-more">+</span>' : "");
    return (
      '<div class="aa-cal-cell '+(c.outside?"outside":"")+(c.iso && c.iso === selected ? " selected" : "")+'" '+(c.iso ? 'data-action="add-on-day" data-date="'+c.iso+'"' : "")+'>' +
        '<span class="aa-cal-daynum '+(c.iso===today?"today":"")+'">'+c.day+'</span>' +
        '<div class="aa-cal-tasks">'+holidayChips+gameChip+chips+more+'</div>' +
        (marks.length ? '<div class="aa-cal-marks" aria-hidden="true">'+marksHTML+'</div>' : '') +
      '</div>'
    );
  }).join("");

  var isCurrentMonth = y+"-"+pad(m+1) === today.slice(0, 7);
  return (
    '<div class="aa-view-head">' +
      '<h2 class="aa-view-title">'+MONTHS[m]+' '+y+'</h2>' +
      '<button type="button" class="aa-text-btn aa-mono" data-action="open-holiday-modal">+ Feriado pessoal</button>' +
      '<div class="aa-segmented">' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="prev-month" aria-label="Mês anterior">'+ICONS.left+'</button>' +
        '<button type="button" class="aa-seg-btn" data-action="this-month"'+(isCurrentMonth ? " disabled" : "")+'>Hoje</button>' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="next-month" aria-label="Próximo mês">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-cal-grid">'+grid+'</div>' +
    calendarDayListHTML(selected)
  );
}
// Lista do dia escolhido, embaixo do mês (só aparece no celular).
function calendarDayListHTML(iso){
  var title = formatLongDate(iso);
  return '<section class="aa-cal-daylist" aria-label="Dia escolhido">' +
    '<div class="aa-cal-daylist-head"><h3>'+escapeHtml(title.charAt(0).toUpperCase() + title.slice(1))+'</h3>' +
      '<span class="aa-mono aa-muted">'+dayModalSummary(iso)+'</span></div>' +
    '<div class="aa-day-modal-list">'+dayModalListHTML(iso)+'</div>' +
    '<button type="button" class="aa-text-btn aa-mono aa-cal-daylist-add" data-action="open-day-panel" data-date="'+iso+'">+ Adicionar neste dia</button>' +
  '</section>';
}


/* ---------------- Painel do dia ----------------
   Clicar num dia do calendário abre a lista completa das tarefas daquele dia
   (o quadro do mês só mostra três) e, embaixo, um campo para adicionar mais uma. */
function dayTasks(iso){
  return state.tasks.filter(function(t){ return t.date === iso; }).sort(function(a, b){
    return (a.done ? 1 : 0) - (b.done ? 1 : 0);
  });
}
function dayModalListHTML(iso){
  var tasks = dayTasks(iso);
  var holidays = getUpcomingHolidays(iso, iso).filter(function(h){ return !nflDuplicatesEvent(h); });
  var gamesHTML = nflGamesBetween(iso, iso).map(nflTimelineRowHTML).join("");
  var holidaysHTML = gamesHTML + holidays.map(function(h){
    return '<div class="aa-day-holiday'+(h.id ? " custom" : "")+'"'+(h.id ? ' data-action="edit-user-holiday" data-id="'+escapeHtml(h.id)+'"' : '')+'>' +
      '<span class="aa-day-holiday-name">'+escapeHtml(h.name)+'</span><span class="aa-mono aa-muted">Feriado · '+escapeHtml(h.scope)+'</span></div>';
  }).join("");
  return holidaysHTML + (tasks.length
    ? tasks.map(function(t){ return taskRowHTML(t); }).join("")
    : '<div class="aa-empty">Nenhuma tarefa neste dia.</div>');
}
function dayModalSummary(iso){
  var tasks = dayTasks(iso);
  if (!tasks.length) return "sem tarefas";
  var done = tasks.filter(function(t){ return t.done; }).length;
  return tasks.length + (tasks.length === 1 ? " tarefa" : " tarefas") + " · " + done + (done === 1 ? " concluída" : " concluídas");
}
function dayModalHTML(iso){
  var title = formatLongDate(iso);
  title = title.charAt(0).toUpperCase() + title.slice(1);
  return '<div class="aa-modal-overlay aa-day-overlay" data-action="close-day-modal">' +
    '<div class="aa-modal aa-day-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="Tarefas de '+escapeHtml(title)+'">' +
      '<h3><span>'+escapeHtml(title)+'<span class="aa-day-modal-year">'+iso.slice(0, 4)+'</span></span>' +
        '<button type="button" class="aa-modal-close" data-action="close-day-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
      '<p class="aa-day-modal-summary aa-mono" id="day-modal-summary">'+dayModalSummary(iso)+'</p>' +
      '<div class="aa-day-modal-list" id="day-modal-list">'+dayModalListHTML(iso)+'</div>' +
      '<div class="aa-quickadd aa-day-quickadd">' +
        '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
        '<input type="text" id="day-quickadd-input" aria-label="Nova tarefa neste dia" placeholder="Adicionar mais uma">' +
        '<button type="button" data-action="day-quick-add">Adicionar</button>' +
      '</div>' +
      '<button type="button" class="aa-text-btn aa-mono aa-day-full-form" data-action="day-full-form">Com notas, categoria ou repetição →</button>' +
    '</div>' +
  '</div>';
}
function openDayModal(iso){
  closeDayModal();
  state.dayModal = { date: iso };
  mountOverlay(dayModalHTML(iso));
  var input = document.getElementById("day-quickadd-input");
  if (input) input.focus();
}
function closeDayModal(){
  state.dayModal = null;
  removeOverlay("aa-day-overlay");
}
// Chamado a cada renderContent(): concluir, adiar ou excluir no painel atualiza a lista.
function refreshDayModal(){
  if (!state.dayModal) return;
  var list = document.getElementById("day-modal-list");
  if (!list) { state.dayModal = null; return; }
  var scrollTop = list.scrollTop;
  list.innerHTML = dayModalListHTML(state.dayModal.date);
  list.scrollTop = scrollTop;
  var summary = document.getElementById("day-modal-summary");
  if (summary) summary.textContent = dayModalSummary(state.dayModal.date);
}
function dayQuickAdd(){
  if (!state.dayModal) return;
  var input = document.getElementById("day-quickadd-input");
  var title = input ? input.value.trim() : "";
  if (!title) { if (input) input.focus(); return; }
  var task = { id: makeId(), title: title, notes: "", category: defaultTaskCategory().id, date: state.dayModal.date, done: false, recurrenceGroupId: null, recurrenceIndex: null };
  state.tasks.push(task);
  markRowAnimation(task.id, "new");
  saveTasks();
  input.value = "";
  renderContent();
  input.focus();
  var row = document.querySelector('#day-modal-list .aa-task-row[data-task-id="'+task.id+'"]');
  if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
}

document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "close-day-modal") closeDayModal();
  else if (action === "day-quick-add") dayQuickAdd();
  else if (action === "day-full-form" && state.dayModal) {
    var date = state.dayModal.date;
    var draft = document.getElementById("day-quickadd-input");
    var title = draft ? draft.value.trim() : "";
    closeDayModal();
    openModal(null, date, title ? { title: title } : null);
  }
});
document.addEventListener("keydown", function(e){
  if (e.target.id === "day-quickadd-input" && e.key === "Enter") { e.preventDefault(); dayQuickAdd(); }
});
