/* ---------------- Armazenamento: cache local + nuvem (Supabase) ---------------- */

// >>> COLE AQUI OS DADOS DO SEU PROJETO SUPABASE (Project Settings > API) <<<
var SUPABASE_URL = "https://weggoskpexqhtpuiimgh.supabase.co";
var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ2dvc2twZXhxaHRwdWlpbWdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMjg3ODMsImV4cCI6MjEwNDgwNDc4M30.xmFGUnnOP5LN2oqaiBHHSCaoFWjb9rOyBcAph4szeZ8";

var supabaseClient = (window.supabase && SUPABASE_URL.indexOf("http") === 0 && SUPABASE_ANON_KEY.length > 20)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

var currentUser = null;
var authError = "";
var authBusy = false;
var saveQueues = Object.create(null);
var saveVersions = Object.create(null);
var cloudLoadErrors = Object.create(null);

var storageOK = true;
try { localStorage.setItem("__test__","1"); localStorage.removeItem("__test__"); } catch(e){ storageOK = false; }

function loadJSON(key, fallback){
  if (!storageOK) return fallback;
  try {
    var raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch(e){ return fallback; }
}
function save(key, value){
  if (!storageOK) return false;
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch(e){ storageOK = false; console.error("NÃ£o foi possÃ­vel salvar no armazenamento local:", e); return false; }
}
function stableJson(value){
  if (Array.isArray(value)) return "["+value.map(stableJson).join(",")+"]";
  if (value && typeof value === "object") {
    return "{"+Object.keys(value).sort().map(function(key){ return JSON.stringify(key)+":"+stableJson(value[key]); }).join(",")+"}";
  }
  return JSON.stringify(value);
}

async function fetchKV(key){
  if (!supabaseClient || !currentUser) return { ok: false, found: false, value: undefined };
  try {
    var res = await supabaseClient
      .from("kv_store")
      .select("value")
      .eq("user_id", currentUser.id)
      .eq("key", key)
      .maybeSingle();
    if (res.error) {
      console.error("Erro ao carregar "+key+" do Supabase:", res.error);
      return { ok: false, found: false, value: undefined };
    }
    if (!res.data) return { ok: true, found: false, value: undefined };
    return { ok: true, found: true, value: res.data.value };
  } catch(e){
    console.error("Erro ao carregar "+key+" do Supabase:", e);
    return { ok: false, found: false, value: undefined };
  }
}
async function saveKV(key, value){
  if (!supabaseClient || !currentUser) return false;
  try {
    var res = await supabaseClient.from("kv_store").upsert({
      user_id: currentUser.id,
      key: key,
      value: value,
      updated_at: new Date().toISOString()
    });
    if (res.error) {
      console.error("Erro ao salvar "+key+" no Supabase:", res.error);
      return false;
    }
    return true;
  } catch(e){
    console.error("Erro ao salvar "+key+" no Supabase:", e);
    return false;
  }
}

// Carrega: tenta a nuvem primeiro (e já atualiza o cache local); se falhar, usa o cache local
async function loadData(key, fallback){
  var local = loadJSON(key, fallback);
  if (supabaseClient && currentUser) {
    var remote = await fetchKV(key);
    if (!remote.ok) cloudLoadErrors[key] = true;
    else delete cloudLoadErrors[key];
    if (remote.ok && remote.found) { save(key, remote.value); return remote.value; }
  }
  return local;
}
// Salva: grava local na hora e manda pra nuvem em segundo plano
function persist(key, value){
  save(key, value);
  if (supabaseClient && currentUser) {
    saveVersions[key] = (saveVersions[key] || 0) + 1;
    var version = saveVersions[key];
    var previous = saveQueues[key] || Promise.resolve();
    saveQueues[key] = previous.catch(function(){}).then(function(){ return saveKV(key, value); }).then(function(ok){
      if (version !== saveVersions[key]) return;
      if (ok) {
        delete cloudLoadErrors[key];
        syncStatus = Object.keys(cloudLoadErrors).length ? "error" : "ok";
      } else {
        syncStatus = "error";
      }
      // Não recria a interface durante edição de notas: o contenteditable
      // precisa permanecer no DOM para não perder foco/cursor.
      if (key !== "agenda-notes" && !state.catManager && !state.modal && !state.finModal && !state.holidayModal) renderShell();
    });
  }
}
