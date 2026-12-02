/* Figuras de cada ejercicio, dibujadas como SVG de líneas.
   Rutina.figure(clave) devuelve el marcado <svg> listo para insertar. */
window.Rutina = window.Rutina || {};

(function () {
  const P = a => `<polyline points="${a.join(' ')}"/>`;
  const fig = (h, front, back, eq = '', pl = '') =>
    `<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false">${eq}<g class="fg"><g class="back">${back.map(P).join('')}</g>${front.map(P).join('')}</g><circle class="hd" cx="${h[0]}" cy="${h[1]}" r="7.5"/>${pl}</svg>`;
  const R = (x, y, w, h, r = 0) => `<rect class="eq" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const L = (a, b, c, d) => `<line class="eqs" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  const BAR = (a, b, c, d) => `<line class="eqs" style="stroke-width:6" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  const DB = (x, y, v) => v
    ? `<rect class="pl" x="${x - 3}" y="${y - 9}" width="6" height="18"/>`
    : `<rect class="pl" x="${x - 9}" y="${y - 3}" width="18" height="6"/>`;
  const PL = (x, y, r = 9) => `<circle class="pl" cx="${x}" cy="${y}" r="${r}"/>`;
  const floor = L(6, 84, 114, 84);

  const figures = {
    jalon: fig([60, 20], [[60, 30, 60, 58], [60, 32, 42, 36, 34, 16], [60, 32, 78, 36, 86, 16], [60, 58, 48, 66, 48, 82], [60, 58, 72, 66, 72, 82]], [], floor + L(60, 4, 60, 14) + R(42, 58, 36, 6) + R(40, 62, 40, 5), `<rect class="pl" x="18" y="12" width="84" height="5"/>`),
    remo: fig([50, 30], [[40, 66, 47, 39], [47, 41, 34, 52, 54, 55], [40, 66, 62, 56, 84, 62]], [], floor + R(16, 68, 44, 6) + L(26, 74, 26, 84) + L(52, 74, 52, 84) + R(86, 46, 5, 26) + L(56, 55, 112, 55), PL(56, 55, 4)),
    inclinado: fig([30, 36], [[56, 62, 38, 44], [38, 44, 36, 30, 40, 16], [56, 62, 72, 60, 74, 82]], [[38, 44, 46, 32, 48, 16]], floor + BAR(62, 68, 26, 40) + L(52, 64, 52, 84) + L(36, 50, 40, 84), DB(40, 14) + DB(48, 14)),
    pressab: fig([45, 22], [[45, 33, 45, 62], [45, 35, 62, 30, 80, 32], [45, 62, 66, 62, 66, 82]], [[45, 37, 60, 44, 80, 44]], floor + BAR(36, 20, 36, 68) + R(32, 64, 34, 6) + L(46, 70, 46, 84) + R(80, 22, 5, 30) + L(84, 36, 100, 36) + R(100, 12, 6, 60)),
    prensa: fig([16, 44], [[40, 64, 24, 51], [24, 51, 36, 58, 44, 66], [40, 64, 60, 44, 76, 58]], [[40, 64, 62, 48, 78, 52]], floor + BAR(10, 40, 44, 70) + L(30, 62, 30, 84) + BAR(88, 36, 76, 74) + L(82, 56, 112, 16)),
    extension: fig([45, 20], [[45, 30, 45, 58], [45, 32, 48, 46, 54, 58], [45, 58, 66, 58, 88, 50]], [], floor + R(36, 60, 36, 6) + BAR(36, 24, 36, 64) + L(52, 66, 52, 84) + L(72, 62, 92, 62), PL(90, 54, 5)),
    curl: fig([60, 16], [[60, 26, 60, 54], [60, 28, 62, 44, 76, 32], [60, 54, 58, 68, 56, 82], [60, 54, 62, 68, 64, 82]], [[60, 28, 57, 44, 70, 34]], floor, PL(78, 32, 7)),
    martillo: fig([60, 16], [[60, 26, 60, 54], [60, 28, 62, 44, 74, 30], [60, 54, 58, 68, 56, 82], [60, 54, 62, 68, 64, 82]], [[60, 28, 56, 44, 56, 60]], floor, DB(75, 30, 1) + DB(56, 62, 1)),
    frances: fig([28, 56], [[40, 58, 72, 58], [40, 58, 44, 32, 30, 30], [72, 58, 86, 46, 90, 82]], [[40, 58, 48, 34, 34, 32]], floor + R(20, 64, 74, 6) + L(30, 70, 30, 84) + L(84, 70, 84, 84), PL(30, 28, 7)),
    polea: fig([55, 16], [[55, 26, 58, 54], [56, 28, 60, 44, 64, 62], [58, 54, 56, 68, 54, 82], [58, 54, 62, 68, 64, 82]], [], floor + R(88, 2, 6, 82) + L(66, 62, 86, 8), PL(66, 62, 4)),
    militar: fig([60, 22], [[60, 32, 60, 58], [60, 33, 42, 34, 42, 14], [60, 33, 78, 34, 78, 14], [60, 58, 50, 66, 50, 82], [60, 58, 70, 66, 70, 82]], [], floor + R(46, 58, 28, 6), DB(42, 12) + DB(78, 12)),
    laterales: fig([60, 16], [[60, 26, 60, 54], [60, 28, 42, 34, 24, 34], [60, 28, 78, 34, 96, 34], [60, 54, 56, 68, 54, 82], [60, 54, 64, 68, 66, 82]], [], floor, DB(22, 34, 1) + DB(98, 34, 1)),
    incl2: fig([34, 28], [[60, 62, 40, 37], [40, 39, 38, 58, 52, 46], [60, 62, 76, 62, 78, 82]], [[40, 39, 40, 58, 40, 74]], floor + BAR(68, 68, 30, 24) + L(58, 66, 58, 84) + L(40, 46, 44, 84), DB(54, 44, 1) + DB(40, 76, 1)),
    pred: fig([52, 20], [[44, 60, 50, 30], [50, 32, 66, 52, 72, 30], [44, 60, 64, 62, 64, 82]], [], floor + R(32, 62, 26, 6) + L(44, 68, 44, 84) + `<line class="eqs" style="stroke-width:7" x1="54" y1="40" x2="76" y2="58"/>` + L(70, 58, 70, 84), PL(74, 28, 7)),
    tras: fig([60, 18], [[58, 28, 60, 54], [58, 30, 62, 8, 76, 20], [60, 54, 52, 68, 46, 82], [60, 54, 68, 68, 72, 82]], [[58, 30, 60, 10, 74, 22]], floor + R(104, 2, 6, 82) + L(78, 20, 104, 78), PL(78, 20, 4)),
    press: fig([45, 22], [[45, 33, 45, 62], [45, 35, 62, 40, 80, 40], [45, 62, 66, 62, 66, 82]], [], floor + BAR(36, 20, 36, 68) + R(32, 64, 34, 6) + L(46, 70, 46, 84) + R(80, 30, 5, 20) + L(84, 40, 100, 40) + R(100, 12, 6, 60)),
    aperturas: fig([60, 22], [[60, 32, 60, 58], [60, 33, 38, 38, 40, 22], [60, 33, 82, 38, 80, 22], [60, 58, 50, 66, 50, 82], [60, 58, 70, 66, 70, 82]], [], floor + R(46, 58, 28, 6) + R(28, 16, 7, 28) + R(85, 16, 7, 28) + L(60, 4, 60, 14)),
    remoalto: fig([50, 30], [[40, 66, 47, 39], [47, 41, 30, 36, 52, 44], [40, 66, 62, 56, 84, 62]], [], floor + R(16, 68, 44, 6) + L(26, 74, 26, 84) + L(52, 74, 52, 84) + R(86, 46, 5, 26) + L(56, 44, 112, 44), `<rect class="pl" x="52" y="36" width="5" height="18"/>`),
    dominadas: fig([60, 24], [[60, 34, 60, 60], [60, 35, 42, 30, 38, 10], [60, 35, 78, 30, 82, 10], [60, 60, 54, 72, 62, 82], [60, 60, 66, 72, 74, 80]], [], L(4, 4, 4, 84) + L(116, 4, 116, 84), `<rect class="pl" x="10" y="6" width="100" height="5"/>`),
    rumano: fig([30, 38], [[66, 48, 40, 40], [40, 40, 42, 54, 44, 66], [66, 48, 62, 66, 60, 82]], [], floor, PL(44, 70, 11) + `<rect class="eq" x="20" y="68" width="48" height="4"/>`),
    femoral: fig([20, 50], [[30, 55, 68, 57, 92, 57, 100, 36], [32, 56, 26, 66, 36, 70]], [], floor + R(18, 62, 84, 6) + L(30, 68, 30, 84) + L(90, 68, 90, 84), PL(102, 34, 5)),
    gemelos: fig([60, 14], [[60, 24, 60, 52], [60, 26, 58, 40, 58, 56], [60, 52, 60, 66, 62, 78]], [], R(46, 79, 36, 8) + floor, DB(58, 58, 1))
  };

  /* ---------- Figuras animadas ----------
     Cada pieza que se mueve tiene dos posturas: A (la del dibujo estático) y B (el otro extremo del movimiento).
     Una repetición dura 3,2 s: sube (A→B), se aguanta un instante y baja controlado (B→A).
     Se anima con SMIL dentro del propio SVG; app.js decide cuándo se reproduce o se pausa. */
  const T = 'dur="3.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;.42;.55;1" keySplines=".45 0 .25 1;0 0 1 1;.45 0 .25 1"';
  const av = (attr, a, b) => (String(a) === String(b) ? '' : `<animate attributeName="${attr}" values="${a};${b};${b};${a}" ${T}/>`);
  // Polilínea: [A] fija o [A, B] animada (mismo número de puntos en ambas).
  const aP = ([a, b = a]) => `<polyline points="${a.join(' ')}">${av('points', a.join(' '), b.join(' '))}</polyline>`;
  const aC = (cls, [x, y], [x2, y2] = [x, y], r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}">${av('cx', x, x2)}${av('cy', y, y2)}</circle>`;
  const aR = (cls, [x, y], [x2, y2] = [x, y], w, h) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}">${av('x', x, x2)}${av('y', y, y2)}</rect>`;
  const aL = (a, b = a, wide) => `<line class="eqs"${wide ? ' style="stroke-width:6"' : ''} x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}">${av('x1', a[0], b[0])}${av('y1', a[1], b[1])}${av('x2', a[2], b[2])}${av('y2', a[3], b[3])}</line>`;
  const aDB = (a, b) => aR('pl', [a[0] - 9, a[1] - 3], [b[0] - 9, b[1] - 3], 18, 6);
  const afig = ({ head, front, back = [], eq = '', move = '', over = '' }) =>
    `<svg class="anim" viewBox="0 0 120 90" aria-hidden="true" focusable="false">${eq}${move}<g class="fg"><g class="back">${back.map(aP).join('')}</g>${front.map(aP).join('')}</g>${aC('hd', head[0], head[1], 7.5)}${over}</svg>`;

  const animated = {
    // Jalón: la barra baja hasta la parte alta del pecho, los codos abren hacia abajo.
    jalon: afig({
      head: [[60, 20]],
      front: [
        [[60, 30, 60, 58]],
        [[60, 32, 42, 36, 34, 16], [60, 32, 42, 48, 34, 36]],
        [[60, 32, 78, 36, 86, 16], [60, 32, 78, 48, 86, 36]],
        [[60, 58, 48, 66, 48, 82]],
        [[60, 58, 72, 66, 72, 82]]
      ],
      eq: floor + R(42, 58, 36, 6) + R(40, 62, 40, 5),
      move: aL([60, 4, 60, 14], [60, 4, 60, 34]),
      over: aR('pl', [18, 12], [18, 34], 84, 5)
    }),
    // Remo bajo: el agarre va al ombligo y vuelve con los brazos estirados.
    remo: afig({
      head: [[50, 30], [55, 31]],
      front: [
        [[40, 66, 47, 39], [40, 66, 52, 40]],
        [[47, 41, 34, 52, 54, 55], [52, 42, 64, 50, 78, 55]],
        [[40, 66, 62, 56, 84, 62]]
      ],
      eq: floor + R(16, 68, 44, 6) + L(26, 74, 26, 84) + L(52, 74, 52, 84) + R(86, 46, 5, 26),
      move: aL([56, 55, 112, 55], [80, 55, 112, 55]),
      over: aC('pl', [56, 55], [80, 55], 4)
    }),
    // Press inclinado: las mancuernas bajan controladas hasta el pecho.
    inclinado: afig({
      head: [[30, 36]],
      front: [
        [[56, 62, 38, 44]],
        [[38, 44, 36, 30, 40, 16], [38, 44, 34, 56, 48, 44]],
        [[56, 62, 72, 60, 74, 82]]
      ],
      back: [[[38, 44, 46, 32, 48, 16], [38, 44, 40, 57, 54, 44]]],
      eq: floor + BAR(62, 68, 26, 40) + L(52, 64, 52, 84) + L(36, 50, 40, 84),
      over: aDB([40, 14], [48, 42]) + aDB([48, 14], [54, 42])
    }),
    // Press en máquina abierto: los brazos empujan las asas hacia delante y vuelven al pecho.
    pressab: afig({
      head: [[45, 22]],
      front: [
        [[45, 33, 45, 62]],
        [[45, 35, 62, 30, 80, 32], [45, 35, 54, 42, 62, 32]],
        [[45, 62, 66, 62, 66, 82]]
      ],
      back: [[[45, 37, 60, 44, 80, 44], [45, 37, 52, 48, 62, 44]]],
      eq: floor + BAR(36, 20, 36, 68) + R(32, 64, 34, 6) + L(46, 70, 46, 84) + R(100, 12, 6, 60),
      move: aR('eq', [80, 22], [62, 22], 5, 30) + aL([84, 36, 100, 36], [66, 36, 100, 36])
    }),
    // Prensa: las rodillas se acercan al pecho y la plataforma baja por el raíl.
    prensa: afig({
      head: [[16, 44]],
      front: [
        [[40, 64, 24, 51]],
        [[24, 51, 36, 58, 44, 66]],
        [[40, 64, 60, 44, 76, 58], [40, 64, 54, 40, 72, 60]]
      ],
      back: [[[40, 64, 62, 48, 78, 52], [40, 64, 58, 44, 74, 56]]],
      eq: floor + BAR(10, 40, 44, 70) + L(30, 62, 30, 84) + L(82, 56, 112, 16),
      move: aL([88, 36, 76, 74], [80, 44, 68, 82], true)
    }),
    // Extensión de cuádriceps: la pierna sube hasta estirarse, aguanta y baja.
    extension: afig({
      head: [[45, 20]],
      front: [
        [[45, 30, 45, 58]],
        [[45, 32, 48, 46, 54, 58]],
        [[45, 58, 66, 58, 88, 50], [45, 58, 66, 58, 68, 80]]
      ],
      eq: floor + R(36, 60, 36, 6) + BAR(36, 24, 36, 64) + L(52, 66, 52, 84),
      move: aL([66, 60, 88, 54], [66, 60, 70, 78]),
      over: aC('pl', [90, 54], [72, 80], 5)
    }),

    /* ---- Martes ---- */
    // Curl inclinado: el brazo cuelga por detrás del torso y sube la mancuerna; el otro brazo espera estirado.
    incl2: afig({
      head: [[34, 28]],
      front: [
        [[60, 62, 40, 37]],
        [[40, 39, 43, 56, 47, 71], [40, 39, 38, 58, 52, 46]],
        [[60, 62, 76, 62, 78, 82]]
      ],
      back: [[[40, 39, 40, 58, 40, 74]]],
      eq: floor + BAR(68, 68, 30, 24) + L(58, 66, 58, 84) + L(40, 46, 44, 84),
      over: DB(40, 76, 1) + aR('pl', [44, 62], [49, 37], 6, 18)
    }),
    // Curl predicador: el brazo apoyado en el pupitre baja casi estirado y sube.
    pred: afig({
      head: [[52, 20]],
      front: [
        [[44, 60, 50, 30]],
        [[50, 32, 66, 52, 82, 68], [50, 32, 66, 52, 72, 30]],
        [[44, 60, 64, 62, 64, 82]]
      ],
      eq: floor + R(32, 62, 26, 6) + L(44, 68, 44, 84) + `<line class="eqs" style="stroke-width:7" x1="54" y1="40" x2="76" y2="58"/>` + L(70, 58, 70, 84),
      over: aC('pl', [84, 70], [74, 28], 7)
    }),
    // Extensión tras nuca: los codos quedan arriba y el antebrazo se estira hacia delante.
    tras: afig({
      head: [[60, 18]],
      front: [
        [[58, 28, 60, 54]],
        [[58, 30, 62, 8, 72, 24], [58, 30, 62, 8, 80, 10]],
        [[60, 54, 52, 68, 46, 82]],
        [[60, 54, 68, 68, 72, 82]]
      ],
      back: [[[58, 30, 60, 10, 70, 26], [58, 30, 60, 10, 78, 12]]],
      eq: floor + R(104, 2, 6, 82),
      move: aL([74, 24, 104, 78], [82, 10, 104, 78]),
      over: aC('pl', [74, 24], [82, 10], 4)
    }),
    // Extensión en polea: el codo pegado al cuerpo, el antebrazo baja hasta estirar y vuelve.
    polea: afig({
      head: [[55, 16]],
      front: [
        [[55, 26, 58, 54]],
        [[56, 28, 60, 44, 64, 62], [56, 28, 60, 44, 74, 38]],
        [[58, 54, 56, 68, 54, 82]],
        [[58, 54, 62, 68, 64, 82]]
      ],
      eq: floor + R(88, 2, 6, 82),
      move: aL([66, 62, 86, 8], [76, 38, 86, 8]),
      over: aC('pl', [66, 62], [76, 38], 4)
    }),
    // Press militar: las mancuernas bajan a la altura de las orejas y suben.
    militar: afig({
      head: [[60, 22]],
      front: [
        [[60, 32, 60, 58]],
        [[60, 33, 42, 34, 42, 14], [60, 33, 42, 44, 40, 28]],
        [[60, 33, 78, 34, 78, 14], [60, 33, 78, 44, 80, 28]],
        [[60, 58, 50, 66, 50, 82]],
        [[60, 58, 70, 66, 70, 82]]
      ],
      eq: floor + R(46, 58, 28, 6),
      over: aDB([42, 12], [40, 26]) + aDB([78, 12], [80, 26])
    }),
    // Elevaciones laterales: los brazos bajan junto al cuerpo y suben hasta los hombros.
    laterales: afig({
      head: [[60, 16]],
      front: [
        [[60, 26, 60, 54]],
        [[60, 28, 42, 34, 24, 34], [60, 28, 54, 42, 52, 56]],
        [[60, 28, 78, 34, 96, 34], [60, 28, 66, 42, 68, 56]],
        [[60, 54, 56, 68, 54, 82]],
        [[60, 54, 64, 68, 66, 82]]
      ],
      eq: floor,
      over: aR('pl', [19, 25], [49, 49], 6, 18) + aR('pl', [95, 25], [65, 49], 6, 18)
    }),

    /* ---- Miércoles ---- */
    // Press en máquina (agarre cerrado): empuja el asa hacia delante y vuelve al pecho.
    press: afig({
      head: [[45, 22]],
      front: [
        [[45, 33, 45, 62]],
        [[45, 35, 62, 40, 80, 40], [45, 35, 52, 46, 62, 40]],
        [[45, 62, 66, 62, 66, 82]]
      ],
      eq: floor + BAR(36, 20, 36, 68) + R(32, 64, 34, 6) + L(46, 70, 46, 84) + R(100, 12, 6, 60),
      move: aR('eq', [80, 30], [62, 30], 5, 20) + aL([84, 40, 100, 40], [66, 40, 100, 40])
    }),
    // Aperturas en contractora: los brazos se cierran por delante y vuelven a abrir.
    aperturas: afig({
      head: [[60, 22]],
      front: [
        [[60, 32, 60, 58]],
        [[60, 33, 38, 38, 40, 22], [60, 33, 46, 40, 48, 22]],
        [[60, 33, 82, 38, 80, 22], [60, 33, 74, 40, 72, 22]],
        [[60, 58, 50, 66, 50, 82]],
        [[60, 58, 70, 66, 70, 82]]
      ],
      eq: floor + R(46, 58, 28, 6) + L(60, 4, 60, 14),
      move: aR('eq', [28, 16], [42, 16], 7, 28) + aR('eq', [85, 16], [71, 16], 7, 28)
    }),
    // Remo para espalda alta: los codos tiran altos hacia atrás y vuelven con los brazos estirados.
    remoalto: afig({
      head: [[50, 30], [53, 31]],
      front: [
        [[40, 66, 47, 39], [40, 66, 50, 40]],
        [[47, 41, 30, 36, 52, 44], [50, 42, 64, 44, 78, 44]],
        [[40, 66, 62, 56, 84, 62]]
      ],
      eq: floor + R(16, 68, 44, 6) + L(26, 74, 26, 84) + L(52, 74, 52, 84) + R(86, 46, 5, 26),
      move: aL([56, 44, 112, 44], [80, 44, 112, 44]),
      over: aR('pl', [52, 36], [78, 36], 5, 18)
    }),
    // Dominadas: el cuerpo cuelga de la barra y sube hasta dejar la barbilla a su altura.
    dominadas: afig({
      head: [[60, 26], [60, 15]],
      front: [
        [[60, 36, 60, 62], [60, 25, 60, 51]],
        [[60, 37, 48, 24, 38, 10], [60, 26, 40, 26, 38, 10]],
        [[60, 37, 72, 24, 82, 10], [60, 26, 80, 26, 82, 10]],
        [[60, 62, 56, 74, 60, 84], [60, 51, 56, 63, 60, 73]],
        [[60, 62, 64, 74, 68, 82], [60, 51, 64, 63, 68, 71]]
      ],
      eq: L(4, 4, 4, 84) + L(116, 4, 116, 84),
      over: `<rect class="pl" x="10" y="6" width="100" height="5"/>`
    }),
    // Curl femoral tumbado: el talón sube hacia el glúteo y baja controlado.
    femoral: afig({
      head: [[20, 50]],
      front: [
        [[30, 55, 68, 57, 92, 57, 100, 36], [30, 55, 68, 57, 92, 57, 112, 58]],
        [[32, 56, 26, 66, 36, 70]]
      ],
      eq: floor + R(18, 62, 84, 6) + L(30, 68, 30, 84) + L(90, 68, 90, 84),
      over: aC('pl', [102, 34], [113, 63], 5)
    }),
    // Elevación de gemelos: los talones suben desde el escalón y bajan estirando.
    gemelos: afig({
      head: [[60, 14], [60, 8]],
      front: [
        [[60, 24, 60, 52], [60, 18, 60, 46]],
        [[60, 26, 58, 40, 58, 56], [60, 20, 58, 34, 58, 50]],
        [[60, 52, 60, 66, 62, 78], [60, 46, 60, 60, 63, 73]]
      ],
      eq: R(46, 79, 36, 8) + floor,
      over: aR('pl', [55, 49], [55, 43], 6, 18)
    })
  };

  Rutina.figure = key => animated[key] || figures[key] || '';
})();
