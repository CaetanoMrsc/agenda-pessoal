/* Button actions and delegated interface events */

document.addEventListener("click", function(e){
  var el = e.target.closest("[data-action]");
  if (!el) return;
  var action = el.getAttribute("data-action");

  if (action === "toggle-settings") {
    settingsOpen = !settingsOpen;
    accentPickerOpen = false;
    renderShell();
  } else if (action === "logout") {
    settingsOpen = false;
    if (!supabaseClient) return;
    supabaseClient.auth.signOut().then(function(result){
      if (result.error) throw result.error;
      appLoadGeneration++;
      appLoadingUserId = null;
      unsubscribeRealtime();
      currentUser = null;
      loaded = false;
      authError = "";
      resetAccountState();
      renderLogin();
    }).catch(function(error){
      console.error("Não foi possível encerrar a sessão:", error);
      authError = "Não foi possível sair. Tente novamente.";
      renderLogin();
    });
  } else if (action === "set-view" || action === "goto-view") {
    var nextView = el.getAttribute("data-view");
    var changingView = nextView !== state.view;
    state.view = nextView;
    accentPickerOpen = false;
    settingsOpen = false;
    if (changingView) withViewTransition(renderShell); else renderShell();
  } else if (action === "toggle-theme") {
    state.theme = state.theme === "light" ? "dark" : "light";
    saveTheme();
    accentPickerOpen = false;
    renderShell();
  } else if (action === "toggle-done") {
    toggleTaskDone(el.getAttribute("data-id"));
  } else if (action === "delete-task") {
    var deleteId = el.getAttribute("data-id");
    var deleting = state.tasks.find(function(x){ return x.id === deleteId; });
    // Tarefas de uma repetição perguntam antes (só essa ou as futuras): sem animação prévia.
    if (deleting && deleting.recurrenceGroupId) { deleteTaskById(deleteId); renderContent(); }
    else collapseTaskRows(deleteId, function(){ deleteTaskById(deleteId); renderContent(); });
  } else if (action === "edit-task") {
    openModal(el.getAttribute("data-id"), null);
  } else if (action === "open-add") {
    if (state.view === "finance") openFinModal(null);
    else openModal(null, state.view === "calendar" ? null : today);
  } else if (action === "add-on-day") {
    if (e.target.closest('[data-stop="1"]')) return;
    openModal(null, el.getAttribute("data-date"));
  } else if (action === "open-holiday-modal") {
    openHolidayModal(null);
  } else if (action === "edit-user-holiday") {
    openHolidayModal(el.getAttribute("data-id"));
  } else if (action === "dismiss-upcoming-holiday") {
    var dismissedHolidayKey = el.getAttribute("data-id");
    if (dismissedHolidayKey && state.dashboardDismissedHolidays.indexOf(dismissedHolidayKey) === -1) {
      state.dashboardDismissedHolidays.push(dismissedHolidayKey);
      saveDashboardDismissedHolidays();
      renderContent();
    }
  } else if (action === "restore-upcoming-holiday") {
    var restoredHolidayKey = el.getAttribute("data-id");
    if (restoredHolidayKey) {
      state.dashboardDismissedHolidays = state.dashboardDismissedHolidays.filter(function(key){ return key !== restoredHolidayKey; });
      saveDashboardDismissedHolidays();
      renderContent();
    }
  } else if (action === "toggle-dismissed-holidays") {
    dashboardShowDismissedHolidays = !dashboardShowDismissedHolidays;
    renderContent();
  } else if (action === "close-holiday-modal") {
    closeHolidayModal();
  } else if (action === "save-user-holiday") {
    saveUserHolidayFromModal();
  } else if (action === "delete-user-holiday") {
    deleteUserHoliday(el.getAttribute("data-id"));
  } else if (action === "close-modal") {
    closeModal();
  } else if (action === "save-task") {
    saveTaskFromModal();
  } else if (action === "delete-task-modal") {
    deleteTaskById(el.getAttribute("data-id"));
    closeModal();
    renderContent();
  } else if (action === "pick-category") {
    var row = document.getElementById("modal-cat-row");
    row.setAttribute("data-selected", el.getAttribute("data-cat"));
    row.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-cat") === el.getAttribute("data-cat"));
    });
  } else if (action === "toggle-new-cat") {
    document.getElementById("modal-new-cat-row").classList.toggle("show");
    var input = document.getElementById("modal-new-cat-name");
    if (input) input.focus();
  } else if (action === "create-category") {
    var nameInput = document.getElementById("modal-new-cat-name");
    var name = nameInput.value.trim();
    if (!name) return;
    var used = state.categories.map(function(c){ return c.color; });
    var color = PALETTE.find(function(p){ return used.indexOf(p) === -1; }) || PALETTE[state.categories.length % PALETTE.length];
    var cat = { id: makeId(), name: name, color: color };
    state.categories.push(cat);
    saveCategories();
    var row = document.getElementById("modal-cat-row");
    row.setAttribute("data-selected", cat.id);
    var newChip = '<button type="button" class="aa-cat-pick selected" data-cat="'+cat.id+'" data-action="pick-category"><span class="aa-dot" style="background:'+cat.color+';width:7px;height:7px"></span>'+escapeHtml(cat.name)+'</button>';
    row.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){ btn.classList.remove("selected"); });
    document.querySelector('[data-action="toggle-new-cat"]').insertAdjacentHTML("beforebegin", newChip);
    nameInput.value = "";
    document.getElementById("modal-new-cat-row").classList.remove("show");
  } else if (action === "quick-add") {
    var qi = document.getElementById("quickadd-input");
    var title = qi.value.trim();
    if (!title) return;
    var quickTask = { id: makeId(), title: title, category: state.categories[0].id, date: today, done: false };
    state.tasks.push(quickTask);
    markRowAnimation(quickTask.id, "new");
    saveTasks();
    renderContent();
    var nextQuick = document.getElementById("quickadd-input");
    if (nextQuick) nextQuick.focus(); // permite adicionar várias seguidas
  } else if (action === "quick-add-nodate") {
    var qni = document.getElementById("quickadd-nodate-input");
    var ndTitle = qni.value.trim();
    if (!ndTitle) return;
    var noDateTask = { id: makeId(), title: ndTitle, category: state.categories[0].id, date: null, done: false };
    state.tasks.push(noDateTask);
    markRowAnimation(noDateTask.id, "new");
    saveTasks();
    renderContent();
    var nextNoDate = document.getElementById("quickadd-nodate-input");
    if (nextNoDate) nextNoDate.focus();
  } else if (action === "quick-add-note") {
    var noteInput = document.getElementById("note-quickadd-input");
    var noteContent = noteInput.value.trim();
    if (!noteContent) return;
    var nidx = state.notes.length;
    var newNoteZIndex = nextNoteZIndex();
    var qaContent = document.getElementById("content");
    var qaAvailW = (qaContent && qaContent.clientWidth) || Math.max(320, window.innerWidth - 60);
    var qaW = Math.min(220, Math.max(150, qaAvailW - 40));
    var perRow = Math.max(1, Math.floor(qaAvailW / (qaW + 20)));
    state.notes.push({
      id: makeId(), content: noteContent, contentHtml: escapeHtml(noteContent), updatedAt: Date.now(),
      x: 20 + (nidx % perRow) * (qaW + 20), y: 20 + Math.floor(nidx / perRow) * 240,
      w: qaW, h: 220, color: NOTE_COLORS[nidx % NOTE_COLORS.length], zIndex: newNoteZIndex
    });
    saveNotes();
    renderContent();
  } else if (action === "toggle-note-color") {
    noteColorOpenId = noteColorOpenId === el.getAttribute("data-id") ? null : el.getAttribute("data-id");
    renderContent();
  } else if (action === "set-note-color") {
    var colorNote = state.notes.find(function(n){ return n.id === el.getAttribute("data-id"); });
    if (!colorNote) return;
    colorNote.color = el.getAttribute("data-color");
    noteColorOpenId = null;
    saveNotes();
    renderContent();
  } else if (action === "add-note-checkbox") {
    var checkboxNoteId = el.getAttribute("data-id");
    var checkboxBody = document.querySelector('.aa-note-body[data-id="'+checkboxNoteId+'"]');
    if (!checkboxBody) return;
    // Se o foco estava num rótulo de checkbox, window.getSelection() não reflete
    // a posição do cursor. Nesse caso, insere logo após a linha em foco.
    var activeRow = lastFocusedCheckRow && checkboxBody.contains(lastFocusedCheckRow) ? lastFocusedCheckRow : null;
    if (activeRow) {
      insertNoteCheckboxAfterRow(checkboxBody, activeRow);
    } else {
      insertNoteCheckboxAtCaret(checkboxBody);
    }
    saveNoteBody(checkboxBody);
  } else if (action === "format-note") {
    formatNoteSelection(el.getAttribute("data-id"), el.getAttribute("data-format"));
  } else if (action === "delete-note") {
    state.notes = state.notes.filter(function(n){ return n.id !== el.getAttribute("data-id"); });
    saveNotes();
    renderContent();
  } else if (action === "toggle-accent-picker") {
    accentPickerOpen = !accentPickerOpen;
    renderShell();
  } else if (action === "set-accent") {
    state.accentColor = el.getAttribute("data-accent");
    saveAccentColor();
    accentPickerOpen = false;
    renderShell();
  } else if (action === "prev-month") {
    var cm = state.calMonth;
    state.calMonth = cm.m === 0 ? { y: cm.y - 1, m: 11 } : { y: cm.y, m: cm.m - 1 };
    withViewTransition(renderContent, "prev");
  } else if (action === "next-month") {
    var cm2 = state.calMonth;
    state.calMonth = cm2.m === 11 ? { y: cm2.y + 1, m: 0 } : { y: cm2.y, m: cm2.m + 1 };
    withViewTransition(renderContent, "next");
  } else if (action === "open-command") {
    openCommandBar();
  } else if (action === "toggle-postpone") {
    var postponeId = el.getAttribute("data-id");
    postponeOpenId = postponeOpenId === postponeId ? null : postponeId;
    renderContent();
    var firstOption = postponeOpenId && document.querySelector(".aa-postpone.open .aa-postpone-option");
    if (firstOption) firstOption.focus();
  } else if (action === "postpone-task") {
    postponeTask(el.getAttribute("data-id"), el.getAttribute("data-when"));
  } else if (action === "this-month") {
    var nowCal = fromISO(today);
    var calTarget = { y: nowCal.getFullYear(), m: nowCal.getMonth() };
    var calDir = monthDirection(state.calMonth, calTarget);
    state.calMonth = calTarget;
    withViewTransition(renderContent, calDir);
  } else if (action === "this-fin-month") {
    var nowFin = fromISO(today);
    var finTarget = { y: nowFin.getFullYear(), m: nowFin.getMonth() };
    var finDir = monthDirection(state.finMonth, finTarget);
    state.finMonth = finTarget;
    withViewTransition(renderContent, finDir);
  } else if (action === "filter-status") {
    state.taskFilter.status = el.getAttribute("data-value");
    state.taskCatFilterOpen = false;
    renderContent();
  } else if (action === "toggle-task-cat-filter") {
    state.taskCatFilterOpen = !state.taskCatFilterOpen;
    renderContent();
  } else if (action === "filter-cat") {
    state.taskFilter.cat = el.getAttribute("data-value");
    state.taskCatFilterOpen = false;
    renderContent();
  } else if (action === "edit-fin") {
    openFinModal(el.getAttribute("data-id"));
  } else if (action === "delete-fin") {
    deleteFinById(el.getAttribute("data-id"));
    renderContent();
  } else if (action === "close-fin-modal") {
    closeFinModal();
  } else if (action === "save-fin") {
    saveFinFromModal();
  } else if (action === "delete-fin-modal") {
    deleteFinById(el.getAttribute("data-id"));
    closeFinModal();
    renderContent();
  } else if (action === "toggle-fin-type") {
    var toggle = document.getElementById("fin-type-toggle");
    toggle.setAttribute("data-selected", el.getAttribute("data-type"));
    toggle.querySelectorAll(".aa-type-btn").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-type") === el.getAttribute("data-type"));
    });
  } else if (action === "pick-fin-category") {
    var frow = document.getElementById("fin-cat-row");
    frow.setAttribute("data-selected", el.getAttribute("data-cat"));
    frow.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){
      btn.classList.toggle("selected", btn.getAttribute("data-cat") === el.getAttribute("data-cat"));
    });
  } else if (action === "toggle-new-fin-cat") {
    document.getElementById("fin-new-cat-row").classList.toggle("show");
    var finp = document.getElementById("fin-new-cat-name");
    if (finp) finp.focus();
  } else if (action === "create-fin-category") {
    var fNameInput = document.getElementById("fin-new-cat-name");
    var fName = fNameInput.value.trim();
    if (!fName) return;
    var fBudgetInput = document.getElementById("fin-new-cat-budget");
    var fBudgetVal = parseFloat(fBudgetInput.value);
    var fUsed = state.finCategories.map(function(c){ return c.color; });
    var fColor = PALETTE.find(function(p){ return fUsed.indexOf(p) === -1; }) || PALETTE[state.finCategories.length % PALETTE.length];
    var fCat = { id: makeId(), name: fName, color: fColor, budget: (fBudgetVal && fBudgetVal > 0) ? fBudgetVal : null };
    state.finCategories.push(fCat);
    saveFinCategories();
    var frow2 = document.getElementById("fin-cat-row");
    frow2.setAttribute("data-selected", fCat.id);
    var fChip = '<button type="button" class="aa-cat-pick selected" data-cat="'+fCat.id+'" data-action="pick-fin-category"><span class="aa-dot" style="background:'+fCat.color+';width:7px;height:7px"></span>'+escapeHtml(fCat.name)+'</button>';
    frow2.querySelectorAll(".aa-cat-pick[data-cat]").forEach(function(btn){ btn.classList.remove("selected"); });
    document.querySelector('[data-action="toggle-new-fin-cat"]').insertAdjacentHTML("beforebegin", fChip);
    fNameInput.value = ""; fBudgetInput.value = "";
    document.getElementById("fin-new-cat-row").classList.remove("show");
  } else if (action === "prev-fin-month") {
    var fm = state.finMonth;
    state.finMonth = fm.m === 0 ? { y: fm.y - 1, m: 11 } : { y: fm.y, m: fm.m - 1 };
    withViewTransition(renderContent, "prev");
  } else if (action === "next-fin-month") {
    var fm2 = state.finMonth;
    state.finMonth = fm2.m === 11 ? { y: fm2.y + 1, m: 0 } : { y: fm2.y, m: fm2.m + 1 };
    withViewTransition(renderContent, "next");
  } else if (action === "filter-fin-type") {
    state.finFilter.type = el.getAttribute("data-value");
    renderContent();
  } else if (action === "filter-fin-cat") {
    state.finFilter.cat = el.getAttribute("data-value");
    renderContent();
  } else if (action === "edit-budget") {
    var bCat = finCatById(el.getAttribute("data-id"));
    var bInput = window.prompt("Orçamento mensal para "+bCat.name+" (R$). Deixe vazio para remover:", bCat.budget != null ? String(bCat.budget) : "");
    if (bInput === null) return;
    var bVal = parseFloat(bInput.replace(",", "."));
    bCat.budget = (bInput.trim() !== "" && !isNaN(bVal) && bVal > 0) ? bVal : null;
    saveFinCategories();
    renderContent();
  } else if (action === "open-cat-manager") {
    colorPickerFor = null;
    openCatManager(el.getAttribute("data-kind"));
  } else if (action === "close-cat-manager") {
    closeCatManager();
  } else if (action === "toggle-cat-color-picker") {
    var tid = el.getAttribute("data-id"), tkind = el.getAttribute("data-kind");
    var currentList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var currentScrollTop = currentList ? currentList.scrollTop : 0;
    if (colorPickerFor === tid) {
      colorPickerFor = null; colorPickerKind = null;
      colorPickerHexEnterApplied = false;
      openCatManager(tkind, currentScrollTop);
    } else {
      var tarr = tkind === "fin" ? state.finCategories : state.categories;
      var tcat = tarr.find(function(c){ return c.id === tid; });
      if (!tcat) return;
      colorPickerFor = tid; colorPickerKind = tkind; colorPickerHexEnterApplied = false; setColorPickerFromHex(tcat.color);
      openCatManager(tkind, currentScrollTop);
      updateColorPickerUI();
    }
  } else if (action === "cancel-cat-color") {
    var cancelList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var cancelScrollTop = cancelList ? cancelList.scrollTop : 0;
    colorPickerFor = null; colorPickerKind = null;
    colorPickerHexEnterApplied = false;
    openCatManager(state.catManager, cancelScrollTop);
  } else if (action === "apply-cat-color") {
    var akind = el.getAttribute("data-kind"), aid = el.getAttribute("data-id");
    var aarr = akind === "fin" ? state.finCategories : state.categories;
    var acat = aarr.find(function(c){ return c.id === aid; });
    var applyList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var applyScrollTop = applyList ? applyList.scrollTop : 0;
    if (acat) {
      acat.color = colorPickerDraft;
      if (akind === "fin") saveFinCategories(); else saveCategories();
      colorPickerFor = null; colorPickerKind = null;
      colorPickerHexEnterApplied = false;
      openCatManager(akind, applyScrollTop);
    }
  } else if (action === "pick-cat-color") {
    /* Mantido para compatibilidade com versões antigas do HTML. */
    var pkind = el.getAttribute("data-kind"), pid = el.getAttribute("data-id"), pcolor = el.getAttribute("data-color");
    var parr = pkind === "fin" ? state.finCategories : state.categories;
    var pcat = parr.find(function(c){ return c.id === pid; });
    if (pcat) {
      var pickList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
      var pickScrollTop = pickList ? pickList.scrollTop : 0;
      pcat.color = pcolor;
      if (pkind === "fin") saveFinCategories(); else saveCategories();
      colorPickerFor = null;
      openCatManager(pkind, pickScrollTop);
    }
  } else if (action === "delete-cat") {
    var dkind = el.getAttribute("data-kind"), did = el.getAttribute("data-id");
    var darr = dkind === "fin" ? state.finCategories : state.categories;
    if (darr.length <= 1) { window.alert("Precisa manter pelo menos uma categoria."); return; }
    var used = dkind === "fin" ? state.finTransactions.some(function(t){ return t.category === did; }) : state.tasks.some(function(t){ return t.category === did; });
    if (used) {
      var okDel = window.confirm("Essa categoria está em uso. Os itens dela serão movidos para a primeira categoria da lista. Continuar?");
      if (!okDel) return;
      var fallback = darr.find(function(c){ return c.id !== did; }).id;
      if (dkind === "fin") { state.finTransactions.forEach(function(t){ if (t.category === did) t.category = fallback; }); saveFinTransactions(); }
      else { state.tasks.forEach(function(t){ if (t.category === did) t.category = fallback; }); saveTasks(); }
    }
    var deleteList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var deleteScrollTop = deleteList ? deleteList.scrollTop : 0;
    if (dkind === "fin") { state.finCategories = darr.filter(function(c){ return c.id !== did; }); saveFinCategories(); }
    else { state.categories = darr.filter(function(c){ return c.id !== did; }); saveCategories(); }
    openCatManager(dkind, deleteScrollTop);
    renderContent();
  } else if (action === "add-cat-manager") {
    var akind = el.getAttribute("data-kind");
    var nameInput = document.getElementById("catmgr-new-name");
    var aName = nameInput.value.trim();
    if (!aName) return;
    var arr2 = akind === "fin" ? state.finCategories : state.categories;
    var used2 = arr2.map(function(c){ return c.color; });
    var color2 = PALETTE.find(function(p){ return used2.indexOf(p) === -1; }) || PALETTE[arr2.length % PALETTE.length];
    var newCat = akind === "fin" ? { id: makeId(), name: aName, color: color2, budget: null } : { id: makeId(), name: aName, color: color2 };
    arr2.push(newCat);
    if (akind === "fin") saveFinCategories(); else saveCategories();
    var addList = document.querySelector(".aa-catmgr-overlay .aa-catmgr-list");
    var addScrollTop = addList ? addList.scrollTop : 0;
    openCatManager(akind, addScrollTop);
  }
});

document.addEventListener("pointerdown", function(e){
  var hue = e.target.closest("[data-color-picker-part=\"hue\"]");
  var sv = e.target.closest("[data-color-picker-part=\"sv\"]");
  if (hue) { colorPickerDrag = "hue"; updateColorPickerFromWheel(e); e.preventDefault(); }
  else if (sv) { colorPickerDrag = "sv"; updateColorPickerFromSV(e); e.preventDefault(); }
});
document.addEventListener("pointermove", function(e){
  if (colorPickerDrag === "hue") updateColorPickerFromWheel(e);
  else if (colorPickerDrag === "sv") updateColorPickerFromSV(e);
});
document.addEventListener("pointerup", function(){ colorPickerDrag = null; });

document.addEventListener("input", function(e){
  if (!e.target.classList || !e.target.classList.contains("aa-color-picker-hex")) return;
  var rgb = hexToRgb(e.target.value);
  if (!rgb) return;
  var hsv = rgbToHsv(rgb.r,rgb.g,rgb.b);
  colorPickerH=hsv.h; colorPickerS=hsv.s; colorPickerV=hsv.v; colorPickerDraft=hsvToHex(colorPickerH,colorPickerS,colorPickerV);
  colorPickerHexEnterApplied=false;
  updateColorPickerUI();
});

document.addEventListener("change", function(e){
  if (e.target.id === "fin-cat-filter") {
    state.finFilter.cat = e.target.value;
    renderContent();
  }
});

function saveCatManagerName(input){
  if (!input) return;
  var kind = input.getAttribute("data-kind");
  var id = input.getAttribute("data-id");
  var newName = input.value.trim();
  if (!newName) return;
  var arr = kind === "fin" ? state.finCategories : state.categories;
  var cat = arr.find(function(c){ return c.id === id; });
  if (cat && cat.name !== newName) {
    cat.name = newName;
    if (kind === "fin") saveFinCategories(); else saveCategories();
  }
}

document.addEventListener("focusout", function(e){
  if (e.target.classList && e.target.classList.contains("aa-catmgr-name")) {
    saveCatManagerName(e.target);
  }
  if (e.target.classList && e.target.classList.contains("aa-note-body")) {
    saveNoteBody(e.target);
  }
  if (e.target.classList && e.target.classList.contains("aa-note-check-label-input")) {
    var outBody = e.target.closest(".aa-note-body");
    if (outBody) saveNoteBody(outBody);
  }
  // Aplica snapshots remotos depois de a edição do cartão terminar.
  if (notesDirtyFromRemote) {
    var blurredNote = e.target.closest ? e.target.closest(".aa-note-body") : null;
    var preserveNoteId = blurredNote ? blurredNote.getAttribute("data-id") : null;
    setTimeout(function(){
      var ae = document.activeElement;
      if (ae && ae.closest && ae.closest(".aa-note-body")) return;
      if (noteDragState || noteResizeState) return;
      applyPendingRemoteNotes(preserveNoteId);
    }, 300);
  }
});
