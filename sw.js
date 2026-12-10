/* ============================================================
   Service Worker — Rota da Capelinha
   Estratégia: cache do app shell para funcionamento 100% offline.
   Navegação: network-first com fallback para o index em cache.
   Demais recursos: cache-first com atualização em segundo plano.
   ============================================================ */

'use strict';

var VERSAO_CACHE = 'rota-capelinha-v1';

var APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/componentes.css',
  './css/print.css',
  './js/datas.js',
  './js/modelo.js',
  './js/armazenamento.js',
  './js/programacao.js',
  './js/main.js',
  './js/regras.js',
  './js/calendario.js',
  './js/dados.js',
  './assets/icons/icone-192.png',
  './assets/icons/icone-512.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/favicon-32.png'
];

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(VERSAO_CACHE).then(function (cache) {
      return cache.addAll(APP_SHELL);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (chaves) {
      return Promise.all(
        chaves.map(function (chave) {
          if (chave !== VERSAO_CACHE) {
            return caches.delete(chave);
          }
          return Promise.resolve();
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function (evento) {
  var requisicao = evento.request;

  if (requisicao.method !== 'GET') return;

  var url = new URL(requisicao.url);
  if (url.origin !== self.location.origin) return;

  // Navegação: rede primeiro, caindo para o index em cache quando offline.
  if (requisicao.mode === 'navigate') {
    evento.respondWith(
      fetch(requisicao).catch(function () {
        return caches.match('./index.html').then(function (resposta) {
          return resposta || caches.match('./');
        });
      })
    );
    return;
  }

  // Demais recursos: cache primeiro, com atualização em segundo plano.
  evento.respondWith(
    caches.match(requisicao).then(function (emCache) {
      var naRede = fetch(requisicao).then(function (resposta) {
        if (resposta && resposta.ok) {
          var copia = resposta.clone();
          caches.open(VERSAO_CACHE).then(function (cache) {
            cache.put(requisicao, copia);
          });
        }
        return resposta;
      }).catch(function () {
        return emCache;
      });

      return emCache || naRede;
    })
  );
});
