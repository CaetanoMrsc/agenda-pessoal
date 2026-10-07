/* Finance view */

function getFinMonthTransactions(){
  var prefix = state.finMonth.y + "-" + pad(state.finMonth.m + 1);
  return state.finTransactions.filter(function(t){ return t.date && t.date.indexOf(prefix) === 0; });
}

function finRowHTML(t){
  var cat = finCatById(t.category);
  var sign = t.type === "income" ? "+ " : "− ";
  return (
    '<div class="aa-task-row">' +
      '<span class="aa-dot" style="background:'+cat.color+'"></span>' +
      '<span class="aa-task-title" data-action="edit-fin" data-id="'+t.id+'">'+escapeHtml(t.description)+'</span>' +
      '<span class="aa-cat-chip" style="background:'+cat.color+'">'+escapeHtml(cat.name)+'</span>' +
      '<span class="aa-date-badge">'+formatShortDate(t.date)+'</span>' +
      '<span class="aa-fin-amount '+t.type+'">'+sign+formatBRL(t.amount)+'</span>' +
      '<button class="aa-del-btn" data-action="delete-fin" data-id="'+t.id+'">'+ICONS.trash+'</button>' +
    '</div>'
  );
}

function balanceHistoryHTML(){
  var baseD = new Date();
  var months = [];
  for (var i = 5; i >= 0; i--) months.push(new Date(baseD.getFullYear(), baseD.getMonth() - i, 1));
  var data = months.map(function(d){
    var prefix = d.getFullYear() + "-" + pad(d.getMonth()+1);
    var tx = state.finTransactions.filter(function(t){ return t.date && t.date.indexOf(prefix) === 0; });
    var inc = tx.filter(function(t){ return t.type === "income"; }).reduce(function(s,t){ return s+t.amount; }, 0);
    var exp = tx.filter(function(t){ return t.type === "expense"; }).reduce(function(s,t){ return s+t.amount; }, 0);
    return { label: MONTHS[d.getMonth()].slice(0,3)+" "+d.getFullYear(), balance: inc - exp };
  });
  var maxAbs = data.reduce(function(mx,d){ return Math.max(mx, Math.abs(d.balance)); }, 0);
  return data.map(function(d){
    var pct = maxAbs > 0 ? Math.max(3, Math.round((Math.abs(d.balance)/maxAbs)*100)) : 0;
    var positive = d.balance >= 0;
    return (
      '<div class="aa-bar-row">' +
        '<div class="aa-bar-label">'+d.label+'</div>' +
        '<div class="aa-bar-track"><div class="aa-bar-fill" style="width:'+pct+'%;background:'+(positive ? "var(--success)" : "var(--danger)")+'"></div></div>' +
        '<div class="aa-bar-value">'+(positive?"+ ":"− ")+formatBRL(Math.abs(d.balance))+'</div>' +
      '</div>'
    );
  }).join("");
}

/* ---------------- Notas soltas ---------------- */
function financeHTML(){
  var y = state.finMonth.y, m = state.finMonth.m;
  var monthTx = getFinMonthTransactions();
  var income = monthTx.filter(function(t){ return t.type === "income"; }).reduce(function(s,t){ return s + t.amount; }, 0);
  var expense = monthTx.filter(function(t){ return t.type === "expense"; }).reduce(function(s,t){ return s + t.amount; }, 0);
  var balance = income - expense;

  var spentByCat = {};
  monthTx.filter(function(t){ return t.type === "expense"; }).forEach(function(t){
    spentByCat[t.category] = (spentByCat[t.category] || 0) + t.amount;
  });
  var catIds = Object.keys(spentByCat).sort(function(a,b){ return spentByCat[b] - spentByCat[a]; });
  var maxSpend = catIds.reduce(function(mx,id){ return Math.max(mx, spentByCat[id], finCatById(id).budget || 0); }, 0);

  var barsHTML = catIds.length ? catIds.map(function(catId){
    var cat = finCatById(catId);
    var spent = spentByCat[catId];
    var pct = maxSpend > 0 ? Math.max(3, Math.round((spent / maxSpend) * 100)) : 0;
    var overBudget = cat.budget != null && spent > cat.budget;
    var budgetText = cat.budget != null ? (' / '+formatBRL(cat.budget)) : " · defina um orçamento";
    return (
      '<div class="aa-bar-row" data-action="edit-budget" data-id="'+cat.id+'" title="Clique para definir o orçamento">' +
        '<div class="aa-bar-label"><span class="aa-dot" style="background:'+cat.color+'"></span>'+escapeHtml(cat.name)+'</div>' +
        '<div class="aa-bar-track"><div class="aa-bar-fill" style="width:'+pct+'%;background:'+(overBudget ? "var(--danger)" : cat.color)+'"></div></div>' +
        '<div class="aa-bar-value">'+formatBRL(spent)+budgetText+'</div>' +
      '</div>'
    );
  }).join("") : '<div class="empty">Nenhum gasto registrado nesse mês.</div>';

  var filters =
    finFilterChip("all","Todas","filter-fin-type", state.finFilter.type === "all") +
    finFilterChip("expense","Saídas","filter-fin-type", state.finFilter.type === "expense") +
    finFilterChip("income","Entradas","filter-fin-type", state.finFilter.type === "income") +
    '<span class="aa-filter-sep"></span>' +
    finFilterChip("all","Todas categorias","filter-fin-cat", state.finFilter.cat === "all");
  filters += categoriesAlpha(state.finCategories).map(function(c){
    var active = state.finFilter.cat === c.id;
    var style = active ? ' style="background:'+c.color+';border-color:'+c.color+';color:#fff"' : "";
    return '<button class="aa-filter-chip '+(active?"active":"")+'"'+style+' data-action="filter-fin-cat" data-value="'+c.id+'">'+escapeHtml(c.name)+'</button>';
  }).join("");

  var listTx = monthTx
    .filter(function(t){ return state.finFilter.type === "all" || t.type === state.finFilter.type; })
    .filter(function(t){ return state.finFilter.cat === "all" || t.category === state.finFilter.cat; })
    .sort(function(a,b){ return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  var rows = listTx.length ? listTx.map(finRowHTML).join("") : '<div class="empty" style="padding:16px 0">Nenhuma transação aqui.</div>';

  return (
    '<div class="aa-cal-header">' +
      '<h2>'+MONTHS[m].toLowerCase()+' '+y+'</h2>' +
      '<div class="aa-cal-nav">' +
        '<button data-action="prev-fin-month">'+ICONS.left+'</button>' +
        '<button data-action="next-fin-month">'+ICONS.right+'</button>' +
      '</div>' +
    '</div>' +
    '<div class="aa-stats-row">' +
      statCard(formatBRL(income), "entradas") +
      statCard(formatBRL(expense), "saídas") +
      statCard(formatBRL(balance), "saldo") +
    '</div>' +
    '<div class="aa-panel" style="margin-bottom:18px">' +
      '<h2>Saldo nos últimos 6 meses</h2>' +
      balanceHistoryHTML() +
    '</div>' +
    '<div class="aa-panel" style="margin-bottom:18px">' +
      '<h2>Gastos por categoria <span style="font-weight:400;color:var(--text-muted);font-size:11.5px">(clique numa barra para definir orçamento)</span></h2>' +
      barsHTML +
    '</div>' +
    '<div class="aa-filters">'+filters+'<button type="button" class="aa-catmgr-link" data-action="open-cat-manager" data-kind="fin" style="margin-left:auto">Gerenciar categorias</button></div>' +
    '<div class="aa-task-list">'+rows+'</div>'
  );
}
function finFilterChip(value, label, action, active){
  return '<button class="aa-filter-chip '+(active?"active":"")+'" data-action="'+action+'" data-value="'+value+'">'+label+'</button>';
}

