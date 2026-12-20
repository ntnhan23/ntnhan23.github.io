/* Lesson 0.1, page 3: eigenvectors. Directions that A only stretches. */
const r = 1.2, rad = t => t*Math.PI/180;
const mul = (s, q) => [s.a*q[0] + s.b*q[1], s.c*q[0] + s.d*q[1]], X = s => [r*Math.cos(rad(s.t)), r*Math.sin(rad(s.t))];
const sinT = (u, v) => (u[0]*v[1] - u[1]*v[0]) / ((Math.hypot(...u)*Math.hypot(...v)) || 1);
const along = s => { const x = X(s), y = mul(s, x); return Math.abs(sinT(x, y)) < .012 };
function eig(s){                                   // real eigenvalues and unit eigenvectors, [] if none
  const tr = s.a + s.d, de = s.a*s.d - s.b*s.c, D = tr*tr/4 - de; if (D < -1e-9) return [];
  const q = Math.sqrt(Math.max(0, D)), ls = q < 1e-6 ? [tr/2] : [tr/2 + q, tr/2 - q];
  return ls.map(l => { let v = Math.abs(s.b) > 1e-6 ? [s.b, l - s.a] : Math.abs(s.c) > 1e-6 ? [l - s.d, s.c] : (Math.abs(l - s.a) < 1e-6 ? [1, 0] : [0, 1]);
    const n = Math.hypot(...v) || 1; return {l, v:[v[0]/n, v[1]/n]} }) }
const mat = (n, s) => `<span class="mt"><span>${n(s.a)}</span><span>${n(s.b)}</span><span>${n(s.c)}</span><span>${n(s.d)}</span></span>`;
const XB = '<b class="purple">x</b>', AX = '<b class="green">Ax</b>';

Fig.create({
  id: 'eigen', lesson: '0.1', title: 'Eigenvector',
  state: {a:2, b:1, c:1, d:2, t:0},
  view: {x:0, y:0, w:8.2, h:7.6},
  steps: [
    {nav: {vi:'Ax đổi hướng', en:'Ax turns'}, title: {vi:'Thường thì Ax chỉ hướng khác', en:'Usually Ax points somewhere else'}, show: ['x', 'circle'], from: {t:-40},
     text: {vi:`A = [2 1; 1 2]. Kéo ${XB} quanh vòng tròn và nhìn ${AX}. Với hầu hết hướng, ${AX} vừa dài ra vừa bị xoay đi so với ${XB}.`,
            en:`A = [2 1; 1 2]. Drag ${XB} around the circle and watch ${AX}. For most directions ${AX} gets longer and also turns away from ${XB}.`},
     key: {vi:'Một matrix thường vừa kéo giãn vừa xoay vector.', en:'A matrix usually both stretches and turns a vector.'},
     readout: (s, n) => { const x = X(s), y = mul(s, x), g = Math.asin(Math.max(-1, Math.min(1, sinT(x, y))))*180/Math.PI; return `x = <span class="purple">(${n(x[0])}, ${n(x[1])})</span><br>Ax = <span class="green">(${n(y[0])}, ${n(y[1])})</span><br>${{vi:'lệch', en:'turned'}[document.documentElement.lang] || 'lệch'} ${n(Math.abs(g), 0)}°` }},

    {nav: {vi:'Tìm hướng', en:'Find it'}, title: {vi:'Hướng mà A không xoay', en:'A direction A does not turn'}, show: ['x', 'circle'],
     text: {vi:`Có vài hướng đặc biệt: ở đó ${AX} nằm đúng trên đường thẳng của ${XB}, chỉ dài hơn hoặc ngắn hơn. Đó là <b>eigenvector</b>.`,
            en:`There are a few special directions where ${AX} lies on the same line as ${XB}, only longer or shorter. Those are the <b>eigenvectors</b>.`},
     key: {vi:'Eigenvector của A: vector khác 0 mà A không đổi phương.', en:'An eigenvector of A is a non-zero vector whose direction A keeps.'},
     task: {text: {vi:`Kéo ${XB} tới khi ${AX} cùng phương với nó.`, en:`Drag ${XB} until ${AX} lies on its line.`}, done: along,
            ok: {vi:'Tìm được rồi. Thử tìm cả hướng thứ hai nữa.', en:'Found one. Try to find the second direction too.'}},
     readout: (s, n) => { const x = X(s), y = mul(s, x); return `Ax = <span class="green">(${n(y[0])}, ${n(y[1])})</span><br>|Ax| / |x| = ${n(Math.hypot(...y)/r)}` }},

    {nav: {vi:'Eigenvalue', en:'Eigenvalue'}, title: {vi:'Ax = λx', en:'Ax = λx'}, show: ['x', 'eig'], set: {t:45},
     text: {vi:'Trên đường eigenvector, A chỉ nhân độ dài lên λ lần: Ax = λx. Số λ gọi là <b>eigenvalue</b>. Ở đây λ₁ = 3 theo hướng (1, 1) và λ₂ = 1 theo hướng (1, −1). λ âm thì vector bị lật ngược.',
            en:'On an eigenvector line, A only multiplies the length by λ: Ax = λx. The number λ is the <b>eigenvalue</b>. Here λ₁ = 3 along (1, 1) and λ₂ = 1 along (1, −1). A negative λ flips the vector around.'},
     key: {vi:'Ax = λx. Eigenvector cho hướng, eigenvalue cho hệ số giãn.', en:'Ax = λx. The eigenvector gives the direction, the eigenvalue the stretch.'},
     readout: (s, n) => eig(s).map((e, i) => `λ${i ? '₂' : '₁'} = ${n(e.l)}, v = (${n(e.v[0])}, ${n(e.v[1])})`).join('<br>')},

    {nav: {vi:'Ellipse', en:'Ellipse'}, title: {vi:'Vòng tròn thành ellipse', en:'A circle becomes an ellipse'}, show: ['circle', 'ellipse', 'eig', 'x'], set: {t:100},
     text: {vi:`Cho ${XB} chạy hết vòng tròn, ${AX} vẽ ra một ellipse màu vàng. Với matrix đối xứng (b = c), hai trục của ellipse nằm đúng trên hai eigenvector, và nửa trục dài gấp λ lần bán kính.`,
            en:`Let ${XB} run all the way round. ${AX} draws the gold ellipse. For a symmetric matrix (b = c) the axes of the ellipse lie exactly on the two eigenvectors, and each half axis is λ times the radius.`},
     key: {vi:'Matrix đối xứng: eigenvector vuông góc nhau và là trục của ellipse.', en:'Symmetric matrix: the eigenvectors are orthogonal and are the axes of the ellipse.'},
     readout: (s, n) => `r = ${n(r)}<br>3·r = ${n(3*r)}, 1·r = ${n(r)}`},

    {nav: {vi:'Tính tay', en:'By hand'}, title: {vi:'Giải det(A − λI) = 0', en:'Solve det(A − λI) = 0'}, show: ['eig'], set: {t:45},
     text: {vi:'Ax = λx nghĩa là (A − λI)x = 0 có nghiệm x ≠ 0, nên det(A − λI) = 0.<br>(2 − λ)² − 1 = 0 ⇒ λ² − 4λ + 3 = 0 ⇒ λ = 3 hoặc 1.<br>Với λ = 3: (A − 3I)x = 0 ⇒ −x₁ + x₂ = 0 ⇒ x = (1, 1).<br><a class="nx" href="/learn/cv/0-1-least-squares/">Trang tiếp: Least squares →</a>',
            en:'Ax = λx means (A − λI)x = 0 has a solution x ≠ 0, so det(A − λI) = 0.<br>(2 − λ)² − 1 = 0 ⇒ λ² − 4λ + 3 = 0 ⇒ λ = 3 or 1.<br>For λ = 3: (A − 3I)x = 0 ⇒ −x₁ + x₂ = 0 ⇒ x = (1, 1).<br><a class="nx" href="/learn/cv/0-1-least-squares/">Next page: Least squares →</a>'},
     key: {vi:'Kiểm tra nhanh: λ₁ + λ₂ = trace = a + d, λ₁·λ₂ = det.', en:'Quick check: λ₁ + λ₂ = trace = a + d, λ₁·λ₂ = det.'},
     readout: (s, n) => `trace = ${n(s.a + s.d)} = 3 + 1<br>det = ${n(s.a*s.d - s.b*s.c)} = 3 · 1`}
  ],
  free: {show: ['circle', 'ellipse', 'eig', 'x', 'cols'], text: {vi:'Kéo hai cột của A (chấm xanh, cam) và x. Có matrix không có eigenvector thật nào, thử nút Xoay 90°.', en:'Drag the two columns of A (blue and orange dots) and x. Some matrices have no real eigenvector: try Turn 90°.'},
    readout: (s, n) => { const E = eig(s); return `A = ${mat(n, s)}<br>` + (E.length ? E.map((e, i) => `λ${i ? '₂' : '₁'} = ${n(e.l)}`).join(', ') : {vi:'không có λ thật', en:'no real λ'}[document.documentElement.lang] || 'không có λ thật') },
    controls: [
      {layer:'ellipse', label:'Ellipse'}, {layer:'eig', label:'Eigenvector'},
      {set:{a:2, b:1, c:1, d:2}, label:'[2 1; 1 2]'}, {set:{a:3, b:0, c:0, d:1}, label:'[3 0; 0 1]'},
      {set:{a:0, b:-1, c:1, d:0}, label:{vi:'Xoay 90°', en:'Turn 90°'}}, {set:{a:1, b:1, c:0, d:1}, label:'Shear'}, {set:{a:1, b:2, c:2, d:1}, label:'[1 2; 2 1]'}]},

  draw(p, s) {
    const O = [0,0], x = X(s), y = mul(s, x), E = eig(s);
    p.layer('circle', () => { const pts = []; for (let i = 0; i < 72; i++) pts.push([r*Math.cos(i*Math.PI/36), r*Math.sin(i*Math.PI/36)]);
      const e = p.poly(pts, 'mute', null); e.setAttribute('stroke-dasharray', '4 6'); e.setAttribute('fill', 'none') });
    p.layer('ellipse', () => { const pts = []; for (let i = 0; i < 96; i++) pts.push(mul(s, [r*Math.cos(i*Math.PI/48), r*Math.sin(i*Math.PI/48)]));
      const e = p.poly(pts, 'gold', 'f-yellow'); e.setAttribute('fill-opacity', .35) });
    p.layer('eig', () => E.forEach((e, i) => { p.ray(O, e.v, i ? 'teal' : 'green', {width:2.5});
      const at = [-e.v[0]*2.7, -e.v[1]*2.7]; p.text(at, 'λ = ' + p.num(e.l), {dy:-16}) }));
    p.layer('cols', () => { p.vector(O, [s.a, s.c], 'blue', {grip:true, width:2}); p.vector(O, [s.b, s.d], 'orange', {grip:true, width:2});
      p.handle('c1', {at:[s.a, s.c], color:'blue', name:{vi:'Cột 1 của A', en:'Column 1 of A'}, move:(u, v) => ({a:u, c:v})});
      p.handle('c2', {at:[s.b, s.d], color:'orange', name:{vi:'Cột 2 của A', en:'Column 2 of A'}, move:(u, v) => ({b:u, d:v})}) });
    p.layer('x', () => { const ok = along(s); p.vector(O, y, ok ? 'green' : 'green', {label:'Ax', width:ok ? 5 : 3.5});
      if (ok) p.ray(O, x, 'green', {width:1.5});
      p.vector(O, x, 'purple', {grip:true, label:'x'});
      p.handle('x', {at:x, color:'purple', snap:.01, name:{vi:'Vector x', en:'Vector x'}, move:(u, v) => ({t: Math.atan2(v, u)*180/Math.PI})}) });
    p.dot(O);
  },
  values: s => ({eig: eig(s)}),
  selfTest(ok) {
    const A = {a:2, b:1, c:1, d:2}, E = eig(A);
    ok('lambda1', E[0].l, 3); ok('lambda2', E[1].l, 1); ok('v1 along (1,1)', E[0].v[0] - E[0].v[1], 0);
    ok('rotation has none', eig({a:0, b:-1, c:1, d:0}).length, 0); ok('shear has one', eig({a:1, b:1, c:0, d:1}).length, 1);
    ok('45 deg is an eigen direction', along({...A, t:45}));
  }
});
