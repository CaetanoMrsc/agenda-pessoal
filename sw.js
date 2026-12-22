/* Service worker da agenda instalada como app (PWA).

   Arquivos do próprio site: sempre tenta a rede primeiro, para nunca prender uma
   versão velha depois de um deploy; a cópia guardada só é usada sem internet.
   Biblioteca do Supabase e fontes (CDN): usa a cópia guardada e atualiza por trás.
   Dados (Supabase, ESPN) não passam por aqui: vão sempre direto para a rede. */
var CACHE = "agenda-v2";
var CDN_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", function(event){
  event.waitUntil(caches.open(CACHE).then(function(cache){ return cache.addAll(["./"]); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener("activate", function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(event){
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);

  if (url.origin === self.location.origin) {
    event.respondWith(
      // no-cache: confere com o servidor a cada vez (resposta curta se nada mudou), em vez de
      // usar a cópia do navegador, que no GitHub Pages pode ficar até 10 minutos desatualizada.
      fetch(request, { cache: "no-cache" }).then(function(response){
        if (response.ok) { var copy = response.clone(); caches.open(CACHE).then(function(cache){ cache.put(request, copy); }); }
        return response;
      }).catch(function(){
        return caches.match(request).then(function(hit){
          return hit || (request.mode === "navigate" ? caches.match("./") : Response.error());
        });
      })
    );
    return;
  }

  if (CDN_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(
      caches.open(CACHE).then(function(cache){
        return cache.match(request).then(function(hit){
          var fresh = fetch(request).then(function(response){
            if (response.ok) cache.put(request, response.clone());
            return response;
          }).catch(function(){ return hit; });
          return hit || fresh;
        });
      })
    );
  }
});
