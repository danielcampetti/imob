// Globo de reticula — a ilustracao animada da secao "Escala".
//
// Adaptado de "Globo de retícula/Escala.dc.html". A geometria (projecao
// ortografica, arcos de circulo maximo, teste de horizonte) e a coreografia
// (gira ~110 graus, mergulha em Santa Catarina, os numeros sobem) sao as
// mesmas do artboard; o que mudou foi o acoplamento com a pagina:
//
//   - o texto dos cartoes desceu para o HTML da pagina, como no
//     funil-vazando: aqui ficam o globo e a subida dos numeros, nao o que
//     esta escrito neles;
//   - o zoom na roda do mouse saiu. No artboard ela so existia dentro do
//     quadro; numa landing sequestraria a rolagem de quem passa o cursor
//     por cima do globo. Ficou em ctrl+roda (o mesmo gesto de pinca do
//     trackpad), e a dica embaixo do globo so fala em arrastar;
//   - os contornos dos continentes vem de assets/land-110m.json, servido
//     junto com o site, em vez de um fetch no cdn.jsdelivr.net.
//
// O globo entra na pagina por <x-import component-from-global-scope>, o mesmo
// caminho do funil. Nao e detalhe: o runtime do design system re-renderiza a
// arvore inteira depois de montada (ele busca o proprio HTML de novo para
// recompilar o template), e um <svg> enfiado a mao dentro de um no do React
// arrebenta esse segundo render. Dentro de um componente, o React manda no
// container e o desenho por baixo dele fica invisivel para a reconciliacao.
//
// Sem JS a secao ainda fecha: os numeros ja estao escritos no HTML e o globo,
// que so existe desenhado, simplesmente nao aparece.
(function () {
  'use strict';

  // O JSON mora ao lado deste script, nao ao lado da pagina: versaofinal/ e
  // versao2/ ficam um nivel abaixo da raiz, e um caminho relativo a pagina
  // procuraria o arquivo dentro da pasta da versao.
  var MEU_SRC = (document.currentScript && document.currentScript.src) || (function () {
    var s = document.querySelector('script[src*="globo-escala.js"]');
    return s ? s.src : document.baseURI;
  })();
  var LAND = new URL('assets/land-110m.json', MEU_SRC).href;

  var CIDADES = [
    { n: 'São Paulo', lon: -46.63, lat: -23.55 },
    { n: 'Curitiba', lon: -49.27, lat: -25.43 },
    { n: 'Porto Alegre', lon: -51.23, lat: -30.03 },
    { n: 'Brasília', lon: -47.93, lat: -15.78 },
    { n: 'Rio', lon: -43.17, lat: -22.91 },
    { n: 'Belo Horizonte', lon: -43.94, lat: -19.92 },
    { n: 'Buenos Aires', lon: -58.38, lat: -34.60 },
    { n: 'Montevidéu', lon: -56.16, lat: -34.90 },
    { n: 'Assunção', lon: -57.58, lat: -25.28 },
    { n: 'Miami', lon: -80.19, lat: 25.76 },
    { n: 'Nova York', lon: -74.01, lat: 40.71 },
    { n: 'Lisboa', lon: -9.14, lat: 38.72 },
    { n: 'Madri', lon: -3.70, lat: 40.42 },
    { n: 'Milão', lon: 9.19, lat: 45.46 }
  ];
  var DESTINO = { n: 'Santa Catarina', lon: -48.55, lat: -27.30 };

  var GIRO = 3;         // graus por segundo
  var GIRO_TOTAL = 110; // quanto ele gira antes de parar sozinho
  var ESPERA = 4200;    // tempo de globo livre antes do mergulho
  var CONTAGEM = 2600;  // duracao da subida dos numeros

  function svgEl(t, attrs) {
    var e = document.createElementNS('http://www.w3.org/2000/svg', t);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function token(nome, padrao) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(nome);
    return (v || '').trim() || padrao;
  }
  function hipot(x, y) { return Math.sqrt(x * x + y * y); }
  function vetor(lon, lat) {
    var a = lon * Math.PI / 180, b = lat * Math.PI / 180, c = Math.cos(b);
    return [c * Math.cos(a), c * Math.sin(a), Math.sin(b)];
  }

  // Contornos dos continentes, em memoria: o runtime do design system chega
  // a trocar a arvore da pagina depois de montada, e sem o cache o globo
  // remontado leria e converteria o TopoJSON de novo.
  var CACHE = {};
  function aneisDaTerra(estreito) {
    var chave = estreito ? 'estreito' : 'largo';
    if (CACHE[chave]) return CACHE[chave];
    CACHE[chave] = fetch(LAND).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      return res.json();
    }).then(function (t) {
      var sc = t.transform.scale, tr = t.transform.translate;
      var arcos = t.arcs.map(function (a) {
        var x = 0, y = 0;
        return a.map(function (d) { x += d[0]; y += d[1]; return [x * sc[0] + tr[0], y * sc[1] + tr[1]]; });
      });
      var obj = t.objects.land;
      var geoms = obj.type === 'GeometryCollection' ? obj.geometries : [obj];
      var polys = [], out = [], i, j, k;
      for (i = 0; i < geoms.length; i++) {
        var g = geoms[i];
        if (g.type === 'MultiPolygon') for (j = 0; j < g.arcs.length; j++) polys.push(g.arcs[j]);
        else if (g.type === 'Polygon') polys.push(g.arcs);
      }
      for (i = 0; i < polys.length; i++) {
        for (j = 0; j < polys[i].length; j++) {
          var anel = polys[i][j], pts = [];
          for (k = 0; k < anel.length; k++) {
            var idx = anel[k];
            var a = idx < 0 ? arcos[~idx].slice().reverse() : arcos[idx];
            pts = pts.length ? pts.concat(a.slice(1)) : a.slice();
          }
          // no celular as ilhas miudas saem e o resto perde metade dos
          // pontos: sao milhares de vertices a menos por quadro
          if (pts.length < (estreito ? 24 : 10)) continue;
          if (estreito && pts.length > 60) pts = pts.filter(function (_, n) { return n % 2 === 0; });

          // calota que envolve o anel: os que estao inteiros atras do
          // horizonte saem do desenho sem custar um caminho por quadro
          var vs = pts.map(function (q) { return vetor(q[0], q[1]); });
          var cx = 0, cy = 0, cz = 0, v;
          for (k = 0; k < vs.length; k++) { cx += vs[k][0]; cy += vs[k][1]; cz += vs[k][2]; }
          var m = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1;
          var c = [cx / m, cy / m, cz / m], rad = 0;
          for (k = 0; k < vs.length; k++) {
            v = vs[k];
            rad = Math.max(rad, Math.acos(Math.max(-1, Math.min(1, c[0] * v[0] + c[1] * v[1] + c[2] * v[2]))));
          }
          out.push({ pts: pts, c: c, calota: -Math.sin(Math.min(Math.PI / 2, rad)) });
        }
      }
      return out;
    });
    return CACHE[chave];
  }

  // host: a div do globo, criada pelo React. O resto da secao (a dica, os
  // cartoes, os numeros) vem do HTML da pagina em volta dela — daqui so saem
  // classes e texto, nunca nos novos, que e o que o React tolera.
  function Globo(host, dica) {
    this.host = host;
    this.dica = dica;
    this.sec = host.closest('.escala') || host.parentNode;
    this.stats = this.sec.querySelector('.escala-stats');
    this.contadores = [].slice.call(this.sec.querySelectorAll('[data-escala-conta]')).map(function (el, i) {
      return { el: el, alvo: parseInt(el.getAttribute('data-escala-conta'), 10) || 0, atraso: i * 160 };
    });

    this.lam = 50; this.phi = -15; this.zoom = 1; this.dt = 16; this.girado = 0;
    this.fase = 'globo'; this.repeticoes = 0; this.aneis = []; this.tween = null;
    this.reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.girando = !this.reduzido;

    this.loop = this.loop.bind(this);
    this.aoDescer = this.aoDescer.bind(this);
    this.aoMover = this.aoMover.bind(this);
    this.aoSoltar = this.aoSoltar.bind(this);
    this.aoRoda = this.aoRoda.bind(this);
    this.aoTeclar = this.aoTeclar.bind(this);
    this.mergulhar = this.mergulhar.bind(this);
  }

  // ---------- geometria ----------
  Globo.prototype.lonLat = function (v) {
    return [Math.atan2(v[1], v[0]) * 180 / Math.PI, Math.asin(Math.max(-1, Math.min(1, v[2]))) * 180 / Math.PI];
  };
  Globo.prototype.arco = function (a, b, n) {
    var v0 = vetor(a.lon, a.lat), v1 = vetor(b.lon, b.lat);
    var dot = Math.max(-1, Math.min(1, v0[0] * v1[0] + v0[1] * v1[1] + v0[2] * v1[2]));
    var om = Math.acos(dot), s = Math.sin(om), out = [];
    for (var i = 0; i <= n; i++) {
      var t = i / n, p;
      if (s < 1e-6) p = v0;
      else {
        var k0 = Math.sin((1 - t) * om) / s, k1 = Math.sin(t * om) / s;
        p = [v0[0] * k0 + v1[0] * k1, v0[1] * k0 + v1[1] * k1, v0[2] * k0 + v1[2] * k1];
      }
      out.push(this.lonLat(p));
    }
    return out;
  };
  // Projecao ortografica: d > 0 quer dizer "deste lado do globo".
  Globo.prototype.proj = function (lon, lat) {
    var L = (lon + this.lam) * Math.PI / 180, B = lat * Math.PI / 180, cb = Math.cos(B);
    var x = cb * Math.cos(L), y = cb * Math.sin(L), z = Math.sin(B);
    var f = this.phi * Math.PI / 180, cf = Math.cos(f), sf = Math.sin(f);
    var x2 = x * cf + z * sf, z2 = -x * sf + z * cf;
    var R = this.R0 * this.zoom;
    return { d: x2, x: this.cx + y * R, y: this.cy - z2 * R };
  };
  Globo.prototype.caminho = function (pts) {
    var d = '', pen = false;
    for (var i = 0; i < pts.length; i++) {
      var p = this.proj(pts[i][0], pts[i][1]);
      if (p.d > 0) { d += (pen ? 'L' : 'M') + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ' '; pen = true; }
      else pen = false;
    }
    return d;
  };

  // ---------- montagem ----------
  Globo.prototype.montar = function () {
    var host = this.host;
    host.textContent = ''; // nunca empilha dois globos
    var S = 400;
    this.R0 = 168; this.cx = S / 2; this.cy = S / 2;
    var estreito = window.innerWidth < 600;
    var passo = estreito ? 30 : 20;

    var svg = svgEl('svg', { viewBox: '0 0 ' + S + ' ' + S, width: '100%', height: '100%', 'aria-hidden': 'true', focusable: 'false' });
    var accent = token('--color-accent', '#9184d9');
    var grade = token('--color-neutral-800', '#3f424d');
    var gradeFraca = token('--color-neutral-900', '#292b31');
    var rotulo = token('--color-neutral-400', '#b2b6ca');

    svg.appendChild(svgEl('circle', { cx: this.cx, cy: this.cy, r: this.R0, fill: token('--color-surface', '#232532'), opacity: '0.55' }));
    svg.appendChild(svgEl('circle', { cx: this.cx, cy: this.cy, r: this.R0, fill: 'none', stroke: grade, 'stroke-width': '1' }));

    // tudo que fica dentro da esfera e recortado no disco, entao o zoom
    // nunca vaza pela silhueta
    var id = 'globo-clip-' + Math.random().toString(36).slice(2, 8);
    var defs = svgEl('defs', {});
    var cp = svgEl('clipPath', { id: id });
    cp.appendChild(svgEl('circle', { cx: this.cx, cy: this.cy, r: this.R0 }));
    defs.appendChild(cp); svg.appendChild(defs);
    var clip = svgEl('g', { 'clip-path': 'url(#' + id + ')' });
    svg.appendChild(clip);

    // reticula
    this.reticula = [];
    var gRet = svgEl('g', { fill: 'none', stroke: gradeFraca, 'stroke-width': '1' });
    var lon, lat, pts, p;
    for (lon = -180; lon < 180; lon += passo) {
      pts = []; for (lat = -90; lat <= 90; lat += 5) pts.push([lon, lat]);
      p = svgEl('path', { d: '' }); gRet.appendChild(p); this.reticula.push({ el: p, pts: pts });
    }
    for (lat = -60; lat <= 60; lat += passo) {
      pts = []; for (lon = -180; lon <= 180; lon += 5) pts.push([lon, lat]);
      p = svgEl('path', { d: '' }); gRet.appendChild(p); this.reticula.push({ el: p, pts: pts });
    }
    var eq = []; for (lon = -180; lon <= 180; lon += 5) eq.push([lon, 0]);
    var eqEl = svgEl('path', { d: '', stroke: grade });
    gRet.appendChild(eqEl); this.reticula.push({ el: eqEl, pts: eq });
    clip.appendChild(gRet);

    // contornos dos continentes (carregam depois; a reticula se vira sozinha)
    this.terra = svgEl('g', { fill: 'none', stroke: token('--color-neutral-600', '#75798c'), 'stroke-width': '0.8', 'stroke-linejoin': 'round' });
    clip.appendChild(this.terra);
    this.carregarTerra(estreito);

    // arcos
    var gArcos = svgEl('g', { fill: 'none', 'stroke-width': '1.4', 'stroke-linecap': 'round' });
    var self = this;
    this.arcos = CIDADES.map(function (c) {
      var el = svgEl('path', { d: '', stroke: accent, opacity: '0.85' });
      gArcos.appendChild(el);
      return { el: el, pts: self.arco(c, DESTINO, 48), cidade: c, p: 0 };
    });
    clip.appendChild(gArcos);

    // Origens. O viewBox tem 400 unidades sempre, entao no celular ele encolhe
    // para ~270px e o rotulo de 9 unidades chegaria em 6px na tela: la eles
    // sobem para 12 (a colisao ja tira quem nao couber).
    var corpo = estreito ? 12 : 9;
    this.caixa = { w: estreito ? 58 : 46, h: estreito ? 14 : 11 }; // area que um rotulo ocupa, para o teste de colisao
    var gPts = svgEl('g', {});
    this.pontos = CIDADES.map(function (c) {
      var dot = svgEl('circle', { r: estreito ? '3.2' : '2.6', fill: accent, opacity: '0' });
      var tx = svgEl('text', { fill: rotulo, 'font-size': corpo, 'font-family': 'Inter, system-ui, sans-serif', opacity: '0' });
      tx.textContent = c.n;
      gPts.appendChild(dot); gPts.appendChild(tx);
      return { dot: dot, tx: tx, cidade: c };
    });
    svg.appendChild(gPts);

    // destino
    this.halo = svgEl('circle', { r: '9', fill: 'none', stroke: accent, 'stroke-width': '1', opacity: '0' });
    this.destino = svgEl('circle', { r: estreito ? '4.6' : '4', fill: accent, opacity: '0' });
    this.destinoTx = svgEl('text', { fill: token('--color-accent-200', '#e7e5fe'), 'font-size': corpo + 1.5, 'font-family': 'Inter, system-ui, sans-serif', opacity: '0' });
    this.destinoTx.textContent = DESTINO.n;
    svg.appendChild(this.halo); svg.appendChild(this.destino); svg.appendChild(this.destinoTx);

    host.appendChild(svg);
  };

  Globo.prototype.carregarTerra = function (estreito) {
    var self = this;
    if (!window.fetch) return;
    aneisDaTerra(estreito).then(function (aneis) {
      if (self.morto || !self.terra) return;
      for (var i = 0; i < aneis.length; i++) {
        var el = svgEl('path', { d: '' });
        self.terra.appendChild(el);
        self.aneis.push({ el: el, pts: aneis[i].pts, c: aneis[i].c, calota: aneis[i].calota });
      }
      if (!self.raf) self.desenhar(0);
    })['catch'](function () { /* sem os contornos, a reticula sozinha ja le como globo */ });
  };

  // ---------- quadro ----------
  Globo.prototype.desenhar = function (agora) {
    var i, r;
    for (i = 0; i < this.reticula.length; i++) {
      this.reticula[i].el.setAttribute('d', this.caminho(this.reticula[i].pts));
    }

    if (this.aneis.length) {
      var olho = vetor(-this.lam, this.phi);
      for (i = 0; i < this.aneis.length; i++) {
        r = this.aneis[i];
        var dot = r.c[0] * olho[0] + r.c[1] * olho[1] + r.c[2] * olho[2];
        if (dot < r.calota) { if (r.on) { r.el.setAttribute('d', ''); r.on = false; } continue; }
        r.el.setAttribute('d', this.caminho(r.pts)); r.on = true;
      }
    }

    // cada arco so comeca a ser tracado quando a origem dele aparece
    for (i = 0; i < this.arcos.length; i++) {
      var a = this.arcos[i];
      var o = this.proj(a.cidade.lon, a.cidade.lat);
      if (o.d > 0.12 && a.p < 1) a.p = Math.min(1, a.p + this.dt / 900);
      if (a.p <= 0) { a.el.setAttribute('d', ''); continue; }
      var n = Math.max(2, Math.round(a.p * (a.pts.length - 1)) + 1);
      a.el.setAttribute('d', this.caminho(a.pts.slice(0, n)));
    }

    var dp = this.proj(DESTINO.lon, DESTINO.lat);
    var postos = dp.d > 0.02 ? [{ x: dp.x + 10, y: dp.y + 14 }] : [];

    var visiveis = [];
    for (i = 0; i < this.pontos.length; i++) {
      var d = this.pontos[i];
      var p = this.proj(d.cidade.lon, d.cidade.lat);
      var borda = hipot(p.x - this.cx, p.y - this.cy) > this.R0 - 4;
      if (p.d <= 0.02 || borda) { d.dot.setAttribute('opacity', '0'); d.tx.setAttribute('opacity', '0'); continue; }
      var fade = Math.min(1, p.d * 4);
      d.dot.setAttribute('cx', p.x.toFixed(1)); d.dot.setAttribute('cy', p.y.toFixed(1));
      d.dot.setAttribute('opacity', (0.9 * fade).toFixed(2));
      visiveis.push({ d: d, p: p, fade: fade });
    }
    // quem esta mais de frente escreve primeiro; o resto so entra se sobrar lugar
    visiveis.sort(function (x, y) { return y.p.d - x.p.d; });
    for (i = 0; i < visiveis.length; i++) {
      var it = visiveis[i];
      var dir = it.p.x >= this.cx;
      var lx = it.p.x + (dir ? 6 : -6), ly = it.p.y - 5, ok = true;
      for (var q = 0; q < postos.length; q++) {
        if (Math.abs(postos[q].x - lx) < this.caixa.w && Math.abs(postos[q].y - ly) < this.caixa.h) { ok = false; break; }
      }
      if (!ok) { it.d.tx.setAttribute('opacity', '0'); continue; }
      postos.push({ x: lx, y: ly });
      it.d.tx.setAttribute('x', lx.toFixed(1)); it.d.tx.setAttribute('y', ly.toFixed(1));
      it.d.tx.setAttribute('text-anchor', dir ? 'start' : 'end');
      it.d.tx.setAttribute('opacity', (0.85 * it.fade).toFixed(2));
    }

    if (dp.d <= 0.02 || hipot(dp.x - this.cx, dp.y - this.cy) > this.R0 - 4) {
      this.destino.setAttribute('opacity', '0'); this.destinoTx.setAttribute('opacity', '0'); this.halo.setAttribute('opacity', '0');
    } else {
      var f = Math.min(1, dp.d * 4);
      this.destino.setAttribute('cx', dp.x.toFixed(1)); this.destino.setAttribute('cy', dp.y.toFixed(1));
      this.destino.setAttribute('opacity', f.toFixed(2));
      this.halo.setAttribute('cx', dp.x.toFixed(1)); this.halo.setAttribute('cy', dp.y.toFixed(1));
      this.halo.setAttribute('r', (this.reduzido ? 10 : 9 + Math.sin(agora / 520) * 3).toFixed(1));
      this.halo.setAttribute('opacity', (0.55 * f).toFixed(2));
      this.destinoTx.setAttribute('x', (dp.x + 10).toFixed(1)); this.destinoTx.setAttribute('y', (dp.y + 14).toFixed(1));
      this.destinoTx.setAttribute('opacity', f.toFixed(2));
    }
  };

  Globo.prototype.escrever = function (el, val) {
    if (el.__v === val) return;
    el.__v = val;
    el.textContent = val.toLocaleString('pt-BR');
  };
  Globo.prototype.contar = function (agora) {
    if (this.fase !== 'escala' || this.contado) return;
    var pronto = true;
    for (var i = 0; i < this.contadores.length; i++) {
      var c = this.contadores[i];
      var t = Math.min(1, Math.max(0, (agora - this.faseEm - c.atraso) / CONTAGEM));
      this.escrever(c.el, Math.round(c.alvo * (1 - Math.pow(1 - t, 3))));
      if (t < 1) pronto = false;
    }
    if (pronto) this.contado = true;
  };

  Globo.prototype.loop = function (agora) {
    this.raf = requestAnimationFrame(this.loop);
    this.dt = Math.min(50, agora - (this.ultimo || agora));
    this.ultimo = agora;

    if (this.tween) {
      var tw = this.tween, t = Math.min(1, (agora - tw.t0) / tw.ms), e = 1 - Math.pow(1 - t, 3);
      this.lam = tw.l0 + tw.dl * e;
      this.phi = tw.p0 + tw.dp * e;
      this.zoom = tw.z0 + tw.dz * e;
      if (t >= 1) this.tween = null;
    }
    if (this.girando && !this.reduzido) {
      var falta = GIRO_TOTAL - this.girado;
      if (falta <= 0.3) this.girando = false;
      else {
        var passo = GIRO * Math.min(1, falta / 25) * this.dt / 1000; // desacelera ate parar
        this.lam += passo; this.girado += passo;
      }
    }
    this.desenhar(agora);
    this.contar(agora);
  };

  Globo.prototype.irPara = function (lam, phi, zoom, ms) {
    var d = ((lam - this.lam + 180) % 360 + 360) % 360 - 180;
    this.tween = { t0: performance.now(), ms: ms, l0: this.lam, dl: d, p0: this.phi, dp: phi - this.phi, z0: this.zoom, dz: zoom - this.zoom };
  };

  Globo.prototype.mergulhar = function () {
    if (this.fase === 'escala') return;
    this.fase = 'escala';
    this.girando = false;
    if (!this.reduzido) this.irPara(-DESTINO.lon, DESTINO.lat, 1.7, 1400);
    this.faseEm = performance.now();
    this.contado = false;
    this.sec.classList.add('is-zoom');
    if (this.stats) this.stats.classList.remove('is-armado');
  };

  // ---------- interacao ----------
  Globo.prototype.pararGiro = function () {
    this.girando = false;
    if (this.dica) this.dica.style.opacity = '0';
  };
  Globo.prototype.aoDescer = function (e) {
    this.pararGiro();
    this.arraste = { x: e.clientX, y: e.clientY, intencao: null, toque: e.pointerType === 'touch', id: e.pointerId };
    this.host.style.cursor = 'grabbing';
    window.addEventListener('pointermove', this.aoMover, { passive: false });
    window.addEventListener('pointerup', this.aoSoltar);
    window.addEventListener('pointercancel', this.aoSoltar);
  };
  Globo.prototype.aoMover = function (e) {
    var a = this.arraste;
    if (!a || e.pointerId !== a.id) return;
    var dx = e.clientX - a.x, dy = e.clientY - a.y;
    if (!a.intencao) {
      if (hipot(dx, dy) < 10) return;
      // no toque, so o movimento horizontal gira: o vertical continua rolando a pagina
      a.intencao = Math.abs(dx) > Math.abs(dy) ? 'girar' : (a.toque ? 'rolar' : 'girar');
      if (a.intencao === 'rolar') { this.aoSoltar(); return; }
    }
    if (a.intencao !== 'girar') return;
    if (e.cancelable) e.preventDefault();
    this.tween = null;
    this.lam += dx * 0.32;
    this.phi = Math.max(-60, Math.min(60, this.phi + dy * 0.22));
    a.x = e.clientX; a.y = e.clientY;
  };
  Globo.prototype.aoSoltar = function () {
    this.arraste = null;
    this.host.style.cursor = 'grab';
    window.removeEventListener('pointermove', this.aoMover);
    window.removeEventListener('pointerup', this.aoSoltar);
    window.removeEventListener('pointercancel', this.aoSoltar);
  };
  // So com ctrl/cmd — que e tambem o gesto de pinca do trackpad. Sem isso a
  // roda do mouse sobre o globo travaria a rolagem da pagina.
  Globo.prototype.aoRoda = function (e) {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    this.pararGiro();
    this.tween = null;
    this.zoom = Math.max(0.9, Math.min(3.4, this.zoom * Math.exp(-e.deltaY * 0.0018)));
  };
  Globo.prototype.aoTeclar = function (e) {
    var k = e.key;
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown') return;
    e.preventDefault();
    this.pararGiro();
    this.tween = null;
    if (k === 'ArrowLeft') this.lam -= 6;
    if (k === 'ArrowRight') this.lam += 6;
    if (k === 'ArrowUp') this.phi = Math.min(60, this.phi + 5);
    if (k === 'ArrowDown') this.phi = Math.max(-60, this.phi - 5);
  };

  // ---------- ligacao ----------
  Globo.prototype.ligar = function () {
    this.montar();

    this.host.addEventListener('pointerdown', this.aoDescer);
    this.host.addEventListener('keydown', this.aoTeclar);
    this.host.addEventListener('wheel', this.aoRoda, { passive: false });

    var i;
    if (this.reduzido) {
      // sem animacao: ja nasce em cima de Santa Catarina, com os arcos
      // inteiros e os numeros no valor final
      for (i = 0; i < this.arcos.length; i++) this.arcos[i].p = 1;
      if (this.dica) this.dica.style.opacity = '0.001';
      this.lam = -DESTINO.lon; this.phi = DESTINO.lat; this.zoom = 1.5;
      this.fase = 'escala'; this.contado = true;
      // um desenho so, sem rAF: nada se move daqui em diante, e os numeros ja
      // estao escritos no HTML no valor final. Quem chegar depois e o
      // carregarTerra, que redesenha sozinho quando os contornos chegam.
      this.desenhar(0);
      return;
    }

    for (i = 0; i < this.contadores.length; i++) this.escrever(this.contadores[i].el, 0);
    if (this.stats) this.stats.classList.add('is-armado');
    this.desenhar(performance.now());

    var self = this;
    var acordar = function () {
      self.viu = true;
      if (!self.raf) { self.ultimo = 0; self.raf = requestAnimationFrame(self.loop); }
      if (self.fase === 'globo' && !self.relogio) self.relogio = setTimeout(self.mergulhar, ESPERA);
    };

    if (!('IntersectionObserver' in window)) { acordar(); return; }

    // fora da tela o rAF para: um globo girando sozinho no fim da pagina
    // gasta bateria a toa
    this.io = new IntersectionObserver(function (entradas) {
      var en = entradas[0];
      if (en.isIntersecting) {
        acordar();
        // quem volta a secao ve os numeros subirem de novo — uma vez so
        if (self.fase === 'escala' && self.contado && self.repeticoes < 1) {
          self.repeticoes++;
          for (var j = 0; j < self.contadores.length; j++) self.escrever(self.contadores[j].el, 0);
          self.contado = false;
          self.faseEm = performance.now();
        }
      } else if (self.raf && self.viu) {
        cancelAnimationFrame(self.raf); self.raf = null;
      }
    }, { threshold: 0.15 });
    this.io.observe(this.sec);
  };

  Globo.prototype.desligar = function () {
    this.morto = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    if (this.io) this.io.disconnect();
    clearTimeout(this.relogio);
    this.host.removeEventListener('pointerdown', this.aoDescer);
    this.host.removeEventListener('keydown', this.aoTeclar);
    this.host.removeEventListener('wheel', this.aoRoda);
    this.aoSoltar();
    // o proximo globo comeca do zero; o que ficou armado nesta passagem
    // atrapalharia
    this.sec.classList.remove('is-zoom');
    if (this.stats) this.stats.classList.remove('is-armado');
  };

  // O componente so serve de casca: devolve a div do globo e a dica, e entrega
  // as duas para a classe la em cima. O desenho e feito por baixo do React —
  // sao milhares de atributos "d" por segundo, que nao passariam por uma
  // reconciliacao a cada quadro.
  window.GloboEscala = function GloboEscala() {
    var React = window.React;
    var hostRef = React.useRef(null);
    var dicaRef = React.useRef(null);

    React.useEffect(function () {
      var g = new Globo(hostRef.current, dicaRef.current);
      g.ligar();
      return function () { g.desligar(); };
    }, []);

    return React.createElement(React.Fragment, null,
      React.createElement('div', {
        ref: hostRef,
        className: 'escala-globo',
        tabIndex: 0,
        role: 'img',
        'aria-label': 'Globo ilustrativo: contatos de várias origens convergindo para Santa Catarina'
      }),
      React.createElement('span', { ref: dicaRef, className: 'escala-dica' }, 'arraste para girar')
    );
  };
})();
