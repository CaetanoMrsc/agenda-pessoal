/* Tela Faculdade: grade da semana e, por disciplina, faltas e notas. */

function collegeWeekStartISO(){
  var mondayOffset = (fromISO(today).getDay() + 6) % 7;
  return addDaysToISO(today, -mondayOffset + collegeWeekOffset * 7);
}

function classBlockHTML(entry, iso, row){
  var c = entry.course, s = entry.slot;
  return '<button type="button" class="aa-class-block'+(entry.absent ? " absent" : "")+'" style="--cat:'+uiColor(c.color)+';grid-row:'+row+'" data-action="class-click" data-course="'+c.id+'" data-date="'+iso+'">' +
    '<span class="aa-class-time">'+slotTimeLabel(s)+(entry.absent ? '<span class="aa-class-absent">Falta</span>' : '')+'</span>' +
    '<span class="aa-class-name">'+escapeHtml(c.name)+'</span>' +
    (s.room ? '<span class="aa-class-room">'+escapeHtml(s.room)+'</span>' : '') +
  '</button>';
}

function weekGridHTML(){
  var monday = collegeWeekStartISO();
  // Seg–sex sempre; sábado e domingo só aparecem se alguma disciplina tiver aula neles.
  var usesDay = {};
  state.courses.forEach(function(c){ c.slots.forEach(function(s){ usesDay[s.day] = true; }); });
  var offsets = [0, 1, 2, 3, 4];
  if (usesDay[6] || usesDay[0]) offsets.push(5);
  if (usesDay[0]) offsets.push(6);
  /* Uma linha por horário de início, compartilhada por todos os dias: aulas do
     mesmo horário ficam na mesma linha e com a mesma altura (a linha cresce
     até o card mais alto). Duas aulas no mesmo horário e dia ocupam linhas
     seguidas (chave "08:30#0", "08:30#1"). */
  var days = offsets.map(function(offset){
    var iso = addDaysToISO(monday, offset);
    var seen = {};
    var classes = classesOnDate(iso).map(function(entry){
      var k = seen[entry.slot.start] || 0;
      seen[entry.slot.start] = k + 1;
      return { entry: entry, key: entry.slot.start + "#" + k };
    });
    return { iso: iso, classes: classes };
  });
  var keys = {};
  days.forEach(function(day){ day.classes.forEach(function(item){ keys[item.key] = true; }); });
  var rowKeys = Object.keys(keys).sort();
  var rowOf = {};
  rowKeys.forEach(function(key, index){ rowOf[key] = index + 2; }); // linha 1 é o cabeçalho do dia
  var columns = days.map(function(day){
    var holiday = !day.classes.length && isPublicHoliday(day.iso);
    return '<div class="aa-week-day'+(day.iso === today ? " today" : "")+'">' +
      '<div class="aa-week-day-head aa-mono"><span>'+WEEKDAYS[fromISO(day.iso).getDay()]+'</span><span>'+formatDayMonth(day.iso)+'</span></div>' +
      (day.classes.length ? day.classes.map(function(item){ return classBlockHTML(item.entry, day.iso, rowOf[item.key]); }).join("")
        : '<div class="aa-week-empty">'+(holiday ? "Feriado" : "Sem aula")+'</div>') +
    '</div>';
  }).join("");
  return '<div class="aa-week" style="--days:'+offsets.length+';--rows:'+Math.max(1, rowKeys.length)+'">'+columns+'</div>';
}

function courseRowHTML(c){
  var absence = courseAbsenceInfo(c);
  var grade = courseGradeInfo(c);
  var slotSummary = c.slots.length
    ? c.slots.slice().sort(function(a,b){ return COURSE_DAY_ORDER.indexOf(a.day) - COURSE_DAY_ORDER.indexOf(b.day) || (a.start < b.start ? -1 : 1); })
        .map(function(s){ return WEEKDAYS[s.day].toLowerCase()+" "+s.start; }).join(" · ")
    : "sem horários";
  var gradeList = c.grades.map(function(g){
    return '<span class="aa-grade-chip'+(g.score == null ? " pending" : "")+'">'+escapeHtml(g.name)+' <strong>'+(g.score != null ? formatGrade(g.score) : "—")+'</strong></span>';
  }).join("");
  var name = escapeHtml(c.name);
  var category = courseCategory(c);
  var tasksHTML;
  if (category) {
    var pending = courseTasks(c);
    tasksHTML = '<div class="aa-course-tasks">' +
      '<div class="aa-course-tasks-head"><span class="aa-mono aa-muted">Tarefas · '+pending.length+'</span>' +
        '<button type="button" class="aa-text-btn aa-mono" data-action="course-add-task" data-id="'+c.id+'" title="Nova tarefa em '+escapeHtml(category.name)+'">+ Tarefa</button></div>' +
      (pending.length ? pending.slice(0, 4).map(function(t){
        var late = !!t.date && t.date < today;
        return '<button type="button" class="aa-course-task'+(late ? " late" : "")+'" data-action="edit-task" data-id="'+t.id+'" title="Abrir tarefa">' +
          '<span class="aa-course-task-date">'+(t.date ? (t.date === today ? "hoje" : formatDayMonth(t.date)) : "s/ data")+'</span>' +
          '<span class="aa-cat-name">'+escapeHtml(t.title)+'</span></button>';
      }).join("") + (pending.length > 4 ? '<span class="aa-course-status">+'+(pending.length - 4)+' na tela Tarefas</span>' : '')
        : '<span class="aa-course-status">Nenhuma tarefa pendente.</span>') +
    '</div>';
  } else {
    tasksHTML = '';
  }
  return '<div class="aa-course">' +
    '<div class="aa-course-main">' +
      '<button type="button" class="aa-course-title" data-action="edit-course" data-id="'+c.id+'" title="Editar disciplina"><span class="aa-cat-tick" style="background:'+uiColor(c.color)+'"></span><span class="aa-cat-name">'+name+'</span></button>' +
      '<span class="aa-course-sub">'+slotSummary+'</span>' +
      tasksHTML +
    '</div>' +
    '<div class="aa-course-cell '+absence.tone+'">' +
      '<div class="aa-course-cell-head"><span class="aa-mono aa-muted">Faltas</span>' +
        '<span class="aa-course-figure">'+absence.count+(absence.limit ? '<span class="aa-muted"> de '+absence.limit+'</span>' : '')+'</span></div>' +
      '<span class="aa-spend-track" aria-hidden="true"><span style="width:'+absence.pct+'%"></span></span>' +
      '<div class="aa-course-cell-foot"><span class="aa-course-status">'+absence.label+'</span>' +
        '<span class="aa-course-steps">' +
          '<button type="button" class="aa-step-btn" data-action="course-absence-remove" data-id="'+c.id+'" aria-label="Remover a última falta de '+name+'" title="Remover a última falta"'+(absence.count ? "" : " disabled")+'>−</button>' +
          '<button type="button" class="aa-step-btn wide" data-action="course-absence-add" data-id="'+c.id+'" aria-label="Registrar falta hoje em '+name+'" title="Registrar falta hoje">+ Falta</button>' +
        '</span></div>' +
    '</div>' +
    '<div class="aa-course-cell '+grade.tone+'">' +
      '<div class="aa-course-cell-head"><span class="aa-mono aa-muted">Média</span>' +
        '<span class="aa-course-figure">'+(grade.average != null ? formatGrade(grade.average) : "—")+(grade.total ? '<span class="aa-muted"> · '+grade.graded+'/'+grade.total+'</span>' : '')+'</span></div>' +
      (gradeList ? '<div class="aa-grade-chips">'+gradeList+'</div>' : '') +
      '<div class="aa-course-cell-foot"><span class="aa-course-status">'+grade.label+'</span>' +
        '<button type="button" class="aa-text-btn aa-mono" data-action="edit-course" data-id="'+c.id+'">Notas →</button></div>' +
    '</div>' +
  '</div>';
}

function collegeHTML(){
  if (!state.courses.length) {
    return '<div class="aa-college-empty">' +
      '<h2 class="aa-view-title">Nenhuma disciplina ainda</h2>' +
      '<p class="aa-muted">Cadastre suas disciplinas com os horários das aulas. Elas aparecem aqui na grade da semana, no Calendário e no Painel, com contador de faltas e média das avaliações.</p>' +
      '<button type="button" class="aa-save-btn" data-action="edit-course">Adicionar disciplina</button>' +
    '</div>';
  }
  var monday = collegeWeekStartISO();
  var friday = addDaysToISO(monday, 4);
  var alerts = state.courses.filter(function(c){ return courseAbsenceInfo(c).tone; }).length;
  return (
    '<div class="aa-view-head">' +
      '<h2 class="aa-view-title">Semana '+isoWeekNumber(monday)+' <span class="aa-muted aa-view-title-sub">'+formatDayMonth(monday)+' – '+formatDayMonth(friday)+'</span></h2>' +
      '<div class="aa-segmented">' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="college-week" data-dir="-1" aria-label="Semana anterior">'+ICONS.left+'</button>' +
        '<button type="button" class="aa-seg-btn" data-action="college-week" data-dir="0"'+(collegeWeekOffset === 0 ? " disabled" : "")+'>Esta semana</button>' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="college-week" data-dir="1" aria-label="Próxima semana">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    weekGridHTML() +
    '<h2 class="aa-section-title aa-mono">Disciplinas<span class="aa-section-count">'+state.courses.length+'</span>' +
      (alerts ? '<span class="aa-section-alert">'+alerts+' no limite de faltas ou perto dele</span>' : '')+'</h2>' +
    '<div class="aa-course-list">'+coursesAlpha().map(courseRowHTML).join("")+'</div>'
  );
}
