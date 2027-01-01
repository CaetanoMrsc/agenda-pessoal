/* Leitor da imagem de treino compartilhada pelo Mi Fitness.

   Tudo acontece neste aparelho: a imagem (que traz o mapa do percurso) não é
   enviada nem guardada. O reconhecimento de texto usa o Tesseract.js, baixado do
   mesmo CDN da biblioteca do Supabase só quando alguém importa um treino.

   A imagem é uma pilha de cartões cinza de formato fixo. Em vez de reconhecer a
   página inteira, o leitor acha cada cartão, recorta cada valor no lugar em que ele
   sempre está e reconhece só aquele recorte. As curvas saem dos pixels do gráfico.
   Medidas em "u": a largura da imagem vale 860 u, seja qual for a resolução.

   readTrainingImage(file, onProgress) → { workout, doubts: [campos a conferir] } */

var TRAINING_OCR_URL = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
var TRAINING_U = 860;
var TRAINING_PLOT = { left: 73, right: 750, height: 431 };
var TRAINING_SERIES_POINTS = 80;
var trainingOcrLoading = null;

function loadTrainingOcr(){
  if (window.Tesseract) return Promise.resolve();
  if (!trainingOcrLoading) trainingOcrLoading = new Promise(function(resolve, reject){
    var script = document.createElement("script");
    script.src = TRAINING_OCR_URL;
    script.onload = function(){ resolve(); };
    script.onerror = function(){ trainingOcrLoading = null; script.remove(); reject(new Error("ocr-indisponivel")); };
    document.head.appendChild(script);
  });
  return trainingOcrLoading;
}

/* ---------------- Imagem e cartões ---------------- */
function loadTrainingCanvas(file){
  return new Promise(function(resolve, reject){
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function(){
      URL.revokeObjectURL(url);
      // Largura de trabalho: no máximo 1080, para caber no limite de canvas do iPhone.
      var width = Math.min(1080, img.naturalWidth), height = Math.round(img.naturalHeight * width / img.naturalWidth);
      var canvas = document.createElement("canvas");
      canvas.width = width; canvas.height = height;
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx || height < width * 2) { reject(new Error("formato")); return; }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas);
    };
    img.onerror = function(){ URL.revokeObjectURL(url); reject(new Error("formato")); };
    img.src = url;
  });
}
function trainingPixels(canvas){
  var w = canvas.width, h = canvas.height, d = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  return {
    w: w, h: h, u: w / TRAINING_U,
    // Cor forte (linha, barra ou ícone), em oposição aos cinzas do cartão e do texto.
    vivid: function(x, y){
      var i = (y * w + x) * 4, max = Math.max(d[i], d[i+1], d[i+2]), min = Math.min(d[i], d[i+1], d[i+2]);
      return max > 95 && max - min > 60;
    },
    // Linhas finas perdem cor quando a imagem foi reduzida: limiar mais baixo que o de `vivid`.
    line: function(x, y){ var i = (y * w + x) * 4, max = Math.max(d[i], d[i+1], d[i+2]); return max > 75 && max - Math.min(d[i], d[i+1], d[i+2]) > 42; },
    green: function(x, y){ var i = (y * w + x) * 4; return d[i+1] > 140 && d[i+1] - d[i] > 60 && d[i+1] - d[i+2] > 60; },
    chroma: function(x, y){ var i = (y * w + x) * 4; return Math.max(d[i], d[i+1], d[i+2]) - Math.min(d[i], d[i+1], d[i+2]); },
    card: function(x, y){
      var i = (y * w + x) * 4, max = Math.max(d[i], d[i+1], d[i+2]), min = Math.min(d[i], d[i+1], d[i+2]);
      return max > 18 && max < 54 && max - min < 16; // folga para o ruído do JPEG
    }
  };
}
// Cartões na vertical: trechos em que a margem esquerda tem o cinza do cartão.
function findTrainingCards(px){
  var x = Math.round(48 * px.u), runs = [], start = -1, gap = Math.ceil(18 * px.u), last = -1;
  for (var y = 0; y < px.h; y++) {
    if (px.card(x, y)) { if (start < 0) start = y; last = y; }
    else if (start >= 0 && y - last > gap) { runs.push([start, last]); start = -1; }
  }
  if (start >= 0) runs.push([start, last]);
  return runs.filter(function(r){ return r[1] - r[0] > 220 * px.u; }).map(function(r){
    var icon = trainingIconCenter(px, r);
    return { top: r[0], bottom: r[1], icon: icon, bar: icon == null ? trainingHeaderBar(px, r) : null };
  });
}
// Centro do ícone redondo ao lado do título: a âncora de todas as medidas do cartão.
function trainingIconCenter(px, run){
  var u = px.u, limit = Math.min(px.h - 1, Math.round(run[0] + 150 * u)), x0 = Math.round(74 * u), x1 = Math.round(140 * u), first = -1, last = -1;
  // Começa um pouco acima (o canto arredondado esconde o topo do cartão) e pula manchas do mapa.
  for (var y = Math.max(0, Math.round(run[0] - 30 * u)); y <= limit; y++) {
    var n = 0;
    for (var x = x0; x < x1; x++) if (px.vivid(x, y)) n++;
    if (n > (x1 - x0) * 0.25) { if (first < 0) first = y; last = y; }
    if (first >= 0 && (y - last > 12 * u || y === limit)) {
      if (last - first > 35 * u && last - first < 100 * u) return (first + last) / 2;
      first = -1;
    }
  }
  return null;
}
// Faixa colorida do cartão do resumo (o único sem ícone): a linha com mais cor, de ponta a ponta.
function trainingHeaderBar(px, run){
  var x0 = Math.round(75 * px.u), x1 = Math.round(795 * px.u), counts = [], y;
  for (y = run[0]; y <= run[1]; y++) {
    var n = 0;
    for (var x = x0; x < x1; x++) if (px.chroma(x, y) > 32) n++;
    counts.push(n);
  }
  var best = Math.max.apply(null, counts);
  if (best < (x1 - x0) * 0.6) return null;
  var rows = counts.map(function(n, index){ return n > best * 0.85 ? run[0] + index : -1; }).filter(function(v){ return v >= 0; });
  return (rows[0] + rows[rows.length - 1]) / 2;
}

/* ---------------- Recortes para o reconhecimento de texto ---------------- */
/* Recorta, amplia e deixa preto no branco. `floor` (0 a 1) apaga o que for mais
   apagado que essa fração do texto mais claro: tira as unidades em cinza ("kcal").
   `tall` corta as unidades claras, mas menores, depois do número ("km", "ml/kg/min"). */
function trainingCell(canvas, box, opts){
  var u = canvas.width / TRAINING_U, scale = opts.scale;
  var w = Math.round(box.w * scale), h = Math.round(box.h * scale), pad = 24;
  var small = document.createElement("canvas");
  small.width = w; small.height = h;
  var sctx = small.getContext("2d", { willReadFrequently: true });
  sctx.imageSmoothingQuality = "high";
  sctx.drawImage(canvas, box.x * u, box.y, box.w * u, box.h * u, 0, 0, w, h);
  var image = sctx.getImageData(0, 0, w, h), d = image.data, gray = new Float32Array(w * h), i;
  for (i = 0; i < gray.length; i++) gray[i] = opts.red ? d[i*4] : Math.max(d[i*4], d[i*4+1], d[i*4+2]);
  var sorted = Array.prototype.slice.call(gray).sort(function(a, b){ return a - b; });
  var back = sorted[Math.floor(sorted.length * 0.3)], top = sorted[Math.floor(sorted.length * 0.995)];
  if (top - back < 18) return null; // recorte vazio
  var low = back + (top - back) * opts.floor, high = back + (top - back) * Math.min(0.95, opts.floor + 0.45);
  for (i = 0; i < gray.length; i++) gray[i] = Math.min(1, Math.max(0, (gray[i] - low) / (high - low)));
  var cut = opts.tall ? trainingTallEnd(gray, w, h) : w;
  for (i = 0; i < gray.length; i++) {
    var v = i % w < cut ? 255 - Math.round(gray[i] * 255) : 255;
    d[i*4] = d[i*4+1] = d[i*4+2] = v; d[i*4+3] = 255;
  }
  sctx.putImageData(image, 0, 0);
  var out = document.createElement("canvas");
  out.width = w + pad * 2; out.height = h + pad * 2;
  var octx = out.getContext("2d");
  octx.fillStyle = "#FFFFFF"; octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(small, pad, pad);
  return out;
}
// Coluna onde terminam os algarismos altos e começa a unidade menor.
function trainingTallEnd(gray, w, h){
  var parts = [], part = null, x, y;
  for (x = 0; x < w; x++) {
    var top = -1, bottom = -1;
    for (y = 0; y < h; y++) if (gray[y * w + x] > 0.35) { if (top < 0) top = y; bottom = y; }
    if (top < 0) { part = null; continue; }
    if (!part) { part = { x: x, top: top, bottom: bottom }; parts.push(part); }
    part.top = Math.min(part.top, top); part.bottom = Math.max(part.bottom, bottom);
  }
  if (!parts.length) return w;
  var tall = Math.max.apply(null, parts.map(function(p){ return p.bottom - p.top; }));
  var unit = parts.find(function(p, index){ var size = p.bottom - p.top; return index && size > tall * 0.4 && size < tall * 0.8; });
  return unit ? unit.x : w;
}

/* ---------------- Texto → número ---------------- */
function trainingDigits(text){ return String(text || "").replace(/[OoQD]/g, "0").replace(/[lI|]/g, "1").replace(/\D/g, ""); }
function parseTrainingText(kind, text){
  var digits = trainingDigits(text), n, m;
  if (!digits) return null;
  if (kind === "int") { m = /\d+/.exec(String(text).replace(/[OoQ]/g, "0").replace(/(\d)[.\s](?=\d{3})/g, "$1")); return m ? Number(m[0]) : null; }
  if (kind === "distance") { // sempre duas casas
    m = /(\d+)[.,](\d{2})/.exec(text);
    return m ? Number(m[1] + "." + m[2]) : digits.length > 2 ? Number(digits) / 100 : null;
  }
  if (kind === "effect") { n = Number(digits.slice(0, 2)) / (digits.length > 1 ? 10 : 1); return n <= 5 ? n : null; } // 0,0 a 5,0
  if (kind === "duration") {
    if (digits.length !== 6) return null;
    var h = Number(digits.slice(0, 2)), min = Number(digits.slice(2, 4)), s = Number(digits.slice(4));
    return min < 60 && s < 60 ? h * 3600 + min * 60 + s : null;
  }
  if (kind === "pace") {
    m = /(\d{1,2})\D+(\d{2})/.exec(text);
    if (!m && (digits.length === 3 || digits.length === 4)) m = [0, digits.slice(0, -2), digits.slice(-2)];
    return m && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null;
  }
  if (kind === "date") {
    if (digits.length !== 12) return null;
    var iso = digits.slice(4, 8) + "-" + digits.slice(2, 4) + "-" + digits.slice(0, 2), time = digits.slice(8, 10) + ":" + digits.slice(10);
    return toISO(fromISO(iso)) === iso && time < "24:00" && digits.slice(10) < "60" ? { date: iso, time: time } : null;
  }
  return null;
}

/* ---------------- Curvas ---------------- */
/* Uma altura por coluna do gráfico (null onde não há linha), já sem a linha
   tracejada da média. A escala sai do próprio desenho: o ponto mais alto é o valor
   máximo escrito no cartão e a base do gráfico é `base` (0, ou 40 na FC). */
function readTrainingCurve(px, top, spec){
  var u = px.u, x0 = Math.round(TRAINING_PLOT.left * u), x1 = Math.round(TRAINING_PLOT.right * u);
  var y0 = Math.round(top), y1 = Math.min(px.h - 1, Math.round(top + TRAINING_PLOT.height * u)), columns = [], x, y;
  var edge = Math.max(1, Math.round(4 * u));
  for (x = x0 + edge; x <= x1 - edge; x++) {
    var ys = [];
    for (y = y0 + 1; y < y1 - 2; y++) if (spec.area ? px.vivid(x, y) : px.line(x, y)) ys.push(y);
    columns.push(ys);
  }
  var tops = columns.filter(function(c){ return c.length; }).map(function(c){ return c[0]; });
  if (tops.length < columns.length * 0.4) return null;
  var peak = Math.min.apply(null, tops), scale = (spec.max - spec.base) / (y1 - peak);
  var dash = y1 - (spec.avg - spec.base) / scale, band = Math.max(1.5, 5 * u);
  var values = columns.map(function(c){
    if (!c.length) return null;
    var line = spec.area ? c : c.filter(function(v){ return Math.abs(v - dash) > band; });
    if (!line.length) return spec.avg; // a curva está em cima da média
    return spec.base + (y1 - (spec.area ? line[0] : line[Math.floor(line.length / 2)])) * scale;
  });
  var out = [];
  for (var i = 0; i < TRAINING_SERIES_POINTS; i++) {
    var a = Math.floor(i * values.length / TRAINING_SERIES_POINTS), b = Math.max(a + 1, Math.floor((i + 1) * values.length / TRAINING_SERIES_POINTS));
    var slice = values.slice(a, b).filter(function(v){ return v != null; }).sort(function(p, q){ return p - q; });
    out.push(slice.length ? slice[Math.floor(slice.length / 2)] : null);
  }
  // Falhas curtas no traço (linha fina ou por cima da média): liga os dois lados.
  for (i = 1; i < out.length; i++) {
    if (out[i] != null || out[i - 1] == null) continue;
    var next = i;
    while (next < out.length && out[next] == null) next++;
    if (next < out.length && next - i <= 5) for (var k = i; k < next; k++) out[k] = out[i - 1] + (out[next] - out[i - 1]) * (k - i + 1) / (next - i + 1);
  }
  return out;
}
// Barras verdes do ritmo por km: [{ y, width }]; a largura é proporcional ao tempo do km.
function readTrainingSplitBars(px, icon, bottom){
  var u = px.u, x = Math.round(172 * u), bars = [], start = -1;
  for (var y = Math.round(icon + 125 * u); y <= bottom; y++) {
    var on = y < bottom && px.green(x, y);
    if (on && start < 0) start = y;
    if (!on && start >= 0) {
      if (y - start > 15 * u) {
        var mid = Math.round(start + (y - start) * 0.82), end = x;
        while (end < px.w - 1 && px.green(end, mid)) end++;
        bars.push({ y: (start + y) / 2, width: end - 163 * u });
      }
      start = -1;
    }
  }
  return bars;
}

// Arco do efeito do treino: 0 a 5 em 270 graus. Serve para conferir o número lido.
function readTrainingGauge(px, icon, cx){
  var on = 0, total = 0;
  for (var a = 138; a <= 402; a += 2) {
    var hit = false;
    for (var r = 116; r <= 138 && !hit; r += 4) {
      var x = Math.round((cx + r * Math.cos(a * Math.PI / 180)) * px.u), y = Math.round(icon + (252 + r * Math.sin(a * Math.PI / 180)) * px.u);
      hit = y < px.h && px.green(x, y);
    }
    total++;
    if (hit) on++;
  }
  return on ? on / total * 5 : null;
}
// Largura da barra de cada zona, proporcional ao tempo nela.
function readTrainingZoneBar(px, icon, row){
  var y = Math.round(icon + (802 + row * 66.5) * px.u), x = Math.round(252 * px.u), end = x;
  while (end < 640 * px.u && px.line(end, y)) end++;
  return (end - x) / px.u;
}

/* ---------------- Leitura completa ---------------- */
// Dois jeitos de recortar o mesmo valor: se as duas leituras não baterem, o campo fica em dúvida.
var TRAINING_SECOND_LOOK = { floor: 0.14, scale: 1.35 };
var TRAINING_TITLES = [["zones", /FREQ|CARD|BPM/], ["splits", /POR\s*KM/], ["pace", /RITMO/], ["cadence", /CAD/], ["stride", /PASSAD/], ["effect", /EFEIT|TREIN/], ["source", /FONTE/]];
var TRAINING_ORDER = ["zones", "pace", "splits", "cadence", "stride", "effect", "source"];
// Nomes de atividade: uma leitura com poucas letras trocadas vira o nome certo.
var TRAINING_TYPES = ["Corrida ao ar livre", "Corrida em esteira", "Corrida em trilha", "Caminhada ao ar livre", "Caminhada", "Ciclismo ao ar livre", "Ciclismo indoor", "Trilha", "Natação em piscina", "Treino de força", "Treinamento livre", "Elíptico", "Remo", "Futebol"];
function trainingDistance(a, b){ // letras a trocar, tirar ou pôr (Levenshtein)
  var row = [], i, j;
  for (j = 0; j <= b.length; j++) row.push(j);
  for (i = 1; i <= a.length; i++) {
    var diagonal = row[0];
    row[0] = i;
    for (j = 1; j <= b.length; j++) {
      var above = row[j];
      row[j] = Math.min(above + 1, row[j - 1] + 1, diagonal + (a[i - 1] === b[j - 1] ? 0 : 1));
      diagonal = above;
    }
  }
  return row[b.length];
}
function trainingTypeName(text){
  var best = null, score = 1, plain = qcNormalize(text);
  TRAINING_TYPES.forEach(function(name){
    var d = trainingDistance(plain, qcNormalize(name)) / Math.max(plain.length, name.length, 1);
    if (d < score) { score = d; best = name; }
  });
  return { name: score <= 0.5 ? best : text, exact: score <= 0.12 };
}
function trainingCardKind(title){
  var text = qcNormalize(title || "").toUpperCase();
  var hit = TRAINING_TITLES.find(function(t){ return t[1].test(text); });
  return hit ? hit[0] : null;
}
// Sem título legível, vale a ordem em que o Mi Fitness empilha os cartões.
function nextTrainingKind(previous){
  return TRAINING_ORDER[TRAINING_ORDER.indexOf(previous) + 1] || null;
}

async function readTrainingImage(file, onProgress){
  var canvas = await loadTrainingCanvas(file), px = trainingPixels(canvas), u = px.u;
  var cards = findTrainingCards(px);
  var header = cards.find(function(c){ return c.bar != null; });
  if (!header) throw new Error("formato");
  await loadTrainingOcr();
  var step = 0, worker;
  try { worker = await Tesseract.createWorker("por"); }
  catch(e){ throw new Error("ocr-indisponivel"); } // sem internet na primeira vez: o idioma é baixado uma vez só
  var w = { source: "mifitness", zones: [], splits: [], series: {} }, doubts = [], previous = null;
  async function read(box, opts){
    var cell = trainingCell(canvas, box, opts);
    onProgress(Math.min(0.97, ++step / (cards.length * 11)));
    if (!cell) return { text: "", confidence: 0 };
    // Como texto, e não o canvas: toBlob() quase para quando o app fica em segundo plano.
    var result = await worker.recognize(cell.toDataURL("image/png"));
    return { text: result.data.text.trim(), confidence: result.data.confidence };
  }
  // y é o centro do texto, em u a partir da âncora do cartão.
  async function value(field, kind, anchor, x, y, width, opts){
    opts = Object.assign({ height: 62, scale: 1.7, floor: 0.6 }, opts || {});
    var box = { x: x, y: anchor + (y - opts.height / 2) * u, w: width, h: opts.height };
    var other = Object.assign({}, opts, { floor: Math.max(0.2, opts.floor - TRAINING_SECOND_LOOK.floor), scale: opts.scale * TRAINING_SECOND_LOOK.scale });
    var looks = [];
    async function look(settings){
      var got = await read(box, settings);
      var parsed = parseTrainingText(kind, got.text);
      if (parsed != null) looks.push({ value: parsed, key: JSON.stringify(parsed), confidence: got.confidence });
    }
    await look(opts);
    await look(other);
    // Duas leituras iguais bastam; se não baterem, uma terceira desempata.
    if (looks.length < 2 || looks[0].key !== looks[1].key) await look(Object.assign({}, opts, { floor: opts.floor - 0.07, scale: opts.scale * 0.8 }));
    var agreed = looks.find(function(l, index){ return looks.some(function(other, k){ return k > index && other.key === l.key; }); });
    if (field && !agreed) doubts.push(field);
    var best = agreed || looks.sort(function(p, q){ return q.confidence - p.confidence; })[0];
    return best ? best.value : null;
  }
  try {
    await worker.setParameters({ tessedit_pageseg_mode: "7" });
    var bar = header.bar, text = { height: 46, scale: 3, floor: 0.3 };
    var title = await read({ x: 62, y: bar - 247 * u, w: 440, h: 46 }, text);
    w.type = title.text.replace(/^.*?[|Il\]\[/]\s*(?=[A-ZÀ-Ú])/, "").replace(/^Mi\s*Fitness\s*/i, "").trim();
    var type = trainingTypeName(w.type);
    w.type = type.name;
    if (!w.type || (!type.exact && title.confidence < 75)) doubts.push("type");
    w.distance = await value("distance", "distance", bar, 62, -91, 290, { height: 104, scale: 1, tall: true });
    var when = await value("date", "date", bar, 540, -64, 260, { height: 40, scale: 3.4, floor: 0.35 });
    if (when) { w.date = when.date; w.time = when.time; }
    w.duration = await value("duration", "duration", bar, 62, 72, 255);
    w.kcal = await value("kcal", "int", bar, 322, 72, 250);
    w.kcalTotal = await value("kcalTotal", "int", bar, 577, 72, 220);
    w.pace = await value("pace", "pace", bar, 62, 214, 255);
    w.hr = await value("hr", "int", bar, 322, 214, 250);
    w.steps = await value("steps", "int", bar, 577, 214, 220);

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i], icon = card.icon;
      if (icon == null || card === header) continue;
      var kind = trainingCardKind((await read({ x: 150, y: icon - 24 * u, w: 420, h: 50 }, text)).text);
      if (!kind || cards.some(function(other){ return other.kind === kind; })) kind = nextTrainingKind(previous);
      previous = kind;
      if (kind === "zones") {
        w.hrMax = await value("hrMax", "int", icon, 540, 92, 200);
        w.zoneBars = [];
        for (var z = 0; z < 5; z++) w.zoneBars.push(readTrainingZoneBar(px, icon, z));
        for (z = 0; z < 5; z++) w.zones.push(await value("zones", "duration", icon, 645, 802 + z * 66.5, 150, { height: 42, scale: 3, floor: 0.4 }));
      } else if (kind === "pace") {
        w.paceMax = await value("paceMax", "pace", icon, 540, 92, 200);
      } else if (kind === "splits") {
        var bars = readTrainingSplitBars(px, icon, card.bottom);
        for (var b = 0; b < bars.length; b++) {
          var seconds = await value("splits", "pace", bars[b].y, 168, 0, 90, { height: 30, scale: 4.5, floor: 0.45, red: true });
          w.splits.push({ seconds: seconds, width: bars[b].width });
        }
      } else if (kind === "cadence" || kind === "stride") {
        w[kind] = await value(kind, "int", icon, 130, 92, 200);
        w[kind + "Max"] = await value(kind + "Max", "int", icon, 540, 92, 200);
      } else if (kind === "effect") {
        w.aerobic = await value("aerobic", "effect", icon, 165, 235, 130);
        w.anaerobic = await value("anaerobic", "effect", icon, 570, 235, 130);
        [["aerobic", 230], ["anaerobic", 638]].forEach(function(g){
          var arc = readTrainingGauge(px, icon, g[1]);
          if (arc == null) return;
          // O arco confirma a leitura: a dúvida sai.
          if (w[g[0]] != null && Math.abs(w[g[0]] - arc) <= 0.12) doubts = doubts.filter(function(f){ return f !== g[0]; });
          if (w[g[0]] == null || Math.abs(w[g[0]] - arc) > 0.3) { w[g[0]] = Math.round(arc * 10) / 10; doubts.push(g[0]); }
        });
        w.vo2 = await value("vo2", "int", icon, 62, 625, 200, { tall: true });
        w.load = await value("load", "int", icon, 450, 625, 200);
        w.recovery = await value("recovery", "int", icon, 62, 786, 150, { tall: true });
        w.vitality = await value("vitality", "int", icon, 450, 786, 200);
      } else if (kind === "source") {
        w.device = (await read({ x: 200, y: icon + 135 * u, w: 420, h: 54 }, text)).text.replace(/!/g, "").replace(/\bX[l1]ao/, "Xiao").trim();
      }
      card.kind = kind;
    }
  } finally {
    worker.terminate();
  }
  checkTrainingReading(w, doubts);
  cards.forEach(function(card){
    var spec = card.kind === "zones" && w.hr && w.hrMax ? { key: "hr", offset: 232, base: 40, avg: w.hr, max: w.hrMax }
      : card.kind === "pace" && w.pace && w.paceMax ? { key: "pace", offset: 234, base: 0, avg: 1000 / w.pace, max: 1000 / w.paceMax, area: true }
      : card.kind === "cadence" && w.cadence && w.cadenceMax ? { key: "cadence", offset: 203, base: 0, avg: w.cadence, max: w.cadenceMax } : null;
    var curve = spec && readTrainingCurve(px, card.icon + spec.offset * u, spec);
    // O gráfico de ritmo é linear em velocidade; guarda em segundos por km.
    if (curve) w.series[spec.key] = curve.map(function(v){ return v == null ? null : spec.key === "pace" ? (v > 0.4 ? Math.round(1000 / v) : null) : Math.round(v); });
  });
  onProgress(1);
  return { workout: w, doubts: doubts.filter(function(f, index){ return doubts.indexOf(f) === index; }) };
}

// Confere os números entre si: um campo errado costuma destoar dos outros.
function checkTrainingReading(w, doubts){
  if (w.distance && w.pace && !w.duration) { w.duration = Math.round(w.distance * w.pace); doubts.push("duration"); }
  if (w.distance && w.duration) {
    var pace = w.duration / w.distance;
    if (!w.pace) w.pace = Math.round(pace);
    else if (Math.abs(pace - w.pace) > w.pace * 0.03) doubts.push("pace", "distance", "duration");
  }
  if (w.hr && w.hrMax && w.hrMax < w.hr) doubts.push("hr", "hrMax");
  /* Zonas: o tempo é proporcional à barra. Um texto que não bate com a barra dele
     (ou que faltou) é trocado pela estimativa e fica marcado para conferir. */
  var bars = w.zoneBars || [], barTotal = bars.reduce(function(sum, b){ return sum + b; }, 0);
  delete w.zoneBars;
  var perBar = bars.map(function(b, i){ return b > 12 && w.zones[i] ? w.zones[i] / b : 0; }).filter(Boolean).sort(function(a, b){ return a - b; });
  var zoneRatio = perBar.length ? perBar[Math.floor(perBar.length / 2)] : 0;
  if (barTotal && w.duration && (!zoneRatio || Math.abs(zoneRatio * barTotal - w.duration) > w.duration * 0.15)) zoneRatio = w.duration / barTotal;
  w.zones = w.zones.map(function(z, i){
    var guess = zoneRatio * bars[i];
    if (z != null && (!zoneRatio || Math.abs(z - guess) <= Math.max(guess * 0.12, zoneRatio * 9))) return z;
    doubts.push("zones");
    return zoneRatio ? Math.round(guess) : null;
  });
  if (!w.zones.length || w.zones.some(function(z){ return z == null; })) { doubts.push("zones"); w.zones = []; }
  var zoneTotal = w.zones.reduce(function(sum, z){ return sum + (z || 0); }, 0);
  if (w.duration && zoneTotal > w.duration * 1.02) doubts.push("zones");
  // Relações que valem em qualquer treino: destoou, pede conferência.
  if (w.kcal && w.kcalTotal && (w.kcalTotal < w.kcal || w.kcalTotal > w.kcal * 2.5)) doubts.push("kcal", "kcalTotal");
  if (w.steps && w.cadence && w.duration && Math.abs(w.cadence * w.duration / 60 / w.steps - 1) > 0.15) doubts.push("steps", "cadence");
  if (w.steps && w.stride && w.distance && Math.abs(w.distance * 100000 / w.steps / w.stride - 1) > 0.2) doubts.push("stride");
  if (w.pace && w.paceMax && w.paceMax > w.pace) doubts.push("paceMax");
  [["cadence", "cadenceMax"], ["stride", "strideMax"]].forEach(function(p){ if (w[p[0]] && w[p[1]] && w[p[1]] < w[p[0]]) doubts.push(p[1]); });
  /* Ritmo por km: a largura das barras é proporcional ao tempo. A escala vem dos
     textos lidos (mediana); um texto que não bate com a barra dele é trocado por ela. */
  var ratios = w.splits.filter(function(s){ return s.seconds; }).map(function(s){ return s.seconds / s.width; }).sort(function(a, b){ return a - b; });
  var widths = w.splits.reduce(function(sum, s){ return sum + s.width; }, 0);
  var byTotal = w.pace && widths ? w.pace * w.splits.length / widths : 0;
  var ratio = ratios.length ? ratios[Math.floor(ratios.length / 2)] : byTotal;
  if (byTotal && Math.abs(ratio - byTotal) > byTotal * 0.15) ratio = byTotal;
  w.splits = w.splits.map(function(s){
    if (s.seconds && Math.abs(s.seconds / s.width - ratio) <= ratio * 0.03) return s.seconds;
    doubts.push("splits");
    return ratio ? Math.round(s.width * ratio) : null;
  }).filter(Boolean);
  // Tempos que somados não dão o ritmo do treino: melhor nenhum do que errados.
  var splitTotal = w.splits.reduce(function(sum, s){ return sum + s; }, 0);
  if (w.splits.length && w.pace && (Math.abs(splitTotal / w.splits.length / w.pace - 1) > 0.12 || Math.min.apply(null, w.splits) < w.pace * 0.5)) { w.splits = []; doubts.push("splits"); }
}
