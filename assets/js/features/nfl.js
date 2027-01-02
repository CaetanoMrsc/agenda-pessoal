/* Denver Broncos no Painel: campanha, posição, próximo jogo, último resultado
   e os jogos na linha do tempo.

   Os dados vêm do calendário do time na API pública (não oficial) da ESPN, que
   aceita ser chamada do navegador e não pede chave. Eles ficam guardados neste
   aparelho por 30 minutos; se a ESPN não responder, o cartão diz isso e o resto
   da agenda segue normal.

   Uma cópia da tabela de jogos (só data, hora e adversário) vai para o Supabase, na
   chave `agenda-nfl-games`, para o widget do iPhone, que não tem acesso à ESPN. A
   agenda só grava essa cópia; quem lê é o widget. */

var NFL_TEAM = { abbr: "DEN", name: "Broncos", fullName: "Denver Broncos" };
var NFL_URL = "https://site.api.espn.com/apis/site/v2/sports/football/nfl/teams/den/schedule";
var NFL_CACHE_KEY = "agenda-device-nfl-den";
var NFL_TTL = 30 * 60000;      // dados guardados por 30 min
var NFL_RETRY = 5 * 60000;     // depois de uma falha, tenta de novo em 5 min
var NFL_LIVE_TTL = 2 * 60000;  // com jogo em andamento, atualiza a cada 2 min

var nflState = { status: "idle", data: null, fetchedAt: 0, retryAt: 0 };

(function loadNflCache(){
  try {
    var cached = JSON.parse(localStorage.getItem(NFL_CACHE_KEY) || "null");
    if (cached && cached.data && Array.isArray(cached.data.games)) {
      nflState.data = cached.data;
      nflState.fetchedAt = cached.at || 0;
      nflState.status = "ok";
    }
  } catch(e){}
})();

function nflScore(competitor){
  var s = competitor && competitor.score;
  if (s == null) return null;
  var n = typeof s === "object" ? Number(s.value != null ? s.value : s.displayValue) : Number(s);
  return isNaN(n) ? null : n;
}

// Resume a resposta da ESPN só no que o Painel usa.
function parseNflSchedule(json){
  var team = json && json.team;
  if (!team || !Array.isArray(json.events)) throw new Error("formato inesperado");
  var games = json.events.map(function(e){
    var c = e.competitions && e.competitions[0];
    if (!c || !Array.isArray(c.competitors)) return null;
    var us = c.competitors.find(function(x){ return x.team && x.team.abbreviation === NFL_TEAM.abbr; });
    var them = c.competitors.find(function(x){ return x !== us; });
    if (!us || !them) return null;
    var timeValid = e.timeValid !== false && c.timeValid !== false;
    var when = new Date(e.date);
    if (isNaN(when.getTime())) return null;
    var type = (c.status && c.status.type) || {};
    return {
      id: String(e.id || e.date),
      // Sem horário definido, a ESPN marca meia-noite de Nova York: vale a data de lá.
      date: timeValid ? toISO(when) : String(e.date).slice(0, 10),
      time: timeValid ? pad(when.getHours()) + ":" + pad(when.getMinutes()) : null,
      home: us.homeAway === "home",
      opponent: (them.team.shortDisplayName || them.team.name || them.team.abbreviation || "").trim(),
      opponentAbbr: them.team.abbreviation || "",
      state: type.state || "pre",          // pre | in | post
      detail: type.shortDetail || "",
      us: nflScore(us),
      them: nflScore(them),
      won: us.winner === true ? true : (them.winner === true ? false : null)
    };
  }).filter(Boolean).sort(function(a, b){ return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
  return {
    record: team.recordSummary || "",
    standing: team.standingSummary || "",
    logo: team.logo || "",
    games: games
  };
}

function nflHasLiveGame(){
  return !!(nflState.data && nflState.data.games.some(function(g){ return g.state === "in"; }));
}

/* Cópia dos jogos para o widget: [{ id, title, date, start }], com start em ISO ou null
   quando o horário não saiu. Compara com o que está na nuvem e grava só se mudou. */
var NFL_WIDGET_KEY = "agenda-nfl-games";
var nflPublished = ""; // conta e busca já conferidas nesta sessão
function nflWidgetGames(){
  return nflState.data.games.map(function(g){
    var start = g.time ? new Date(g.date + "T" + g.time + ":00") : null; // hora deste aparelho
    return { id: g.id, title: NFL_TEAM.name + " " + nflMatchup(g), date: g.date, start: start && !isNaN(start.getTime()) ? start.toISOString() : null };
  });
}
async function publishNflGames(){
  if (!loaded || !supabaseClient || !currentUser || !nflState.data || !nflState.data.games.length) return;
  var userId = currentUser.id, mark = userId + ":" + nflState.fetchedAt;
  if (nflPublished === mark) return;
  nflPublished = mark;
  var games = nflWidgetGames(), remote = await fetchKV(NFL_WIDGET_KEY, userId);
  if (!currentUser || currentUser.id !== userId) return;
  var ok = remote.ok && (remote.found && stableJson(remote.value) === stableJson(games) || await saveKV(NFL_WIDGET_KEY, games, userId));
  // Sem rede, tenta de novo na próxima busca de jogos.
  if (!ok) console.warn("A cópia dos jogos para o widget não foi atualizada.");
}

// Busca os dados se estiverem velhos (chamado ao desenhar o Painel).
function ensureNflData(force){
  publishNflGames();
  if (nflState.status === "loading") return;
  var now = Date.now();
  var ttl = nflHasLiveGame() ? NFL_LIVE_TTL : NFL_TTL;
  if (!force && nflState.data && now - nflState.fetchedAt < ttl) return;
  if (!force && nflState.retryAt && now < nflState.retryAt) return;
  var hadData = !!nflState.data;
  nflState.status = "loading";
  fetch(NFL_URL).then(function(response){
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.json();
  }).then(function(json){
    nflState.data = parseNflSchedule(json);
    nflState.fetchedAt = Date.now();
    nflState.retryAt = 0;
    nflState.status = "ok";
    publishNflGames();
    try { localStorage.setItem(NFL_CACHE_KEY, JSON.stringify({ at: nflState.fetchedAt, data: nflState.data })); } catch(e){}
  }).catch(function(error){
    console.warn("Não foi possível atualizar os jogos do Broncos:", error);
    nflState.retryAt = Date.now() + NFL_RETRY;
    nflState.status = hadData ? "ok" : "error"; // com dados guardados, segue mostrando eles
  }).then(function(){
    if (loaded && (state.view === "dashboard" || state.view === "calendar")) renderContent();
  });
}

/* ---------------- Textos ---------------- */
function nflMatchup(game){ return (game.home ? "vs " : "@ ") + game.opponent; }
function nflStanding(text){
  var m = /^(\d+)(?:st|nd|rd|th) in (.+)$/i.exec(text || "");
  return m ? m[1] + "º na " + m[2] : text;
}
/* Resultado de um jogo encerrado. Placar elástico (17 pontos ou mais, mais de
   duas posses de bola) ganha selo próprio: GG na vitória, RIP na derrota. */
var NFL_BLOWOUT = 17;
function nflOutcome(game){
  if (game.us == null || game.them == null) return null;
  var margin = Math.abs(game.us - game.them);
  if (game.won === true) return margin >= NFL_BLOWOUT ? { label: "GG", tone: "gg", text: "vitória por " + margin } : { label: "V", tone: "win", text: "vitória" };
  if (game.won === false) return margin >= NFL_BLOWOUT ? { label: "RIP", tone: "rip", text: "derrota por " + margin } : { label: "D", tone: "loss", text: "derrota" };
  return { label: "E", tone: "", text: "empate" };
}
function nflResult(game){
  var o = nflOutcome(game);
  return o ? o.label + " " + game.us + "–" + game.them : "";
}
// Selo colorido do resultado (calendário e cartão).
function nflBadgeHTML(game, withScore){
  var o = nflOutcome(game);
  if (!o) return "";
  return '<span class="aa-nfl-badge '+o.tone+'" title="'+escapeHtml(o.text)+'">'+o.label+'</span>' +
    (withScore ? ' <span class="aa-nfl-score">'+game.us+'–'+game.them+'</span>' : '');
}
function nflWhen(game){
  var d = fromISO(game.date);
  return WEEKDAYS[d.getDay()] + " " + formatDayMonth(game.date);
}

function nflGamesBetween(startISO, endISO){
  if (!nflState.data) return [];
  return nflState.data.games.filter(function(g){ return g.date >= startISO && g.date <= endISO; });
}

/* Eventos pessoais que já são o jogo (ex.: "Dolphins at Mile High" no dia do
   jogo contra os Dolphins) saem da linha do tempo, para não aparecerem duas vezes. */
function nflDuplicatesEvent(holiday){
  if (!holiday.id || !nflState.data) return false;
  var name = qcNormalize(holiday.name);
  return nflState.data.games.some(function(g){
    return g.date === holiday.date && g.opponent && name.indexOf(qcNormalize(g.opponent)) !== -1;
  });
}

/* ---------------- HTML ---------------- */
// Linha do jogo na linha do tempo (mesmo formato dos eventos).
function nflDismissKey(game){ return "nfl:" + game.id + "@" + game.date; }
// opts.dismissible: o círculo vira botão (Painel); opts.dismissed: já dispensado.
function nflTimelineRowHTML(game, opts){
  opts = opts && typeof opts === "object" ? opts : {};
  var live = game.state === "in";
  var detail = live ? "NFL · ao vivo · " + game.us + "–" + game.them : game.state === "post" ? "NFL · " + nflResult(game) : "NFL";
  if (opts.dismissed) detail += " · " + formatDayMonth(game.date);
  var label = escapeHtml(NFL_TEAM.name + " " + nflMatchup(game));
  return '<div class="aa-tl-event aa-tl-game'+(live ? " live" : "")+'" title="'+escapeHtml(NFL_TEAM.fullName+" "+nflMatchup(game)+" · "+nflWhen(game))+'">' +
    (opts.dismissible ? timelineCheckHTML(nflDismissKey(game), label, !!opts.dismissed, "aa-nfl-dot") : '<span class="aa-tl-event-dot aa-nfl-dot" aria-hidden="true"></span>') +
    '<span class="aa-tl-event-text">' +
      '<span class="aa-tl-event-name">'+escapeHtml(NFL_TEAM.name + " " + nflMatchup(game))+'</span>' +
      '<span class="aa-tl-event-kind">'+escapeHtml(detail)+'</span>' +
    '</span>' +
  '</div>';
}

// Jogo de hoje, no topo da coluna Hoje.
function nflTodayHTML(){
  var game = nflGamesBetween(today, today)[0];
  if (!game) return "";
  var live = game.state === "in";
  var status = live ? "Ao vivo · " + NFL_TEAM.abbr + " " + game.us + " × " + game.them + " " + game.opponentAbbr
    : game.state === "post" ? "Encerrado · " + nflResult(game)
    : "";
  return '<div class="aa-nfl-today'+(live ? " live" : "")+'">' +
    '<span class="aa-nfl-today-kind aa-mono">Jogo hoje</span>' +
    '<span class="aa-nfl-today-match">'+escapeHtml(NFL_TEAM.name+" "+nflMatchup(game))+'</span>' +
    (status ? '<span class="aa-nfl-today-status">'+escapeHtml(status)+'</span>' : '') +
  '</div>';
}

// Cartão na coluna Sem data.
function nflCardHTML(){
  ensureNflData(false);
  var d = nflState.data;
  var head = '<div class="aa-nfl-head">' +
    (d && d.logo ? '<img class="aa-nfl-logo" src="'+escapeHtml(d.logo)+'" alt="" width="28" height="28" loading="lazy">' : '') +
    '<h2 class="aa-mono" id="col-nfl">'+NFL_TEAM.fullName+'</h2></div>';
  if (!d) {
    var msg = nflState.status === "error"
      ? 'Sem dados da ESPN agora. <button type="button" class="aa-text-btn aa-mono" data-action="nfl-retry">Tentar de novo</button>'
      : 'Carregando jogos…';
    return '<div class="aa-nfl-card" role="region" aria-labelledby="col-nfl">'+head+'<p class="aa-nfl-empty">'+msg+'</p></div>';
  }
  var now = Date.now();
  var upcoming = d.games.filter(function(g){ return g.state !== "post" && g.date >= today; });
  var next = upcoming[0];
  var played = d.games.filter(function(g){ return g.state === "post"; });
  var last = played[played.length - 1];
  var nextHTML = next
    ? '<div class="aa-nfl-line"><span class="aa-mono aa-muted">'+(next.state === "in" ? "Ao vivo" : "Próximo")+'</span>' +
        '<span class="aa-nfl-line-main">'+escapeHtml(nflMatchup(next))+'</span>' +
        '<span class="aa-nfl-line-sub">'+(next.state === "in" ? escapeHtml(next.us + "–" + next.them + " · " + next.detail) : escapeHtml(nflWhen(next)))+'</span></div>'
    : '<div class="aa-nfl-line"><span class="aa-mono aa-muted">Próximo</span><span class="aa-nfl-line-main">Temporada regular encerrada</span></div>';
  var lastHTML = last
    ? '<div class="aa-nfl-line"><span class="aa-mono aa-muted">Último</span>' +
        '<span class="aa-nfl-line-main">'+nflBadgeHTML(last, true)+' '+escapeHtml(nflMatchup(last))+'</span>' +
        '<span class="aa-nfl-line-sub">'+escapeHtml(WEEKDAYS[fromISO(last.date).getDay()]+" "+formatDayMonth(last.date))+'</span></div>'
    : '';
  var stale = nflState.retryAt && now < nflState.retryAt ? '<p class="aa-nfl-stale">Sem conexão com a ESPN · mostrando os dados guardados</p>' : '';
  return '<div class="aa-nfl-card" role="region" aria-labelledby="col-nfl">' + head +
    '<div class="aa-nfl-record"><span class="aa-nfl-record-value">'+escapeHtml(d.record.replace("-", "–"))+'</span>' +
      '<span class="aa-nfl-record-sub">'+escapeHtml(nflStanding(d.standing))+'</span></div>' +
    nextHTML + lastHTML + stale +
  '</div>';
}

document.addEventListener("click", function(e){
  var el = e.target.closest ? e.target.closest('[data-action="nfl-retry"]') : null;
  if (!el) return;
  nflState.retryAt = 0;
  ensureNflData(true);
  if (loaded && state.view === "dashboard") renderContent();
});
// Com o Painel aberto e jogo em andamento, o placar se atualiza sozinho.
setInterval(function(){
  if (loaded && state.view === "dashboard" && document.visibilityState === "visible" && nflHasLiveGame()) ensureNflData(false);
}, 60000);
