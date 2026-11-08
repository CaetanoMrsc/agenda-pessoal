/* Captura rápida: interpreta "Prova de Física sex #Estudos" em título, data e categoria.

   Regras:
   - "#categoria" em qualquer posição (sem acento, maiúsculas ou espaços importam:
     "#labsisop", "#lab-sisop" e "#lab" encontram "Lab Sisop", se não houver ambiguidade).
   - A data só é lida no FIM da frase, para não confundir palavras do título
     ("Ler Dom Casmurro" continua sendo só título). Horários como "9h" ou "14:30"
     no fim são pulados e voltam para o título, já que as tarefas não têm horário.
   - Sem data reconhecida, a tarefa fica sem data. */

var QC_WEEKDAYS = {
  dom: 0, domingo: 0,
  seg: 1, segunda: 1, "segunda-feira": 1,
  ter: 2, terca: 2, "terca-feira": 2,
  qua: 3, quarta: 3, "quarta-feira": 3,
  qui: 4, quinta: 4, "quinta-feira": 4,
  sex: 5, sexta: 5, "sexta-feira": 5,
  sab: 6, sabado: 6
};
var QC_CONNECTORS = { na: 1, no: 1, ate: 1, para: 1, pra: 1, em: 1 };

function qcNormalize(s){
  return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}
function qcCompact(s){ return qcNormalize(s).replace(/[^a-z0-9]/g, ""); }

// Próxima ocorrência do dia da semana, sempre DEPOIS de hoje ("hoje" cobre o dia atual).
function qcNextWeekday(todayISO, weekday){
  var d = fromISO(todayISO);
  var diff = (weekday - d.getDay() + 7) % 7 || 7;
  return addDaysToISO(todayISO, diff);
}
function qcValidDate(y, m, d){
  var date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d ? toISO(date) : null;
}

// Tenta ler uma expressão de data a partir de uma lista de palavras já normalizadas.
function qcParseDatePhrase(words, todayISO){
  var phrase = words.join(" ");
  var t = fromISO(todayISO);
  if (phrase === "hoje") return todayISO;
  if (phrase === "amanha") return addDaysToISO(todayISO, 1);
  if (phrase === "depois de amanha") return addDaysToISO(todayISO, 2);
  if (phrase === "semana que vem") return qcNextWeekday(todayISO, 1);
  if (words.length === 1 && QC_WEEKDAYS.hasOwnProperty(words[0])) return qcNextWeekday(todayISO, QC_WEEKDAYS[words[0]]);
  if (words.length === 2 && /^(proxima|proximo|prox)$/.test(words[0]) && QC_WEEKDAYS.hasOwnProperty(words[1])) {
    return qcNextWeekday(todayISO, QC_WEEKDAYS[words[1]]);
  }
  var inDays = phrase.match(/^em (\d{1,3}) dias?$/);
  if (inDays) return addDaysToISO(todayISO, parseInt(inDays[1], 10));

  var dayOnly = phrase.match(/^dia (\d{1,2})$/);
  if (dayOnly) {
    var day = parseInt(dayOnly[1], 10);
    // Este mês se o dia ainda não passou; senão, o próximo mês que tenha esse dia.
    for (var i = 0; i < 13; i++) {
      var month = new Date(t.getFullYear(), t.getMonth() + i, 1);
      var candidate = qcValidDate(month.getFullYear(), month.getMonth() + 1, day);
      if (candidate && candidate >= todayISO) return candidate;
    }
    return null;
  }

  var dm = words.length === 1 && words[0].match(/^(\d{1,2})[\/.](\d{1,2})(?:[\/.](\d{2}|\d{4}))?$/);
  if (dm) {
    var dd = parseInt(dm[1], 10), mm = parseInt(dm[2], 10);
    if (dm[3]) {
      var yy = parseInt(dm[3], 10);
      return qcValidDate(yy < 100 ? 2000 + yy : yy, mm, dd);
    }
    var thisYear = qcValidDate(t.getFullYear(), mm, dd);
    // Sem ano e já passou: entende como o próximo ano.
    if (thisYear && thisYear < todayISO) return qcValidDate(t.getFullYear() + 1, mm, dd);
    return thisYear;
  }
  return null;
}

function qcMatchCategory(token, categories){
  var key = qcCompact(token);
  if (!key) return { category: null, ambiguous: false };
  var exact = categories.filter(function(c){ return qcCompact(c.name) === key; });
  if (exact.length) return { category: exact[0], ambiguous: false };
  var prefix = categories.filter(function(c){ return qcCompact(c.name).indexOf(key) === 0; });
  if (prefix.length === 1) return { category: prefix[0], ambiguous: false };
  return { category: null, ambiguous: prefix.length > 1 };
}

function parseQuickCapture(text, todayISO, categories){
  var result = { title: "", date: null, category: null, tagToken: null, unknownTag: false, ambiguousTag: false };
  var tokens = String(text || "").trim().split(/\s+/).filter(Boolean);

  // 1. Categoria: o último "#tag" reconhecido vale; tags desconhecidas saem do título e geram aviso.
  var rest = [];
  tokens.forEach(function(tok){
    if (tok.charAt(0) === "#" && tok.length > 1) {
      var match = qcMatchCategory(tok.slice(1), categories);
      result.tagToken = tok;
      if (match.category) { result.category = match.category; result.unknownTag = false; result.ambiguousTag = false; }
      else if (!result.category) { result.unknownTag = !match.ambiguous; result.ambiguousTag = match.ambiguous; }
    } else {
      rest.push(tok);
    }
  });

  // 2. Horários no fim ficam reservados para voltar ao título.
  var timeTail = [];
  while (rest.length > 1 && /^\d{1,2}(h(\d{2})?|:\d{2})$/i.test(rest[rest.length - 1])) timeTail.unshift(rest.pop());

  // 3. Data no fim: tenta as expressões mais longas primeiro, mantendo ao menos uma palavra de título.
  for (var len = 3; len >= 1; len--) {
    if (rest.length - len < 1) continue;
    var words = rest.slice(rest.length - len).map(qcNormalize);
    var date = qcParseDatePhrase(words, todayISO);
    if (date) {
      result.date = date;
      rest = rest.slice(0, rest.length - len);
      // Remove um conector solto antes da data ("até sexta", "na segunda", "para 15/11").
      if (rest.length > 1 && QC_CONNECTORS[qcNormalize(rest[rest.length - 1])]) rest.pop();
      break;
    }
  }

  result.title = rest.concat(timeTail).join(" ").trim();
  return result;
}

// "sex 13.11 · amanhã"
function describeCaptureDate(iso){
  if (!iso) return "Sem data";
  var diff = Math.round((fromISO(iso) - fromISO(today)) / 86400000);
  var suffix = diff === 0 ? " · hoje" : diff === 1 ? " · amanhã" : "";
  var year = iso.slice(0, 4) !== today.slice(0, 4) ? "."+iso.slice(0, 4) : "";
  return WEEKDAYS[fromISO(iso).getDay()].toLowerCase()+" "+formatDayMonth(iso)+year+suffix;
}
