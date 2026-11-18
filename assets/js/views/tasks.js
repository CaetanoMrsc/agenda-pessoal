/* Task list view */

// Disciplinas que têm uma categoria de tarefas ligada (as únicas que dá para filtrar).
function linkedCourses(){
  return coursesAlpha().filter(function(c){ return !!courseCategory(c); });
}

function tasksViewHTML(){
  var f = state.taskFilter;
  var college = f.scope === "college";
  var courses = linkedCourses();
  var selectedCourse = college && f.course !== "all" ? courses.find(function(c){ return c.id === f.course; }) || null : null;
  // Aba Faculdade: só as tarefas das categorias ligadas a disciplinas (ou à disciplina escolhida).
  var collegeCats = {};
  (selectedCourse ? [selectedCourse] : courses).forEach(function(c){ collegeCats[courseCategory(c).id] = true; });
  var list = state.tasks
    .filter(function(t){ return college ? !!collegeCats[t.category] : (f.cat === "all" || t.category === f.cat); })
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

  if (college) {
    categoryLabel = selectedCourse ? selectedCourse.name : "Todas as disciplinas";
    categoryDot = selectedCourse ? '<span class="aa-dot" style="background:'+uiColor(selectedCourse.color)+';width:7px;height:7px"></span>' : '';
    categoryOptions = '<button type="button" class="aa-category-filter-option '+(!selectedCourse?"selected":"")+'" data-action="filter-course" data-value="all">' +
      '<span class="aa-dot" style="background:var(--text-muted);width:7px;height:7px"></span>' +
      '<span class="aa-category-filter-option-label">Todas as disciplinas</span>' +
      (!selectedCourse ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
    '</button>' + courses.map(function(c){
      var active = selectedCourse === c;
      return '<button type="button" class="aa-category-filter-option '+(active?"selected":"")+'" data-action="filter-course" data-value="'+c.id+'" title="'+escapeHtml(c.name)+'">' +
        '<span class="aa-dot" style="background:'+uiColor(c.color)+';width:7px;height:7px"></span>' +
        '<span class="aa-category-filter-option-label">'+escapeHtml(c.name)+'</span>' +
        (active ? '<span class="aa-category-filter-check">'+ICONS.check+'</span>' : '') +
      '</button>';
    }).join("");
  }

  var categoryFilter =
    '<div class="aa-category-filter">' +
      '<button type="button" class="aa-category-filter-btn '+(state.taskCatFilterOpen?"open":"")+'" data-action="toggle-task-cat-filter" aria-expanded="'+(state.taskCatFilterOpen?"true":"false")+'" title="'+(college ? "Filtrar por disciplina" : "Filtrar por categoria")+'"'+(college && !courses.length ? " disabled" : "")+'>' +
        categoryDot +
        '<span class="aa-category-filter-label">'+escapeHtml(categoryLabel)+'</span>' +
        '<svg class="aa-category-filter-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>' +
      '</button>' +
      (state.taskCatFilterOpen ? '<div class="aa-category-filter-menu">'+categoryOptions+'</div>' : '') +
    '</div>';

  var filters =
    '<div class="aa-segmented" role="group" aria-label="Status">'+statusFilters+'</div>' +
    categoryFilter +
    (college
      ? '<button type="button" class="aa-catmgr-link aa-task-filter-manager" data-action="goto-view" data-view="college">Gerenciar disciplinas</button>'
      : '<button type="button" class="aa-catmgr-link aa-task-filter-manager" data-action="open-cat-manager" data-kind="task">Gerenciar categorias</button>');

  var tabs = '<div class="aa-tabs" role="tablist" aria-label="Agrupar tarefas por">' +
    [["categories", "Categorias"], ["college", "Faculdade"]].map(function(tab){
      var on = f.scope === tab[0];
      return '<button type="button" role="tab" class="aa-tab'+(on ? " active" : "")+'" data-action="task-scope" data-value="'+tab[0]+'" aria-selected="'+on+'">'+tab[1] +
        (tab[0] === "college" && courses.length ? '<span class="aa-tab-count">'+courses.length+'</span>' : '')+'</button>';
    }).join("") + '</div>';

  // Aba Faculdade sem nenhuma disciplina ligada a uma categoria: explica como ligar.
  if (college && !courses.length) {
    return tabs + '<div class="aa-filters">'+filters+'</div>' +
      '<div class="aa-college-empty">' +
        '<h2 class="aa-view-title">Nenhuma disciplina com tarefas</h2>' +
        '<p class="aa-muted">'+(state.courses.length
          ? 'Abra uma disciplina na tela Faculdade e escolha a categoria de tarefas dela em “Tarefas da disciplina”. As tarefas dessa categoria aparecem aqui.'
          : 'Cadastre suas disciplinas na tela Faculdade e ligue cada uma a uma categoria de tarefas. As tarefas dessas categorias aparecem aqui.')+'</p>' +
        '<button type="button" class="aa-save-btn" data-action="goto-view" data-view="college">Ir para Faculdade</button>' +
      '</div>';
  }

  var noDateList = list.filter(function(t){ return !t.date; });
  var withDateList = list.filter(function(t){ return t.date; });
  var noDateRows = noDateList.length ? noDateGroupedHTML(noDateList, { showDate: true }) : '<div class="empty" style="padding:16px 0">Nenhuma tarefa sem data.</div>';
  var withDateRows = withDateList.length ? withDateList.map(function(t){ return taskRowHTML(t, { showDate: true }); }).join("") : '<div class="empty" style="padding:16px 0">Nenhuma tarefa com data.</div>';

  return tabs + '<div class="aa-filters">'+filters+'</div>' +
    '<h2 class="aa-section-title aa-mono">Sem data<span class="aa-section-count">'+noDateList.length+'</span></h2><div class="aa-task-list">'+noDateRows+'</div>' +
    '<h2 class="aa-section-title aa-mono">Com data<span class="aa-section-count">'+withDateList.length+'</span></h2><div class="aa-task-list">'+withDateRows+'</div>';
}
function filterChip(value, label, active, kind){
  var action = kind === "status" ? "filter-status" : "filter-cat";
  return '<button type="button" class="aa-seg-btn '+(active?"active":"")+'" data-action="'+action+'" data-value="'+value+'" aria-pressed="'+active+'">'+label+'</button>';
}

