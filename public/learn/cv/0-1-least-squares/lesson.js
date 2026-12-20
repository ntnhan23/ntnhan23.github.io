/* Lesson 0.1, page 4: least squares line fit, residuals as squares, the closed form, an outlier. */
const P = [[0,1],[1,1],[2,3],[3,3],[4,5]], OUT = [1,7];
const pts = s => s.out > .5 ? [...P, OUT] : P;
const res = (s, q) => q[1] - (s.m*q[0] + s.b), sse = s => pts(s).reduce((a, q) => a + res(s, q)**2, 0);
function fit(Q){ const n = Q.length, mx = Q.reduce((a, q) => a + q[0], 0)/n, my = Q.reduce((a, q) => a + q[1], 0)/n;
  const sxy = Q.reduce((a, q) => a + (q[0]-mx)*(q[1]-my), 0), sxx = Q.reduce((a, q) => a + (q[0]-mx)**2, 0), m = sxy/sxx; return {m, b: my - m*mx, mx, my, sxy, sxx} }
const F5 = fit(P), F6 = fit([...P, OUT]);
const L = '<b class="blue">y = mx + b</b>';

Fig.create({
  id: 'least-squares', lesson: '0.1', title: 'Least squares',
  state: {m:.3, b:2, out:0},
  view: {x:2, y:3.6, w:7.4, h:8.8},
  steps: [
    {nav: {vi:'Residual', en:'Residual'}, title: {vi:'Điểm cách đường bao xa', en:'How far each point is from the line'}, show: ['res'], from: {m:0, b:3},
     text: {vi:`Ta muốn một đường ${L} đi gần 5 điểm nhất. <b>Residual</b> của một điểm là khoảng cách theo chiều dọc từ điểm tới đường: r = y − (mx + b). Kéo hai chấm xanh trên đường.`,
            en:`We want a line ${L} that passes as close as possible to the 5 points. The <b>residual</b> of a point is the vertical gap from the point to the line: r = y − (mx + b). Drag the two blue dots on the line.`},
     key: {vi:'Residual dương: điểm nằm trên đường. Âm: nằm dưới.', en:'Positive residual: the point is above the line. Negative: below.'},
     readout: (s, n) => 'r = ' + P.map(q => n(res(s, q), 1)).join(', ')},

    {nav: {vi:'Bình phương', en:'Squares'}, title: {vi:'Cộng diện tích các ô vuông', en:'Add up the squares'}, show: ['res', 'sq'],
     text: {vi:'Least squares bình phương từng residual rồi cộng lại. Mỗi residual vẽ thành một ô vuông cạnh |r|, diện tích r². Bình phương làm số âm thành dương và phạt rất nặng residual lớn.',
            en:'Least squares squares each residual and adds them up. Each residual is drawn as a square with side |r| and area r². Squaring turns negatives positive and punishes big residuals hard.'},
     key: {vi:'Least squares chọn m, b để tổng Σr² nhỏ nhất.', en:'Least squares picks m and b that make the total Σr² as small as possible.'},
     task: {text: {vi:'Kéo đường cho tới khi Σr² < 1.25.', en:'Move the line until Σr² < 1.25.'}, done: s => sse(s) < 1.25,
            ok: {vi:'Rất gần rồi. Nhỏ nhất là 1.2, tại m = 1, b = 0.6.', en:'Very close. The minimum is 1.2, at m = 1, b = 0.6.'}},
     readout: (s, n) => `m = ${n(s.m)}, b = ${n(s.b)}<br>Σr² = <span class="gold">${n(sse(s))}</span>`},

    {nav: {vi:'Công thức', en:'Formula'}, title: {vi:'Tính thẳng ra m và b', en:'Compute m and b directly'}, show: ['res', 'mean'], set: {m:F5.m, b:F5.b},
     text: {vi:'Không cần dò. Lấy trung bình x̄ = 2, ȳ = 2.6, rồi<br>m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² = 10 / 10 = 1<br>b = ȳ − m·x̄ = 2.6 − 2 = 0.6<br>Dạng matrix: đặt mỗi hàng của A là (x, 1), giải AᵀA·w = Aᵀy với w = (m, b).',
            en:'No need to search. Take the means x̄ = 2, ȳ = 2.6, then<br>m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)² = 10 / 10 = 1<br>b = ȳ − m·x̄ = 2.6 − 2 = 0.6<br>In matrix form: each row of A is (x, 1); solve AᵀA·w = Aᵀy with w = (m, b).'},
     key: {vi:'Đường least squares luôn đi qua điểm trung bình (x̄, ȳ).', en:'The least squares line always passes through the mean point (x̄, ȳ).'},
     readout: (s, n) => `y = ${n(s.m)}x + ${n(s.b)}<br>Σr² = ${n(sse(s))}`},

    {nav: 'Outlier', title: {vi:'Một điểm sai kéo lệch cả đường', en:'One bad point drags the whole line'}, show: ['res', 'sq', 'out', 'old'], set: {out:1, m:F6.m, b:F6.b},
     text: {vi:'Thêm một điểm sai hẳn (1, 7), gọi là <b>outlier</b>. Ô vuông của nó rất to, nên để giảm tổng, đường bị kéo lệch về phía nó. Đường cũ (nét đứt) khớp 5 điểm kia tốt hơn nhiều.<br><a class="nx" href="/blog/2026-12-20-cv-0-1-vectors-matrices">Đọc tiếp bài 0.1 và làm bài tập →</a>',
            en:'Add one point that is plainly wrong, (1, 7), called an <b>outlier</b>. Its square is huge, so to shrink the total the line tilts towards it. The old dashed line fits the other 5 points much better.<br><a class="nx" href="/blog/2026-12-20-cv-0-1-vectors-matrices-en">Read the rest of 0.1 and do the exercises →</a>'},
     key: {vi:'Least squares rất nhạy với outlier vì residual bị bình phương. Phần sau của khoá học có cách chống lại.', en:'Least squares is very sensitive to outliers because residuals are squared. A later part of the course shows how to resist them.'},
     readout: (s, n) => `y = ${n(s.m)}x + ${n(s.b)}<br>Σr² = ${n(sse(s))}`}
  ],
  free: {show: ['res', 'sq', 'mean'], set: {out:0}, text: {vi:'Kéo đường tự do. Bật outlier để xem đường tốt nhất đổi ra sao.', en:'Move the line freely. Switch the outlier on to see how the best line changes.'},
    readout: (s, n) => `m = ${n(s.m)}, b = ${n(s.b)}<br>Σr² = ${n(sse(s))}`,
    controls: [{layer:'sq', label:{vi:'Ô vuông r²', en:'Squares r²'}}, {layer:'mean', label:'(x̄, ȳ)'},
      {set:{m:F5.m, b:F5.b, out:0}, label:{vi:'Đường tốt nhất', en:'Best line'}}, {set:{out:1}, label:{vi:'Thêm outlier', en:'Add the outlier'}}, {set:{out:0}, label:{vi:'Bỏ outlier', en:'Remove the outlier'}}]},

  draw(p, s) {
    const y = x => s.m*x + s.b, Q = pts(s);
    p.layer('old', () => p.line([-2, F5.m*-2 + F5.b], [6, F5.m*6 + F5.b], 'mute', {dash:true, width:2.5}));
    p.layer('sq', () => Q.forEach(q => { const r = res(s, q), a = Math.abs(r), top = Math.max(q[1], y(q[0]));
      const e = p.poly([[q[0], top], [q[0] + a, top], [q[0] + a, top - a], [q[0], top - a]], 'gold', 'f-yellow'); e.setAttribute('fill-opacity', .55) }));
    p.layer('res', () => Q.forEach(q => p.line(q, [q[0], y(q[0])], res(s, q) >= 0 ? 'green' : 'red', {width:3})));
    p.line([-2, y(-2)], [6, y(6)], 'blue', {width:3.5});
    p.layer('mean', () => { const f = s.out > .5 ? F6 : F5; p.dot([f.mx, f.my], 'purple', 7); p.text([f.mx, f.my], '(x̄, ȳ)', {dx:-38, dy:-14}) });
    P.forEach(q => p.dot(q, 'ink', 6));
    p.layer('out', () => { p.dot(OUT, 'red', 7); p.text(OUT, 'outlier', {dx:44}) });
    p.handle('h0', {at:[0, y(0)], color:'blue', snap:.05, name:{vi:'Chấm trên đường tại x = 0', en:'Line dot at x = 0'}, move:(u, v) => ({m: (s.m*4 + s.b - v)/4, b: v})});
    p.handle('h4', {at:[4, y(4)], color:'blue', snap:.05, name:{vi:'Chấm trên đường tại x = 4', en:'Line dot at x = 4'}, move:(u, v) => ({m: (v - s.b)/4})});
  },
  values: s => ({sse: sse(s), m: s.m, b: s.b}),
  selfTest(ok) {
    ok('m', F5.m, 1); ok('b', F5.b, .6); ok('min sse', sse({m:1, b:.6, out:0}), 1.2);
    ok('outlier pulls b up', F6.b > F5.b); ok('line through mean', F5.m*F5.mx + F5.b, F5.my);
  }
});
