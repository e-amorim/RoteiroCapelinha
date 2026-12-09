(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var elementos = null;

  function obterElementos() {
    return {
      exportar: document.getElementById('dados-exportar'),
      importar: document.getElementById('dados-importar'),
      arquivo: document.getElementById('dados-arquivo'),
      limpar: document.getElementById('dados-limpar'),
      banner: document.getElementById('dados-banner')
    };
  }

  function mostrarBanner(texto) {
    if (!elementos || !elementos.banner) return;
    elementos.banner.textContent = texto;
    elementos.banner.hidden = false;
  }

  function nomeArquivoBackup() {
    var hoje = new Date();
    var ano = hoje.getFullYear();
    var mes = String(hoje.getMonth() + 1).padStart(2, '0');
    var dia = String(hoje.getDate()).padStart(2, '0');
    return 'rota-capelinha-' + ano + '-' + mes + '-' + dia + '.json';
  }

  function exportar() {
    var estado = RC.obterEstadoAtual ? RC.obterEstadoAtual() : RC.armazenamento.carregarEstado();
    var conteudo = JSON.stringify(estado, null, 2);
    var blob = new Blob([conteudo], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivoBackup();
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
    mostrarBanner('Backup exportado com sucesso.');
  }

  function formatarErros(erros) {
    if (!erros || erros.length === 0) return '';
    return erros.map(function (erro) { return erro.mensagem; }).join(' ');
  }

  function importar() {
    var arquivo = elementos.arquivo.files && elementos.arquivo.files[0];
    if (!arquivo) {
      mostrarBanner('Selecione um arquivo JSON antes de importar.');
      return;
    }

    var leitor = new FileReader();
    leitor.onload = function (evento) {
      try {
        var estado = JSON.parse(evento.target.result);
        if (!estado || typeof estado !== 'object') {
          throw new Error('O arquivo não contém um estado válido.');
        }
        if (estado.versao !== RC.modelo.VERSAO) {
          mostrarBanner('Versão do arquivo não suportada.');
          return;
        }
        if (!RC.armazenamento.validarEstrutura(estado)) {
          mostrarBanner('Estrutura do arquivo JSON inválida.');
          return;
        }
        var erros = RC.modelo.validar(estado.configuracao, estado.sequencia);
        if (erros.length > 0) {
          mostrarBanner(formatarErros(erros));
          return;
        }
        if (!RC.armazenamento.salvarEstado(estado)) {
          mostrarBanner('Não foi possível salvar o arquivo importado.');
          return;
        }
        RC.estadoAtual = estado;
        global.location.reload();
      } catch (erro) {
        mostrarBanner('Arquivo inválido. Selecione um JSON exportado pelo Rota da Capelinha.');
      }
    };
    leitor.readAsText(arquivo);
  }

  function limpar() {
    var confirmado = global.confirm(
      'Apagar todos os dados locais? Esta ação não pode ser desfeita.'
    );
    if (!confirmado) return;
    RC.armazenamento.limparDados();
    global.location.reload();
  }

  function iniciar() {
    elementos = obterElementos();
    elementos.exportar.addEventListener('click', exportar);
    elementos.importar.addEventListener('click', importar);
    elementos.limpar.addEventListener('click', limpar);
  }

  RC.registrarInicializador(iniciar);
})(typeof window !== 'undefined' ? window : globalThis);
