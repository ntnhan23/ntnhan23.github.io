/* Lesson 0.5, page 2: a 3x3 kernel sliding over a small greyscale image. Products, blur, vertical change, sharpen, output size. */
const IMG = [
  [0,0,0,0,0,0],
  [0,9,9,9,0,0],
  [0,9,9,9,0,0],
  [0,9,9,9,0,0],
  [0,0,0,0,0,0],
  [0,0,0,0,0,0]], N = 6;
const K = [
  {w:[[1,1,1],[1,1,1],[1,1,1]], d:9, name:{vi:'Làm mờ (box)', en:'Blur (box)'}, lab:'⅑'},
  {w:[[-1,0,1],[-1,0,1],[-1,0,1]], d:1, name:{vi:'Đổi theo chiều ngang', en:'Left-right change'}},
  {w:[[0,-1,0],[-1,5,-1],[0,-1,0]], d:1, name:{vi:'Làm nét', en:'Sharpen'}}];
const OX = 7.6;                                        // where the output grid starts
const kern = s => K[Math.round(s.k)], padOn = s => s.pad > .5, P = s => padOn(s) ? 1 : 0;
const px = (s, r, c) => r >= 0 && r < N && c >= 0 && c < N ? IMG[r][c] : 0;
const out = (s, r, c) => { const k = kern(s); let g = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) g += k.w[i+1][j+1]*px(s, r+i, c+j); return g/k.d };
const M = s => N - 3 + 2*P(s) + 1;                     // output size (stride 1)
const lo = s => 1 - P(s), hi = s => N - 2 + P(s);
const cell = (s, q) => Math.max(lo(s), Math.min(hi(s), Math.round(q)));
const rc = s => [cell(s, s.r), cell(s, s.c)];
const fr = v => String(Math.round(v*10)/10).replace('-', '−');
const grey = v => { const g = Math.round(28 + Math.max(0, Math.min(9, v))/9*222); return `rgb(${g},${g},${g})` };

Fig.create({
  id: 'conv-2d', lesson: '0.5', title: {vi:'Convolution trên ảnh', en:'Convolution on an image'},
  state: {r:1, c:1, k:0, pad:0},
  view: {x:6.6, y:3.1, w:13.6, h:8.6, grid:false},
  steps: [
    {nav: {vi:'Kernel 3×3', en:'3×3 kernel'}, title: {vi:'Đặt kernel lên ảnh', en:'Lay the kernel on the image'}, show: ['win'], from: {r:3, c:3},
     text: {vi:'Bên trái là một ảnh xám 6×6 (số là độ sáng, 0 đen, 9 trắng) có một hình vuông sáng. Kernel 3×3 làm mờ có 9 trọng số đều bằng ⅑. Pixel output = tổng 9 pixel dưới khung, mỗi cái nhân ⅑. Kéo chấm vàng để dời khung.',
            en:'On the left is a 6×6 grey image (numbers are brightness, 0 black, 9 white) with a bright square. The 3×3 blur kernel has 9 weights, all ⅑. An output pixel = the 9 pixels under the frame, each times ⅑, added up. Drag the gold dot to move the frame.'},
     key: {vi:'2D cũng như 1D: nhân từng ô với trọng số rồi cộng, chỉ là cửa sổ giờ là ô vuông.', en:'2D works like 1D: multiply each pixel by its weight and add. The window is just a square now.'},
     task: {text: {vi:'Dời khung tới chỗ output đúng bằng 9.', en:'Move the frame to where the output is exactly 9.'}, done: s => Math.abs(out(s, ...rc(s)) - 9) < .01,
            ok: {vi:'Đúng: cả 9 ô đều là 9, trung bình vẫn là 9.', en:'Right: all 9 pixels are 9, so the average is 9.'}},
     readout: (s, n) => { const [r, c] = rc(s), v = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) v.push(px(s, r+i, c+j)); return `(${v.join('+')}) / 9<br>= <span class="orange">${fr(out(s, r, c))}</span>` }},

    {nav: {vi:'Làm mờ', en:'Blur'}, title: {vi:'Cả ảnh output', en:'The whole output image'}, show: ['win', 'all'], set: {r:1, c:3},
     text: {vi:'Dời khung qua mọi vị trí, ta được ảnh output 4×4 bên phải. Hình vuông sáng có mép nhoè ra: chỗ nào khung chỉ phủ một phần hình vuông thì ra xám vừa.',
            en:'Move the frame through every position and you get the 4×4 output image on the right. The bright square gets soft edges: wherever the frame only partly covers it, the result is a middle grey.'},
     key: {vi:'Mỗi vị trí của khung cho đúng một pixel output.', en:'Each position of the frame gives exactly one output pixel.'},
     readout: (s, n) => { const [r, c] = rc(s); return `${n(r)}, ${n(c)} → <span class="orange">${fr(out(s, r, c))}</span>` }},

    {nav: {vi:'Đổi ngang', en:'Left-right'}, title: {vi:'Kernel bắt chỗ đổi độ sáng', en:'A kernel that catches changes'}, show: ['win', 'all', 'w'], set: {k:1, r:2, c:1},
     text: {vi:'Kernel mới: cột trái −1, cột giữa 0, cột phải +1. Nó lấy bên phải trừ bên trái. Vùng phẳng cho 0, mép trái của hình vuông (tối sang sáng) cho số dương lớn (xanh), mép phải cho số âm (đỏ). Đây là bản 2D của [−1 0 1] ở trang trước.',
            en:'New kernel: left column −1, middle 0, right column +1. It takes the right side minus the left side. Flat areas give 0, the left border of the square (dark to bright) gives a big positive number (blue), the right border a negative one (red). This is the 2D version of [−1 0 1] from the previous page.'},
     key: {vi:'Tổng trọng số bằng 0 thì vùng phẳng ra 0, chỉ chỗ thay đổi mới có giá trị.', en:'Weights that sum to 0 give 0 on flat areas; only changes get a value.'},
     readout: (s, n) => { const [r, c] = rc(s), R = [-1,0,1].map(i => px(s, r+i, c+1)), L = [-1,0,1].map(i => px(s, r+i, c-1)); return `(${R.join('+')}) − (${L.join('+')})<br>= <span class="${out(s, r, c) > 0 ? 'blue' : out(s, r, c) < 0 ? 'red' : ''}">${fr(out(s, r, c))}</span>` }},

    {nav: {vi:'Làm nét', en:'Sharpen'}, title: {vi:'Kernel làm nét', en:'A sharpening kernel'}, show: ['win', 'all', 'w'], set: {k:2, r:1, c:1},
     text: {vi:'Giữa 5, bốn ô cạnh −1, tổng bằng 1. Vùng phẳng giữ nguyên độ sáng, còn ở mép thì độ chênh bị phóng to: góc hình vuông lên tới 27, ô tối ngay cạnh xuống −9. Ảnh thật sẽ cắt về khoảng 0 đến 9 khi hiển thị.',
            en:'Centre 5, the four side pixels −1, total 1. Flat areas keep their brightness, while borders get exaggerated: the corner of the square goes up to 27 and the dark pixel next to it drops to −9. A real image is clipped back to the 0 to 9 range for display.'},
     key: {vi:'Tổng trọng số bằng 1: giữ độ sáng chung. Trọng số âm xung quanh làm mép gắt hơn.', en:'Weights summing to 1 keep the overall brightness. Negative weights around the centre make edges crisper.'},
     readout: (s, n) => { const [r, c] = rc(s); return `5·${px(s, r, c)} − (${px(s, r-1, c)}+${px(s, r+1, c)}+${px(s, r, c-1)}+${px(s, r, c+1)})<br>= <span class="orange">${fr(out(s, r, c))}</span>` }},

    {nav: {vi:'Kích thước', en:'Output size'}, title: {vi:'Output to bao nhiêu?', en:'How big is the output?'}, show: ['win', 'all', 'pad'], set: {k:0, pad:1, r:0, c:0},
     text: {vi:'Không pad, khung 3×3 chỉ đặt được 4×4 chỗ trong ảnh 6×6. Thêm viền 0 (padding P = 1) thì khung đặt được cả ở mép và output giữ 6×6. Công thức chung với kernel K, padding P, bước nhảy (stride) S:<br>output = (N − K + 2P) / S + 1<br><a class="nx" href="/blog/2026-12-20-cv-0-5-digital-images-convolution">Đọc tiếp bài 0.5 và làm bài tập →</a>',
            en:'Without padding a 3×3 frame fits in only 4×4 places on a 6×6 image. Add a border of zeros (padding P = 1) and the frame fits at the edges too, so the output stays 6×6. The general rule for kernel K, padding P and stride S:<br>output = (N − K + 2P) / S + 1<br><a class="nx" href="/blog/2026-12-20-cv-0-5-digital-images-convolution-en">Read the rest of 0.5 and do the exercises →</a>'},
     key: {vi:'N = 6, K = 3: P = 0 cho 4×4, P = 1 cho 6×6. Stride 2 thì khung nhảy 2 ô một lần, output nhỏ đi một nửa.', en:'N = 6, K = 3: P = 0 gives 4×4, P = 1 gives 6×6. With stride 2 the frame jumps 2 pixels at a time and the output shrinks by half.'},
     readout: (s, n) => `(6 − 3 + 2·${P(s)}) / 1 + 1 = <span class="orange">${M(s)}</span>`}
  ],
  free: {show: ['win', 'all', 'w'], text: {vi:'Dời khung, đổi kernel, bật tắt padding.', en:'Move the frame, change the kernel, switch padding on or off.'},
    readout: (s, n) => { const [r, c] = rc(s); return `${fr(out(s, r, c))}` },
    controls: [{layer:'pad', label:'Padding P = 1'}, {layer:'w', label:{vi:'Trọng số', en:'Weights'}},
      {set:{k:0}, label:{vi:'Làm mờ', en:'Blur'}}, {set:{k:1}, label:{vi:'Đổi ngang', en:'Left-right'}}, {set:{k:2}, label:{vi:'Làm nét', en:'Sharpen'}}]},

  draw(p, s, {free, step}) {
    const u = p.unit, [r0, c0] = rc(s), k = kern(s), padA = padOn(s);
    const at = (r, c, ox = 0) => [ox + c, N - 1 - r];   // row r, column c -> maths point of the cell centre
    const box = (q, fill, stroke, o = {}) => p.el('rect', {x:p.X(q[0] - .5), y:p.Y(q[1] + .5), width:u, height:u, fill, stroke, 'stroke-width':o.w || 1.2, 'stroke-dasharray':o.dash ? '4 4' : null});
    const label = (q, str, light) => { const e = p.text(q, str, {}); e.style.fill = light ? '#1B2233' : '#F4F1EA'; e.style.stroke = 'none'; e.style.font = `500 ${Math.min(17, u*.36)}px 'JetBrains Mono', monospace`; return e };
    p.layer('pad', () => { for (let r = -1; r <= N; r++) for (let c = -1; c <= N; c++) if (r < 0 || c < 0 || r >= N || c >= N) { box(at(r, c), 'none', 'var(--mute)', {dash:true}); { const e = p.text(at(r, c), '0', {}); e.style.fill = 'var(--mute)'; e.style.stroke = 'none'; e.style.font = "500 15px 'JetBrains Mono', monospace" } } });
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { box(at(r, c), grey(IMG[r][c]), 'var(--hair)'); label(at(r, c), String(IMG[r][c]), IMG[r][c] > 4) }
    p.text([2.5, N + .85], {vi:'ảnh vào', en:'input'}[document.documentElement.lang] || 'ảnh vào', {});
    /* output grid: its cell (r, c) sits under the frame position (r, c) */
    const lo0 = lo(s), m = M(s);
    p.text([OX + (m - 1)/2, N + .85], 'output ' + m + '×' + m, {});
      const outCell = (r, c) => { const q = at(r - lo0, c - lo0, OX), g = out(s, r, c), on = r === r0 && c === c0, gray = Math.round(s.k) !== 1;
      const fill = gray ? grey(g) : g > 0 ? `rgba(65,112,159,${Math.min(1, g/27)})` : g < 0 ? `rgba(181,71,58,${Math.min(1, -g/27)})` : 'var(--paper)';
      box(q, fill, on ? 'var(--orange)' : 'var(--hair)', {w: on ? 3.5 : 1.2}); label(q, fr(g), gray ? g > 4 : Math.abs(g) < 14) };
    for (let r = lo0; r <= hi(s); r++) for (let c = lo0; c <= hi(s); c++) box(at(r - lo0, c - lo0, OX), 'none', 'var(--hair)');
    p.layer('all', () => { for (let r = lo0; r <= hi(s); r++) for (let c = lo0; c <= hi(s); c++) if (r !== r0 || c !== c0) outCell(r, c) });
    outCell(r0, c0);
    p.layer('win', () => {
      const q = at(r0, c0); p.el('rect', {x:p.X(q[0] - 1.5), y:p.Y(q[1] + 1.5), width:3*u, height:3*u, fill:'var(--beam)', 'fill-opacity':.25, stroke:'var(--gold)', 'stroke-width':4, rx:6});
      p.layer('w', () => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const e = p.text([q[0] + j + .3, q[1] - i + .32], k.d === 9 ? '⅑' : String(k.w[i+1][j+1]).replace('-', '−'), {}); e.style.fill = 'var(--gold)'; e.style.stroke = 'none'; e.style.font = "700 12px 'JetBrains Mono', monospace" } });
      const o = at(r0 - lo0, c0 - lo0, OX); p.line([q[0] + 1.5, q[1]], [o[0] - .5, o[1]], 'orange', {dash:true, width:2});
      p.handle('w', {at:[q[0] + 1.5, q[1] + 1.5], color:'gold', snap:1, name:{vi:'Khung kernel', en:'Kernel frame'}, move:(x, y) => ({c: x - 1.5, r: N - 1 - (y - 1.5)})}) });
  },
  values: s => ({out: out(s, ...rc(s)), size: M(s)}),
  selfTest(ok) {
    const s = {r:2, c:2, k:0, pad:0};
    ok('box centre of square', out(s, 2, 2), 9); ok('box corner', out(s, 1, 1), 4); ok('left border', out({...s, k:1}, 2, 1), 27);
    ok('right border', out({...s, k:1}, 2, 3), -27); ok('sharpen corner', out({...s, k:2}, 1, 1), 27); ok('sizes', M(s) * 10 + M({...s, pad:1}), 46);
  }
});
