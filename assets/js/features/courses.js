/* Faculdade: disciplinas com grade de aulas, faltas e notas.

   Cada disciplina (coleção `agenda-courses`) guarda:
   { id, name, color,
     categoryId            categoria de tarefas da disciplina. Toda disciplina é uma
                           categoria: ela é criada (ou reaproveitada pelo nome) sozinha,
                           com o mesmo nome e a mesma cor — veja ensureCourseCategories()
     slots: [{ day (0=dom…6=sáb), start "HH:MM", end "HH:MM", room }],
     start, end            período letivo opcional (AAAA-MM-DD); fora dele não há aula
     maxAbsences           limite de faltas (número) ou null
     absences              datas (AAAA-MM-DD) em que houve falta
     target                média para aprovação (padrão 6)
     grades: [{ id, name, weight, score }]   score null = ainda sem nota } */

var COURSE_TIME_RE = /^\d{2}:\d{2}$/;
var COURSE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
var COURSE_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
var collegeWeekOffset = 0;

function normalizeCourse(c){
  return {
    id: c.id,
    name: c.name,
    color: typeof c.color === "string" ? c.color : PALETTE[0],
    categoryId: typeof c.categoryId === "string" ? c.categoryId : null,
    slots: (Array.isArray(c.slots) ? c.slots : []).filter(function(s){
      return s && typeof s === "object" && typeof s.day === "number" && s.day >= 0 && s.day <= 6 && COURSE_TIME_RE.test(s.start || "");
    }).map(function(s){
      return { day: s.day, start: s.start, end: COURSE_TIME_RE.test(s.end || "") ? s.end : "", room: typeof s.room === "string" ? s.room : "" };
    }),
    start: COURSE_DATE_RE.test(c.start || "") ? c.start : null,
    end: COURSE_DATE_RE.test(c.end || "") ? c.end : null,
    maxAbsences: typeof c.maxAbsences === "number" && c.maxAbsences > 0 ? c.maxAbsences : null,
    absences: (Array.isArray(c.absences) ? c.absences : []).filter(function(d){ return COURSE_DATE_RE.test(d || ""); }),
    target: typeof c.target === "number" && c.target > 0 ? c.target : 6,
    grades: (Array.isArray(c.grades) ? c.grades : []).filter(function(g){ return g && typeof g === "object"; }).map(function(g){
      return {
        id: typeof g.id === "string" ? g.id : makeId(),
        name: typeof g.name === "string" ? g.name : "",
        weight: typeof g.weight === "number" && g.weight > 0 ? g.weight : 1,
        score: typeof g.score === "number" && !isNaN(g.score) ? g.score : null
      };
    })
  };
}
function validCourses(value){
  return validRecords(value).filter(function(c){ return typeof c.id === "string" && typeof c.name === "string"; }).map(normalizeCourse);
}
function courseById(id){ return state.courses.find(function(c){ return c.id === id; }) || null; }
function coursesAlpha(){ return state.courses.slice().sort(function(a,b){ return a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }); }); }

// Categoria de tarefas ligada à disciplina (null se não houver ou se foi excluída).
function courseCategory(c){
  return c.categoryId ? (state.categories.find(function(cat){ return cat.id === c.categoryId; }) || null) : null;
}
/* A categoria é uma abreviação do nome da disciplina? Cada palavra da categoria
   precisa ser formada por começos de palavras seguidas da disciplina, na ordem,
   usando todas elas (palavras como "de" e "e" podem ser puladas):
     "Fund. de Redes"  → Fundamento de Redes
     "Lab Sisop"       → Laboratório de Sistemas Operacionais  (sis + op)
     "Prática em ES"   → Prática em Engenharia de Software     (e + s)
     "Lab Redes"       → Laboratório de Redes */
var ABBREV_SKIP = { de: 1, da: 1, do: 1, das: 1, dos: 1, e: 1, em: 1, a: 1, o: 1, para: 1 };
function abbreviates(categoryName, courseName){
  var tokens = qcNormalize(categoryName).split(/[^a-z0-9]+/).filter(Boolean);
  var words = qcNormalize(courseName).split(/[^a-z0-9]+/).filter(Boolean);
  if (!tokens.length || !words.length) return false;
  function skippable(from){ for (var i = from; i < words.length; i++) if (!ABBREV_SKIP[words[i]]) return false; return true; }
  // ti/pos: token e posição dentro dele; wi: próxima palavra da disciplina.
  function walk(ti, pos, wi){
    if (ti === tokens.length) return skippable(wi);
    if (wi >= words.length) return false;
    var tok = tokens[ti], word = words[wi];
    if (pos === 0 && ABBREV_SKIP[word] && walk(ti, 0, wi + 1)) return true;
    for (var k = Math.min(word.length, tok.length - pos); k >= 1; k--) {
      if (tok.substr(pos, k) !== word.slice(0, k)) continue;
      if (pos + k === tok.length) { if (walk(ti + 1, 0, wi + 1)) return true; }
      else if (walk(ti, pos + k, wi + 1)) return true;
      // Dentro de um token, as palavras puladas ("de" em "Engenharia de Software") também valem.
      if (pos + k < tok.length) {
        for (var skip = wi + 1; skip < words.length && ABBREV_SKIP[words[skip]]; skip++) {
          if (walk(ti, pos + k, skip + 1)) return true;
        }
      }
    }
    return false;
  }
  return walk(0, 0, 0);
}
// Categoria já existente para a disciplina: mesmo nome, ou uma abreviação única dele.
function findCategoryForCourse(c){
  var taken = {};
  state.courses.forEach(function(other){ if (other !== c && other.categoryId) taken[other.categoryId] = true; });
  var free = state.categories.filter(function(x){ return !taken[x.id]; });
  var exact = free.find(function(x){ return qcCompact(x.name) === qcCompact(c.name); });
  if (exact) return exact;
  var abbrev = free.filter(function(x){ return abbreviates(x.name, c.name); });
  return abbrev.length === 1 ? abbrev[0] : null;
}

/* Toda disciplina tem a sua categoria de tarefas, com o mesmo nome e a mesma cor.
   fromCategories = true faz o caminho inverso (depois de editar a categoria no
   gerenciador de categorias, a disciplina acompanha o novo nome e a nova cor). */
function ensureCourseCategories(fromCategories){
  var coursesChanged = false, categoriesChanged = false;
  state.courses.forEach(function(c){
    var cat = courseCategory(c);
    if (!cat) {
      cat = findCategoryForCourse(c);
      if (!cat) {
        cat = { id: makeId(), name: c.name, color: c.color };
        state.categories.push(cat);
        categoriesChanged = true;
      }
      c.categoryId = cat.id;
      coursesChanged = true;
    }
    if (cat.archived) { delete cat.archived; categoriesChanged = true; }
    if (fromCategories) {
      if (c.name !== cat.name || c.color !== cat.color) { c.name = cat.name; c.color = cat.color; coursesChanged = true; }
    } else if (cat.name !== c.name || cat.color !== c.color) {
      cat.name = c.name; cat.color = c.color; categoriesChanged = true;
    }
  });
  if (categoriesChanged) saveCategories();
  if (coursesChanged) saveCourses();
  return coursesChanged || categoriesChanged;
}
// Disciplina dona de uma categoria (ou null).
function courseOfCategory(categoryId){
  return state.courses.find(function(c){ return c.categoryId === categoryId; }) || null;
}
// Tarefas pendentes da disciplina: com data primeiro (as mais próximas antes), depois as sem data.
function courseTasks(c){
  var cat = courseCategory(c);
  if (!cat) return [];
  return state.tasks.filter(function(t){ return !t.done && t.category === cat.id; }).sort(function(a, b){
    return (a.date || "9999") < (b.date || "9999") ? -1 : (a.date || "9999") > (b.date || "9999") ? 1 : 0;
  });
}

function isPublicHoliday(iso){
  return getPortoAlegreHolidays(parseInt(iso.slice(0, 4), 10)).some(function(h){ return h.date === iso; });
}
// Aulas de um dia, em ordem de horário. Feriados oficiais não têm aula.
function classesOnDate(iso){
  if (!state.courses.length) return [];
  var day = fromISO(iso).getDay();
  var list = [];
  state.courses.forEach(function(c){
    if ((c.start && iso < c.start) || (c.end && iso > c.end)) return;
    c.slots.forEach(function(s){
      if (s.day === day) list.push({ course: c, slot: s, absent: c.absences.indexOf(iso) !== -1 });
    });
  });
  if (!list.length || isPublicHoliday(iso)) return [];
  return list.sort(function(a,b){ return a.slot.start < b.slot.start ? -1 : a.slot.start > b.slot.start ? 1 : 0; });
}
function slotTimeLabel(slot){ return slot.start + (slot.end ? "–" + slot.end : ""); }

function formatGrade(n){ return (Math.round(n * 10) / 10).toFixed(1).replace(".", ","); }

/* Faltas: tone "" (tranquilo), "warn" (a partir de 75% do limite) ou "late" (no limite ou acima). */
function courseAbsenceInfo(c){
  var count = c.absences.length, limit = c.maxAbsences;
  var info = { count: count, limit: limit, pct: 0, tone: "", label: "" };
  if (!limit) { info.label = "sem limite definido"; return info; }
  info.pct = Math.min(100, Math.round(count / limit * 100));
  var left = limit - count;
  if (left < 0) { info.tone = "late"; info.label = (-left) + " acima do limite"; }
  else if (left === 0) { info.tone = "late"; info.label = "no limite"; }
  else {
    if (count / limit >= 0.75) info.tone = "warn";
    info.label = left === 1 ? "resta 1" : "restam " + left;
  }
  return info;
}

/* Notas: média ponderada das avaliações já lançadas e quanto falta para a média de aprovação. */
function courseGradeInfo(c){
  var totalW = 0, gradedW = 0, sum = 0, graded = 0;
  c.grades.forEach(function(g){
    totalW += g.weight;
    if (g.score != null) { gradedW += g.weight; sum += g.score * g.weight; graded++; }
  });
  var info = { total: c.grades.length, graded: graded, average: gradedW > 0 ? sum / gradedW : null, needed: null, tone: "", label: "" };
  if (!c.grades.length) { info.label = "nenhuma avaliação cadastrada"; return info; }
  if (!graded) { info.label = "sem notas ainda"; return info; }
  var remainingW = totalW - gradedW;
  if (remainingW > 0) {
    info.needed = (c.target * totalW - sum) / remainingW;
    if (info.needed <= 0) { info.tone = "gain"; info.label = "média " + formatGrade(c.target) + " já garantida"; }
    else if (info.needed > 10) { info.tone = "late"; info.label = "não alcança " + formatGrade(c.target) + " (precisaria de " + formatGrade(info.needed) + ")"; }
    else {
      if (info.needed > 8) info.tone = "warn";
      info.label = "precisa de " + formatGrade(info.needed) + " no que falta";
    }
  } else if (info.average >= c.target) { info.tone = "gain"; info.label = "aprovado (média " + formatGrade(c.target) + ")"; }
  else { info.tone = "late"; info.label = "abaixo da média " + formatGrade(c.target); }
  return info;
}

/* ---------------- Faltas ---------------- */
function setCourseAbsence(courseId, iso, absent){
  var c = courseById(courseId);
  if (!c) return;
  var index = c.absences.indexOf(iso);
  if (absent === (index !== -1)) return;
  if (absent) { c.absences.push(iso); c.absences.sort(); }
  else c.absences.splice(index, 1);
  saveCourses();
  renderContent();
  var info = courseAbsenceInfo(c);
  var message = absent
    ? "Falta em " + c.name + " · " + describeCaptureDate(iso) + (info.limit ? " — " + info.label : "")
    : "Falta removida de " + c.name + " · " + describeCaptureDate(iso);
  showToast(message, { label: "Desfazer", run: function(){ if (loaded) setCourseAbsenceSilently(courseId, iso, !absent); } });
}
function setCourseAbsenceSilently(courseId, iso, absent){
  var c = courseById(courseId);
  if (!c) return;
  var index = c.absences.indexOf(iso);
  if (absent && index === -1) { c.absences.push(iso); c.absences.sort(); }
  else if (!absent && index !== -1) c.absences.splice(index, 1);
  saveCourses();
  renderContent();
}

// Clique numa aula (calendário, semana ou Painel): registrar/remover falta ou abrir a disciplina.
function openClassDialog(courseId, iso){
  var c = courseById(courseId);
  if (!c) return;
  var day = fromISO(iso).getDay();
  var slots = c.slots.filter(function(s){ return s.day === day; });
  var absent = c.absences.indexOf(iso) !== -1;
  var when = describeCaptureDate(iso) + slots.map(function(s){ return " · " + slotTimeLabel(s) + (s.room ? " · " + s.room : ""); }).join("");
  showDialog({
    title: c.name,
    message: when + (absent ? ". Falta registrada neste dia." : "."),
    actions: [
      { label: "Fechar", value: null },
      { label: "Abrir disciplina", value: "open" },
      absent ? { label: "Remover falta", value: "absence", kind: "primary" } : { label: "Registrar falta", value: "absence", kind: "danger" }
    ]
  }).then(function(choice){
    if (!loaded) return;
    if (choice === "open") openCourseModal(courseId);
    else if (choice === "absence") setCourseAbsence(courseId, iso, !absent);
  });
}

/* ---------------- Modal da disciplina ---------------- */
function courseSlotRowHTML(slot){
  slot = slot || { day: 1, start: "", end: "", room: "" };
  var dayOptions = COURSE_DAY_ORDER.map(function(d){
    return '<option value="'+d+'"'+(d === slot.day ? " selected" : "")+'>'+WEEKDAYS[d]+'</option>';
  }).join("");
  return '<div class="aa-course-row aa-course-slot">' +
    '<select class="aa-course-slot-day" aria-label="Dia da semana">'+dayOptions+'</select>' +
    '<input type="time" class="aa-course-slot-start" value="'+escapeHtml(slot.start)+'" aria-label="Início">' +
    '<input type="time" class="aa-course-slot-end" value="'+escapeHtml(slot.end)+'" aria-label="Fim">' +
    '<input type="text" class="aa-course-slot-room" value="'+escapeHtml(slot.room)+'" placeholder="Sala" aria-label="Sala" maxlength="40">' +
    '<button type="button" class="aa-del-btn" data-action="remove-course-row" aria-label="Remover horário" title="Remover">'+ICONS.x+'</button>' +
  '</div>';
}
function courseGradeRowHTML(grade){
  grade = grade || { id: makeId(), name: "", weight: 1, score: null };
  return '<div class="aa-course-row aa-course-grade" data-grade-id="'+escapeHtml(grade.id)+'">' +
    '<input type="text" class="aa-course-grade-name" value="'+escapeHtml(grade.name)+'" placeholder="Ex.: Prova 1" aria-label="Nome da avaliação" maxlength="60">' +
    '<input type="number" class="aa-course-grade-weight" value="'+grade.weight+'" min="0" step="0.1" aria-label="Peso" title="Peso">' +
    '<input type="number" class="aa-course-grade-score" value="'+(grade.score != null ? grade.score : "")+'" min="0" max="10" step="0.01" placeholder="—" aria-label="Nota" title="Nota (0 a 10)">' +
    '<button type="button" class="aa-del-btn" data-action="remove-course-row" aria-label="Remover avaliação" title="Remover">'+ICONS.x+'</button>' +
  '</div>';
}
function courseModalHTML(){
  var editing = state.courseModal.editingId ? courseById(state.courseModal.editingId) : null;
  var last = state.courses[state.courses.length - 1];
  var usedColors = state.courses.map(function(c){ return c.color; });
  var color = editing ? editing.color : (PALETTE.find(function(p){ return usedColors.indexOf(p) === -1; }) || PALETTE[state.courses.length % PALETTE.length]);
  var swatches = PALETTE.map(function(p){
    return '<button type="button" class="aa-course-color'+(p === color ? " selected" : "")+'" style="background:'+p+'" data-action="pick-course-color" data-color="'+p+'" aria-label="Cor '+p+'" aria-pressed="'+(p === color)+'"></button>';
  }).join("");
  if (PALETTE.indexOf(color) === -1) swatches = '<button type="button" class="aa-course-color selected" style="background:'+escapeHtml(color)+'" data-action="pick-course-color" data-color="'+escapeHtml(color)+'" aria-label="Cor atual" aria-pressed="true"></button>' + swatches;
  var slots = editing ? editing.slots : [];
  var grades = editing ? editing.grades : [];
  // Disciplina nova herda o período letivo da última cadastrada.
  var start = editing ? editing.start : (last ? last.start : null);
  var end = editing ? editing.end : (last ? last.end : null);
  var title = editing ? "Editar disciplina" : "Nova disciplina";
  return (
    '<div class="aa-modal-overlay aa-course-overlay" data-action="close-course-modal">' +
      '<div class="aa-modal aa-course-modal" data-action="noop" role="dialog" aria-modal="true" aria-label="'+title+'">' +
        '<h3>'+title+'<button type="button" class="aa-modal-close" data-action="close-course-modal" aria-label="Fechar">'+ICONS.x+'</button></h3>' +
        '<div class="aa-field"><label for="course-name">Nome</label>' +
          '<input type="text" id="course-name" maxlength="80" value="'+escapeHtml(editing ? editing.name : "")+'" placeholder="Ex.: Fundamentos de Redes"></div>' +
        '<div class="aa-field"><label>Cor</label>' +
          '<div class="aa-course-colors" id="course-colors" data-selected="'+escapeHtml(color)+'">'+swatches+'</div></div>' +
        '<p class="aa-hint aa-field-hint aa-course-cat-hint">A disciplina também é uma categoria de tarefas, com o mesmo nome e a mesma cor.</p>' +
        '<div class="aa-field"><label>Horários das aulas</label>' +
          '<div id="course-slots">'+slots.map(courseSlotRowHTML).join("")+'</div>' +
          '<button type="button" class="aa-text-btn aa-mono" data-action="add-course-slot">+ Horário</button></div>' +
        '<div class="aa-field"><label for="course-start">Período letivo (opcional)</label>' +
          '<div class="aa-course-period">' +
            '<input type="date" id="course-start" value="'+(start || "")+'" aria-label="Início das aulas">' +
            '<span class="aa-muted">até</span>' +
            '<input type="date" id="course-end" value="'+(end || "")+'" aria-label="Fim das aulas">' +
          '</div></div>' +
        '<div class="aa-field"><label for="course-max-absences">Limite de faltas</label>' +
          '<input type="number" id="course-max-absences" min="0" step="1" value="'+(editing && editing.maxAbsences ? editing.maxAbsences : "")+'" placeholder="Ex.: 8 (deixe vazio se não houver)"></div>' +
        '<div class="aa-field"><label>Avaliações</label>' +
          '<div class="aa-course-row aa-course-grade-head aa-mono" aria-hidden="true"><span>Avaliação</span><span>Peso</span><span>Nota</span><span></span></div>' +
          '<div id="course-grades">'+grades.map(courseGradeRowHTML).join("")+'</div>' +
          '<button type="button" class="aa-text-btn aa-mono" data-action="add-course-grade">+ Avaliação</button></div>' +
        '<div class="aa-field"><label for="course-target">Média para aprovação</label>' +
          '<input type="number" id="course-target" min="0" max="10" step="0.1" value="'+(editing ? editing.target : 6)+'"></div>' +
        '<div class="aa-modal-actions">' +
          (editing ? '<button type="button" class="aa-cancel-btn" data-action="delete-course" data-id="'+editing.id+'">'+ICONS.trash+' Excluir</button>' : '<span></span>') +
          '<button type="button" class="aa-save-btn" data-action="save-course">Salvar</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  );
}
function openCourseModal(editingId){
  closeAllModals();
  state.courseModal = { editingId: editingId || null };
  mountOverlay(courseModalHTML());
  var nameInput = document.getElementById("course-name");
  if (nameInput && !editingId) nameInput.focus();
}
function closeCourseModal(){
  state.courseModal = null;
  removeOverlay("aa-course-overlay");
}
function saveCourseFromModal(){
  if (!state.courseModal) return;
  var nameInput = document.getElementById("course-name");
  var name = nameInput.value.trim();
  if (!name) { nameInput.focus(); return; }

  var slots = [], invalidSlot = null;
  document.querySelectorAll("#course-slots .aa-course-slot").forEach(function(row){
    var start = row.querySelector(".aa-course-slot-start").value;
    var end = row.querySelector(".aa-course-slot-end").value;
    if (!COURSE_TIME_RE.test(start)) { if (!invalidSlot) invalidSlot = row.querySelector(".aa-course-slot-start"); return; }
    slots.push({
      day: parseInt(row.querySelector(".aa-course-slot-day").value, 10),
      start: start,
      end: COURSE_TIME_RE.test(end) && end > start ? end : "",
      room: row.querySelector(".aa-course-slot-room").value.trim()
    });
  });
  if (invalidSlot) { invalidSlot.focus(); showToast("Informe o horário de início da aula."); return; }

  var grades = [];
  document.querySelectorAll("#course-grades .aa-course-grade").forEach(function(row){
    var gradeName = row.querySelector(".aa-course-grade-name").value.trim();
    var weight = parseBRNumber(row.querySelector(".aa-course-grade-weight").value);
    var scoreText = row.querySelector(".aa-course-grade-score").value.trim();
    var score = scoreText === "" ? null : parseBRNumber(scoreText);
    if (!gradeName && score == null) return; // linha em branco
    grades.push({
      id: row.getAttribute("data-grade-id") || makeId(),
      name: gradeName || "Avaliação " + (grades.length + 1),
      weight: weight > 0 ? weight : 1,
      score: score == null || isNaN(score) ? null : Math.max(0, Math.min(10, score))
    });
  });

  var start = document.getElementById("course-start").value || null;
  var end = document.getElementById("course-end").value || null;
  if (start && end && end < start) { var swap = start; start = end; end = swap; }
  var maxAbsences = parseInt(document.getElementById("course-max-absences").value, 10);
  var target = parseBRNumber(document.getElementById("course-target").value);
  var data = {
    name: name,
    color: document.getElementById("course-colors").getAttribute("data-selected") || PALETTE[0],
    slots: slots, start: start, end: end,
    maxAbsences: maxAbsences > 0 ? maxAbsences : null,
    target: target > 0 ? Math.min(10, target) : 6,
    grades: grades
  };
  var editing = state.courseModal.editingId ? courseById(state.courseModal.editingId) : null;
  if (editing) Object.assign(editing, data);
  else state.courses.push(Object.assign({ id: makeId(), absences: [], categoryId: null }, data));
  saveCourses();
  ensureCourseCategories(false); // cria a categoria da disciplina nova ou atualiza nome e cor
  closeCourseModal();
  renderContent();
}
function requestDeleteCourse(id){
  var c = courseById(id);
  if (!c) return;
  showDialog({
    title: "Excluir disciplina",
    message: "“"+c.name+"” sai da grade, junto com as faltas e notas registradas. A categoria de tarefas “"+c.name+"” continua, com as tarefas dela.",
    actions: [{ label: "Cancelar", value: null }, { label: "Excluir", value: true, kind: "danger" }]
  }).then(function(ok){
    if (!ok || !loaded) return;
    var index = state.courses.indexOf(c);
    if (index < 0) return;
    state.courses.splice(index, 1);
    saveCourses();
    closeCourseModal();
    renderContent();
    showToast("Disciplina excluída", { label: "Desfazer", run: function(){
      if (!loaded || courseById(c.id)) return;
      state.courses.splice(Math.min(index, state.courses.length), 0, c);
      saveCourses();
      renderContent();
    }});
  });
}

/* ---------------- Eventos ---------------- */
document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest("[data-action]") : null;
  if (!el) return;
  var action = el.getAttribute("data-action");
  if (action === "edit-course") openCourseModal(el.getAttribute("data-id"));
  else if (action === "close-course-modal") closeCourseModal();
  else if (action === "save-course") saveCourseFromModal();
  else if (action === "delete-course") requestDeleteCourse(el.getAttribute("data-id"));
  else if (action === "add-course-slot") {
    var slotsBox = document.getElementById("course-slots");
    var lastSlot = slotsBox.querySelector(".aa-course-slot:last-child");
    // Repete o horário da linha anterior no dia seguinte: o caso mais comum.
    var template = lastSlot ? {
      day: COURSE_DAY_ORDER[(COURSE_DAY_ORDER.indexOf(parseInt(lastSlot.querySelector(".aa-course-slot-day").value, 10)) + 1) % 7],
      start: lastSlot.querySelector(".aa-course-slot-start").value,
      end: lastSlot.querySelector(".aa-course-slot-end").value,
      room: lastSlot.querySelector(".aa-course-slot-room").value
    } : null;
    slotsBox.insertAdjacentHTML("beforeend", courseSlotRowHTML(template));
    slotsBox.querySelector(".aa-course-slot:last-child .aa-course-slot-" + (template ? "day" : "start")).focus();
  } else if (action === "add-course-grade") {
    var gradesBox = document.getElementById("course-grades");
    gradesBox.insertAdjacentHTML("beforeend", courseGradeRowHTML(null));
    gradesBox.querySelector(".aa-course-grade:last-child .aa-course-grade-name").focus();
  } else if (action === "remove-course-row") {
    var row = el.closest(".aa-course-row");
    if (row) row.remove();
  } else if (action === "pick-course-color") {
    var colors = document.getElementById("course-colors");
    colors.setAttribute("data-selected", el.getAttribute("data-color"));
    colors.querySelectorAll(".aa-course-color").forEach(function(btn){
      var picked = btn === el;
      btn.classList.toggle("selected", picked);
      btn.setAttribute("aria-pressed", picked);
    });
  } else if (action === "course-add-task") {
    var taskCourse = courseById(el.getAttribute("data-id"));
    var taskCategory = taskCourse ? courseCategory(taskCourse) : null;
    if (taskCategory) openModal(null, null, { category: taskCategory.id });
  } else if (action === "class-click") {
    openClassDialog(el.getAttribute("data-course"), el.getAttribute("data-date"));
  } else if (action === "course-absence-add") {
    var addTo = courseById(el.getAttribute("data-id"));
    if (!addTo) return;
    if (addTo.absences.indexOf(today) !== -1) showToast("A falta de hoje já está registrada. Para outro dia, clique na aula no calendário.");
    else setCourseAbsence(addTo.id, today, true);
  } else if (action === "course-absence-remove") {
    var removeFrom = courseById(el.getAttribute("data-id"));
    if (removeFrom && removeFrom.absences.length) setCourseAbsence(removeFrom.id, removeFrom.absences[removeFrom.absences.length - 1], false);
  } else if (action === "college-week") {
    var dir = parseInt(el.getAttribute("data-dir"), 10);
    collegeWeekOffset = dir === 0 ? 0 : collegeWeekOffset + dir;
    withViewTransition(renderContent, dir > 0 ? "next" : dir < 0 ? "prev" : null);
  }
});

document.addEventListener("keydown", function(e){
  if (!state.courseModal || !e.target.closest) return;
  if (e.key === "Escape") { closeCourseModal(); return; }
  if (e.key === "Enter" && e.target.closest(".aa-course-overlay")) {
    // Enter no nome ou Ctrl+Enter em qualquer campo salva.
    if (e.ctrlKey || e.metaKey || e.target.id === "course-name") { e.preventDefault(); saveCourseFromModal(); }
  }
});
