---
title: "CV 2: Edge và contour"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Edges"
summary: "Noise, edge là gì, làm mượt rồi lấy derivative, point và line detection, Sobel, Laplacian và LoG, Canny từng bước, rồi biểu diễn contour bằng chain code và polyline, kèm ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-2-edges-contours-en"
---

Nhìn một bức tranh vẽ chì chỉ có vài nét viền, ta vẫn nhận ra ngay đó là con mèo hay cái ghế. Phần lớn thông tin hình dạng nằm ở **edge**: chỗ độ sáng đổi đột ngột. Bài này đi từ một pixel bị nhiễu tới thuật toán Canny, rồi tới cách lưu các edge nối thành **contour** cho gọn.

> [!key] Bài này cần gì
> Bài [0.2](/blog/2026-12-20-cv-0-2-derivative-gradient) (derivative, gradient, central difference) và bài [0.5](/blog/2026-12-20-cv-0-5-digital-images-convolution) (ảnh số, convolution, Gaussian blur). Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc qua.

> [!tip] Lộ trình
> Ảnh và noise. Edge là gì, sinh ra từ đâu. Edge 1D: làm mượt rồi lấy derivative. Point và line detection bằng mask. Gradient 2D với Sobel. Second derivative: Laplacian, LoG, zero-crossing. Canny năm bước. Cuối cùng là contour: chain code, Ψ-s plot, polyline.

# Ảnh và noise

## Ba loại ảnh

| Loại | Mỗi pixel | Ví dụ |
|---|---|---|
| Binary | 0 (đen) hoặc 1 (trắng) | Ảnh scan văn bản sau khi threshold |
| Grayscale | Một số, thường 0 tới 255 | Ảnh đen trắng |
| Color (RGB) | Ba số R, G, B | Ảnh màu |

Đổi màu sang xám theo slide (trọng số theo độ nhạy của mắt, mắt nhạy với xanh lá nhất):

$$
I'(x, y) = 0.3R + 0.59G + 0.11B
$$

Ví dụ pixel $(200, 100, 50)$: $0.3 \cdot 200 + 0.59 \cdot 100 + 0.11 \cdot 50 = 60 + 59 + 5.5 = 124.5$.

**Image histogram** đếm có bao nhiêu pixel ở mỗi mức sáng. Ảnh tối thì histogram dồn về trái, ảnh thiếu tương phản thì histogram dồn vào một khúc hẹp.

## Noise

Gọi $I(i, j)$ là giá trị thật, $n(i, j)$ là nhiễu. **Additive noise**: ảnh đo được là

$$
\hat{I}(i, j) = I(i, j) + n(i, j)
$$

| Loại | Trông thế nào | Mô hình |
|---|---|---|
| **Gaussian noise** (white noise) | Lấm tấm khắp ảnh, nhẹ | $n(i, j)$ theo Gaussian, trung bình 0, độ lệch $\sigma$ |
| **Salt and pepper** | Vài pixel trắng hẳn hoặc đen hẳn | Mỗi pixel, với xác suất nhỏ, bị thay bằng giá trị cực tiểu hoặc cực đại |

> [!tip] Lọc noise nào bằng gì
> Gaussian noise: Gaussian blur. Salt and pepper: **median filter** (lấy trung vị của cửa sổ $3 \times 3$), vì một pixel 255 lạc loài không kéo được trung vị như kéo trung bình. Median filter không có trong slide nhưng gần như sách nào cũng dạy.

Noise quan trọng với edge vì derivative **khuếch đại** noise. Phần dưới sẽ thấy tận mắt.

# Edge là gì

> [!def] Edge, contour, boundary
> - **Edge**: chỗ độ sáng đổi đáng kể trong một vùng nhỏ, thường nằm ở ranh giới giữa hai vùng khác nhau.
> - **Contour**: các edge được **nối lại** thành một đường. Contour **đóng** bao quanh một vùng. Contour **hở** là một phần ranh giới bị đứt (threshold cao, tương phản yếu) hoặc là nét vẽ, nét chữ.
> - **Boundary**: contour đóng bao quanh một vùng.

## Edge sinh ra từ đâu

| Nguyên nhân | Ví dụ |
|---|---|
| Surface normal discontinuity | Cạnh hộp, hai mặt nghiêng khác nhau nên nhận ánh sáng khác nhau |
| Depth discontinuity | Viền của cái cốc che lên bức tường phía sau |
| Surface color discontinuity | Chữ in trên giấy, hoa văn |
| Illumination discontinuity | Viền của bóng đổ |

> [!warn] Edge không phải lúc nào cũng là viền vật
> Bóng đổ và hoa văn cũng tạo edge mạnh. Edge detector chỉ thấy "độ sáng đổi", không biết vì sao đổi.

## Hình dạng của edge

![Bốn kiểu edge trên một hàng pixel: step edge nhảy bậc, ramp edge dốc thoai thoải, line edge là một vạch sáng hẹp rồi tắt, roof edge dốc lên rồi dốc xuống.](figures/cv12-profiles.svg)

Ngoài đời không có step edge hoàn hảo: lens làm mờ, nên edge thường là ramp, cộng thêm noise.

# Edge trên tín hiệu 1D

Xét một hàng pixel $I(x)$. Edge là chỗ $I$ đổi nhanh, tức là chỗ $|I'(x)|$ **lớn nhất** (bài 0.2).

## Noise phá derivative

![Hàng 9 pixel có noise. Derivative trực tiếp có ba chỗ vượt threshold, hai chỗ là giả. Làm mượt trước bằng kernel 1 2 1 thì chỉ còn đỉnh thật ở giữa.](figures/cv12-smooth.svg)

Hàng pixel $f = [20, 28, 16, 26, 18, 60, 64, 58, 62]$ (vị trí 0 tới 8). Edge thật nằm giữa vị trí 4 và 5. Lấy forward difference $f[x+1] - f[x]$:

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| $f[x+1] - f[x]$ | 8 | **−12** | **10** | −8 | **42** | 4 | −6 | 4 |

Threshold $|\cdot| \ge 10$ cho ba edge, trong đó $-12$ và $10$ là **giả**, sinh ra từ noise.

Làm mượt trước bằng kernel $\frac{1}{4}[1, 2, 1]$, ví dụ $s[1] = \frac{20 + 2 \cdot 28 + 16}{4} = 23$:

| $x$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| $s[x]$ | 23 | 21.5 | 21.5 | 30.5 | 50.5 | 61.5 | 60.5 |
| $s[x+1] - s[x]$ | −1.5 | 0 | 9 | **20** | **11** | −1 | |

Hết edge giả. Nhưng edge thật giờ **trải ra** hai vị trí (20 và 11), nên cần thêm bước "chỉ giữ đỉnh" (non-maximum suppression của Canny).

> [!key] Công thức 1D trong slide
> 1. Convolve với Gaussian: $s = f * g_\sigma$.
> 2. Lấy derivative: $s'$.
> 3. Tìm cực đại và cực tiểu của $s'$.
> 4. Threshold.

## Derivative theorem of convolution

Derivative và convolution đổi chỗ được:

$$
\frac{d}{dx}(f * g) = f * \frac{dg}{dx}
$$

Thay vì làm mượt rồi mới lấy derivative (hai lần convolve), ta lấy derivative của Gaussian **một lần** cho kernel, rồi convolve ảnh **một lần** với kernel đó. Kernel này gọi là **derivative of Gaussian**.

## Zero-crossing và Laplacian of Gaussian

Đỉnh của $s'$ chính là chỗ $s''$ **đổi dấu** (zero-crossing). Nên cũng có thể convolve với second derivative của Gaussian $g''_\sigma$ rồi tìm zero-crossing. Bản 2D của $g''$ là **Laplacian of Gaussian** (LoG), ở phần dưới.

## Multi-scale

$\sigma$ nhỏ: giữ được chi tiết nhỏ nhưng còn nhiều noise. $\sigma$ lớn: làm mượt mạnh, chỉ những edge lớn, rõ còn sống sót, và vị trí edge bị xê dịch một chút. Không có $\sigma$ nào đúng cho mọi ảnh. Đó là ý của "multi-scale edge detection": xem edge ở nhiều $\sigma$.

# Point và line detection

Đây là phần trong slide gọi là detection of discontinuities. Ta convolve ảnh với một mask $3 \times 3$ có tổng bằng 0, rồi lấy những chỗ $|R| \ge T$.

## Point detection

$$
\text{mask} = \begin{bmatrix} -1 & -1 & -1 \\ -1 & 8 & -1 \\ -1 & -1 & -1 \end{bmatrix}
$$

Vùng phẳng thì $R = 0$ (tổng mask bằng 0). Một điểm khác hẳn hàng xóm thì $|R|$ rất lớn.

> [!ex] Tính tay
> Patch $\begin{bmatrix} 10 & 10 & 10 \\ 10 & 90 & 10 \\ 10 & 10 & 10 \end{bmatrix}$: $R = 8 \cdot 90 - 8 \cdot 10 = 640$. Với $T = 300$ thì đây là một point.

## Line detection

Bốn mask, mỗi mask "thích" một hướng vạch mảnh rộng 1 pixel:

$$
R_1 = \begin{bmatrix} -1 & -1 & -1 \\ 2 & 2 & 2 \\ -1 & -1 & -1 \end{bmatrix}
\;
R_2 = \begin{bmatrix} -1 & -1 & 2 \\ -1 & 2 & -1 \\ 2 & -1 & -1 \end{bmatrix}
\;
R_3 = \begin{bmatrix} -1 & 2 & -1 \\ -1 & 2 & -1 \\ -1 & 2 & -1 \end{bmatrix}
\;
R_4 = \begin{bmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{bmatrix}
$$

$R_1$ ngang, $R_2$ chéo $+45°$, $R_3$ dọc, $R_4$ chéo $-45°$. Tại mỗi pixel tính cả bốn, mask nào cho $|R|$ lớn nhất thì vạch chạy theo hướng đó.

> [!ex] Tính tay
> Patch $\begin{bmatrix} 0 & 50 & 0 \\ 0 & 50 & 0 \\ 0 & 50 & 0 \end{bmatrix}$ (vạch dọc sáng):
> $R_3 = 2 \cdot 150 = 300$, $R_1 = -50 + 100 - 50 = 0$, $R_2 = R_4 = -50 + 100 - 50 = 0$. Thắng là $R_3$, vạch dọc.

# Image gradient và Sobel

Ảnh 2D có hai partial derivative. Gom lại thành **gradient** (bài 0.2):

$$
\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right) = (G_x, G_y)
$$

- **Edge strength** = gradient magnitude: $\|\nabla f\| = \sqrt{G_x^2 + G_y^2}$, slide của Canny dùng bản xấp xỉ $|G_x| + |G_y|$.
- **Gradient direction**: $\theta = \tan^{-1}(G_y / G_x)$. Gradient chỉ về phía **sáng hơn**.
- **Edge chạy vuông góc** với gradient.

## Prewitt và Sobel

Central difference $[-1, 0, 1]$ nhạy với noise. Hai mask $3 \times 3$ phổ biến vừa lấy derivative theo một trục vừa **làm mượt theo trục kia**:

$$
\text{Prewitt: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
\qquad
\text{Sobel: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},
\;
G_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

Prewitt lấy trung bình ba hàng ("averaging provides noise suppression"). Sobel cho hàng giữa trọng số 2 ("more importance to the center point"). Sobel chính là tích của làm mượt $[1, 2, 1]$ và derivative $[-1, 0, 1]$.

> [!warn] Quy ước trục y
> Trong ảnh, trục $y$ **chỉ xuống**. Với mask $G_y$ ở trên, $G_y > 0$ nghĩa là bên dưới sáng hơn bên trên. Ghi rõ quy ước khi làm bài.

## Tính tay Sobel

![Patch 3 nhân 3 có edge chéo, sáng ở dưới phải. Gradient chỉ xuống phải 45 độ, edge chạy vuông góc với gradient.](figures/cv12-sobel.svg)

Patch $P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}$. Nhân từng ô với mask rồi cộng (correlation, như slide):

$$
G_x = (60 + 2 \cdot 100 + 100) - (20 + 2 \cdot 20 + 60) = 360 - 120 = 240
$$

$$
G_y = (60 + 2 \cdot 100 + 100) - (20 + 2 \cdot 20 + 60) = 360 - 120 = 240
$$

- Magnitude: $\sqrt{240^2 + 240^2} = 240\sqrt{2} \approx 339.4$. Bản xấp xỉ: $|G_x| + |G_y| = 480$.
- Direction: $\theta = \tan^{-1}(240/240) = 45°$, gradient chỉ xuống phải (về góc sáng).
- Edge chạy từ dưới trái lên trên phải, vuông góc với gradient.

# Laplacian và Laplacian of Gaussian

## Laplacian

Second derivative theo cả hai trục:

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}
$$

Xấp xỉ số (bài 0.2: $f[x-1] - 2f[x] + f[x+1]$ cho mỗi trục). Mask bên phải tính thêm cả bốn ô chéo:

$$
\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
\qquad \text{or} \qquad
\begin{bmatrix} 1 & 1 & 1 \\ 1 & -8 & 1 \\ 1 & 1 & 1 \end{bmatrix}
$$

Edge là chỗ $\nabla^2 f$ **đổi dấu** (zero-crossing). Laplacian **không có hướng** (isotropic): một mask cho mọi hướng edge.

> [!ex] Tính tay
> Hàng giữa của một ảnh có step edge, các hàng trên dưới giống hệt: $\ldots, 10, 10, 50, 50, \ldots$. Với mask 4-neighbour:
> tại pixel 10 sát edge: $10 + 10 + 10 + 50 - 4 \cdot 10 = 40$; tại pixel 50 sát edge: $50 + 50 + 50 + 10 - 4 \cdot 50 = -40$.
> Dấu đổi từ $+40$ sang $-40$: edge nằm giữa hai pixel đó.

> [!warn] Laplacian rất nhạy với noise
> Second derivative khuếch đại noise còn mạnh hơn first derivative. Không bao giờ dùng Laplacian trần trên ảnh thật, luôn làm mượt trước.

## Laplacian of Gaussian (LoG, Marr-Hildreth)

Làm mượt bằng Gaussian rồi lấy Laplacian. Theo derivative theorem, gộp thành một kernel $\nabla^2 g_\sigma$, hình "mũ Mexico" lộn ngược. Bản số $5 \times 5$ trong slide:

$$
\begin{bmatrix}
0 & 0 & 1 & 0 & 0 \\
0 & 1 & 2 & 1 & 0 \\
1 & 2 & -16 & 2 & 1 \\
0 & 1 & 2 & 1 & 0 \\
0 & 0 & 1 & 0 & 0
\end{bmatrix}
$$

Tổng các số bằng 0, nên vùng phẳng cho kết quả 0.

**Tìm zero-crossing đơn giản** (slide): tô trắng mọi giá trị dương, tô đen mọi giá trị âm, edge là ranh giới đen trắng.

| | Gradient (Sobel) | Zero-crossing (LoG) |
|---|---|---|
| Đạo hàm | Bậc 1, tìm đỉnh | Bậc 2, tìm chỗ đổi dấu |
| Hướng edge | Có ($\theta$) | Không |
| Edge | Dày, cần làm mỏng | **Mỏng** sẵn (1 pixel) |
| Đặc điểm | | Tạo nhiều **vòng kín** (closed loops), trông như mì spaghetti |
| Noise | Vừa | Nhạy hơn |

> [!tip] DoG
> Hiệu của hai Gaussian blur với $\sigma$ khác nhau (Difference of Gaussians) xấp xỉ LoG mà rẻ hơn. Slide "edge detection by subtraction" (ảnh làm mượt trừ ảnh gốc) là cùng ý: phần bị làm mượt mất chính là phần tần số cao, tức edge và chi tiết.

# Canny edge detector

Canny (1986) đặt ra ba tiêu chí cho một edge detector tốt rồi thiết kế thuật toán theo đó:

1. **Good detection**: bắt đủ edge thật, ít edge giả.
2. **Good localization**: edge tìm được nằm sát vị trí thật.
3. **Single response**: mỗi edge chỉ cho **một** đường, không dày nhiều pixel.

## Năm bước

| Bước | Làm gì | Vì sao |
|---|---|---|
| 1. Image smoothing | Convolve với Gaussian | Bớt noise, tránh edge giả |
| 2. Gradient computation | Sobel ra $G_x, G_y$, magnitude | Tìm chỗ đổi mạnh |
| 3. Edge direction | $\theta = \tan^{-1}(G_y/G_x)$, làm tròn về 0°, 45°, 90°, 135° | Để biết so sánh với hàng xóm nào |
| 4. Non-maximum suppression | Giữ pixel chỉ khi nó lớn hơn **cả hai** hàng xóm **theo hướng gradient** | Edge mỏng 1 pixel (single response) |
| 5. Hysteresis | Hai threshold high, low, giữ edge yếu nếu nối với edge mạnh | Edge liền mạch, bỏ đốm lẻ |

Gaussian $5 \times 5$ trong slide ($\sigma = 1.4$):

$$
\frac{1}{159}
\begin{bmatrix}
2 & 4 & 5 & 4 & 2 \\
4 & 9 & 12 & 9 & 4 \\
5 & 12 & 15 & 12 & 5 \\
4 & 9 & 12 & 9 & 4 \\
2 & 4 & 5 & 4 & 2
\end{bmatrix}
$$

159 là tổng các số trong mask ($17 + 38 + 49 + 38 + 17$), chia cho nó để độ sáng trung bình giữ nguyên.

> [!warn] Hai chỗ slide dễ đọc nhầm
> - Slide ghi $\Theta = \tan^{-1}(x / y)$. Công thức chuẩn là $\theta = \tan^{-1}(G_y / G_x)$ (hoặc atan2), góc của gradient đo từ trục $x$. Đi thi nên viết bản chuẩn và ghi rõ.
> - Non-maximum suppression so sánh với hai hàng xóm **dọc theo gradient**, tức **vuông góc với edge**. Slide viết "perpendicular neighbors" là vuông góc với edge, không phải vuông góc với gradient.

## Làm tròn hướng

| $\theta$ (gradient, lấy theo mod 180°) | Hướng | So với hai hàng xóm |
|---|---|---|
| $[0°, 22.5°)$ hoặc $[157.5°, 180°)$ | 0° | Trái và phải |
| $[22.5°, 67.5°)$ | 45° | Hai ô chéo |
| $[67.5°, 112.5°)$ | 90° | Trên và dưới |
| $[112.5°, 157.5°)$ | 135° | Hai ô chéo còn lại |

Hai ô chéo nào ứng với 45° phụ thuộc vào trục $y$ chỉ lên hay xuống. Cứ nhớ nguyên tắc: hai ô nằm trên đường thẳng đi qua pixel theo hướng gradient.

## Tính tay non-maximum suppression và hysteresis

![Lưới magnitude 5 hàng 6 cột, gradient nằm ngang ở mọi ô. Sau non-maximum suppression còn các đỉnh của từng hàng. Hysteresis giữ 85, 90 là edge mạnh, 55 và 45 là edge yếu nối vào edge mạnh, bỏ 25 và 50 lẻ loi.](figures/cv12-canny.svg)

Magnitude sau bước 2, gradient ở mọi ô đều nằm ngang (edge dọc), nên mỗi ô so với **trái và phải**:

| | c0 | c1 | c2 | c3 | c4 | c5 |
|---|---|---|---|---|---|---|
| r0 | 10 | 30 | **85** | 40 | 10 | 10 |
| r1 | 10 | 40 | **90** | 50 | 10 | 10 |
| r2 | 10 | **55** | 50 | 20 | 10 | 10 |
| r3 | 10 | 20 | **45** | 30 | 10 | 10 |
| r4 | 10 | 10 | **25** | 10 | **50** | 10 |

**Non-maximum suppression**: hàng r0 chỉ 85 lớn hơn cả hai bên (30 và 40). r1 giữ 90. r2 giữ 55 (lớn hơn 10 và 50). r3 giữ 45. r4 giữ 25 và 50. Mọi ô khác về 0.

**Hysteresis** với high $= 70$, low $= 30$:

- Mạnh ($\ge 70$): 85, 90. Giữ luôn.
- Dưới low: 25. Bỏ.
- Yếu (giữa 30 và 70): 55, 45, 50. Giữ chỉ khi **nối được** (8 hàng xóm) với một pixel đã là edge.
  - 55 ở (r2, c1) chạm 90 ở (r1, c2) theo đường chéo: **giữ**.
  - 45 ở (r3, c2) chạm 55 vừa được giữ: **giữ**. Edge lan dần như vậy.
  - 50 ở (r4, c4) không chạm pixel nào còn sống: **bỏ**.

Kết quả: một đường edge mỏng $85 \to 90 \to 55 \to 45$, không đứt, không có đốm lẻ.

> [!key] Vì sao cần hai threshold
> Một threshold cao thì edge bị đứt khúc ở đoạn tương phản yếu. Một threshold thấp thì nhặt cả noise. Hysteresis lấy edge mạnh làm "hạt giống" rồi cho edge lan theo các pixel yếu nối liền. Canny gợi ý high gấp 2 tới 3 lần low.

# Contour

Edge detector cho một đống pixel rời. Bước tiếp theo là nối chúng thành đường và lưu cho gọn.

## Một contour tốt cần gì

- **Efficiency**: gọn, ít số.
- **Accuracy**: bám sát edge thật.
- **Effectiveness**: tiện cho các bước xử lý sau (nhận dạng, đo đạc).

Cách đơn giản nhất là **danh sách có thứ tự các edge pixel**: chính xác bằng đúng edge, nhưng tốn chỗ nhất và khó dùng. Cách mạnh hơn là **fit một đường cong** có công thức (đoạn thẳng, cung tròn): sai số edge được lấy trung bình bớt đi, gọn hơn, tiện hơn.

## Khái niệm cơ bản

- Contour là dãy pixel **8-connected** (mỗi pixel có 8 hàng xóm: 4 cạnh và 4 chéo).
- **Open contour**: có hai đầu, mỗi đầu chỉ có một hàng xóm. **Closed contour**: không có đầu, mọi pixel có đúng hai hàng xóm.
- **Độ dài contour**: hai pixel kề ngang hoặc dọc cách nhau 1, kề chéo cách nhau $\sqrt{2}$.
- **Interpolation**: đường cong đi **qua** các điểm. **Approximation**: đi **gần** các điểm, không bắt buộc qua.

## Hình học của đường cong (mức C)

- Ba cách viết: explicit $y = f(x)$, implicit $f(x, y) = 0$, parametric $(x(u), y(u))$.
- Độ dài cung: $\int_{u_1}^{u_2} \sqrt{x'(u)^2 + y'(u)^2}\, du$. Unit tangent $t(u) = p'(u) / \|p'(u)\|$.
- Trên contour số: **left k-slope** là hướng từ $p_{i-k}$ tới $p_i$, **right k-slope** từ $p_i$ tới $p_{i+k}$, **k-curvature** là hiệu hai hướng đó. Lấy $k > 1$ để bớt nhiễu bậc thang.
- Độ dài $S = \sum_{i=2}^{n} \sqrt{(x_i - x_{i-1})^2 + (y_i - y_{i-1})^2}$, khoảng cách hai đầu $D$. Tỉ số $S/D$ đo độ "ngoằn ngoèo": đường thẳng thì $S/D = 1$.

# Chain code

Thay vì lưu tọa độ mọi pixel, chỉ lưu **pixel đầu** và **hướng đi** tới từng pixel kế tiếp. Có 8 hướng, đánh số 0 tới 7 (Freeman chain code):

![Tám hướng chain code: 0 sang phải, 2 lên trên, 4 sang trái, 6 xuống dưới, các số lẻ là đường chéo. Bên phải là một contour sáu pixel với chain code 0 7 6 4 3 2.](figures/cv12-chain.svg)

| Code | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Hướng | → | ↗ | ↑ | ↖ | ← | ↙ | ↓ | ↘ |

**Thuật toán**: bắt đầu ở một pixel biên A, tìm pixel biên kế tiếp trong 8 hàng xóm, ghi lại code hướng (hòa thì chọn code lớn nhất hoặc nhỏ nhất, cố định một luật), đi tiếp cho tới khi hết pixel biên.

## Tính tay

Contour đóng bắt đầu ở $(0, 0)$, đi theo chiều kim đồng hồ: sang phải tới $(1, 0)$, chéo xuống phải tới $(2, 1)$, xuống $(2, 2)$, sang trái $(1, 2)$, chéo lên trái $(0, 1)$, lên về $(0, 0)$.

- Chain code: **0 7 6 4 3 2**.
- Độ dài: 4 bước thẳng, 2 bước chéo: $4 + 2\sqrt{2} \approx 6.83$.
- Đóng hay hở: cộng các vector bước, về đúng $(0, 0)$, nên đóng.

## Chuẩn hóa (mức B, theo Gonzalez và Woods)

- **Phụ thuộc điểm bắt đầu**: xoay vòng dãy code sao cho được số nhỏ nhất. Dãy 0 7 6 4 3 2 xoay ra 076432, 764320, ..., nhỏ nhất là 076432.
- **Phụ thuộc phép xoay**: dùng **first difference**, số bước xoay ngược chiều kim đồng hồ giữa hai code liên tiếp, $(c_i - c_{i-1}) \bmod 8$, coi dãy là vòng tròn. Với 0 7 6 4 3 2: $(0 - 2) \bmod 8 = 6$, rồi $7, 7, 6, 7, 7$. Xoay hình $90°$ thì mọi code cộng 2, first difference không đổi.

> [!key] Nhược điểm của chain code (slide)
> Phụ thuộc điểm bắt đầu, chỉ có 8 hướng, nhạy với noise (một pixel lệch đổi cả code).

# Slope representation (Ψ-s plot)

Bản "liên tục" của chain code: đi dọc contour, tại mỗi điểm ghi **góc tangent** $\psi$ theo **độ dài cung** $s$ đã đi, rồi vẽ $\psi$ theo $s$.

- Đoạn thẳng là đoạn nằm ngang trên plot (góc không đổi). Góc nhọn là bước nhảy. Cung tròn là đoạn dốc đều.
- Đổi điểm bắt đầu: plot **dịch theo trục $s$**. Xoay vật: plot **dịch theo trục $\psi$**.
- Contour đóng cho plot **tuần hoàn**.
- Không chịu noise tốt lắm.

**Slope density function**: histogram các góc tangent dọc contour. So khớp (correlation) histogram của mẫu với của ảnh để tìm **hướng xoay** của vật, có ích cho nhận dạng.

# Curve fitting

Bốn mô hình, từ đơn giản tới phức tạp: **line segments**, **circular arcs**, **conic sections** (ellipse, parabola, hyperbola, bậc 2), **cubic splines** (bậc 3, cho đường cong trơn). Mô hình càng phức tạp thì càng ít đoạn để biểu diễn cùng một contour.

## Đo độ khớp

Gọi $d_i$ là khoảng cách từ edge point $i$ tới đường fit, $L$ là độ dài đường.

| Đại lượng | Công thức | Ý nghĩa |
|---|---|---|
| Maximum absolute error | $\max_i \lvert d_i \rvert$ | Điểm tệ nhất lệch bao xa |
| Mean squared error | $\frac{1}{n}\sum d_i^2$ | Lệch trung bình |
| Normalized maximum error | $\max_i \lvert d_i \rvert / L$ | Không phụ thuộc độ dài, không đơn vị |
| $S / D$ | độ dài / khoảng cách hai đầu | Độ phức tạp của đường |

Khoảng cách từ điểm $(u, v)$ tới đường thẳng qua $(x_1, y_1)$ và $(x_2, y_2)$, với $D$ là khoảng cách hai điểm đó:

$$
d = \frac{\lvert (y_1 - y_2)u + (x_2 - x_1)v + x_1 y_2 - x_2 y_1 \rvert}{D}
$$

## Polyline splitting (top-down)

Còn gọi là thuật toán Ramer-Douglas-Peucker.

1. Nối hai đầu contour bằng một đoạn thẳng (contour đóng thì lấy hai điểm xa nhau nhất).
2. Tìm điểm **xa nhất** tới đoạn đó.
3. Nếu sai số vượt threshold, **cắt** tại điểm đó (thành một vertex mới).
4. Lặp lại cho từng đoạn con tới khi mọi đoạn đều đủ sát.

![Polyline splitting trên 6 điểm: đoạn P0 P5 lệch nhiều nhất ở P2 nên cắt; đoạn P2 P5 lệch 0.8 ở P3 nên cắt tiếp; còn lại polyline P0 P2 P3 P5.](figures/cv12-split.svg)

> [!ex] Tính tay, threshold 0.5
> Điểm $P_0(0, 0)$, $P_1(1, 2)$, $P_2(2, 3)$, $P_3(4, 2.5)$, $P_4(5, 1)$, $P_5(6, 0)$.
>
> **Lần 1**, đoạn $P_0P_5$ nằm trên trục $x$, khoảng cách là tung độ: $2, 3, 2.5, 1$. Xa nhất là $P_2$ với $3 > 0.5$: cắt.
>
> **Đoạn $P_0P_2$**: khoảng cách của $P_1$ là $\frac{\lvert 3 \cdot 1 - 2 \cdot 2 \rvert}{\sqrt{13}} \approx 0.28 < 0.5$: giữ.
>
> **Đoạn $P_2P_5$**: từ $(2, 3)$ tới $(6, 0)$, $D = 5$, $d = \frac{\lvert 3u + 4v - 18 \rvert}{5}$. $P_3$: $\frac{\lvert 12 + 10 - 18 \rvert}{5} = 0.8$. $P_4$: $0.2$. Cắt tại $P_3$.
>
> **Đoạn $P_3P_5$**: $P_4$ cách $\frac{\lvert 2.5 \cdot 5 + 2 \cdot 1 - 15 \rvert}{\sqrt{10.25}} \approx 0.16$: giữ.
>
> Kết quả: polyline $P_0 P_2 P_3 P_5$, 6 điểm còn 4 vertex.

Slide dùng **normalized** maximum error (chia cho độ dài đoạn) làm tiêu chí. Cách làm y hệt, chỉ đổi con số đem so với threshold.

## Các cách khác

- **Segment merging (bottom-up)**: bắt đầu từ hai điểm đầu, thêm dần điểm vào đoạn hiện tại (cập nhật đường bằng least squares) cho tới khi có điểm lệch quá xa thì mở đoạn mới.
- **Split and merge**: cắt như trên, rồi cho phép **gộp** hai đoạn kề nhau nếu gộp lại vẫn đủ sát. Xen kẽ cắt và gộp tới khi không đổi nữa.
- **Hop-along**: cửa sổ trượt $k$ điểm. Fit đoạn từ điểm đầu tới điểm cuối cửa sổ. Sai số lớn thì thu cửa sổ về tới điểm lệch nhất. Fit được thì so hướng với đoạn trước, gần cùng hướng thì gộp. Rồi trượt cửa sổ tiếp.
- **Circular arcs**: thay vài đoạn thẳng liên tiếp bằng một cung tròn qua điểm đầu, điểm cuối và một điểm giữa. Tiện khi cần ước lượng curvature.
- **Conic sections và cubic splines**: biểu diễn contour phức tạp bằng ít đoạn hơn. Conic fit được qua ba vertex của polyline.

# Ví dụ tính tay kiểu đề thi

> [!ex] Đề mẫu
> Cho patch $\begin{bmatrix} 100 & 100 & 100 \\ 100 & 100 & 100 \\ 20 & 20 & 20 \end{bmatrix}$.
> (a) Tính Sobel $G_x$, $G_y$ ở pixel giữa, magnitude (cả hai công thức), hướng gradient và hướng edge.
> (b) Trong Canny, pixel này so sánh với hai hàng xóm nào ở bước non-maximum suppression?
> (c) Tính Laplacian (mask 4-neighbour) ở pixel giữa.

## Lời giải

(a) $G_x = (100 + 200 + 20) - (100 + 200 + 20) = 0$. $G_y = (20 + 40 + 20) - (100 + 200 + 100) = 80 - 400 = -320$.

Magnitude $= 320$, xấp xỉ $|G_x| + |G_y| = 320$. $\theta = \tan^{-1}(-320 / 0) = -90°$: gradient chỉ **lên trên** (trục $y$ chỉ xuống, $G_y < 0$ nghĩa là phía trên sáng hơn). Edge nằm **ngang**.

(b) Hướng $90°$ (theo mod 180°): so với ô **trên** và ô **dưới**.

(c) $100 + 20 + 100 + 100 - 4 \cdot 100 = -80$.

> [!warn] Hay sai
> - Nhầm hướng edge với hướng gradient (chúng vuông góc).
> - Quên trục $y$ của ảnh chỉ xuống khi nói gradient chỉ lên hay xuống.
> - Non-maximum suppression so dọc theo edge thay vì dọc theo gradient.
> - Hysteresis bỏ mọi edge yếu, quên luật "nối với edge mạnh thì giữ".
> - Tính độ dài chain code với bước chéo bằng 1 thay vì $\sqrt{2}$.
> - Laplacian không làm mượt trước trên ảnh có noise.

# Năm câu tự kiểm tra

Đề bằng tiếng Anh như đề thi. Tự làm ra giấy trước rồi mới mở lời giải.

1. Apply the Sobel operator to the centre of $\begin{bmatrix} 50 & 50 & 50 \\ 50 & 50 & 10 \\ 50 & 10 & 10 \end{bmatrix}$. Give $G_x$, $G_y$, the magnitude ($\sqrt{G_x^2 + G_y^2}$ and $|G_x| + |G_y|$) and the gradient direction. Which way does the edge run?
2. For the patch $\begin{bmatrix} 10 & 10 & 10 \\ 10 & 50 & 10 \\ 10 & 10 & 10 \end{bmatrix}$, compute the 4-neighbour Laplacian and the point-detection response at the centre. Is it a point if $T = 200$?
3. Gradient magnitudes along the gradient direction are $[20, 65, 80, 75, 30, 50, 40]$. Apply non-maximum suppression (ignore the two end values), then hysteresis with high $= 70$, low $= 40$. Which positions remain?
4. A contour starts at a pixel and has chain code $0\,0\,7\,6\,4\,4\,3\,2$. Is it closed? What is its length? Give its first difference.
5. Apply polyline splitting with threshold 1 to the points $(0, 0), (1, 1), (2, 3), (3, 1), (4, 0)$. Which vertices remain? What is the normalized maximum error of the very first line?

> [!sol] Câu 1
> $G_x = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50) = 80 - 200 = -120$.
> $G_y = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50) = -120$.
> Magnitude $= 120\sqrt{2} \approx 169.7$, xấp xỉ $240$.
> $\theta = \text{atan2}(-120, -120) = -135°$: gradient chỉ lên trên bên trái, về góc sáng. Edge chạy vuông góc, theo đường chéo từ dưới trái lên trên phải.

> [!sol] Câu 2
> Laplacian $= 4 \cdot 10 - 4 \cdot 50 = -160$. Point response $= 8 \cdot 50 - 8 \cdot 10 = 320 \ge 200$: là point.

> [!sol] Câu 3
> NMS: 80 lớn hơn 65 và 75, giữ. 50 lớn hơn 30 và 40, giữ. 65 và 75 nhỏ hơn 80, bỏ. 30 bỏ.
> Hysteresis: 80 mạnh, giữ. 50 yếu, hai bên đều đã về 0 nên không nối với edge mạnh nào, bỏ.
> Chỉ còn vị trí của 80.

> [!sol] Câu 4
> Bước: $(1,0)$, $(1,0)$, $(1,1)$, $(0,1)$, $(-1,0)$, $(-1,0)$, $(-1,-1)$, $(0,-1)$ (trục $y$ chỉ xuống). Tổng $(0, 0)$: đóng.
> Độ dài $6 + 2\sqrt{2} \approx 8.83$.
> First difference $(c_i - c_{i-1}) \bmod 8$, coi vòng tròn: $6, 0, 7, 7, 6, 0, 7, 7$.

> [!sol] Câu 5
> Đoạn đầu $(0,0)$ tới $(4,0)$: khoảng cách $1, 3, 1$. Cắt tại $(2, 3)$.
> Đoạn $(0,0)$ tới $(2,3)$: $(1,1)$ cách $\frac{\lvert 3 - 2 \rvert}{\sqrt{13}} \approx 0.28$, giữ.
> Đoạn $(2,3)$ tới $(4,0)$: $(3,1)$ cách $\frac{\lvert 9 + 2 - 12 \rvert}{\sqrt{13}} \approx 0.28$, giữ.
> Còn $(0,0), (2,3), (4,0)$. Normalized max error của đoạn đầu $= 3/4 = 0.75$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Grayscale | $0.3R + 0.59G + 0.11B$ |
| Noise | Additive $\hat{I} = I + n$. Gaussian: blur. Salt and pepper: median |
| Edge | Độ sáng đổi mạnh. Do normal, depth, màu, ánh sáng |
| 1D | Gaussian, derivative, tìm đỉnh, threshold |
| Derivative theorem | $\frac{d}{dx}(f * g) = f * g'$ |
| Point mask | 8 ở giữa, −1 xung quanh, $\lvert R \rvert \ge T$ |
| Line masks | $R_1$ ngang, $R_2$ +45°, $R_3$ dọc, $R_4$ −45° |
| Sobel | $[-1, 0, 1]$ nhân với làm mượt $[1, 2, 1]$ |
| Gradient | Magnitude $\sqrt{G_x^2 + G_y^2}$ hoặc $\lvert G_x \rvert + \lvert G_y \rvert$, edge vuông góc gradient |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$, zero-crossing, không hướng, nhạy noise |
| LoG | Gaussian rồi Laplacian, edge mỏng, vòng kín |
| Canny | Smooth, gradient, direction (4 hướng), NMS, hysteresis |
| NMS | So hai hàng xóm dọc theo gradient |
| Hysteresis | Mạnh giữ, yếu giữ nếu nối với mạnh, dưới low bỏ |
| Contour length | Thẳng 1, chéo $\sqrt{2}$ |
| Chain code | 0 → ngược chiều kim đồng hồ tới 7 ↘, first difference chống xoay |
| Ψ-s plot | Góc tangent theo độ dài cung, xoay thì dịch $\psi$, đổi điểm đầu thì dịch $s$ |
| Polyline splitting | Nối hai đầu, cắt ở điểm xa nhất, lặp |

# Đọc thêm

- Gonzalez và Woods, *Digital Image Processing* (bản 4), chương 10 (point, line, edge detection, Canny, LoG) và chương 11 (chain code, polygonal approximation). Các mask point và line trong slide lấy từ đây.
- Jain, Kasturi và Schunck, *Machine Vision* (1995), chương 5 (edge detection) và chương 6 (contours). Phần contour của slide gần như theo đúng chương 6.
- Szeliski, *Computer Vision: Algorithms and Applications* (bản 2), mục 7.2 (edges và contour tracking).
- John Canny, *A Computational Approach to Edge Detection*, IEEE TPAMI 1986.
- Marr và Hildreth, *Theory of Edge Detection*, 1980: nguồn gốc của LoG và zero-crossing.
- CMU 16-385 bài Image gradients and edges, Stanford CS131 bài Edge detection.
- Slide của Rob Fergus (NYU), nguồn tham khảo của thầy.

Bài tiếp theo là phần 3: corner và blob.
