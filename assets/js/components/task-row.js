/* ---------------- Componentes de HTML ---------------- */
function groupByCategory(taskList){
  var groups = {};
  taskList.forEach(function(t){
    if (!groups[t.category]) groups[t.category] = [];
    groups[t.category].push(t);
  });
  var catIds = Object.keys(groups);
  catIds.sort(function(a,b){ return catById(a).name.localeCompare(catById(b).name, "pt-BR", { sensitivity: "base" }); });
  return catIds.map(function(id){ return { cat: catById(id), tasks: groups[id] }; });
}
function noDateGroupedHTML(taskList, opts){
  var groups = groupByCategory(taskList);
  opts = Object.assign({}, opts || {}, { compactCategory: true });
  // Mantemos o agrupamento por categoria na ordem, mas sem cabeçalhos:
  // a própria tag de cada tarefa identifica a categoria.
  return groups.map(function(g){
    return g.tasks.map(function(t){ return taskRowHTML(t, opts); }).join("");
  }).join("");
}

function taskRowHTML(t, opts){
  opts = opts || {};
  var cat = catById(t.category);
  var title = escapeHtml(t.title);
  var dateBadge = "";
  // O aviso de atraso fica embaixo do título (não disputa largura com ele).
  var lateLine = (opts.overdue && t.date) ? '<span class="aa-task-late aa-mono">Atrasada · '+formatDayMonth(t.date)+'</span>' : '';
  if (!lateLine && opts.showDate && t.date) {
    // "13.11", como no Painel e em Finanças; o ano aparece só quando não é o atual.
    var displayDate = opts.contextualDate ? formatContextualDate(t.date)
      : formatDayMonth(t.date) + (t.date.slice(0, 4) !== today.slice(0, 4) ? "."+t.date.slice(2, 4) : "");
    dateBadge = '<span class="aa-date-badge">'+displayDate+'</span>';
  }
  var anim = rowAnimationAttrs(t.id);
  var focusing = !!focusTimer && focusTimer.mode === "focus" && focusTimer.taskId === t.id;
  var isLate = !t.done && !!t.date && t.date < today;
  if (dateBadge && isLate) dateBadge = dateBadge.replace('class="aa-date-badge"', 'class="aa-date-badge late" title="Atrasada"');
  return (
    '<div class="aa-task-row'+(opts.overdue || isLate?" overdue":"")+anim.cls+'" tabindex="0" data-task-id="'+t.id+'" aria-label="'+title+'"'+anim.style+'>' +
      '<button type="button" class="aa-check '+(t.done?"done":"")+'" data-action="toggle-done" data-id="'+t.id+'" aria-label="'+(t.done?"Desmarcar ":"Concluir ")+title+'" aria-pressed="'+(t.done?"true":"false")+'">'+(t.done?ICONS.check:"")+'</button>' +
      '<span class="aa-task-content">' +
        '<span class="aa-task-title '+(t.done?"done":"")+'" data-action="edit-task" data-id="'+t.id+'">'+title+'</span>' +
        lateLine +
        (t.notes ? '<span class="aa-task-notes">'+escapeHtml(t.notes)+'</span>' : '') +
      '</span>' +
      '<span class="aa-task-meta">' +
        dateBadge +
        '<span class="aa-cat-tag" title="'+escapeHtml(cat.name)+'"><span class="aa-cat-tick" style="background:'+uiColor(cat.color)+'"></span><span class="aa-cat-name">'+escapeHtml(cat.name)+'</span></span>' +
      '</span>' +
      (t.done ? '<span class="aa-row-spacer" aria-hidden="true"></span>'
        : '<button type="button" class="aa-row-btn aa-focus-btn'+(focusing ? " active" : "")+'" data-action="focus-start" data-id="'+t.id+'" aria-label="Focar em '+title+'" title="'+(focusing ? "Em foco agora" : "Focar nesta tarefa (Pomodoro)")+'">'+ICONS.timer+'</button>') +
      postponeControlHTML(t) +
      '<button type="button" class="aa-del-btn" data-action="delete-task" data-id="'+t.id+'" aria-label="Excluir '+title+'">'+ICONS.trash+'</button>' +
    '</div>'
  );
}

