(function (global) {
  'use strict';

  var RC = global.RotaCapelinha = global.RotaCapelinha || {};

  var estado = null;
  var elementos = null;
  var indiceArrasto = null;

  function obterElementos() {
    return {
      dataInicial: document.getElementById('regras-data-inicial'),
      dataSeletor: document.getElementById('regras-data-seletor'),
      dataCalendario: document.getElementById('regras-data-calendario'),
      permanenciaPadrao: document.getElementById('regras-permanencia-padrao'),
      personalizada: document.getElementById('regras-personalizada'),
      lista: document.getElementById('regras-lista-pessoas'),
      novaPessoa: document.getElementById('regras-nova-pessoa'),
      adicionar: document.getElementById('regras-adicionar'),
      erro: document.getElementById('regras-erro'),
      banner: document.getElementById('regras-banner')
    };
  }

  function mostrarBanner(texto) {
    var banner = elementos.banner;
    banner.textContent = texto || 'Salvo automaticamente.';
    banner.hidden = false;
    if (banner._timer) { clearTimeout(banner._timer); }
    banner._timer = setTimeout(function () { banner.hidden = true; }, 2000);
  }

  function mostrarErro(texto) {
    elementos.erro.textContent = texto || '';
    elementos.erro.hidden = !texto;
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  // Converte "dd/mm/aaaa" (tela) para "aaaa-mm-dd" (modelo). Retorna null se inválido.
  function dataParaISO(texto) {
    var partes = String(texto || '').trim().split('/');
    if (partes.length !== 3) return null;
    var dia = parseInt(partes[0], 10);
    var mes = parseInt(partes[1], 10);
    var ano = parseInt(partes[2], 10);
    if (isNaN(dia) || isNaN(mes) || isNaN(ano)) return null;
    if (ano < 1000 || ano > 9999 || mes < 1 || mes > 12) return null;
    var ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    if (dia < 1 || dia > ultimoDia) return null;
    return ano + '-' + pad2(mes) + '-' + pad2(dia);
  }

  // Converte "aaaa-mm-dd" (modelo) para "dd/mm/aaaa" (tela).
  function dataParaTela(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return '';
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  // Aplica máscara dd/mm/aaaa enquanto digita.
  function mascararData(valor) {
    var digitos = String(valor || '').replace(/\D/g, '').slice(0, 8);
    var saida = '';
    for (var i = 0; i < digitos.length; i++) {
      if (i === 2 || i === 4) saida += '/';
      saida += digitos[i];
    }
    return saida;
  }

  // Abre o seletor nativo de data (showPicker quando disponível).
  function abrirSeletorData() {
    var seletor = elementos.dataSeletor;
    seletor.value = estado.configuracao.dataInicial || '';
    try {
      if (typeof seletor.showPicker === 'function') {
        seletor.showPicker();
      } else {
        seletor.focus();
        seletor.click();
      }
    } catch (e) {
      seletor.focus();
      seletor.click();
    }
  }

  // Aplica uma data ISO (aaaa-mm-dd) vinda do seletor nativo.
  function aplicarDataISO(iso) {
    if (!iso) return;
    estado.configuracao.dataInicial = iso;
    elementos.dataInicial.value = dataParaTela(iso);
    mostrarErro('');
    persistir();
    if (RC.calendario && typeof RC.calendario.sincronizarMesInicial === 'function') {
      RC.calendario.sincronizarMesInicial(iso);
    }
  }

  function persistir() {
    var ok = RC.armazenamento.salvarEstado(estado);
    RC.estadoAtual = estado;
    mostrarBanner(ok ? 'Salvo automaticamente.' : 'Não foi possível salvar (armazenamento cheio?).');
  }

  function recarregarLista() {
    var lista = elementos.lista;
    lista.innerHTML = '';
    estado.sequencia.forEach(function (pessoa, indice) {
      lista.appendChild(criarItem(pessoa, indice));
    });
  }

  function criarBotao(href, rotulo, aoClicar, perigo) {
    var botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'botao-icone' + (perigo ? ' botao-icone--perigo' : '');
    botao.setAttribute('aria-label', rotulo);
    botao.innerHTML = '<svg class="icone"><use href="' + href + '"/></svg>';
    botao.addEventListener('click', aoClicar);
    return botao;
  }

  function mover(de, para) {
    if (de < 0 || para < 0 || de >= estado.sequencia.length || para >= estado.sequencia.length) return;
    var removido = estado.sequencia.splice(de, 1)[0];
    estado.sequencia.splice(para, 0, removido);
    persistir();
    recarregarLista();
  }

  function criarItem(pessoa, indice) {
    var item = document.createElement('li');
    item.className = 'lista-pessoas__item';
    item.draggable = true;
    item.dataset.indice = String(indice);

    var alca = document.createElement('span');
    alca.className = 'alca';
    alca.title = 'Arrastar para reordenar';
    alca.innerHTML = '<svg class="icone"><use href="#icone-grip"/></svg>';
    item.appendChild(alca);

    var nome = document.createElement('span');
    nome.className = 'lista-pessoas__nome';
    nome.textContent = pessoa.nome;
    item.appendChild(nome);

    if (estado.configuracao.permanenciaPersonalizada) {
      var diasWrap = document.createElement('div');
      diasWrap.className = 'campo-numero';

      var diasInput = document.createElement('input');
      diasInput.type = 'number';
      diasInput.min = '1';
      diasInput.inputMode = 'numeric';
      diasInput.value = String(pessoa.dias);
      diasInput.className = 'entrada entrada--dias';
      diasInput.setAttribute('aria-label', 'Dias de permanência de ' + pessoa.nome);
      diasInput.addEventListener('change', function () {
        var valor = parseInt(diasInput.value, 10);
        pessoa.dias = (!isNaN(valor) && valor >= 1) ? valor : 1;
        diasInput.value = String(pessoa.dias);
        persistir();
      });

      var rotuloDias = document.createElement('span');
      rotuloDias.textContent = 'dias';

      diasWrap.appendChild(diasInput);
      diasWrap.appendChild(rotuloDias);
      item.appendChild(diasWrap);
    }

    var controles = document.createElement('div');
    controles.className = 'controles-ordem';
    controles.appendChild(criarBotao('#icone-cima', 'Mover para cima', function () {
      if (indice > 0) { mover(indice, indice - 1); }
    }));
    controles.appendChild(criarBotao('#icone-baixo', 'Mover para baixo', function () {
      if (indice < estado.sequencia.length - 1) { mover(indice, indice + 1); }
    }));
    controles.appendChild(criarBotao('#icone-lixo', 'Remover ' + pessoa.nome, function () {
      estado.sequencia.splice(indice, 1);
      persistir();
      recarregarLista();
    }, true));
    item.appendChild(controles);

    // Drag & drop (desktop)
    item.addEventListener('dragstart', function (e) {
      indiceArrasto = indice;
      item.classList.add('arrastando');
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', String(indice)); } catch (_) {}
    });
    item.addEventListener('dragend', function () {
      item.classList.remove('arrastando');
      indiceArrasto = null;
    });
    item.addEventListener('dragover', function (e) { e.preventDefault(); });
    item.addEventListener('drop', function (e) {
      e.preventDefault();
      var alvo = parseInt(item.dataset.indice, 10);
      if (indiceArrasto === null || indiceArrasto === alvo) { return; }
      mover(indiceArrasto, alvo);
    });

    return item;
  }

  function adicionarPessoa() {
    var nome = elementos.novaPessoa.value.trim();
    if (!nome) {
      mostrarErro('Informe um nome para adicionar.');
      return;
    }
    var duplicado = estado.sequencia.some(function (p) {
      return p.nome.trim().toLowerCase() === nome.toLowerCase();
    });
    if (duplicado) {
      mostrarErro('Já existe uma pessoa com esse nome.');
      return;
    }
    var dias = Math.max(1, estado.configuracao.permanenciaPadrao || 1);
    var id = RC.modelo.proximoId(estado.sequencia);
    estado.sequencia.push(RC.modelo.criarPessoa(nome, dias, id));
    elementos.novaPessoa.value = '';
    mostrarErro('');
    persistir();
    recarregarLista();
  }

  function sincronizarCampos() {
    elementos.dataInicial.value = dataParaTela(estado.configuracao.dataInicial);
    elementos.permanenciaPadrao.value = String(estado.configuracao.permanenciaPadrao);
    elementos.personalizada.checked = !!estado.configuracao.permanenciaPersonalizada;
  }

  function vincularEventos() {
    elementos.dataInicial.addEventListener('input', function () {
      elementos.dataInicial.value = mascararData(elementos.dataInicial.value);
      var fim = elementos.dataInicial.value.length;
      try {
        elementos.dataInicial.setSelectionRange(fim, fim);
      } catch (_) {}
    });

    elementos.dataInicial.addEventListener('change', function () {
      var texto = elementos.dataInicial.value.trim();
      if (!texto) {
        mostrarErro('Informe a data inicial no formato dd/mm/aaaa.');
        return;
      }
      var iso = dataParaISO(texto);
      if (!iso) {
        mostrarErro('Data inválida. Use o formato dd/mm/aaaa.');
        elementos.dataInicial.value = dataParaTela(estado.configuracao.dataInicial);
        return;
      }
      aplicarDataISO(iso);
    });

    elementos.dataCalendario.addEventListener('click', abrirSeletorData);
    elementos.dataSeletor.addEventListener('change', function () {
      aplicarDataISO(elementos.dataSeletor.value);
    });

    elementos.permanenciaPadrao.addEventListener('change', function () {
      var valor = parseInt(elementos.permanenciaPadrao.value, 10);
      estado.configuracao.permanenciaPadrao = (!isNaN(valor) && valor >= 1) ? valor : 1;
      elementos.permanenciaPadrao.value = String(estado.configuracao.permanenciaPadrao);
      persistir();
    });

    elementos.personalizada.addEventListener('change', function () {
      estado.configuracao.permanenciaPersonalizada = elementos.personalizada.checked;
      persistir();
      recarregarLista();
    });

    elementos.adicionar.addEventListener('click', adicionarPessoa);
    elementos.novaPessoa.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        adicionarPessoa();
      }
    });
  }

  function iniciar() {
    estado = RC.armazenamento.carregarEstado();
    RC.estadoAtual = estado;
    elementos = obterElementos();
    sincronizarCampos();
    recarregarLista();
    vincularEventos();
  }

  RC.registrarInicializador(iniciar);
  RC.obterEstadoAtual = function () { return estado; };
})(typeof window !== 'undefined' ? window : globalThis);
