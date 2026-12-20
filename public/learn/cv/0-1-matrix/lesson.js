/* Lesson 0.1, page 2: a 2x2 matrix moves the whole plane. Columns, A times x, determinant, order of products. */
const mul = (s, x, y) => [s.a*x + s.b*y, s.c*x + s.d*y], det = s => s.a*s.d - s.b*s.c;
const C1 = '<b class="blue">cột 1</b>', C2 = '<b class="orange">cột 2</b>', C1e = '<b class="blue">column 1</b>', C2e = '<b class="orange">column 2</b>';
const F0 = [[0,0],[.4,0],[.4,.8],[.9,.8],[.9,1.1],[.4,1.1],[.4,1.5],[1.1,1.5],[1.1,1.9],[0,1.9]], F = F0.map(q => [q[0]*.8+.3, q[1]*.8+.3]);   // a letter F: shows turns and flips
const R = (q) => [-q[1], q[0]], S = (q, k) => [q[0]*k, q[1]];
const mat = (n, a, b, c, d) => `<span class="mt"><span>${n(a)}</span><span>${n(b)}</span><span>${n(c)}</span><span>${n(d)}</span></span>`;
const pn = (n, v) => v < -.004 ? `(${n(v)})` : n(v);
const sq = v => `<span class="mt"><span>${v[0]}</span><span>${v[1]}</span><span>${v[2]}</span><span>${v[3]}</span></span>`;

Fig.create({
  id: 'matrix', lesson: '0.1', title: {vi:'Matrix là phép biến đổi', en:'A matrix is a transformation'},
  state: {a:2, b:-1, c:1, d:1, vx:1, vy:2, k:2},
  view: {x:.4, y:1, w:8.4, h:7},
  steps: [
    {nav: {vi:'Hai cột', en:'Two columns'}, title: {vi:'Đọc matrix theo cột', en:'Read a matrix by its columns'}, show: ['warp', 'cols'], from: {a:1, b:0, c:0, d:1},
     text: {vi:`Matrix 2×2 có hai cột. ${C1} là chỗ vector <i>i</i> = (1, 0) bị đưa tới, ${C2} là chỗ <i>j</i> = (0, 1) bị đưa tới. Cả lưới ô vuông đi theo hai cột đó. Kéo đầu hai cột để xem lưới đổi.`,
            en:`A 2×2 matrix has two columns. ${C1e} is where the vector <i>i</i> = (1, 0) lands, ${C2e} is where <i>j</i> = (0, 1) lands. The whole grid follows those two columns. Drag the column tips and watch the grid.`},
     key: {vi:'Mỗi cột của A là ảnh của một trục. Biết hai cột là biết A làm gì với mọi điểm.', en:'Each column of A is the image of one axis. Know the two columns and you know what A does to every point.'},
     readout: (s, n) => `A = ${mat(n, s.a, s.b, s.c, s.d)}`},

    {nav: {vi:'Nhân với vector', en:'Times a vector'}, title: {vi:'Ax là đi theo các cột', en:'Ax walks along the columns'}, show: ['warp', 'cols', 'x'],
     text: {vi:`Với <i>x</i> = (x₁, x₂): Ax = x₁ · ${C1} + x₂ · ${C2}. Đi x₁ bước theo cột 1, rồi x₂ bước theo cột 2, điểm tới là <b class="green">Ax</b>. Kéo chấm tím <i>x</i>.`,
            en:`For <i>x</i> = (x₁, x₂): Ax = x₁ · ${C1e} + x₂ · ${C2e}. Walk x₁ steps along column 1, then x₂ steps along column 2. Where you stop is <b class="green">Ax</b>. Drag the purple dot <i>x</i>.`},
     key: {vi:'Ax là tổ hợp các cột của A, hệ số lấy từ x.', en:'Ax is a mix of the columns of A, with weights taken from x.'},
     task: {text: {vi:'Kéo <i>x</i> sao cho Ax = (3, 0).', en:'Drag <i>x</i> so that Ax = (3, 0).'}, done: s => Math.hypot(...mul(s, s.vx, s.vy).map((v, i) => v - [3,0][i])) < .06,
            ok: {vi:'Đúng: x = (1, −1), vì 1·(2, 1) − 1·(−1, 1) = (3, 0).', en:'Right: x = (1, −1), since 1·(2, 1) − 1·(−1, 1) = (3, 0).'}},
     readout: (s, n) => { const q = mul(s, s.vx, s.vy); return `${n(s.vx)}·<span class="blue">(${n(s.a)}, ${n(s.c)})</span> + ${n(s.vy)}·<span class="orange">(${n(s.b)}, ${n(s.d)})</span><br>= <span class="green">(${n(q[0])}, ${n(q[1])})</span>` }},

    {nav: {vi:'Determinant', en:'Determinant'}, title: {vi:'Ô vuông thành hình bình hành', en:'The square becomes a parallelogram'}, show: ['cols', 'area'], set: {a:2, b:-1, c:1, d:1},
     text: {vi:'Ô vuông đơn vị có diện tích 1. Sau khi qua A nó thành hình bình hành dựng trên hai cột. Diện tích mới bằng |det A|, với det A = a·d − b·c. det âm nghĩa là hình bị lật mặt.',
            en:'The unit square has area 1. After A it becomes the parallelogram built on the two columns. Its area is |det A|, where det A = a·d − b·c. A negative det means the shape was flipped over.'},
     key: {vi:'det A = 0 khi hai cột nằm trên một đường thẳng. Khi đó A ép cả mặt phẳng thành một đường và không có inverse (A singular).', en:'det A = 0 when the two columns lie on one line. Then A squashes the plane onto a line and has no inverse (A is singular).'},
     task: {text: {vi:'Kéo một cột cho tới khi det = 0.', en:'Drag a column until det = 0.'}, done: s => Math.abs(det(s)) < .03,
            ok: {vi:'Đúng, hình bình hành dẹp thành một đoạn thẳng.', en:'Right, the parallelogram is flat now.'}},
     readout: (s, n) => `det = ${pn(n, s.a)}·${pn(n, s.d)} − ${pn(n, s.b)}·${pn(n, s.c)} = <span class="${Math.abs(det(s)) < .03 ? 'red' : det(s) < 0 ? 'purple' : 'gold'}">${n(det(s))}</span>`},

    {nav: {vi:'Thứ tự nhân', en:'Order matters'}, title: {vi:'AB khác BA', en:'AB is not BA'}, show: ['order'], set: {k:2},
     text: {vi:'R xoay 90°, S kéo giãn ngang k lần. <b class="blue">R·S·x</b>: matrix đứng sát x làm trước, nên S giãn trước rồi R xoay. <b class="orange">S·R·x</b>: xoay trước rồi mới giãn. Hai chữ F ra khác nhau. Kéo chấm vàng để đổi k.<br><a class="nx" href="/learn/cv/0-1-eigen/">Trang tiếp: Eigenvector →</a>',
            en:'R turns by 90°, S stretches sideways k times. <b class="blue">R·S·x</b>: the matrix next to x acts first, so S stretches, then R turns. <b class="orange">S·R·x</b>: turn first, then stretch. The two Fs come out different. Drag the gold dot to change k.<br><a class="nx" href="/learn/cv/0-1-eigen/">Next page: Eigenvector →</a>'},
     key: {vi:'Nhân matrix không giao hoán: AB ≠ BA. Đọc từ phải sang trái, matrix gần x nhất làm trước.', en:'Matrix products do not commute: AB ≠ BA. Read right to left: the matrix next to x acts first.'},
     readout: (s, n) => `R·S = ${mat(n, 0, -1, s.k, 0)}<br>S·R = ${mat(n, 0, -s.k, 1, 0)}`}
  ],
  free: {show: ['warp', 'cols', 'x', 'area'], text: {vi:'Kéo hai cột và x, bật tắt từng lớp, thử các matrix mẫu.', en:'Drag both columns and x, switch layers, try the sample matrices.'},
    readout: (s, n) => `A = ${mat(n, s.a, s.b, s.c, s.d)}<br>det = ${n(det(s))}`,
    controls: [
      {layer:'warp', label:{vi:'Lưới bị biến đổi', en:'Transformed grid'}}, {layer:'x', label:'Ax'}, {layer:'area', label:'det'},
      {set:{a:1, b:0, c:0, d:1}, label:{vi:'Identity I', en:'Identity I'}}, {set:{a:0, b:-1, c:1, d:0}, label:{vi:'Xoay 90°', en:'Turn 90°'}},
      {set:{a:1, b:1, c:0, d:1}, label:'Shear'}, {set:{a:1, b:2, c:.5, d:1}, label:{vi:'Singular', en:'Singular'}}]},

  draw(p, s) {
    const O = [0,0], c1 = [s.a, s.c], c2 = [s.b, s.d];
    p.layer('warp', () => { for (let i = -6; i <= 6; i++) {
      p.line(mul(s, i, -6), mul(s, i, 6), 'blue', {width:1.4}).setAttribute('stroke-opacity', i ? .28 : .55);
      p.line(mul(s, -6, i), mul(s, 6, i), 'orange', {width:1.4}).setAttribute('stroke-opacity', i ? .28 : .55) } });
    p.layer('area', () => { p.poly([O, [1,0], [1,1], [0,1]], 'mute', 'f-blue').setAttribute('fill-opacity', .5);
      const e = p.poly([O, c1, [c1[0]+c2[0], c1[1]+c2[1]], c2], 'gold', 'f-yellow'); e.setAttribute('fill-opacity', .7);
      p.text([(c1[0]+c2[0])*.62, (c1[1]+c2[1])*.62], 'det = ' + p.num(det(s)), {dy:-6}); p.text([.5, .5], '1', {dy:0}) });
    p.layer('order', () => {
      const f0 = F, a = f0.map(q => R(S(q, s.k))), b = f0.map(q => S(R(q), s.k));
      p.poly(f0, 'mute', 'sub'); p.poly(a, 'blue', 'f-blue').setAttribute('fill-opacity', .8); p.poly(b, 'orange', 'f-orange').setAttribute('fill-opacity', .8);
      p.text([.74, 2.1], 'F', {}); p.text([-1.06, .3+1.1*s.k+.25], 'R·S·x'); p.text([-.3-.75*s.k, -.3], 'S·R·x');
      p.line([.5, -2], [2.2, -2], 'gold', {width:2, dash:true}); p.text([.5, -2], 'k = ' + p.num(s.k, 1), {dx:-40});
      p.handle('k', {at:[s.k, -2], color:'gold', name:{vi:'Hệ số giãn k', en:'Stretch factor k'}, move: x => ({k: Math.min(2.2, Math.max(.5, x))})}) });
    p.layer('cols', () => { p.vector(O, [1,0], 'mute', {width:2}); p.vector(O, [0,1], 'mute', {width:2}) });
    p.layer('x', () => { const q = mul(s, s.vx, s.vy), m = [s.a*s.vx, s.c*s.vx];
      p.line(O, m, 'blue', {dash:true, width:3}); p.line(m, q, 'orange', {dash:true, width:3}); p.vector(O, q, 'green', {label:'Ax'});
      p.vector(O, [s.vx, s.vy], 'purple', {grip:true, label:'x', width:2.5}) });
    p.layer('cols', () => { p.vector(O, c1, 'blue', {grip:true}); p.vector(O, c2, 'orange', {grip:true});
      p.handle('c1', {at:c1, color:'blue', name:{vi:'Đầu cột 1', en:'Tip of column 1'}, move:(x, y) => ({a:x, c:y})});
      p.handle('c2', {at:c2, color:'orange', name:{vi:'Đầu cột 2', en:'Tip of column 2'}, move:(x, y) => ({b:x, d:y})}) });
    p.layer('x', () => p.handle('x', {at:[s.vx, s.vy], color:'purple', name:{vi:'Vector x', en:'Vector x'}, move:(x, y) => ({vx:x, vy:y})}));
    p.dot(O);
  },
  values: s => ({det: det(s), Ax: mul(s, s.vx, s.vy)}),
  selfTest(ok) {
    const A = {a:2, b:-1, c:1, d:1};
    ok('Ax for x=(1,-1)', mul(A, 1, -1)[0], 3); ok('Ax y', mul(A, 1, -1)[1], 0);
    ok('det', det(A), 3); ok('singular', det({a:1, b:2, c:.5, d:1}), 0);
    ok('RS != SR', R(S([1,0], 2))[1], 2); ok('SR', S(R([1,0]), 2)[1], 1);
  }
});
