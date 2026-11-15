/* Task list view */

function tasksViewHTML(){
  var f = state.taskFilter;
  var list = state.tasks
    .filter(function(t){ return f.cat === "all" || t.category === f.cat; })
    .filter(function(t){ if (f.status === "all") return true; if (f.status === "pending") return isOpenOrLeaving(t); return t.done; })
    .sort(function(a,b){
      if (a.date && b.date) return a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });

  var statusFilters =
    filterChip("pending","Pendentes", f.status==="pending","status") +
    filterChip("done","Concluídas", f.status==="done","status") +
    filterChip("all","Todas", f.status==="all","status");

  var selectedCat = f.cat === "all" ? null : catById(f.cat);
  var categoryLabel = selectedCat ? selectedCat.name : "Todas categorias";
  var categoryDot = selectedCat ? '<span class="aa-dot" style="background:'+uiColor(selectedCat.color)+';width:7px;height:7px"></span>' : '';
  var categoryOptions = '<button type="button" class="aa-category-filter-option '+(f.cat==="all"?"selected":"")+'" data-action="filter-cat" data-value="all">' +
    '<span class="aa-dot" style="background:var(--text-muted);width:7px;height:7px"></span>' +
    '<span class="aa-category-filter-option-label">Todas categorias</span>' +
    (f.cat==="all" ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
  '</button>';
  categoryOptions += categoriesAlpha(state.categories).map(function(c){
    var active = f.cat === c.id;
    return '<button type="button" class="aa-category-filter-option '+(active?"selected":"")+'" data-action="filter-cat" data-value="'+c.id+'" title="'+escapeHtml(c.name)+'">' +
      '<span class="aa-dot" style="background:'+uiColor(c.color)+';width:7px;height:7px"></span>' +
      '<span class="aa-category-filter-option-label">'+escapeHtml(c.name)+'</span>' +
      (active ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
    '</button>';
  }).join("");

  var categoryFilter =
    '<div class="aa-category-filter">' +
      '<button type="button" class="aa-category-filter-btn '+(state.taskCatFilterOpen?"open":"")+'" data-action="toggle-task-cat-filter" aria-expanded="'+(state.taskCatFilterOpen?"true":"false")+'" title="Filtrar por categoria">' +
        categoryDot +
        '<span class="aa-category-filter-label">'+escapeHtml(categoryLabel)+'</span>' +
        '<svg class="aa-category-filter-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
      '</button>' +
      (state.taskCatFilterOpen ? '<div class="aa-category-filter-menu">'+categoryOptions+'</div>' : '') +
    '</div>';

  var filters =
    '<div class="aa-segmented" role="group" aria-label="Status">'+statusFilters+'</div>' +
    categoryFilter +
    '<button type="button" class="aa-catmgr-link aa-task-filter-manager" data-action="open-cat-manager" data-kind="task">Gerenciar categorias</button>';

  var noDateList = list.filter(function(t){ return !t.date; });
  var withDateList = list.filter(function(t){ return t.date; });
  var noDateRows = noDateList.length ? noDateGroupedHTML(noDateList, { showDate: true }) : '<div class="empty" style="padding:16px 0">Nenhuma tarefa sem data.</div>';
  var withDateRows = withDateList.length ? withDateList.map(function(t){ return taskRowHTML(t, { showDate: true }); }).join("") : '<div class="empty" style="padding:16px 0">Nenhuma tarefa com data.</div>';

  return '<div class="aa-filters">'+filters+'</div>' +
    '<h2 class="aa-section-title aa-mono">Sem data<span class="aa-section-count">'+noDateList.length+'</span></h2><div class="aa-task-list">'+noDateRows+'</div>' +
    '<h2 class="aa-section-title aa-mono">Com data<span class="aa-section-count">'+withDateList.length+'</span></h2><div class="aa-task-list">'+withDateRows+'</div>';
}
function filterChip(value, label, active, kind){
  var action = kind === "status" ? "filter-status" : "filter-cat";
  return '<button type="button" class="aa-seg-btn '+(active?"active":"")+'" data-action="'+action+'" data-value="'+value+'" aria-pressed="'+active+'">'+label+'</button>';
}

