/* Importar extrato do banco em CSV (tela Finanças).

   O arquivo é lido no próprio navegador. O formato é descoberto sozinho:
   separador (; , ou tab), linha de cabeçalho, colunas de data, descrição e
   valor (ou crédito/débito separados) e números no padrão brasileiro
   ("1.234,56") ou americano ("1,234.56"). Antes de gravar, uma prévia deixa
   escolher as linhas, a categoria de cada uma e inverter os sinais (faturas
   de cartão costumam trazer os gastos como valores positivos). */

var CSV_IMPORT_MAX_ROWS = 2000;
var csvImportState = null; // { fileName, items: [{ date, description, amount, checked, category, duplicate }], invert, skipped }

function csvDetectDelimiter(text){
  var lines = text.split(/\r?\n/).filter(function(l){ return l.trim(); }).slice(0, 12);
  var best = ",", bestScore = -1;
  [";", ",", "\t", "|"].forEach(function(d){
    var counts = lines.map(function(l){ return l.split(d).length - 1; });
    var filled = counts.filter(function(c){ return c > 0; }).length;
    var score = filled * 1000 + counts.reduce(function(a,b){ return a + b; }, 0);
    // ";" vence empates com "," porque a vírgula também aparece como separador decimal.
    if (filled && score > bestScore) { best = d; bestScore = score; }
  });
  return best;
}
function csvParse(text, delimiter){
  var rows = [], row = [], cell = "", quoted = false;
  for (var i = 0; i < text.length; i++) {
    var ch = text[i];
    if (quoted) {
      if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
      else cell += ch;
    } else if (ch === '"' && cell.trim() === "") { quoted = true; cell = ""; }
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.map(function(r){ return r.map(function(c){ return c.trim(); }); })
    .filter(function(r){ return r.some(function(c){ return c !== ""; }); });
}
function csvParseDate(value){
  var s = String(value || "").trim();
  var iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return qcValidDate(parseInt(iso[1], 10), parseInt(iso[2], 10), parseInt(iso[3], 10));
  var br = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4}|\d{2})(?!\d)/);
  if (!br) return null;
  var year = parseInt(br[3], 10);
  return qcValidDate(year < 100 ? 2000 + year : year, parseInt(br[2], 10), parseInt(br[1], 10));
}
var CSV_AMOUNT_RE = /^\(?\s*[-+]?\s*(R\$|US\$|\$)?\s*[-+]?\s*\d[\d.,\s]*\)?\s*[DC]?$/i;
function csvParseAmount(value){
  var s = String(value || "").trim();
  if (!s || !CSV_AMOUNT_RE.test(s)) return null;
  var negative = /-/.test(s) || /^\(.*\)$/.test(s) || /D$/i.test(s);
  var body = s.replace(/[^0-9.,]/g, "");
  var lastComma = body.lastIndexOf(","), lastDot = body.lastIndexOf(".");
  var decimalAt = -1;
  if (lastComma !== -1 && lastDot !== -1) decimalAt = Math.max(lastComma, lastDot);
  else if (lastComma !== -1) decimalAt = body.length - lastComma - 1 <= 2 ? lastComma : -1;
  else if (lastDot !== -1) decimalAt = body.length - lastDot - 1 <= 2 ? lastDot : -1;
  var whole = (decimalAt === -1 ? body : body.slice(0, decimalAt)).replace(/[.,]/g, "");
  var fraction = decimalAt === -1 ? "" : body.slice(decimalAt + 1);
  var number = parseFloat((whole || "0") + "." + (fraction || "0"));
  if (isNaN(number)) return null;
  return negative ? -number : number;
}

// Descobre as colunas e devolve os lançamentos: { items: [{ date, description, amount }], skipped }
function analyzeCsv(text){
  text = String(text || "").replace(/^﻿/, "");
  var rows = csvParse(text, csvDetectDelimiter(text));
  var cols = { date: -1, amount: -1, credit: -1, debit: -1, desc: [] };
  var headerIndex = -1;

  for (var r = 0; r < Math.min(rows.length, 25) && headerIndex === -1; r++) {
    var found = { date: -1, amount: -1, credit: -1, debit: -1, desc: [] };
    rows[r].forEach(function(cell, index){
      var h = qcNormalize(cell);
      if (!h || csvParseDate(cell) || csvParseAmount(cell) != null) return;
      if (found.date === -1 && /^(data|date|dt\b)/.test(h)) found.date = index;
      else if (/saldo|balance/.test(h)) return;
      else if (found.credit === -1 && /(credito|entrada|credit)/.test(h)) found.credit = index;
      else if (found.debit === -1 && /(debito|saida|debit)/.test(h)) found.debit = index;
      else if (found.amount === -1 && /^(valor|amount|quantia|montante|value)/.test(h)) found.amount = index;
      else if (/(descri|historico|lancamento|estabelecimento|title|memo|detalhe|favorecido)/.test(h)) found.desc.push(index);
    });
    if (found.date !== -1 && (found.amount !== -1 || found.credit !== -1 || found.debit !== -1)) { cols = found; headerIndex = r; }
  }

  var dataRows = headerIndex === -1 ? rows : rows.slice(headerIndex + 1);
  if (headerIndex === -1) {
    // Sem cabeçalho reconhecível: deduz as colunas pelo conteúdo.
    var width = dataRows.reduce(function(m, row){ return Math.max(m, row.length); }, 0);
    var stats = [];
    for (var c = 0; c < width; c++) stats.push({ index: c, dates: 0, amounts: 0, textLength: 0 });
    dataRows.slice(0, 60).forEach(function(row){
      row.forEach(function(cell, index){
        if (csvParseDate(cell)) stats[index].dates++;
        else if (csvParseAmount(cell) != null) stats[index].amounts++;
        else stats[index].textLength += cell.length;
      });
    });
    var byDates = stats.slice().sort(function(a,b){ return b.dates - a.dates; })[0];
    if (byDates && byDates.dates) cols.date = byDates.index;
    var numeric = stats.filter(function(s){ return s.index !== cols.date && s.amounts; });
    var topAmounts = numeric.reduce(function(m, s){ return Math.max(m, s.amounts); }, 0);
    var amountCol = numeric.filter(function(s){ return s.amounts >= topAmounts * 0.8; })[0]; // a primeira; a seguinte costuma ser o saldo
    if (amountCol) cols.amount = amountCol.index;
    var textCol = stats.filter(function(s){ return s.index !== cols.date && s.index !== cols.amount; })
      .sort(function(a,b){ return b.textLength - a.textLength; })[0];
    if (textCol && textCol.textLength) cols.desc = [textCol.index];
  }

  var items = [], skipped = 0;
  if (cols.date === -1 || (cols.amount === -1 && cols.credit === -1 && cols.debit === -1)) return { items: items, skipped: dataRows.length };
  dataRows.forEach(function(row){
    var date = csvParseDate(row[cols.date]);
    var amount = null;
    if (cols.amount !== -1) amount = csvParseAmount(row[cols.amount]);
    if (amount == null || amount === 0) {
      var credit = cols.credit !== -1 ? csvParseAmount(row[cols.credit]) : null;
      var debit = cols.debit !== -1 ? csvParseAmount(row[cols.debit]) : null;
      if (credit) amount = Math.abs(credit);
      else if (debit) amount = -Math.abs(debit);
    }
    if (!date || amount == null || amount === 0) { skipped++; return; }
    var parts = [];
    cols.desc.forEach(function(index){ var part = row[index]; if (part && parts.indexOf(part) === -1) parts.push(part); });
    items.push({ date: date, description: (parts.join(" · ") || "Sem descrição").slice(0, 120), amount: Math.round(amount * 100) / 100 });
  });
  return { items: items.slice(0, CSV_IMPORT_MAX_ROWS), skipped: skipped + Math.max(0, items.length - CSV_IMPORT_MAX_ROWS) };
}

/* ---------------- Prévia ---------------- */
function csvItemType(item){ return (csvImportState.invert ? -item.amount : item.amount) < 0 ? "expense" : "income"; }
function csvDuplicateKey(date, type, amount, description){ return date+"|"+type+"|"+Math.abs(amount).toFixed(2)+"|"+qcNormalize(description); }

// Categoria sugerida: a mesma de uma transação anterior com a mesma descrição (ou as mesmas duas primeiras palavras).
function csvCategoryGuesser(){
  var exact = {}, prefix = {};
  state.finTransactions.slice().sort(function(a,b){ return a.date < b.date ? -1 : 1; }).forEach(function(t){
    if (!activeCats(state.finCategories).some(function(c){ return c.id === t.category; })) return;
    var norm = qcNormalize(t.description).replace(/\s*\(\d+\/\d+\)$/, "");
    exact[norm] = t.category;
    prefix[norm.split(/\s+/).slice(0, 2).join(" ")] = t.category;
  });
  var fallback = (activeCats(state.finCategories).find(function(c){ return c.id === "outros"; }) || defaultFinCategory()).id;
  return function(description){
    var norm = qcNormalize(description);
    return exact[norm] || prefix[norm.split(/\s+/).slice(0, 2).join(" ")] || fallback;
  };
}

function openCsvPreview(fileName, analysis){
  closeAllModals();
  var guess = csvCategoryGuesser();
  csvImportState = {
    fileName: fileName,
    skipped: analysis.skipped,
    // Só valores positivos: provavelmente uma fatura de cartão, em que tudo é gasto.
    invert: analysis.items.every(function(item){ return item.amount > 0; }),
    items: analysis.items.map(function(item){
      return { date: item.date, description: item.description, amount: item.amount, checked: true, category: guess(item.description), duplicate: false };
    })
  };
  markCsvDuplicates(true);
  mountOverlay('<div class="aa-modal-overlay aa-import-overlay" data-action="close-csv-import"><div class="aa-modal aa-import-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="Importar extrato"></div></div>');
  renderCsvPreview();
}
function markCsvDuplicates(uncheck){
  var existing = {};
  state.finTransactions.forEach(function(t){ existing[csvDuplicateKey(t.date, t.type, t.amount, t.description)] = true; });
  csvImportState.items.forEach(function(item){
    item.duplicate = !!existing[csvDuplicateKey(item.date, csvItemType(item), item.amount, item.description)];
    if (uncheck && item.duplicate) item.checked = false;
  });
}
function renderCsvPreview(){
  var modal = document.querySelector(".aa-import-modal");
  if (!modal || !csvImportState) return;
  var s = csvImportState;
  var list = modal.querySelector(".aa-import-list");
  var scrollTop = list ? list.scrollTop : 0;
  var categories = categoriesAlpha(activeCats(state.finCategories));
  var selected = s.items.filter(function(item){ return item.checked; });
  var total = selected.reduce(function(sum, item){ return sum + (csvItemType(item) === "income" ? 1 : -1) * Math.abs(item.amount); }, 0);
  var rows = s.items.map(function(item, index){
    var type = csvItemType(item);
    var options = categories.map(function(c){ return '<option value="'+c.id+'"'+(c.id === item.category ? " selected" : "")+'>'+escapeHtml(c.name)+'</option>'; }).join("");
    return '<tr class="aa-import-row'+(item.checked ? "" : " off")+'">' +
      '<td class="aa-import-check"><input type="checkbox" class="aa-import-check-input" data-index="'+index+'"'+(item.checked ? " checked" : "")+' aria-label="Importar '+escapeHtml(item.description)+'"></td>' +
      '<td class="aa-fin-date">'+formatDayMonth(item.date)+'.'+item.date.slice(2, 4)+'</td>' +
      '<td class="aa-import-desc"><span class="aa-cat-name">'+escapeHtml(item.description)+'</span>'+(item.duplicate ? '<span class="aa-import-dup">já existe</span>' : '')+'</td>' +
      '<td class="aa-import-cat"><select class="aa-import-cat-select" data-index="'+index+'" aria-label="Categoria">'+options+'</select></td>' +
      '<td class="aa-fin-amount '+type+'">'+(type === "income" ? "+" : "−")+formatAmount(Math.abs(item.amount))+'</td>' +
    '</tr>';
  }).join("");
  var duplicates = s.items.filter(function(item){ return item.duplicate; }).length;
  modal.innerHTML =
    '<h3>Importar extrato<button type="button" class="aa-modal-close" data-action="close-csv-import" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
    '<p class="aa-import-summary"><strong>'+escapeHtml(s.fileName)+'</strong> · '+s.items.length+(s.items.length === 1 ? " lançamento encontrado" : " lançamentos encontrados") +
      (s.skipped ? ' · '+s.skipped+(s.skipped === 1 ? " linha ignorada" : " linhas ignoradas") : '') +
      (duplicates ? ' · '+duplicates+(duplicates === 1 ? " já existe" : " já existem")+' na agenda' : '')+'</p>' +
    '<div class="aa-field"><label class="aa-switch-row" for="csv-invert"><span class="aa-installment-copy"><strong>Inverter sinais</strong><small>Ligue se os gastos vieram como valores positivos (fatura de cartão)</small></span>' +
      '<span class="aa-switch"><input type="checkbox" id="csv-invert"'+(s.invert ? " checked" : "")+'><span class="aa-switch-track"><span class="aa-switch-thumb"></span></span></span></label></div>' +
    '<div class="aa-import-list"><table class="aa-table aa-import-table">' +
      '<thead><tr class="aa-mono"><th class="aa-import-check"><span class="aa-sr-only">Importar</span></th><th class="aa-fin-date">Data</th><th>Descrição</th><th class="aa-import-cat">Categoria</th><th class="aa-fin-amount">Valor (R$)</th></tr></thead>' +
      '<tbody>'+rows+'</tbody></table></div>' +
    '<div class="aa-modal-actions">' +
      '<button type="button" class="aa-text-btn aa-mono" data-action="csv-toggle-all">'+(selected.length ? "Desmarcar todas" : "Marcar todas")+'</button>' +
      '<span class="aa-import-total">'+(selected.length ? formatSignedAmount(total) : "")+'</span>' +
      '<button type="button" class="aa-save-btn" data-action="csv-import-confirm"'+(selected.length ? "" : " disabled")+'>Importar '+selected.length+'</button>' +
    '</div>';
  var newList = modal.querySelector(".aa-import-list");
  if (newList) newList.scrollTop = scrollTop;
}
function closeCsvImport(){
  csvImportState = null;
  removeOverlay("aa-import-overlay");
}
function confirmCsvImport(){
  if (!csvImportState) return;
  var batchId = makeId();
  var created = csvImportState.items.filter(function(item){ return item.checked; }).map(function(item){
    return {
      id: makeId(), description: item.description, amount: Math.abs(item.amount), type: csvItemType(item),
      category: item.category, date: item.date,
      installmentGroupId: null, installmentIndex: null, installmentTotal: null, importBatchId: batchId
    };
  });
  if (!created.length) return;
  state.finTransactions = state.finTransactions.concat(created);
  saveFinTransactions();
  closeCsvImport();
  // Mostra o mês do lançamento mais recente importado.
  var latest = created.reduce(function(max, t){ return t.date > max ? t.date : max; }, created[0].date);
  var d = fromISO(latest);
  state.finMonth = { y: d.getFullYear(), m: d.getMonth() };
  renderContent();
  showToast(created.length + (created.length === 1 ? " transação importada" : " transações importadas"), { label: "Desfazer", run: function(){
    if (!loaded) return;
    state.finTransactions = state.finTransactions.filter(function(t){ return t.importBatchId !== batchId; });
    saveFinTransactions();
    renderContent();
  }});
}

function readCsvFile(file){
  var reader = new FileReader();
  reader.onload = function(){
    if (!loaded) return;
    var bytes = new Uint8Array(reader.result);
    var text = new TextDecoder("utf-8").decode(bytes);
    // Extratos de bancos brasileiros muitas vezes vêm em Latin-1: acentos viram "�" em UTF-8.
    if (text.indexOf("�") !== -1) { try { text = new TextDecoder("windows-1252").decode(bytes); } catch(e){} }
    var analysis = analyzeCsv(text);
    if (!analysis.items.length) { showToast("Não encontrei lançamentos nesse arquivo. Ele precisa ter colunas de data e de valor."); return; }
    openCsvPreview(file.name, analysis);
  };
  reader.onerror = function(){ showToast("Não foi possível ler o arquivo."); };
  reader.readAsArrayBuffer(file);
}

/* ---------------- Eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "open-csv-import") {
    var input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.txt,.tsv,text/csv,text/plain";
    input.addEventListener("change", function(){ if (input.files && input.files[0]) readCsvFile(input.files[0]); });
    input.click();
  } else if (action === "close-csv-import") closeCsvImport();
  else if (action === "csv-import-confirm") confirmCsvImport();
  else if (action === "csv-toggle-all" && csvImportState) {
    var anyChecked = csvImportState.items.some(function(item){ return item.checked; });
    csvImportState.items.forEach(function(item){ item.checked = !anyChecked; });
    renderCsvPreview();
  }
});
document.addEventListener("change", function(e){
  if (!csvImportState || !e.target.classList) return;
  var index = parseInt(e.target.getAttribute("data-index"), 10);
  if (e.target.classList.contains("aa-import-check-input")) { csvImportState.items[index].checked = e.target.checked; renderCsvPreview(); }
  else if (e.target.classList.contains("aa-import-cat-select")) csvImportState.items[index].category = e.target.value;
  else if (e.target.id === "csv-invert") { csvImportState.invert = e.target.checked; markCsvDuplicates(false); renderCsvPreview(); }
});
document.addEventListener("keydown", function(e){
  if (e.key === "Escape" && csvImportState) closeCsvImport();
});
