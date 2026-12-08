/* Notes editor interactions */

var noteSaveTimer = null;
function scheduleNoteSave(){
  clearTimeout(noteSaveTimer);
  noteSaveTimer = setTimeout(function(){
    noteSaveTimer = null;
    saveNotes();
  }, 350);
}

function saveNoteBody(body){
  var noteId = body.getAttribute("data-id");
  var note = state.notes.find(function(n){ return n.id === noteId; });
  if (!note) return;

  var clone = body.cloneNode(true);
  clone.querySelectorAll(".aa-note-check").forEach(function(input){
    if (input.checked) input.setAttribute("checked", "checked");
    else input.removeAttribute("checked");
  });
  clone.querySelectorAll(".aa-note-check-label-input").forEach(function(input){
    input.setAttribute("value", input.value);
  });

  note.contentHtml = sanitizeNoteHtml(clone.innerHTML);
  note.content = noteTextFromHtml(note.contentHtml); // inclui os itens da checklist
  note.updatedAt = Date.now();

  // Salva localmente imediatamente, mas envia para a nuvem com debounce.
  // Assim, digitar não dispara uma sincronização a cada tecla.
  save("agenda-notes", state.notes);
  scheduleNoteSave();
}

function formatNoteSelection(noteId, format){
  var commands = { bold: "bold", italic: "italic", underline: "underline", justifyFull: "justifyFull", insertUnorderedList: "insertUnorderedList" };
  var command = commands[format];
  var body = document.querySelector('.aa-note-body[data-id="'+noteId+'"]');
  if (!body || !command) return;

  var range = savedNoteRange && savedNoteRange.body === body ? savedNoteRange.range.cloneRange() : document.createRange();
  if (!savedNoteRange || savedNoteRange.body !== body) {
    range.selectNodeContents(body);
    range.collapse(false);
  }
  body.focus();
  var selection = window.getSelection();
  selection.removeAllRanges();
  selection.addRange(range);
  document.execCommand(command, false, null);
  rememberNoteSelection();
  saveNoteBody(body);
}

document.addEventListener("mousedown", function(e){
  if (e.target.closest && e.target.closest(".aa-note-format-btn")) e.preventDefault();
});

document.addEventListener("paste", function(e){
  var body = e.target.closest ? e.target.closest(".aa-note-body") : null;
  if (!body || !e.target.isContentEditable) return;
  e.preventDefault();
  var html = e.clipboardData ? e.clipboardData.getData("text/html") : "";
  var plainText = e.clipboardData ? e.clipboardData.getData("text/plain") : "";
  var content = html ? sanitizeNoteHtml(html) : escapeHtml(plainText).replace(/\n/g, "<br>");
  var template = document.createElement("template");
  template.innerHTML = content;
  var selection = window.getSelection();
  var range = selection && selection.rangeCount ? selection.getRangeAt(0) : null;
  if (!range || !body.contains(range.startContainer)) {
    body.appendChild(template.content);
  } else {
    range.deleteContents();
    var fragment = template.content;
    var lastNode = fragment.lastChild;
    range.insertNode(fragment);
    if (lastNode) { range.setStartAfter(lastNode); range.collapse(true); selection.removeAllRanges(); selection.addRange(range); }
  }
  saveNoteBody(body);
});

var savedNoteRange = null;
var lastFocusedCheckRow = null;

document.addEventListener("focusin", function(e){
  if (e.target.classList && e.target.classList.contains("aa-note-check-label-input")) {
    lastFocusedCheckRow = e.target.closest(".aa-note-check-row");
  } else if (e.target.classList && e.target.classList.contains("aa-note-body")) {
    lastFocusedCheckRow = null;
  }
});

function rememberNoteSelection(){
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  var node = sel.anchorNode;
  var body = node && node.nodeType === 3 ? node.parentElement : node;
  if (!body) return;
  var noteBody = body.closest ? body.closest(".aa-note-body") : null;
  if (noteBody) {
    // Cursor em texto livre: invalida a referência à linha de checkbox.
    lastFocusedCheckRow = null;
    savedNoteRange = {
      body: noteBody,
      range: sel.getRangeAt(0).cloneRange()
    };
  }
}

function insertNoteCheckboxAfterRow(body, row){
  var newRow = document.createElement("div");
  newRow.className = "aa-note-check-row";
  newRow.setAttribute("contenteditable", "false");
  newRow.innerHTML = '<input type="checkbox" class="aa-note-check"><input type="text" class="aa-note-check-label-input" value="" placeholder="" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off">';
  row.parentNode.insertBefore(newRow, row.nextSibling);

  var label = newRow.querySelector(".aa-note-check-label-input");
  var range = document.createRange();
  range.selectNodeContents(label);
  range.collapse(false);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  savedNoteRange = { body: body, range: range.cloneRange() };
  label.focus();
}

function insertNoteCheckboxAtCaret(body){
  var row = document.createElement("div");
  row.className = "aa-note-check-row";
  row.setAttribute("contenteditable", "false");
  row.innerHTML = '<input type="checkbox" class="aa-note-check"><input type="text" class="aa-note-check-label-input" value="" placeholder="" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off">';

  var range = null;
  if (savedNoteRange && savedNoteRange.body === body) {
    range = savedNoteRange.range.cloneRange();
  }

  if (range && body.contains(range.startContainer)) {
    range.deleteContents();
    range.insertNode(row);
  } else {
    body.appendChild(row);
  }

  var label = row.querySelector(".aa-note-check-label-input");
  var newRange = document.createRange();
  newRange.selectNodeContents(label);
  newRange.collapse(false);
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(newRange);
  savedNoteRange = { body: body, range: newRange.cloneRange() };
  label.focus();
}

function isNoteChecklistRow(node){
  return node && node.nodeType === 1 && node.classList && node.classList.contains("aa-note-check-row");
}

function isNoteChecklistGap(node){
  return node && node.nodeType === 3 && !node.textContent.trim();
}

function moveNoteChecklistRow(row, completed){
  if (!row || !row.parentNode) return;
  var first = row;
  while (first.previousSibling && (isNoteChecklistRow(first.previousSibling) || isNoteChecklistGap(first.previousSibling))) {
    first = first.previousSibling;
  }
  var rows = [];
  for (var node = first; node && (isNoteChecklistRow(node) || isNoteChecklistGap(node)); node = node.nextSibling) {
    if (isNoteChecklistRow(node)) rows.push(node);
  }
  if (rows.length < 2) return;

  if (completed) {
    var lastRow = rows[rows.length - 1];
    if (lastRow !== row) lastRow.after(row);
    return;
  }

  var lastPending = null;
  var firstCompleted = null;
  rows.forEach(function(item){
    if (item === row) return;
    var checkbox = item.querySelector(".aa-note-check");
    if (checkbox && checkbox.checked) {
      if (!firstCompleted) firstCompleted = item;
    } else {
      lastPending = item;
    }
  });
  if (lastPending) lastPending.after(row);
  else if (firstCompleted) firstCompleted.before(row);
}

var noteColorOpenId = null;
function finishNoteGesture(){
  var touchedId = null;
  if (noteDragState) {
    touchedId = noteDragState.id;
    var dCard = document.querySelector('.aa-note-card[data-id="'+noteDragState.id+'"]');
    if (dCard) dCard.classList.remove("dragging");
    noteDragState = null;
    saveNotes();
  }
  if (noteResizeState) {
    touchedId = noteResizeState.id;
    var rCard = document.querySelector('.aa-note-card[data-id="'+noteResizeState.id+'"]');
    if (rCard) rCard.classList.remove("resizing");
    noteResizeState = null;
    saveNotes();
  }
  if (notesDirtyFromRemote) applyPendingRemoteNotes(touchedId);
}

document.addEventListener("pointerdown", function(e){
  var touchedCard = e.target.closest(".aa-note-card");
  if (touchedCard) raiseNoteCard(touchedCard);

  // --- Redimensionar ---
  var grip = e.target.closest(".aa-note-resize");
  if (grip) {
    var rCard = grip.closest(".aa-note-card");
    if (!rCard) return;
    var rId = rCard.getAttribute("data-id");
    var rNote = state.notes.find(function(n){ return n.id === rId; });
    if (!rNote) return;
    noteResizeState = {
      id: rId,
      startX: e.clientX, startY: e.clientY,
      startW: rCard.offsetWidth, startH: rCard.offsetHeight
    };
    rCard.classList.add("resizing");
    if (grip.setPointerCapture) { try { grip.setPointerCapture(e.pointerId); } catch(err){} }
    e.preventDefault();
    return;
  }

  // --- Arrastar ---
  var handle = e.target.closest(".aa-note-handle");
  if (!handle || e.target.closest(".aa-del-btn") || e.target.closest(".aa-note-tool") || e.target.closest(".aa-note-format-btn") || e.target.closest(".aa-note-color-menu")) return;
  var card = handle.closest(".aa-note-card");
  if (!card) return;
  var id = card.getAttribute("data-id");
  var note = state.notes.find(function(n){ return n.id === id; });
  var canvas = document.querySelector(".aa-notes-canvas");
  if (!note || !canvas) return;
  var canvasRect = canvas.getBoundingClientRect();
  // Usa a posição real do card (pode estar clampada), não o valor bruto do estado.
  noteDragState = {
    id: id,
    offsetX: e.clientX - card.getBoundingClientRect().left,
    offsetY: e.clientY - card.getBoundingClientRect().top
  };
  card.classList.add("dragging");
  if (handle.setPointerCapture) { try { handle.setPointerCapture(e.pointerId); } catch(err){} }
  e.preventDefault();
});

document.addEventListener("pointermove", function(e){
  if (noteResizeState) {
    var rCard = document.querySelector('.aa-note-card[data-id="'+noteResizeState.id+'"]');
    var rNote = state.notes.find(function(n){ return n.id === noteResizeState.id; });
    var rCanvas = document.querySelector(".aa-notes-canvas");
    if (!rCard || !rNote || !rCanvas) return;
    var maxW = rCanvas.clientWidth - rCard.offsetLeft;
    var newW = Math.max(150, Math.min(noteResizeState.startW + (e.clientX - noteResizeState.startX), maxW));
    var newH = Math.max(130, noteResizeState.startH + (e.clientY - noteResizeState.startY));
    rNote.w = Math.round(newW); rNote.h = Math.round(newH);
    rCard.style.width = newW + "px";
    rCard.style.height = newH + "px";
    save("agenda-notes", state.notes);
    return;
  }

  if (!noteDragState) return;
  var canvas = document.querySelector(".aa-notes-canvas");
  var card = document.querySelector('.aa-note-card[data-id="'+noteDragState.id+'"]');
  var note = state.notes.find(function(n){ return n.id === noteDragState.id; });
  if (!canvas || !card || !note) return;
  var canvasRect = canvas.getBoundingClientRect();
  var newX = e.clientX - canvasRect.left - noteDragState.offsetX;
  var newY = e.clientY - canvasRect.top - noteDragState.offsetY;
  var maxX = canvas.clientWidth - card.offsetWidth;
  newX = Math.max(0, Math.min(newX, maxX > 0 ? maxX : 0));
  newY = Math.max(0, newY);
  note.x = Math.round(newX); note.y = Math.round(newY);
  card.style.left = newX + "px";
  card.style.top = newY + "px";
  save("agenda-notes", state.notes);
});

document.addEventListener("pointerup", finishNoteGesture);
document.addEventListener("pointercancel", finishNoteGesture);

document.addEventListener("change", function(e){
  if (e.target.id === "modal-nodate") {
    document.getElementById("modal-date").disabled = e.target.checked;
    var repeatField = document.getElementById("modal-repeat-field");
    if (repeatField) repeatField.style.display = e.target.checked ? "none" : "block";
  }
  if (e.target.id === "fin-parcel-check") {
    document.getElementById("fin-parcel-count-row").classList.toggle("show", e.target.checked);
  }
});

document.addEventListener("input", function(e){
  if (!e.target.classList) return;
  if (e.target.classList.contains("aa-note-body")) {
    saveNoteBody(e.target);
  } else if (e.target.classList.contains("aa-note-check-label-input")) {
    var lblBody = e.target.closest(".aa-note-body");
    if (lblBody) saveNoteBody(lblBody);
  }
});

document.addEventListener("change", function(e){
  if (e.target.classList && e.target.classList.contains("aa-note-check")) {
    var checkLabel = e.target.nextElementSibling;
    if (checkLabel) checkLabel.classList.toggle("done", e.target.checked);
    var checkBody = e.target.closest(".aa-note-body");
    if (checkBody) {
      moveNoteChecklistRow(e.target.closest(".aa-note-check-row"), e.target.checked);
      saveNoteBody(checkBody);
    }
  }
});

document.addEventListener("selectionchange", rememberNoteSelection);

document.addEventListener("keydown", function(e){
  if (e.key === "Enter" && e.target.classList && (e.target.classList.contains("aa-note-check-label-input") || e.target.classList.contains("aa-note-check-label"))) {
    e.preventDefault();
    var row = e.target.closest(".aa-note-check-row");
    var body = e.target.closest(".aa-note-body");
    if (row && body) {
      var labelValue = e.target.classList.contains("aa-note-check-label-input")
        ? e.target.value.trim()
        : e.target.innerText.trim();

      // Checkbox vazia: anula a checkbox e continua em texto corrido.
      if (!labelValue) {
        var parent = row.parentNode;
        var next = row.nextSibling;
        row.remove();

        var textNode = document.createTextNode("");
        if (next) parent.insertBefore(textNode, next);
        else parent.appendChild(textNode);

        var range = document.createRange();
        range.setStart(textNode, 0);
        range.collapse(true);
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        savedNoteRange = { body: body, range: range.cloneRange() };

        saveNoteBody(body);
      } else {
        insertNoteCheckboxAfterRow(body, row);
        saveNoteBody(body);
      }
    }
    return;
  }

  if (e.key === "Backspace" && e.target.classList && e.target.classList.contains("aa-note-check-label-input") && e.target.value === "") {
    var emptyRow = e.target.closest(".aa-note-check-row");
    var emptyBody = e.target.closest(".aa-note-body");
    if (emptyRow && emptyBody) {
      e.preventDefault();
      var prev = emptyRow.previousElementSibling;
      emptyRow.remove();
      if (prev) {
        var prevInput = prev.querySelector(".aa-note-check-label-input");
        if (prevInput) prevInput.focus();
      }
      saveNoteBody(emptyBody);
    }
    return;
  }

  // Backspace no início de uma linha de texto logo abaixo de uma checkbox:
  // o contenteditable apagaria o bloco inteiro. Em vez disso, move o foco
  // para o rótulo da checkbox anterior.
  if (e.key === "Backspace" && e.target.classList && e.target.classList.contains("aa-note-body")) {
    var bsSel = window.getSelection();
    if (bsSel && bsSel.rangeCount && bsSel.isCollapsed && bsSel.anchorOffset === 0) {
      var bsNode = bsSel.anchorNode;
      var bsEl = bsNode && bsNode.nodeType === 3 ? bsNode.parentElement : bsNode;
      var bsBlock = bsEl;
      while (bsBlock && bsBlock !== e.target && bsBlock.parentElement !== e.target) {
        bsBlock = bsBlock.parentElement;
      }
      var bsPrev = null;
      if (bsNode && bsNode.parentElement === e.target) bsPrev = bsNode.previousSibling;
      else if (bsBlock) bsPrev = bsBlock.previousSibling;
      if (bsPrev && bsPrev.nodeType === 1 && bsPrev.classList && bsPrev.classList.contains("aa-note-check-row")) {
        e.preventDefault();
        var bsInput = bsPrev.querySelector(".aa-note-check-label-input");
        if (bsInput) {
          bsInput.focus();
          bsInput.setSelectionRange(bsInput.value.length, bsInput.value.length);
        }
        return;
      }
    }
  }

  if (e.key === "Enter") {
    if (state.catManager && e.target.closest('.aa-catmgr-overlay')) {
      e.preventDefault();

      // Campo hexadecimal: primeiro Enter aplica a cor e mantém o picker aberto;
      // o segundo Enter fecha o gerenciamento.
      if (e.target.classList && e.target.classList.contains('aa-color-picker-hex')) {
        if (!colorPickerHexEnterApplied) {
          var hex = e.target.value.trim();
          var rgb = hexToRgb(hex);
          if (rgb) {
            var hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
            colorPickerH = hsv.h; colorPickerS = hsv.s; colorPickerV = hsv.v;
            colorPickerDraft = hsvToHex(colorPickerH, colorPickerS, colorPickerV);
            var hexKind = colorPickerKind;
            var hexId = colorPickerFor;
            var hexArr = hexKind === "fin" ? state.finCategories : state.categories;
            var hexCat = hexArr.find(function(c){ return c.id === hexId; });
            if (hexCat) {
              hexCat.color = colorPickerDraft;
              if (hexKind === "fin") saveFinCategories(); else saveCategories();
              colorPickerHexEnterApplied = true;
              updateColorPickerUI();
            }
          }
          return;
        }
        closeCatManager();
        return;
      }

      // Enter no nome: salva e fecha.
      if (e.target.classList && e.target.classList.contains('aa-catmgr-name')) {
        saveCatManagerName(e.target);
        closeCatManager();
        return;
      }

      // Enter no campo de nova categoria: adiciona e fecha.
      if (e.target.id === "catmgr-new-name") {
        var addCatBtn = document.querySelector('[data-action="add-cat-manager"]');
        if (addCatBtn) addCatBtn.click();
        closeCatManager();
        return;
      }

      // Enter em qualquer outra área do gerenciamento: fecha.
      closeCatManager();
      return;
    }

    if (e.target.id === "quickadd-input") document.querySelector('[data-action="quick-add"]').click();
    if (e.target.id === "quickadd-nodate-input") document.querySelector('[data-action="quick-add-nodate"]').click();
    if (e.target.id === "note-quickadd-input") document.querySelector('[data-action="quick-add-note"]').click();
    if (e.target.id === "modal-title" && !e.ctrlKey && !e.metaKey) document.querySelector('[data-action="save-task"]').click();
    if (e.target.id === "modal-new-cat-name") document.querySelector('[data-action="create-category"]').click();
    if ((e.target.id === "fin-desc" || e.target.id === "fin-amount") && !e.ctrlKey && !e.metaKey) document.querySelector('[data-action="save-fin"]').click();
    if (e.target.id === "fin-new-cat-name") document.querySelector('[data-action="create-fin-category"]').click();
  }
  if (e.key === "Enter" && state.holidayModal && (e.target.id === "holiday-name" || e.target.id === "holiday-date")) {
    e.preventDefault();
    saveUserHolidayFromModal();
  }
  // Ctrl+Enter salva o modal aberto, de qualquer campo.
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !state.catManager && e.target.closest) {
    if (state.modal && e.target.closest(".aa-task-overlay")) { e.preventDefault(); saveTaskFromModal(); }
    else if (state.finModal && e.target.closest(".aa-fin-overlay")) { e.preventDefault(); saveFinFromModal(); }
  }
  // Esc fecha uma coisa por vez, começando pelo que está por cima.
  if (e.key === "Escape" && !commandBarOpen && !postponeOpenId) {
    if (state.catManager) closeCatManager();
    else if (state.modal) closeModal();
    else if (state.finModal) closeFinModal();
    else if (state.holidayModal) closeHolidayModal();
    else if (state.dayModal) closeDayModal();
    else if (settingsOpen) closeSettingsPanel();
    else if (state.taskCatFilterOpen) closeTaskCatFilterMenu();
    else if (noteColorOpenId) closeNoteColorMenu();
  }
});


/* ---------------- Setas do teclado na checklist ----------------
   Cada item da checklist é um campo de texto dentro de uma linha não editável,
   então o navegador não sabe levar o cursor para dentro ou para fora dele.
   ↑/↓ passam de um item para o outro (e para o texto acima ou abaixo);
   ←/→ no começo ou no fim do item fazem o mesmo; do texto da nota, as setas
   também entram na checklist. */

// Filho direto do corpo da nota que contém o nó (ou null).
function noteTopChild(body, node){
  while (node && node.parentNode !== body) node = node.parentNode;
  return node && node.parentNode === body ? node : null;
}
// Vizinho de cima ou de baixo, pulando textos vazios.
function noteSibling(node, forward){
  var next = forward ? node.nextSibling : node.previousSibling;
  while (next && next.nodeType === 3 && !next.textContent.trim()) next = forward ? next.nextSibling : next.previousSibling;
  return next;
}
// Coloca o cursor num nó do texto da nota (fim dele ou começo dele).
function placeNoteCaret(body, node, atEnd){
  var range = document.createRange();
  if (node.nodeType === 3) range.setStart(node, atEnd ? node.textContent.length : 0);
  else if (node.nodeName === "BR") range.setStartBefore(node);
  else { range.selectNodeContents(node); range.collapse(!atEnd); }
  range.collapse(true);
  body.focus({ preventScroll: true });
  var sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  savedNoteRange = { body: body, range: range.cloneRange() };
}
function focusNoteCheckInput(row, caret){
  var input = row.querySelector(".aa-note-check-label-input");
  if (!input) return;
  input.focus({ preventScroll: true });
  var pos = caret === "end" ? input.value.length : caret === "start" ? 0 : Math.min(caret, input.value.length);
  try { input.setSelectionRange(pos, pos); } catch(err){}
  input.scrollIntoView({ block: "nearest" });
}

document.addEventListener("keydown", function(e){
  if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
  var key = e.key;
  if (key !== "ArrowUp" && key !== "ArrowDown" && key !== "ArrowLeft" && key !== "ArrowRight") return;
  var forward = key === "ArrowDown" || key === "ArrowRight";

  // 1. Dentro de um item da checklist.
  if (e.target.classList && e.target.classList.contains("aa-note-check-label-input")) {
    var input = e.target, row = input.closest(".aa-note-check-row"), body = input.closest(".aa-note-body");
    if (!row || !body) return;
    var vertical = key === "ArrowUp" || key === "ArrowDown";
    if (!vertical) {
      var atEdge = forward ? input.selectionStart === input.value.length : input.selectionEnd === 0;
      if (!atEdge || input.selectionStart !== input.selectionEnd) return; // ainda há texto para andar
    }
    var target = noteSibling(row, forward);
    e.preventDefault();
    if (target && isNoteChecklistRow(target)) {
      focusNoteCheckInput(target, vertical ? input.selectionStart : (forward ? "start" : "end"));
    } else if (target) {
      placeNoteCaret(body, target, !forward);
    } else if (key === "ArrowDown") {
      // Último item: ↓ abre uma linha de texto embaixo para continuar escrevendo.
      var line = document.createElement("div");
      line.appendChild(document.createElement("br"));
      body.appendChild(line);
      placeNoteCaret(body, line, false);
      saveNoteBody(body);
    }
    return;
  }

  // 2. No texto da nota: deixa o navegador mover o cursor e confere depois se ele
  //    devia ter entrado num item (parou na borda ou pulou a checklist).
  var noteBody = e.target.classList && e.target.classList.contains("aa-note-body") ? e.target : null;
  if (!noteBody) return;
  var sel = window.getSelection();
  if (!sel || !sel.rangeCount || !sel.isCollapsed) return;
  var beforeNode = sel.anchorNode, beforeOffset = sel.anchorOffset;
  var beforeTop = beforeNode === noteBody ? noteBody.childNodes[beforeOffset] || null : noteTopChild(noteBody, beforeNode);
  if (!beforeTop && beforeNode !== noteBody) return;
  // Na borda: para os lados, só no começo/fim do bloco; para cima/baixo, a conferência depois resolve.
  if (key === "ArrowRight" || key === "ArrowLeft") {
    var probe = document.createRange();
    probe.setStart(beforeNode, beforeOffset);
    if (beforeTop) {
      if (forward) probe.setEnd(beforeTop, beforeTop.nodeType === 3 ? beforeTop.textContent.length : beforeTop.childNodes.length);
      else { probe.setStart(beforeTop, 0); probe.setEnd(beforeNode, beforeOffset); }
      if (probe.toString().length) return; // ainda há texto no bloco
    }
  }
  setTimeout(function(){
    var after = window.getSelection();
    if (!after || !after.rangeCount || document.activeElement !== noteBody) return;
    var afterTop = noteTopChild(noteBody, after.anchorNode === noteBody ? noteBody.childNodes[after.anchorOffset] : after.anchorNode);
    var unchanged = after.anchorNode === beforeNode && after.anchorOffset === beforeOffset;
    var start = beforeTop || (forward ? noteBody.firstChild : noteBody.lastChild);
    if (!start) return;
    var candidate = isNoteChecklistRow(start) ? null : noteSibling(start, forward);
    if (!candidate || !isNoteChecklistRow(candidate)) return;
    // Entra no item se o cursor não andou, ou se ele pulou por cima da checklist.
    var jumped = false;
    if (!unchanged && afterTop && afterTop !== beforeTop) {
      var list = Array.prototype.indexOf;
      var iBefore = list.call(noteBody.childNodes, start), iAfter = list.call(noteBody.childNodes, afterTop);
      var iRow = list.call(noteBody.childNodes, candidate);
      jumped = forward ? (iRow > iBefore && iRow <= iAfter) || iAfter < iBefore : (iRow < iBefore && iRow >= iAfter) || iAfter > iBefore;
    }
    if (unchanged || jumped) focusNoteCheckInput(candidate, forward ? "start" : "end");
  }, 0);
});
