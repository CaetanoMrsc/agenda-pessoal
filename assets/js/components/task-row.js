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
  var dateBadge = "";
  if (opts.showDate && t.date) {
    var displayDate = opts.contextualDate ? formatContextualDate(t.date) : formatShortDate(t.date);
    dateBadge = '<span class="aa-date-badge '+(opts.overdue?"overdue":"")+'">'+displayDate+'</span>';
  }
  return (
    '<div class="aa-task-row" tabindex="0" data-task-id="'+t.id+'" aria-label="'+escapeHtml(t.title)+'">' +
      '<button class="aa-check '+(t.done?"done":"")+'" data-action="toggle-done" data-id="'+t.id+'">'+(t.done?ICONS.check:"")+'</button>' +
      (opts.compactCategory ? '' : '<span class="aa-dot" style="background:'+cat.color+'"></span>') +
      '<span class="aa-task-content">' +
        '<span class="aa-task-title '+(t.done?"done":"")+'" data-action="edit-task" data-id="'+t.id+'">'+escapeHtml(t.title)+'</span>' +
        (t.notes ? '<span class="aa-task-notes">'+escapeHtml(t.notes)+'</span>' : '') +
      '</span>' +
      '<span class="aa-task-meta">' +
        '<span class="aa-cat-chip" style="background:'+cat.color+'">'+escapeHtml(cat.name)+'</span>' +
        dateBadge +
      '</span>' +
      '<button class="aa-del-btn" data-action="delete-task" data-id="'+t.id+'">'+ICONS.trash+'</button>' +
    '</div>'
  );
}

