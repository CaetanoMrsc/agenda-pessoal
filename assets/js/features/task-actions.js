// prefill (opcional): { title, category } vindo da captura rápida
function openModal(editingId, defaultDate, prefill){
  closeAllModals();
  state.modal = { editingId: editingId || null, defaultDate: defaultDate || null, prefill: prefill || null };
  mountOverlay(modalHTML());
  var titleInput = document.getElementById("modal-title");
  if (titleInput) titleInput.focus();
}
function closeModal(){
  state.modal = null;
  removeOverlay("aa-task-overlay");
}
function openHolidayModal(editingId){
  closeAllModals();
  state.holidayModal = { editingId: editingId || null };
  mountOverlay(holidayModalHTML());
  var nameInput = document.getElementById("holiday-name");
  if (nameInput) nameInput.focus();
}
function closeHolidayModal(){
  state.holidayModal = null;
  removeOverlay("aa-holiday-overlay");
  if (loaded) renderContent();
}
function saveUserHolidayFromModal(){
  if (!state.holidayModal) return;
  var nameInput = document.getElementById("holiday-name");
  var dateInput = document.getElementById("holiday-date");
  var name = nameInput.value.trim();
  var date = dateInput.value;
  if (!name) { nameInput.focus(); return; }
  if (!date) { dateInput.focus(); return; }
  var yearly = document.getElementById("holiday-yearly").checked;
  var existing = state.holidayModal.editingId
    ? state.userHolidays.find(function(h){ return h.id === state.holidayModal.editingId; })
    : null;
  if (existing) { existing.name = name; existing.date = date; existing.yearly = yearly; }
  else state.userHolidays.push({ id: makeId(), name: name, date: date, yearly: yearly });
  saveUserHolidays();
  closeHolidayModal();
}
function deleteUserHoliday(id){
  var holiday = state.userHolidays.find(function(h){ return h.id === id; });
  if (!holiday) return;
  showDialog({
    title: "Excluir feriado pessoal",
    message: "“"+holiday.name+"” será removido do calendário.",
    actions: [{ label: "Cancelar", value: null }, { label: "Excluir", value: true, kind: "danger" }]
  }).then(function(ok){
    if (!ok) return;
    state.userHolidays = state.userHolidays.filter(function(h){ return h.id !== id; });
    saveUserHolidays();
    closeHolidayModal();
  });
}

function saveTaskFromModal(){
  if (!state.modal) return;
  var titleInput = document.getElementById("modal-title");
  var title = titleInput.value.trim();
  if (!title) { titleInput.focus(); return; }
  var notes = document.getElementById("modal-notes").value.trim();
  var catRow = document.getElementById("modal-cat-row");
  var category = catRow.getAttribute("data-selected");
  var noDate = document.getElementById("modal-nodate").checked;
  var dateVal = document.getElementById("modal-date").value || today;

  // Se a tarefa em edição sumiu (excluída em outro aparelho), salva como nova.
  var editing = state.modal.editingId ? state.tasks.find(function(x){ return x.id === state.modal.editingId; }) : null;
  if (editing) {
    editing.title = title; editing.notes = notes; editing.category = category; editing.date = noDate ? null : dateVal;
    markRowAnimation(editing.id, "new"); // mostra onde a tarefa editada foi parar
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

/* Excluir tarefa: as de uma repetição perguntam antes (só esta, as próximas ou
   cancelar); todas podem ser desfeitas pelo aviso no rodapé. */
function requestDeleteTask(id){
  var t = state.tasks.find(function(x){ return x.id === id; });
  if (!t) return;
  var series = t.recurrenceGroupId
    ? state.tasks.filter(function(x){ return x.recurrenceGroupId === t.recurrenceGroupId && x.recurrenceIndex >= t.recurrenceIndex; })
    : [t];
  if (series.length <= 1) { removeTasks([t], id); return; }
  var following = series.length - 1;
  showDialog({
    title: "Excluir tarefa repetida",
    message: "“"+t.title+"” faz parte de uma repetição.",
    actions: [
      { label: "Cancelar", value: null },
      { label: "Só esta", value: "one" },
      { label: "Esta e "+(following === 1 ? "a próxima" : "as próximas "+following), value: "all", kind: "danger" }
    ]
  }).then(function(choice){
    if (choice) removeTasks(choice === "all" ? series : [t], id);
  });
}
function removeTasks(list, primaryId){
  if (state.modal) closeModal();
  collapseTaskRows(primaryId, function(){
    var ids = {};
    list.forEach(function(x){ ids[x.id] = true; });
    state.tasks = state.tasks.filter(function(x){ return !ids[x.id]; });
    saveTasks();
    renderContent();
    showToast(list.length === 1 ? "Tarefa excluída" : list.length+" tarefas excluídas", { label: "Desfazer", run: function(){
      if (!loaded) return;
      var present = {};
      state.tasks.forEach(function(x){ present[x.id] = true; });
      list.forEach(function(x){ if (!present[x.id]) { state.tasks.push(x); markRowAnimation(x.id, "new"); } });
      saveTasks();
      renderContent();
    }});
  });
}
