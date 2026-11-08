// prefill (opcional): { title, category } vindo da captura rápida
function openModal(editingId, defaultDate, prefill){
  state.modal = { editingId: editingId || null, defaultDate: defaultDate || null, prefill: prefill || null };
  renderModalOnly();
}
function closeModal(){
  state.modal = null;
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
}
function openHolidayModal(editingId){
  state.holidayModal = { editingId: editingId || null };
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", holidayModalHTML());
  var nameInput = document.getElementById("holiday-name");
  if (nameInput) nameInput.focus();
}
function closeHolidayModal(){
  state.holidayModal = null;
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  if (loaded) renderContent();
}
function saveUserHolidayFromModal(){
  var nameInput = document.getElementById("holiday-name");
  var dateInput = document.getElementById("holiday-date");
  var name = nameInput.value.trim();
  var date = dateInput.value;
  if (!name) { nameInput.focus(); return; }
  if (!date) { dateInput.focus(); return; }
  var yearly = document.getElementById("holiday-yearly").checked;
  if (state.holidayModal.editingId) {
    var existing = state.userHolidays.find(function(h){ return h.id === state.holidayModal.editingId; });
    if (existing) { existing.name = name; existing.date = date; existing.yearly = yearly; }
  } else {
    state.userHolidays.push({ id: makeId(), name: name, date: date, yearly: yearly });
  }
  closeHolidayModal();
  saveUserHolidays();
  renderContent();
}
function deleteUserHoliday(id){
  var holiday = state.userHolidays.find(function(h){ return h.id === id; });
  if (!holiday || !window.confirm('Excluir o feriado pessoal “'+holiday.name+'”?')) return;
  state.userHolidays = state.userHolidays.filter(function(h){ return h.id !== id; });
  closeHolidayModal();
  saveUserHolidays();
  renderContent();
}
function renderModalOnly(){
  var overlay = document.querySelector(".aa-modal-overlay");
  if (overlay) overlay.remove();
  document.querySelector(".aa-main").insertAdjacentHTML("afterend", modalHTML());
  var titleInput = document.getElementById("modal-title");
  if (titleInput) titleInput.focus();
}

function saveTaskFromModal(){
  var titleInput = document.getElementById("modal-title");
  var title = titleInput.value.trim();
  if (!title) { titleInput.focus(); return; }
  var notes = document.getElementById("modal-notes").value.trim();
  var catRow = document.getElementById("modal-cat-row");
  var category = catRow.getAttribute("data-selected");
  var noDate = document.getElementById("modal-nodate").checked;
  var dateVal = document.getElementById("modal-date").value || today;

  if (state.modal.editingId) {
    var t = state.tasks.find(function(x){ return x.id === state.modal.editingId; });
    t.title = title; t.notes = notes; t.category = category; t.date = noDate ? null : dateVal;
    markRowAnimation(t.id, "new"); // mostra onde a tarefa editada foi parar
  } else {
    var repeatSelect = document.getElementById("modal-repeat");
    var repeat = (!noDate && repeatSelect) ? repeatSelect.value : "none";
    if (repeat !== "none") {
      var count = repeat === "daily" ? 30 : 12;
      var groupId = makeId();
      for (var i = 0; i < count; i++) {
        var occDate = repeat === "daily" ? addDaysToISO(dateVal, i) : repeat === "weekly" ? addDaysToISO(dateVal, i*7) : addMonthsToISO(dateVal, i);
        var occurrence = {
          id: makeId(), title: title, notes: notes, category: category, date: occDate, done: false,
          recurrenceGroupId: groupId, recurrenceIndex: i
        };
        state.tasks.push(occurrence);
        markRowAnimation(occurrence.id, "new");
      }
    } else {
      var created = { id: makeId(), title: title, notes: notes, category: category, date: noDate ? null : dateVal, done: false, recurrenceGroupId: null, recurrenceIndex: null };
      state.tasks.push(created);
      markRowAnimation(created.id, "new");
    }
  }
  saveTasks();
  closeModal();
  renderContent();
}

function deleteTaskById(id){
  var t = state.tasks.find(function(x){ return x.id === id; });
  if (!t) return;
  if (t.recurrenceGroupId) {
    var all = window.confirm("Essa tarefa faz parte de uma repetição.\n\nOK = excluir essa e todas as futuras dessa série\nCancelar = excluir só essa");
    if (all) {
      state.tasks = state.tasks.filter(function(x){ return !(x.recurrenceGroupId === t.recurrenceGroupId && x.recurrenceIndex >= t.recurrenceIndex); });
    } else {
      state.tasks = state.tasks.filter(function(x){ return x.id !== id; });
    }
  } else {
    state.tasks = state.tasks.filter(function(x){ return x.id !== id; });
  }
  saveTasks();
}

