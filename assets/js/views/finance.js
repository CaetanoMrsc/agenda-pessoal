/* Finance view */

// "1.288,75" (sem o prefixo R$; o contexto já indica a moeda)
function formatAmount(n){ return formatBRL(n).replace("R$ ", ""); }
function formatSignedAmount(n){
  if (Math.abs(n) < 0.005) return "0,00";
  return (n < 0 ? "−" : "+") + formatAmount(Math.abs(n));
}
function monthPrefix(y, m){
  var d = new Date(y, m, 1);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1);
}
function monthTransactions(y, m){
  var prefix = monthPrefix(y, m);
  return state.finTransactions.filter(function(t){ return t.date && t.date.indexOf(prefix) === 0; });
}
function sumByType(list, type){
  return list.filter(function(t){ return t.type === type; }).reduce(function(s,t){ return s + t.amount; }, 0);
}
// Saldo acumulado de tudo o que veio antes do mês: é o que "sobra" e passa adiante.
// Saldo que entra no mês: a sobra dos meses anteriores, mês a mês. Um mês que fecha
// negativo não passa dívida adiante: o mês seguinte começa do zero.
function balanceBefore(y, m){
  var cutoff = monthPrefix(y, m);
  var netByMonth = {};
  state.finTransactions.forEach(function(t){
    if (!t.date) return;
    var key = t.date.slice(0, 7);
    if (key < cutoff) netByMonth[key] = (netByMonth[key] || 0) + (t.type === "income" ? t.amount : -t.amount);
  });
  return Object.keys(netByMonth).sort().reduce(function(carry, key){ return Math.max(0, carry + netByMonth[key]); }, 0);
}
// Saldo no fim do mês (pode ser negativo; só não passa para o seguinte).
function balanceAtEnd(y, m){
  var key = monthPrefix(y, m);
  return state.finTransactions.reduce(function(sum, t){
    return t.date && t.date.slice(0, 7) === key ? sum + (t.type === "income" ? t.amount : -t.amount) : sum;
  }, balanceBefore(y, m));
}
function getFinMonthTransactions(){
  return monthTransactions(state.finMonth.y, state.finMonth.m);
}

function finRowHTML(t){
  var cat = finCatById(t.category);
  var desc = escapeHtml(t.description);
  return (
    '<tr class="aa-fin-row">' +
      '<td class="aa-fin-date">'+formatDayMonth(t.date)+'</td>' +
      '<td class="aa-fin-desc"><button type="button" class="aa-cell-link" data-action="edit-fin" data-id="'+t.id+'">'+desc+'</button></td>' +
      '<td class="aa-fin-cat"><span class="aa-cat-tag" title="'+escapeHtml(cat.name)+'"><span class="aa-cat-tick" style="background:'+uiColor(cat.color)+'"></span><span class="aa-cat-name">'+escapeHtml(cat.name)+'</span></span></td>' +
      '<td class="aa-fin-amount '+t.type+'">'+(t.type === "income" ? "+" : "−")+formatAmount(t.amount)+'</td>' +
      '<td class="aa-fin-actions"><button type="button" class="aa-del-btn" data-action="delete-fin" data-id="'+t.id+'" aria-label="Excluir '+desc+'">'+ICONS.trash+'</button></td>' +
    '</tr>'
  );
}

/* Saldo acumulado no fim de cada um dos últimos 6 meses: negativo à esquerda do eixo, positivo à direita. */
function balanceHistoryHTML(){
  var base = fromISO(today);
  var data = [];
  for (var i = 5; i >= 0; i--) {
    var d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    data.push({ label: MONTHS[d.getMonth()].slice(0,3).toLowerCase(), year: d.getFullYear(), balance: balanceAtEnd(d.getFullYear(), d.getMonth()) });
  }
  var maxAbs = data.reduce(function(mx,d){ return Math.max(mx, Math.abs(d.balance)); }, 0);
  return '<div class="aa-balance" role="list">' + data.map(function(d){
    var zero = Math.abs(d.balance) < 0.005;
    var pct = (!zero && maxAbs > 0) ? Math.max(2, Math.round(Math.abs(d.balance) / maxAbs * 100)) : 0;
    var value = zero ? "—" : formatSignedAmount(d.balance);
    return (
      '<div class="aa-balance-row" role="listitem" aria-label="'+d.label+' '+d.year+': '+(zero ? "sem movimento" : value)+'">' +
        '<span class="aa-mono aa-balance-label" aria-hidden="true">'+d.label+'</span>' +
        '<span class="aa-balance-neg" aria-hidden="true"><span style="width:'+(d.balance < 0 ? pct : 0)+'%"></span></span>' +
        '<span class="aa-balance-pos" aria-hidden="true"><span style="width:'+(d.balance > 0 ? pct : 0)+'%"></span></span>' +
        '<span class="aa-balance-value'+(zero ? " zero" : d.balance < 0 ? " negative" : "")+'" aria-hidden="true">'+value+'</span>' +
      '</div>'
    );
  }).join("") + '</div>';
}

function financeHTML(){
  var y = state.finMonth.y, m = state.finMonth.m;
  var monthTx = getFinMonthTransactions();
  var incomeTx = monthTx.filter(function(t){ return t.type === "income"; });
  var expenseTx = monthTx.filter(function(t){ return t.type === "expense"; });
  var income = sumByType(monthTx, "income");
  var expense = sumByType(monthTx, "expense");
  var balance = income - expense;
  var carry = balanceBefore(y, m);
  var finalBalance = carry + balance;
  var previousMonth = MONTHS[(m + 11) % 12].toLowerCase();

  var spentByCat = {};
  // Agrupa pela categoria resolvida: transações de uma categoria que não existe mais
  // caem na categoria padrão, em vez de virar uma linha repetida.
  expenseTx.forEach(function(t){ var catId = finCatById(t.category).id; spentByCat[catId] = (spentByCat[catId] || 0) + t.amount; });
  var catIds = Object.keys(spentByCat).sort(function(a,b){ return spentByCat[b] - spentByCat[a]; });
  var maxSpend = catIds.reduce(function(mx,id){ return Math.max(mx, spentByCat[id], finCatById(id).budget || 0); }, 0);
  var topCat = catIds.length ? finCatById(catIds[0]) : null;

  var kpis =
    kpiHTML("Saldo anterior", formatSignedAmount(carry), carry < 0.005 ? "nada veio de "+previousMonth : "sobra de "+previousMonth) +
    kpiHTML("Entradas", formatAmount(income), incomeTx.length + (incomeTx.length === 1 ? " lançamento" : " lançamentos"), { tone: "gain" }) +
    kpiHTML("Saídas", formatAmount(expense), expenseTx.length + (expenseTx.length === 1 ? " lançamento" : " lançamentos")) +
    kpiHTML("Saldo final", formatSignedAmount(finalBalance), finalBalance < -0.005 ? "o mês seguinte começa do zero" : "resultado do mês "+formatSignedAmount(balance), { tone: finalBalance < -0.005 ? "late" : "" });

  var barsHTML = catIds.length ? catIds.map(function(catId){
    var cat = finCatById(catId);
    var spent = spentByCat[catId];
    var pct = maxSpend > 0 ? Math.max(1, Math.round((spent / maxSpend) * 100)) : 0;
    var overBudget = cat.budget != null && spent > cat.budget;
    var share = expense > 0 ? Math.round(spent / expense * 100) : 0;
    return (
      '<button type="button" class="aa-spend-row'+(overBudget ? " over" : "")+'" data-action="edit-budget" data-id="'+cat.id+'" title="Definir orçamento de '+escapeHtml(cat.name)+'">' +
        '<span class="aa-spend-head">' +
          '<span class="aa-spend-name">'+escapeHtml(cat.name)+'</span>' +
          '<span class="aa-spend-value"><span class="aa-muted">'+share+'%</span>'+formatAmount(spent)+(cat.budget != null ? '<span class="aa-muted"> / '+formatAmount(cat.budget)+'</span>' : '')+'</span>' +
        '</span>' +
        '<span class="aa-spend-track"><span style="width:'+pct+'%;background:'+(overBudget ? "var(--late)" : uiColor(cat.color))+'"></span></span>' +
      '</button>'
    );
  }).join("") : '<div class="aa-empty">Nenhum gasto registrado nesse mês.</div>';

  var typeFilter = [["all","Todas"],["expense","Saídas"],["income","Entradas"]].map(function(o){
    var active = state.finFilter.type === o[0];
    return '<button type="button" class="aa-seg-btn'+(active ? " active" : "")+'" data-action="filter-fin-type" data-value="'+o[0]+'" aria-pressed="'+active+'">'+o[1]+'</button>';
  }).join("");
  var catOptions = '<option value="all">Todas as categorias</option>' + categoriesAlpha(pickableCats(state.finCategories, state.finFilter.cat)).map(function(c){
    return '<option value="'+c.id+'"'+(state.finFilter.cat === c.id ? " selected" : "")+'>'+escapeHtml(c.name)+'</option>';
  }).join("");

  var listTx = monthTx
    .filter(function(t){ return state.finFilter.type === "all" || t.type === state.finFilter.type; })
    .filter(function(t){ return state.finFilter.cat === "all" || t.category === state.finFilter.cat; })
    .sort(function(a,b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  // O saldo que veio do mês anterior aparece como primeira linha do mês (sem filtros).
  var carryRow = (state.finFilter.type === "all" && state.finFilter.cat === "all" && Math.abs(carry) >= 0.005)
    ? '<tr class="aa-fin-carry"><td class="aa-fin-date">01.'+pad(m + 1)+'</td><td class="aa-fin-desc">Saldo de '+previousMonth+'</td><td class="aa-fin-cat"></td>' +
      '<td class="aa-fin-amount">'+formatSignedAmount(carry)+'</td><td class="aa-fin-actions"></td></tr>'
    : '';
  var rows = (listTx.length
    ? listTx.map(finRowHTML).join("")
    : (carryRow ? '' : '<tr><td colspan="5" class="aa-empty">Nenhuma transação aqui.</td></tr>')) + carryRow;

  var isCurrentMonth = monthPrefix(y, m) === today.slice(0, 7);

  return (
    '<div class="aa-view-head">' +
      '<h2 class="aa-view-title">'+MONTHS[m]+' '+y+'</h2>' +
      '<div class="aa-segmented">' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="prev-fin-month" aria-label="Mês anterior">'+ICONS.left+'</button>' +
        '<button type="button" class="aa-seg-btn" data-action="this-fin-month"'+(isCurrentMonth ? " disabled" : "")+'>Este mês</button>' +
        '<button type="button" class="aa-seg-btn aa-seg-icon" data-action="next-fin-month" aria-label="Próximo mês">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-kpis">' + kpis + '</div>' +
    '<div class="aa-columns">' +
      '<section class="aa-col aa-col-wide" aria-labelledby="fin-tx-h">' +
        '<div class="aa-col-head aa-col-head-tools">' +
          '<h2 class="aa-mono" id="fin-tx-h">Transações · '+listTx.length+'</h2>' +
          '<div class="aa-segmented" role="group" aria-label="Tipo">'+typeFilter+'</div>' +
          '<select id="fin-cat-filter" class="aa-select" aria-label="Filtrar por categoria">'+catOptions+'</select>' +
          '<button type="button" class="aa-text-btn aa-mono" data-action="open-csv-import" title="Importar o extrato do banco (arquivo CSV)">Importar CSV</button>' +
        '</div>' +
        '<div class="aa-table-wrap">' +
          '<table class="aa-table">' +
            '<thead><tr class="aa-mono">' +
              '<th scope="col" class="aa-fin-date">Data</th>' +
              '<th scope="col">Descrição</th>' +
              '<th scope="col" class="aa-fin-cat">Categoria</th>' +
              '<th scope="col" class="aa-fin-amount">Valor (R$)</th>' +
              '<th scope="col" class="aa-fin-actions"><span class="aa-sr-only">Ações</span></th>' +
            '</tr></thead>' +
            '<tbody>'+rows+'</tbody>' +
            '<tfoot><tr>' +
              '<th scope="row" colspan="2" class="aa-mono">Resultado do mês</th>' +
              '<td class="aa-fin-cat"></td>' +
              '<td class="aa-fin-amount">'+formatSignedAmount(balance)+'</td>' +
              '<td></td>' +
            '</tr><tr>' +
              '<th scope="row" colspan="2" class="aa-mono">Saldo final</th>' +
              '<td class="aa-fin-cat"></td>' +
              '<td class="aa-fin-amount aa-fin-total">'+formatSignedAmount(finalBalance)+'</td>' +
              '<td></td>' +
            '</tr></tfoot>' +
          '</table>' +
        '</div>' +
      '</section>' +
      '<div class="aa-col aa-col-side">' +
        '<section aria-labelledby="fin-cat-h">' +
          columnHeadHTML("fin-cat-h", "Saídas por categoria", '<button type="button" class="aa-text-btn aa-mono" data-action="open-cat-manager" data-kind="fin">Categorias</button>') +
          '<div class="aa-spend">'+barsHTML+'</div>' +
          (catIds.length ? '<p class="aa-hint">Clique numa categoria para definir o orçamento.</p>' : '') +
        '</section>' +
        '<section class="aa-col-block" aria-labelledby="fin-hist-h">' +
          columnHeadHTML("fin-hist-h", "Saldo · 6 meses") +
          balanceHistoryHTML() +
        '</section>' +
      '</div>' +
    '</div>'
  );
}
