/* Aviso curto no rodapé (fora do #app, para sobreviver aos re-renders). */
var toastTimer = null;
function showToast(message){
  var el = document.getElementById("aa-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "aa-toast";
    el.className = "aa-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function(){ el.classList.remove("show"); }, 3200);
}
