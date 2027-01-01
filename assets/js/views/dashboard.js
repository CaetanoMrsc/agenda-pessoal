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

/* ---------------- Linha do tempo (formato de agenda) ----------------
   Uma linha vertical com um marcador por dia; ao lado, o dia da semana e o
   número, e à direita os itens. Só aparecem os dias com algo, agrupados por
   semana. Eventos (feriados pessoais) e feriados ocupam uma linha, mais leves
   que as tarefas. */
function timelineWeekLabel(iso){
  var mondayOf = function(x){ return addDaysToISO(x, -((fromISO(x).getDay() + 6) % 7)); };
  var monday = mondayOf(iso);
  if (monday === mondayOf(today)) return "Esta semana";
  var sunday = addDaysToISO(monday, 6);
  var range = monday.slice(5, 7) === sunday.slice(5, 7)
    ? monday.slice(8) + "–" + sunday.slice(8) + " " + MONTHS[fromISO(sunday).getMonth()].slice(0, 3).toLowerCase()
    : formatDayMonth(monday) + "–" + formatDayMonth(sunday);
  return "Semana " + isoWeekNumber(iso) + " · " + range;
}

/* O círculo de eventos, feriados e jogos funciona como a caixa das tarefas:
   marcar tira o item do Painel ("Dispensados"); desmarcar, lá, traz de volta. */
function timelineCheckHTML(key, label, dismissed, extraClass){
  return '<button type="button" class="aa-tl-event-dot aa-tl-event-check'+(extraClass ? " "+extraClass : "")+(dismissed ? " done" : "")+'" data-action="'+(dismissed ? "restore-upcoming-holiday" : "dismiss-upcoming-holiday")+'" data-id="'+escapeHtml(key)+'"' +
    ' aria-pressed="'+!!dismissed+'" aria-label="'+(dismissed ? "Trazer de volta: " : "Marcar como visto: ")+label+'" title="'+(dismissed ? "Trazer de volta ao painel" : "Marcar como visto")+'">'+ICONS.check+'</button>';
}

function timelineEventHTML(holiday, dismissed){
  var custom = !!holiday.id;
  var name = escapeHtml(holiday.name);
  return '<div class="aa-tl-event'+(custom ? " custom" : "")+'"'+(custom ? ' data-action="edit-user-holiday" data-id="'+escapeHtml(holiday.id)+'"' : '')+' title="'+(custom ? "Evento pessoal · clique para editar" : "Feriado · "+escapeHtml(holiday.scope))+'">' +
    timelineCheckHTML(holiday.dismissKey, name, dismissed) +
    '<span class="aa-tl-event-text">' +
      '<span class="aa-tl-event-name">'+name+'</span>' +
      '<span class="aa-tl-event-kind">'+(custom ? "Evento" : "Feriado · "+escapeHtml(holiday.scope))+(dismissed ? ' · '+formatDayMonth(holiday.date) : '')+'</span>' +
    '</span>' +
  '</div>';
}

function upcomingTimelineHTML(tasks, holidays, games){
  var byDate = {};
  function slot(date){ return byDate[date] || (byDate[date] = { tasks: [], holidays: [], games: [] }); }
  tasks.forEach(function(t){ slot(t.date).tasks.push(t); });
  holidays.forEach(function(h){ slot(h.date).holidays.push(h); });
  (games || []).forEach(function(g){ slot(g.date).games.push(g); });
  var dates = Object.keys(byDate).sort();
  if (!dates.length) return '<div class="aa-empty">Nada programado para os próximos dias.</div>';
  var tomorrow = addDaysToISO(today, 1);
  var lastWeek = null;
  return '<div class="aa-tl">' + dates.map(function(date){
    var entry = byDate[date];
    var week = timelineWeekLabel(date);
    var weekHTML = week !== lastWeek ? '<div class="aa-tl-week aa-mono">'+week+'</div>' : '';
    lastWeek = week;
    var d = fromISO(date);
    var nodeColor = entry.tasks.length ? uiColor(catById(entry.tasks[0].category).color) : entry.games.length ? "var(--nfl)" : "var(--line-strong)";
    return weekHTML +
      '<div class="aa-tl-day" data-drop-date="'+date+'">' +
        '<span class="aa-tl-node" aria-hidden="true" style="border-color:'+nodeColor+'"></span>' +
        '<div class="aa-tl-when">' +
          '<span class="aa-tl-wd aa-mono">'+WEEKDAYS[d.getDay()]+'</span>' +
          '<span class="aa-tl-num">'+pad(d.getDate())+'</span>' +
          (date === tomorrow ? '<span class="aa-tl-tomorrow aa-mono">amanhã</span>' : '') +
        '</div>' +
        '<div class="aa-tl-items">' +
          entry.games.map(function(g){ return nflTimelineRowHTML(g, { dismissible: true }); }).join("") +
          entry.holidays.map(function(h){ return timelineEventHTML(h, false); }).join("") +
          entry.tasks.map(function(t){ return taskRowHTML(t); }).join("") +
        '</div>' +
      '</div>';
  }).join("") + '</div>';
}

/* Saldo do mês num cartão pequeno: o valor acumulado e seis barrinhas.
   Fora do Painel por enquanto (dez/2026); para voltar, chame dashboardBalanceHTML()
   numa das colunas de dashboardHTML(). */
function dashboardBalanceHTML(){
  var base = fromISO(today);
  var data = [];
  for (var i = 5; i >= 0; i--) {
    var d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    data.push({ label: MONTHS[d.getMonth()].slice(0, 3).toLowerCase(), year: d.getFullYear(), value: balanceAtEnd(d.getFullYear(), d.getMonth()) });
  }
  var current = data[data.length - 1];
  var max = data.reduce(function(m, x){ return Math.max(m, Math.abs(x.value)); }, 0);
  var bars = data.map(function(x, index){
    var zero = Math.abs(x.value) < 0.005;
    var h = zero || !max ? 2 : Math.max(3, Math.round(Math.abs(x.value) / max * 36));
    var cls = zero ? " zero" : x.value < 0 ? " negative" : index === data.length - 1 ? " current" : "";
    return '<span class="aa-mini-bar'+cls+'" style="height:'+h+'px"></span>';
  }).join("");
  var label = data.map(function(x){ return x.label+" "+x.year+": "+(Math.abs(x.value) < 0.005 ? "sem movimento" : formatSignedAmount(x.value)); }).join("; ");
  return '<div class="aa-balance-card" role="region" aria-labelledby="col-saldo">' +
    '<div class="aa-balance-card-head"><h2 class="aa-mono" id="col-saldo">Saldo · '+MONTHS[base.getMonth()].toLowerCase()+'</h2>' +
      '<button type="button" class="aa-text-btn aa-mono" data-action="goto-view" data-view="finance">Finanças →</button></div>' +
    '<p class="aa-balance-card-value'+(current.value < -0.005 ? " negative" : "")+'">'+formatSignedAmount(current.value)+'</p>' +
    '<div class="aa-mini-bars" role="img" aria-label="Saldo nos últimos seis meses: '+label+'">'+bars+'</div>' +
    '<div class="aa-mini-labels aa-mono" aria-hidden="true">'+data.map(function(x){ return '<span>'+x.label+'</span>'; }).join("")+'</div>' +
  '</div>';
}

function plural(n, one, many){ return n + " " + (n === 1 ? one : many); }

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
  // Eventos pessoais que repetem um jogo do Broncos saem: o jogo já aparece.
  var activeHolidays = allHolidays.filter(function(h){ return state.dashboardDismissedHolidays.indexOf(h.dismissKey) === -1 && !nflDuplicatesEvent(h); });
  var allGames = nflGamesBetween(tomorrow, horizon);
  var upcomingGames = allGames.filter(function(g){ return state.dashboardDismissedHolidays.indexOf(nflDismissKey(g)) === -1; });
  var dismissedGames = allGames.filter(function(g){ return state.dashboardDismissedHolidays.indexOf(nflDismissKey(g)) !== -1; });
  var dismissedHolidays = allHolidays.filter(function(h){ return state.dashboardDismissedHolidays.indexOf(h.dismissKey) !== -1; });

  // Contagens ignoram as tarefas que acabaram de ser concluídas e ainda
  // estão na tela por causa da animação: os números atualizam na hora.
  function stillOpen(t){ return !t.done; }
  var overdueCount = overdue.filter(stillOpen).length;
  var todayOpenCount = todays.filter(stillOpen).length;
  var doneTodayCount = state.tasks.filter(function(t){ return t.date === today && t.done; }).length;
  var noDateCount = noDate.filter(stillOpen).length;
  var upcomingCount = upcomingTasks.filter(stillOpen).length;
  var eventCount = activeHolidays.filter(function(h){ return !!h.id; }).length;
  var holidayCount = activeHolidays.length - eventCount;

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

  var todayCount = (overdueCount ? '<span class="aa-late-text">'+plural(overdueCount, "atrasada", "atrasadas")+'</span> · ' : '') +
    plural(todayOpenCount, "tarefa", "tarefas") + (doneTodayCount ? ' · '+plural(doneTodayCount, "feita", "feitas") : '');
  var upcomingCountText = plural(upcomingCount, "tarefa", "tarefas") +
    (eventCount ? ' · '+plural(eventCount, "evento", "eventos") : '') +
    (holidayCount ? ' · '+plural(holidayCount, "feriado", "feriados") : '') +
    (upcomingGames.length ? ' · '+plural(upcomingGames.length, "jogo", "jogos") : '');
  var todayTitle = formatLongDate(today);
  todayTitle = todayTitle.charAt(0).toUpperCase() + todayTitle.slice(1).replace("-feira", "");

  var dismissedCount = dismissedHolidays.length + dismissedGames.length;
  var dismissedToggle = dismissedCount
    ? '<button type="button" class="aa-text-btn aa-mono" data-action="toggle-dismissed-holidays" aria-expanded="'+dashboardShowDismissedHolidays+'">'+(dashboardShowDismissedHolidays ? "Ocultar dispensados" : "Dispensados ("+dismissedCount+")")+'</button>'
    : '';

  // Ordem: Hoje → Próximos 14 dias → Sem data (do mais urgente ao "algum dia").
  return (
    '<div class="aa-board">' +
      '<section class="aa-board-col aa-board-today" aria-labelledby="col-hoje" data-drop-date="'+today+'">' +
        boardHeadHTML("col-hoje", "Hoje", todayCount) +
        '<div class="aa-board-body">' +
          '<p class="aa-today-date">'+todayTitle+'</p>' +
          rewindNoticeHTML() +
          nflTodayHTML() +
          todayClassesHTML +
          (todayRows || '<div class="aa-empty-box">Nada marcado para hoje.</div>') +
          '<div class="aa-quickadd">' +
            '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
            '<input type="text" id="quickadd-input" aria-label="Nova tarefa para hoje" placeholder="Adicionar tarefa para hoje">' +
            '<button type="button" data-action="quick-add">Adicionar</button>' +
          '</div>' +
          todayHabitsHTML() +
          dashboardTrainingHTML() +
          nflCardHTML() +
        '</div>' +
      '</section>' +
      '<section class="aa-board-col aa-board-upcoming" aria-labelledby="col-prox">' +
        boardHeadHTML("col-prox", "Próximos "+UPCOMING_DAYS+" dias", upcomingCountText) +
        '<div class="aa-board-body">' +
          upcomingTimelineHTML(upcomingTasks, activeHolidays, upcomingGames) +
          (dashboardShowDismissedHolidays && dismissedCount ? '<div class="aa-dismissed-holidays">' +
            dismissedGames.map(function(g){ return nflTimelineRowHTML(g, { dismissible: true, dismissed: true }); }).join("") +
            dismissedHolidays.map(function(h){ return timelineEventHTML(h, true); }).join("") +
          '</div>' : '') +
          '<div class="aa-board-foot">' +
            '<button type="button" class="aa-text-btn aa-mono" data-action="goto-view" data-view="calendar">Calendário →</button>' +
            dismissedToggle +
          '</div>' +
        '</div>' +
      '</section>' +
      '<section class="aa-board-col aa-board-nodate" aria-labelledby="col-semdata" data-drop-date="none">' +
        boardHeadHTML("col-semdata", "Sem data", String(noDateCount)) +
        '<div class="aa-board-body">' +
          '<div class="aa-nodate-list">' +
            (noDate.length ? noDateGroupedHTML(noDate) : '<div class="aa-empty">Nada por aqui.</div>') +
          '</div>' +
          '<div class="aa-quickadd">' +
            '<span class="aa-quickadd-plus" aria-hidden="true">+</span>' +
            '<input type="text" id="quickadd-nodate-input" aria-label="Nova tarefa sem data" placeholder="Adicionar sem data">' +
            '<button type="button" data-action="quick-add-nodate">Adicionar</button>' +
          '</div>' +
          // dashboardBalanceHTML() +  // cartão de saldo: desligado por enquanto
        '</div>' +
      '</section>' +
    '</div>'
  );
}

// Cabeçalho de coluna: título e contagem pequenos, na mesma linha.
function boardHeadHTML(id, label, count){
  return '<header class="aa-board-head">' +
    '<h2 class="aa-mono" id="'+id+'">'+label+'</h2>' +
    '<span class="aa-board-count aa-mono">'+count+'</span>' +
  '</header>';
}
