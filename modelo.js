(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var VERSAO = 1;

  function criarEstadoPadrao() {
    return {
      versao: VERSAO,
      configuracao: {
        dataInicial: '',
        permanenciaPadrao: 3,
        permanenciaPersonalizada: false
      },
      sequencia: []
    };
  }

  // IDs são números sequenciais: máximo atual + 1 (imutáveis após criação).
  function proximoId(sequencia) {
    var maximo = 0;
    for (var i = 0; i < sequencia.length; i++) {
      var id = sequencia[i] && sequencia[i].id;
      if (typeof id === 'number' && id > maximo) {
        maximo = id;
      }
    }
    return maximo + 1;
  }

  function criarPessoa(nome, dias, id) {
    return { id: id, nome: nome, dias: dias };
  }

  // Validações da RN18. Retorna lista de erros; lista vazia = válido.
  function validar(configuracao, sequencia) {
    var erros = [];

    if (!configuracao || !configuracao.dataInicial) {
      erros.push({ campo: 'configuracao.dataInicial', mensagem: 'Data inicial é obrigatória.' });
    }

    if (!configuracao || typeof configuracao.permanenciaPadrao !== 'number' || configuracao.permanenciaPadrao < 1) {
      erros.push({ campo: 'configuracao.permanenciaPadrao', mensagem: 'Permanência padrão deve ser no mínimo 1.' });
    }

    var nomesVistos = {};
    var idsVistos = {};
    for (var i = 0; i < sequencia.length; i++) {
      var pessoa = sequencia[i];
      if (!pessoa || typeof pessoa !== 'object') {
        erros.push({ campo: 'sequencia[' + i + ']', mensagem: 'Entrada de pessoa inválida.' });
        continue;
      }

      if (typeof pessoa.id !== 'number' || pessoa.id < 1) {
        erros.push({ campo: 'sequencia[' + i + '].id', mensagem: 'O identificador da pessoa é inválido.' });
      } else if (idsVistos[pessoa.id]) {
        erros.push({ campo: 'sequencia[' + i + '].id', mensagem: 'Identificador duplicado na sequência.' });
      } else {
        idsVistos[pessoa.id] = true;
      }

      var nome = typeof pessoa.nome === 'string' ? pessoa.nome.trim() : '';
      if (!nome) {
        erros.push({ campo: 'sequencia[' + i + '].nome', mensagem: 'O nome não pode ser vazio.' });
      } else {
        var chave = nome.toLowerCase();
        if (nomesVistos[chave]) {
          erros.push({ campo: 'sequencia[' + i + '].nome', mensagem: 'Nome duplicado na sequência: ' + nome + '.' });
        }
        nomesVistos[chave] = true;
      }

      if (typeof pessoa.dias !== 'number' || pessoa.dias < 1) {
        erros.push({ campo: 'sequencia[' + i + '].dias', mensagem: 'A permanência individual deve ser no mínimo 1.' });
      }
    }

    return erros;
  }

  RC.modelo = {
    VERSAO: VERSAO,
    criarEstadoPadrao: criarEstadoPadrao,
    proximoId: proximoId,
    criarPessoa: criarPessoa,
    validar: validar
  };
})(typeof window !== 'undefined' ? window : globalThis);
