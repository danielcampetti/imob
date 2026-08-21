// Funil que vaza — a ilustracao animada da secao "O problema".
//
// Adaptado de "Funil de leads/funil-vazando.jsx". A coreografia (tempos,
// particulas, desenho do funil) e a mesma; o que saiu foi o harness de
// autoria do animations-v3.jsx, que nao serve para producao: ele renderiza
// uma barra de player, registra um keydown global onde a barra de espaco
// chama preventDefault (quebraria o espaco-para-rolar na pagina inteira) e
// guarda o tempo em localStorage. No lugar dele, um relogio proprio: roda em
// loop enquanto a secao esta em tela e pausa quando ela sai.
//
// As quatro frases do funil vivem no index.html como texto real; aqui
// ficaram so o funil, as particulas e o contador.
(function () {
  var h = function () { return window.React.createElement.apply(null, arguments); };

  var clamp = function (v, min, max) { return Math.max(min, Math.min(max, v)); };

  // As tres unicas curvas usadas pela composicao, copiadas do animations-v3.
  var Easing = {
    easeOutCubic: function (t) { return (--t) * t * t + 1; },
    easeInOutQuad: function (t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; },
    easeOutBack: function (t) {
      var c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
  };

  function animate(o) {
    var from = o.from, to = o.to, start = o.start, end = o.end, ease = o.ease;
    return function (t) {
      if (t <= start) return from;
      if (t >= end) return to;
      return from + (to - from) * ease((t - start) / (end - start));
    };
  }

  var MOTION = {
    enter: function (f, t, s, e) { return animate({ from: f, to: t, start: s, end: e, ease: Easing.easeOutCubic }); },
    draw: function (f, t, s, e) { return animate({ from: f, to: t, start: s, end: e, ease: Easing.easeInOutQuad }); },
    pop: function (f, t, s, e) { return animate({ from: f, to: t, start: s, end: e, ease: Easing.easeOutBack }); }
  };

  // ---- espaco de coordenadas da composicao (inalterado) ----
  var W = 1920, H = 1080;
  var CX = 510, TOP = 250, BOT = 880, HWT = 250, HWB = 60;
  var SEC = (BOT - TOP) / 4;
  var hw = function (y) { return HWT + (HWB - HWT) * clamp((y - TOP) / (BOT - TOP), 0, 1); };

  // Recorte quadrado em volta do funil: sem as legendas, os 1920x1080
  // originais deixariam metade do quadro vazia. Centro em CX.
  var CROP = { x: 70, y: 175, w: 880, h: 880 };

  // Paleta do site em vez do azul/violeta original. LOSS e a mesma
  // --color-loss usada nos valores de prejuizo da calculadora: vermelho
  // quer dizer lead ou dinheiro perdido nas duas secoes.
  var BLUE = '#968ae0';   // --color-accent-500
  var VIOLET = '#b5abfc'; // --color-accent-400
  var LOSS = '#e6828e';   // --color-loss
  var INK = '#e9e9ed';    // --color-text

  var ITEM_T = [3.0, 4.8, 6.6, 8.4];

  // Duracao total, somando as cenas do OM_SCENES original. As duas ultimas
  // marcas importam para o loop: "Resultado" segura o contador de 11.5s a
  // 14.0s e "Saida" faz o fade de 14.0s a 14.6s, antes de reiniciar.
  var TOTAL_T = 14.6, FADE_OUT_AT = 14.0, FADE_OUT_OVER = 0.6;
  // Quadro estatico para quem pede reduced-motion — o mesmo que o autor
  // escolheu. Fica dentro de "Resultado", com o contador ja cheio.
  var HOLD_T = 13.2;

  // ---- particulas: deterministicas, funcao pura de T ----
  var P_Y0 = 200, P_Y1 = 935;
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }
  var PARTICLES = (function () {
    var rnd = rng(20260821);
    var out = [];
    var mk = function (t0, sec) {
      var dur = 3.0 + rnd() * 0.9;
      var sign = rnd() < 0.5 ? -1 : 1;
      var r = sec >= 0 ? sign * (0.28 + rnd() * 0.55) : (rnd() * 0.5 - 0.25);
      var escY = sec >= 0 ? TOP + SEC * sec + SEC * (0.28 + rnd() * 0.5) : P_Y1 + 1;
      var eu = sec >= 0 ? (escY - P_Y0) / (P_Y1 - P_Y0) : 1.4;
      return { t0: t0, sec: sec, dur: dur, sign: sign, r: r, escY: escY, eu: eu, size: 7 + rnd() * 5, keep: rnd(), hue: rnd() };
    };
    for (var t = 2.5; t < 12.4; t += 0.15) {
      var x = rnd();
      var sec = x < 0.34 ? 0 : x < 0.6 ? 1 : x < 0.82 ? 2 : x < 0.95 ? 3 : -1;
      out.push(mk(t + rnd() * 0.08, sec));
    }
    ITEM_T.forEach(function (it, k) {
      for (var i = 0; i < 8; i++) {
        var p = mk(0, k);
        p.t0 = it + 0.3 + i * 0.075 - p.eu * p.dur;
        p.burst = true;
        out.push(p);
      }
    });
    return out;
  })();

  function Particles(props) {
    var T = props.T, density = props.density;
    var nodes = [];
    for (var i = 0; i < PARTICLES.length; i++) {
      var p = PARTICLES[i];
      if (!p.burst && p.keep > density) continue;
      var u = (T - p.t0) / p.dur;
      if (u < 0 || u > 1.2) continue;
      var fadeIn = clamp(u / 0.05, 0, 1);
      var x, y, op, col, sc = 1;
      if (u <= p.eu) {
        y = P_Y0 + (P_Y1 - P_Y0) * u;
        var drift = clamp((u - (p.eu - 0.14)) / 0.14, 0, 1);
        var rr = p.r + (p.sign - p.r) * drift * drift;
        x = CX + rr * hw(y);
        op = fadeIn * (y > BOT ? clamp(1 - (y - BOT) / 45, 0, 1) : 1);
        col = p.hue < 0.5 ? BLUE : VIOLET;
      } else {
        var q = clamp((u - p.eu) / 0.32, 0, 1);
        var e = 1 - Math.pow(1 - q, 2);
        x = CX + p.sign * hw(p.escY) + p.sign * (4 + 200 * e);
        y = p.escY + 22 * q + 150 * q * q;
        op = fadeIn * (1 - q) * (1 - q);
        col = LOSS;
        sc = 1 - 0.35 * q;
      }
      var s = p.size * sc;
      nodes.push(h('div', {
        key: i,
        style: {
          position: 'absolute', left: 0, top: 0, width: s, height: s, borderRadius: 999,
          background: col, opacity: op,
          boxShadow: '0 0 ' + (s * 1.8) + 'px ' + (s * 0.5) + 'px ' + col + '66',
          transform: 'translate3d(' + (x - s / 2) + 'px, ' + (y - s / 2) + 'px, 0)'
        }
      }));
    }
    return h('div', { style: { position: 'absolute', inset: 0, pointerEvents: 'none' } }, nodes);
  }

  // ---- funil ----
  function Funnel(props) {
    var T = props.T;
    var d = MOTION.draw(0, 1, 1.5, 2.5)(T);
    var dividers = [1, 2, 3].map(function (k) {
      var y = TOP + SEC * k;
      return { y: y, a: MOTION.enter(0, 1, 1.7 + k * 0.18, 2.5 + k * 0.18)(T), w: hw(y) };
    });
    var bottomA = MOTION.enter(0, 1, 2.25, 2.7)(T);
    var sides = [
      'M ' + (CX - HWT) + ' ' + TOP + ' L ' + (CX - HWB) + ' ' + BOT,
      'M ' + (CX + HWT) + ' ' + TOP + ' L ' + (CX + HWB) + ' ' + BOT
    ];
    var pulses = ITEM_T.map(function (t) {
      var v = clamp(1 - (T - t) / 0.95, 0, 1);
      return T >= t ? v * v : 0;
    });

    return h('svg', { viewBox: '0 0 ' + W + ' ' + H, style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } },
      h('defs', null,
        h('linearGradient', { id: 'fv-stroke', x1: '0', y1: '0', x2: '0', y2: '1' },
          h('stop', { offset: '0%', stopColor: BLUE }),
          h('stop', { offset: '100%', stopColor: VIOLET })
        ),
        h('linearGradient', { id: 'fv-fill', x1: '0', y1: '0', x2: '1', y2: '1' },
          h('stop', { offset: '0%', stopColor: BLUE }),
          h('stop', { offset: '100%', stopColor: VIOLET })
        )
      ),
      [0, 1, 2, 3].map(function (k) {
        var y0 = TOP + SEC * k, y1 = y0 + SEC;
        var w0 = hw(y0), w1 = hw(y1);
        return h('polygon', {
          key: 'f' + k,
          points: (CX - w0) + ',' + y0 + ' ' + (CX + w0) + ',' + y0 + ' ' + (CX + w1) + ',' + y1 + ' ' + (CX - w1) + ',' + y1,
          fill: 'url(#fv-fill)',
          opacity: (0.05 + 0.22 * pulses[k]) * MOTION.enter(0, 1, 1.9, 2.8)(T)
        });
      }),
      h('g', { style: { filter: 'blur(9px)' }, opacity: 0.5 },
        sides.map(function (p, i) {
          return h('path', {
            key: 'g' + i, d: p, fill: 'none', stroke: 'url(#fv-stroke)', strokeWidth: 9,
            pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - d, strokeLinecap: 'round'
          });
        })
      ),
      sides.map(function (p, i) {
        return h('path', {
          key: 's' + i, d: p, fill: 'none', stroke: 'url(#fv-stroke)', strokeWidth: 3,
          pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - d, strokeLinecap: 'round'
        });
      }),
      h('path', {
        d: 'M ' + (CX - HWB) + ' ' + BOT + ' L ' + (CX + HWB) + ' ' + BOT, fill: 'none',
        stroke: VIOLET, strokeWidth: 3, strokeLinecap: 'round', opacity: bottomA
      }),
      dividers.map(function (dv, k) {
        return h('path', {
          key: 'd' + k,
          d: 'M ' + (CX - dv.w) + ' ' + dv.y + ' L ' + (CX + dv.w) + ' ' + dv.y,
          stroke: INK, strokeWidth: 1.5, strokeLinecap: 'round',
          opacity: dv.a * (0.14 + 0.5 * Math.max(pulses[k], pulses[k + 1] || 0))
        });
      }),
      h('ellipse', {
        cx: CX, cy: BOT + 2, rx: HWB * 1.5, ry: 14,
        fill: VIOLET, opacity: 0.28 * bottomA, style: { filter: 'blur(14px)' }
      })
    );
  }

  // ---- a cena, no espaco 1920x1080 ----
  function Scene(props) {
    var T = props.T, reduced = props.reduced;
    var cOp = MOTION.enter(0, 1, 11.5, 12.0)(T);
    var cSc = MOTION.pop(0.55, 1, 11.5, 12.3)(T);

    // Emenda do loop: os brilhos de fundo nao tem entrada propria, entao sem
    // um fade na virada eles piscariam ao voltar para T=0 com o funil ainda
    // por desenhar. Sai em 14.0s..14.6s e entra de volta em 0s..0.6s.
    var sceneOp = Math.min(
      MOTION.enter(0, 1, 0, 0.6)(T),
      1 - clamp((T - FADE_OUT_AT) / FADE_OUT_OVER, 0, 1)
    );

    return h('div', {
      style: { position: 'absolute', left: 0, top: 0, width: W, height: H, opacity: sceneOp }
    },
      h('div', {
        style: {
          position: 'absolute', left: CX - 470, top: TOP - 210, width: 940, height: 620,
          background: 'radial-gradient(closest-side, rgba(150,138,224,0.16), rgba(150,138,224,0))'
        }
      }),
      h('div', {
        style: {
          position: 'absolute', left: CX - 460, top: BOT - 260, width: 920, height: 620,
          background: 'radial-gradient(closest-side, rgba(181,171,252,0.13), rgba(181,171,252,0))'
        }
      }),
      h(Funnel, { T: T }),
      reduced ? null : h(Particles, { T: T, density: props.density }),
      props.showCounter === false ? null : h('div', {
        style: {
          position: 'absolute', left: CX - 200, top: BOT + 26, width: 400,
          textAlign: 'center', opacity: cOp,
          transform: 'scale(' + cSc + ')', transformOrigin: '50% 0%'
        }
      },
        h('div', {
          style: {
            fontFamily: 'var(--font-heading), Inter, system-ui, sans-serif',
            fontSize: 92, fontWeight: 800, lineHeight: 1, letterSpacing: '-0.04em',
            backgroundImage: 'linear-gradient(100deg, ' + BLUE + ', ' + VIOLET + ')',
            WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            filter: 'drop-shadow(0 0 26px rgba(181,171,252,0.45))'
          }
        }, '2')
      )
    );
  }

  // ---- o relogio ----
  // Roda em loop enquanto a secao esta em tela. Quem pede reduced-motion
  // recebe o quadro estatico direto, sem rAF e sem particulas.
  window.FunilVazando = function FunilVazando(props) {
    var React = window.React;
    var boxRef = React.useRef(null);
    var reduced = React.useMemo(function () {
      return typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }, []);

    var st = React.useState(reduced ? HOLD_T : 0);
    var T = st[0], setT = st[1];
    var scaleSt = React.useState(0);
    var scale = scaleSt[0], setScale = scaleSt[1];

    // Escala o palco 1920x1080 para o recorte caber na largura disponivel.
    React.useEffect(function () {
      var el = boxRef.current;
      if (!el) return;
      var measure = function () {
        var w = el.clientWidth;
        if (w > 0) setScale(w / CROP.w);
      };
      measure();
      if (typeof ResizeObserver !== 'function') {
        window.addEventListener('resize', measure);
        return function () { window.removeEventListener('resize', measure); };
      }
      var ro = new ResizeObserver(measure);
      ro.observe(el);
      return function () { ro.disconnect(); };
    }, []);

    // Loop enquanto a secao esta em tela. Fora dela o rAF para: um funil
    // rodando para sempre no rodape gastaria CPU sem ninguem olhando.
    React.useEffect(function () {
      if (reduced) return;
      var el = boxRef.current;
      if (!el) return;
      var raf = 0, last = 0, acc = 0;

      var frame = function (now) {
        // O primeiro quadro depois de retomar so estabelece a base, senao a
        // pausa entraria como um salto no tempo acumulado.
        if (last) acc = (acc + (now - last) / 1000) % TOTAL_T;
        last = now;
        setT(acc);
        raf = requestAnimationFrame(frame);
      };

      var start = function () {
        if (raf) return;
        last = 0;
        raf = requestAnimationFrame(frame);
      };
      var stop = function () {
        if (!raf) return;
        cancelAnimationFrame(raf);
        raf = 0;
      };

      if (typeof IntersectionObserver !== 'function') {
        start();
        return stop;
      }

      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) start(); else stop();
        });
      }, { threshold: 0.15 });
      io.observe(el);
      return function () { io.disconnect(); stop(); };
    }, [reduced]);

    return h('div', {
      ref: boxRef,
      style: {
        position: 'relative', width: '100%',
        aspectRatio: CROP.w + ' / ' + CROP.h,
        overflow: 'hidden',
        // A mascara vai no recorte, nao no palco 1920x1080: senao o corte
        // deixa uma borda retangular visivel em volta dos brilhos.
        WebkitMaskImage: 'radial-gradient(closest-side at 50% 50%, #000 56%, rgba(0,0,0,0) 100%)',
        maskImage: 'radial-gradient(closest-side at 50% 50%, #000 56%, rgba(0,0,0,0) 100%)'
      }
    },
      scale === 0 ? null : h('div', {
        style: {
          position: 'absolute', left: 0, top: 0, width: W, height: H,
          transform: 'scale(' + scale + ') translate(' + (-CROP.x) + 'px, ' + (-CROP.y) + 'px)',
          transformOrigin: '0 0'
        }
      }, h(Scene, {
        T: T,
        reduced: reduced,
        density: props.particleDensity == null ? 1 : +props.particleDensity,
        showCounter: String(props.showCounter) !== 'false'
      }))
    );
  };
})();
