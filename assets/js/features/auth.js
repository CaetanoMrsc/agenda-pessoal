/* Authentication */

if (supabaseClient) {
  supabaseClient.auth.onAuthStateChange(function(event, session){
    if (event === "SIGNED_OUT") {
      currentUser = null;
      loaded = false;
      authError = "";
      renderLogin();
    } else if (event === "SIGNED_IN" && session && (!currentUser || currentUser.id !== session.user.id)) {
      window.setTimeout(function(){
        currentUser = session.user;
        loaded = false;
        initApp();
      }, 0);
    }
  });
}

document.addEventListener("submit", async function(e){
  if (e.target.id !== "auth-login-form" || !supabaseClient) return;
  e.preventDefault();
  var email = document.getElementById("auth-email").value.trim();
  var password = document.getElementById("auth-password").value;
  authBusy = true;
  authError = "";
  renderLogin();
  try {
    var result = await supabaseClient.auth.signInWithPassword({ email: email, password: password });
    if (result.error) {
      authError = "E-mail ou senha incorretos.";
      authBusy = false;
      renderLogin();
      return;
    }
    currentUser = result.data.user;
    authBusy = false;
    authError = "";
    await initApp();
  } catch (err) {
    authBusy = false;
    authError = "Não foi possível entrar. Tente novamente.";
    renderLogin();
  }
});
