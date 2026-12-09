(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};
  var datas = RC.datas;

  function obterDuracao(configuracao, pessoa) {
    if (configuracao.permanenciaPersonalizada && typeof pessoa.dias === 'number') {
      return Math.max(1, pessoa.dias);
    }
    var padrao = typeof configuracao.permanenciaPadrao === 'number' ? configuracao.permanenciaPadrao : 1;
    return Math.max(1, padrao);
  }

  // Fonte única de verdade (RN00/RN12). dataFim é inclusivo (YYYY-MM-DD).
  function calcularProgramacao(configuracao, sequencia, dataFim) {
    var resultado = { periodos: [], dias: [], proximasEntregas: [] };

    if (!configuracao || !configuracao.dataInicial || !sequencia || sequencia.length === 0 || !dataFim) {
      return resultado;
    }

    var dataInicial = configuracao.dataInicial;
    if (datas.comparar(dataInicial, dataFim) > 0) {
      return resultado;
    }

    var indice = 0;
    var inicioPeriodo = dataInicial;

    while (datas.comparar(inicioPeriodo, dataFim) <= 0) {
      var pessoa = sequencia[indice % sequencia.length];
      var duracao = obterDuracao(configuracao, pessoa);
      var fimNatural = datas.adicionarDias(inicioPeriodo, duracao - 1);
      var fimEfetivo = datas.comparar(fimNatural, dataFim) <= 0 ? fimNatural : dataFim;
      var truncado = datas.comparar(fimEfetivo, fimNatural) < 0;

      var proximoResponsavelId = undefined;
      if (!truncado && sequencia.length > 1) {
        proximoResponsavelId = sequencia[(indice + 1) % sequencia.length].id;
      }

      resultado.periodos.push({
        inicio: inicioPeriodo,
        fim: fimEfetivo,
        responsavelId: pessoa.id,
        proximoResponsavelId: proximoResponsavelId
      });

      inicioPeriodo = datas.adicionarDias(fimEfetivo, 1);
      indice++;
    }

    // Deriva dias calculados (RN10).
    for (var i = 0; i < resultado.periodos.length; i++) {
      var periodo = resultado.periodos[i];
      var dataAtual = periodo.inicio;
      while (datas.comparar(dataAtual, periodo.fim) <= 0) {
        var ehEntrega = datas.comparar(dataAtual, periodo.fim) === 0 && periodo.proximoResponsavelId !== undefined;
        resultado.dias.push({
          data: dataAtual,
          responsavelId: periodo.responsavelId,
          ehEntrega: ehEntrega,
          proximaPessoaId: ehEntrega ? periodo.proximoResponsavelId : undefined
        });
        dataAtual = datas.adicionarDias(dataAtual, 1);
      }
    }

    // Deriva próximas entregas (RN11).
    for (var j = 0; j < resultado.periodos.length; j++) {
      var p = resultado.periodos[j];
      if (p.proximoResponsavelId !== undefined) {
        resultado.proximasEntregas.push({
          data: p.fim,
          responsavelId: p.responsavelId,
          destinatarioId: p.proximoResponsavelId
        });
      }
    }

    return resultado;
  }

  RC.programacao = {
    calcularProgramacao: calcularProgramacao,
    obterDuracao: obterDuracao
  };
})(typeof window !== 'undefined' ? window : globalThis);
