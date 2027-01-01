function renderLogin(){
  var app = document.getElementById("app");
  var signingUp = authMode === "signup";
  document.documentElement.setAttribute("data-theme", deviceTheme());
  app.innerHTML =
    '<div class="aa-auth-page">' +
      '<form class="aa-auth-card" id="auth-login-form">' +
        '<h1>'+(signingUp?'Criar conta':'Agenda')+'</h1>' +
        '<p>'+(supabaseClient?(signingUp?'Crie sua conta para ter uma agenda privada.':'Entre para acessar sua agenda em qualquer dispositivo.'):'A autenticação está indisponível. Verifique a conexão e a configuração do Supabase.')+'</p>' +
        '<div class="aa-auth-field"><label for="auth-email">E-mail</label><input id="auth-email" type="email" autocomplete="email" required></div>' +
        '<div class="aa-auth-field"><label for="auth-password">Senha</label><input id="auth-password" type="password" autocomplete="'+(signingUp?'new-password':'current-password')+'" '+(signingUp?'minlength="8"':'')+' required></div>' +
        '<button class="aa-auth-btn" type="submit" '+(authBusy||!supabaseClient?'disabled':'')+'>'+(authBusy?(signingUp?'Criando conta…':'Entrando…'):(signingUp?'Criar conta':'Entrar'))+'</button>' +
        '<div class="aa-auth-error">'+escapeHtml(authError)+'</div>' +
        '<div class="aa-auth-message">'+escapeHtml(authMessage)+'</div>' +
        (supabaseClient?'<button class="aa-auth-switch" type="button" data-auth-mode="'+(signingUp?'login':'signup')+'" '+(authBusy?'disabled':'')+'>'+(signingUp?'Já tem uma conta? Entrar':'Não tem uma conta? Criar conta')+'</button>':'') +
      '</form>' +
    '</div>';
}

function renderShell(){
  var app = document.getElementById("app");

  if (!loaded) {
    document.documentElement.setAttribute("data-theme", state.theme);
    app.innerHTML = '<div class="aa-loading">Sincronizando com a nuvem…</div>';
    return;
  }

  // O conteúdo rola dentro de .aa-main, que é recriado aqui: guarda a posição
  // para que salvar algo não jogue a tela de volta ao topo.
  var previousMain = document.querySelector(".aa-main");
  var keepScroll = previousMain && lastShellView === state.view ? previousMain.scrollTop : 0;
  lastShellView = state.view;

  var restoreFocus = captureFocus();

  var statusLabel = syncStatusLabel();
  var addLabel = state.view === "finance" ? "Nova transação" : state.view === "notes" ? "Nova nota" : state.view === "college" ? "Nova disciplina" : state.view === "focus" ? "Novo hábito" : state.view === "training" ? "Novo treino" : "Nova tarefa";
  var accentSwatches = Object.keys(ACCENT_PRESETS).map(function(key){
    var label = ACCENT_LABELS[key] || key;
    return '<button type="button" class="aa-accent-swatch '+(state.accentColor===key?"selected":"")+'" style="background:'+accentHex(key)+'" data-action="set-accent" data-accent="'+key+'" title="'+label+'" aria-label="'+label+'"></button>';
  }).join("");

  // Modais abertos ficam onde estão (não são recriados), para que uma
  // atualização vinda da nuvem não apague o que está sendo preenchido.
  Array.prototype.slice.call(app.children).forEach(function(child){
    if (!child.classList.contains("aa-modal-overlay")) child.remove();
  });
  app.insertAdjacentHTML("afterbegin",
    '<div class="aa-sidebar">' +
      // No computador, o logo é o botão do Painel; no celular, o Painel é o primeiro item da barra.
      '<button type="button" class="aa-brand'+(state.view === "dashboard" ? " active" : "")+'" data-action="set-view" data-view="dashboard" aria-label="Painel" title="Ir para o Painel"'+(state.view === "dashboard" ? ' aria-current="page"' : '')+'>' +
        '<span class="aa-brand-mark" aria-hidden="true">' +
          '<span class="aa-brand-initials">'+BRAND_INITIALS+'</span>' +
          '<span class="aa-brand-home">'+ICONS.home+'</span>' +
        '</span>Agenda' +
      '</button>' +
      // Em ordem alfabética (fora o Painel).
      '<nav class="aa-nav" aria-label="Principal">' +
        navBtn("dashboard","dashboard","Painel") +
        navBtn("calendar","calendar","Calendário") +
        navBtn("college","school","Faculdade") +
        navBtn("finance","wallet","Finanças") +
        navBtn("focus","timer","Foco") +
        navBtn("notes","notes","Notas") +
        navBtn("tasks","tasks","Tarefas") +
        navBtn("training","training","Treino") +
      '</nav>' +
      '<div class="aa-settings">' +
        '<button class="aa-settings-trigger'+(settingsOpen?" open":"")+(MORE_VIEWS.indexOf(state.view) !== -1 ? " in-more" : "")+'" data-action="toggle-settings" aria-expanded="'+(settingsOpen?"true":"false")+'">' +
          '<span class="aa-settings-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
          '<span class="aa-settings-label">Opções</span><span class="aa-more-label">Mais</span>' +
          '<span class="aa-sync-dot'+(syncStatus==="error"?" show":"")+'" title="Sem conexão com a nuvem"></span>' +
          '<svg class="aa-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</button>' +
        (settingsOpen ? '<div class="aa-settings-panel">' +
          '<nav class="aa-more-nav" aria-label="Mais telas">' +
            moreBtn("college","school","Faculdade") + moreBtn("finance","wallet","Finanças") + moreBtn("notes","notes","Notas") + moreBtn("training","training","Treino") +
          '</nav>' +
          '<button class="aa-settings-item" data-action="toggle-theme">' +
            '<span class="aa-settings-item-icon">'+(state.theme==="light" ? ICONS.moon : ICONS.sun)+'</span>' +
            '<span class="aa-settings-item-label">'+(state.theme==="light" ? "Modo escuro" : "Modo claro")+'</span>' +
          '</button>' +
          '<div class="aa-settings-divider"></div>' +
          '<div class="aa-settings-group">' +
            '<div class="aa-settings-group-head"><span>Cor de destaque</span><span class="aa-settings-item-value">'+(ACCENT_LABELS[state.accentColor] || state.accentColor)+'</span></div>' +
            '<div class="aa-accent-grid" role="group" aria-label="Cor de destaque">'+accentSwatches+'</div>' +
          '</div>' +
          '<div class="aa-settings-divider"></div>' +
          '<div class="aa-settings-item aa-settings-sync'+(syncStatus==="error"?" error":"")+'" role="status">' +
            '<span class="aa-settings-item-icon">'+(syncStatus==="error"?ICONS.alert:ICONS.cloud)+'</span>' +
            '<span class="aa-settings-item-label">'+statusLabel+'</span>' +
          '</div>' +
          (currentUser ? '<div class="aa-settings-divider"></div><button class="aa-settings-item aa-settings-logout" data-action="logout"><span class="aa-settings-item-icon">'+ICONS.logout+'</span><span class="aa-settings-item-label">Sair</span></button>' : '') +
        '</div>' : '') +
      '</div>' +
    '</div>' +
    '<div class="aa-main">' +
      (syncStatus === "not-configured" ? '<div class="aa-banner">Sincronização com a nuvem não configurada — dados salvos só neste navegador.</div>' : "") +
      '<header class="aa-topbar">' +
        '<div class="aa-topbar-title">' +
          '<h1>'+viewTitle()+'</h1>' +
          '<span class="aa-mono aa-topbar-week">Semana '+isoWeekNumber(today)+'</span>' +
        '</div>' +
        '<div class="aa-topbar-actions">' +
        '<button type="button" class="aa-cmd-trigger" data-action="open-command" aria-label="Buscar ou criar tarefa (Ctrl+K)">'+ICONS.search+'<span class="aa-cmd-trigger-label">Buscar ou criar</span><kbd class="aa-kbd">Ctrl K</kbd></button>' +
        '<button type="button" class="aa-add-btn" data-action="open-add" aria-label="'+addLabel+'">'+ICONS.plus+'<span class="aa-add-btn-label">'+addLabel+'</span></button>' +
        '</div>' +
      '</header>' +
      '<div class="aa-content" id="content"></div>' +
    '</div>');
  // Estado e tela sempre de acordo: sem o modal na tela, o estado é limpo.
  if (!app.querySelector(".aa-task-overlay")) state.modal = null;
  if (!app.querySelector(".aa-fin-overlay")) state.finModal = null;
  if (!app.querySelector(".aa-holiday-overlay")) state.holidayModal = null;
  if (!app.querySelector(".aa-catmgr-overlay")) state.catManager = null;
  if (!app.querySelector(".aa-course-overlay")) state.courseModal = null;
  if (!app.querySelector(".aa-day-overlay")) state.dayModal = null;

  document.documentElement.setAttribute("data-theme", state.theme);
  rememberDeviceTheme(state.theme);
  applyAccentColor();
  renderContent();
  renderFocusWidget();
  refreshCategoryPickers();
  if (keepScroll) document.querySelector(".aa-main").scrollTop = keepScroll;
  restoreFocus();
}
var lastShellView = null;

/* Guarda o que está em foco antes de redesenhar e devolve uma função que
   restaura o foco (e o texto digitado, nos campos de adição rápida). */
function captureFocus(){
  var noop = function(){};
  var el = document.activeElement;
  var app = document.getElementById("app");
  if (!el || el === document.body || !app.contains(el) || !el.matches) return noop;
  if (el.closest(".aa-modal-overlay")) return noop; // modais não são recriados
  var selector = null;
  if (el.id) selector = "#" + el.id;
  else if (el.matches(".aa-task-row[data-task-id]")) selector = '.aa-task-row[data-task-id="'+el.getAttribute("data-task-id")+'"]';
  else if (el.matches(".aa-nav-btn[data-view]")) selector = '.aa-nav-btn[data-view="'+el.getAttribute("data-view")+'"]';
  else if (el.matches("[data-action][data-id][data-date]")) selector = '[data-action="'+el.getAttribute("data-action")+'"][data-id="'+el.getAttribute("data-id")+'"][data-date="'+el.getAttribute("data-date")+'"]';
  else if (el.matches("[data-action][data-id]")) selector = '[data-action="'+el.getAttribute("data-action")+'"][data-id="'+el.getAttribute("data-id")+'"]';
  else if (el.matches("[data-action][data-value]")) selector = '[data-action="'+el.getAttribute("data-action")+'"][data-value="'+el.getAttribute("data-value")+'"]';
  else if (el.matches("[data-action]")) selector = '[data-action="'+el.getAttribute("data-action")+'"]';
  if (!selector) return noop;
  var isText = el.tagName === "INPUT" && el.type === "text";
  var value = isText ? el.value : "";
  var start = isText ? el.selectionStart : 0, end = isText ? el.selectionEnd : 0;
  return function(){
    if (el.isConnected) return;
    var active = document.activeElement;
    if (active && active !== document.body && active.isConnected) return; // outra coisa já recebeu o foco
    var next;
    try { next = document.querySelector(selector); } catch(e){ return; }
    if (!next) return;
    if (isText && value) next.value = value;
    next.focus({ preventScroll: true });
    if (isText) { try { next.setSelectionRange(start, end); } catch(e){} }
  };
}

// Atualiza só o indicador de sincronização (sem redesenhar a tela).
function updateSyncStatusUI(){
  if (!loaded) return;
  var failing = syncStatus === "error";
  var dot = document.querySelector(".aa-sync-dot");
  if (dot) dot.classList.toggle("show", failing);
  var item = document.querySelector(".aa-settings-sync");
  if (!item) return;
  item.classList.toggle("error", failing);
  item.querySelector(".aa-settings-item-icon").innerHTML = failing ? ICONS.alert : ICONS.cloud;
  item.querySelector(".aa-settings-item-label").textContent = syncStatusLabel();
}
function syncStatusLabel(){
  return syncStatus === "ok" ? "Sincronizado" : syncStatus === "connecting" ? "Conectando…" : syncStatus === "error" ? "Sem conexão com a nuvem" : "Modo local";
}
// Fecha o painel de opções sem redesenhar a tela.
function closeSettingsPanel(){
  if (!settingsOpen) return;
  settingsOpen = false;
  var panel = document.querySelector(".aa-settings-panel");
  if (panel) panel.remove();
  var trigger = document.querySelector(".aa-settings-trigger");
  if (trigger) { trigger.classList.remove("open"); trigger.setAttribute("aria-expanded", "false"); }
}

function navCount(view){
  if (view === "tasks") return state.tasks.filter(function(t){ return !t.done; }).length;
  if (view === "notes") return state.notes.length;
  return "";
}
function navBtn(view, icon, label){
  var active = state.view === view;
  var count = navCount(view);
  return '<button class="aa-nav-btn '+(active?"active":"")+'" data-action="set-view" data-view="'+view+'"'+(active?' aria-current="page"':'')+'>'+ICONS[icon]+'<span class="aa-label">'+label+'</span><span class="aa-nav-count" data-count-for="'+view+'">'+(count || "")+'</span></button>';
}
/* No celular a barra de baixo tem cinco itens: estas telas saem dela e ficam no
   painel do botão "Mais", que é o mesmo painel de Opções do computador. */
var MORE_VIEWS = ["training", "college", "notes", "finance"];
function moreBtn(view, icon, label){
  var active = state.view === view;
  return '<button type="button" class="aa-more-btn'+(active?" active":"")+'" data-action="set-view" data-view="'+view+'"'+(active?' aria-current="page"':'')+'>'+ICONS[icon]+'<span>'+label+'</span></button>';
}
// Atualiza os contadores do menu sem recriar a interface inteira.
function updateNavCounts(){
  document.querySelectorAll(".aa-nav-count[data-count-for]").forEach(function(el){
    var count = navCount(el.getAttribute("data-count-for"));
    el.textContent = count || "";
  });
}
function viewTitle(){
  if (state.view === "dashboard") return "Painel";
  if (state.view === "calendar") return "Calendário";
  if (state.view === "college") return "Faculdade";
  if (state.view === "focus") return "Foco";
  if (state.view === "training") return "Treino";
  if (state.view === "finance") return "Finanças";
  if (state.view === "notes") return "Notas";
  return "Tarefas";
}

function contentHTMLForView(){
  if (state.view === "dashboard") return dashboardHTML();
  if (state.view === "calendar") return calendarHTML();
  if (state.view === "college") return collegeHTML();
  if (state.view === "focus") return focusHTML();
  if (state.view === "training") return trainingHTML();
  if (state.view === "finance") return financeHTML();
  if (state.view === "notes") return notesHTML();
  return tasksViewHTML();
}
function renderContent(){
  var el = document.getElementById("content");
  if (!el) return;
  var restoreFocus = captureFocus();
  el.innerHTML = contentHTMLForView();
  updateNavCounts();
  refreshDayModal();
  restoreFocus();
}

