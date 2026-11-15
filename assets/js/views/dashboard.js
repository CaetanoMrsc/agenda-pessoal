/* ---------------- Painel ---------------- */
var dashboardShowDismissedHolidays = false;
var UPCOMING_DAYS = 14;

function getUpcomingHolidays(startISO, endISO){
  var startYear = fromISO(startISO).getFullYear();
  var endYear = fromISO(endISO).getFullYear();
  var holidays = [];
  for (var year = startYear; year <= endYear; year++) {
    getPortoAlegreHolidays(year).forEach(function(holiday){
      if (holiday.date >= startISO && holiday.date <= endISO) {
        holiday.dismissKey = getHolidayDismissKey(holiday);
        holidays.push(holiday);
      }
    });
    state.userHolidays.forEach(function(holiday){
      var originalDate = holiday.date || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(originalDate)) return;
      if (!holiday.yearly && originalDate.slice(0,4) !== String(year)) return;
      var date = holiday.yearly ? year+originalDate.slice(4) : originalDate;
      if (date < startISO || date > endISO) return;
      if (holiday.yearly && date.slice(5,7) === "02" && date.slice(8,10) === "29" && !((year%4===0 && year%100!==0) || year%400===0)) return;
      var customHoliday = { date: date, name: holiday.name, scope: "Pessoal", id: holiday.id };
      customHoliday.dismissKey = getHolidayDismissKey(customHoliday);
      holidays.push(customHoliday);
    });
  }
  return holidays.sort(function(a,b){
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.name.localeCompare(b.name, "pt-BR");
  });
}

function getHolidayDismissKey(holiday){
  var source = holiday.id ? "personal:"+holiday.id : "calendar:"+holiday.scope+":"+holiday.name;
  return source+"@"+holiday.date;
}

/* Faixa de indicadores: cada célula pode levar a uma tela. */
function kpiHTML(label, value, sub, opts){
  opts = opts || {};
  var tag = opts.view ? "button" : "div";
  var attrs = opts.view ? ' type="button" data-action="goto-view" data-view="'+opts.view+'"' : '';
  return '<'+tag+' class="aa-kpi'+(opts.tone ? " "+opts.tone : "")+'"'+attrs+'>' +
    '<span class="aa-mono aa-kpi-label">'+label+'</span>' +
    '<span class="aa-kpi-value">'+value+'</span>' +
    '<span class="aa-kpi-sub">'+sub+'</span>' +
  '</'+tag+'>';
}

function columnHeadHTML(id, title, extra){
  return '<div class="aa-col-head"><h2 class="aa-mono" id="'+id+'">'+title+'</h2>'+(extra || "")+'</div>';
}

function timelineDateLabel(iso){
  var d = fromISO(iso);
  var diff = Math.round((d - fromISO(today)) / 86400000);
  return WEEKDAYS[d.getDay()]+" "+formatDayMonth(iso)+(diff === 1 ? " · amanhã" : "");
}

function timelineHolidayHTML(holiday, dismissed){
  var custom = !!holiday.id;
  var name = escapeHtml(holiday.name);
  var action = dismissed
    ? '<button type="button" class="aa-tl-action" data-action="restore-upcoming-holiday" data-id="'+escapeHtml(holiday.dismissKey)+'" aria-label="Restaurar '+name+'" title="Restaurar no painel">↶</button>'
    : '<button type="button" class="aa-tl-action" data-action="dismiss-upcoming-holiday" data-id="'+escapeHtml(holiday.dismissKey)+'" aria-label="Dispensar '+name+'" title="Dispensar do painel">'+ICONS.x+'</button>';
  return '<div class="aa-tl-holiday'+(custom ? " custom" : "")+'"'+(custom ? ' data-action="edit-user-holiday" data-id="'+escapeHtml(holiday.id)+'"' : '')+'>' +
    '<span class="aa-tl-holiday-text"><span class="aa-tl-holiday-name">'+name+'</span><span class="aa-tl-holiday-scope">Feriado · '+escapeHtml(holiday.scope)+'</span></span>' +
    action +
  '</div>';
}

function upcomingTimelineHTML(tasks, holidays){
  var byDate = {};
  function slot(date){ return byDate[date] || (byDate[date] = { tasks: [], holidays: [] }); }
  tasks.forEach(function(t){ slot(t.date).tasks.push(t); });
  holidays.forEach(function(h){ slot(h.date).holidays.push(h); });
  var dates = Object.keys(byDate).sort();
  if (!dates.length) return '<div class="aa-empty">Nada programado para os próximos dias.</div>';
  return '<div class="aa-tl">' + dates.map(function(date){
    var entry = byDate[date];
    var nodeColor = entry.tasks.length ? uiColor(catById(entry.tasks[0].category).color) : "var(--line-strong)";
    return '<div class="aa-tl-day" data-drop-date="'+date+'">' +
      '<span class="aa-tl-node" aria-hidden="true" style="border-color:'+nodeColor+'"></span>' +
      '<div class="aa-tl-date aa-mono">'+timelineDateLabel(date)+'</div>' +
      entry.holidays.map(function(h){ return timelineHolidayHTML(h, false); }).join("") +
      entry.tasks.map(function(t){ return taskRowHTML(t); }).join("") +
    '</div>';
  }).join("") + '</div>';
}

function dashboardHTML(){
  var overdue = state.tasks.filter(function(t){ return t.date && t.date < today && isOpenOrLeaving(t); })
    .sort(function(a,b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var todays = state.tasks.filter(function(t){ return t.date === today && isOpenOrLeaving(t); });
  var doneToday = state.tasks.filter(function(t){ return t.date === today && t.done && !leavingTaskIds[t.id]; });
  var noDate = state.tasks.filter(function(t){ return !t.date && isOpenOrLeaving(t); });

  var tomorrow = addDaysToISO(today, 1);
  var horizon = addDaysToISO(today, UPCOMING_DAYS);
  var upcomingTasks = state.tasks
    .filter(function(t){ return t.date && t.date >= tomorrow && t.date <= horizon && isOpenOrLeaving(t); })
    .sort(function(a,b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var allHolidays = getUpcomingHolidays(tomorrow, horizon);
  var activeHolidays = allHolidays.filter(function(h){ return state.dashboardDismissedHolidays.indexOf(h.dismissKey) === -1; });
  var dismissedHolidays = allHolidays.filter(function(h){ return state.dashboardDismissedHolidays.indexOf(h.dismissKey) !== -1; });

  // Contagens ignoram as tarefas que acabaram de ser concluídas e ainda
  // estão na tela por causa da animação: os números atualizam na hora.
  function stillOpen(t){ return !t.done; }
  var overdueCount = overdue.filter(stillOpen).length;
  var openToday = overdueCount + todays.filter(stillOpen).length;
  var doneTodayCount = state.tasks.filter(function(t){ return t.date === today && t.done; }).length;
  var totalToday = state.tasks.filter(function(t){ return t.date === today; }).length;
  var noDateCount = noDate.filter(stillOpen).length;
  var upcomingCount = upcomingTasks.filter(stillOpen).length;
  var upcomingHolidayCount = activeHolidays.length;

  var todayRows = overdue.map(function(t){ return taskRowHTML(t, { overdue: true }); })
    .concat(todays.map(function(t){ return taskRowHTML(t); }))
    .concat(doneToday.map(function(t){ return taskRowHTML(t); }))
    .join("");

  var todayClasses = classesOnDate(today);
  var todayClassesHTML = todayClasses.length
    ? '<div class="aa-today-classes" role="group" aria-label="Aulas de hoje">' +
        '<div class="aa-mono aa-muted aa-today-classes-head">Aulas de hoje</div>' +
        todayClasses.map(function(entry){
          var course = entry.course, slot = entry.slot;
          return '<button type="button" class="aa-today-class'+(entry.absent ? " absent" : "")+'" data-action="class-click" data-course="'+course.id+'" data-date="'+today+'">' +
            '<span class="aa-today-class-time">'+slotTimeLabel(slot)+'</span>' +
            '<span class="aa-cat-tick" style="background:'+uiColor(course.color)+'"></span>' +
            '<span class="aa-cat-name">'+escapeHtml(course.name)+'</span>' +
            (entry.absent ? '<span class="aa-class-absent">Falta</span>' : (slot.room ? '<span class="aa-today-class-room">'+escapeHtml(slot.room)+'</span>' : '')) +
          '</button>';
        }).join("") +
      '</div>'
    : '';

  var dismissedToggle = dismissedHolidays.length
    ? '<button type="button" class="aa-text-btn aa-mono" data-action="toggle-dismissed-holidays" aria-expanded="'+dashboardShowDismissedHolidays+'">'+(dashboardShowDismissedHolidays ? "Ocultar" : "Dispensados")+' ('+dismissedHolidays.length+')</button>'
    : '';

  var todaySub = (overdueCount ? '<span class="aa-late-text">'+overdueCount+' '+(overdueCount === 1 ? "atrasada" : "atrasadas")+'</span> · ' : '') +
    doneTodayCount+'/'+totalToday+' '+(totalToday === 1 ? "concluída" : "concluídas");
  var upcomingSub = (upcomingCount === 1 ? "tarefa" : "tarefas") +
    (upcomingHolidayCount ? ' · '+upcomingHolidayCount+' '+(upcomingHolidayCount === 1 ? "feriado" : "feriados") : '');

  // Cada coluna tem o próprio número no topo: assim as divisórias verticais
  // são as mesmas do topo ao fim do quadro.
  return (
    '<div class="aa-board">' +
      '<section class="aa-board-col" aria-labelledby="col-semdata" data-drop-date="none">' +
        boardHeadHTML("col-semdata", "Sem data", noDateCount, noDateCount === 1 ? "tarefa sem prazo" : "tarefas sem prazo") +
        '<div class="aa-board-body">' +
          (noDate.length ? noDateGroupedHTML(noDate) : '<div class="aa-empty">Nada por aqui.</div>') +
          '<div class="aa-quickadd">' +
            '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
            '<input type="text" id="quickadd-nodate-input" aria-label="Nova tarefa sem data" placeholder="Adicionar sem data">' +
            '<button type="button" data-action="quick-add-nodate">Adicionar</button>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="aa-board-col" aria-labelledby="col-prox">' +
        boardHeadHTML("col-prox", "Próximos "+UPCOMING_DAYS+" dias", upcomingCount, upcomingSub, dismissedToggle) +
        '<div class="aa-board-body">' +
          upcomingTimelineHTML(upcomingTasks, activeHolidays) +
          (dashboardShowDismissedHolidays && dismissedHolidays.length ? '<div class="aa-dismissed-holidays">'+dismissedHolidays.map(function(h){ return timelineHolidayHTML(h, true); }).join("")+'</div>' : '') +
          '<button type="button" class="aa-text-btn aa-mono aa-col-link" data-action="goto-view" data-view="calendar">Calendário →</button>' +
        '</div>' +
      '</section>' +
      '<section class="aa-board-col" aria-labelledby="col-hoje" data-drop-date="'+today+'">' +
        boardHeadHTML("col-hoje", "Hoje", openToday, todaySub, null, overdueCount ? "late" : "") +
        '<div class="aa-board-body">' +
          todayClassesHTML +
          todayHabitsHTML() +
          (todayRows || '<div class="aa-empty">Nada marcado para hoje.</div>') +
          '<div class="aa-quickadd">' +
            '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
            '<input type="text" id="quickadd-input" aria-label="Nova tarefa para hoje" placeholder="Adicionar tarefa para hoje">' +
            '<button type="button" data-action="quick-add">Adicionar</button>' +
          '</div>' +
          '<div class="aa-col-block" role="region" aria-labelledby="col-saldo">' +
            columnHeadHTML("col-saldo", "Saldo mensal", '<button type="button" class="aa-text-btn aa-mono" data-action="goto-view" data-view="finance">Finanças →</button>') +
            balanceHistoryHTML() +
          '</div>' +
        '</div>' +
      '</section>' +
    '</div>'
  );
}

function boardHeadHTML(id, label, value, sub, extra, tone){
  return '<header class="aa-board-head'+(tone ? " "+tone : "")+'">' +
    '<div class="aa-board-head-top"><h2 class="aa-mono aa-kpi-label" id="'+id+'">'+label+'</h2>'+(extra || "")+'</div>' +
    '<span class="aa-kpi-value">'+value+'</span>' +
    '<span class="aa-kpi-sub">'+sub+'</span>' +
  '</header>';
}
