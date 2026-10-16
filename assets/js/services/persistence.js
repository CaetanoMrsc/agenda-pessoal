/* ---------------- Armazenamento: cache local + nuvem (Supabase) ---------------- */

// >>> COLE AQUI OS DADOS DO SEU PROJETO SUPABASE (Project Settings > API) <<<
var SUPABASE_URL = "https://weggoskpexqhtpuiimgh.supabase.co";
var SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndlZ2dvc2twZXhxaHRwdWlpbWdoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODkyMjg3ODMsImV4cCI6MjEwNDgwNDc4M30.xmFGUnnOP5LN2oqaiBHHSCaoFWjb9rOyBcAph4szeZ8";

var supabaseClient = (window.supabase && SUPABASE_URL.indexOf("http") === 0 && SUPABASE_ANON_KEY.length > 20)
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

var currentUser = null;
var authError = "";
var authMessage = "";
var authMode = "login";
var authBusy = false;
var saveQueues = Object.create(null);
var saveVersions = Object.create(null);
var cloudLoadErrors = Object.create(null);
var LOCAL_CACHE_PREFIX = "agenda-user:";

var storageOK = true;
try { localStorage.setItem("__test__","1"); localStorage.removeItem("__test__"); } catch(e){ storageOK = false; }

function localCacheKey(key, userId){
  if (!supabaseClient) return key;
  var ownerId = userId || (currentUser && currentUser.id);
  return ownerId ? LOCAL_CACHE_PREFIX+ownerId+":"+key : "agenda-anonymous:"+key;
}
function loadJSON(key, fallback, userId){
  if (!storageOK) return fallback;
  try {
    var raw = localStorage.getItem(localCacheKey(key, userId));
    return raw ? JSON.parse(raw) : fallback;
  } catch(e){ return fallback; }
}
function save(key, value, userId){
  if (!storageOK) return false;
  try { localStorage.setItem(localCacheKey(key, userId), JSON.stringify(value)); return true; }
  catch(e){ storageOK = false; console.error("NÃ£o foi possÃ­vel salvar no armazenamento local:", e); return false; }
}
function stableJson(value){
  if (Array.isArray(value)) return "["+value.map(stableJson).join(",")+"]";
  if (value && typeof value === "object") {
    return "{"+Object.keys(value).sort().map(function(key){ return JSON.stringify(key)+":"+stableJson(value[key]); }).join(",")+"}";
  }
  return JSON.stringify(value);
}

async function fetchKV(key, userId){
  if (!supabaseClient || !userId) return { ok: false, found: false, value: undefined };
  try {
    var res = await supabaseClient
      .from("kv_store")
      .select("value")
      .eq("user_id", userId)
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
async function saveKV(key, value, userId){
  if (!supabaseClient || !userId) return false;
  try {
    var res = await supabaseClient.from("kv_store").upsert({
      user_id: userId,
      key: key,
      value: value,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,key" });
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
  var ownerId = currentUser ? currentUser.id : null;
  var local = loadJSON(key, fallback, ownerId);
  if (supabaseClient && ownerId) {
    var remote = await fetchKV(key, ownerId);
    if (!remote.ok) cloudLoadErrors[ownerId+":"+key] = true;
    else delete cloudLoadErrors[ownerId+":"+key];
    if (remote.ok && remote.found) { save(key, remote.value, ownerId); return remote.value; }
  }
  return local;
}
// Salva: grava local na hora e manda pra nuvem em segundo plano
function persist(key, value){
  var ownerId = currentUser ? currentUser.id : null;
  save(key, value, ownerId);
  if (supabaseClient && ownerId) {
    var queueKey = ownerId+":"+key;
    saveVersions[queueKey] = (saveVersions[queueKey] || 0) + 1;
    var version = saveVersions[queueKey];
    var previous = saveQueues[queueKey] || Promise.resolve();
    saveQueues[queueKey] = previous.catch(function(){}).then(function(){ return saveKV(key, value, ownerId); }).then(function(ok){
      if (version !== saveVersions[queueKey] || !currentUser || currentUser.id !== ownerId) return;
      if (ok) {
        delete cloudLoadErrors[queueKey];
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
