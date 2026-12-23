(function () {
  'use strict';

  // Menu no celular
  var botaoMenu = document.querySelector('.menu-botao');
  var menu = document.getElementById('menu');

  function alternarMenu(abrir) {
    botaoMenu.setAttribute('aria-expanded', String(abrir));
    menu.classList.toggle('aberto', abrir);
  }

  botaoMenu.addEventListener('click', function () {
    alternarMenu(botaoMenu.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (evento) {
    if (evento.target.closest('a')) alternarMenu(false);
  });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && botaoMenu.getAttribute('aria-expanded') === 'true') {
      alternarMenu(false);
      botaoMenu.focus();
    }
  });

  // Agendamento (demonstração: nada é enviado nem armazenado)
  var formulario = document.getElementById('formulario');
  var resumo = document.getElementById('resumo-erros');
  var confirmacao = document.getElementById('confirmacao');
  var campos = ['servico', 'barbeiro', 'data', 'horario', 'nome', 'telefone'].map(function (id) {
    return document.getElementById(id);
  });
  var campoData = document.getElementById('data');
  var campoHorario = document.getElementById('horario');

  function doisDigitos(n) {
    return String(n).padStart(2, '0');
  }

  // Data local no formato AAAA-MM-DD (toISOString usaria UTC)
  function hojeISO() {
    var d = new Date();
    return d.getFullYear() + '-' + doisDigitos(d.getMonth() + 1) + '-' + doisDigitos(d.getDate());
  }

  function diaDaSemana(iso) {
    var p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).getDay();
  }

  // Horários de meia em meia hora; o último começa 30 min antes de fechar
  function horariosDe(iso) {
    if (!iso || iso < hojeISO() || diaDaSemana(iso) === 0) return [];
    var fechamento = (diaDaSemana(iso) === 6 ? 18 : 20) * 60;
    var agora = new Date();
    var minimo = iso === hojeISO() ? agora.getHours() * 60 + agora.getMinutes() : -1;
    var lista = [];
    for (var m = 9 * 60; m < fechamento; m += 30) {
      if (m > minimo) lista.push(doisDigitos(Math.floor(m / 60)) + ':' + doisDigitos(m % 60));
    }
    return lista;
  }

  function atualizarHorarios() {
    var escolhido = campoHorario.value;
    var lista = horariosDe(campoData.value);
    campoHorario.length = 1;
    lista.forEach(function (hora) {
      campoHorario.add(new Option(hora, hora));
    });
    if (lista.indexOf(escolhido) !== -1) campoHorario.value = escolhido;
  }

  function mensagemDeErro(campo) {
    var valor = campo.value.trim();
    switch (campo.id) {
      case 'servico':
        return valor ? '' : 'Escolha um serviço.';
      case 'barbeiro':
        return valor ? '' : 'Escolha um barbeiro ou "Sem preferência".';
      case 'data':
        if (!valor) return 'Informe uma data completa.';
        if (valor < hojeISO()) return 'Essa data já passou. Escolha de hoje em diante.';
        if (diaDaSemana(valor) === 0) return 'Domingo estamos fechados. Escolha outro dia.';
        if (!horariosDe(valor).length) return 'Os horários de hoje acabaram. Escolha outro dia.';
        return '';
      case 'horario':
        return horariosDe(campoData.value).indexOf(valor) !== -1 ? '' : 'Escolha um horário disponível.';
      case 'nome':
        return valor.length >= 2 ? '' : 'Escreva seu nome, com pelo menos 2 letras.';
      case 'telefone':
        var digitos = valor.replace(/\D/g, '');
        return /^[\d\s()+-]+$/.test(valor) && (digitos.length === 10 || digitos.length === 11)
          ? ''
          : 'Informe o telefone com DDD: 10 ou 11 números.';
      default:
        return '';
    }
  }

  function validar(campo) {
    var mensagem = mensagemDeErro(campo);
    document.getElementById('erro-' + campo.id).textContent = mensagem;
    if (mensagem) campo.setAttribute('aria-invalid', 'true');
    else campo.removeAttribute('aria-invalid');
    return mensagem;
  }

  function mostrarResumo(erros) {
    resumo.textContent = '';
    resumo.hidden = !erros.length;
    if (!erros.length) return;

    var titulo = document.createElement('p');
    titulo.textContent = 'Corrija para continuar:';
    var lista = document.createElement('ul');
    erros.forEach(function (erro) {
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = '#' + erro.campo.id;
      link.textContent = erro.mensagem;
      link.addEventListener('click', function (evento) {
        evento.preventDefault();
        erro.campo.focus();
      });
      item.appendChild(link);
      lista.appendChild(item);
    });
    resumo.append(titulo, lista);
    resumo.focus();
  }

  campoData.min = hojeISO();
  campoData.addEventListener('change', function () {
    atualizarHorarios();
    validar(campoData);
  });

  // Depois de um erro, revalida enquanto a pessoa corrige
  campos.forEach(function (campo) {
    campo.addEventListener('input', function () {
      if (campo.getAttribute('aria-invalid') === 'true') validar(campo);
    });
  });

  formulario.addEventListener('submit', function (evento) {
    evento.preventDefault();
    atualizarHorarios();

    var erros = [];
    campos.forEach(function (campo) {
      var mensagem = validar(campo);
      if (mensagem) erros.push({ campo: campo, mensagem: mensagem });
    });
    mostrarResumo(erros);
    if (erros.length) return;

    var valores = campos.map(function (campo) { return campo.value.trim(); });
    var dataBR = valores[2].split('-').reverse().join('/');
    var com = valores[1] === 'Sem preferência' ? 'com o barbeiro que estiver livre' : 'com ' + valores[1];
    document.getElementById('confirmacao-texto').textContent =
      valores[4] + ', seria assim: ' + valores[0] + ' ' + com + ', em ' + dataBR + ' às ' + valores[3] + '.';

    formulario.reset();
    atualizarHorarios();
    formulario.hidden = true;
    confirmacao.hidden = false;
    confirmacao.focus();
  });

  document.getElementById('novo').addEventListener('click', function () {
    confirmacao.hidden = true;
    formulario.hidden = false;
    campos[0].focus();
  });

  formulario.querySelector('button[type="submit"]').disabled = false;
})();
