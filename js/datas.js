(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var MS_POR_DIA = 86400000;

  // Converte "YYYY-MM-DD" em um índice inteiro de dias (UTC), sem fuso/DST.
  function paraDiaNumerico(data) {
    var partes = data.split('-');
    var ano = parseInt(partes[0], 10);
    var mes = parseInt(partes[1], 10);
    var dia = parseInt(partes[2], 10);
    return Date.UTC(ano, mes - 1, dia) / MS_POR_DIA;
  }

  function deDiaNumerico(diaNumerico) {
    var data = new Date(diaNumerico * MS_POR_DIA);
    var ano = data.getUTCFullYear();
    var mes = String(data.getUTCMonth() + 1).padStart(2, '0');
    var dia = String(data.getUTCDate()).padStart(2, '0');
    return ano + '-' + mes + '-' + dia;
  }

  function adicionarDias(data, quantidade) {
    return deDiaNumerico(paraDiaNumerico(data) + quantidade);
  }

  function comparar(a, b) {
    var da = paraDiaNumerico(a);
    var db = paraDiaNumerico(b);
    if (da < db) return -1;
    if (da > db) return 1;
    return 0;
  }

  function diasEntre(a, b) {
    return paraDiaNumerico(b) - paraDiaNumerico(a);
  }

  RC.datas = {
    adicionarDias: adicionarDias,
    comparar: comparar,
    diasEntre: diasEntre
  };
})(typeof window !== 'undefined' ? window : globalThis);
