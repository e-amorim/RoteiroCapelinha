(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var ROTAS = ['regras', 'calendario', 'dados'];
  var ROTA_PADRAO = 'regras';
  var inicializadores = [];

  var CHAVE_TEMA = 'rota_capelinha_tema';

  function aplicarTema(tema) {
    var raiz = document.documentElement;
    if (tema === 'dark') {
      raiz.classList.add('dark');
      raiz.classList.remove('light');
    } else {
      raiz.classList.add('light');
      raiz.classList.remove('dark');
    }
  }

  function temaAtual() {
    return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  }

  function temaDoSistema() {
    return (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
  }

  function alternarTema() {
    var novo = temaAtual() === 'dark' ? 'light' : 'dark';
    aplicarTema(novo);
    try { global.localStorage.setItem(CHAVE_TEMA, novo); } catch (e) {}
  }

  function iniciarTema() {
    var salvo = null;
    try { salvo = global.localStorage.getItem(CHAVE_TEMA); } catch (e) {}
    aplicarTema((salvo === 'dark' || salvo === 'light') ? salvo : temaDoSistema());

    var botao = document.getElementById('tema-alternar');
    if (botao) {
      botao.addEventListener('click', alternarTema);
    }
  }

  // ------------------------------------------------------------
  // Instalação como aplicativo (PWA)
  // ------------------------------------------------------------

  var eventoInstalacao = null;

  function iniciarInstalacao() {
    var botao = document.getElementById('botao-instalar');

    // Já está rodando como app instalado: não oferecer instalação.
    var instalado = (global.matchMedia && global.matchMedia('(display-mode: standalone)').matches) ||
      global.navigator.standalone === true;
    if (instalado) return;

    global.addEventListener('beforeinstallprompt', function (evento) {
      evento.preventDefault();
      eventoInstalacao = evento;
      if (botao) botao.hidden = false;
    });

    global.addEventListener('appinstalled', function () {
      eventoInstalacao = null;
      if (botao) botao.hidden = true;
    });

    if (botao) {
      botao.addEventListener('click', function () {
        if (!eventoInstalacao) return;
        var evento = eventoInstalacao;
        eventoInstalacao = null;
        botao.hidden = true;
        evento.prompt();
        if (evento.userChoice && typeof evento.userChoice.then === 'function') {
          evento.userChoice.then(function () {});
        }
      });
    }
  }

  function registrarServiceWorker() {
    if (!('serviceWorker' in global.navigator)) return;
    if (global.location.protocol !== 'http:' && global.location.protocol !== 'https:') return;

    global.addEventListener('load', function () {
      global.navigator.serviceWorker.register('sw.js').catch(function (erro) {
        if (global.console && global.console.warn) {
          global.console.warn('Service worker não registrado:', erro);
        }
      });
    });
  }

  function rotaAtual() {
    var hash = global.location.hash.replace('#', '');
    return ROTAS.indexOf(hash) !== -1 ? hash : ROTA_PADRAO;
  }

  function ativarRota(rota) {
    ROTAS.forEach(function (r) {
      var view = document.getElementById('view-' + r);
      if (view) {
        view.classList.toggle('ativa', r === rota);
      }
    });

    var elementos = document.querySelectorAll('[data-rota]');
    Array.prototype.forEach.call(elementos, function (el) {
      var ativo = el.getAttribute('data-rota') === rota;
      el.classList.toggle('ativa', ativo);
      if (el.hasAttribute('aria-current')) {
        el.setAttribute('aria-current', ativo ? 'page' : 'false');
      }
    });
  }

  function rotear() {
    var rota = rotaAtual();
    ativarRota(rota);
    return rota;
  }

  function iniciar() {
    rotear();
    inicializadores.forEach(function (fn) {
      try {
        fn();
      } catch (e) {
        if (global.console && global.console.error) {
          global.console.error('Falha ao inicializar módulo:', e);
        }
      }
    });
  }

  // API pública
  RC.registrarInicializador = function (fn) {
    if (typeof fn === 'function') {
      inicializadores.push(fn);
    }
  };
  RC.rotaAtual = rotaAtual;
  RC.rotear = rotear;
  RC.ROTAS = ROTAS;

  global.addEventListener('hashchange', rotear);

  // Aplica o tema o mais cedo possível (antes do primeiro paint).
  iniciarTema();
  iniciarInstalacao();
  registrarServiceWorker();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})(typeof window !== 'undefined' ? window : globalThis);
