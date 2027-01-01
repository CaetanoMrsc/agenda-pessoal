/* Diálogo de confirmação no estilo do app (no lugar de confirm/prompt/alert).

   showDialog({ title, message, actions, input }) devolve uma Promise:
   - actions: [{ label, value, kind }] — kind "primary" ou "danger" destaca o botão.
     Resolve com o `value` do botão clicado, ou null se a pessoa cancelar
     (Esc, clique fora ou um botão com value null).
   - input: { label, value, placeholder, inputmode } — com campo de texto, os
     botões resolvem com o texto digitado (string); os de kind "danger"
     continuam resolvendo com o próprio `value`.
   - choice: { label, value, options: [{ value, label }] } — junto com `input`,
     uma escolha entre opções; aí os botões resolvem com { text, choice }. */
var dialogState = null;

function showDialog(opts){
  closeDialog(null);
  return new Promise(function(resolve){
    var actions = opts.actions || [{ label: "OK", value: true, kind: "primary" }];
    var overlay = document.createElement("div");
    overlay.className = "aa-modal-overlay aa-dialog-overlay";
    overlay.innerHTML =
      '<div class="aa-modal aa-dialog" role="alertdialog" aria-modal="true" aria-labelledby="aa-dialog-title">' +
        '<h3 id="aa-dialog-title">'+escapeHtml(opts.title || "")+'</h3>' +
        (opts.message ? '<p class="aa-dialog-message">'+escapeHtml(opts.message)+'</p>' : '') +
        (opts.input ? '<div class="aa-field"><label for="aa-dialog-input">'+escapeHtml(opts.input.label || "")+'</label>' +
          '<input type="text" id="aa-dialog-input" autocomplete="off" inputmode="'+(opts.input.inputmode || "text")+'" value="'+escapeHtml(opts.input.value || "")+'" placeholder="'+escapeHtml(opts.input.placeholder || "")+'"></div>' : '') +
        (opts.choice ? '<div class="aa-field"><span class="aa-dialog-choice-label" id="aa-dialog-choice">'+escapeHtml(opts.choice.label)+'</span>' +
          '<div class="aa-segmented" role="group" aria-labelledby="aa-dialog-choice">' + opts.choice.options.map(function(o){
            var active = o.value === opts.choice.value;
            return '<button type="button" class="aa-seg-btn'+(active ? " active" : "")+'" data-dialog-choice="'+escapeHtml(o.value)+'" aria-pressed="'+active+'">'+escapeHtml(o.label)+'</button>';
          }).join("") + '</div></div>' : '') +
        '<div class="aa-dialog-actions">' +
          actions.map(function(a, i){
            return '<button type="button" class="aa-dialog-btn'+(a.kind ? " "+a.kind : "")+'" data-dialog-index="'+i+'">'+escapeHtml(a.label)+'</button>';
          }).join("") +
        '</div>' +
      '</div>';
    document.body.appendChild(overlay);
    dialogState = { overlay: overlay, resolve: resolve, actions: actions, hasInput: !!opts.input, choice: opts.choice ? opts.choice.value : undefined, previousFocus: document.activeElement };

    var input = overlay.querySelector("#aa-dialog-input");
    var main = overlay.querySelector(".aa-dialog-btn.primary") || overlay.querySelector(".aa-dialog-btn:last-child");
    if (input) { input.focus(); input.select(); }
    else if (main) main.focus();
  });
}

function closeDialog(value){
  if (!dialogState) return;
  var current = dialogState;
  dialogState = null;
  current.overlay.remove();
  if (current.previousFocus && current.previousFocus.isConnected && current.previousFocus.focus) current.previousFocus.focus();
  current.resolve(value);
}

function chooseDialogAction(action){
  if (!dialogState || !action) return;
  if (dialogState.hasInput && action.value !== null && action.kind !== "danger") {
    var text = dialogState.overlay.querySelector("#aa-dialog-input").value;
    closeDialog(dialogState.choice === undefined ? text : { text: text, choice: dialogState.choice });
  } else {
    closeDialog(action.value);
  }
}

document.addEventListener("click", function(e){
  if (!dialogState) return;
  var option = e.target.closest("[data-dialog-choice]");
  if (option) {
    dialogState.choice = option.getAttribute("data-dialog-choice");
    option.parentNode.querySelectorAll("[data-dialog-choice]").forEach(function(b){
      b.classList.toggle("active", b === option);
      b.setAttribute("aria-pressed", b === option);
    });
    return;
  }
  var btn = e.target.closest("[data-dialog-index]");
  if (btn) { chooseDialogAction(dialogState.actions[parseInt(btn.getAttribute("data-dialog-index"), 10)]); return; }
  if (e.target === dialogState.overlay) closeDialog(null);
});

// Na fase de captura: com o diálogo aberto, as teclas não chegam aos atalhos do app.
document.addEventListener("keydown", function(e){
  if (!dialogState) return;
  e.stopPropagation();
  if (e.key === "Escape") { e.preventDefault(); closeDialog(null); return; }
  if (e.key === "Enter" && e.target.id === "aa-dialog-input") {
    e.preventDefault();
    chooseDialogAction(dialogState.actions.filter(function(a){ return a.value !== null; }).pop());
    return;
  }
  if (e.key === "Tab") {
    // Mantém o foco dentro do diálogo.
    var focusable = Array.prototype.slice.call(dialogState.overlay.querySelectorAll("input, button"));
    var index = focusable.indexOf(document.activeElement);
    var next = focusable[(index + (e.shiftKey ? -1 : 1) + focusable.length) % focusable.length];
    e.preventDefault();
    if (next) next.focus();
  }
}, true);
