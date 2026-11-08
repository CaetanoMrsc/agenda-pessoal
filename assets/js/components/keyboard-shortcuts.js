/* Keyboard shortcuts */

document.addEventListener("keydown", function(e){
  if (e.key !== "Enter" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;

  var row = e.target.closest ? e.target.closest(".aa-task-row[data-task-id]") : null;
  if (!row) return;

  var tag = (e.target.tagName || "").toLowerCase();
  // Botões dentro da linha (concluir, adiar, excluir) têm a própria ação no Enter.
  if (tag === "input" || tag === "textarea" || tag === "select" || tag === "button" || e.target.isContentEditable) return;

  var taskId = row.getAttribute("data-task-id");
  var task = state.tasks.find(function(t){ return t.id === taskId; });
  if (!task) return;

  e.preventDefault();
  task.done = !task.done;
  saveTasks();
  renderContent();
});

