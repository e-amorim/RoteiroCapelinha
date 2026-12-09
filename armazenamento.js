(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var CHAVE_ARMAZENAMENTO = 'rota_capelinha';

  // Estrutura mínima esperada (Modelo de Dados). Dados corrompidos são descartados.
  function validarEstrutura(estado) {
    if (!estado || typeof estado !== 'object') return false;
    if (typeof estado.versao !== 'number') return false;
    if (!estado.configuracao || typeof estado.configuracao !== 'object') return false;
    if (typeof estado.configuracao.dataInicial !== 'string') return false;
    if (typeof estado.configuracao.permanenciaPadrao !== 'number') return false;
    if (typeof estado.configuracao.permanenciaPersonalizada !== 'boolean') return false;
    if (!Array.isArray(estado.sequencia)) return false;
    for (var i = 0; i < estado.sequencia.length; i++) {
      var p = estado.sequencia[i];
      if (!p || typeof p !== 'object') return false;
      if (typeof p.id !== 'number') return false;
      if (typeof p.nome !== 'string') return false;
      if (typeof p.dias !== 'number') return false;
    }
    return true;
  }

  function obterArmazenamento() {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
    return null;
  }

  function carregarEstado() {
    var armazenamento = obterArmazenamento();
    if (armazenamento) {
      try {
        var bruto = armazenamento.getItem(CHAVE_ARMAZENAMENTO);
        if (bruto) {
          var estado = JSON.parse(bruto);
          if (validarEstrutura(estado)) {
            return estado;
          }
        }
      } catch (e) {
        // Dados corrompidos: cai no estado padrão.
      }
    }
    return RC.modelo.criarEstadoPadrao();
  }

  function salvarEstado(estado) {
    var armazenamento = obterArmazenamento();
    if (!armazenamento) return false;
    try {
      armazenamento.setItem(CHAVE_ARMAZENAMENTO, JSON.stringify(estado));
      return true;
    } catch (e) {
      return false;
    }
  }

  function limparDados() {
    var armazenamento = obterArmazenamento();
    if (armazenamento) {
      armazenamento.removeItem(CHAVE_ARMAZENAMENTO);
    }
  }

  RC.armazenamento = {
    CHAVE_ARMAZENAMENTO: CHAVE_ARMAZENAMENTO,
    carregarEstado: carregarEstado,
    salvarEstado: salvarEstado,
    limparDados: limparDados,
    validarEstrutura: validarEstrutura
  };
})(typeof window !== 'undefined' ? window : globalThis);
