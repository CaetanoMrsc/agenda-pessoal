/* Calendário: segurar e arrastar uma tarefa para outro dia.

   - Mouse: o arrasto começa quando o ponteiro se move alguns pixels com o botão
     pressionado (um clique simples continua abrindo a tarefa).
   - Toque: é preciso segurar por um instante; mover o dedo antes disso rola a
     página normalmente.
   Soltar sobre um dia muda a data da tarefa; Esc cancela. */
var CAL_DRAG_HOLD_MS = 350;
var CAL_DRAG_MOVE_PX = 6;
var CAL_DRAG_EDGE_PX = 56;
var calDrag = null; // { id, pointerId, isTouch, startX, startY, lastX, lastY, offsetX, offsetY, chip, active, holdTimer, scrollTimer, ghost, targetCell }
var calDragSuppressClick = false;

function calDragTask(){
  return calDrag ? state.tasks.find(function(t){ return t.id === calDrag.id; }) : null;
}

function activateCalDrag(){
  if (!calDrag || calDrag.active) return;
  var chip = calDrag.chip;
  if (!chip.isConnected || !calDragTask()) { endCalDrag(); return; }
  calDrag.active = true;
  var rect = chip.getBoundingClientRect();
  calDrag.offsetX = Math.min(Math.max(calDrag.startX - rect.left, 0), rect.width);
  calDrag.offsetY = Math.min(Math.max(calDrag.startY - rect.top, 0), rect.height);
  var ghost = chip.cloneNode(true);
  ghost.classList.add("aa-cal-ghost");
  ghost.removeAttribute("data-action");
  ghost.style.width = rect.width + "px";
  document.body.appendChild(ghost);
  calDrag.ghost = ghost;
  chip.classList.add("drag-source");
  document.documentElement.classList.add("aa-cal-dragging");
  if (calDrag.isTouch && navigator.vibrate) { try { navigator.vibrate(12); } catch(e){} }
  calDrag.scrollTimer = setInterval(calDragAutoScroll, 16);
  updateCalDrag(calDrag.lastX, calDrag.lastY);
}

function updateCalDrag(x, y){
  if (!calDrag || !calDrag.active) return;
  calDrag.ghost.style.left = (x - calDrag.offsetX) + "px";
  calDrag.ghost.style.top = (y - calDrag.offsetY) + "px";
  var under = document.elementFromPoint(x, y);
  var cell = under && under.closest ? under.closest(".aa-cal-cell[data-date]") : null;
  var task = calDragTask();
  // Soltar no próprio dia não muda nada: não destaca.
  if (cell && task && cell.getAttribute("data-date") === task.date) cell = null;
  if (cell === calDrag.targetCell) return;
  if (calDrag.targetCell) calDrag.targetCell.classList.remove("drop-target");
  if (cell) cell.classList.add("drop-target");
  calDrag.targetCell = cell;
}

// Perto da borda de cima ou de baixo, a tela rola sozinha durante o arrasto.
function calDragAutoScroll(){
  if (!calDrag || !calDrag.active) return;
  var main = document.querySelector(".aa-main");
  var scrollsInside = main && main.scrollHeight > main.clientHeight + 1 && getComputedStyle(main).overflowY !== "visible";
  var top = scrollsInside ? main.getBoundingClientRect().top : 0;
  var bottom = scrollsInside ? main.getBoundingClientRect().bottom : window.innerHeight;
  var y = calDrag.lastY;
  var delta = y < top + CAL_DRAG_EDGE_PX ? -10 : y > bottom - CAL_DRAG_EDGE_PX ? 10 : 0;
  if (!delta) return;
  if (scrollsInside) main.scrollTop += delta; else window.scrollBy(0, delta);
  updateCalDrag(calDrag.lastX, calDrag.lastY);
}

function endCalDrag(){
  if (!calDrag) return;
  clearTimeout(calDrag.holdTimer);
  clearInterval(calDrag.scrollTimer);
  if (calDrag.ghost) calDrag.ghost.remove();
  if (calDrag.targetCell) calDrag.targetCell.classList.remove("drop-target");
  if (calDrag.chip) calDrag.chip.classList.remove("drag-source");
  document.documentElement.classList.remove("aa-cal-dragging");
  calDrag = null;
}

function moveTaskToDate(taskId, date){
  var task = state.tasks.find(function(t){ return t.id === taskId; });
  if (!task || !date || task.date === date) return;
  var previousDate = task.date;
  task.date = date;
  saveTasks();
  renderContent();
  var moved = document.querySelector('.aa-cal-chip[data-id="'+taskId+'"]');
  if (moved && !prefersReducedMotion()) moved.classList.add("dropped");
  showToast("“"+task.title+"” para "+describeCaptureDate(date), { label: "Desfazer", run: function(){
    var current = state.tasks.find(function(t){ return t.id === taskId; });
    if (!loaded || !current) return;
    current.date = previousDate;
    saveTasks();
    renderContent();
  }});
}

document.addEventListener("pointerdown", function(e){
  if (calDrag || !loaded || state.view !== "calendar" || !e.target.closest) return;
  if (e.pointerType === "mouse" && e.button !== 0) return;
  var chip = e.target.closest(".aa-cal-chip[data-id]");
  if (!chip) return;
  calDrag = {
    id: chip.getAttribute("data-id"), pointerId: e.pointerId, isTouch: e.pointerType !== "mouse",
    startX: e.clientX, startY: e.clientY, lastX: e.clientX, lastY: e.clientY,
    chip: chip, active: false, holdTimer: null, scrollTimer: null, ghost: null, targetCell: null
  };
  if (calDrag.isTouch) calDrag.holdTimer = setTimeout(activateCalDrag, CAL_DRAG_HOLD_MS);
});

document.addEventListener("pointermove", function(e){
  if (!calDrag || e.pointerId !== calDrag.pointerId) return;
  calDrag.lastX = e.clientX; calDrag.lastY = e.clientY;
  if (!calDrag.active) {
    var moved = Math.abs(e.clientX - calDrag.startX) + Math.abs(e.clientY - calDrag.startY);
    if (calDrag.isTouch) { if (moved > 10) endCalDrag(); return; } // dedo andou antes de "segurar": é rolagem
    if (moved < CAL_DRAG_MOVE_PX) return;
    activateCalDrag();
    if (!calDrag) return;
  }
  e.preventDefault();
  updateCalDrag(e.clientX, e.clientY);
});

document.addEventListener("pointerup", function(e){
  if (!calDrag || e.pointerId !== calDrag.pointerId) return;
  if (!calDrag.active) { endCalDrag(); return; } // clique normal: abre a tarefa
  updateCalDrag(e.clientX, e.clientY);
  var taskId = calDrag.id;
  var date = calDrag.targetCell ? calDrag.targetCell.getAttribute("data-date") : null;
  endCalDrag();
  // O clique que vem logo depois de soltar não deve abrir a tarefa nem o dia.
  calDragSuppressClick = true;
  setTimeout(function(){ calDragSuppressClick = false; }, 300);
  if (date) moveTaskToDate(taskId, date);
});

document.addEventListener("pointercancel", function(e){
  if (calDrag && e.pointerId === calDrag.pointerId) endCalDrag();
});

document.addEventListener("click", function(e){
  if (!calDragSuppressClick) return;
  calDragSuppressClick = false;
  e.stopPropagation();
  e.preventDefault();
}, true);

document.addEventListener("keydown", function(e){
  if (e.key !== "Escape" || !calDrag || !calDrag.active) return;
  e.stopPropagation();
  endCalDrag();
}, true);

// No toque, depois de "segurar", o dedo move a tarefa e não a página.
document.addEventListener("touchmove", function(e){
  if (calDrag && calDrag.active && e.cancelable) e.preventDefault();
}, { passive: false });
// Segurar o dedo não deve abrir o menu de contexto do navegador sobre a tarefa.
document.addEventListener("contextmenu", function(e){
  if (calDrag && calDrag.isTouch) e.preventDefault();
});
