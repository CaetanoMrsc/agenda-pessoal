/* ---------------- Constantes ---------------- */
var PALETTE = ["#E5484D","#E56B5D","#E87922","#C96A3D","#D49A00","#B89B16","#46A758","#3E7C59","#2AAFA3","#258F9C","#3478F6","#2997C8","#3158B7","#5750C9","#7E57C2","#9B51C7","#C23A9A","#D9468A","#C94F76","#9A6842","#59636E","#7A7F87","#52606D","#7A5C9E"];
var DEFAULT_CATEGORIES = [
  { id: "estudos", name: "Estudos", color: PALETTE[10] },
  { id: "trabalho", name: "Trabalho", color: PALETTE[14] },
  { id: "pessoal", name: "Pessoal", color: PALETTE[6] },
  { id: "projetos", name: "Projetos", color: PALETTE[2] }
];
var NOTE_COLORS = [
  "#FFF3A3", "#FFD1DC", "#C9E7FF", "#D4F5D4", "#FFDDB3", "#E3D7FF",
  "#F7C9A9", "#F5B8B8", "#E9C8F2", "#D2D7FF", "#BFE8E5", "#C8E9C2",
  "#F1E2B8", "#F2D6C9", "#D6E2F0", "#E5E5E5", "#C8D5C0", "#E8C6C8"
];
var NOTE_COLOR_NAMES = [
  "Amarelo", "Rosa", "Azul", "Verde", "Pêssego", "Lilás",
  "Terracota", "Coral", "Lavanda", "Índigo claro", "Turquesa", "Menta",
  "Areia", "Salmão", "Cinza azulado", "Cinza", "Sálvia", "Rosa antigo"
];
var DEFAULT_ACCENT = "broncos";
var ACCENT_PRESETS = {
  broncos: { light: "#FB4F14", dark: "#FF6A33" },
  amber:  { light: "#9A5B00", dark: "#E3A13B" },
  graphite: { light: "#16181B", dark: "#E7E9EC" },
  blue:   { light: "#007AFF", dark: "#0A84FF" },
  indigo: { light: "#5856D6", dark: "#5E5CE6" },
  purple: { light: "#AF52DE", dark: "#BF5AF2" },
  pink:   { light: "#FF2D55", dark: "#FF375F" },
  red:    { light: "#FF3B30", dark: "#FF453A" },
  orange: { light: "#FF9500", dark: "#FF9F0A" },
  green:  { light: "#34C759", dark: "#32D74B" },
  teal:   { light: "#30B0C7", dark: "#40C8DE" }
};
function hexToRgba(hex, alpha){
  var h = hex.replace("#","");
  var r = parseInt(h.substring(0,2),16), g = parseInt(h.substring(2,4),16), b = parseInt(h.substring(4,6),16);
  return "rgba("+r+","+g+","+b+","+alpha+")";
}
var ACCENT_LABELS = {
  broncos: "Broncos", amber: "Âmbar", graphite: "Grafite", blue: "Azul", indigo: "Índigo", purple: "Roxo",
  pink: "Rosa", red: "Vermelho", orange: "Laranja", green: "Verde", teal: "Turquesa"
};
function accentHex(key){
  var preset = ACCENT_PRESETS[key] || ACCENT_PRESETS[DEFAULT_ACCENT];
  return state.theme === "dark" ? preset.dark : preset.light;
}
// Escolhe texto claro ou escuro sobre a cor de destaque (luminância relativa WCAG).
function readableTextOn(hex){
  var h = hex.replace("#","");
  var lin = [0,2,4].map(function(i){
    var c = parseInt(h.substring(i,i+2),16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  var lum = 0.2126*lin[0] + 0.7152*lin[1] + 0.0722*lin[2];
  return (lum + 0.05) / 0.05 > 1.05 / (lum + 0.05) ? "#0B1F3A" : "#FFFFFF";
}
function applyAccentColor(){
  var hex = accentHex(state.accentColor);
  document.documentElement.style.setProperty("--accent", hex);
  document.documentElement.style.setProperty("--on-accent", readableTextOn(hex));
  document.documentElement.style.setProperty("--accent-soft", hexToRgba(hex, state.theme === "dark" ? 0.16 : 0.10));
}
/* Cor de categoria como deve aparecer na tela. A cor salva não muda: no tema
   escuro, cores muito escuras (azul-marinho, grafite) são clareadas até ficarem
   visíveis contra o fundo; no claro, cores muito claras são escurecidas. */
var uiColorCache = {};
function uiColor(color){
  if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  var dark = state.theme === "dark";
  var key = (dark ? "d" : "l") + color;
  // Fundo do tema Mile High: claro #F1F4F8, escuro #0A1628.
  if (uiColorCache[key]) return uiColorCache[key];
  var r = parseInt(color.slice(1, 3), 16) / 255, g = parseInt(color.slice(3, 5), 16) / 255, b = parseInt(color.slice(5, 7), 16) / 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, h = 0, s = 0;
  if (max !== min) {
    var d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  function channel(t){
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, pp = 2 * l - q;
    if (t < 0) t += 1; if (t > 1) t -= 1;
    return t < 1/6 ? pp + (q - pp) * 6 * t : t < 1/2 ? q : t < 2/3 ? pp + (q - pp) * (2/3 - t) * 6 : pp;
  }
  function rgb(){ return s === 0 ? [l, l, l] : [channel(h + 1/3), channel(h), channel(h - 1/3)]; }
  function luminance(c){
    var lin = c.map(function(v){ return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }
  var background = dark ? 0.0065 : 0.89; // luminância de --bg em cada tema
  var wanted = dark ? 3.2 : 1.35;        // contraste mínimo com o fundo
  var current = rgb();
  for (var i = 0; i < 24; i++) {
    var lum = luminance(current);
    var contrast = dark ? (lum + 0.05) / (background + 0.05) : (background + 0.05) / (lum + 0.05);
    if (contrast >= wanted) break;
    l = Math.max(0, Math.min(1, l + (dark ? 0.035 : -0.035)));
    current = rgb();
  }
  var out = "#" + current.map(function(v){ return Math.round(v * 255).toString(16).padStart(2, "0"); }).join("").toUpperCase();
  uiColorCache[key] = out;
  return out;
}
var FIN_DEFAULT_CATEGORIES = [
  { id: "alimentacao", name: "Alimentação", color: PALETTE[4], budget: null },
  { id: "transporte", name: "Transporte", color: PALETTE[0], budget: null },
  { id: "moradia", name: "Moradia", color: PALETTE[5], budget: null },
  { id: "lazer", name: "Lazer", color: PALETTE[3], budget: null },
  { id: "faculdade", name: "Faculdade", color: PALETTE[7], budget: null },
  { id: "salario", name: "Salário", color: PALETTE[2], budget: null },
  { id: "outros", name: "Outros", color: PALETTE[6], budget: null }
];
// Monograma do menu lateral; ao passar o mouse, dá lugar ao dia de hoje.
var BRAND_INITIALS = "CM";
var WEEKDAYS =["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
var MONTHS = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
var WEEKDAY_LONG = ["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];

var ICONS = {
  clock: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
  search: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>',
  dashboard: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  home: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/><path d="M10 20v-5.5h4V20"/></svg>',
  calendar: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  tasks: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
  sun: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  plus: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  x: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  trash: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  check: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" style="width:12px;height:12px"><polyline points="20 6 9 17 4 12"/></svg>',
  left: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="15 18 9 12 15 6"/></svg>',
  right: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:14px;height:14px"><polyline points="9 18 15 12 9 6"/></svg>',
  wallet: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/></svg>',
  notes: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></svg>',
  school: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11.5V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-4.5"/><line x1="22" y1="9" x2="22" y2="15"/></svg>',
  timer: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="7.5"/><polyline points="12 10.5 12 14 14.5 15.5"/><line x1="9.5" y1="2.5" x2="14.5" y2="2.5"/><line x1="12" y1="2.5" x2="12" y2="6.5"/></svg>',
  training: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 12 7 12 10 4 14 20 17 12 22 12"/></svg>',
  play: '<svg class="aa-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="7 4.5 19 12 7 19.5"/></svg>',
  pause: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><line x1="8.5" y1="5" x2="8.5" y2="19"/><line x1="15.5" y1="5" x2="15.5" y2="19"/></svg>',
  stop: '<svg class="aa-icon" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
  cloud: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 0 0 .5-8.97A6 6 0 0 0 6.34 11.1 4 4 0 0 0 7 19z"/></svg>',
  alert: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  logout: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  undo: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 7 3 13 9 13"/><path d="M3 13a9 9 0 1 0 3-7.7L3 8"/></svg>',
  justify: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
  bullets: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
  archive: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="4.5" rx="1"/><path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5"/><line x1="10" y1="12.5" x2="14" y2="12.5"/></svg>',
  checkbox: '<svg class="aa-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><polyline points="8 12.5 11 15.5 16.5 9"/></svg>'
};

/* ---------------- Helpers de data ---------------- */
function pad(n){ return String(n).padStart(2,"0"); }
function toISO(d){ return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate()); }
function todayISO(){ return toISO(new Date()); }
function fromISO(iso){ var p = iso.split("-").map(Number); return new Date(p[0], p[1]-1, p[2]); }
function formatLongDate(iso){ var d = fromISO(iso); return WEEKDAY_LONG[d.getDay()]+", "+d.getDate()+" de "+MONTHS[d.getMonth()].toLowerCase(); }
function isoWeekNumber(iso){
  var d = fromISO(iso);
  var target = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7));
  var firstThursday = new Date(target.getFullYear(), 0, 4);
  return 1 + Math.round(((target - firstThursday) / 86400000 - 3 + ((firstThursday.getDay() + 6) % 7)) / 7);
}
// "08.11"
function formatDayMonth(iso){ var d = fromISO(iso); return pad(d.getDate())+"."+pad(d.getMonth()+1); }
function formatShortDate(iso){ var d = fromISO(iso); return pad(d.getDate())+" "+MONTHS[d.getMonth()].slice(0,3).toLowerCase(); }
function formatContextualDate(iso){
  var target = fromISO(iso);
  var todayDate = fromISO(today);
  var diff = Math.round((target - todayDate) / 86400000);
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff >= 2 && diff <= 7) return ["dom","seg","ter","qua","qui","sex","sáb"][target.getDay()];
  return formatShortDate(iso);
}
function addMonthsToISO(iso, n){
  var d = fromISO(iso);
  var targetY = d.getFullYear();
  var targetM = d.getMonth() + n;
  while (targetM > 11) { targetM -= 12; targetY++; }
  var daysInTarget = new Date(targetY, targetM+1, 0).getDate();
  var finalDay = Math.min(d.getDate(), daysInTarget);
  return toISO(new Date(targetY, targetM, finalDay));
}
function addDaysToISO(iso, n){
  var d = fromISO(iso);
  return toISO(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}
function easterSunday(year){
  // Algoritmo gregoriano de Meeus/Jones/Butcher.
  var a = year % 19, b = Math.floor(year / 100), c = year % 100;
  var d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  var g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  var m = Math.floor((a + 11 * h + 22 * l) / 451);
  var month = Math.floor((h + l - 7 * m + 114) / 31);
  var day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
function getPortoAlegreHolidays(year){
  var easter = easterSunday(year);
  function shiftedEaster(days){ return toISO(new Date(year, easter.getMonth(), easter.getDate() + days)); }
  var holidays = [
    { date: year+"-01-01", name: "Confraternização Universal", scope: "Nacional" },
    { date: year+"-02-02", name: "Nossa Senhora dos Navegantes e Iemanjá", scope: "Porto Alegre" },
    { date: shiftedEaster(-2), name: "Sexta-feira da Paixão", scope: "Porto Alegre" },
    { date: year+"-04-21", name: "Tiradentes", scope: "Nacional" },
    { date: year+"-05-01", name: "Dia do Trabalho", scope: "Nacional" },
    { date: shiftedEaster(60), name: "Corpus Christi", scope: "Porto Alegre" },
    { date: year+"-09-07", name: "Independência do Brasil", scope: "Nacional" },
    { date: year+"-09-20", name: "Revolução Farroupilha", scope: "Rio Grande do Sul" },
    { date: year+"-10-12", name: "Nossa Senhora Aparecida", scope: "Nacional" },
    { date: year+"-11-02", name: "Finados", scope: "Nacional" },
    { date: year+"-11-15", name: "Proclamação da República", scope: "Nacional" },
    { date: year+"-11-20", name: "Dia da Consciência Negra", scope: "Nacional" },
    { date: year+"-12-25", name: "Natal", scope: "Nacional" }
  ];
  return holidays;
}
function makeId(){ if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); return "id-"+Math.random().toString(36).slice(2,11); }
function escapeHtml(s){ var d = document.createElement("div"); d.innerText = s == null ? "" : s; return d.innerHTML.replace(/"/g, "&quot;"); } // aspas: também vai em atributos
function sanitizeNoteHtml(html){
  var template = document.createElement("template");
  template.innerHTML = String(html || "");
  var allowedTags = { A:1, B:1, BLOCKQUOTE:1, BR:1, CODE:1, DIV:1, EM:1, H1:1, H2:1, H3:1, H4:1, H5:1, H6:1, I:1, LI:1, OL:1, P:1, S:1, SPAN:1, STRONG:1, U:1, UL:1 };
  var dangerousTags = { SCRIPT:1, STYLE:1, IFRAME:1, OBJECT:1, EMBED:1, SVG:1, MATH:1, FORM:1 };
  function clean(parent){
    Array.from(parent.childNodes).forEach(function(node){
      if (node.nodeType !== 1) return;
      var tag = node.tagName;
      if (dangerousTags[tag]) { node.remove(); return; }
      if (tag === "INPUT") {
        var isCheck = node.classList.contains("aa-note-check") && node.type === "checkbox";
        var isLabel = node.classList.contains("aa-note-check-label-input") && node.type === "text";
        var checked = node.checked || node.hasAttribute("checked");
        var value = node.value;
        if (!isCheck && !isLabel) { node.remove(); return; }
        Array.from(node.attributes).forEach(function(attr){ node.removeAttribute(attr.name); });
        node.type = isCheck ? "checkbox" : "text";
        node.className = isCheck ? "aa-note-check" : "aa-note-check-label-input";
        if (isCheck && checked) node.setAttribute("checked", "checked");
        if (isLabel) {
          node.setAttribute("value", value);
          node.setAttribute("autocomplete", "off");
          // Sem correção automática nem sublinhado de ortografia nas notas.
          node.setAttribute("spellcheck", "false");
          node.setAttribute("autocorrect", "off");
          node.setAttribute("autocapitalize", "off");
        }
        return;
      }
      if (!allowedTags[tag]) {
        clean(node);
        var parentNode = node.parentNode;
        if (parentNode) while (node.firstChild) parentNode.insertBefore(node.firstChild, node);
        node.remove();
        return;
      }
      var oldClass = node.getAttribute("class");
      var checkedRow = tag === "DIV" && oldClass === "aa-note-check-row";
      var href = tag === "A" ? (node.getAttribute("href") || "") : "";
      var textAlign = (tag === "DIV" || tag === "P") ? node.style.textAlign : "";
      Array.from(node.attributes).forEach(function(attr){ node.removeAttribute(attr.name); });
      if (tag === "DIV" && checkedRow) { node.className = "aa-note-check-row"; node.setAttribute("contenteditable", "false"); }
      if ((tag === "DIV" || tag === "P") && ["left", "right", "center", "justify"].indexOf(textAlign) !== -1) node.style.textAlign = textAlign;
      if (tag === "A" && /^(https?:|mailto:)/i.test(href)) {
        node.setAttribute("href", href);
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
      clean(node);
    });
  }
  clean(template.content);
  return template.innerHTML;
}
// "1.500,50", "1500.5" e "R$ 80" viram número; texto inválido vira NaN.
function parseBRNumber(text){
  var s = String(text == null ? "" : text).replace(/[^0-9.,-]/g, "");
  if (s.indexOf(",") !== -1) s = s.replace(/\./g, "").replace(",", ".");
  return parseFloat(s);
}
// Tema deste aparelho (usado no login e no carregamento, antes de os dados chegarem).
var DEVICE_THEME_KEY = "agenda-device-theme";
function deviceTheme(){
  try {
    var stored = localStorage.getItem(DEVICE_THEME_KEY);
    if (stored === "dark" || stored === "light") return stored;
  } catch(e){}
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
function rememberDeviceTheme(theme){
  try { localStorage.setItem(DEVICE_THEME_KEY, theme); } catch(e){}
}
function formatBRL(n){
  n = Math.round((n + Number.EPSILON) * 100) / 100;
  var neg = n < 0;
  var parts = Math.abs(n).toFixed(2).split(".");
  var withThousands = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return (neg ? "-" : "") + "R$ " + withThousands + "," + parts[1];
}

