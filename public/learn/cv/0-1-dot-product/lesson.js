/* Copy this file for a new lesson. Change only what is below: the maths, the steps, the drawing. */
const dot = s => s.ax*s.bx + s.ay*s.by, lenA = s => Math.hypot(s.ax, s.ay), lenB = s => Math.hypot(s.bx, s.by);
const cos = s => Math.max(-1, Math.min(1, dot(s)/(lenA(s)*lenB(s) || 1)));
const angle = s => Math.acos(cos(s)) * 180/Math.PI, dist = s => Math.hypot(s.ax-s.bx, s.ay-s.by);
const foot = s => { const k = dot(s)/(lenA(s)**2 || 1); return [k*s.ax, k*s.ay] };
const some = s => lenA(s) > 0 && lenB(s) > 0, isRight = s => some(s) && Math.abs(dot(s)) < .05;
const A = '<b class="blue">a</b>', B = '<b class="orange">b</b>';

Fig.create({
  id: 'dot-product', lesson: '0.1', title: {vi:'Dot product', en:'Dot product'},
  state: {ax:3, ay:1, bx:1, by:2},            // numbers animate between steps
  view: {x:.8, y:1.1, w:7.6, h:6.4},          // centre and the area that must stay visible; the grid fills the rest
  steps: [
    {nav: {vi:'Tính tay', en:'By hand'}, title: {vi:'Nhân từng cặp rồi cộng', en:'Multiply pairs, then add'}, show: ['coords'], from: {bx:2.5, by:3},
     text: {vi:`Nhân hai số x với nhau, hai số y với nhau, rồi cộng lại. Kéo đầu ${A} hoặc ${B} để xem kết quả đổi.`,
            en:`Multiply the two x values, multiply the two y values, then add. Drag the tip of ${A} or ${B} and watch the result.`},
     key: {vi:'Dot product nhận hai vector và trả về một số.', en:'A dot product takes two vectors and returns one number.'},
     readout: (s, n) => { const P = v => parseFloat(n(v).replace('−', '-')); return [['ax','bx'],['ay','by']].map(([p, q]) => `<span class="blue">${n(s[p])}</span>·<span class="orange">${n(s[q])}</span>`).join(' + ') + ` = ${n(P(s.ax)*P(s.bx) + P(s.ay)*P(s.by), 4)}` }},

    {nav: {vi:'Angle và dấu', en:'Angle and sign'}, title: {vi:'Dấu nói lên angle', en:'The sign tells the angle'}, show: ['sides', 'angle'], from: {bx:-2, by:1},
     text: {vi:`Đầu ${B} nằm bên xanh thì <i>a·b</i> dương, sang bên đỏ thì <i>a·b</i> âm. Ranh giới là chỗ angle bằng 90°.`,
            en:`With the tip of ${B} on the green side, <i>a·b</i> is positive. On the red side it is negative. The border is where the angle is 90°.`},
     key: {vi:'<i>a·b</i> = 0 khi hai vector orthogonal.', en:'<i>a·b</i> = 0 when the vectors are orthogonal.'},
     task: {text: {vi:`Kéo ${B} cho tới khi <i>a·b</i> = 0.`, en:`Drag ${B} until <i>a·b</i> = 0.`}, done: isRight,
            ok: {vi:'Đúng rồi, angle giờ là 90°.', en:'Yes, the angle is now 90°.'}},
     readout: (s, n) => `a·b = <span class="${Math.abs(dot(s)) < .05 ? '' : dot(s) > 0 ? 'green' : 'red'}">${n(dot(s))}</span>`},

    {nav: {vi:'Projection', en:'Projection'}, title: {vi:'Bóng của b trên a', en:'The shadow of b on a'}, show: ['lamp'], set: {ax:3.5, ay:0, bx:2, by:2}, from: {bx:-1, by:1.5},
     text: {vi:`Chiếu đèn vuông góc xuống ${A}. Cái bóng mà ${B} để lại trên ${A} chính là projection, đoạn xanh lá.`,
            en:`Shine a lamp straight down onto ${A}. The shadow that ${B} leaves on ${A} is the projection, drawn in green.`},
     key: {vi:'Dot product = độ dài <i>a</i> × projection có dấu.', en:'Dot product = length of <i>a</i> × signed projection.'},
     readout: (s, n) => { const P = v => parseFloat(n(v).replace('−', '-')), l = lenA(s), p = dot(s)/(l || 1); return `<span class="blue">${n(l)}</span> × <span class="green">${n(p)}</span> = ${n(P(l)*P(p), 4)}` }},

    {nav: {vi:'Cosine và L2', en:'Cosine and L2'}, title: {vi:'Cùng hướng hay gần nhau?', en:'Same direction or close by?'}, show: ['angle', 'gap'], set: {ax:1.5, ay:3, bx:3, by:1}, from: {bx:1, by:2},
     text: {vi:'Cosine similarity chỉ nhìn angle. L2 distance đo khoảng cách giữa hai đầu mũi tên.<br><a class="nx" href="/learn/cv/0-1-matrix/">Trang tiếp: Matrix là phép biến đổi →</a>', en:'Cosine similarity only looks at the angle. L2 distance measures the gap between the two tips.<br><a class="nx" href="/learn/cv/0-1-matrix/">Next page: A matrix is a transformation →</a>'},
     key: {vi:'Hai vector cùng hướng có cosine = 1, dù dài ngắn khác nhau.', en:'Vectors with the same direction have cosine = 1, whatever their lengths.'},
     task: {text: {vi:`Kéo ${B} để cosine = 1 mà L2 vẫn lớn hơn 1.`, en:`Drag ${B} so that cosine = 1 while L2 stays above 1.`}, done: s => some(s) && cos(s) > .9999 && dist(s) > 1,
            ok: {vi:'Chuẩn, cùng hướng nhưng vẫn cách xa.', en:'Right, same direction but still far apart.'}},
     readout: (s, n) => `cos = ${n(cos(s))}<br>L2 = <span class="purple">${n(dist(s))}</span>`}
  ],
  free: {show: ['angle', 'lamp'], text: {vi:'Kéo cả hai vector, bật tắt từng lớp.', en:'Drag both vectors and switch the layers on or off.'},
    readout: (s, n) => `a·b = ${n(dot(s))}`,
    controls: [                                // layer = switch, key = slider, set = example button
      {layer:'sides', label: {vi:'Bên dương, bên âm', en:'Positive and negative sides'}}, {layer:'angle', label:'Angle'}, {layer:'lamp', label:'Projection'}, {layer:'gap', label:'L2 distance'},
      {set: {ax:3, ay:1, bx:-1, by:3}, label: {vi:'Ví dụ orthogonal', en:'Orthogonal example'}}]},

  draw(p, s, {step, free}) {
    const O = [0,0], a = [s.ax, s.ay], b = [s.bx, s.by], f = foot(s), L = lenA(s) || 1, u = [s.ax/L, s.ay/L], v = [-u[1], u[0]];
    p.layer('sides', () => { const R = 30, e = [v[0]*R, v[1]*R], half = k => p.poly([e, [-e[0], -e[1]], [u[0]*R*k-e[0], u[1]*R*k-e[1]], [u[0]*R*k+e[0], u[1]*R*k+e[1]]], null, k > 0 ? 'green' : 'red').setAttribute('fill-opacity', .13);
      half(1); half(-1); p.ray(O, v); p.text([u[0]*2.6-v[0]*1.5, u[1]*2.6-v[1]*1.5], 'a·b > 0'); p.text([-u[0]*1.9-v[0]*1.5, -u[1]*1.9-v[1]*1.5], 'a·b < 0') });
    p.layer('lamp', () => {                    // a lamp on b's side of a, its rays at right angles to a
      const side = s.bx*v[0]+s.by*v[1] < 0 ? -1 : 1, h = Math.max(Math.abs(s.bx*v[0]+s.by*v[1])+.95, 2.4), at = (x, y) => [u[0]*x+v[0]*y*side, u[1]*x+v[1]*y*side], x = dot(s)/L;
      const lo = Math.min(0, x)-.35, hi = Math.max(0, x)+.35; p.ray(O, a);
      p.poly([at(lo+.12, h), at(hi-.12, h), at(hi, 0), at(lo, 0)], null, 'beam').setAttribute('fill-opacity', .55);
      p.poly([O, b, f], null, 'ink').setAttribute('fill-opacity', .13);
      for (let i = 1; i <= 4; i++) { const q = lo+(hi-lo)*i/5; p.line(at(q, h-.2), at(q, .1), 'gold', {width:1.5, dash:true}) }
      p.line(at((lo+hi)/2, h), at((lo+hi)/2, h+.28), 'line', {width:12}); p.line(at(lo+.12, h), at(hi-.12, h), 'line', {width:20}); p.line(at(lo+.2, h-.08), at(hi-.2, h-.08), 'gold', {width:6});
      p.line(b, f, 'mute', {dash:true}) });
    p.layer('gap', () => { p.line(a, b, 'purple', {dash:true, width:4}); p.text([(a[0]+b[0])/2, (a[1]+b[1])/2], 'L2', {dx:24, dy:-12}) });
    const named = n => step === 0 && !free ? null : n;   // step 1 writes the coordinates into the label
    p.vector(O, a, 'blue', {label:named('a'), grip:true});
    p.vector(O, b, 'orange', {label:named('b'), grip:true});
    p.layer('coords', () => { const tag = (n, q) => p.text(q, `${n} (${p.num(q[0])}, ${p.num(q[1])})`, {dy:q[1] < 0 ? 32 : -32}); tag('a', a); tag('b', b) });
    p.layer('lamp', () => {                    // the name sits on the side away from b
      const side = s.bx*v[0]+s.by*v[1] < 0 ? -1 : 1, flat = Math.abs(v[0]); p.line(O, f, 'green', {width:9});
      p.text([f[0]/2, f[1]/2], 'projection', {dx:-v[0]*side*(36+flat*34), dy:v[1]*side*36}) });
    p.layer('angle', () => { if (isRight(s)) p.right(O, a, b); else if (some(s)) p.angle(O, a, b, p.num(angle(s), 0) + '°') });
    p.dot(O);
    p.handle('a', {at:a, color:'blue', name: {vi:'Đầu vector a', en:'Tip of vector a'}, move: (x, y) => ({ax:x, ay:y})});
    p.handle('b', {at:b, color:'orange', name: {vi:'Đầu vector b', en:'Tip of vector b'}, move: (x, y) => ({bx:x, by:y})});
  },
  values: s => ({dot: dot(s), angle: angle(s), cosine: cos(s), l2: dist(s)}),
  selfTest(ok) {
    ok('3·1 + 1·2', dot({ax:3, ay:1, bx:1, by:2}), 5);
    ok('orthogonal', angle({ax:3, ay:1, bx:-1, by:3}), 90);
    ok('projection', foot({ax:4, ay:0, bx:2, by:3})[0], 2);
    ok('cosine ignores length', cos({ax:2, ay:4, bx:1, by:2}), 1);
    ok('L2 does not', dist({ax:2, ay:4, bx:1, by:2}), Math.sqrt(5));
  }
});
