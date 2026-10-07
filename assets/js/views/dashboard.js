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

