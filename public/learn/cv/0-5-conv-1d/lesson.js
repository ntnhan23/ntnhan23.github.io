/* Lesson 0.5, page 1: 1D convolution on a row of pixels. Sliding window, blur, difference, flip, padding. */
const f = [1,1,4,1,1,4,4,4,4,4,1,1], N = f.length;
const K = [
  {w:[1/3,1/3,1/3], name:'[⅓ ⅓ ⅓]', lab:['⅓','⅓','⅓']},
  {w:[-1,0,1], name:'[−1 0 1]', lab:['−1','0','1']},
  {w:[1,0,0], name:'[1 0 0]', lab:['1','0','0']}];
const kern = s => K[Math.round(s.k)], padOn = s => s.pad > .5;
const px = (s, i) => i >= 0 && i < N ? f[i] : (padOn(s) ? 0 : null);
/* correlation: g[i] = Σ w[j+1]·f[i+j];  convolution flips the kernel: g[i] = Σ w[j+1]·f[i−j] */
const at = (s, i, flip) => { let g = 0; for (let j = -1; j <= 1; j++) { const v = px(s, flip ? i - j : i + j); if (v == null) return null; g += kern(s).w[j+1]*v } return g };
const lo = s => padOn(s) ? 0 : 1, hi = s => padOn(s) ? N - 1 : N - 2;
const pos = s => Math.max(lo(s), Math.min(hi(s), Math.round(s.p)));
const frac = v => String(Math.round(v*100)/100).replace('-', '−');

Fig.create({
  id: 'conv-1d', lesson: '0.5', title: {vi:'Convolution trên một hàng pixel', en:'Convolution on a row of pixels'},
  state: {p:1, k:0, pad:0},
  view: {x:5.5, y:1.1, w:14.4, h:9.4},
  steps: [
    {nav: {vi:'Cửa sổ trượt', en:'Sliding window'}, title: {vi:'Nhân với kernel rồi cộng', en:'Multiply by the kernel, then add'}, show: ['win', 'done'], from: {p:6},
     text: {vi:'Một hàng pixel chỉ là một dãy số (cột xám, cao bằng độ sáng). Đặt cửa sổ 3 ô lên hàng, nhân mỗi pixel với trọng số của <b>kernel</b> ở trên cửa sổ, cộng lại, được một pixel <b class="orange">output</b>. Kéo chấm vàng để trượt cửa sổ.',
            en:'A row of pixels is just a list of numbers (grey bars, as tall as the brightness). Put a 3-wide window on the row, multiply each pixel by the <b>kernel</b> weight above it, add up, and you get one <b class="orange">output</b> pixel. Drag the gold dot to slide the window.'},
     key: {vi:'Mỗi pixel output chỉ phụ thuộc vài pixel gần nó.', en:'Each output pixel depends only on a few nearby pixels.'},
     task: {text: {vi:'Trượt cửa sổ tới đúng pixel nhiễu cao vọt (ô 2).', en:'Slide the window onto the lone bright pixel (index 2).'}, done: s => pos(s) === 2,
            ok: {vi:'Pixel nhiễu cao 4 chỉ còn 2 sau khi lấy trung bình.', en:'The bright pixel of 4 drops to 2 after averaging.'}},
     readout: (s, n) => { const i = pos(s), w = kern(s); return `g[${i}] = ` + [-1,0,1].map(j => `${w.lab[j+1]}·${px(s, i+j)}`).join(' + ') + ` = <span class="orange">${frac(at(s, i))}</span>` }},

    {nav: {vi:'Làm mờ', en:'Blur'}, title: {vi:'Kernel trung bình làm mờ', en:'An averaging kernel blurs'}, show: ['win', 'all'], set: {p:5},
     text: {vi:'Trượt hết hàng, ta được cả đường output. Kernel [⅓ ⅓ ⅓] lấy trung bình 3 ô: pixel nhiễu ở ô 2 bị san phẳng, còn cạnh dốc ở ô 4 → 5 thành bậc thoải hơn.',
            en:'Slide along the whole row and you get the full output. The kernel [⅓ ⅓ ⅓] averages 3 pixels: the noisy pixel at index 2 is flattened, and the sharp step at 4 → 5 becomes a gentler slope.'},
     key: {vi:'Kernel có trọng số dương, tổng bằng 1: làm mờ, giữ nguyên độ sáng chung.', en:'Positive weights that add up to 1: a blur that keeps the overall brightness.'},
     readout: (s, n) => `${kern(s).name}<br>g = ${[...Array(N).keys()].filter(i => at(s, i) != null).map(i => frac(at(s, i))).join(' ')}`},

    {nav: {vi:'Tìm chỗ đổi', en:'Find changes'}, title: {vi:'Kernel [−1 0 1] đo độ dốc', en:'The kernel [−1 0 1] measures the slope'}, show: ['win', 'all'], set: {k:1, p:4},
     text: {vi:'Đổi kernel thành [−1 0 1]: g[i] = f[i+1] − f[i−1]. Chỗ phẳng cho 0, chỗ sáng dần cho số dương, chỗ tối dần cho số âm. Đây chính là central difference ở bài 0.2. Để ý: pixel nhiễu cũng tạo ra một cặp +3, −3 giả.',
            en:'Switch to the kernel [−1 0 1]: g[i] = f[i+1] − f[i−1]. Flat parts give 0, getting brighter gives a positive number, getting darker a negative one. This is the central difference from lesson 0.2. Note that the noisy pixel also makes a fake +3, −3 pair.'},
     key: {vi:'Trọng số có tổng 0: vùng phẳng cho 0, chỉ chỗ thay đổi mới sáng lên.', en:'Weights that add up to 0: flat areas give 0, only changes light up.'},
     readout: (s, n) => { const i = pos(s); return `g[${i}] = ${px(s, i+1)} − ${px(s, i-1)} = <span class="orange">${frac(at(s, i))}</span>` }},

    {nav: {vi:'Lật kernel', en:'Flip'}, title: {vi:'Correlation và convolution', en:'Correlation and convolution'}, show: ['win', 'all', 'conv'], set: {k:2, p:5},
     text: {vi:'Từ đầu tới giờ ta nhân thẳng, gọi là <b class="orange">correlation</b>. <b class="purple">Convolution</b> đúng nghĩa lật kernel trước: g[i] = Σ w[j]·f[i − j]. Với kernel lệch [1 0 0], correlation đẩy tín hiệu sang phải một ô, convolution đẩy sang trái. Kernel đối xứng thì hai cách ra giống nhau.',
            en:'So far we multiplied straight across: that is <b class="orange">correlation</b>. True <b class="purple">convolution</b> flips the kernel first: g[i] = Σ w[j]·f[i − j]. With the lopsided kernel [1 0 0], correlation moves the signal one pixel right and convolution moves it left. For a symmetric kernel the two agree.'},
     key: {vi:'Convolution = lật kernel rồi làm correlation. CNN thật ra làm correlation nhưng vẫn gọi là convolution.', en:'Convolution = flip the kernel, then correlate. CNNs actually correlate but still call it convolution.'},
     readout: (s, n) => { const i = pos(s); return `corr g[${i}] = f[${i-1}] = <span class="orange">${frac(at(s, i))}</span><br>conv g[${i}] = f[${i+1}] = <span class="purple">${frac(at(s, i, true))}</span>` }},

    {nav: 'Padding', title: {vi:'Ở mép thì sao?', en:'What happens at the edge?'}, show: ['win', 'all', 'pad'], set: {k:0, pad:1, p:3},
     text: {vi:'Ở mép, cửa sổ thò ra ngoài hàng. <b>Zero padding</b> thêm ô giá trị 0 bên ngoài (ô nét đứt), nên output dài bằng input, nhưng mép bị tối đi. Không pad (valid) thì output ngắn hơn: n − k + 1 = 12 − 3 + 1 = 10.<br><a class="nx" href="/learn/cv/0-5-conv-2d/">Trang tiếp: Convolution trên ảnh →</a>',
            en:'At the edge the window sticks out of the row. <b>Zero padding</b> adds pixels of value 0 outside (dashed), so the output is as long as the input, but the edges get darker. Without padding (valid) the output is shorter: n − k + 1 = 12 − 3 + 1 = 10.<br><a class="nx" href="/learn/cv/0-5-conv-2d/">Next page: Convolution on an image →</a>'},
     key: {vi:'Valid: output n − k + 1. Same (pad (k − 1)/2 mỗi bên): output n.', en:'Valid: output n − k + 1. Same (pad (k − 1)/2 on each side): output n.'},
     task: {text: {vi:'Kéo cửa sổ tới mép trái (ô 0).', en:'Drag the window to the left edge (index 0).'}, done: s => pos(s) === 0,
            ok: {vi:'g[0] = (0 + 1 + 1)/3 ≈ 0.67: số 0 ngoài mép kéo pixel mép tối đi.', en:'g[0] = (0 + 1 + 1)/3 ≈ 0.67: the 0 outside darkens the edge pixel.'}},
     readout: (s, n) => { const i = pos(s), w = kern(s); return `g[${i}] = ` + [-1,0,1].map(j => `${w.lab[j+1]}·${px(s, i+j)}`).join(' + ') + ` = <span class="orange">${frac(at(s, i))}</span>` }}
  ],
  free: {show: ['win', 'all'], text: {vi:'Trượt cửa sổ, đổi kernel, bật tắt padding và convolution.', en:'Slide the window, change the kernel, switch padding and convolution on or off.'},
    readout: (s, n) => { const i = pos(s); return `${kern(s).name}, g[${i}] = ${frac(at(s, i))}` },
    controls: [{layer:'pad', label:'Zero padding'}, {layer:'conv', label:'Convolution'},
      {set:{k:0}, label:{vi:'Làm mờ [⅓ ⅓ ⅓]', en:'Blur [⅓ ⅓ ⅓]'}}, {set:{k:1}, label:{vi:'Độ dốc [−1 0 1]', en:'Slope [−1 0 1]'}}, {set:{k:2}, label:{vi:'Lệch [1 0 0]', en:'Shift [1 0 0]'}}]},

  draw(p, s, {free}) {
    const i0 = pos(s), w = kern(s), u = p.unit, T = 4.9;
    const bar = (i, v, c, fill, o = {}) => { const e = p.el('rect', {x:p.X(i - .38), y:p.Y(Math.max(v, 0)), width:.76*u, height:Math.abs(v)*u, fill:`var(--${fill})`, stroke:`var(--${c})`, 'stroke-width':2, rx:3});
      if (o.dash) e.setAttribute('stroke-dasharray', '4 5'); return e };
    p.layer('pad', () => { for (const i of [-1, N]) { bar(i, .02, 'mute', 'paper', {dash:true}); p.text([i, .4], '0', {}) } });
    f.forEach((v, i) => { bar(i, v, 'mute', 'sub'); p.text([i, v], String(v), {dy:-13}) });
    p.layer('win', () => { const e = p.el('rect', {x:p.X(i0 - 1.5), y:p.Y(T + .9), width:3*u, height:(T + .9 + 3.2)*u, fill:'var(--beam)', 'fill-opacity':.35, stroke:'var(--gold)', 'stroke-width':3, rx:8});
      art_back(e); [-1,0,1].forEach(j => { const g = p.text([i0 + j, T + .35], w.lab[j+1], {}); g.style.fill = 'var(--gold)'; g.style.fontWeight = 700 });
      p.handle('p', {at:[i0, T + 1.15], color:'gold', snap:1, name:{vi:'Vị trí cửa sổ', en:'Window position'}, move: x => ({p: x})}) });
    const outs = (flip, c, all) => { let d = ''; const q = [];
      for (let i = 0; i < N; i++) { const g = at(s, i, flip); if (g == null || (!all && i > i0)) continue; q.push([i, g]); d += (d ? 'L' : 'M') + p.X(i) + ' ' + p.Y(g) }
      p.el('path', {d, fill:'none', stroke:`var(--${c})`, 'stroke-width':3, 'stroke-linejoin':'round'}); q.forEach(a => p.dot(a, c, a[0] === i0 ? 7 : 4.5)) };
    p.layer('done', () => outs(false, 'orange', false));
    p.layer('all', () => outs(false, 'orange', true));
    p.layer('conv', () => outs(true, 'purple', true));
    function art_back(e){ e.parentNode.insertBefore(e, e.parentNode.firstChild) }
  },
  values: s => ({g: [...Array(N).keys()].map(i => at(s, i))}),
  selfTest(ok) {
    const s = {p:1, k:0, pad:0}; ok('box at spike', at(s, 2), 2); ok('box on plateau', at(s, 7), 4);
    ok('diff up edge', at({...s, k:1}, 4), 3); ok('diff flat', at({...s, k:1}, 7), 0);
    ok('corr shifts right', at({...s, k:2}, 5), f[4]); ok('conv shifts left', at({...s, k:2}, 5, true), f[6]);
    ok('zero pad edge', at({...s, pad:1}, 0), 2/3); ok('valid has no edge', at(s, 0), null);
  }
});
