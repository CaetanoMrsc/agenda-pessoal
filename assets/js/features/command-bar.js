/* Barra de comando (Ctrl+K): cria tarefas em linguagem natural e busca em tudo. */
var commandBarOpen = false;
var commandItems = [];
var commandIndex = 0;

function openCommandBar(){
  if (!loaded || commandBarOpen) return;
  commandBarOpen = true;
  commandIndex = 0;
  var overlay = document.createElement("div");
  overlay.className = "aa-cmd-overlay";
  overlay.innerHTML =
    '<div class="aa-cmd" role="dialog" aria-modal="true" aria-label="Buscar ou criar">' +
      '<div class="aa-cmd-input-row">' +
        '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>' +
        '<input type="text" id="aa-cmd-input" autocomplete="off" spellcheck="false" placeholder="Nova tarefa ou busca — ex.: Prova de Física sex #Estudos" aria-label="Nova tarefa ou busca" aria-controls="aa-cmd-list" role="combobox" aria-expanded="true">' +
        '<kbd class="aa-kbd">Esc</kbd>' +
      '</div>' +
      '<div class="aa-cmd-list" id="aa-cmd-list" role="listbox"></div>' +
    '</div>';
  document.body.appendChild(overlay);
  var input = document.getElementById("aa-cmd-input");
  input.focus();
  renderCommandList();
}

function closeCommandBar(){
  if (!commandBarOpen) return;
  commandBarOpen = false;
  var overlay = document.querySelector(".aa-cmd-overlay");
  if (overlay) overlay.remove();
}

function commandCategory(parsed){
  return parsed.category || defaultTaskCategory();
}

function buildCommandItems(text){
  var items = [];
  var query = text.trim();
  if (!query) return items;
  var parsed = parseQuickCapture(query, today, activeCats(state.categories));
  if (parsed.title) items.push({ type: "create", parsed: parsed });

  // Busca pela frase inteira e também só pelo título (sem data e #tag),
  // para mostrar tarefas parecidas antes de criar uma duplicada.
  var q = qcNormalize(query);
  var qTitle = parsed.title ? qcNormalize(parsed.title) : q;
  function matches(value){ var v = qcNormalize(value); return v.indexOf(q) !== -1 || v.indexOf(qTitle) !== -1; }
  state.tasks
    .filter(function(t){ return matches(t.title) || (t.notes && matches(t.notes)); })
    .sort(function(a,b){ return (a.done - b.done) || ((a.date || "9999") < (b.date || "9999") ? -1 : 1); })
    .slice(0, 6)
    .forEach(function(t){ items.push({ type: "task", task: t }); });
  state.notes
    .filter(function(n){ return matches(noteSearchText(n)); })
    .slice(0, 3)
    .forEach(function(n){ items.push({ type: "note", note: n }); });
  state.finTransactions
    .filter(function(t){ return matches(t.description); })
    .sort(function(a,b){ return a.date < b.date ? 1 : -1; })
    .slice(0, 3)
    .forEach(function(t){ items.push({ type: "fin", tx: t }); });
  return items;
}

function commandItemHTML(item, index){
  var selected = index === commandIndex;
  var inner = "";
  if (item.type === "create") {
    var p = item.parsed;
    var cat = commandCategory(p);
    var warning = p.unknownTag ? '<span class="aa-cmd-warn">'+escapeHtml(p.tagToken)+' não existe — vai para '+escapeHtml(cat.name)+'</span>'
      : p.ambiguousTag ? '<span class="aa-cmd-warn">'+escapeHtml(p.tagToken)+' é ambíguo — vai para '+escapeHtml(cat.name)+'</span>' : '';
    inner =
      '<span class="aa-cmd-kind aa-mono">Criar</span>' +
      '<span class="aa-cmd-main">' +
        '<span class="aa-cmd-title">'+escapeHtml(p.title)+'</span>' +
        '<span class="aa-cmd-meta">' +
          '<span class="'+(p.date ? "" : "aa-muted")+'">'+describeCaptureDate(p.date)+'</span>' +
          '<span class="aa-cat-tag"><span class="aa-cat-tick" style="background:'+uiColor(cat.color)+'"></span>'+escapeHtml(cat.name)+'</span>' +
          warning +
        '</span>' +
      '</span>' +
      '<kbd class="aa-kbd">Enter</kbd>';
  } else if (item.type === "task") {
    var t = item.task, tc = catById(t.category);
    inner =
      '<span class="aa-cmd-kind aa-mono">Tarefa</span>' +
      '<span class="aa-cmd-main">' +
        '<span class="aa-cmd-title'+(t.done ? " done" : "")+'">'+escapeHtml(t.title)+'</span>' +
        '<span class="aa-cmd-meta"><span>'+(t.date ? describeCaptureDate(t.date) : "Sem data")+'</span><span class="aa-cat-tag"><span class="aa-cat-tick" style="background:'+uiColor(tc.color)+'"></span>'+escapeHtml(tc.name)+'</span></span>' +
      '</span>';
  } else if (item.type === "note") {
    var text = noteSearchText(item.note).replace(/\s+/g, " ").trim();
    inner =
      '<span class="aa-cmd-kind aa-mono">Nota</span>' +
      '<span class="aa-cmd-main"><span class="aa-cmd-title">'+escapeHtml(text.slice(0, 90))+'</span></span>';
  } else {
    var tx = item.tx;
    inner =
      '<span class="aa-cmd-kind aa-mono">Finanças</span>' +
      '<span class="aa-cmd-main">' +
        '<span class="aa-cmd-title">'+escapeHtml(tx.description)+'</span>' +
        '<span class="aa-cmd-meta"><span>'+formatDayMonth(tx.date)+"."+tx.date.slice(0,4)+'</span><span>'+(tx.type === "income" ? "+" : "−")+formatAmount(tx.amount)+'</span></span>' +
      '</span>';
  }
  return '<div class="aa-cmd-item'+(selected ? " selected" : "")+'" role="option" id="aa-cmd-opt-'+index+'" aria-selected="'+selected+'" data-cmd-index="'+index+'">'+inner+'</div>';
}

function commandHelpHTML(){
  var examples = [
    ["Prova de Física sex #Estudos", "próxima sexta, Estudos"],
    ["Entrevista ADA amanhã 9h #Trabalho", "amanhã; o horário fica no título"],
    ["Entregar diário 15/11 #TCC", "dia 15 de novembro"],
    ["Pagar aluguel dia 5", "próximo dia 5"],
    ["Ler artigo sobre redes", "sem data"]
  ];
  return '<div class="aa-cmd-help">' +
    '<p class="aa-mono aa-muted">Escreva a tarefa com data e #categoria no fim</p>' +
    examples.map(function(e){ return '<div class="aa-cmd-example"><code>'+escapeHtml(e[0])+'</code><span class="aa-muted">'+e[1]+'</span></div>'; }).join("") +
    '<p class="aa-cmd-keys aa-muted"><kbd class="aa-kbd">↑</kbd><kbd class="aa-kbd">↓</kbd> navegar · <kbd class="aa-kbd">Enter</kbd> criar/abrir · <kbd class="aa-kbd">Ctrl</kbd>+<kbd class="aa-kbd">Enter</kbd> abrir formulário completo</p>' +
  '</div>';
}

function renderCommandList(){
  var list = document.getElementById("aa-cmd-list");
  var input = document.getElementById("aa-cmd-input");
  if (!list || !input) return;
  commandItems = buildCommandItems(input.value);
  if (commandIndex >= commandItems.length) commandIndex = Math.max(0, commandItems.length - 1);
  if (!input.value.trim()) list.innerHTML = commandHelpHTML();
  else if (!commandItems.length) list.innerHTML = '<div class="aa-empty aa-cmd-empty">Escreva um título antes da data.</div>';
  else list.innerHTML = commandItems.map(commandItemHTML).join("");
  input.setAttribute("aria-activedescendant", commandItems.length ? "aa-cmd-opt-"+commandIndex : "");
  var selected = list.querySelector(".aa-cmd-item.selected");
  if (selected && selected.scrollIntoView) selected.scrollIntoView({ block: "nearest" });
}

function runCommandItem(item, fullForm){
  if (!item) return;
  closeCommandBar();
  if (item.type === "create") {
    var p = item.parsed, cat = commandCategory(p);
    if (fullForm) { openModal(null, p.date, { title: p.title, category: cat.id }); return; }
    var newTask = { id: makeId(), title: p.title, notes: "", category: cat.id, date: p.date, done: false, recurrenceGroupId: null, recurrenceIndex: null };
    state.tasks.push(newTask);
    markRowAnimation(newTask.id, "new");
    saveTasks();
    renderContent();
    // Leva até onde a tarefa apareceu, se ela estiver nesta tela.
    var newRow = document.querySelector('.aa-task-row[data-task-id="'+newTask.id+'"]');
    if (newRow && newRow.scrollIntoView) newRow.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    showToast("Criada: “"+p.title+"” · "+describeCaptureDate(p.date)+" · "+cat.name);
  } else if (item.type === "task") {
    openModal(item.task.id, null);
  } else if (item.type === "note") {
    state.view = "notes";
    renderShell();
    var card = document.querySelector('.aa-note-card[data-id="'+item.note.id+'"]');
    if (card) {
      card.scrollIntoView({ block: "center" });
      card.classList.add("aa-flash");
      setTimeout(function(){ card.classList.remove("aa-flash"); }, 1600);
    }
  } else if (item.type === "fin") {
    var d = fromISO(item.tx.date);
    state.view = "finance";
    state.finMonth = { y: d.getFullYear(), m: d.getMonth() };
    renderShell();
    openFinModal(item.tx.id);
  }
}

document.addEventListener("keydown", function(e){
  if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "k") {
    if (!loaded || state.modal || state.finModal || state.holidayModal || state.catManager || state.courseModal || state.dayModal) return;
    e.preventDefault();
    if (commandBarOpen) closeCommandBar(); else openCommandBar();
    return;
  }
  if (!commandBarOpen) return;
  if (e.key === "Escape") { e.preventDefault(); closeCommandBar(); return; }
  if (e.target.id !== "aa-cmd-input") return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    if (!commandItems.length) return;
    commandIndex = (commandIndex + (e.key === "ArrowDown" ? 1 : -1) + commandItems.length) % commandItems.length;
    renderCommandList();
  } else if (e.key === "Enter") {
    e.preventDefault();
    var item = commandItems[commandIndex];
    if (!item) return;
    runCommandItem(item, (e.ctrlKey || e.metaKey) && item.type === "create");
  }
});

document.addEventListener("input", function(e){
  if (e.target.id !== "aa-cmd-input") return;
  commandIndex = 0;
  renderCommandList();
});

document.addEventListener("mousemove", function(e){
  var el = e.target.closest ? e.target.closest(".aa-cmd-item") : null;
  if (!el) return;
  var index = parseInt(el.getAttribute("data-cmd-index"), 10);
  if (index === commandIndex) return;
  commandIndex = index;
  document.querySelectorAll(".aa-cmd-item").forEach(function(item){
    var on = parseInt(item.getAttribute("data-cmd-index"), 10) === index;
    item.classList.toggle("selected", on);
    item.setAttribute("aria-selected", on);
  });
});

document.addEventListener("click", function(e){
  if (!commandBarOpen) return;
  var el = e.target.closest(".aa-cmd-item");
  if (el) { runCommandItem(commandItems[parseInt(el.getAttribute("data-cmd-index"), 10)], false); return; }
  if (!e.target.closest(".aa-cmd") && !e.target.closest('[data-action="open-command"]')) closeCommandBar();
});
