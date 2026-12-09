(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var NOMES_MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  var NOMES_MESES_CURTO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  var DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var DIAS_SEMANA_COMPLETO = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  var QUANTIDADE_ENTREGAS = 10;

  var estado = null;
  var elementos = null;

  function obterElementos() {
    return {
      mesInicial: document.getElementById('calendario-mes-inicial'),
      qtdMeses: document.getElementById('calendario-qtd-meses'),
      meses: document.getElementById('calendario-meses'),
      entregas: document.getElementById('calendario-entregas'),
      resumo: document.getElementById('calendario-resumo'),
      imprimir: document.getElementById('calendario-imprimir')
    };
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function formatoYMD(ano, mes, dia) {
    return ano + '-' + pad2(mes + 1) + '-' + pad2(dia);
  }

  function formatoDDMMAAAA(data) {
    var p = data.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  function nomeDe(id) {
    for (var i = 0; i < estado.sequencia.length; i++) {
      if (estado.sequencia[i].id === id) return estado.sequencia[i].nome;
    }
    return '—';
  }

  function mesBase() {
    if (estado.configuracao.dataInicial) {
      var p = estado.configuracao.dataInicial.split('-').map(Number);
      return { ano: p[0], mes: p[1] - 1 };
    }
    var hoje = new Date();
    return { ano: hoje.getFullYear(), mes: hoje.getMonth() };
  }

  function popularMesInicial() {
    var base = mesBase();
    var select = elementos.mesInicial;
    select.innerHTML = '';
    for (var i = 0; i < 24; i++) {
      var d = new Date(base.ano, base.mes + i, 1);
      var opt = document.createElement('option');
      opt.value = d.getFullYear() + '-' + pad2(d.getMonth() + 1);
      opt.textContent = NOMES_MESES[d.getMonth()] + ' ' + d.getFullYear();
      select.appendChild(opt);
    }
  }

  function periodoSelecionado() {
    var p = elementos.mesInicial.value.split('-').map(Number);
    var quantidade = parseInt(elementos.qtdMeses.value, 10) || 3;
    return { ano: p[0], mes: p[1] - 1, quantidade: quantidade };
  }

  function dataFimPeriodo() {
    var periodo = periodoSelecionado();
    var fim = new Date(periodo.ano, periodo.mes + periodo.quantidade - 1, 1);
    var ultimoDia = new Date(fim.getFullYear(), fim.getMonth() + 1, 0).getDate();
    return formatoYMD(fim.getFullYear(), fim.getMonth(), ultimoDia);
  }

  function cicloTotalDias() {
    var cfg = estado.configuracao;
    var soma = 0;
    for (var i = 0; i < estado.sequencia.length; i++) {
      soma += RC.programacao.obterDuracao(cfg, estado.sequencia[i]);
    }
    return soma;
  }

  function dataFimEntregas() {
    var cfg = estado.configuracao;
    if (!cfg.dataInicial || estado.sequencia.length < 2) return cfg.dataInicial || '';
    var dias = Math.max(1, cicloTotalDias()) * QUANTIDADE_ENTREGAS;
    return RC.datas.adicionarDias(cfg.dataInicial, dias);
  }

  function construirMapaDias(programacao) {
    var mapa = {};
    for (var i = 0; i < programacao.dias.length; i++) {
      var dia = programacao.dias[i];
      mapa[dia.data] = dia;
    }
    return mapa;
  }

  function criarChipEntrega(proximaPessoaId) {
    var nome = nomeDe(proximaPessoaId);
    var chip = document.createElement('span');
    chip.className = 'entrega';

    var tela = document.createElement('span');
    tela.className = 'entrega__tela';
    tela.textContent = '→ Entrega para ' + nome;

    var impressao = document.createElement('span');
    impressao.className = 'entrega__impressao';
    impressao.textContent = 'entrega p/' + nome;

    chip.appendChild(tela);
    chip.appendChild(impressao);
    return chip;
  }

  function criarCabecalhoSemana(completo) {
    var header = document.createElement('div');
    header.className = 'calendario-grid__semana' + (completo ? ' calendario-grid__semana--impressao' : '');
    var nomes = completo ? DIAS_SEMANA_COMPLETO : DIAS_SEMANA;
    nomes.forEach(function (wd) {
      var celula = document.createElement('div');
      celula.className = 'calendario-grid__dia-semana';
      celula.textContent = wd;
      header.appendChild(celula);
    });
    return header;
  }

  function renderizarMeses(programacao) {
    var mapa = construirMapaDias(programacao);
    var periodo = periodoSelecionado();
    var container = elementos.meses;
    container.innerHTML = '';

    for (var m = 0; m < periodo.quantidade; m++) {
      var dataMes = new Date(periodo.ano, periodo.mes + m, 1);
      var ano = dataMes.getFullYear();
      var mes = dataMes.getMonth();
      var diasNoMes = new Date(ano, mes + 1, 0).getDate();
      var primeiroDia = dataMes.getDay();

      var cartao = document.createElement('article');
      cartao.className = 'cartao calendario-mes';

      var titulo = document.createElement('h2');
      titulo.className = 'calendario-mes__titulo';
      titulo.textContent = NOMES_MESES[mes] + ' ' + ano;
      cartao.appendChild(titulo);

      // Lista vertical (mobile)
      var lista = document.createElement('div');
      lista.className = 'calendario-lista';

      // Grid 7 colunas (desktop)
      var grid = document.createElement('div');
      grid.className = 'calendario-grid';

      grid.appendChild(criarCabecalhoSemana(false));
      grid.appendChild(criarCabecalhoSemana(true));

      var gridDias = document.createElement('div');
      gridDias.className = 'calendario-grid__dias';

      for (var blank = 0; blank < primeiroDia; blank++) {
        var vazia = document.createElement('div');
        vazia.className = 'calendario-celula--vazia';
        gridDias.appendChild(vazia);
      }

      for (var dia = 1; dia <= diasNoMes; dia++) {
        var ymd = formatoYMD(ano, mes, dia);
        var info = mapa[ymd];
        var ehEntrega = info && info.ehEntrega === true;
        var nomePessoa = info ? nomeDe(info.responsavelId) : '—';
        var semanaNome = DIAS_SEMANA[new Date(ano, mes, dia).getDay()];

        // Linha mobile
        var linha = document.createElement('div');
        linha.className = 'calendario-dia';

        var numero = document.createElement('span');
        numero.className = 'calendario-dia__numero';
        numero.textContent = String(dia);

        var infoCol = document.createElement('div');
        infoCol.className = 'calendario-dia__info';

        var pessoa = document.createElement('span');
        pessoa.className = 'calendario-dia__pessoa';
        pessoa.textContent = nomePessoa;

        var semana = document.createElement('span');
        semana.className = 'calendario-dia__semana';
        semana.textContent = semanaNome;

        infoCol.appendChild(pessoa);
        infoCol.appendChild(semana);

        linha.appendChild(numero);
        linha.appendChild(infoCol);
        if (ehEntrega) linha.appendChild(criarChipEntrega(info.proximaPessoaId));

        lista.appendChild(linha);

        // Célula desktop
        var celula = document.createElement('div');
        celula.className = 'calendario-celula';

        var numCelula = document.createElement('span');
        numCelula.className = 'calendario-celula__numero';
        numCelula.textContent = String(dia);

        var corpoCelula = document.createElement('div');
        corpoCelula.className = 'calendario-celula__corpo';

        var pessoaCelula = document.createElement('span');
        pessoaCelula.className = 'calendario-celula__pessoa';
        pessoaCelula.textContent = nomePessoa;

        corpoCelula.appendChild(pessoaCelula);
        if (ehEntrega) corpoCelula.appendChild(criarChipEntrega(info.proximaPessoaId));

        celula.appendChild(numCelula);
        celula.appendChild(corpoCelula);
        gridDias.appendChild(celula);
      }

      grid.appendChild(gridDias);
      cartao.appendChild(lista);
      cartao.appendChild(grid);
      container.appendChild(cartao);
    }
  }

  function renderizarEntregas(programacao) {
    var lista = elementos.entregas;
    lista.innerHTML = '';
    var entregas = programacao.proximasEntregas.slice(0, QUANTIDADE_ENTREGAS);

    if (entregas.length === 0) {
      var vazio = document.createElement('li');
      vazio.className = 'lista-entregas__vazio';
      vazio.textContent = 'Sem entregas para exibir.';
      lista.appendChild(vazio);
      return;
    }

    entregas.forEach(function (entrega) {
      var item = document.createElement('li');
      item.className = 'lista-entregas__item';

      var data = document.createElement('span');
      data.className = 'lista-entregas__data';
      data.textContent = formatoDDMMAAAA(entrega.data);

      var fluxo = document.createElement('span');
      fluxo.className = 'lista-entregas__fluxo';
      fluxo.textContent = nomeDe(entrega.responsavelId) + ' → Entregar para ' + nomeDe(entrega.destinatarioId);

      item.appendChild(data);
      item.appendChild(fluxo);
      lista.appendChild(item);
    });
  }

  function atualizarResumo() {
    var periodo = periodoSelecionado();
    var inicio = new Date(periodo.ano, periodo.mes, 1);
    var fim = new Date(periodo.ano, periodo.mes + periodo.quantidade - 1, 1);
    elementos.resumo.textContent =
      'Período selecionado: ' + NOMES_MESES_CURTO[inicio.getMonth()] + '–' + NOMES_MESES_CURTO[fim.getMonth()] + ' ' + fim.getFullYear();
  }

  function renderizar() {
    var cfg = estado.configuracao;
    var programacaoCalendario = RC.programacao.calcularProgramacao(cfg, estado.sequencia, dataFimPeriodo());
    var programacaoEntregas = RC.programacao.calcularProgramacao(cfg, estado.sequencia, dataFimEntregas());
    atualizarResumo();
    renderizarMeses(programacaoCalendario);
    renderizarEntregas(programacaoEntregas);
  }

  function iniciar() {
    estado = RC.obterEstadoAtual();
    elementos = obterElementos();
    popularMesInicial();
    renderizar();

    elementos.mesInicial.addEventListener('change', renderizar);
    elementos.qtdMeses.addEventListener('change', renderizar);
    elementos.imprimir.addEventListener('click', function () {
      global.print();
    });
  }

  // Sincroniza o filtro "Mês Inicial" com a data inicial da configuração.
  function sincronizarMesInicial(dataInicial) {
    if (!elementos || !dataInicial) return;
    popularMesInicial();
    var partes = dataInicial.split('-').map(Number);
    var valor = partes[0] + '-' + pad2(partes[1]);
    for (var i = 0; i < elementos.mesInicial.options.length; i++) {
      if (elementos.mesInicial.options[i].value === valor) {
        elementos.mesInicial.value = valor;
        break;
      }
    }
    renderizar();
  }

  RC.registrarInicializador(iniciar);
  RC.calendario = {
    sincronizarMesInicial: sincronizarMesInicial,
    atualizar: function () { if (elementos) renderizar(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
