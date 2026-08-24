// Conversa em seis idiomas — o mockup da secao "Idiomas".
//
// Adaptado de "Seção idiomas/Idiomas.dc.html". A coreografia e a mesma do
// artboard: as bolhas entram uma a uma e, no fim, os idiomas se revezam
// sozinhos a cada quatro segundos ate alguem escolher uma bandeira. O que
// mudou no caminho para a pagina:
//
//   - o texto da secao (kicker, titulo, chamada, os tres itens) desceu para o
//     HTML, como no funil e no globo. Aqui ficam so as bandeiras e o celular:
//     sem JS a secao ainda fecha com o argumento inteiro escrito, so o mockup
//     e que nao aparece;
//   - o revezamento para quando a secao sai da tela. No artboard o
//     setInterval rodava para sempre — numa pagina inteira, seis idiomas se
//     alternando la embaixo gastam bateria a toa;
//   - as bandeiras eram role="tab" apontando para um celular aria-hidden, ou
//     seja, abas prometendo a quem usa leitor de tela um painel que nao
//     existe. Viraram um grupo de botoes com aria-pressed, e o mockup segue
//     escondido: a ilustracao e ilustracao, o argumento esta escrito ao lado;
//   - o cliente passou para o lado direito e a Lucia para o esquerdo, com a
//     bolha de "digitando" so nas respostas dela. E o que o mockup do topo da
//     pagina ja faz: o cabecalho diz "Imobiliária Horizonte", entao quem ve a
//     tela e o cliente — no celular dele, as mensagens dele e que ficam do
//     lado de ca, e ninguem ve a si mesmo digitando.
//
// Como o funil e o globo, entra por <x-import component-from-global-scope>.
(function () {
  'use strict';

  var LINGUAS = [
    { cod: 'PT', nome: 'português' },
    { cod: 'ES', nome: 'espanhol' },
    { cod: 'EN', nome: 'inglês' },
    { cod: 'IT', nome: 'italiano' },
    { cod: 'DE', nome: 'alemão' },
    { cod: 'FR', nome: 'francês' }
  ];

  // Cinco falas, sempre na mesma ordem: cliente, Lucia, cliente, Lucia,
  // cliente. Quem le a tela e o cliente, entao as falas dele ficam a direita.
  var MEU = [true, false, true, false, true];
  var FALAS = MEU.length;

  var CONVERSAS = {
    PT: [
      'Oi, boa noite',
      'Boa noite! Sou a Lúcia, da Imobiliária Horizonte. Como posso ajudar?',
      'Procuro um apartamento de 2 quartos no centro',
      'Ótima região! Qual faixa de investimento você considera?',
      '1 milhão'
    ],
    ES: [
      'Hola, buenas noches',
      '¡Buenas noches! Soy Lúcia, de Imobiliária Horizonte. ¿En qué puedo ayudarle?',
      'Busco un departamento de 2 dormitorios en el centro',
      '¡Excelente zona! ¿Qué presupuesto tiene en mente?',
      '1 millón'
    ],
    EN: [
      'Hi, good evening',
      "Good evening! I'm Lúcia, from Imobiliária Horizonte. How can I help?",
      "I'm looking for a 2 bedroom apartment downtown",
      'Great area! What budget range do you have in mind?',
      '1M'
    ],
    IT: [
      'Ciao, buonasera',
      'Buonasera! Sono Lúcia, di Imobiliária Horizonte. Come posso aiutarla?',
      'Cerco un appartamento con 2 camere in centro',
      'Ottima zona! Che budget ha in mente?',
      '1 milione'
    ],
    DE: [
      'Hallo, guten Abend',
      'Guten Abend! Ich bin Lúcia von Imobiliária Horizonte. Wie kann ich helfen?',
      'Ich suche eine 2-Zimmer-Wohnung im Zentrum',
      'Sehr gute Lage! Welches Budget haben Sie im Sinn?',
      '1 Million'
    ],
    FR: [
      'Bonsoir',
      'Bonsoir ! Je suis Lúcia, de Imobiliária Horizonte. Comment puis-je vous aider ?',
      'Je cherche un appartement de 2 chambres dans le centre',
      'Excellent quartier ! Quel budget avez-vous en tête ?',
      '1 million'
    ]
  };

  // As bandeiras como dados, para nao repetir seis blocos de createElement.
  // Nomes de atributo no jeito do React: strokeWidth, nao stroke-width.
  var BANDEIRAS = {
    PT: [
      ['rect', { width: 28, height: 20, fill: '#009c3b' }],
      ['path', { d: 'M14 2 26 10 14 18 2 10Z', fill: '#ffdf00' }],
      ['circle', { cx: 14, cy: 10, r: 4.4, fill: '#002776' }]
    ],
    ES: [
      ['rect', { width: 28, height: 20, fill: '#aa151b' }],
      ['rect', { y: 5, width: 28, height: 10, fill: '#f1bf00' }]
    ],
    EN: [
      ['rect', { width: 28, height: 20, fill: '#012169' }],
      ['path', { d: 'M0 0 28 20M28 0 0 20', stroke: '#fff', strokeWidth: 4 }],
      ['path', { d: 'M0 0 28 20M28 0 0 20', stroke: '#c8102e', strokeWidth: 2 }],
      ['path', { d: 'M14 0V20M0 10H28', stroke: '#fff', strokeWidth: 6 }],
      ['path', { d: 'M14 0V20M0 10H28', stroke: '#c8102e', strokeWidth: 3.5 }]
    ],
    IT: [
      ['rect', { width: 28, height: 20, fill: '#f4f5f0' }],
      ['rect', { width: 9.33, height: 20, fill: '#008c45' }],
      ['rect', { x: 18.67, width: 9.33, height: 20, fill: '#cd212a' }]
    ],
    DE: [
      ['rect', { width: 28, height: 20, fill: '#1a1a1a' }],
      ['rect', { y: 6.67, width: 28, height: 6.67, fill: '#dd0000' }],
      ['rect', { y: 13.33, width: 28, height: 6.67, fill: '#ffce00' }]
    ],
    FR: [
      ['rect', { width: 28, height: 20, fill: '#f4f5f0' }],
      ['rect', { width: 9.33, height: 20, fill: '#002395' }],
      ['rect', { x: 18.67, width: 9.33, height: 20, fill: '#ed2939' }]
    ]
  };

  var DIGITANDO = 900;   // quanto tempo a bolha de tres pontos fica
  var PAUSA = 700;       // espera antes de uma fala do cliente, que nao digita
  var ENTRE = 520;       // respiro depois de cada bolha
  var ANTES_DE_REVEZAR = 1200;
  var REVEZA = 4000;     // de quanto em quanto tempo troca de idioma sozinho
  var TROCA = 190;       // o fade entre um idioma e o proximo

  function reduzido() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  // ---------- o relogio da conversa ----------
  // Fica fora do React de proposito: sao seis ou sete timers encadeados, e
  // eles precisam sobreviver a cada render sem virar dependencia de effect.
  function Conversa(aplicar) {
    this.aplicar = aplicar;
    this.lingua = 0;
    this.mostradas = 0;
    this.digitando = false;
    this.saindo = false;
    this.relogios = [];
  }

  Conversa.prototype.emitir = function () {
    this.aplicar({
      lingua: this.lingua,
      mostradas: this.mostradas,
      digitando: this.digitando,
      saindo: this.saindo
    });
  };

  Conversa.prototype.esperar = function (ms, fn) {
    var self = this;
    var id = setTimeout(function () {
      var i = self.relogios.indexOf(id);
      if (i >= 0) self.relogios.splice(i, 1);
      if (!self.morto) fn();
    }, ms);
    this.relogios.push(id);
  };

  Conversa.prototype.passo = function (i) {
    var self = this;
    if (i >= FALAS) {
      this.terminou = true;
      this.esperar(ANTES_DE_REVEZAR, function () { self.revezar(); });
      return;
    }
    // a bolha de "digitando" so aparece nas respostas da Lucia: no celular do
    // cliente ninguem ve a si mesmo digitando
    this.digitando = !MEU[i];
    this.emitir();
    this.esperar(this.digitando ? DIGITANDO : PAUSA, function () {
      self.mostradas = i + 1;
      self.digitando = false;
      self.emitir();
      self.esperar(ENTRE, function () { self.passo(i + 1); });
    });
  };

  Conversa.prototype.revezar = function () {
    var self = this;
    // depois que alguem escolhe uma bandeira o revezamento nao volta
    if (this.escolhida || this.giro || !this.visivel || !this.terminou) return;
    this.giro = setInterval(function () {
      self.trocar((self.lingua + 1) % LINGUAS.length);
    }, REVEZA);
  };

  Conversa.prototype.trocar = function (prox) {
    var self = this;
    if (prox === this.lingua) return;
    if (reduzido()) { this.lingua = prox; this.emitir(); return; }
    this.saindo = true;
    this.emitir();
    this.esperar(TROCA, function () {
      self.lingua = prox;
      self.saindo = false;
      self.emitir();
    });
  };

  Conversa.prototype.escolher = function (i) {
    this.escolhida = true;
    clearInterval(this.giro);
    this.giro = null;
    this.trocar(i);
  };

  Conversa.prototype.ligar = function (no) {
    var self = this;

    if (reduzido()) {
      // nasce com a conversa inteira e fica parada: sem digitacao, sem
      // revezamento. Escolher uma bandeira ainda troca o idioma, na hora.
      this.mostradas = FALAS;
      this.emitir();
      return;
    }

    var acordar = function () {
      self.visivel = true;
      if (!self.comecou) { self.comecou = true; self.passo(0); }
      else self.revezar();
    };
    var dormir = function () {
      self.visivel = false;
      clearInterval(self.giro);
      self.giro = null;
    };

    if (!no || !('IntersectionObserver' in window)) { acordar(); return; }

    // quando um callback traz mais de uma entrada, quem diz onde a secao esta
    // agora e a ultima — as outras sao o caminho ate aqui
    this.io = new IntersectionObserver(function (entradas) {
      if (entradas[entradas.length - 1].isIntersecting) acordar(); else dormir();
    }, { threshold: 0.2 });
    this.io.observe(no);
  };

  Conversa.prototype.desligar = function () {
    this.morto = true;
    if (this.io) this.io.disconnect();
    clearInterval(this.giro);
    for (var i = 0; i < this.relogios.length; i++) clearTimeout(this.relogios[i]);
    this.relogios = [];
  };

  // ---------- a casca ----------
  window.IdiomasConversa = function IdiomasConversa() {
    var React = window.React;
    var h = React.createElement;
    var raiz = React.useRef(null);
    var ctrl = React.useRef(null);

    var par = React.useState({ lingua: 0, mostradas: 0, digitando: false, saindo: false });
    var e = par[0], aplicar = par[1];

    React.useEffect(function () {
      var c = new Conversa(aplicar);
      ctrl.current = c;
      c.ligar(raiz.current);
      return function () { c.desligar(); };
    }, []);

    function bandeira(cod) {
      var partes = BANDEIRAS[cod].map(function (forma, i) {
        var props = { key: i };
        for (var k in forma[1]) props[k] = forma[1][k];
        return h(forma[0], props);
      });
      return h('svg', { viewBox: '0 0 28 20', width: 24, height: 17, 'aria-hidden': 'true' }, partes);
    }

    var abas = LINGUAS.map(function (l, i) {
      return h('button', {
        key: l.cod,
        type: 'button',
        className: 'idiomas-bandeira',
        // o rotulo comeca pelo texto visivel, para quem fala o nome do botao
        // acertar o que esta escrito nele
        'aria-label': l.cod + ', conversa em ' + l.nome,
        'aria-pressed': e.lingua === i,
        onClick: function () { if (ctrl.current) ctrl.current.escolher(i); }
      }, bandeira(l.cod), h('span', null, l.cod));
    });

    var falas = CONVERSAS[LINGUAS[e.lingua].cod];
    var bolhas = [];
    for (var i = 0; i < e.mostradas; i++) {
      bolhas.push(h('div', { key: i, className: 'idiomas-linha' + (MEU[i] ? ' is-meu' : '') },
        h('div', { className: 'idiomas-bolha' }, falas[i])));
    }
    if (e.digitando) {
      bolhas.push(h('div', { key: 'digitando', className: 'idiomas-linha' },
        h('div', { className: 'idiomas-digitando' }, h('span'), h('span'), h('span'))));
    }

    return h('div', { className: 'idiomas-palco', ref: raiz },
      h('div', { className: 'idiomas-bandeiras' }, abas),
      // o celular fica fora da arvore de acessibilidade: e ilustracao, e o
      // que ele conta ja esta escrito nos itens ao lado
      h('div', { className: 'idiomas-fone', 'aria-hidden': 'true' },
        h('div', { className: 'idiomas-tela' },
          h('div', { className: 'idiomas-topo' },
            h('div', { className: 'idiomas-avatar' }, 'IH'),
            h('div', { className: 'idiomas-contato' },
              h('span', null, 'Imobiliária Horizonte'),
              h('span', null, 'online'))),
          h('div', { className: 'idiomas-fluxo' + (e.saindo ? ' is-saindo' : '') }, bolhas))));
  };
})();
