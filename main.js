(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var ROTAS = ['regras', 'calendario', 'dados'];
  var ROTA_PADRAO = 'regras';
  var inicializadores = [];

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})(typeof window !== 'undefined' ? window : globalThis);
