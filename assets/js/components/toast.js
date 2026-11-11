/* Aviso curto no rodapé (fora do #app, para sobreviver aos re-renders).
   action (opcional): { label, run } mostra um botão, como "Desfazer". */
var toastTimer = null;
var toastAction = null;
function showToast(message, action){
  var el = document.getElementById("aa-toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "aa-toast";
    el.className = "aa-toast";
    el.setAttribute("role", "status");
    el.setAttribute("aria-live", "polite");
    el.innerHTML = '<span class="aa-toast-text"></span><button type="button" class="aa-toast-action"></button>';
    el.querySelector(".aa-toast-action").addEventListener("click", function(){
      var run = toastAction && toastAction.run;
      hideToast();
      if (run) run();
    });
    document.body.appendChild(el);
  }
  toastAction = action || null;
  el.querySelector(".aa-toast-text").textContent = message;
  el.querySelector(".aa-toast-action").textContent = action ? action.label : "";
  el.classList.toggle("has-action", !!action);
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 7000 : 3200);
}
function hideToast(){
  var el = document.getElementById("aa-toast");
  clearTimeout(toastTimer);
  toastAction = null;
  if (el) el.classList.remove("show", "has-action");
}
