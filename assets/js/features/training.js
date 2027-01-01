/* Treinos: dados, união das fontes e janela de importação/edição.

   Coleção sincronizada `agenda-workouts`: [{ id, source, type, date, time, distance (km),
   duration (s), pace e paceMax (s/km), kcal, kcalTotal, hr, hrMax, steps, cadence,
   cadenceMax, stride, strideMax (cm), zones: [5 tempos em s], splits: [s de cada km],
   aerobic, anaerobic (0 a 5), vo2, load, recovery (h), vitality, device,
   series: { hr, pace, cadence } (80 pontos), route: { w, h, points } }]. O que falta é null.

   O arquivo (TCX/GPX, training-track.js) traz percurso e ritmo; a imagem do Mi Fitness
   (training-image.js) traz FC, zonas, cadência e efeito. Importados juntos, ou um depois
   do outro, viram um treino só. A tela fica em views/training.js. */

var WORKOUT_NUMBERS = ["distance", "duration", "pace", "paceMax", "kcal", "kcalTotal", "hr", "hrMax", "steps", "cadence", "cadenceMax", "stride", "strideMax", "aerobic", "anaerobic", "vo2", "load", "recovery", "vitality"];
var WORKOUT_SERIES = ["hr", "pace", "cadence"];
var WORKOUT_ZONES = ["Leve", "Intensivo", "Aeróbico", "Anaeróbico", "VO₂ máximo"];
// Campos do formulário: [campo, rótulo, tipo, dica]
var WORKOUT_FIELDS = [
  ["type", "Tipo", "text", "Corrida ao ar livre"], ["date", "Data", "date"], ["time", "Hora", "clock", "07:30"],
  ["distance", "Distância (km)", "decimal", "5,00"], ["duration", "Duração", "time", "30:00"],
  ["hr", "FC média", "int"], ["hrMax", "FC máxima", "int"], ["paceMax", "Melhor ritmo", "time", "4:05"],
  ["cadence", "Cadência média", "int"], ["cadenceMax", "Cadência máx.", "int"], ["steps", "Passos", "int"],
  ["stride", "Passada média (cm)", "int"], ["strideMax", "Passada máx. (cm)", "int"],
  ["kcal", "Kcal ativas", "int"], ["kcalTotal", "Kcal totais", "int"],
  ["aerobic", "Efeito aeróbico", "decimal", "0 a 5"], ["anaerobic", "Efeito anaeróbico", "decimal", "0 a 5"],
  ["vo2", "VO₂ máximo", "int"], ["load", "Carga de treino", "int"], ["recovery", "Recuperação (h)", "int"], ["vitality", "Vitalidade", "int"]
];
var WORKOUT_MAIN_FIELDS = 5; // os primeiros ficam sempre à vista
var trainingDialog = null; // { workout, editingId, doubts: {}, files: [], busy, progress, error, notice }

function saveWorkouts(){ persist("agenda-workouts", state.workouts); }
function workoutById(id){ return state.workouts.find(function(w){ return w.id === id; }) || null; }

function validWorkouts(value){
  var number = function(v){ return typeof v === "number" && isFinite(v) && v >= 0 ? v : null; };
  var list = function(v, max){ return Array.isArray(v) ? v.slice(0, max).map(number) : []; };
  return validRecords(value).filter(function(w){
    return typeof w.id === "string" && ISO_DAY_RE.test(w.date || "") && number(w.duration) > 0;
  }).map(function(w){
    var out = { id: w.id, source: typeof w.source === "string" ? w.source : "manual", type: typeof w.type === "string" && w.type ? w.type.slice(0, 60) : "Treino", date: w.date, time: /^\d{2}:\d{2}$/.test(w.time || "") ? w.time : null, device: typeof w.device === "string" ? w.device.slice(0, 60) : null };
    WORKOUT_NUMBERS.forEach(function(k){ out[k] = number(w[k]); });
    out.zones = list(w.zones, 5); if (out.zones.length !== 5 || !out.zones.some(Boolean)) out.zones = [];
    out.zones = out.zones.map(function(z){ return z || 0; });
    out.splits = list(w.splits, 200).filter(Boolean);
    out.series = {};
    WORKOUT_SERIES.forEach(function(k){ var s = list(w.series && w.series[k], 80); if (s.some(Boolean)) out.series[k] = s; });
    var r = w.route, points = r && Array.isArray(r.points) ? r.points.slice(0, 640).map(number) : [];
    out.route = points.length > 3 && points.length % 2 === 0 && points.indexOf(null) === -1 && number(r.w) != null && number(r.h) != null ? { w: r.w, h: r.h, points: points } : null;
    return out;
  });
}

/* ---------------- União das fontes ---------------- */
function workoutFilled(v){ return v != null && v !== "" && !(Array.isArray(v) && !v.length); }
// Percurso, tempo e distância vêm do arquivo; o resto, da imagem. O que já existe não é apagado.
function mergeWorkout(base, add){
  var out = Object.assign({}, base), fromTrack = add.source === "arquivo";
  var trackFirst = ["type", "date", "time", "distance", "duration"];
  Object.keys(add).forEach(function(k){
    if (k === "id" || k === "source" || k === "series" || !workoutFilled(add[k])) return;
    if (!workoutFilled(out[k]) || (fromTrack && trackFirst.indexOf(k) !== -1)) out[k] = add[k];
  });
  out.series = Object.assign({}, base.series);
  WORKOUT_SERIES.forEach(function(k){
    var s = add.series && add.series[k];
    if (s && (!out.series[k] || (fromTrack && k === "pace"))) out.series[k] = s;
  });
  out.source = base.source && add.source && base.source !== add.source ? "arquivo+imagem" : base.source || add.source;
  return out;
}
/* Mesmo treino: duração e distância a menos de 3% e, quando as duas fontes têm, a mesma
   data. Entre dois arquivos a hora de início também conta: duas corridas iguais no mesmo
   dia são dois treinos. A hora lida da imagem não entra, porque pode sair errada. */
function sameWorkout(a, b){
  var fromFile = function(w){ return String(w.source || "").indexOf("arquivo") === 0 && w.time; };
  if (fromFile(a) && fromFile(b) && a.date === b.date && a.time !== b.time) return false;
  var near = function(x, y){ return x == null || y == null || Math.abs(x - y) <= Math.max(x, y) * 0.03; };
  return (!a.date || !b.date || a.date === b.date) && near(a.duration, b.duration) && near(a.distance, b.distance) &&
    !((a.duration == null || b.duration == null) && (a.distance == null || b.distance == null));
}

/* ---------------- Texto dos campos ---------------- */
function workoutClock(seconds){
  seconds = Math.round(seconds);
  var h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  return (h ? h + ":" + pad(m) : m) + ":" + pad(s);
}
// "18:49", "1:02:07" ou 6'12" → segundos
function parseWorkoutClock(text){
  var parts = String(text || "").trim().replace(/["”″]$/, "").split(/[:'’′hm]\s*/).filter(function(p){ return p !== ""; });
  if (!parts.length || parts.length > 3 || parts.some(function(p){ return !/^\d+$/.test(p); })) return null;
  if (parts.length === 1) return Number(parts[0]) * 60; // só minutos
  if (parts.slice(1).some(function(p){ return Number(p) > 59; })) return null;
  return parts.reduce(function(sum, p){ return sum * 60 + Number(p); }, 0);
}
function workoutFieldText(kind, value){
  if (!workoutFilled(value)) return "";
  return kind === "time" ? workoutClock(value) : kind === "decimal" ? String(value).replace(".", ",") : String(value);
}
// undefined = texto inválido; null = vazio
function parseWorkoutField(kind, text){
  text = String(text || "").trim();
  if (!text) return null;
  if (kind === "text") return text.slice(0, 60);
  if (kind === "date") return ISO_DAY_RE.test(text) ? text : undefined;
  if (kind === "clock") { var m = /^(\d{1,2})[:h](\d{2})$/.exec(text); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? pad(Number(m[1])) + ":" + m[2] : undefined; }
  if (kind === "time") { var s = parseWorkoutClock(text); return s == null ? undefined : s; }
  var n = Number(text.replace(",", "."));
  if (!isFinite(n) || n < 0) return undefined;
  return kind === "int" ? Math.round(n) : n;
}

/* ---------------- Janela ---------------- */
function openTrainingDialog(editingId){
  if (!loaded) return;
  closeAllModals();
  var editing = editingId ? workoutById(editingId) : null;
  trainingDialog = { workout: editing ? Object.assign({}, editing) : null, editingId: editing ? editing.id : null, doubts: {}, files: [], busy: false, progress: 0, error: "", notice: "", session: makeId() };
  renderTrainingDialog();
}
function closeTrainingDialog(){ trainingDialog = null; removeOverlay("aa-training-overlay"); }

function trainingFieldHTML(field){
  var d = trainingDialog, key = field[0], kind = field[2], id = "training-" + key, doubt = d.doubts[key];
  return '<div class="aa-field'+(doubt ? " doubt" : "")+'"><label for="'+id+'">'+field[1]+(doubt ? ' <span class="aa-training-doubt">conferir</span>' : '')+'</label>' +
    '<input id="'+id+'" data-training-field="'+key+'" type="'+(kind === "date" ? "date" : "text")+'" inputmode="'+(kind === "int" ? "numeric" : kind === "decimal" ? "decimal" : "text")+'" autocomplete="off" maxlength="60" value="'+escapeHtml(workoutFieldText(kind, d.workout[key]))+'" placeholder="'+(field[3] || "")+'"></div>';
}
function trainingDropHTML(){
  var d = trainingDialog;
  return '<label class="aa-training-drop'+(d.workout ? " small" : "")+'">' +
    '<input type="file" id="training-files" multiple class="aa-sr-only">' +
    '<strong>'+(d.workout ? "Juntar outro arquivo" : "Escolher arquivos do treino")+'</strong>' +
    '<span>'+(d.workout ? "TCX, GPX ou a imagem do Mi Fitness, do mesmo treino" : "O TCX (ou GPX) e a imagem compartilhada pelo Mi Fitness. Pode mandar os dois de uma vez.")+'</span></label>';
}
function trainingDialogHTML(){
  var d = trainingDialog, w = d.workout, body;
  var status = d.files.map(function(f){ return '<li class="'+(f.ok ? "ok" : "fail")+'">'+(f.ok ? ICONS.check : ICONS.alert)+'<span>'+escapeHtml(f.text)+'</span></li>'; }).join("");
  status = status ? '<ul class="aa-training-files">'+status+'</ul>' : '';
  if (d.busy) {
    body = '<div class="aa-training-busy" role="status"><strong>Lendo o treino…</strong><span class="aa-training-progress"><span style="width:'+Math.round(d.progress * 100)+'%"></span></span>' +
      '<span class="aa-muted">A leitura é feita neste aparelho; nada é enviado.</span></div>';
  } else if (!w) {
    body = trainingDropHTML() + status +
      '<div class="aa-training-help"><p><strong>TCX ou GPX:</strong> percurso, distância, ritmo e tempo de cada km.</p><p><strong>Imagem:</strong> frequência cardíaca, zonas, cadência, VO₂ e efeito do treino.</p></div>' +
      '<button type="button" class="aa-text-btn" data-action="training-manual">Preencher à mão</button>';
  } else {
    var more = WORKOUT_FIELDS.slice(WORKOUT_MAIN_FIELDS);
    var open = d.showMore || more.some(function(f){ return d.doubts[f[0]]; }) || d.doubts.zones || d.doubts.splits;
    body = trainingDropHTML() + status + (d.notice ? '<p class="aa-training-notice">'+escapeHtml(d.notice)+'</p>' : '') +
      '<div class="aa-training-grid main">' + WORKOUT_FIELDS.slice(0, WORKOUT_MAIN_FIELDS).map(trainingFieldHTML).join("") + '</div>' +
      '<details class="aa-training-more"'+(open ? " open" : "")+'><summary>Coração, passada e efeito</summary>' +
        '<div class="aa-training-grid">' + more.map(trainingFieldHTML).join("") + '</div>' +
        '<p class="aa-mono aa-training-sub">Tempo em cada zona'+(d.doubts.zones ? ' <span class="aa-training-doubt">conferir</span>' : '')+'</p>' +
        '<div class="aa-training-grid zones">' + WORKOUT_ZONES.map(function(name, i){
          return '<div class="aa-field"><label for="training-zone-'+i+'">'+name+'</label><input id="training-zone-'+i+'" data-training-zone="'+i+'" type="text" autocomplete="off" value="'+(w.zones && w.zones[i] != null ? workoutClock(w.zones[i]) : "")+'" placeholder="0:00"></div>';
        }).join("") + '</div>' +
        '<div class="aa-field"><label for="training-splits">Tempo de cada km'+(d.doubts.splits ? ' <span class="aa-training-doubt">conferir</span>' : '')+'</label>' +
          '<input id="training-splits" type="text" autocomplete="off" value="'+(w.splits || []).map(workoutClock).join("  ")+'" placeholder="5:41  6:05  6:53"></div>' +
      '</details>';
  }
  return '<div class="aa-modal-overlay aa-training-overlay"><div class="aa-modal aa-training-modal" role="dialog" aria-modal="true" aria-labelledby="training-dialog-title">' +
    '<h3 id="training-dialog-title">'+(d.editingId ? "Editar treino" : "Novo treino")+'<button type="button" class="aa-modal-close" data-action="training-close" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
    body + (d.error ? '<p class="aa-training-error" role="alert">'+escapeHtml(d.error)+'</p>' : '') +
    (w && !d.busy ? '<div class="aa-modal-actions"><button type="button" class="aa-save-btn" data-action="training-save">Salvar treino</button></div>' : '') +
  '</div></div>';
}
function renderTrainingDialog(){
  if (!trainingDialog) return;
  var old = document.querySelector(".aa-training-modal"), scroll = old ? old.scrollTop : 0;
  removeOverlay("aa-training-overlay");
  mountOverlay(trainingDialogHTML());
  var modal = document.querySelector(".aa-training-modal");
  modal.scrollTop = scroll;
  if (old) modal.parentNode.style.animation = modal.style.animation = "none"; // só anima ao abrir
}
// Passa o que está digitado para o rascunho; devolve o rótulo do primeiro campo inválido.
function collectTrainingForm(){
  var d = trainingDialog, invalid = null;
  if (!d || !d.workout || d.busy || !document.getElementById("training-date")) return null;
  WORKOUT_FIELDS.forEach(function(f){
    var value = parseWorkoutField(f[2], document.getElementById("training-" + f[0]).value);
    if (value === undefined) invalid = invalid || f[1]; else d.workout[f[0]] = value;
  });
  var zones = WORKOUT_ZONES.map(function(name, i){
    var text = document.getElementById("training-zone-" + i).value.trim(), s = text ? parseWorkoutClock(text) : 0;
    if (s == null) invalid = invalid || "Zona " + name;
    return s || 0;
  });
  d.workout.zones = zones.some(Boolean) ? zones : [];
  var splits = document.getElementById("training-splits").value.trim().split(/[\s;,]+/).filter(Boolean).map(parseWorkoutClock);
  if (splits.indexOf(null) !== -1) invalid = invalid || "Tempo de cada km"; else d.workout.splits = splits;
  d.showMore = document.querySelector(".aa-training-more").open;
  return invalid;
}

/* ---------------- Leitura dos arquivos ---------------- */
var TRAINING_ERRORS = {
  kml: "O KML só traz o desenho do trajeto, sem os tempos. Exporte em TCX ou GPX.",
  vazio: "O arquivo não tem nenhum ponto de treino.",
  "ocr-indisponivel": "Não deu para baixar o leitor de texto. Confira a internet e tente de novo.",
  formato: "Não reconheci este arquivo. Use o TCX ou GPX exportado, ou a imagem longa do Mi Fitness."
};
async function readTrainingFiles(files){
  var d = trainingDialog, session = d.session;
  var alive = function(){ return trainingDialog && trainingDialog.session === session; };
  collectTrainingForm();
  d.busy = true; d.error = ""; d.notice = ""; d.progress = 0.02;
  renderTrainingDialog();
  // O arquivo do percurso primeiro: é a base em que a imagem se encaixa.
  files = files.slice(0, 6).map(function(f){ return { file: f, image: /^image\//.test(f.type) || /\.(jpe?g|png|webp|heic)$/i.test(f.name) }; })
    .sort(function(a, b){ return a.image - b.image; });
  for (var i = 0; i < files.length; i++) {
    var entry = files[i], got, doubts = [];
    try {
      if (entry.image) {
        var read = await readTrainingImage(entry.file, function(p){
          if (!alive()) return;
          trainingDialog.progress = (i + p) / files.length;
          var bar = document.querySelector(".aa-training-progress > span");
          if (bar) bar.style.width = Math.round(trainingDialog.progress * 100) + "%";
        });
        got = read.workout; doubts = read.doubts;
      } else {
        if (entry.file.size > 30 * 1024 * 1024) throw new Error("formato");
        got = readTrackFile(await entry.file.text());
      }
    } catch (error) {
      if (!alive()) return;
      if (!TRAINING_ERRORS[error.message]) console.error("Erro ao ler o treino:", error);
      d.files.push({ ok: false, text: entry.file.name + ": " + (TRAINING_ERRORS[error.message] || TRAINING_ERRORS.formato) });
      continue;
    }
    if (!alive()) return;
    addTrainingReading(got, doubts, entry);
  }
  d.busy = false;
  renderTrainingDialog();
}
function addTrainingReading(got, doubts, entry){
  var d = trainingDialog;
  // Uma data lida com dúvida não pode separar a imagem do arquivo do mesmo treino.
  if (d.workout && doubts.indexOf("date") !== -1) { got.date = null; got.time = null; }
  // A janela ainda vazia: se este treino já está na agenda, completa o que existe.
  if (!d.workout) {
    var existing = state.workouts.find(function(w){ return sameWorkout(w, got) && w.date === (got.date || w.date); });
    if (existing) { d.editingId = existing.id; d.workout = Object.assign({}, existing); d.notice = "Este treino já está na agenda: o que faltava foi completado."; }
  }
  var base = d.workout;
  if (base && (base.duration || base.distance) && !sameWorkout(base, got)) {
    d.files.push({ ok: false, text: entry.file.name + ": parece ser de outro treino (distância, duração ou data diferentes)." });
    return;
  }
  // Uma dúvida da leitura só importa se o valor da imagem for usado.
  var unsure = doubts.filter(function(k){ return !base || !workoutFilled(base[k]); });
  // Tempos de km lidos com dúvida perdem para os calculados pelo percurso, e vice-versa.
  if (base && !entry.image && d.doubts.splits && got.splits.length) { base.splits = []; delete d.doubts.splits; }
  d.workout = base ? mergeWorkout(base, got) : got;
  if (!entry.image) ["type", "date", "time", "distance", "duration", "pace"].forEach(function(k){ delete d.doubts[k]; });
  unsure.forEach(function(k){ d.doubts[k] = true; });
  var shown = unsure.filter(function(k){ return k !== "pace"; }).length;
  d.files.push({ ok: true, text: entry.file.name + (shown ? ": " + plural(shown, "campo para conferir", "campos para conferir") : "") });
}

function saveTrainingDialog(){
  var d = trainingDialog;
  if (!d || !d.workout) return;
  var invalid = collectTrainingForm(), w = d.workout;
  d.error = invalid ? "Confira o campo “" + invalid + "”." : !w.date ? "Falta a data do treino." : w.date > today ? "A data está no futuro." : !w.duration ? "Falta a duração do treino." : "";
  if (d.error) { renderTrainingDialog(); return; }
  // O ritmo do relógio fica enquanto combinar com a distância e a duração do formulário.
  var pace = w.distance ? w.duration / w.distance : null;
  if (!pace) w.pace = null;
  else if (!w.pace || Math.abs(w.pace - pace) > pace * 0.02) w.pace = Math.floor(pace);
  w.id = d.editingId || makeId();
  w.source = w.source || "manual";
  var clean = validWorkouts([w])[0];
  var index = state.workouts.findIndex(function(x){ return x.id === clean.id; });
  if (index < 0) state.workouts.push(clean); else state.workouts[index] = clean;
  state.trainingSelected = clean.id;
  state.trainingType = "all";
  saveWorkouts();
  closeTrainingDialog();
  renderContent();
  showToast(d.editingId ? "Treino atualizado" : "Treino salvo");
}
function deleteWorkout(id){
  var index = state.workouts.findIndex(function(w){ return w.id === id; });
  if (index < 0) return;
  var removed = state.workouts.splice(index, 1)[0];
  if (state.trainingSelected === id) state.trainingSelected = null;
  saveWorkouts();
  renderContent();
  showToast("Treino excluído", { label: "Desfazer", run: function(){
    if (!loaded || workoutById(removed.id)) return;
    state.workouts.push(removed);
    state.trainingSelected = removed.id;
    saveWorkouts();
    renderContent();
  }});
}

/* ---------------- Eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "training-import") openTrainingDialog(null);
  else if (action === "training-edit") openTrainingDialog(el.getAttribute("data-id"));
  else if (action === "training-delete") deleteWorkout(el.getAttribute("data-id"));
  else if (action === "training-close") closeTrainingDialog();
  else if (action === "training-next") {
    var coach = document.getElementById("training-coach");
    if (coach) { coach.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" }); coach.focus({ preventScroll: true }); }
  }
  else if (action === "training-save") saveTrainingDialog();
  else if (action === "training-manual" && trainingDialog) {
    trainingDialog.workout = { source: "manual", type: "Corrida ao ar livre", date: today, series: {}, zones: [], splits: [], route: null };
    renderTrainingDialog();
    document.getElementById("training-distance").focus();
  }
});
document.addEventListener("change", function(e){
  if (e.target.id !== "training-files" || !trainingDialog) return;
  var files = Array.prototype.slice.call(e.target.files || []);
  if (files.length) readTrainingFiles(files);
});
["dragover", "dragleave", "drop"].forEach(function(type){
  document.addEventListener(type, function(e){
    var zone = e.target.closest ? e.target.closest(".aa-training-drop") : null;
    if (!zone || !trainingDialog) return;
    e.preventDefault();
    zone.classList.toggle("over", type === "dragover");
    if (type === "drop") { var files = Array.prototype.slice.call(e.dataTransfer.files || []); if (files.length) readTrainingFiles(files); }
  });
});
document.addEventListener("keydown", function(e){
  if (!trainingDialog) return;
  if (e.key === "Escape") closeTrainingDialog();
  else if (e.key === "Enter" && e.target.matches && e.target.matches(".aa-training-modal input[type=text]")) { e.preventDefault(); saveTrainingDialog(); }
});
