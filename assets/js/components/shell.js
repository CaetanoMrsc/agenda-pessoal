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

  var statusLabel = syncStatus === "ok" ? "Sincronizado" : syncStatus === "connecting" ? "Conectando…" : syncStatus === "error" ? "Sem conexão com a nuvem" : "Modo local";
  var currentAccentHex = state.theme === "dark" ? (ACCENT_PRESETS[state.accentColor]||ACCENT_PRESETS.blue).dark : (ACCENT_PRESETS[state.accentColor]||ACCENT_PRESETS.blue).light;
  var accentSwatches = Object.keys(ACCENT_PRESETS).map(function(key){
    var hex = state.theme === "dark" ? ACCENT_PRESETS[key].dark : ACCENT_PRESETS[key].light;
    return '<button type="button" class="aa-accent-swatch '+(state.accentColor===key?"selected":"")+'" style="background:'+hex+'" data-action="set-accent" data-accent="'+key+'" title="'+key+'"></button>';
  }).join("");

  app.innerHTML =
    '<div class="aa-sidebar">' +
      '<div class="aa-brand">Agenda</div>' +
      '<nav class="aa-nav">' +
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
            '<span class="aa-settings-item-value">'+state.accentColor+'</span>' +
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
        '<div>' +
          '<h1>'+viewTitle()+'</h1>' +
          '<p>'+formatLongDate(today)+'</p>' +
        '</div>' +
        (state.view === "notes" ? "" : '<button class="aa-add-btn" data-action="open-add">'+ICONS.plus+' '+(state.view==="finance"?"Nova transação":"Nova tarefa")+'</button>') +
      '</header>' +
      '<div class="aa-content" id="content"></div>' +
    '</div>' +
    (state.modal ? modalHTML() : (state.finModal ? finModalHTML() : (state.holidayModal ? holidayModalHTML() : "")));

  document.documentElement.setAttribute("data-theme", state.theme);
  applyAccentColor();
  renderContent();
}

function navBtn(view, icon, label){
  return '<button class="aa-nav-btn '+(state.view===view?"active":"")+'" data-action="set-view" data-view="'+view+'">'+ICONS[icon]+'<span class="aa-label">'+label+'</span></button>';
}
function viewTitle(){
  if (state.view === "dashboard") return "Painel";
  if (state.view === "calendar") return "Calendário";
  if (state.view === "finance") return "Finanças";
  if (state.view === "notes") return "Notas";
  return "Tarefas";
}

function renderContent(){
  var el = document.getElementById("content");
  if (state.view === "dashboard") el.innerHTML = dashboardHTML();
  else if (state.view === "calendar") el.innerHTML = calendarHTML();
  else if (state.view === "finance") el.innerHTML = financeHTML();
  else if (state.view === "notes") { el.innerHTML = notesHTML(); }
  else el.innerHTML = tasksViewHTML();
}

