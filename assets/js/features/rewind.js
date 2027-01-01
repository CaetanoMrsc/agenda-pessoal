/* Rewind: a retrospectiva de um mês ou de um ano em telas cheias, que passam
   sozinhas ou com toque, setas do teclado e botões.

   O período é uma chave: "2026-12" (mês) ou "2026" (ano). Nada é gravado: tudo é
   calculado na hora com o que já existe (tarefas, sessões de foco, treinos,
   hábitos, finanças e jogos dos Broncos), e só entram as telas que têm o que contar.
   O período fica pronto no último dia dele; o aviso no Painel aparece até o dia 7
   do mês seguinte (até o fim de janeiro, para o ano), ou até ser aberto ou
   dispensado neste aparelho. */

var REWIND_SEEN_KEYS = { month: "agenda-device-rewind-seen", year: "agenda-device-rewind-seen-year" }; // último aberto ou dispensado
var REWIND_NOTICE_DAYS = 7;
var REWIND_LIST_MONTHS = 12;
var REWIND_LIST_YEARS = 3;
var REWIND_TONES = ["orange", "navy", "light"];
var REWIND_HOLD_MS = 350; // toque mais longo que isso só segura a tela, não avança
var rewindState = null;   // { slides, index, paused, title, key, pressedAt }

/* ---------------- Períodos ---------------- */
function rewindIsYear(key){ return key.length === 4; }
function rewindShift(key, n){
  if (rewindIsYear(key)) return String(Number(key) + n);
  return monthPrefix(Number(key.slice(0, 4)), Number(key.slice(5)) - 1 + n);
}
// Mais recentes que já podem ser vistos: o atual no último dia dele, senão o anterior.
function rewindReadyMonth(){
  var current = today.slice(0, 7);
  return addDaysToISO(today, 1).slice(0, 7) !== current ? current : rewindShift(current, -1);
}
function rewindReadyYear(){ return rewindReadyMonth().slice(5) === "12" ? rewindReadyMonth().slice(0, 4) : String(Number(today.slice(0, 4)) - 1); }
function rewindName(key){ return rewindIsYear(key) ? key : MONTHS[Number(key.slice(5)) - 1].toLowerCase(); }

/* ---------------- Dados ---------------- */
function rewindIn(iso, key){ return !!iso && iso.slice(0, key.length) === key; }
// Tarefas antigas não têm `doneAt`: para elas vale a data marcada.
function rewindDoneDate(task){ return task.done ? task.doneAt || task.date || "" : ""; }
function rewindDoneTasks(key){ return state.tasks.filter(function(t){ return rewindIn(rewindDoneDate(t), key); }); }
function rewindSessions(key){ return state.focusSessions.filter(function(s){ return rewindIn(s.date, key); }); }
/* `times`: dias marcados no período. `done` de `total`: quanto da meta foi cumprido,
   somando as metas de cada dia, semana ou mês. Conta a partir da primeira marcação
   de todas (antes disso o hábito não existia) e deixa de fora o que ainda não acabou.
   Uma semana é do mês em que cai a quinta-feira dela. */
function rewindHabit(habit, key){
  if (!habit.days.length) return null;
  var counts = habitCounts(habit), goal = habit.goal;
  var first = habitPeriod(habit.freq, habit.days.slice().sort()[0]);
  var period = habitPeriod(habit.freq, rewindIsYear(key) ? key + "-01-01" : key + "-01");
  var marked = habit.days.filter(function(d, i){ return rewindIn(d, key) && habit.days.indexOf(d) === i; });
  var result = { habit: habit, times: marked.length, done: 0, total: 0, best: 0, byMonth: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] };
  marked.forEach(function(d){ result.byMonth[Number(d.slice(5, 7)) - 1]++; });
  var run = 0;
  while (true) {
    var owner = habit.freq === "weekly" ? addDaysToISO(period, 3) : period;
    if (owner.slice(0, key.length) > key) break;
    var next = shiftHabitPeriod(habit.freq, period, 1);
    var count = counts[period] || 0;
    if (rewindIn(owner, key) && period >= first && (count >= goal || next <= today)) {
      result.total += goal;
      result.done += Math.min(count, goal);
      run = count >= goal ? run + 1 : 0;
      if (run > result.best) result.best = run;
    }
    period = next;
  }
  return result;
}
// Soma por chave e devolve [{ name, value }] do maior para o menor.
function rewindRank(list, nameOf, valueOf){
  var sums = {};
  list.forEach(function(item){ var name = nameOf(item); sums["_" + name] = (sums["_" + name] || 0) + valueOf(item); });
  return Object.keys(sums).map(function(k){ return { name: k.slice(1), value: sums[k] }; })
    .sort(function(a, b){ return b.value - a.value || a.name.localeCompare(b.name, "pt-BR"); });
}
// Soma por dia do mês ou, no ano, por mês.
function rewindSeries(list, dateOf, valueOf, key){
  var year = rewindIsYear(key), series = [];
  var size = year ? 12 : new Date(Number(key.slice(0, 4)), Number(key.slice(5)), 0).getDate();
  for (var i = 0; i < size; i++) series.push(0);
  list.forEach(function(item){ series[Number(year ? dateOf(item).slice(5, 7) : dateOf(item).slice(8, 10)) - 1] += valueOf(item); });
  return series;
}
function rewindOne(){ return 1; }
function rewindKm(list){ return Math.round(list.reduce(function(sum, w){ return sum + (w.distance || 0); }, 0) * 100) / 100; }
function rewindPeak(series){ return series.indexOf(Math.max.apply(null, series)); }
function rewindData(key){
  var tasks = rewindDoneTasks(key), sessions = rewindSessions(key);
  var transactions = state.finTransactions.filter(function(t){ return rewindIn(t.date, key); });
  var spent = transactions.filter(function(t){ return t.type === "expense"; });
  var workouts = state.workouts.filter(function(w){ return rewindIn(w.date, key); });
  return {
    key: key,
    tasks: tasks.length,
    tasksBefore: rewindDoneTasks(rewindShift(key, -1)).length,
    tasksOpen: state.tasks.filter(function(t){ return !t.done && rewindIn(t.date, key); }).length,
    tasksSeries: rewindSeries(tasks, rewindDoneDate, rewindOne, key),
    busiestDay: rewindRank(tasks, rewindDoneDate, rewindOne)[0],
    weekdays: rewindRank(tasks, function(t){ return fromISO(rewindDoneDate(t)).getDay(); }, rewindOne),
    categories: rewindRank(tasks, function(t){ return catById(t.category).name; }, rewindOne),
    focus: focusTotal(sessions),
    focusBefore: focusTotal(rewindSessions(rewindShift(key, -1))),
    sessions: sessions.length,
    focusSeries: rewindSeries(sessions, function(s){ return s.date; }, function(s){ return s.minutes; }, key),
    focusCategories: focusByCategory(sessions).filter(function(g){ return g.id !== "__none"; }),
    habits: state.habits.map(function(h){ return rewindHabit(h, key); }).filter(function(r){ return r && (rewindIsYear(key) ? r.times : r.done); })
      .sort(rewindIsYear(key)
        ? function(a, b){ return b.times - a.times; }
        // No mês, um hábito mensal de uma vez é sempre 1/1: fica depois dos outros.
        : function(a, b){ return rewindOnce(a) - rewindOnce(b) || b.done / b.total - a.done / a.total || b.done - a.done; }),
    workouts: workouts.length,
    km: rewindKm(workouts),
    kmBefore: rewindKm(state.workouts.filter(function(w){ return rewindIn(w.date, rewindShift(key, -1)); })),
    workoutSeconds: workouts.reduce(function(sum, w){ return sum + (w.duration || 0); }, 0),
    kmSeries: rewindSeries(workouts, function(w){ return w.date; }, function(w){ return w.distance || 0; }, key),
    longest: workouts.reduce(function(best, w){ return w.distance && (!best || w.distance > best.distance) ? w : best; }, null),
    // Corridas de 1 km ou mais: numa distância menor o ritmo não diz muito.
    fastest: workouts.filter(function(w){ return coachIsRun(w) && w.distance >= 1 && trvPaceOf(w); }).reduce(function(best, w){ return !best || trvPaceOf(w) < trvPaceOf(best) ? w : best; }, null),
    spent: sumByType(spent, "expense"),
    earned: sumByType(transactions, "income"),
    spentCategories: rewindRank(spent, function(t){ return finCatById(t.category).name; }, function(t){ return t.amount; }),
    games: nflGamesBetween(rewindIsYear(key) ? key + "-01-01" : key + "-01", rewindIsYear(key) ? key + "-12-31" : key + "-31")
      .filter(function(g){ return g.state === "post" && nflOutcome(g); })
  };
}
// Os jogos sozinhos não fazem um rewind: precisa ter algo seu no período.
function rewindHasData(d){ return !!(d.tasks || d.focus || d.workouts || d.habits.length || d.spent || d.earned); }

/* ---------------- Telas ---------------- */
function rewindDayName(iso, withMonth){
  var d = fromISO(iso);
  return WEEKDAY_LONG[d.getDay()].replace("-feira", "") + ", " + d.getDate() + (withMonth ? " de " + MONTHS[d.getMonth()].toLowerCase() : "");
}
function rewindCompare(now, before, format, name){
  if (!before) return "";
  if (now === before) return "O mesmo que em " + name + ".";
  return format(Math.abs(now - before)) + (now > before ? " a mais" : " a menos") + " que em " + name + ".";
}
function rewindBars(items, full){ // [{ name, value, text }]; full: valor da barra cheia
  var max = full || Math.max.apply(null, items.map(function(i){ return i.value; }));
  return '<div class="aa-rw-bars">' + items.map(function(item){
    return '<div class="aa-rw-bar"><span class="aa-rw-bar-head"><span class="aa-cat-name">'+escapeHtml(item.name)+'</span><span>'+item.text+'</span></span>' +
      '<span class="aa-rw-track"><span style="width:'+Math.max(2, Math.round(item.value / max * 100))+'%"></span></span></div>';
  }).join("") + '</div>';
}
function rewindMonthGrid(days, key){
  var max = Math.max.apply(null, days);
  var cells = "";
  for (var i = fromISO(key + "-01").getDay(); i > 0; i--) cells += "<span></span>";
  return '<div class="aa-rw-grid" aria-hidden="true">' +
    WEEKDAYS.map(function(w){ return '<span class="aa-rw-grid-head">'+w.charAt(0)+'</span>'; }).join("") + cells +
    days.map(function(n, index){
      var level = n ? Math.ceil(n / max * 3) : 0;
      return '<span class="aa-rw-day l'+level+'">'+(index + 1)+'</span>';
    }).join("") + '</div>';
}
// Colunas: um dia cada (mês) ou um mês cada, com a inicial embaixo (ano).
function rewindColumns(series){
  var peak = rewindPeak(series), max = series[peak], year = series.length === 12;
  return '<div class="aa-rw-columns'+(year ? " year" : "")+'" aria-hidden="true">' + series.map(function(n, index){
    return '<span class="'+(index === peak ? "max" : "")+'" style="height:'+(n ? Math.max(6, Math.round(n / max * 100)) : 0)+'%"></span>';
  }).join("") + '</div><div class="aa-rw-axis'+(year ? " year" : "")+'" aria-hidden="true">' +
    (year ? MONTHS.map(function(m){ return '<span>'+m.charAt(0)+'</span>'; }).join("") : '<span>1</span><span>'+series.length+'</span>') + '</div>';
}
function rewindSlide(big, title, text, extra){
  return '<p class="aa-rw-big'+(big.length > 7 ? " long" : "")+'">'+big+'</p><h2 class="aa-rw-title">'+title+'</h2>' +
    (text ? '<p class="aa-rw-text">'+text+'</p>' : '') + (extra || '');
}
function rewindOnce(r){ return r.habit.freq === "monthly" && r.habit.goal === 1; }
function rewindHabitUnit(habit, n){
  if (habit.goal > 1) return plural(n, "vez", "vezes");
  var unit = { daily: ["dia", "dias"], weekly: ["semana", "semanas"], monthly: ["mês", "meses"] }[habit.freq];
  return plural(n, unit[0], unit[1]);
}
// Desenho do percurso de um treino.
function rewindRoute(w){
  var r = w && w.route, line = [];
  if (!r || !(r.w > 0) || !(r.h > 0)) return "";
  for (var i = 0; i < r.points.length; i += 2) line.push(r.points[i] + "," + r.points[i + 1]);
  return '<svg class="aa-rw-route" viewBox="-12 -12 '+(r.w + 24)+' '+(r.h + 24)+'" role="img" aria-label="Desenho do percurso"><polyline points="'+line.join(" ")+'"/></svg>';
}
function rewindWorkoutSlides(d, name, before){
  var year = rewindIsYear(d.key), one = d.workouts === 1, slides = [];
  var km = function(n){ return trvNum(n, 1) + " km"; }, distance = function(w){ return trvNum(w.distance, 2) + " km"; };
  var time = formatDuration(d.workoutSeconds / 60).replace(" ", "&nbsp;"); // "2h 52" não quebra de linha
  if (!d.km) return [rewindSlide(String(d.workouts), one ? "treino" : "treinos", time + " em movimento.", "")];
  var round = function(n){ return Math.round(n * 10) / 10; };
  slides.push(rewindSlide(one ? distance(d.longest) : trvNum(d.km, d.km < 100 ? 1 : 0) + " km", one ? "em um treino" : "em " + d.workouts + " treinos",
    [rewindCompare(round(d.km), round(d.kmBefore), km, before),
     "Foram " + time + " em movimento.",
     d.fastest ? (one ? "Ritmo: " : "Melhor ritmo: ") + trvPace(trvPaceOf(d.fastest)) + "/km" + (one ? "." : ", " + rewindDayName(d.fastest.date, year) + ".") : ""].filter(Boolean).join(" "),
    one ? rewindRoute(d.longest) : rewindColumns(d.kmSeries)));
  if (!one) {
    var route = rewindRoute(d.longest);
    if (route) slides.push(rewindSlide(distance(d.longest), "foi o mais longo", rewindDayName(d.longest.date, true).replace(/^./, function(c){ return c.toUpperCase(); }) + ", em " + trvClock(d.longest.duration) + ".", route));
  }
  return slides;
}
// No ano, os hábitos mais feitos ganham uma tela cada; no mês, uma tela para todos.
function rewindHabitSlides(d, name){
  var list = d.habits.slice(0, 6);
  if (!rewindIsYear(d.key)) {
    var star = d.habits[0];
    return [rewindSlide(star.done + "/" + star.total, escapeHtml(star.habit.name),
      star.done === star.total ? (rewindOnce(star) ? "Feito no mês." : star.habit.goal > 1 ? "Meta cumprida o mês inteiro." : "Nenhuma falha no mês.")
        : "O hábito mais firme do mês: " + star.done + " de " + rewindHabitUnit(star.habit, star.total) + ".",
      list.length > 1 ? rewindBars(list.map(function(r){ return { name: r.habit.name, value: r.done / r.total, text: r.done + "/" + r.total }; }), 1) : "")];
  }
  var slides = d.habits.slice(0, 3).map(function(r){
    var peak = rewindPeak(r.byMonth);
    return rewindSlide(r.times + "×", escapeHtml(r.habit.name),
      [(r.times === 1 ? "Feito uma vez" : "Feito " + r.times + " vezes") + " em " + name + ".",
       r.best > 1 ? "Maior sequência: " + r.best + " " + HABIT_FREQS[r.habit.freq].many + (r.habit.goal > 1 ? " na meta." : ".") : "",
       r.byMonth[peak] > 1 ? "Mês mais forte: " + MONTHS[peak].toLowerCase() + ", com " + r.byMonth[peak] + "." : ""].filter(Boolean).join(" "),
      rewindOnce(r) ? "" : rewindColumns(r.byMonth));
  });
  if (d.habits.length > 3) slides.push('<h2 class="aa-rw-title aa-rw-end-title">Todos os hábitos de '+name+'</h2>' +
    rewindBars(d.habits.slice(0, 8).map(function(r){ return { name: r.habit.name, value: r.times, text: r.times + "×" }; })));
  return slides;
}
function rewindSlides(d){
  var year = rewindIsYear(d.key), name = rewindName(d.key), before = rewindName(rewindShift(d.key, -1));
  var slides = [], tiles = [];

  slides.push('<div class="aa-rw-cover"><p class="aa-rw-cover-kicker">'+(year ? "Retrospectiva do ano" : "Rewind " + d.key.slice(0, 4))+'</p>' +
    '<h2 class="aa-rw-cover-month'+(year ? " year" : "")+'">'+name+'</h2>' +
    '<p class="aa-rw-text">'+(year ? "O ano acabou. Aqui está tudo o que você fez com ele." : "O mês já foi. Aqui está o que ficou dele.")+'</p></div>');

  if (d.tasks) {
    var peak = rewindPeak(d.tasksSeries);
    slides.push(rewindSlide(String(d.tasks), d.tasks === 1 ? "tarefa concluída" : "tarefas concluídas",
      [rewindCompare(d.tasks, d.tasksBefore, String, before),
       year ? "Mês mais cheio: " + MONTHS[peak].toLowerCase() + ", com " + d.tasksSeries[peak] + "." : "",
       d.busiestDay.value > 1 ? (year ? "O recorde foi " : "Dia mais cheio: ") + rewindDayName(d.busiestDay.name, year) + ", com " + d.busiestDay.value + "." : "",
       year ? "" : d.tasksOpen ? plural(d.tasksOpen, "ficou", "ficaram") + " em aberto." : "Nenhuma ficou em aberto."].filter(Boolean).join(" "),
      year ? rewindColumns(d.tasksSeries) : rewindMonthGrid(d.tasksSeries, d.key)));
    tiles.push([d.tasks, d.tasks === 1 ? "tarefa" : "tarefas"]);
    if (year && d.tasks >= 10) {
      var weekday = WEEKDAY_LONG[Number(d.weekdays[0].name)].replace("-feira", "");
      slides.push(rewindSlide(Math.round(d.weekdays[0].value / d.tasks * 100) + "%", "das tarefas saíram " + (/o$/.test(weekday) ? "no " : "na ") + weekday,
        "O seu dia da semana em " + name + ".",
        rewindBars(d.weekdays.slice(0, 7).map(function(w){ return { name: WEEKDAY_LONG[Number(w.name)].replace("-feira", ""), value: w.value, text: w.value }; }))));
    }
    if (d.categories.length > 1) {
      var top = d.categories[0];
      slides.push(rewindSlide(Math.round(top.value / d.tasks * 100) + "%", "foi " + escapeHtml(top.name),
        "A categoria que mais saiu da lista em " + name + ".",
        rewindBars(d.categories.slice(0, 5).map(function(c){ return { name: c.name, value: c.value, text: c.value }; }))));
    }
  }
  if (d.focus) {
    var longest = rewindPeak(d.focusSeries);
    slides.push(rewindSlide(formatDuration(d.focus), "de foco em " + plural(d.sessions, "sessão", "sessões"),
      [rewindCompare(d.focus, d.focusBefore, formatDuration, before),
       (year ? "Mês com mais foco: " + MONTHS[longest].toLowerCase() : "Maior dia: " + rewindDayName(d.key + "-" + pad(longest + 1))) + ", com " + formatDuration(d.focusSeries[longest]) + ".",
       d.focusCategories.length ? "Onde o tempo mais foi: " + escapeHtml(d.focusCategories[0].name) + "." : ""].filter(Boolean).join(" "),
      rewindColumns(d.focusSeries)));
    tiles.push([formatDuration(d.focus), "de foco"]);
  }
  if (d.workouts) {
    slides = slides.concat(rewindWorkoutSlides(d, name, before));
    tiles.push(d.km ? [trvNum(d.km, d.km < 100 ? 1 : 0) + " km", plural(d.workouts, "treino", "treinos")] : [d.workouts, d.workouts === 1 ? "treino" : "treinos"]);
  }
  if (d.habits.length) {
    slides = slides.concat(rewindHabitSlides(d, name));
    d.habits.slice(0, year ? 3 : 1).forEach(function(r){ tiles.push([year ? r.times + "×" : r.done + "/" + r.total, escapeHtml(r.habit.name)]); });
  }
  if (d.spent) {
    slides.push(rewindSlide("R$ " + formatAmount(d.spent).split(",")[0], "em gastos",
      (d.earned ? "Entraram R$ " + formatAmount(d.earned) + ". " : "") + "O que mais pesou: " + escapeHtml(d.spentCategories[0].name) + ".",
      rewindBars(d.spentCategories.slice(0, 5).map(function(c){ return { name: c.name, value: c.value, text: formatAmount(c.value) }; }))));
    tiles.push(["R$ " + formatAmount(d.spent).split(",")[0], "em gastos"]);
  }
  if (d.games.length) {
    var wins = d.games.filter(function(g){ return g.won === true; }).length;
    var losses = d.games.filter(function(g){ return g.won === false; }).length;
    var ties = d.games.length - wins - losses;
    var record = wins + "–" + losses + (ties ? "–" + ties : "");
    // No ano, só os placares mais largos; no mês, todos os jogos.
    var games = year ? d.games.slice().sort(function(a, b){ return (b.us - b.them) - (a.us - a.them); }).slice(0, 4) : d.games;
    slides.push(rewindSlide(record, "Broncos em " + name,
      year ? "Os melhores placares:" : wins > losses ? "Mês de mais vitórias que derrotas." : wins < losses ? "Mês para esquecer." : "Mês equilibrado.",
      '<div class="aa-rw-games">' + games.map(function(g){
        return '<div class="aa-rw-game"><span class="aa-rw-tag">'+nflOutcome(g).label+'</span><span class="aa-cat-name">'+escapeHtml(nflMatchup(g))+'</span><span>'+g.us+'–'+g.them+'</span></div>';
      }).join("") + '</div>'));
    tiles.push([record, "Broncos"]);
  }
  slides.push('<h2 class="aa-rw-title aa-rw-end-title">'+name.charAt(0).toUpperCase() + name.slice(1)+' em resumo</h2>' +
    '<div class="aa-rw-tiles">' + tiles.map(function(t){ return '<div class="aa-rw-tile"><span class="aa-rw-tile-value">'+t[0]+'</span><span class="aa-cat-name">'+t[1]+'</span></div>'; }).join("") + '</div>' +
    '<div class="aa-rw-end"><button type="button" class="aa-rw-btn solid" data-action="rewind-close">Fechar</button><button type="button" class="aa-rw-btn" data-action="rewind-restart">Ver de novo</button></div>');
  return slides;
}

/* ---------------- Tela cheia ---------------- */
function openRewind(key){
  if (!loaded) return;
  closeRewind();
  var data = rewindData(key);
  if (!rewindHasData(data)) { showToast("Nada registrado em " + rewindName(key) + "."); return; }
  markRewindSeen(key);
  rewindState = { slides: rewindSlides(data), index: 0, paused: false, pressedAt: 0, key: key,
    title: "Rewind · " + (rewindIsYear(key) ? key : rewindName(key) + " " + key.slice(0, 4)) };
  var overlay = document.createElement("div");
  overlay.id = "aa-rewind";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", rewindState.title);
  overlay.innerHTML =
    '<div class="aa-rw-progress" aria-hidden="true">' + rewindState.slides.map(function(){ return '<span><i></i></span>'; }).join("") + '</div>' +
    '<header class="aa-rw-head"><span>'+rewindState.title+'</span>' +
      '<button type="button" class="aa-rw-icon" data-action="rewind-pause"></button>' +
      '<button type="button" class="aa-rw-icon" data-action="rewind-close" aria-label="Fechar" title="Fechar (Esc)">'+ICONS.x+'</button></header>' +
    '<div class="aa-rw-stage" aria-live="polite"></div>' +
    '<footer class="aa-rw-foot"><button type="button" class="aa-rw-icon" data-action="rewind-prev" aria-label="Anterior" title="Anterior (←)">'+ICONS.left+'</button>' +
      '<button type="button" class="aa-rw-icon" data-action="rewind-next" aria-label="Próxima" title="Próxima (→)">'+ICONS.right+'</button><span class="aa-rw-count"></span></footer>';
  document.body.appendChild(overlay);
  overlay.addEventListener("pointerdown", function(){ rewindState.pressedAt = Date.now(); overlay.classList.add("holding"); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(function(type){ overlay.addEventListener(type, function(){ overlay.classList.remove("holding"); }); });
  overlay.addEventListener("contextmenu", function(e){ e.preventDefault(); }); // toque longo no celular
  overlay.addEventListener("click", function(e){
    if (e.target.closest("button") || Date.now() - rewindState.pressedAt > REWIND_HOLD_MS) return;
    goToRewindSlide(rewindState.index + (e.clientX < window.innerWidth * 0.3 ? -1 : 1));
  });
  // A barra da tela atual é o relógio: quando ela enche, passa para a próxima.
  overlay.addEventListener("animationend", function(e){ if (e.animationName === "aa-rw-fill") goToRewindSlide(rewindState.index + 1); });
  updateRewindPause();
  goToRewindSlide(0);
  overlay.querySelector('[data-action="rewind-next"]').focus({ preventScroll: true });
}
function goToRewindSlide(index){
  var overlay = document.getElementById("aa-rewind");
  if (!overlay || !rewindState || index < 0 || index >= rewindState.slides.length) return;
  rewindState.index = index;
  var last = index === rewindState.slides.length - 1;
  overlay.className = "tone-" + REWIND_TONES[index % REWIND_TONES.length] + (rewindState.paused ? " paused" : "") + (last ? " last" : "");
  overlay.querySelectorAll(".aa-rw-progress > span").forEach(function(bar, i){ bar.className = i < index ? "past" : i === index ? "current" : ""; });
  overlay.querySelector(".aa-rw-stage").innerHTML = '<div class="aa-rw-slide">'+rewindState.slides[index]+'</div>';
  // Números longos ("27,0 km", "12h 30") encolhem até caber na largura da tela.
  overlay.querySelectorAll(".aa-rw-big, .aa-rw-cover-month, .aa-rw-tile-value").forEach(function(el){
    if (el.scrollWidth > el.clientWidth) el.style.fontSize = Math.floor(parseFloat(getComputedStyle(el).fontSize) * el.clientWidth / el.scrollWidth * 0.98) + "px";
  });
  overlay.querySelector(".aa-rw-count").textContent = (index + 1) + " de " + rewindState.slides.length;
  overlay.querySelector('[data-action="rewind-prev"]').disabled = index === 0;
  overlay.querySelector('[data-action="rewind-next"]').disabled = last;
  // Botão desligado perde o foco: passa para um que continua valendo.
  if (!overlay.contains(document.activeElement) || document.activeElement.disabled) {
    overlay.querySelector(last ? ".aa-rw-end button" : '[data-action="rewind-next"]').focus({ preventScroll: true });
  }
}
function updateRewindPause(){
  var button = document.querySelector('#aa-rewind [data-action="rewind-pause"]');
  if (!button) return;
  var label = rewindState.paused ? "Continuar" : "Pausar";
  button.innerHTML = rewindState.paused ? ICONS.play : ICONS.pause;
  button.setAttribute("aria-label", label);
  button.title = label;
  document.getElementById("aa-rewind").classList.toggle("paused", rewindState.paused);
}
function closeRewind(){
  var overlay = document.getElementById("aa-rewind");
  var key = rewindState && rewindState.key;
  rewindState = null;
  if (!overlay) return;
  overlay.remove();
  if (!loaded) return;
  renderContent(); // o aviso do Painel some depois de visto
  var opener = document.querySelector('[data-action="rewind-open"][data-value="'+key+'"]');
  if (opener) opener.focus({ preventScroll: true });
}

/* ---------------- Entradas: aviso no Painel e lista na tela Foco ---------------- */
function rewindSeen(key){ try { return localStorage.getItem(REWIND_SEEN_KEYS[rewindIsYear(key) ? "year" : "month"]) || ""; } catch(e){ return ""; } }
function markRewindSeen(key){
  if (key <= rewindSeen(key)) return; // rever um período antigo não traz o aviso de volta
  try { localStorage.setItem(REWIND_SEEN_KEYS[rewindIsYear(key) ? "year" : "month"], key); } catch(e){}
}
function rewindPending(key){ return rewindSeen(key) < key && rewindHasData(rewindData(key)); }
// Um aviso por vez: na virada do ano, primeiro o do ano e depois o de dezembro.
function rewindNoticeHTML(){
  var month = rewindReadyMonth(), year = rewindReadyYear();
  var day = Number(today.slice(8)), lastDay = month === today.slice(0, 7);
  var key = (today.slice(5, 7) === "01" || (lastDay && month.slice(5) === "12")) && rewindPending(year) ? year
    : (lastDay || day <= REWIND_NOTICE_DAYS) && rewindPending(month) ? month : "";
  if (!key) return "";
  return '<div class="aa-rewind-notice">' +
    '<button type="button" class="aa-rewind-notice-main" data-action="rewind-open" data-value="'+key+'">' +
      '<span class="aa-rewind-notice-month">'+rewindName(key)+'</span><span>'+(rewindIsYear(key) ? "Ver a retrospectiva do ano" : "Ver o rewind do mês")+'</span></button>' +
    '<button type="button" class="aa-rewind-notice-close" data-action="rewind-dismiss" data-value="'+key+'" aria-label="Dispensar o aviso" title="Dispensar (continua na tela Foco)">'+ICONS.x+'</button>' +
  '</div>';
}
function rewindSectionHTML(){
  var keys = [], i;
  for (i = 0; i < REWIND_LIST_YEARS; i++) keys.push(rewindShift(rewindReadyYear(), -i));
  for (i = 0; i < REWIND_LIST_MONTHS; i++) keys.push(rewindShift(rewindReadyMonth(), -i));
  var rows = keys.map(function(key){
    var d = rewindData(key);
    if (!rewindHasData(d)) return "";
    var parts = [d.tasks ? plural(d.tasks, "tarefa", "tarefas") : "", d.focus ? formatDuration(d.focus) + " de foco" : "", d.workouts ? (d.km ? trvNum(d.km, 1) + " km de treino" : plural(d.workouts, "treino", "treinos")) : "", d.habits.length ? plural(d.habits.length, "hábito", "hábitos") : ""].filter(Boolean);
    return '<button type="button" class="aa-rewind-row'+(rewindIsYear(key) ? " year" : "")+'" data-action="rewind-open" data-value="'+key+'">' +
      '<span class="aa-rewind-row-month">'+(rewindIsYear(key) ? key + ' <span class="aa-muted">o ano</span>' : MONTHS[Number(key.slice(5)) - 1] + ' <span class="aa-muted">' + key.slice(0, 4) + '</span>')+'</span>' +
      '<span class="aa-rewind-row-sum">'+(parts.join(" · ") || "Finanças")+'</span>' +
      '<span class="aa-rewind-row-go">'+ICONS.play+'Ver</span></button>';
  }).join("");
  var now = fromISO(today);
  return '<h2 class="aa-section-title aa-mono">Rewind</h2>' +
    (rows ? '<div class="aa-rewind-list">'+rows+'</div>' : '<div class="aa-empty">A retrospectiva de cada mês aparece aqui no último dia dele. A próxima sai em '+formatDayMonth(toISO(new Date(now.getFullYear(), now.getMonth() + 1, 0)))+'.</div>');
}

/* ---------------- Eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "rewind-open") openRewind(el.getAttribute("data-value"));
  else if (action === "rewind-dismiss") {
    markRewindSeen(el.getAttribute("data-value"));
    renderContent();
  } else if (!rewindState) return;
  else if (action === "rewind-close") closeRewind();
  else if (action === "rewind-prev") goToRewindSlide(rewindState.index - 1);
  else if (action === "rewind-next") goToRewindSlide(rewindState.index + 1);
  else if (action === "rewind-restart") goToRewindSlide(0);
  else if (action === "rewind-pause") { rewindState.paused = !rewindState.paused; updateRewindPause(); }
});

// Na fase de captura: com o rewind aberto, as teclas não chegam aos atalhos do app.
document.addEventListener("keydown", function(e){
  if (!rewindState) return;
  e.stopPropagation();
  if (e.key === "Escape") { e.preventDefault(); closeRewind(); }
  else if (e.key === "ArrowRight") { e.preventDefault(); goToRewindSlide(rewindState.index + 1); }
  else if (e.key === "ArrowLeft") { e.preventDefault(); goToRewindSlide(rewindState.index - 1); }
  else if (e.key === "Tab") {
    var buttons = Array.prototype.slice.call(document.querySelectorAll("#aa-rewind button:not(:disabled)"));
    var index = buttons.indexOf(document.activeElement);
    e.preventDefault();
    buttons[(index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
  }
}, true);
