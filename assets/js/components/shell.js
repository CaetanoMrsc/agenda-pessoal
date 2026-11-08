function renderLogin(){
  var app = document.getElementById("app");
  var signingUp = authMode === "signup";
  document.documentElement.setAttribute("data-theme", "light");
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

  var statusLabel = syncStatus === "ok" ? "Sincronizado" : syncStatus === "connecting" ? "Conectando…" : syncStatus === "error" ? "Sem conexão com a nuvem" : "Modo local";
  var currentAccentHex = accentHex(state.accentColor);
  var accentSwatches = Object.keys(ACCENT_PRESETS).map(function(key){
    var label = ACCENT_LABELS[key] || key;
    return '<button type="button" class="aa-accent-swatch '+(state.accentColor===key?"selected":"")+'" style="background:'+accentHex(key)+'" data-action="set-accent" data-accent="'+key+'" title="'+label+'" aria-label="'+label+'"></button>';
  }).join("");

  app.innerHTML =
    '<div class="aa-sidebar">' +
      '<div class="aa-brand" title="'+formatLongDate(today)+'">' +
        '<span class="aa-brand-mark" aria-hidden="true">' +
          '<span class="aa-brand-initials">'+BRAND_INITIALS+'</span>' +
          '<span class="aa-brand-day">'+pad(fromISO(today).getDate())+'</span>' +
        '</span>Agenda' +
      '</div>' +
      '<nav class="aa-nav" aria-label="Principal">' +
        navBtn("dashboard","dashboard","Painel") +
        navBtn("calendar","calendar","Calendário") +
        navBtn("finance","wallet","Finanças") +
        navBtn("notes","notes","Notas") +
        navBtn("tasks","tasks","Tarefas") +
      '</nav>' +
      '<div class="aa-settings">' +
        '<button class="aa-settings-trigger '+(settingsOpen?"open":"")+'" data-action="toggle-settings" aria-expanded="'+(settingsOpen?"true":"false")+'" aria-label="Abrir opções">' +
          '<span class="aa-settings-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
          '<span class="aa-settings-label">Opções</span>' +
          '<svg class="aa-settings-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>' +
        '</button>' +
        (settingsOpen ? '<div class="aa-settings-panel">' +
          '<button class="aa-settings-item" data-action="toggle-theme">' +
            '<span class="aa-settings-item-icon">'+(state.theme==="light" ? ICONS.moon : ICONS.sun)+'</span>' +
            '<span class="aa-settings-item-label">'+(state.theme==="light" ? "Modo escuro" : "Modo claro")+'</span>' +
          '</button>' +
          '<button class="aa-settings-item" data-action="toggle-accent-picker">' +
            '<span class="aa-settings-color" style="background:'+currentAccentHex+'"></span>' +
            '<span class="aa-settings-item-label">Cor de destaque</span>' +
            '<span class="aa-settings-item-value">'+(ACCENT_LABELS[state.accentColor] || state.accentColor)+'</span>' +
          '</button>' +
          (accentPickerOpen ? '<div class="aa-accent-dropdown">'+accentSwatches+'</div>' : '') +
          '<div class="aa-settings-divider"></div>' +
          '<div class="aa-settings-item aa-settings-sync">' +
            '<span class="aa-settings-item-icon">'+(syncStatus==="error"?'!':'☁')+'</span>' +
            '<span class="aa-settings-item-label">'+statusLabel+'</span>' +
          '</div>' +
          (currentUser ? '<div class="aa-settings-divider"></div><button class="aa-settings-item aa-settings-logout" data-action="logout"><span class="aa-settings-item-icon">↪</span><span class="aa-settings-item-label">Sair</span></button>' : '') +
        '</div>' : '') +
      '</div>' +
    '</div>' +
    '<div class="aa-main">' +
      (syncStatus === "not-configured" ? '<div class="aa-banner">Sincronização com a nuvem não configurada — dados salvos só neste navegador.</div>' : "") +
      '<header class="aa-topbar">' +
        '<div class="aa-topbar-title">' +
          '<p class="aa-mono">'+formatKickerDate(today)+'</p>' +
          '<h1>'+viewTitle()+'</h1>' +
        '</div>' +
        '<div class="aa-topbar-actions">' +
        '<button type="button" class="aa-cmd-trigger" data-action="open-command" aria-label="Buscar ou criar tarefa (Ctrl+K)">'+ICONS.search+'<span class="aa-cmd-trigger-label">Buscar ou criar</span><kbd class="aa-kbd">Ctrl K</kbd></button>' +
        (state.view === "notes" ? "" : '<button class="aa-add-btn" data-action="open-add" aria-label="'+(state.view==="finance"?"Nova transação":"Nova tarefa")+'">'+ICONS.plus+'<span class="aa-add-btn-label">'+(state.view==="finance"?"Nova transação":"Nova tarefa")+'</span></button>') +
        '</div>' +
      '</header>' +
      '<div class="aa-content" id="content"></div>' +
    '</div>' +
    (state.modal ? modalHTML() : (state.finModal ? finModalHTML() : (state.holidayModal ? holidayModalHTML() : "")));

  document.documentElement.setAttribute("data-theme", state.theme);
  applyAccentColor();
  renderContent();
  if (keepScroll) document.querySelector(".aa-main").scrollTop = keepScroll;
}
var lastShellView = null;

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
  if (state.view === "finance") return "Finanças";
  if (state.view === "notes") return "Notas";
  return "Tarefas";
}

function contentHTMLForView(){
  if (state.view === "dashboard") return dashboardHTML();
  if (state.view === "calendar") return calendarHTML();
  if (state.view === "finance") return financeHTML();
  if (state.view === "notes") return notesHTML();
  return tasksViewHTML();
}
function renderContent(){
  var el = document.getElementById("content");
  if (!el) return;
  el.innerHTML = contentHTMLForView();
  updateNavCounts();
}

