/* Texto puro da nota, para busca e prévia. Inclui o que está escrito nos itens
   da checklist (campos de texto, que não aparecem em innerText/textContent). */
function noteTextFromHtml(html){
  var template = document.createElement("template");
  template.innerHTML = String(html || "");
  var root = template.content;
  root.querySelectorAll("input.aa-note-check-label-input").forEach(function(input){
    input.replaceWith(document.createTextNode(input.getAttribute("value") || ""));
  });
  root.querySelectorAll("input").forEach(function(input){ input.remove(); });
  root.querySelectorAll("br").forEach(function(br){ br.replaceWith(document.createTextNode("\n")); });
  root.querySelectorAll("div, p, li, h1, h2, h3, h4, h5, h6, blockquote").forEach(function(block){ block.appendChild(document.createTextNode("\n")); });
  return root.textContent.replace(/[ \t]+\n/g, "\n").replace(/\n{2,}/g, "\n").trim();
}
function noteSearchText(note){
  return note.contentHtml != null ? noteTextFromHtml(note.contentHtml) : String(note.content || "");
}
function formatNoteDate(ts){
  var d = new Date(ts);
  if (!ts || isNaN(d.getTime())) return "";
  return pad(d.getDate())+" "+MONTHS[d.getMonth()].slice(0,3).toLowerCase()+", "+pad(d.getHours())+":"+pad(d.getMinutes());
}
function nextNoteZIndex(){
  return state.notes.reduce(function(max, note, index){
    return Math.max(max, Number(note.zIndex) || index + 1);
  }, 0) + 1;
}
function raiseNoteCard(card){
  if (!card) return;
  var note = state.notes.find(function(item){ return item.id === card.getAttribute("data-id"); });
  if (!note) return;
  var next = nextNoteZIndex();
  if (Number(note.zIndex) === next - 1) return;
  note.zIndex = next;
  card.style.zIndex = String(next);
  saveNotes();
}
function notesHTML(){
  // Largura disponível do canvas: notas nunca podem nascer (ou ficar) fora da tela.
  var contentEl = document.getElementById("content");
  var availW = 0;
  if (contentEl) {
    var contentStyle = window.getComputedStyle(contentEl);
    availW = contentEl.clientWidth - parseFloat(contentStyle.paddingLeft) - parseFloat(contentStyle.paddingRight);
  }
  if (!availW) availW = Math.max(320, window.innerWidth - 60);
  var maxY = state.notes.reduce(function(m,n){
    return Math.max(m, (n.y || 0) + Math.max(n.h || 220, 130));
  }, 0);
  var canvasHeight = Math.max(520, maxY + 60);
  var cards = state.notes.map(function(n, noteIndex){
    var contentHtml = n.contentHtml;
    if (contentHtml == null) {
      contentHtml = escapeHtml(n.content || "").replace(/\n/g, "<br>");
    }
    contentHtml = sanitizeNoteHtml(contentHtml);
    // Mantém as posições salvas para permitir que os cartões sejam empilhados.
    var w = Math.max(150, Math.min(n.w || 220, availW));
    var x = Math.max(0, Math.min(n.x || 0, Math.max(0, availW - w)));
    var y = Math.max(0, n.y || 0);
    var h = Math.max(130, n.h || 220);
    var zIndex = Number(n.zIndex) || noteIndex + 1;
    var color = n.color || NOTE_COLORS[0];
    var colorOptions = NOTE_COLORS.map(function(c, colorIndex){
      var colorName = NOTE_COLOR_NAMES[colorIndex] || "Cor da nota";
      return '<button type="button" class="aa-note-color-option '+(c===color?"selected":"")+'" style="background:'+c+'" data-action="set-note-color" data-id="'+n.id+'" data-color="'+c+'" title="'+colorName+'" aria-label="'+colorName+'"></button>';
    }).join("");
    var noteDate = formatNoteDate(n.updatedAt);
    return (
      '<div class="aa-note-card'+(noteColorOpenId === n.id?' color-open':'')+'" data-id="'+n.id+'" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;z-index:'+zIndex+';background:'+color+'">' +
        '<div class="aa-note-handle">' +
          '<span class="aa-note-date"><span class="aa-note-date-full">'+noteDate+'</span><span class="aa-note-date-short">'+noteDate.split(",")[0]+'</span></span>' +
          '<div class="aa-note-handle-actions">' +
            '<button type="button" class="aa-note-format-btn" data-action="format-note" data-id="'+n.id+'" data-format="bold" aria-label="Negrito" title="Negrito"><strong>B</strong></button>' +
            '<button type="button" class="aa-note-format-btn" data-action="format-note" data-id="'+n.id+'" data-format="italic" aria-label="Itálico" title="Itálico"><em>I</em></button>' +
            '<button type="button" class="aa-note-format-btn" data-action="format-note" data-id="'+n.id+'" data-format="underline" aria-label="Sublinhado" title="Sublinhado"><u>U</u></button>' +
            '<button type="button" class="aa-note-format-btn" data-action="format-note" data-id="'+n.id+'" data-format="justifyFull" aria-label="Justificar texto" title="Justificar texto">'+ICONS.justify+'</button>' +
            '<button type="button" class="aa-note-format-btn" data-action="format-note" data-id="'+n.id+'" data-format="insertUnorderedList" aria-label="Lista com marcadores" title="Lista com marcadores">'+ICONS.bullets+'</button>' +
            '<button type="button" class="aa-note-tool" data-action="add-note-checkbox" data-id="'+n.id+'" title="Adicionar checkbox" aria-label="Adicionar checkbox">'+ICONS.checkbox+'</button>' +
            '<div class="aa-note-color-wrap">' +
              '<button type="button" class="aa-note-tool" data-action="toggle-note-color" data-id="'+n.id+'" title="Escolher cor" aria-label="Escolher cor"><span class="aa-note-color-dot" style="background:'+color+'"></span></button>' +
              (noteColorOpenId === n.id ? '<div class="aa-note-color-menu">'+colorOptions+'</div>' : '') +
            '</div>' +
            '<button type="button" class="aa-del-btn" data-action="delete-note" data-id="'+n.id+'" title="Excluir nota" aria-label="Excluir nota">'+ICONS.trash+'</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-note-body" contenteditable="true" spellcheck="false" autocorrect="off" autocapitalize="off" data-id="'+n.id+'" data-placeholder="Escreva algo…">'+contentHtml+'</div>' +
        '<div class="aa-note-resize" data-id="'+n.id+'"></div>' +
      '</div>'
    );
  }).join("");
  return (
    '<div class="aa-quickadd" style="margin-bottom:16px;max-width:520px">' +
      '<input type="text" id="note-quickadd-input" spellcheck="false" autocorrect="off" autocapitalize="off" aria-label="Nova nota" placeholder="Nova nota rápida…">' +
      '<button type="button" data-action="quick-add-note">Adicionar</button>' +
    '</div>' +
    (state.notes.length ? "" : '<div class="empty">Nenhuma nota ainda.</div>') +
    '<div class="aa-notes-canvas" style="height:'+canvasHeight+'px">' + cards + '</div>'
  );
}
