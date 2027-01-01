/* Próximo treino, previsões e dicas da tela Treino.

   São regras simples e conhecidas, aplicadas aos seus números, e cada frase diz de onde
   saiu. Sem dado suficiente, a função devolve null ou uma lista vazia e a tela não
   inventa nada. Aqui só há contas; o desenho fica em views/training.js.

   `list` vem de trvWorkouts(): do mais recente para o mais antigo. */

var COACH_RACES = [[5, "5 km"], [10, "10 km"], [21.0975, "Meia maratona"], [42.195, "Maratona"]];
var COACH_WINDOW = 42;      // dias que valem para a previsão
var COACH_MAX_STRETCH = 4;  // não prevê provas mais de 4 vezes maiores que a corrida de base
var COACH_RIEGEL = 1.06;    // expoente da fórmula de Riegel: T2 = T1 × (D2 / D1)^1,06
var COACH_HARD_SHARE = 0.5; // metade do tempo nas duas zonas mais altas: treino forte
var COACH_GAP_DAYS = 10;
var COACH_MAX_TIPS = 3;

function coachIsRun(w){ return /corrid|esteira|run/i.test(w.type || "") && !/caminhad/i.test(w.type || ""); }
function coachDaysAgo(w){ return Math.round((fromISO(today) - fromISO(w.date)) / 86400000); }
function coachSince(list, days){ return list.filter(function(w){ var n = coachDaysAgo(w); return n >= 0 && n < days; }); }
function coachMedian(values){ var v = values.slice().sort(function(a, b){ return a - b; }), m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; }
function coachHalf(n){ return Math.round(n * 2) / 2; } // de meio em meio km
// Parte do tempo nas duas zonas mais altas, somando os treinos dados; null sem zonas.
function coachHighShare(list){
  var high = 0, total = 0;
  list.forEach(function(w){ (w.zones || []).forEach(function(z, i){ total += z || 0; if (i >= 3) high += z || 0; }); });
  return total ? high / total : null;
}
function coachIsHard(w){
  var share = coachHighShare([w]);
  return share == null ? (w.aerobic == null ? null : w.aerobic >= 3.5) : share > COACH_HARD_SHARE;
}

// Semana bem acima da média das três anteriores: { now, before } em km, ou null.
function coachVolumeJump(list){
  if (!list.length || coachDaysAgo(list[list.length - 1]) < 20) return null;
  var km = function(from, to){ return list.reduce(function(sum, w){ var n = coachDaysAgo(w); return n >= from && n < to ? sum + (w.distance || 0) : sum; }, 0); };
  var now = km(0, 7), before = km(7, 28) / 3;
  return before > 0 && now > before * 1.3 && now - before > 2 ? { now: now, before: before } : null;
}

/* ---------------- Previsões ---------------- */
function coachRaceTime(w, km){ return w.duration * Math.pow(km / w.distance, COACH_RIEGEL); }
// A corrida que rende o melhor 5 km equivalente entre `from` e `to` dias atrás.
function coachBestRun(list, from, to){
  return list.filter(function(w){ var n = coachDaysAgo(w); return coachIsRun(w) && n >= from && n < to && w.distance >= 1.5 && w.duration >= 480; })
    .reduce(function(best, w){ return !best || coachRaceTime(w, 5) < coachRaceTime(best, 5) ? w : best; }, null);
}
function coachRaces(list){
  var base = coachBestRun(list, 0, COACH_WINDOW);
  if (!base) return null;
  var races = COACH_RACES.filter(function(r){ return r[0] <= base.distance * COACH_MAX_STRETCH; }).map(function(r){
    var seconds = coachRaceTime(base, r[0]);
    return { name: r[1], km: r[0], seconds: seconds, pace: seconds / r[0], loose: r[0] > base.distance * 2 };
  });
  if (!races.length) return null;
  var before = coachBestRun(list, COACH_WINDOW, COACH_WINDOW * 2), five = races[0];
  // Próxima marca do 5 km: a de 5 em 5 min, se estiver perto (até 8%); senão, o minuto cheio a pelo menos 2%.
  var goal = Math.floor((five.seconds - 1) / 300) * 300;
  if (goal < five.seconds * 0.92) goal = Math.floor(five.seconds * 0.98 / 60) * 60;
  return { base: base, races: races, change: before ? five.seconds - coachRaceTime(before, 5) : null, goal: goal, goalPace: goal / 5, goalGap: five.pace - goal / 5 };
}
// Km no fim do mês se o ritmo das últimas quatro semanas continuar.
function coachMonth(list){
  var recent = coachSince(list, 28).filter(function(w){ return w.distance; });
  if (recent.length < 3 || coachDaysAgo(recent[recent.length - 1]) < 13) return null;
  var span = Math.min(28, coachDaysAgo(list[list.length - 1]) + 1);
  var daily = recent.reduce(function(sum, w){ return sum + w.distance; }, 0) / span;
  var now = fromISO(today), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  var done = list.filter(function(w){ return w.distance && w.date.slice(0, 7) === today.slice(0, 7) && w.date <= today; }).reduce(function(sum, w){ return sum + w.distance; }, 0);
  return { done: done, total: done + daily * (last - now.getDate()), name: MONTHS[now.getMonth()].toLowerCase() };
}

/* ---------------- Próximo treino ---------------- */
// Fim da recuperação pedida pelo relógio; null sem esse dado ou sem a hora do treino.
function coachReadyAt(w){
  if (!w.recovery || !w.time) return null;
  var start = fromISO(w.date), hm = w.time.split(":").map(Number);
  start.setHours(hm[0], hm[1], 0, 0);
  return new Date(start.getTime() + (w.duration || 0) * 1000 + w.recovery * 3600000);
}
function coachWhen(at){
  var iso = toISO(at), clock = pad(at.getHours()) + ":" + pad(at.getMinutes());
  var day = iso === today ? "hoje" : iso === addDaysToISO(today, 1) ? "amanhã" : WEEKDAY_LONG[at.getDay()].replace("-feira", "") + ", " + formatDayMonth(iso);
  return "a partir de " + day + ", " + clock;
}
function coachNext(list){
  var last = list[0];
  if (!last || last.date > today) return null;
  var run = coachIsRun(last), gap = coachDaysAgo(last), hard = coachIsHard(last), ready = coachReadyAt(last), waiting = ready && ready.getTime() > Date.now();
  var same = coachSince(list, 42).filter(function(w){ return trvType(w) === trvType(last) && w.distance; });
  var typical = same.length ? coachMedian(same.map(function(w){ return w.distance; })) : null;
  var longest = same.length ? Math.max.apply(null, same.map(function(w){ return w.distance; })) : null;
  var pace = trvPaceOf(last), next = { type: trvType(last), when: waiting ? coachWhen(ready) : gap < 1 ? "a partir de amanhã" : "já pode ser hoje", why: [] };

  if (gap > COACH_GAP_DAYS) {
    next.title = "Retomada leve";
    if (run && last.distance) next.distance = "cerca de " + trvNum(Math.max(1, coachHalf(last.distance * 0.7)), 1) + " km";
    next.why.push("Faz " + gap + " dias do último treino.");
  } else if (hard) {
    next.title = "Leve";
    if (run && typical) next.distance = "até " + trvNum(Math.max(1, coachHalf(typical)), 1) + " km";
    if (run && pace) next.pace = trvPace(pace * 1.1) + " a " + trvPace(pace * 1.2) + " por km, dando para conversar";
    var share = coachHighShare([last]);
    next.why.push(share != null ? "O último teve " + Math.round(share * 100) + "% do tempo nas duas zonas mais altas." : "O efeito aeróbico do último foi " + trvNum(last.aerobic, 1) + " de 5.");
  } else if (run && typical && coachVolumeJump(list)) {
    next.title = "Curto e tranquilo";
    next.distance = "até " + trvNum(Math.max(1, coachHalf(typical)), 1) + " km";
    if (pace) next.pace = trvPace(pace) + " por km ou mais devagar";
    next.why.push("A semana já está bem acima da sua média de km.");
  } else if (run && longest) {
    next.title = "Um pouco mais longo";
    var goal = coachHalf(longest * 1.1); // uns 10% a mais, de meio em meio km
    next.distance = "cerca de " + trvNum(goal > longest ? goal : goal + 0.5, 1) + " km";
    if (pace) next.pace = "perto de " + trvPace(pace) + " por km";
    next.why.push("O mais longo das últimas 6 semanas foi de " + trvNum(longest, 2) + " km" + (hard === false ? " e o último não foi forte." : "."));
  } else return null;
  if (last.recovery && ready) next.why.push(waiting ? "O relógio pediu " + last.recovery + " h de recuperação." : "As " + last.recovery + " h de recuperação pedidas pelo relógio já passaram.");
  else if (hard && gap < 1) next.when = "de preferência, depois de um dia de intervalo";
  return next;
}

/* ---------------- Dicas ---------------- */
function coachTips(list){
  var tips = [], last = list[0];
  if (!last) return tips;
  var recent = coachSince(list, 28);
  var oldest = coachDaysAgo(list[list.length - 1]);

  var jump = coachVolumeJump(list);
  if (jump)
    tips.push(["Segure o volume", "Foram " + trvNum(jump.now, 1) + " km em 7 dias, contra " + trvNum(jump.before, 1) + " km por semana antes. Subir aos poucos dá tempo para o corpo se adaptar."]);

  var share = coachHighShare(recent);
  if (share > COACH_HARD_SHARE)
    tips.push([recent.length > 1 ? "Inclua corridas leves" : "Faça a próxima mais leve", Math.round(share * 100) + "% do tempo " + (recent.length > 1 ? "das últimas 4 semanas" : "do último treino") + " foi nas duas zonas mais altas. Correr devagar na maior parte dos dias ajuda a aguentar mais distância."]);

  if (coachIsRun(last) && trvPaceOf(last)) {
    var splits = last.splits || [], first = splits[0], final = splits[splits.length - 1];
    if (splits.length > 2 && final > first * 1.08)
      tips.push(["Comece mais devagar", "O " + splits.length + "º km saiu " + trvSpan(final - first) + " mais lento que o 1º. Tente abrir perto de " + trvPace(trvPaceOf(last)) + ", a sua média, em vez de " + trvPace(first) + "."]);
    var walks = trvWalks(last);
    if (walks && walks.spells > 1 && walks.firstAt >= 180) {
      var every = Math.max(2, Math.floor(walks.firstAt * 0.75 / 60));
      tips.push(["Planeje as pausas", "A primeira caminhada veio aos " + trvClock(walks.firstAt) + ". Caminhar 1 min a cada " + every + " min, antes de cansar, costuma manter o ritmo mais constante."]);
    }
  }
  if (oldest >= 27 && recent.length && recent.length < 8 && coachDaysAgo(last) <= COACH_GAP_DAYS)
    tips.push(["Mais um dia por semana", "Foram " + plural(recent.length, "treino", "treinos") + " em 4 semanas. Um dia extra, mesmo curto, pesa mais que alongar os que já existem."]);
  return tips.slice(0, COACH_MAX_TIPS);
}
