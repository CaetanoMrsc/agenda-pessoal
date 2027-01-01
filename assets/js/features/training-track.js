/* Leitor de percurso: arquivos TCX e GPX (Mi Fitness, Garmin, Strava…).

   O Mi Fitness exporta só hora e posição de cada segundo, mais a duração e a
   distância oficiais. Daqui saem o ritmo ao longo do treino, o tempo de cada km e
   o desenho do percurso. As coordenadas não são guardadas: fica apenas a forma do
   trajeto, sem o lugar. Se o arquivo trouxer FC ou cadência, elas também entram. */

var TRACK_SERIES_POINTS = 80;
var TRACK_ROUTE_POINTS = 320;
var TRACK_MAX_POINTS = 200000;

function trackAll(root, name){ return Array.prototype.slice.call(root.getElementsByTagNameNS("*", name)); }
function trackNumber(root, name){
  var el = root.getElementsByTagNameNS("*", name)[0];
  var n = el ? parseFloat(el.textContent) : NaN;
  return isFinite(n) ? n : null;
}
// "20270101Corrida ao ar livre" → "Corrida ao ar livre"
function trackType(text){
  var name = String(text || "").replace(/^\s*\d{8}[_\s-]*/, "").trim();
  return { Running: "Corrida", Biking: "Ciclismo", Walking: "Caminhada", Other: "" }[name] === undefined ? name : { Running: "Corrida", Biking: "Ciclismo", Walking: "Caminhada", Other: "" }[name];
}

function readTrackFile(text){
  var xml = new DOMParser().parseFromString(text, "application/xml");
  if (xml.getElementsByTagName("parsererror").length) throw new Error("formato");
  var root = xml.documentElement.localName, points, track = {};
  if (root === "TrainingCenterDatabase") {
    var laps = trackAll(xml, "Lap"), activity = trackAll(xml, "Activity")[0];
    var direct = function(lap, name){
      var el = Array.prototype.find.call(lap.children, function(c){ return c.localName === name; });
      return el ? parseFloat(el.textContent) || 0 : 0;
    };
    track.type = trackType(activity && activity.getAttribute("Sport"));
    track.start = laps[0] && laps[0].getAttribute("StartTime");
    track.duration = laps.reduce(function(sum, l){ return sum + direct(l, "TotalTimeSeconds"); }, 0);
    track.meters = laps.reduce(function(sum, l){ return sum + direct(l, "DistanceMeters"); }, 0);
    track.kcal = laps.reduce(function(sum, l){ return sum + direct(l, "Calories"); }, 0) || null;
    points = trackAll(xml, "Trackpoint").map(function(p){
      var hr = p.getElementsByTagNameNS("*", "HeartRateBpm")[0], time = p.getElementsByTagNameNS("*", "Time")[0];
      var cadence = trackNumber(p, "RunCadence");
      return { at: time ? Date.parse(time.textContent) : NaN, lat: trackNumber(p, "LatitudeDegrees"), lon: trackNumber(p, "LongitudeDegrees"),
        meters: trackNumber(p, "DistanceMeters"), hr: hr ? trackNumber(hr, "Value") : null, cadence: cadence == null ? null : cadence * 2 };
    });
  } else if (root === "gpx") {
    var trk = trackAll(xml, "trk")[0], type = trk && (trk.getElementsByTagNameNS("*", "type")[0] || trk.getElementsByTagNameNS("*", "name")[0]);
    var meta = trackAll(xml, "metadata")[0], metaTime = meta && meta.getElementsByTagNameNS("*", "time")[0];
    track.type = trackType(type && type.textContent);
    track.start = metaTime && metaTime.textContent;
    track.duration = trackNumber(xml, "totalTime") || 0;
    track.meters = trackNumber(xml, "totalDistance") || 0;
    points = trackAll(xml, "trkpt").map(function(p){
      var time = p.getElementsByTagNameNS("*", "time")[0], cadence = trackNumber(p, "cad");
      return { at: time ? Date.parse(time.textContent) : NaN, lat: parseFloat(p.getAttribute("lat")), lon: parseFloat(p.getAttribute("lon")),
        meters: null, hr: trackNumber(p, "hr"), cadence: cadence == null ? null : cadence * 2 };
    });
  } else throw new Error(root === "kml" ? "kml" : "formato");

  if (points.length > TRACK_MAX_POINTS) throw new Error("formato");
  points = dropRepeatedTrack(points.filter(function(p){ return isFinite(p.at) && isFinite(p.lat) && isFinite(p.lon) && p.lat != null && p.lon != null; }));
  return buildTrackWorkout(track, points);
}

/* O Mi Fitness grava o percurso duas vezes seguidas no mesmo arquivo, com os
   horários correndo direto: sem isto, o treino teria o dobro do tempo e da distância. */
function dropRepeatedTrack(points){
  var half = points.length / 2;
  if (half < 10 || half % 1) return points;
  for (var i = 0; i < half; i++) {
    if (points[i].lat !== points[i + half].lat || points[i].lon !== points[i + half].lon) return points;
  }
  return points.slice(0, half);
}

function buildTrackWorkout(track, points){
  if (!points.length && !(track.duration && track.meters)) throw new Error("vazio");
  var start = new Date(track.start ? Date.parse(track.start) : points[0].at);
  if (isNaN(start.getTime())) throw new Error("formato");
  var w = { source: "arquivo", type: track.type || "Treino", date: toISO(start), time: pad(start.getHours()) + ":" + pad(start.getMinutes()), kcal: track.kcal || null, splits: [], series: {}, route: null };
  var first = points.length ? points[0].at : 0;
  var span = points.length ? (points[points.length - 1].at - first) / 1000 : 0;
  w.duration = Math.round(track.duration || span);

  if (points.length > 10 && span > 0) {
    // Metros a partir do primeiro ponto; a Terra é plana o bastante num treino.
    var kx = 111320 * Math.cos(points[0].lat * Math.PI / 180), ky = 110574, total = 0;
    points.forEach(function(p, i){
      p.t = (p.at - first) / 1000;
      p.x = (p.lon - points[0].lon) * kx;
      p.y = (points[0].lat - p.lat) * ky; // y para baixo, como na tela
      if (i) total += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
      p.d = total;
    });
    var measured = points.every(function(p){ return p.meters != null; });
    if (measured) { total = points[points.length - 1].meters; points.forEach(function(p){ p.d = p.meters; }); }
    var meters = track.meters || total;
    // O GPS treme e soma uns metros a mais: a distância oficial dá a escala.
    if (total > 0) points.forEach(function(p){ p.d *= meters / total; });
    w.distance = Math.round(meters / 10) / 100;
    w.series.pace = trackPace(points, span);
    w.splits = trackSplits(points, meters);
    w.route = trackRoute(points, span);
    ["hr", "cadence"].forEach(function(key){
      var values = points.map(function(p){ return p[key]; }).filter(function(v){ return v > 0; });
      if (values.length < points.length * 0.3) return;
      w[key] = Math.round(values.reduce(function(a, b){ return a + b; }, 0) / values.length);
      w[key + "Max"] = Math.round(Math.max.apply(null, trackSample(points, span, key, 400).filter(Boolean)));
      w.series[key] = trackSample(points, span, key, TRACK_SERIES_POINTS);
    });
  } else w.distance = Math.round(track.meters / 10) / 100;
  w.pace = w.distance ? Math.floor(w.duration / w.distance) : null;
  return w;
}

// Valor de `key` no instante t, entre os dois pontos vizinhos.
function trackAt(points, t, key){
  var low = 0, high = points.length - 1;
  while (high - low > 1) { var mid = (low + high) >> 1; if (points[mid].t <= t) low = mid; else high = mid; }
  var a = points[low], b = points[high], share = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 0;
  return a[key] + (b[key] - a[key]) * share;
}
function trackSample(points, span, key, size){
  var sums = [], counts = [], i;
  for (i = 0; i < size; i++) { sums.push(0); counts.push(0); }
  points.forEach(function(p){
    if (!(p[key] > 0)) return;
    var slot = Math.min(size - 1, Math.floor(p.t / span * size));
    sums[slot] += p[key]; counts[slot]++;
  });
  return sums.map(function(s, k){ return counts[k] ? Math.round(s / counts[k]) : null; });
}
// Ritmo (s/km) em 80 instantes, medido numa janela em volta de cada um para alisar o GPS.
function trackPace(points, span){
  var out = [], reach = Math.max(6, span / TRACK_SERIES_POINTS * 0.75);
  for (var i = 0; i < TRACK_SERIES_POINTS; i++) {
    var t = (i + 0.5) / TRACK_SERIES_POINTS * span, a = Math.max(0, t - reach), b = Math.min(span, t + reach);
    var speed = (trackAt(points, b, "d") - trackAt(points, a, "d")) / (b - a);
    out.push(speed > 0.4 ? Math.round(1000 / speed) : null); // abaixo disso é parado
  }
  return out;
}
// Segundos de cada km completo.
function trackSplits(points, meters){
  var splits = [], previous = 0, next = 1000;
  for (var i = 1; i < points.length && next <= meters; i++) {
    while (points[i].d >= next && next <= meters) {
      var a = points[i - 1], b = points[i];
      var t = a.t + (b.d > a.d ? (next - a.d) / (b.d - a.d) : 0) * (b.t - a.t);
      splits.push(Math.round(t - previous));
      previous = t; next += 1000;
    }
  }
  return splits;
}
// Forma do percurso, encaixada numa caixa de até 1000 de lado: sem coordenadas.
function trackRoute(points, span){
  var xs = [], ys = [], i;
  for (i = 0; i < TRACK_ROUTE_POINTS; i++) {
    var t = i / (TRACK_ROUTE_POINTS - 1) * span;
    xs.push(trackAt(points, t, "x")); ys.push(trackAt(points, t, "y"));
  }
  var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys);
  var w = Math.max.apply(null, xs) - x0, h = Math.max.apply(null, ys) - y0, scale = 1000 / Math.max(w, h);
  if (!isFinite(scale) || Math.max(w, h) < 20) return null; // esteira ou parado
  var flat = [];
  for (i = 0; i < xs.length; i++) flat.push(Math.round((xs[i] - x0) * scale), Math.round((ys[i] - y0) * scale));
  return { w: Math.round(w * scale), h: Math.round(h * scale), points: flat };
}
