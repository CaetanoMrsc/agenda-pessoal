/* Atualiza a data do painel se a aba voltar ativa em outro dia. */
document.addEventListener("visibilitychange", function(){
  if (document.visibilityState !== "visible") return;
  var currentDate = todayISO();
  if (currentDate !== today) { today = currentDate; if (loaded) renderShell(); }
});

initApp();
