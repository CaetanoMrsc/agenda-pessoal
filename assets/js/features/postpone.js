/* Adiar em um clique: menu na própria linha da tarefa. */
var postponeOpenId = null;

function nextMondayISO(){
  var dow = fromISO(today).getDay();
  return addDaysToISO(today, (8 - dow) % 7 || 7);
}

function postponeOptions(task){
  var options = [
    { key: "today", label: "Hoje", date: today },
    { key: "tomorrow", label: "Amanhã", date: addDaysToISO(today, 1) },
    { key: "monday", label: "Próxima segunda", date: nextMondayISO() },
    { key: "none", label: "Sem data", date: null }
  ];
  // Não oferece a data que a tarefa já tem.
  return options.filter(function(o){ return o.date !== (task.date || null); });
}

function postponeMenuHTML(task){
  return '<div class="aa-postpone-menu" role="menu" aria-label="Adiar para">' +
    postponeOptions(task).map(function(o){
      return '<button type="button" role="menuitem" class="aa-postpone-option" data-action="postpone-task" data-id="'+task.id+'" data-when="'+o.key+'">' +
        '<span>'+o.label+'</span>' +
        '<span class="aa-mono aa-muted">'+(o.date ? WEEKDAYS[fromISO(o.date).getDay()]+" "+formatDayMonth(o.date) : "—")+'</span>' +
      '</button>';
    }).join("") +
  '</div>';
}

// Botão + menu que entram em cada linha de tarefa aberta.
function postponeControlHTML(task){
  // Concluída: só reserva o espaço, para as colunas continuarem alinhadas.
  if (task.done) return '<span class="aa-postpone aa-postpone-spacer" aria-hidden="true"></span>';
  var open = postponeOpenId === task.id;
  var title = escapeHtml(task.title);
  return '<span class="aa-postpone'+(open ? " open" : "")+'">' +
    '<button type="button" class="aa-row-btn" data-action="toggle-postpone" data-id="'+task.id+'" aria-label="Adiar '+title+'" title="Adiar" aria-haspopup="menu" aria-expanded="'+open+'">'+ICONS.clock+'</button>' +
    (open ? postponeMenuHTML(task) : '') +
  '</span>';
}

function postponeTask(id, when){
  var task = state.tasks.find(function(t){ return t.id === id; });
  if (!task) return;
  var option = postponeOptions(task).find(function(o){ return o.key === when; });
  if (!option) return;
  // Fecha o menu, recolhe a linha onde ela estava e destaca onde ela foi parar.
  postponeOpenId = null;
  var menu = document.querySelector(".aa-postpone-menu");
  if (menu) menu.remove();
  collapseTaskRows(id, function(){
    task.date = option.date;
    markRowAnimation(task.id, "new");
    saveTasks();
    renderContent();
    showToast(option.date ? "“"+task.title+"” para "+describeCaptureDate(option.date) : "“"+task.title+"” ficou sem data");
  });
}

function closePostponeMenu(){
  if (!postponeOpenId) return;
  postponeOpenId = null;
  if (loaded) renderContent();
}

// Fecha o menu ao clicar fora dele ou apertar Esc.
document.addEventListener("click", function(e){
  if (postponeOpenId && !e.target.closest(".aa-postpone")) closePostponeMenu();
});
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && postponeOpenId) closePostponeMenu();
});
