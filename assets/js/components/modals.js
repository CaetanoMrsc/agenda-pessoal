/* Modals and category manager */

/* Cada modal tem a própria classe de overlay, para que abrir/fechar um não
   remova outro por engano (ex.: o gerenciador de categorias por cima do
   modal de tarefa). Os overlays ficam no fim do #app: o último fica por cima. */
function removeOverlay(cls){
  var overlay = document.querySelector("#app ."+cls);
  if (overlay) overlay.remove();
}
function mountOverlay(html){
  document.getElementById("app").insertAdjacentHTML("beforeend", html);
}
function closeAllModals(){
  state.modal = null;
  state.finModal = null;
  state.holidayModal = null;
  state.catManager = null;
  colorPickerFor = null;
  ["aa-task-overlay", "aa-fin-overlay", "aa-holiday-overlay", "aa-catmgr-overlay"].forEach(removeOverlay);
}

// Botões de escolha de categoria dos modais de tarefa ("task") e transação ("fin").
function catPickChipsHTML(kind, selectedId){
  var list = kind === "fin" ? state.finCategories : state.categories;
  var pickAction = kind === "fin" ? "pick-fin-category" : "pick-category";
  var newAction = kind === "fin" ? "toggle-new-fin-cat" : "toggle-new-cat";
  return categoriesAlpha(list).map(function(c){
    return '<button type="button" class="aa-cat-pick '+(c.id===selectedId?"selected":"")+'" data-cat="'+c.id+'" data-action="'+pickAction+'" title="'+escapeHtml(c.name)+'" aria-pressed="'+(c.id===selectedId)+'"><span class="aa-dot" style="background:'+c.color+';width:7px;height:7px"></span>'+escapeHtml(c.name)+'</button>';
  }).join("") + '<button type="button" class="aa-cat-pick aa-cat-pick-new" data-action="'+newAction+'">+ Nova</button>';
}
// Refaz a lista de categorias de um modal aberto (depois de criar, renomear ou excluir).
function refreshCategoryPickers(){
  [["modal-cat-row", "task"], ["fin-cat-row", "fin"]].forEach(function(pair){
    var row = document.getElementById(pair[0]);
    if (!row) return;
    var list = pair[1] === "fin" ? state.finCategories : state.categories;
    var selected = row.getAttribute("data-selected");
    if (!list.some(function(c){ return c.id === selected; })) selected = list[0].id;
    row.setAttribute("data-selected", selected);
    row.innerHTML = catPickChipsHTML(pair[1], selected);
  });
}

/* Cada modal tem a própria classe de overlay, para que abrir/fechar um não
   remova outro por engano (ex.: o gerenciador de categorias por cima do
   modal de tarefa). Os overlays ficam no fim do #app: o último fica por cima. */
function removeOverlay(cls){
  var overlay = document.querySelector("#app ."+cls);
  if (overlay) overlay.remove();
}
function mountOverlay(html){
  document.getElementById("app").insertAdjacentHTML("beforeend", html);
}
function closeAllModals(){
  state.modal = null;
  state.finModal = null;
  state.holidayModal = null;
  state.catManager = null;
  colorPickerFor = null;
  ["aa-task-overlay", "aa-fin-overlay", "aa-holiday-overlay", "aa-catmgr-overlay"].forEach(removeOverlay);
}

// Botões de escolha de categoria dos modais de tarefa ("task") e transação ("fin").
function catPickChipsHTML(kind, selectedId){
  var list = kind === "fin" ? state.finCategories : state.categories;
  var pickAction = kind === "fin" ? "pick-fin-category" : "pick-category";
  var newAction = kind === "fin" ? "toggle-new-fin-cat" : "toggle-new-cat";
  return categoriesAlpha(list).map(function(c){
    return '<button type="button" class="aa-cat-pick '+(c.id===selectedId?"selected":"")+'" data-cat="'+c.id+'" data-action="'+pickAction+'" title="'+escapeHtml(c.name)+'" aria-pressed="'+(c.id===selectedId)+'"><span class="aa-dot" style="background:'+c.color+';width:7px;height:7px"></span>'+escapeHtml(c.name)+'</button>';
  }).join("") + '<button type="button" class="aa-cat-pick aa-cat-pick-new" data-action="'+newAction+'">+ Nova</button>';
}
// Refaz a lista de categorias de um modal aberto (depois de criar, renomear ou excluir).
function refreshCategoryPickers(){
  [["modal-cat-row", "task"], ["fin-cat-row", "fin"]].forEach(function(pair){
    var row = document.getElementById(pair[0]);
    if (!row) return;
    var list = pair[1] === "fin" ? state.finCategories : state.categories;
    var selected = row.getAttribute("data-selected");
    if (!list.some(function(c){ return c.id === selected; })) selected = list[0].id;
    row.setAttribute("data-selected", selected);
    row.innerHTML = catPickChipsHTML(pair[1], selected);
  });
}

function modalHTML(){
  var editing = state.modal.editingId ? state.tasks.find(function(t){ return t.id === state.modal.editingId; }) : null;
  var prefill = state.modal.prefill || {};
  var title = editing ? editing.title : (prefill.title || "");
  var notes = editing ? (editing.notes || "") : "";
  var category = editing ? editing.category : (prefill.category || state.categories[0].id);
  var hasDate = editing ? !!editing.date : !!state.modal.defaultDate;
  var date = editing ? (editing.date || today) : (state.modal.defaultDate || today);

  if (!state.categories.some(function(c){ return c.id === category; })) category = state.categories[0].id;
  var catChips = catPickChipsHTML("task", category);

  return (
    '<div class="aa-modal-overlay aa-task-overlay" data-action="close-modal">' +
      '<div class="aa-modal aa-task-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="'+(editing?"Editar tarefa":"Nova tarefa")+'">' +
        '<h3>'+(editing?"Editar tarefa":"Nova tarefa")+'<button type="button" class="aa-modal-close" data-action="close-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label for="modal-title">Título</label>' +
          '<input type="text" id="modal-title" value="'+escapeHtml(title)+'" placeholder="O que precisa ser feito?"></div>' +
        '<div class="aa-field"><label for="modal-notes">Notas (opcional)</label>' +
          '<textarea id="modal-notes" rows="2" placeholder="Detalhes, links, lembretes…">'+escapeHtml(notes)+'</textarea></div>' +
        '<div class="aa-field"><label>Categoria</label>' +
          '<div class="aa-cat-row" id="modal-cat-row" data-selected="'+category+'">'+catChips+'</div>' +
          '<div class="aa-new-cat-row" id="modal-new-cat-row">' +
            '<input type="text" id="modal-new-cat-name" placeholder="Nome da categoria">' +
            '<button type="button" data-action="create-category">Criar</button>' +
          '</div>' +
          '<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="task">Gerenciar categorias</button>' +
        '</div>' +
        '<div class="aa-field"><label for="modal-date">Data</label>' +
          '<input type="date" id="modal-date" value="'+date+'" '+(hasDate?"":"disabled")+'>' +
          '<label class="aa-switch-row" for="modal-nodate"><span>Sem data definida</span>' +
            '<span class="aa-switch"><input type="checkbox" id="modal-nodate" '+(hasDate?"":"checked")+'><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span>' +
          '</label>' +
        '</div>' +
        (editing ? "" :
        '<div class="aa-field" id="modal-repeat-field" style="'+(hasDate?"":"display:none")+'">' +
          '<label for="modal-repeat">Repetir</label>' +
          '<select id="modal-repeat">' +
            '<option value="none">Não repete</option>' +
            '<option value="daily">Diariamente (30 dias)</option>' +
            '<option value="weekly">Semanalmente (12 semanas)</option>' +
            '<option value="monthly">Mensalmente (12 meses)</option>' +
          '</select>' +
        '</div>') +
        '<div class="aa-modal-actions">' +
          (editing ? '<button type="button" class="aa-cancel-btn" data-action="delete-task-modal" data-id="'+editing.id+'">'+ICONS.trash+' Excluir</button>' : '<span></span>') +
          '<button type="button" class="aa-save-btn" data-action="save-task">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function holidayModalHTML(){
  var editing = state.holidayModal && state.holidayModal.editingId
    ? state.userHolidays.find(function(h){ return h.id === state.holidayModal.editingId; })
    : null;
  var defaultDate = toISO(new Date(state.calMonth.y, state.calMonth.m, 1));
  return (
    '<div class="aa-modal-overlay aa-holiday-overlay" data-action="close-holiday-modal">' +
      '<div class="aa-modal aa-holiday-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="Feriado pessoal">' +
        '<h3>'+(editing?'Editar feriado pessoal':'Novo feriado pessoal')+'<button type="button" class="aa-modal-close" data-action="close-holiday-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label for="holiday-name">Nome</label><input id="holiday-name" type="text" maxlength="80" value="'+escapeHtml(editing?editing.name:'')+'" placeholder="Ex.: Aniversário da família"></div>' +
        '<div class="aa-field"><label for="holiday-date">Data</label><input id="holiday-date" type="date" value="'+(editing?escapeHtml(editing.date):defaultDate)+'"></div>' +
        '<div class="aa-field"><label class="aa-switch-row aa-holiday-repeat" for="holiday-yearly">' +
          '<span>Repetir todos os anos</span>' +
          '<span class="aa-switch"><input id="holiday-yearly" type="checkbox" '+(editing&&editing.yearly?'checked':'')+'><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span>' +
        '</label></div>' +
        '<div class="aa-modal-actions">' +
          (editing?'<button type="button" class="aa-cancel-btn" data-action="delete-user-holiday" data-id="'+escapeHtml(editing.id)+'">'+ICONS.trash+' Excluir</button>':'<span></span>') +
          '<button type="button" class="aa-save-btn" data-action="save-user-holiday">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

/* ---------------- Gerenciador de categorias ---------------- */
var colorPickerFor = null;
var colorPickerKind = null;
var colorPickerDraft = "#3478F6";
var colorPickerHexEnterApplied = false;
var colorPickerH = 210;
var colorPickerS = 0.78;
var colorPickerV = 0.96;
var colorPickerDrag = null;
var settingsOpen = false;

function clamp01(n){ return Math.max(0, Math.min(1, n)); }
function hexToRgb(hex){
  var h = String(hex || "").replace("#", "");
  if (h.length === 3) h = h.split("").map(function(x){ return x+x; }).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return { r: parseInt(h.slice(0,2),16), g: parseInt(h.slice(2,4),16), b: parseInt(h.slice(4,6),16) };
}
function rgbToHsv(r,g,b){
  r/=255; g/=255; b/=255;
  var max=Math.max(r,g,b), min=Math.min(r,g,b), d=max-min, h=0, s=max===0?0:d/max;
  if (d !== 0) {
    if (max===r) h=((g-b)/d)%6;
    else if (max===g) h=(b-r)/d+2;
    else h=(r-g)/d+4;
    h*=60; if(h<0) h+=360;
  }
  return {h:h,s:s,v:max};
}
function hsvToHex(h,s,v){
  var c=v*s, x=c*(1-Math.abs((h/60)%2-1)), m=v-c, r=0,g=0,b=0;
  if(h<60){r=c;g=x;} else if(h<120){r=x;g=c;} else if(h<180){g=c;b=x;} else if(h<240){g=x;b=c;} else if(h<300){r=x;b=c;} else {r=c;b=x;}
  return "#"+[r,g,b].map(function(n){ return Math.round((n+m)*255).toString(16).padStart(2,"0"); }).join("").toUpperCase();
}
function setColorPickerFromHex(hex){
  var rgb=hexToRgb(hex) || {r:52,g:120,b:246};
  var hsv=rgbToHsv(rgb.r,rgb.g,rgb.b);
  colorPickerH=hsv.h; colorPickerS=hsv.s; colorPickerV=hsv.v;
  colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV);
}
function updateColorPickerUI(){
  var picker=document.querySelector(".aa-catmgr-color-picker");
  if(!picker) return;
  var wheel=picker.querySelector(".aa-color-wheel");
  var sv=picker.querySelector(".aa-color-sv");
  var wheelCursor=picker.querySelector(".aa-color-wheel-cursor");
  var svCursor=picker.querySelector(".aa-color-sv-cursor");
  var preview=picker.querySelector(".aa-color-picker-preview-swatch");
  var hex=picker.querySelector(".aa-color-picker-hex");
  var hue=(colorPickerH/360)*Math.PI*2-Math.PI/2;
  var radius=70;
  if(wheel && wheelCursor){ wheelCursor.style.left=(88+Math.cos(hue)*radius)+"px"; wheelCursor.style.top=(88+Math.sin(hue)*radius)+"px"; wheelCursor.style.background=colorPickerDraft; }
  if(sv){ sv.style.setProperty("--picker-h", colorPickerH); }
  if(sv && svCursor){ svCursor.style.left=(colorPickerS*100)+"%"; svCursor.style.top=((1-colorPickerV)*100)+"%"; svCursor.style.background=colorPickerDraft; }
  if(preview) preview.style.background=colorPickerDraft;
  if(hex) hex.value=colorPickerDraft;
}
function updateColorPickerFromWheel(e){
  var el=document.querySelector(".aa-color-wheel"); if(!el) return;
  var r=el.getBoundingClientRect(), x=e.clientX-(r.left+r.width/2), y=e.clientY-(r.top+r.height/2);
  var deg=Math.atan2(y,x)*180/Math.PI+90; if(deg<0) deg+=360;
  colorPickerH=deg; colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV); colorPickerHexEnterApplied=false; updateColorPickerUI();
}
function updateColorPickerFromSV(e){
  var el=document.querySelector(".aa-color-sv"); if(!el) return;
  var r=el.getBoundingClientRect();
  colorPickerS=clamp01((e.clientX-r.left)/r.width);
  colorPickerV=clamp01(1-(e.clientY-r.top)/r.height);
  colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV); updateColorPickerUI();
}

function manageCatModalHTML(kind){
  var cats = kind === "fin" ? state.finCategories : state.categories;
  var rows = cats.map(function(c){
    var picker = colorPickerFor === c.id ? (
      '<div class="aa-catmgr-color-picker" data-kind="'+kind+'" data-id="'+c.id+'">' +
        '<div class="aa-color-wheel" data-color-picker-part="hue"><span class="aa-color-wheel-cursor"></span><span class="aa-color-wheel-center"></span></div>' +
        '<div class="aa-color-sv" data-color-picker-part="sv"><span class="aa-color-sv-cursor"></span></div>' +
        '<div class="aa-color-picker-preview">' +
          '<span class="aa-color-picker-preview-swatch"></span>' +
          '<input type="text" class="aa-color-picker-hex" value="'+colorPickerDraft+'" maxlength="7" spellcheck="false" aria-label="Código hexadecimal da cor">' +
        '</div>' +
        '<div class="aa-color-picker-actions">' +
          '<button type="button" class="aa-color-picker-cancel" data-action="cancel-cat-color">Cancelar</button>' +
          '<button type="button" class="aa-color-picker-apply" data-action="apply-cat-color" data-kind="'+kind+'" data-id="'+c.id+'">Aplicar</button>' +
        '</div>' +
      '</div>'
    ) : "";
    return (
      '<div class="aa-catmgr-row">' +
        '<button type="button" class="aa-catmgr-swatch" style="background:'+c.color+'" data-action="toggle-cat-color-picker" data-kind="'+kind+'" data-id="'+c.id+'" title="Clique para escolher a cor" aria-label="Cor de '+escapeHtml(c.name)+'"></button>' +
        '<input type="text" class="aa-catmgr-name" value="'+escapeHtml(c.name)+'" data-kind="'+kind+'" data-id="'+c.id+'" aria-label="Nome da categoria">' +
        (kind === "fin" ? '<span class="aa-catmgr-budget">'+(c.budget != null ? formatBRL(c.budget) : "—")+'</span>' : '') +
        '<button type="button" class="aa-del-btn" data-action="delete-cat" data-kind="'+kind+'" data-id="'+c.id+'" aria-label="Excluir '+escapeHtml(c.name)+'" title="Excluir">'+ICONS.trash+'</button>' +
      '</div>' + picker
    );
  }).join("");

  return (
    '<div class="aa-modal-overlay aa-catmgr-overlay" data-action="close-cat-manager">' +
      '<div class="aa-modal aa-catmgr-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="Categorias">' +
        '<h3>Categorias<button type="button" class="aa-modal-close" data-action="close-cat-manager" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-catmgr-list">' + rows + '</div>' +
        '<div class="aa-catmgr-add">' +
          '<input type="text" id="catmgr-new-name" placeholder="Nova categoria" aria-label="Nova categoria">' +
          '<button type="button" data-action="add-cat-manager" data-kind="'+kind+'">Adicionar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}
function openCatManager(kind, preserveScrollTop){
  var old = document.querySelector(".aa-catmgr-overlay");
  var oldList = old ? old.querySelector(".aa-catmgr-list") : null;
  var scrollTop = typeof preserveScrollTop === "number" ? preserveScrollTop : (oldList ? oldList.scrollTop : 0);

  state.catManager = kind;
  if (old) old.remove();
  mountOverlay(manageCatModalHTML(kind));

  var newList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
  if (newList) {
    newList.scrollTop = scrollTop;
    requestAnimationFrame(function(){ newList.scrollTop = scrollTop; });
  }
}
function closeCatManager(){
  if (!state.catManager) return;
  state.catManager = null;
  colorPickerFor = null;
  removeOverlay("aa-catmgr-overlay");
  // Nomes e cores podem ter mudado: atualiza o modal de baixo e a tela.
  refreshCategoryPickers();
  if (loaded) renderContent();
}

/* ---------------- Modal de transação ---------------- */
function finModalHTML(){
  var editing = state.finModal.editingId ? state.finTransactions.find(function(t){ return t.id === state.finModal.editingId; }) : null;
  var desc = editing ? editing.description : "";
  var amount = editing ? editing.amount : "";
  var type = editing ? editing.type : "expense";
  var category = editing ? editing.category : state.finCategories[0].id;
  var date = editing ? editing.date : today;
  if (!state.finCategories.some(function(c){ return c.id === category; })) category = state.finCategories[0].id;
  var catChips = catPickChipsHTML("fin", category);

  return (
    '<div class="aa-modal-overlay aa-fin-overlay" data-action="close-fin-modal">' +
      '<div class="aa-modal aa-fin-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="'+(editing?"Editar transação":"Nova transação")+'">' +
        '<h3>'+(editing?"Editar transação":"Nova transação")+'<button type="button" class="aa-modal-close" data-action="close-fin-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label for="fin-desc">Descrição</label>' +
          '<input type="text" id="fin-desc" value="'+escapeHtml(desc)+'" placeholder="Ex: Mercado, salário…"></div>' +
        '<div class="aa-field"><label>Tipo</label>' +
          '<div class="aa-type-toggle" id="fin-type-toggle" data-selected="'+type+'">' +
            '<button type="button" class="aa-type-btn '+(type==="expense"?"selected":"")+'" data-type="expense" data-action="toggle-fin-type">Saída</button>' +
            '<button type="button" class="aa-type-btn '+(type==="income"?"selected":"")+'" data-type="income" data-action="toggle-fin-type">Entrada</button>' +
          '</div>' +
        '</div>' +
        '<div class="aa-field"><label for="fin-amount">Valor (R$)</label>' +
          '<input type="number" id="fin-amount" step="0.01" min="0" value="'+(amount!==""?amount:"")+'" placeholder="0,00"></div>' +
        '<div class="aa-field"><label>Categoria</label>' +
          '<div class="aa-cat-row" id="fin-cat-row" data-selected="'+category+'">'+catChips+'</div>' +
          '<div class="aa-new-cat-row" id="fin-new-cat-row">' +
            '<input type="text" id="fin-new-cat-name" placeholder="Nome da categoria">' +
            '<input type="number" id="fin-new-cat-budget" placeholder="Orçamento (opcional)" style="max-width:130px">' +
            '<button type="button" data-action="create-fin-category">Criar</button>' +
          '</div>' +
          '<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="fin">Gerenciar categorias</button>' +
        '</div>' +
        '<div class="aa-field"><label for="fin-date">Data</label><input type="date" id="fin-date" value="'+date+'"></div>' +
        (editing ? "" :
        '<div class="aa-field aa-installment-field">' +
          '<label class="aa-switch-row aa-installment-toggle" for="fin-parcel-check">' +
            '<span class="aa-installment-copy"><strong>Compra parcelada</strong><small>Dividir o valor total em parcelas mensais</small></span>' +
            '<span class="aa-switch"><input type="checkbox" id="fin-parcel-check"><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span>' +
          '</label>' +
          '<div id="fin-parcel-count-row" class="aa-parcel-count-row">' +
            '<label for="fin-parcel-count">Número de parcelas</label>' +
            '<div class="aa-parcel-count-control"><input type="number" id="fin-parcel-count" min="2" max="60" value="2"><span>x</span></div>' +
          '</div>' +
        '</div>') +
        '<div class="aa-modal-actions">' +
          (editing ? '<button type="button" class="aa-cancel-btn" data-action="delete-fin-modal" data-id="'+editing.id+'">'+ICONS.trash+' Excluir</button>' : '<span></span>') +
          '<button type="button" class="aa-save-btn" data-action="save-fin">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}

function openFinModal(editingId){
  closeAllModals();
  state.finModal = { editingId: editingId || null };
  mountOverlay(finModalHTML());
  var descInput = document.getElementById("fin-desc");
  if (descInput) descInput.focus();
}
function closeFinModal(){
  state.finModal = null;
  removeOverlay("aa-fin-overlay");
}
function saveFinFromModal(){
  if (!state.finModal) return;
  var descInput = document.getElementById("fin-desc");
  var desc = descInput.value.trim();
  if (!desc) { descInput.focus(); return; }
  var amountInput = document.getElementById("fin-amount");
  var amount = parseFloat(amountInput.value);
  if (!amount || amount <= 0) { amountInput.focus(); return; }
  var type = document.getElementById("fin-type-toggle").getAttribute("data-selected");
  var category = document.getElementById("fin-cat-row").getAttribute("data-selected");
  var dateVal = document.getElementById("fin-date").value || today;

  // Se a transação em edição sumiu (excluída em outro aparelho), salva como nova.
  var editing = state.finModal.editingId ? state.finTransactions.find(function(x){ return x.id === state.finModal.editingId; }) : null;
  if (editing) {
    editing.description = desc; editing.amount = amount; editing.type = type; editing.category = category; editing.date = dateVal;
  } else {
    var parcelCheck = document.getElementById("fin-parcel-check");
    var isParcel = parcelCheck && parcelCheck.checked;
    var n = isParcel ? Math.min(60, Math.max(2, parseInt(document.getElementById("fin-parcel-count").value, 10) || 2)) : 1;
    if (isParcel && n >= 2) {
      var groupId = makeId();
      var perInstallment = Math.floor((amount / n) * 100) / 100;
      var accounted = 0;
      for (var i = 0; i < n; i++) {
        var isLast = i === n - 1;
        var thisAmount = isLast ? Math.round((amount - accounted) * 100) / 100 : perInstallment;
        accounted += thisAmount;
        state.finTransactions.push({
          id: makeId(), description: desc+" ("+(i+1)+"/"+n+")", amount: thisAmount, type: type, category: category,
          date: addMonthsToISO(dateVal, i), installmentGroupId: groupId, installmentIndex: i+1, installmentTotal: n
        });
      }
    } else {
      state.finTransactions.push({ id: makeId(), description: desc, amount: amount, type: type, category: category, date: dateVal, installmentGroupId: null, installmentIndex: null, installmentTotal: null });
    }
  }
  saveFinTransactions();
  closeFinModal();
  renderContent();
}
/* Excluir transação: parcelas perguntam antes (só esta, todas ou cancelar);
   a exclusão pode ser desfeita pelo aviso no rodapé. */
function requestDeleteFin(id){
  var t = state.finTransactions.find(function(x){ return x.id === id; });
  if (!t) return;
  var group = t.installmentGroupId
    ? state.finTransactions.filter(function(x){ return x.installmentGroupId === t.installmentGroupId; })
    : [t];
  if (group.length <= 1) { removeFinTransactions([t]); return; }
  showDialog({
    title: "Excluir parcela",
    message: "“"+t.description+"” é a parcela "+t.installmentIndex+" de "+t.installmentTotal+" de uma compra parcelada.",
    actions: [
      { label: "Cancelar", value: null },
      { label: "Só esta", value: "one" },
      { label: "Todas as "+group.length+" parcelas", value: "all", kind: "danger" }
    ]
  }).then(function(choice){
    if (choice) removeFinTransactions(choice === "all" ? group : [t]);
  });
}
function removeFinTransactions(list){
  var ids = {};
  list.forEach(function(x){ ids[x.id] = true; });
  state.finTransactions = state.finTransactions.filter(function(x){ return !ids[x.id]; });
  saveFinTransactions();
  if (state.finModal) closeFinModal();
  renderContent();
  showToast(list.length === 1 ? "Transação excluída" : list.length+" transações excluídas", { label: "Desfazer", run: function(){
    if (!loaded) return;
    var present = {};
    state.finTransactions.forEach(function(x){ present[x.id] = true; });
    list.forEach(function(x){ if (!present[x.id]) state.finTransactions.push(x); });
    saveFinTransactions();
    renderContent();
  }});
}

/* ---------------- Ações ---------------- */
