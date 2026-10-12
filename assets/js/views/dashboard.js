/* ---------------- Painel ---------------- */
var dashboardShowDismissedHolidays = false;
var dashboardShowDismissedThisWeekHolidays = false;
function getWeekEndISO(){
  var d = fromISO(today);
  var dow = d.getDay(); // 0 (dom) .. 6 (sáb)
  var end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + (6 - dow));
  return toISO(end);
}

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

function holidayWeekdayShort(dateISO){
  return ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"][fromISO(dateISO).getDay()];
}

function upcomingHolidayHTML(holiday, dismissed){
  var custom = !!holiday.id;
  return '<div class="aa-task-row aa-upcoming-holiday'+(custom?' custom':'')+(dismissed?' dismissed':'')+'" '+(custom?'data-action="edit-user-holiday" data-id="'+escapeHtml(holiday.id)+'"':'')+'>'+
    (dismissed ? '<button type="button" class="aa-check aa-holiday-restore" data-action="restore-upcoming-holiday" data-id="'+escapeHtml(holiday.dismissKey)+'" aria-label="Restaurar '+escapeHtml(holiday.name)+'" title="Restaurar no painel">↶</button>' : '<button type="button" class="aa-check" data-action="dismiss-upcoming-holiday" data-id="'+escapeHtml(holiday.dismissKey)+'" aria-label="Dispensar '+escapeHtml(holiday.name)+'" title="Dispensar do painel"></button>')+
    '<span class="aa-dot aa-upcoming-holiday-dot"></span>'+
    '<span class="aa-task-content"><span class="aa-task-title aa-upcoming-holiday-name" title="'+escapeHtml(holiday.name)+'">'+escapeHtml(holiday.name)+'</span></span>'+
    '<span class="aa-task-meta"><span class="aa-cat-chip aa-upcoming-holiday-scope" title="'+escapeHtml(holiday.scope)+'">'+escapeHtml(holiday.scope)+'</span>'+
      '<span class="aa-date-badge" title="'+escapeHtml(formatShortDate(holiday.date))+'">'+escapeHtml(holidayWeekdayShort(holiday.date))+'</span></span>'+
    '<span class="aa-del-btn aa-upcoming-holiday-reserved" aria-hidden="true"></span>'+
  '</div>';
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
  var allThisWeekHolidays = getUpcomingHolidays(today, weekEnd);
  var thisWeekHolidays = allThisWeekHolidays.filter(function(holiday){ return state.dashboardDismissedHolidays.indexOf(holiday.dismissKey) === -1; });
  var dismissedThisWeekHolidays = allThisWeekHolidays.filter(function(holiday){ return state.dashboardDismissedHolidays.indexOf(holiday.dismissKey) !== -1; });
  var thisWeekEntries = thisWeek.map(function(task){ return { type: "task", date: task.date, task: task }; })
    .concat(thisWeekHolidays.map(function(holiday){ return { type: "holiday", date: holiday.date, holiday: holiday }; }))
    .sort(function(a,b){
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.type === b.type) return 0;
      return a.type === "holiday" ? -1 : 1;
    });
  // Mostra no mesmo painel o que vem depois desta semana, desde que esteja
  // dentro dos próximos 7 dias a partir de hoje.
  var upcoming = state.tasks
    .filter(function(t){ return t.date && t.date > weekEnd && t.date <= next7End && !t.done; })
    .sort(function(a,b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  var upcomingStart = addDaysToISO(weekEnd, 1);
  var upcomingWeekEnd = addDaysToISO(weekEnd, 7);
  var allUpcomingHolidays = getUpcomingHolidays(upcomingStart, upcomingWeekEnd);
  var upcomingHolidays = allUpcomingHolidays.filter(function(holiday){ return state.dashboardDismissedHolidays.indexOf(holiday.dismissKey) === -1; });
  var dismissedUpcomingHolidays = allUpcomingHolidays.filter(function(holiday){ return state.dashboardDismissedHolidays.indexOf(holiday.dismissKey) !== -1; });
  var upcomingEntries = upcoming.map(function(task){ return { type: "task", date: task.date, task: task }; })
    .concat(upcomingHolidays.map(function(holiday){ return { type: "holiday", date: holiday.date, holiday: holiday }; }))
    .sort(function(a,b){
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.type === b.type) return 0;
      return a.type === "holiday" ? -1 : 1;
    });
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
        '<h2><span>Essa semana</span>'+(dismissedThisWeekHolidays.length ? '<button type="button" class="aa-holiday-dismissed-toggle" data-action="toggle-dismissed-this-week-holidays" aria-expanded="'+dashboardShowDismissedThisWeekHolidays+'">'+(dashboardShowDismissedThisWeekHolidays?'Ocultar':'Dispensados')+' ('+dismissedThisWeekHolidays.length+')</button>' : '')+ICONS.right+'</h2>' +
        (thisWeekEntries.length ? thisWeekEntries.map(function(entry){ return entry.type === "holiday" ? upcomingHolidayHTML(entry.holiday) : taskRowHTML(entry.task, { showDate: true, contextualDate: true }); }).join("") : '<div class="empty">Nada mais marcado para essa semana.</div>') +
        (dashboardShowDismissedThisWeekHolidays && dismissedThisWeekHolidays.length ? '<div class="aa-dismissed-holidays">'+dismissedThisWeekHolidays.map(function(holiday){ return upcomingHolidayHTML(holiday, true); }).join("")+'</div>' : '') +
        '<div class="aa-panel-divider"></div>' +
        '<h2 class="aa-panel-subheading"><span>A seguir</span>'+(dismissedUpcomingHolidays.length ? '<button type="button" class="aa-holiday-dismissed-toggle" data-action="toggle-dismissed-holidays" aria-expanded="'+dashboardShowDismissedHolidays+'">'+(dashboardShowDismissedHolidays?'Ocultar':'Dispensados')+' ('+dismissedUpcomingHolidays.length+')</button>' : '')+'</h2>' +
        (upcomingEntries.length ? upcomingEntries.map(function(entry){ return entry.type === "holiday" ? upcomingHolidayHTML(entry.holiday) : taskRowHTML(entry.task, { showDate: true, contextualDate: true }); }).join("") : '<div class="empty">Nada programado para os próximos dias.</div>') +
        (dashboardShowDismissedHolidays && dismissedUpcomingHolidays.length ? '<div class="aa-dismissed-holidays">'+dismissedUpcomingHolidays.map(function(holiday){ return upcomingHolidayHTML(holiday, true); }).join("")+'</div>' : '') +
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
