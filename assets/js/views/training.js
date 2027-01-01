/* Tela Treino: 28 dias, treino em destaque (percurso, curvas, zonas, km a km),
   leituras, evolução, recordes e a lista de treinos.
   Os dados vêm de state.workouts (agenda-workouts); aqui só se desenha.
   Os gráficos são SVG esticado (preserveAspectRatio none) com rótulos em HTML por
   cima, em %, para acompanhar a largura sem medir nada. */

var TRAINING_ZONES = ["Leve", "Intensivo", "Aeróbico", "Anaeróbico", "VO₂ máximo"];
var TRAINING_EVOLUTION_MAX = 20; // treinos nas linhas de evolução
var TRAINING_WEEKS = 12;
var TRAINING_WALK_CADENCE = 130; // passos por minuto: abaixo disso, numa corrida, é caminhada

/* ---------------- Formatos ---------------- */
function trvNum(n, digits){ return n.toLocaleString("pt-BR", { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 }); }
function trvPace(s){ s = Math.round(s); return Math.floor(s / 60) + "'" + pad(s % 60) + '"'; }
function trvClock(s){
  s = Math.round(s);
  var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return (h ? h + ":" + pad(m) : String(m)) + ":" + pad(s % 60);
}
function trvSpan(s){ // "1min13", "45 s"
  s = Math.round(s);
  return s < 60 ? s + " s" : Math.floor(s / 60) + "min" + (s % 60 ? pad(s % 60) : "");
}
function trvDate(w){ var text = formatLongDate(w.date); return text.charAt(0).toUpperCase() + text.slice(1); }
function trvType(w){ return w.type || "Treino"; }
function trvPaceOf(w){ return w.pace || (w.distance && w.duration ? w.duration / w.distance : null); }
// Metros por batimento do coração.
function trvEfficiency(w){ return w.distance && w.duration && w.hr ? w.distance * 1000 / (w.hr * w.duration / 60) : null; }

/* ---------------- Recorte dos dados ---------------- */
function trvWorkouts(type){
  type = type || state.trainingType || "all";
  return state.workouts.filter(function(w){ return type === "all" || trvType(w) === type; }).sort(function(a, b){
    var x = a.date + (a.time || ""), y = b.date + (b.time || "");
    return x < y ? 1 : x > y ? -1 : 0;
  });
}
function trvTypes(){
  var seen = {};
  state.workouts.forEach(function(w){ seen[trvType(w)] = true; });
  return Object.keys(seen).sort(function(a, b){ return a.localeCompare(b, "pt-BR"); });
}
function trvTotals(list){
  var t = { count: list.length, km: 0, seconds: 0, load: 0, paceKm: 0, paceSeconds: 0 };
  list.forEach(function(w){
    t.km += w.distance || 0; t.seconds += w.duration || 0; t.load += w.load || 0;
    // Pelo ritmo do próprio treino, para um treino só dar o mesmo número do relógio.
    if (w.distance && trvPaceOf(w)) { t.paceKm += w.distance; t.paceSeconds += trvPaceOf(w) * w.distance; }
  });
  t.pace = t.paceKm ? t.paceSeconds / t.paceKm : null;
  return t;
}

/* ---------------- Blocos ---------------- */
function trvEmptyHTML(){
  return '<div class="aa-tr-empty">' +
    '<h2>Nenhum treino ainda</h2>' +
    '<p>No Mi Fitness, abra o treino e exporte de dois jeitos. Use os dois juntos: cada um traz uma metade da história.</p>' +
    '<dl><div><dt>Arquivo TCX ou GPX</dt><dd>Percurso, hora, distância, duração e ritmo de cada quilômetro.</dd></div>' +
    '<div><dt>Imagem de compartilhar</dt><dd>Frequência cardíaca, zonas, cadência, VO₂ máx., efeito do treino e recuperação.</dd></div></dl>' +
    '<button type="button" class="aa-save-btn" data-action="training-import">Importar treino</button></div>';
}
function trvTypeFilterHTML(){
  var types = trvTypes();
  if (types.length < 2) return "";
  var current = state.trainingType || "all";
  return '<div class="aa-tr-filter"><div class="aa-segmented" role="group" aria-label="Tipo de treino">' + ["all"].concat(types).map(function(t){
    return '<button type="button" class="aa-seg-btn'+(t === current ? " active" : "")+'" data-action="training-type" data-value="'+escapeHtml(t)+'" aria-pressed="'+(t === current)+'">'+(t === "all" ? "Todos" : escapeHtml(t))+'</button>';
  }).join("") + '</div></div>';
}
function trvDelta(now, before, format, unit){
  var diff = now - before;
  if (!format(Math.abs(diff)).replace(/[^1-9]/g, "")) return "igual aos 28 dias anteriores";
  return (diff > 0 ? "+" : "−") + format(Math.abs(diff)) + (unit || "") + " que nos 28 anteriores";
}
function trvPeriodHTML(list){
  var start = addDaysToISO(today, -27), before = addDaysToISO(today, -55);
  var now = trvTotals(list.filter(function(w){ return w.date >= start && w.date <= today; }));
  var old = trvTotals(list.filter(function(w){ return w.date >= before && w.date < start; }));
  var km = function(n){ return trvNum(n, 1); }, whole = function(n){ return trvNum(n); };
  return '<section class="aa-tr-period" aria-label="Últimos 28 dias"><p class="aa-mono aa-muted aa-tr-period-label">Últimos 28 dias</p><div class="aa-kpis aa-tr-kpis">' +
    kpiHTML("Distância", trvNum(now.km, 1) + " km", old.km ? trvDelta(now.km, old.km, km, " km") : plural(now.count, "treino", "treinos")) +
    kpiHTML("Tempo", formatDuration(now.seconds / 60), old.seconds ? trvDelta(now.seconds / 60, old.seconds / 60, formatDuration) : plural(now.count, "treino", "treinos")) +
    kpiHTML("Ritmo médio", now.pace ? trvPace(now.pace) : "–", now.pace && old.pace
      ? (Math.round(now.pace) === Math.round(old.pace) ? "igual aos 28 dias anteriores" : trvSpan(Math.abs(now.pace - old.pace)) + (now.pace < old.pace ? " mais rápido" : " mais lento") + " por km") : "por km") +
    kpiHTML("Carga", now.load ? trvNum(now.load) : "–", now.load && old.load ? trvDelta(now.load, old.load, whole) : now.load ? "soma dos treinos" : "vem na imagem do Mi Fitness") +
  '</div></section>';
}

function trvRouteHTML(w){
  var r = w.route;
  if (!r || !r.points || r.points.length < 4 || !(r.w > 0) || !(r.h > 0)) return "";
  var line = [];
  for (var i = 0; i < r.points.length; i += 2) line.push(r.points[i] + "," + r.points[i + 1]);
  var at = function(index){ return 'left:'+(r.points[index] / r.w * 100).toFixed(2)+'%;top:'+(r.points[index + 1] / r.h * 100).toFixed(2)+'%'; };
  return '<figure class="aa-tr-route" role="img" aria-label="Desenho do percurso, sem mapa">' +
    '<div class="aa-tr-route-box" style="aspect-ratio:'+r.w+'/'+r.h+';--ratio:'+(r.w / r.h).toFixed(4)+'">' +
      '<svg viewBox="0 0 '+r.w+' '+r.h+'" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+line.join(" ")+'" vector-effect="non-scaling-stroke"/></svg>' +
      '<span class="aa-tr-route-end start" style="'+at(0)+'"></span><span class="aa-tr-route-end" style="'+at(r.points.length - 2)+'"></span>' +
      '<span class="aa-tr-route-dot" hidden></span>' +
    '</div><figcaption><span><i class="start"></i>Início</span><span><i></i>Fim</span></figcaption></figure>';
}
function trvHeroHTML(w, isLatest){
  var facts = [
    ["Tempo", w.duration ? trvClock(w.duration) : null],
    ["Ritmo", trvPaceOf(w) ? trvPace(trvPaceOf(w)) : null, "/km"],
    ["Ritmo máx.", w.paceMax ? trvPace(w.paceMax) : null, "/km"],
    ["FC média", w.hr, "bpm"], ["FC máx.", w.hrMax, "bpm"],
    ["Cadência", w.cadence, "ppm"], ["Passada", w.stride, "cm"],
    ["Passos", w.steps ? trvNum(w.steps) : null],
    ["Calorias", w.kcalTotal || w.kcal, "kcal"]
  ].filter(function(f){ return f[1] != null; });
  var route = trvRouteHTML(w);
  return '<div class="aa-tr-hero'+(route ? "" : " no-route")+'">' +
    '<div class="aa-tr-hero-main">' +
      '<p class="aa-mono aa-tr-kicker">'+(isLatest ? "Último treino · " : "")+escapeHtml(trvType(w))+'</p>' +
      '<h2 class="aa-tr-distance">'+(w.distance ? trvNum(w.distance, 2)+'<span>km</span>' : w.duration ? trvClock(w.duration) : "–")+'</h2>' +
      '<p class="aa-tr-when">'+trvDate(w)+(w.time ? ", " + escapeHtml(w.time) : "")+(w.device ? ' <span class="aa-muted">· '+escapeHtml(w.device)+'</span>' : '')+'</p>' +
      '<dl class="aa-tr-facts">' + facts.map(function(f){ return '<div><dt>'+f[0]+'</dt><dd>'+escapeHtml(f[1])+(f[2] ? '<span>'+f[2]+'</span>' : '')+'</dd></div>'; }).join("") + '</dl>' +
      '<div class="aa-tr-hero-actions"><button type="button" class="aa-text-btn" data-action="training-edit" data-id="'+escapeHtml(w.id)+'">Editar</button>' +
        '<button type="button" class="aa-text-btn" data-action="training-delete" data-id="'+escapeHtml(w.id)+'">Excluir</button></div>' +
    '</div>' + route + '</div>';
}

/* ---------------- Curvas com cursor comum ---------------- */
// Marcas redondas dentro de [min, max], com no máximo `count` passos.
function trvTicks(min, max, count){
  var raw = (max - min) / count, size = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10));
  var step = [1, 2, 5, 10].map(function(k){ return k * size; }).find(function(s){ return s >= raw; });
  var ticks = [];
  for (var v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(v);
  return ticks;
}
/* Escala de um gráfico. O ritmo é desenhado pela velocidade (o mais rápido fica em
   cima e uma caminhada não achata o resto); as marcas continuam em min/km. */
function trvScale(kind, values, average){
  var real = values.filter(function(v){ return v != null && v > 0; });
  if (average) real = real.concat(average);
  var to = kind === "pace" ? function(v){ return 1000 / v; } : function(v){ return v; };
  var mapped = real.map(to), min = Math.min.apply(null, mapped), max = Math.max.apply(null, mapped);
  var room = (max - min || max * 0.1 || 1) * 0.1;
  min -= room; max += room;
  var y = function(v){ return (1 - (to(v) - min) / (max - min)) * 100; };
  var ticks;
  if (kind === "pace") {
    // Ritmos redondos; numa faixa estreita, de 30, 15, 10 ou 5 em 5 segundos.
    var choose = function(list){
      var last = -100;
      return list.filter(function(p){
        var at = y(p);
        if (at < 4 || at > 96 || at - last < 24) return false;
        last = at;
        return true;
      });
    };
    ticks = choose([150, 180, 210, 240, 270, 300, 330, 360, 420, 480, 600, 720, 900, 1200, 1800]);
    [30, 15, 10, 5].forEach(function(step){
      if (ticks.length > 1) return;
      var list = [];
      for (var p = Math.ceil(1000 / max / step) * step; p <= 1000 / min; p += step) list.push(p);
      ticks = choose(list);
    });
  } else {
    var fits = function(v){ return y(v) > 4 && y(v) < 97; };
    ticks = trvTicks(min, max, 3).filter(fits);
    if (ticks.length < 2) ticks = trvTicks(min, max, 6).filter(fits);
  }
  return { y: y, ticks: ticks };
}
function trvPath(values, scale){
  var d = "", open = false;
  values.forEach(function(v, i){
    if (v == null || !(v > 0)) { open = false; return; }
    d += (open ? "L" : "M") + (i / (values.length - 1) * 1000).toFixed(1) + " " + scale.y(v).toFixed(2);
    open = true;
  });
  return d;
}
function trvPlotHTML(scale, values, format, average){
  return '<div class="aa-tr-plot">' +
    scale.ticks.map(function(t){ return '<span class="aa-tr-grid" style="top:'+scale.y(t).toFixed(2)+'%"><em>'+format(t)+'</em></span>'; }).join("") +
    (average ? '<span class="aa-tr-avg" style="top:'+scale.y(average).toFixed(2)+'%"></span>' : '') +
    '<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path d="'+trvPath(values, scale)+'" vector-effect="non-scaling-stroke"/></svg>';
}
var TRAINING_CURVES = [
  { key: "hr", title: "Frequência cardíaca", unit: "bpm", average: function(w){ return w.hr; } },
  { key: "pace", title: "Ritmo", unit: "/km", average: trvPaceOf },
  { key: "cadence", title: "Cadência", unit: "ppm", average: function(w){ return w.cadence; } }
];
function trvCurveFormat(key, v){ return key === "pace" ? trvPace(v) : String(Math.round(v)); }
function trvCurves(w){
  return TRAINING_CURVES.filter(function(c){
    var values = w.series && w.series[c.key];
    return Array.isArray(values) && values.filter(function(v){ return v != null; }).length > 2;
  });
}
function trvCurvesHTML(w){
  var curves = trvCurves(w);
  if (!curves.length) return "";
  var size = w.series[curves[0].key].length, marks = [0, 0.25, 0.5, 0.75, 1];
  return '<section class="aa-tr-sync" tabindex="0" role="slider" aria-label="Curvas do treino no tempo. Use as setas para percorrer." aria-valuemin="0" aria-valuemax="'+(size - 1)+'" aria-valuenow="0" data-id="'+escapeHtml(w.id)+'">' +
    curves.map(function(c){
      var values = w.series[c.key], average = c.average(w), scale = trvScale(c.key, values, average);
      return '<div class="aa-tr-curve" data-key="'+c.key+'"><div class="aa-tr-curve-head"><h3 class="aa-mono">'+c.title+'</h3>' +
        (average ? '<span class="aa-tr-avg-key">média '+trvCurveFormat(c.key, average)+' '+c.unit+'</span>' : '') + '</div>' +
        trvPlotHTML(scale, values, function(t){ return trvCurveFormat(c.key, t); }, average) + '<span class="aa-tr-dot" hidden></span></div></div>';
    }).join("") +
    '<div class="aa-tr-axis" aria-hidden="true">' + marks.map(function(f){ return '<span style="left:'+(f * 100)+'%">'+trvClock((w.duration || 0) * f)+'</span>'; }).join("") + '</div>' +
    '<span class="aa-tr-cursor" hidden></span><div class="aa-tr-readout" hidden></div></section>';
}

/* ---------------- Zonas, km a km e efeito ---------------- */
function trvZonesHTML(w){
  var zones = w.zones || [], total = zones.reduce(function(sum, z){ return sum + (z || 0); }, 0);
  if (!total) return "";
  return '<section class="aa-tr-block"><h3 class="aa-mono">Zonas de frequência</h3><div class="aa-tr-zones">' + TRAINING_ZONES.map(function(name, i){
    var value = zones[i] || 0, share = value / total * 100;
    return '<div class="aa-tr-zone"><span class="aa-tr-row-name">'+name+'</span><span class="aa-tr-track"><i class="z'+(i + 1)+'" style="width:'+(value ? Math.max(1.5, share).toFixed(1) : 0)+'%"></i></span>' +
      '<span class="aa-tr-row-value">'+trvClock(value)+'</span><span class="aa-tr-row-share">'+Math.round(share)+'%</span></div>';
  }).join("") + '</div></section>';
}
function trvSplitsHTML(w){
  var splits = w.splits || [];
  if (!splits.length) return "";
  var best = Math.min.apply(null, splits);
  return '<section class="aa-tr-block"><h3 class="aa-mono">Ritmo por km<span>barra maior, mais rápido</span></h3><div class="aa-tr-splits">' + splits.map(function(s, i){
    return '<div class="aa-tr-split'+(s === best && splits.length > 1 ? " best" : "")+'"><span class="aa-tr-row-name">'+(i + 1)+'</span><span class="aa-tr-track"><i style="width:'+(best / s * 100).toFixed(1)+'%"></i></span>' +
      '<span class="aa-tr-row-value">'+trvPace(s)+'</span></div>';
  }).join("") + '</div></section>';
}
function trvEffectHTML(w){
  var meters = [["Aeróbico", w.aerobic], ["Anaeróbico", w.anaerobic]].filter(function(m){ return m[1] != null; });
  var facts = [["VO₂ máx.", w.vo2, "ml/kg/min"], ["Carga", w.load, ""], ["Recuperação", w.recovery, "h"], ["Vitalidade", w.vitality == null ? null : "+" + w.vitality, ""]].filter(function(f){ return f[1] != null; });
  if (!meters.length && !facts.length) return "";
  return '<section class="aa-tr-block"><h3 class="aa-mono">Efeito do treino</h3>' +
    meters.map(function(m){
      return '<div class="aa-tr-meter" role="img" aria-label="'+m[0]+': '+trvNum(m[1], 1)+' de 5"><span class="aa-tr-row-name">'+m[0]+'</span><span class="aa-tr-track"><i style="width:'+Math.min(100, m[1] * 20)+'%"></i></span><span class="aa-tr-row-value">'+trvNum(m[1], 1)+'<small>/5</small></span></div>';
    }).join("") +
    (facts.length ? '<dl class="aa-tr-facts aa-tr-effect-facts">' + facts.map(function(f){ return '<div><dt>'+f[0]+'</dt><dd>'+escapeHtml(f[1])+(f[2] ? '<span>'+f[2]+'</span>' : '')+'</dd></div>'; }).join("") + '</dl>' : '') + '</section>';
}

/* ---------------- Leituras: só contas em cima dos dados ---------------- */
// Caminhadas no meio de uma corrida, pela queda da cadência; null quando não dá para saber.
function trvWalks(w){
  var cadence = w.series && w.series.cadence;
  if (!cadence || !(w.cadence >= TRAINING_WALK_CADENCE + 10) || !w.duration) return null;
  var out = { spells: 0, seconds: 0, firstAt: null }, walking = false, slot = w.duration / cadence.length;
  cadence.forEach(function(c, i){
    if (c == null) return;
    var walk = c < TRAINING_WALK_CADENCE;
    if (walk) { out.seconds += slot; if (!walking) out.spells++; if (out.firstAt == null) out.firstAt = i * slot; }
    walking = walk;
  });
  return out;
}
function trvReadings(w, list){
  var out = [], zones = w.zones || [], splits = w.splits || [];
  var total = zones.reduce(function(sum, z){ return sum + (z || 0); }, 0);
  if (total) {
    var high = -1;
    zones.forEach(function(z, i){ if (z) high = i; });
    out.push([Math.round(zones[high] / total * 100) + "%", "do tempo na zona mais alta alcançada, " + TRAINING_ZONES[high] + ": " + trvSpan(zones[high]) + "."]);
  }
  if (splits.length > 1) {
    var best = Math.min.apply(null, splits), worst = Math.max.apply(null, splits);
    out.push(best === worst ? ["0 s", "de diferença entre os quilômetros."] : [trvSpan(worst - best), "separam o km mais rápido (" + (splits.indexOf(best) + 1) + "º, " + trvPace(best) + ") do mais lento (" + (splits.indexOf(worst) + 1) + "º, " + trvPace(worst) + ")."]);
  }
  var walks = trvWalks(w);
  if (walks) out.push(walks.spells ? [String(walks.spells), (walks.spells === 1 ? "trecho" : "trechos") + " caminhando, pela queda da cadência: cerca de " + trvSpan(walks.seconds) + " no total."] : ["Sem pausa", "A cadência não caiu para caminhada em nenhum momento."]);
  var efficiency = trvEfficiency(w);
  if (efficiency) {
    var others = list.filter(function(x){ return x.id !== w.id && trvType(x) === trvType(w) && trvEfficiency(x); });
    var mean = others.length ? others.reduce(function(sum, x){ return sum + trvEfficiency(x); }, 0) / others.length : null;
    out.push([trvNum(efficiency, 2) + " m", "percorridos a cada batimento do coração." + (mean ? " A média dos outros treinos é " + trvNum(mean, 2) + " m." : "")]);
  }
  return out;
}
function trvReadingsHTML(w, list){
  var items = trvReadings(w, list);
  return items.length ? '<section class="aa-tr-readings" aria-label="Leituras do treino">' + items.map(function(r){ return '<p><strong>'+escapeHtml(r[0])+'</strong>'+escapeHtml(r[1])+'</p>'; }).join("") + '</section>' : "";
}

/* ---------------- O que vem agora (contas em features/training-coach.js) ---------------- */
function trvNextLineHTML(next){
  return next ? '<button type="button" class="aa-tr-next-line" data-action="training-next"><span class="aa-mono">Próximo treino</span><strong>'+escapeHtml(next.title)+'</strong>' +
    '<span>'+escapeHtml([next.distance, next.when].filter(Boolean).join(" · "))+'</span></button>' : "";
}
function trvCoachHTML(list, next){
  var races = coachRaces(list), month = coachMonth(list), tips = coachTips(list);
  if (!next && !races && !month && !tips.length) return "";
  var facts = next ? [["Quando", next.when], ["Distância", next.distance], ["Ritmo", next.pace]].filter(function(f){ return f[1]; }) : [];
  var nextHTML = next ? '<div class="aa-tr-coach-col"><h3 class="aa-mono">Próximo treino</h3><p class="aa-tr-coach-title">'+escapeHtml(next.title)+'</p>' +
    '<dl>' + facts.map(function(f){ return '<div><dt>'+f[0]+'</dt><dd>'+escapeHtml(f[1])+'</dd></div>'; }).join("") + '</dl><p>'+escapeHtml(next.why.join(" "))+'</p></div>' : "";
  var raceHTML = races ? '<table class="aa-tr-races"><thead class="aa-sr-only"><tr><th>Prova</th><th>Tempo previsto</th><th>Ritmo</th></tr></thead><tbody>' + races.races.map(function(r){
      return '<tr><th scope="row">'+r.name+(r.loose ? '<small>menos certo</small>' : '')+'</th><td>'+trvClock(r.seconds)+'</td><td class="aa-muted">'+trvPace(r.pace)+'/km</td></tr>';
    }).join("") + '</tbody></table>' +
    (races.change != null && Math.abs(races.change) >= 5 ? '<p>O 5 km previsto está <strong>'+trvSpan(Math.abs(races.change))+(races.change < 0 ? " mais rápido" : " mais lento")+'</strong> que 6 semanas antes.</p>' : '') +
    (races.goal > 0 ? '<p>Para baixar de <strong>'+trvClock(races.goal)+'</strong> no 5 km, o ritmo é '+trvPace(races.goalPace)+'/km: '+trvSpan(Math.max(1, races.goalGap))+' por km a menos.</p>' : '') +
    '<p class="aa-tr-coach-note">Pela corrida de '+formatShortDate(races.base.date)+' ('+trvNum(races.base.distance, 2)+' km em '+trvClock(races.base.duration)+'), com esforço parecido.</p>' : '';
  var monthHTML = month ? '<p class="aa-tr-month"><strong>'+trvNum(month.total)+' km</strong> é como '+month.name+' deve fechar, no passo das últimas 4 semanas. Até agora: '+trvNum(month.done, 1)+' km.</p>' : '';
  return '<section id="training-coach" class="aa-tr-coach-section" tabindex="-1" aria-labelledby="training-coach-h"><h2 class="aa-section-title aa-mono" id="training-coach-h">O que vem agora</h2><div class="aa-tr-coach">' + nextHTML +
    (raceHTML || monthHTML ? '<div class="aa-tr-coach-col"><h3 class="aa-mono">Previsões</h3>'+raceHTML+monthHTML+'</div>' : '') +
    (tips.length ? '<div class="aa-tr-coach-col"><h3 class="aa-mono">Dicas</h3><ul class="aa-tr-tips">' + tips.map(function(t){ return '<li><strong>'+escapeHtml(t[0])+'</strong>'+escapeHtml(t[1])+'</li>'; }).join("") + '</ul></div>' : '') +
  '</div><p class="aa-tr-coach-foot">Sugestões gerais, calculadas dos seus números. Não substituem um treinador nem orientação médica; com dor ou mal-estar, pare.</p></section>';
}

/* Cartão do Painel, no formato do cartão dos Broncos: 7 dias, próximo e último treino.
   Some depois de um mês sem treinar. */
function dashboardTrainingHTML(){
  var list = trvWorkouts("all").filter(function(w){ return w.date <= today; }), last = list[0];
  if (!last || coachDaysAgo(last) > 30) return "";
  var week = trvTotals(coachSince(list, 7)), next = coachNext(list), pace = trvPaceOf(last);
  var line = function(label, main, sub){
    return '<span class="aa-nfl-line"><span class="aa-mono aa-muted">'+label+'</span><span class="aa-nfl-line-main">'+escapeHtml(main)+'</span><span class="aa-nfl-line-sub">'+escapeHtml(sub)+'</span></span>';
  };
  return '<button type="button" class="aa-nfl-card aa-training-card" data-action="goto-view" data-view="training" title="Abrir a tela Treino">' +
    '<span class="aa-nfl-head">'+ICONS.training+'<span class="aa-mono">Treino</span></span>' +
    '<span class="aa-nfl-record"><span class="aa-nfl-record-value">'+(week.km ? trvNum(week.km, 1) + " km" : plural(week.count, "treino", "treinos"))+'</span><span class="aa-nfl-record-sub">'+(week.km ? plural(week.count, "treino", "treinos") + " em 7 dias" : "em 7 dias")+'</span></span>' +
    (next ? line("Próximo", next.title + (next.distance ? ", " + next.distance : ""), next.when) : "") +
    line("Último", last.distance ? trvNum(last.distance, 2) + " km em " + trvClock(last.duration) : trvType(last) + ", " + trvClock(last.duration),
      WEEKDAYS[fromISO(last.date).getDay()] + " " + formatDayMonth(last.date) + (last.distance && pace ? " · " + trvPace(pace) + "/km" : "")) +
  '</button>';
}

/* ---------------- Evolução ---------------- */
// Área invisível de cada ponto ou coluna; o texto do balão vai nos atributos.
function trvHit(left, width, value, label){
  return '<span class="aa-tr-hit" style="left:'+left.toFixed(2)+'%;width:'+width.toFixed(2)+'%" data-value="'+escapeHtml(value)+'" data-label="'+escapeHtml(label)+'"></span>';
}
function trvMiniHTML(title, headline, sub, plot, first, last){
  return '<figure class="aa-tr-mini" tabindex="0" role="group" aria-label="'+title+'. '+escapeHtml(headline)+', '+sub+'. Use as setas para percorrer."><figcaption><span class="aa-mono">'+title+'</span><strong>'+headline+'</strong><span class="aa-muted">'+sub+'</span></figcaption>' +
    plot + '<div class="aa-tr-mini-axis" aria-hidden="true"><span>'+first+'</span><span>'+last+'</span></div></figure>';
}
function trvWeeksHTML(list){
  var monday = addDaysToISO(today, -((fromISO(today).getDay() + 6) % 7)), weeks = [];
  for (var i = TRAINING_WEEKS - 1; i >= 0; i--) weeks.push({ start: addDaysToISO(monday, -7 * i), km: 0, count: 0 });
  list.forEach(function(w){
    var week = weeks.find(function(x){ return w.date >= x.start && w.date < addDaysToISO(x.start, 7); });
    if (week) { week.km += w.distance || 0; week.count++; }
  });
  var max = Math.max.apply(null, weeks.map(function(x){ return x.km; }));
  if (!max) return "";
  // Topo do eixo: o número redondo logo acima da melhor semana.
  var size = Math.pow(10, Math.floor(Math.log(max) / Math.LN10));
  var ceiling = [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map(function(k){ return k * size; }).find(function(v){ return v >= max - 1e-9; });
  var slot = 100 / weeks.length;
  var plot = '<div class="aa-tr-plot"><span class="aa-tr-grid" style="top:0"><em>'+trvNum(ceiling, ceiling % 1 ? 1 : 0)+'</em></span><span class="aa-tr-grid base" style="top:100%"></span>' +
    weeks.map(function(x, index){
      return '<span class="aa-tr-column'+(index === weeks.length - 1 ? " now" : "")+'" style="left:'+(index * slot + slot * 0.16).toFixed(2)+'%;width:'+(slot * 0.68).toFixed(2)+'%;height:'+(x.km / ceiling * 100).toFixed(1)+'%"></span>';
    }).join("") + weeks.map(function(x, index){ return trvHit(index * slot, slot, trvNum(x.km, 1) + " km", formatDayMonth(x.start) + " a " + formatDayMonth(addDaysToISO(x.start, 6)) + " · " + plural(x.count, "treino", "treinos")); }).join("") + '</div>';
  return trvMiniHTML("Km por semana", trvNum(weeks[weeks.length - 1].km, 1) + " km", "esta semana", plot, formatDayMonth(weeks[0].start), "agora");
}
function trvTrendHTML(title, kind, list, valueOf, format){
  var items = list.filter(valueOf).slice(0, TRAINING_EVOLUTION_MAX).reverse();
  if (items.length < 2) return "";
  var values = items.map(valueOf), scale = trvScale(kind, values), n = items.length, slot = 100 / (n - 1);
  var plot = trvPlotHTML(scale, values, format) +
    '<span class="aa-tr-dot end" style="left:100%;top:'+scale.y(values[n - 1]).toFixed(2)+'%"></span><span class="aa-tr-dot hover" hidden></span>' +
    items.map(function(w, i){
      var left = Math.max(0, (i - 0.5) * slot), right = Math.min(100, (i + 0.5) * slot);
      return trvHit(left, right - left, format(values[i]), formatDayMonth(w.date) + " · " + trvType(w)).replace('<span class="aa-tr-hit"', '<span class="aa-tr-hit" data-x="'+(i * slot).toFixed(2)+'" data-y="'+scale.y(values[i]).toFixed(2)+'"');
    }).join("") + '</div>';
  return trvMiniHTML(title, format(values[n - 1]), "no último de " + n, plot, formatDayMonth(items[0].date), formatDayMonth(items[n - 1].date));
}
function trvEvolutionHTML(list){
  var charts = list.length < 2 ? "" : trvWeeksHTML(list) +
    trvTrendHTML("Ritmo médio", "pace", list, trvPaceOf, trvPace) +
    trvTrendHTML("Metros por batimento", "efficiency", list, trvEfficiency, function(v){ return trvNum(v, 2); }) +
    trvTrendHTML("VO₂ máx.", "vo2", list, function(w){ return w.vo2; }, function(v){ return trvNum(v, v % 1 ? 1 : 0); });
  var body = charts ? '<div class="aa-tr-minis">' + charts + '</div>'
    : '<p class="aa-empty">'+(list.length < 2 ? "Os gráficos de evolução aparecem a partir do 2º treino." : "Os gráficos de evolução aparecem quando dois treinos tiverem distância ou frequência cardíaca.")+'</p>';
  return '<h2 class="aa-section-title aa-mono">Evolução</h2>' + body;
}

/* ---------------- Recordes e lista ---------------- */
function trvRecordsHTML(list){
  function best(valueOf, lower){
    return list.reduce(function(top, w){
      var v = valueOf(w);
      return v == null ? top : !top || (lower ? v < top.value : v > top.value) ? { value: v, workout: w } : top;
    }, null);
  }
  var records = [
    ["Maior distância", best(function(w){ return w.distance || null; }), function(v){ return trvNum(v, 2) + " km"; }],
    ["Melhor ritmo", best(function(w){ return w.distance >= 1 ? trvPaceOf(w) : null; }, true), function(v){ return trvPace(v); }],
    ["Km mais rápido", best(function(w){ return w.splits && w.splits.length ? Math.min.apply(null, w.splits) : null; }, true), trvPace],
    ["Maior VO₂ máx.", best(function(w){ return w.vo2; }), function(v){ return String(v); }]
  ].filter(function(r){ return r[1]; });
  if (!records.length) return "";
  return '<h2 class="aa-section-title aa-mono">Recordes</h2><div class="aa-tr-records">' + records.map(function(r){
    return '<button type="button" data-action="training-select" data-id="'+escapeHtml(r[1].workout.id)+'" title="Abrir este treino"><span class="aa-mono">'+r[0]+'</span><strong>'+r[2](r[1].value)+'</strong><span class="aa-muted">'+formatShortDate(r[1].workout.date)+' '+r[1].workout.date.slice(0, 4)+'</span></button>';
  }).join("") + '</div>';
}
function trvListHTML(list, selectedId){
  return '<h2 class="aa-section-title aa-mono">Treinos<span class="aa-section-count">'+list.length+'</span></h2><div class="aa-tr-list">' +
    '<div class="aa-tr-row head aa-mono" aria-hidden="true"><span class="aa-tr-row-main"><span>Data</span><span>Tipo</span><span>Km</span><span>Tempo</span><span>Ritmo</span><span>FC</span><span>Carga</span></span></div>' +
    list.map(function(w){
      var id = escapeHtml(w.id), dash = '<span class="aa-muted">–</span>';
      return '<div class="aa-tr-row'+(w.id === selectedId ? " selected" : "")+'"><button type="button" class="aa-tr-row-main" data-action="training-select" data-id="'+id+'"'+(w.id === selectedId ? ' aria-current="true"' : '')+'>' +
        '<span>'+formatShortDate(w.date)+' <span class="aa-muted">'+w.date.slice(0, 4)+'</span></span><span class="aa-tr-row-type">'+escapeHtml(trvType(w))+'</span>' +
        '<span>'+(w.distance ? trvNum(w.distance, 2)+'<small> km</small>' : dash)+'</span><span>'+(w.duration ? trvClock(w.duration) : dash)+'</span><span>'+(trvPaceOf(w) ? trvPace(trvPaceOf(w)) : dash)+'</span>' +
        '<span>'+(w.hr || dash)+'</span><span>'+(w.load || dash)+'</span></button>' +
        '<button type="button" class="aa-text-btn" data-action="training-edit" data-id="'+id+'" aria-label="Editar o treino de '+formatDayMonth(w.date)+'">Editar</button>' +
        '<button type="button" class="aa-del-btn" data-action="training-delete" data-id="'+id+'" aria-label="Excluir o treino de '+formatDayMonth(w.date)+'" title="Excluir">'+ICONS.x+'</button></div>';
    }).join("") + '</div>';
}

/* ---------------- Tela ---------------- */
function trainingHTML(){
  if (!state.workouts.length) return trvEmptyHTML();
  var list = trvWorkouts();
  if (!list.length) { state.trainingType = "all"; list = trvWorkouts(); } // o tipo filtrado deixou de existir
  var w = list.find(function(x){ return x.id === state.trainingSelected; }) || list[0];
  var curves = trvCurvesHTML(w), side = trvZonesHTML(w) + trvSplitsHTML(w) + trvEffectHTML(w);
  var next = coachNext(list);
  return '<div class="aa-tr">' + trvTypeFilterHTML() + trvPeriodHTML(list) + trvNextLineHTML(next) +
    '<article class="aa-tr-workout">' + trvHeroHTML(w, w === list[0]) + trvReadingsHTML(w, list) +
      (curves || side ? '<div class="aa-tr-detail'+(curves && side ? "" : " single")+'">' + curves + (side ? '<div class="aa-tr-side">'+side+'</div>' : '') + '</div>' : '') +
    '</article>' + trvCoachHTML(list, next) + trvEvolutionHTML(list) + trvRecordsHTML(list) + trvListHTML(list, w.id) + '</div>';
}

/* ---------------- Cursor das curvas ---------------- */
function setTrainingCursor(sync, index){
  var w = state.workouts.find(function(x){ return x.id === sync.getAttribute("data-id"); });
  if (!w) return;
  var size = Number(sync.getAttribute("aria-valuemax")) + 1;
  index = Math.max(0, Math.min(size - 1, index));
  var fraction = index / (size - 1), readout = sync.querySelector(".aa-tr-readout"), cursor = sync.querySelector(".aa-tr-cursor"), spoken = [];
  var clock = trvClock((w.duration || 0) * fraction);
  readout.textContent = "";
  var head = document.createElement("span");
  head.className = "aa-tr-readout-time";
  head.textContent = clock;
  readout.appendChild(head);
  trvCurves(w).forEach(function(c){
    var box = sync.querySelector('.aa-tr-curve[data-key="'+c.key+'"]'), dot = box.querySelector(".aa-tr-dot");
    var values = w.series[c.key], v = values[index];
    dot.hidden = v == null;
    if (v != null) { dot.style.left = fraction * 100 + "%"; dot.style.top = trvScale(c.key, values, c.average(w)).y(v) + "%"; }
    var row = document.createElement("span"), strong = document.createElement("strong");
    strong.textContent = v == null ? "–" : trvCurveFormat(c.key, v);
    row.appendChild(strong);
    row.appendChild(document.createTextNode(" " + c.unit));
    readout.appendChild(row);
    spoken.push(c.title + " " + (v == null ? "sem dado" : trvCurveFormat(c.key, v)));
  });
  cursor.hidden = readout.hidden = false;
  cursor.style.left = "calc(var(--tr-gutter) + (100% - var(--tr-gutter)) * " + fraction + ")";
  // O quadro fica do lado livre do cursor, para não cobrir o ponto.
  readout.style.left = fraction < 0.5 ? cursor.style.left : "auto";
  readout.style.right = fraction < 0.5 ? "auto" : "calc((100% - var(--tr-gutter)) * " + (1 - fraction) + ")";
  sync.setAttribute("aria-valuenow", index);
  sync.setAttribute("aria-valuetext", clock + ": " + spoken.join(", "));
  var route = document.querySelector(".aa-tr-route-dot");
  if (route && w.route) {
    var p = Math.round(fraction * (w.route.points.length / 2 - 1)) * 2;
    route.hidden = false;
    route.style.left = w.route.points[p] / w.route.w * 100 + "%";
    route.style.top = w.route.points[p + 1] / w.route.h * 100 + "%";
  }
}
function clearTrainingCursor(){
  document.querySelectorAll(".aa-tr-cursor, .aa-tr-readout, .aa-tr-curve .aa-tr-dot, .aa-tr-route-dot").forEach(function(el){ el.hidden = true; });
}
/* ---------------- Balão da evolução ---------------- */
function showTrainingTip(hit){
  var mini = hit.closest(".aa-tr-mini"), plot = hit.parentNode, tip = plot.querySelector(".aa-tr-tip"), dot = plot.querySelector(".aa-tr-dot.hover");
  if (!tip) {
    tip = document.createElement("span");
    tip.className = "aa-tr-tip";
    tip.setAttribute("role", "status");
    tip.appendChild(document.createElement("strong"));
    tip.appendChild(document.createElement("span"));
    plot.appendChild(tip);
  }
  clearTrainingTips(tip);
  tip.hidden = false;
  tip.firstChild.textContent = hit.getAttribute("data-value");
  tip.lastChild.textContent = hit.getAttribute("data-label");
  var x = hit.hasAttribute("data-x") ? Number(hit.getAttribute("data-x")) : parseFloat(hit.style.left) + parseFloat(hit.style.width) / 2;
  tip.style.left = x < 50 ? x + "%" : "auto";
  tip.style.right = x < 50 ? "auto" : 100 - x + "%";
  hit.classList.add("on");
  mini.trainingIndex = Array.prototype.indexOf.call(plot.querySelectorAll(".aa-tr-hit"), hit);
  if (dot) { dot.hidden = false; dot.style.left = x + "%"; dot.style.top = hit.getAttribute("data-y") + "%"; }
}
function clearTrainingTips(except){
  document.querySelectorAll(".aa-tr-tip, .aa-tr-dot.hover").forEach(function(el){ if (el !== except) el.hidden = true; });
  document.querySelectorAll(".aa-tr-hit.on").forEach(function(el){ el.classList.remove("on"); });
}

/* ---------------- Eventos ---------------- */
function trainingPointer(e){
  if (state.view !== "training" || !e.target.closest) return;
  var sync = e.target.closest(".aa-tr-sync"), hit = e.target.closest(".aa-tr-hit");
  if (sync) {
    var box = sync.querySelector(".aa-tr-plot").getBoundingClientRect();
    setTrainingCursor(sync, Math.round((e.clientX - box.left) / box.width * Number(sync.getAttribute("aria-valuemax"))));
  } else if (!document.activeElement || !document.activeElement.matches(".aa-tr-sync:focus-visible")) clearTrainingCursor();
  if (hit) { if (!hit.classList.contains("on")) showTrainingTip(hit); }
  else if (!document.activeElement || !document.activeElement.matches(".aa-tr-mini:focus-visible")) clearTrainingTips();
}
document.addEventListener("pointermove", trainingPointer);
document.addEventListener("pointerdown", trainingPointer);
document.addEventListener("focusout", function(e){
  if (!e.target.matches) return;
  if (e.target.matches(".aa-tr-sync")) clearTrainingCursor();
  else if (e.target.matches(".aa-tr-mini")) clearTrainingTips();
});
document.addEventListener("keydown", function(e){
  if (!e.target.matches || !e.target.matches(".aa-tr-sync, .aa-tr-mini")) return;
  var step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 8, PageDown: -8, Home: -Infinity, End: Infinity }[e.key];
  if (e.key === "Escape") { clearTrainingCursor(); clearTrainingTips(); return; }
  if (!step) return;
  e.preventDefault();
  if (e.target.matches(".aa-tr-sync")) {
    var shown = !e.target.querySelector(".aa-tr-cursor").hidden;
    setTrainingCursor(e.target, shown || !isFinite(step) ? Number(e.target.getAttribute("aria-valuenow")) + step : 0);
  } else {
    var hits = e.target.querySelectorAll(".aa-tr-hit"), at = e.target.trainingIndex;
    at = at == null ? hits.length - 1 : Math.max(0, Math.min(hits.length - 1, at + step));
    showTrainingTip(hits[at]);
  }
});
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "training-type") {
    state.trainingType = el.getAttribute("data-value");
    state.trainingSelected = null;
    renderContent();
  } else if (action === "training-select") {
    state.trainingSelected = el.getAttribute("data-id");
    renderContent();
    var workout = document.querySelector(".aa-tr-workout");
    if (workout) workout.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }
});
