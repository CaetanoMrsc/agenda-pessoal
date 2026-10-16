/* Authentication */

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange(function(event, session){
    if (event === "SIGNED_OUT") {
      appLoadGeneration++;
      appLoadingUserId = null;
      unsubscribeRealtime();
      currentUser = null;
      loaded = false;
      authError = "";
      authMessage = "";
      resetAccountState();
      renderLogin();
    } else if (event === "SIGNED_IN" && session && (!currentUser || currentUser.id !== session.user.id)) {
      window.setTimeout(function(){
        currentUser = session.user;
        loaded = false;
        resetAccountState();
        initApp();
      }, 0);
    }
  });
}

document.addEventListener("click", function(e){
  var switchButton = e.target.closest("[data-auth-mode]");
  if (!switchButton || authBusy) return;
  authMode = switchButton.getAttribute("data-auth-mode");
  authError = "";
  authMessage = "";
  renderLogin();
});

document.addEventListener("submit", async function(e){
  if (e.target.id !== "auth-login-form" || !supabaseClient) return;
  e.preventDefault();
  var email = document.getElementById("auth-email").value.trim();
  var password = document.getElementById("auth-password").value;
  var signingUp = authMode === "signup";
  authBusy = true;
  authError = "";
  authMessage = "";
  renderLogin();
  try {
    var result = signingUp
      ? await supabaseClient.auth.signUp({ email: email, password: password })
      : await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (result.error) {
      authError = signingUp
        ? "Não foi possível criar a conta. Confira o e-mail e se a senha atende aos requisitos."
        : "E-mail ou senha incorretos.";
      authBusy = false;
      renderLogin();
      return;
    }
    if (signingUp && !result.data.session) {
      authMode = "login";
      authMessage = "Se o cadastro foi aceito, confira seu e-mail para confirmar e depois entrar.";
      authBusy = false;
      renderLogin();
      return;
    }
    currentUser = result.data.user;
    authBusy = false;
    authError = "";
    authMessage = "";
    await initApp();
  } catch (err) {
    authBusy = false;
    authError = signingUp ? "Não foi possível criar a conta. Tente novamente." : "Não foi possível entrar. Tente novamente.";
    renderLogin();
  }
});
