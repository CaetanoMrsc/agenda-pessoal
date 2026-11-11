/* Atualiza a data do painel quando o dia vira: ao voltar para a aba e,
   com a aba aberta, numa checagem por minuto. */
function refreshToday(){
  if (document.visibilityState !== "visible") return;
  var currentDate = todayISO();
  if (currentDate !== today) { today = currentDate; if (loaded) renderShell(); }
}
document.addEventListener("visibilitychange", refreshToday);
setInterval(refreshToday, 60000);

initApp();
