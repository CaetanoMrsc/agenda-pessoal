/* Animações de estado das tarefas e transições de navegação.

   O app redesenha o conteúdo a cada ação (e de novo quando a nuvem confirma o
   salvamento). Para que uma animação não recomece a cada redesenho, guardamos
   quando ela começou e reaplicamos a classe com animation-delay negativo: a
   animação continua do ponto em que estava. */

var ROW_ANIMATIONS = { "new": 1400, "done": 450 };
var rowAnimations = Object.create(null); // taskId -> { type, start }
var leavingTaskIds = Object.create(null); // concluídas que ainda aparecem por um instante nas listas de pendentes
var LEAVE_DELAY = 650;
var COLLAPSE_MS = 220;

function prefersReducedMotion(){
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

function markRowAnimation(taskId, type){
  if (prefersReducedMotion()) return;
  rowAnimations[taskId] = { type: type, start: Date.now() };
}

// Classe + atributo de estilo para a linha, se houver animação em andamento.
function rowAnimationAttrs(taskId){
  var anim = rowAnimations[taskId];
  if (!anim) return { cls: "", style: "" };
  var elapsed = Date.now() - anim.start;
  if (elapsed >= ROW_ANIMATIONS[anim.type]) { delete rowAnimations[taskId]; return { cls: "", style: "" }; }
  return { cls: " anim-"+anim.type, style: ' style="--anim-delay:-'+elapsed+'ms"' };
}

// Tarefa aberta OU concluída há instantes (continua na lista para a animação).
function isOpenOrLeaving(t){ return !t.done || !!leavingTaskIds[t.id]; }

// Recolhe as linhas de uma tarefa e depois executa a ação.
function collapseTaskRows(taskId, then){
  var rows = Array.prototype.slice.call(document.querySelectorAll('.aa-task-row[data-task-id="'+taskId+'"]'));
  if (!rows.length || prefersReducedMotion()) { then(); return; }
  rows.forEach(function(row){
    row.style.height = row.offsetHeight + "px";
    row.offsetHeight; // força o layout antes de transicionar
    row.classList.add("anim-leave");
  });
  setTimeout(then, COLLAPSE_MS);
}

/* Concluir / desmarcar uma tarefa com animação.
   Ao concluir: a caixa preenche e o risco corre pelo título; depois de um
   instante, se a tarefa não deve mais aparecer onde está, a linha recolhe. */
function toggleTaskDone(taskId){
  var t = state.tasks.find(function(x){ return x.id === taskId; });
  if (!t) return;
  t.done = !t.done;
  // Dia da conclusão: é o que o rewind do mês conta.
  if (t.done) t.doneAt = todayISO(); else delete t.doneAt;
  saveTasks();
  if (!t.done || prefersReducedMotion()) {
    delete leavingTaskIds[taskId];
    renderContent();
    return;
  }
  markRowAnimation(taskId, "done");
  leavingTaskIds[taskId] = Date.now();
  renderContent();
  setTimeout(function(){
    if (!leavingTaskIds[taskId]) return;
    delete leavingTaskIds[taskId];
    // A linha continua na tela depois de sair da lista de pendentes? (ex.: filtro "Todas")
    var stays = contentHTMLForView().indexOf('data-task-id="'+taskId+'"') !== -1;
    if (stays) { renderContent(); return; }
    collapseTaskRows(taskId, renderContent);
  }, LEAVE_DELAY);
}

/* Transições de tela e de mês (View Transitions API, quando disponível). */
function withViewTransition(update, direction){
  if (!document.startViewTransition || prefersReducedMotion() || document.visibilityState !== "visible") { update(); return; }
  var root = document.documentElement;
  var ran = false;
  function run(){ if (ran) return; ran = true; update(); }
  if (direction) root.classList.add("vt-month", "vt-" + direction);
  var transition = document.startViewTransition(run);
  // Garantia: se o navegador não chegar a pintar (aba em segundo plano, etc.),
  // a tela é atualizada mesmo assim.
  setTimeout(run, 300);
  transition.finished.finally(function(){ root.classList.remove("vt-month", "vt-next", "vt-prev"); });
}

function monthDirection(from, to){
  var a = from.y * 12 + from.m, b = to.y * 12 + to.m;
  return b > a ? "next" : b < a ? "prev" : null;
}
