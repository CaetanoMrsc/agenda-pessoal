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
    if (!holidaysByDate[dateForYear]) holidaysByDate[dateForYear] = [];
    holidaysByDate[dateForYear].push({ name: holiday.name, scope: "Pessoal", id: holiday.id });
  });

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
    var more = extra > 0 ? '<span class="aa-cal-more">+'+extra+' mais</span>' : "";
    var classChips = (c.iso && showClassesOnCalendar ? classesOnDate(c.iso) : []).map(function(entry){
      var course = entry.course, slot = entry.slot;
      return '<span class="aa-cal-class'+(entry.absent ? " absent" : "")+'" style="--cat:'+uiColor(course.color)+'" data-action="class-click" data-course="'+course.id+'" data-date="'+c.iso+'" data-stop="1" title="'+escapeHtml(course.name)+' · '+slotTimeLabel(slot)+(slot.room ? ' · '+escapeHtml(slot.room) : '')+(entry.absent ? ' · falta' : '')+'"><span class="aa-cal-class-time">'+slot.start+'</span>'+escapeHtml(course.name)+'</span>';
    }).join("");
    return (
      '<div class="aa-cal-cell '+(c.outside?"outside":"")+'" '+(c.iso ? 'data-action="add-on-day" data-date="'+c.iso+'"' : "")+'>' +
        '<span class="aa-cal-daynum '+(c.iso===today?"today":"")+'">'+c.day+'</span>' +
        '<div class="aa-cal-tasks">'+holidayChips+classChips+chips+more+'</div>' +
      '</div>'
    );
  }).join("");

  var isCurrentMonth = y+"-"+pad(m+1) === today.slice(0, 7);
  return (
    '<div class="aa-view-head">' +
      '<h2 class="aa-view-title">'+MONTHS[m]+' '+y+'</h2>' +
      (state.courses.length ? '<button type="button" class="aa-text-btn aa-mono" data-action="toggle-cal-classes" aria-pressed="'+showClassesOnCalendar+'">'+(showClassesOnCalendar ? "Ocultar aulas" : "Mostrar aulas")+'</button>' : '') +
      '<button type="button" class="aa-text-btn aa-mono" data-action="open-holiday-modal">+ Feriado pessoal</button>' +
      '<div class="aa-segmented">' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="prev-month" aria-label="Mês anterior">'+ICONS.left+'</button>' +
        '<button type="button" class="aa-seg-btn" data-action="this-month"'+(isCurrentMonth ? " disabled" : "")+'>Hoje</button>' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="next-month" aria-label="Próximo mês">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-cal-grid">'+grid+'</div>'
  );
}

