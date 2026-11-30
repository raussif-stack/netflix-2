const CACHE_PREFIX = "netflix2-pwa-";
const CACHE_VERSION = "v1.36.0";
const SHELL_CACHE = `${CACHE_PREFIX}shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `${CACHE_PREFIX}runtime-${CACHE_VERSION}`;
const META_CACHE = `${CACHE_PREFIX}meta`;
const MIGRATION_KEY = new URL("/__netflix2-pwa-v134-migration-complete__", self.location.origin).href;
const MIGRATION_V1344_KEY = new URL("/__netflix2-pwa-v1344-migration-complete__", self.location.origin).href;
const LEGACY_CACHE_NAMES = ["Shell 1.28.1"];

function isLegacyCacheName(name) {
  return LEGACY_CACHE_NAMES.includes(name) ||
    name.startsWith("pwa Shell v") ||
    name.startsWith("pwa runtime v");
}

// Nunca consulte caches globais: isso pode devolver arquivos de versões antigas.
async function matchCurrentCaches(request) {
  const shell = await caches.open(SHELL_CACHE);
  const shellMatch = await shell.match(request);
  if (shellMatch) return shellMatch;

  const runtime = await caches.open(RUNTIME_CACHE);
  return runtime.match(request);
}

async function migrationInicialPendente() {
  const meta = await caches.open(META_CACHE);
  return !(await meta.match(MIGRATION_KEY));
}

// Migração pontual da v1.34.4: força uma ativação única para retirar páginas
// que ainda executam o aviso antigo, mesmo quando a migração v1.34 já ocorreu.
async function migrationCompatibilidadeV1344Pendente() {
  const meta = await caches.open(META_CACHE);
  return !(await meta.match(MIGRATION_V1344_KEY));
}

const APP_SHELL = [
  "/",
  "/index.html",
  "/pages/serie.html",
  "/pages/assistir.html",
  "/manifest.webmanifest",
  "/css/global.css",
  "/css/home.css",
  "/css/intro.css",
  "/css/serie.css",
  "/css/player.css",
  "/js/theme.js",
  "/js/catalogo.js",
  "/js/main.js",
  "/js/intro.js",
  "/js/cinematic-audio.js",
  "/js/serie.js",
  "/js/player.js",
  "/js/pwa.js",
  "/assets/icons/icon-192.png",
  "/assets/icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const resultados = await Promise.allSettled(
      APP_SHELL.map((arquivo) => cache.add(arquivo))
    );
    const falhas = resultados
      .map((resultado, indice) => ({ resultado, arquivo: APP_SHELL[indice] }))
      .filter(({ resultado }) => resultado.status === "rejected");

    if (falhas.length) {
      console.warn(
        "[NETFLIX 2%] Alguns recursos não entraram no cache inicial:",
        falhas.map(({ arquivo }) => arquivo)
      );
    }

    // A primeira migração para o sistema de atualização precisa ser automática,
    // pois a v1.33.0 não tinha o fluxo novo de aviso. Depois dessa migração,
    // versões futuras aguardam a escolha do usuário na interface.
    if (await migrationInicialPendente() || await migrationCompatibilidadeV1344Pendente()) {
      await self.skipWaiting();
    }
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const migracaoInicial = await migrationInicialPendente();
    const migracaoCompatibilidadeV1344 = await migrationCompatibilidadeV1344Pendente();
    const keys = await caches.keys();
    const cachesLegadosEncontrados = keys.filter(isLegacyCacheName);
    await Promise.all(keys
      .filter((key) =>
        (key.startsWith(CACHE_PREFIX) &&
          ![SHELL_CACHE, RUNTIME_CACHE, META_CACHE].includes(key)) ||
        isLegacyCacheName(key))
      .map((key) => caches.delete(key)));

    // Marca a migração uma única vez. Esse cache de metadados é preservado
    // nas próximas atualizações e não contém dados pessoais do usuário.
    if (migracaoInicial || migracaoCompatibilidadeV1344) {
      const meta = await caches.open(META_CACHE);
      if (migracaoInicial) {
        await meta.put(MIGRATION_KEY, new Response("completed", {
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        }));
      }
      if (migracaoCompatibilidadeV1344) {
        await meta.put(MIGRATION_V1344_KEY, new Response("completed", {
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        }));
      }
    }

    await self.clients.claim();

    // Apenas na transição inicial, recarrega páginas que já eram controladas
    // pela versão anterior. Atualizações futuras recarregam após confirmação.
    if (migracaoInicial || migracaoCompatibilidadeV1344 || cachesLegadosEncontrados.length) {
      const clientes = await self.clients.matchAll({ type: "window" });
      await Promise.all(clientes.map(async (cliente) => {
        try {
          const url = new URL(cliente.url);
          if (url.origin === self.location.origin) await cliente.navigate(cliente.url);
        } catch (erro) {
          console.warn("[NETFLIX 2%] Não foi possível atualizar uma página aberta após limpar caches antigos:", erro);
        }
      }));
    }
  })());
});

// Usado pelas versões futuras, que aguardam a confirmação do usuário.
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "NETFLIX2_SKIP_WAITING") {
    // Mantém a ativação vinculada ao ciclo de vida da mensagem.
    // O navegador só considera a mensagem concluída após skipWaiting resolver.
    event.waitUntil(self.skipWaiting());
  }
});

function isVideoRequest(request, url) {
  return request.destination === "video" ||
    /\.(mp4|webm|mov|m4v|m3u8|ts)(\?|$)/i.test(url.pathname + url.search);
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (isVideoRequest(request, url)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response && response.ok) {
          const cache = await caches.open(RUNTIME_CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await matchCurrentCaches(request);
        if (cached) return cached;
        if (url.pathname.endsWith("/serie.html")) {
          const page = await matchCurrentCaches("/pages/serie.html");
          if (page) return page;
        }
        if (url.pathname.endsWith("/assistir.html")) {
          const page = await matchCurrentCaches("/pages/assistir.html");
          if (page) return page;
        }
        return (await matchCurrentCaches("/index.html")) || new Response(
          "Você está offline e esta página ainda não foi armazenada.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cached = await matchCurrentCaches(request);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        const cache = await caches.open(RUNTIME_CACHE);
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      return new Response("", { status: 504, statusText: "Offline" });
    }
  })());
});
