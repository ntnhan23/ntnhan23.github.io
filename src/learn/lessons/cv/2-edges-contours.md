---
title: "CV 2: Edge và contour"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Edges"
summary: "Noise, edge là gì, làm mượt rồi lấy derivative, point và line detection, Sobel, Laplacian và LoG, Canny từng bước, rồi biểu diễn contour bằng chain code và polyline, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/2-edges-contours-en"
---

Nhìn một bức tranh vẽ chì chỉ có vài nét viền, ta vẫn nhận ra ngay đó là con mèo hay cái ghế. Phần lớn thông tin hình dạng nằm ở **edge**: chỗ độ sáng đổi đột ngột. Bài này đi từ một pixel bị nhiễu tới thuật toán Canny, rồi tới cách lưu các edge nối thành **contour** cho gọn.

> [!key] Bài này cần gì
> Bài [0.2](/learn/cv/0-2-derivative-gradient) (derivative, gradient, central difference) và bài [0.5](/learn/cv/0-5-digital-images-convolution) (digital image, convolution, Gaussian blur). Ở **mức A**, bạn cần tự tính được bằng tay. **Mức B** cần hiểu và nhớ. Với **mức C**, đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta bắt đầu với một hàng pixel để thấy vì sao cần làm mượt trước khi lấy derivative. Sang ảnh 2D, ta dùng mask để tìm point và line, rồi tìm edge bằng Sobel, Laplacian và LoG. Canny kết hợp gradient với hai bước làm mỏng và nối edge. Tiếp đó ta biểu diễn contour bằng chain code, Ψ-s plot và polyline. Sau thẻ ghi nhớ, ba phần đi sâu hơn giải thích vì sao thường chọn Gaussian, cách Hough transform tìm đường thẳng từ các edge rời rạc và cách edge detector học từ dữ liệu.

# Ảnh và noise

Trước khi tìm edge phải biết mình đang cầm gì trong tay. Với máy tính, ảnh chỉ là một bảng số, và các số đó không bao giờ sạch.

## Ba loại ảnh

| Loại | Mỗi pixel | Ví dụ |
|---|---|---|
| Binary | 0 (đen) hoặc 1 (trắng) | Ảnh scan văn bản sau khi threshold |
| Grayscale | Một số, thường 0 tới 255 | Ảnh đen trắng |
| Color (RGB) | Ba số R, G, B | Ảnh màu |

Đổi màu sang xám theo công thức sau (trọng số theo độ nhạy của mắt, mắt nhạy với xanh lá nhất):

$$
I'(x, y) = 0.3R + 0.59G + 0.11B
$$

Ví dụ pixel $(200, 100, 50)$: $0.3 \cdot 200 + 0.59 \cdot 100 + 0.11 \cdot 50$ $= 60 + 59 + 5.5 = 124.5$.

**Image histogram** đếm có bao nhiêu pixel ở mỗi mức sáng. Ví dụ ảnh 4 pixel có giá trị $10, 10, 200, 10$ thì histogram có một cột cao 3 ở mức 10 và một cột cao 1 ở mức 200. Ảnh tối thì histogram dồn về trái, ảnh thiếu tương phản thì histogram dồn vào một khúc hẹp.

## Noise

Chụp cùng một bức tường trắng hai lần liên tiếp. Hai ảnh không bao giờ giống nhau từng pixel: pixel này lần đầu là 200, lần sau là 203. Phần chênh lệch so với giá trị thật đó là noise.

Gọi $I(i, j)$ là giá trị thật, $n(i, j)$ là nhiễu. **Additive noise**: ảnh đo được là

$$
\hat{I}(i, j) = I(i, j) + n(i, j)
$$

| Loại | Trông thế nào | Mô hình |
|---|---|---|
| **Gaussian noise** (white noise) | Lấm tấm khắp ảnh, nhẹ | $n(i, j)$ theo Gaussian, trung bình 0, độ lệch $\sigma$ |
| **Salt and pepper** | Vài pixel trắng hẳn hoặc đen hẳn | Mỗi pixel, với xác suất nhỏ, bị thay hẳn bằng một giá trị khác, hay gặp nhất là đen hẳn hoặc trắng hẳn |

Hai mô hình này viết thành công thức như sau. Gaussian noise: mỗi $n(i, j)$ rút ngẫu nhiên từ phân phối có mật độ tỉ lệ với $e^{-x^2 / 2\sigma^2}$, nên nhiễu nhỏ gặp thường xuyên, nhiễu lớn thì hiếm. Salt and pepper: với mỗi pixel, rút hai số ngẫu nhiên $t$ và $r$ phân phối đều trong $[0, 1]$, rồi so $t$ với một threshold $l$:

$$
\hat{I}(i, j) =
\begin{cases}
I(i, j) & t < l \\
s_{min} + r\,(s_{max} - s_{min}) & t \ge l
\end{cases}
$$

Ví dụ $l = 0.95$: khoảng 95% pixel giữ nguyên, 5% còn lại bị thay bằng một giá trị ngẫu nhiên trong khoảng từ $s_{min}$ tới $s_{max}$. Có tài liệu gọi hai biến ngẫu nhiên này là $p, q$ thay cho $t, r$. Chúng là một.

![Gaussian noise làm mọi pixel lệch một chút. Salt and pepper noise làm vài pixel sai hẳn thành đen hoặc trắng.](figures/cv12-noise.svg)

> [!tip] Lọc noise nào bằng gì
> Với Gaussian noise, Gaussian blur giúp các sai lệch nhỏ ở những pixel gần nhau bù trừ cho nhau. Với salt and pepper noise, thử dùng **median filter**. Xét cửa sổ $3 \times 3$ gồm $10, 12, 11, 255, 10, 13, 12, 11, 10$. Chỉ một pixel có giá trị 255 đã kéo mean lên $344 / 9 \approx 38$. Sắp các giá trị theo thứ tự tăng dần thì 255 đứng cuối, còn số ở giữa vẫn là $11$. Median filter lấy chính số ở giữa này thay cho giá trị của pixel ở tâm cửa sổ.

Noise quan trọng với edge vì derivative **khuếch đại** noise. Phần dưới sẽ thấy tận mắt.

# Edge là gì

Đưa cho máy một bảng số rồi hỏi viền cái cốc ở đâu. Máy không biết cốc là gì. Thứ duy nhất nó đo được là: đi từ pixel này sang pixel bên cạnh, con số đổi nhiều hay ít. Chỗ đổi nhiều là edge. Có ba từ hay bị dùng lẫn, nên tách riêng:

> [!def] Edge, contour, boundary
> - **Edge**: chỗ độ sáng đổi đáng kể trong một vùng nhỏ, thường nằm ở ranh giới giữa hai vùng khác nhau.
> - **Contour**: các edge được **nối lại** thành một đường. Contour **đóng** bao quanh một vùng, tô kín bên trong nó (filling algorithm) là ra các pixel của vùng. Contour **hở** là một phần ranh giới bị đứt (threshold cao, tương phản yếu) hoặc là nét vẽ, nét chữ.
> - **Boundary**: contour đóng bao quanh một vùng.

## Edge sinh ra từ đâu

Độ sáng của một pixel phụ thuộc vào bề mặt nghiêng thế nào, cách camera bao xa, màu gì và được chiếu sáng ra sao. Một trong bốn thứ đó đổi đột ngột là có edge.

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

Bắt đầu từ trường hợp dễ nhất. Xét một hàng pixel $I(x)$. Edge là chỗ $I$ đổi nhanh, tức là chỗ $|I'(x)|$ **lớn nhất** (bài 0.2).

## Noise phá derivative

![Hàng 9 pixel có noise. Derivative trực tiếp có ba chỗ vượt threshold, hai chỗ là giả. Làm mượt trước bằng kernel 1 2 1 thì chỉ còn đỉnh thật ở giữa.](figures/cv12-smooth.svg)

Hàng pixel $f = [20, 28, 16, 26, 18, 60, 64, 58, 62]$ (vị trí 0 tới 8). Edge thật nằm giữa vị trí 4 và 5. Lấy forward difference $f[x+1] - f[x]$:

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| $f[x+1] - f[x]$ | 8 | **−12** | **10** | −8 | **42** | 4 | −6 | 4 |

Threshold $|\cdot| \ge 10$ cho ba edge, trong đó $-12$ và $10$ là **giả**, sinh ra từ noise.

Cách chữa: trước khi lấy hiệu, thay mỗi pixel bằng trung bình có trọng số của nó với hai hàng xóm, để noise của ba pixel bù trừ bớt cho nhau. Đây là 1-D discrete convolution, $y[t] = \sum_k x[k]\,h[t - k]$: trượt kernel $h$ dọc tín hiệu $x$, ở mỗi vị trí nhân từng cặp rồi cộng (bài 0.5). Dùng kernel $\frac{1}{4}[1, 2, 1]$, ví dụ $s[1] = \frac{20 + 2 \cdot 28 + 16}{4} = 23$:

| $x$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| $s[x]$ | 23 | 21.5 | 21.5 | 30.5 | 50.5 | 61.5 | 60.5 |
| $s[x+1] - s[x]$ | −1.5 | 0 | 9 | **20** | **11** | −1 | |

Hết edge giả. Nhưng edge thật giờ **trải ra** hai vị trí (20 và 11), nên cần thêm bước "chỉ giữ đỉnh" (non-maximum suppression của Canny).

> [!key] Công thức 1D
> 1. Convolve với Gaussian: $s = f * g_\sigma$.
> 2. Lấy derivative: $s'$.
> 3. Tìm cực đại và cực tiểu của $s'$.
> 4. Threshold.

## Derivative theorem of convolution

Công thức 1D ở trên đi qua tín hiệu hai lần: một lần làm mượt, một lần lấy derivative. Ảnh lớn thì mỗi lần đều đắt. Có gộp được thành một lần không? Được, vì derivative và convolution đổi chỗ được:

$$
\frac{d}{dx}(f * g) = f * \frac{dg}{dx}
$$

Ta có thể lấy derivative của Gaussian trước khi xử lý ảnh. Kernel thu được gọi là **derivative of Gaussian**. Chỉ cần tính kernel này **một lần** rồi dùng lại ở mọi vị trí. Mỗi lần convolve ảnh với kernel đó, ta nhận ngay derivative của ảnh đã làm mượt, tiết kiệm được một phép convolution trên toàn ảnh.

Thử ngay với ví dụ trên. Gộp làm mượt $\frac{1}{4}[1, 2, 1]$ với phép lấy hiệu thì được một bộ trọng số duy nhất $\frac{1}{4}[-1, -1, 1, 1]$. Áp vào bốn pixel quanh edge là $26, 18, 60, 64$: $\frac{-26 - 18 + 60 + 64}{4} = 20$. Đúng con số 20 trong bảng, mà chỉ cần trượt một lần.

## Zero-crossing và Laplacian of Gaussian

Tìm đỉnh của $s'$ nghĩa là phải so từng giá trị với hai bên. Có một cách nhìn khác: lên tới đỉnh thì $s'$ đang tăng, qua đỉnh thì $s'$ giảm. Tức là derivative của $s'$ đổi từ dương sang âm.

Với bảng ở trên, $s'$ là $-1.5, 0, 9, 20, 11, -1$. Lấy hiệu thêm một lần nữa được $s''$: $1.5, 9, 11, -9, -12$. Dấu đổi từ $+11$ sang $-9$, ngay tại đỉnh 20.

![Đỉnh của s′ nằm đúng chỗ s″ đổi dấu từ dương sang âm: đó là zero crossing.](figures/cv12-zero.svg)

Đỉnh của $s'$ chính là chỗ $s''$ **đổi dấu** (zero-crossing). Nên cũng có thể convolve với second derivative của Gaussian $g''_\sigma$ rồi tìm zero-crossing. Bản 2D của $g''$ là **Laplacian of Gaussian** (LoG), ở phần dưới.

## Multi-scale

Gaussian có một núm vặn là $\sigma$. Vặn bao nhiêu thì vừa? $\sigma$ nhỏ: giữ được chi tiết nhỏ nhưng còn nhiều noise. $\sigma$ lớn: làm mượt mạnh, chỉ những edge lớn, rõ còn sống sót, và vị trí edge bị xê dịch một chút. Không có $\sigma$ nào đúng cho mọi ảnh. Đó là ý của "multi-scale edge detection": xem edge ở nhiều $\sigma$.

# Point và line detection

Edge không phải kiểu "đổi đột ngột" duy nhất. Một hạt bụi trên sensor là một **điểm** lạc loài. Một vết xước hay một sợi dây điện là một **vạch** mảnh. Điểm, vạch và edge được gom vào một nhóm tên là detection of discontinuities.

Cả ba dùng chung một cách làm. Trượt một mask $3 \times 3$ có tổng bằng 0 lên ảnh, tại mỗi pixel tính response $R$ (nhân từng ô của mask với pixel bên dưới rồi cộng), rồi lấy những chỗ $|R| \ge T$. Mask kiểu này là một high-pass filter: vùng phẳng cho 0, chỗ đổi nhanh cho số lớn.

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

Để nhận ra hướng của mỗi mask chéo, hãy nhìn ba ô mang trọng số 2. Với $R_2$, chúng đi từ dưới trái lên trên phải. Với $R_4$, chúng đi từ trên trái xuống dưới phải. Nếu đổi chiều trục $y$, dấu của góc sẽ đổi nhưng ba ô này vẫn nằm trên cùng vạch cần tìm.

Trong ba loại, edge detection được dùng nhiều nhất, vì điểm lẻ và vạch mảnh ít gặp trong ứng dụng thật. Ý chung của hầu hết edge detector là tính một local derivative operator. Đó là phần tiếp theo.

# Image gradient và Sobel

Trên một hàng pixel, edge chỉ có một kiểu: sáng lên hoặc tối đi khi đi sang phải. Trên ảnh 2D, edge còn có **hướng**: dọc, ngang hay chéo. Một con số derivative không nói được cả độ mạnh lẫn hướng. Cần hai số: độ sáng đổi bao nhiêu khi đi sang phải, và đổi bao nhiêu khi đi xuống. Đó là hai partial derivative. Gom lại thành **gradient** (bài 0.2):

$$
\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right) = (G_x, G_y)
$$

- **Edge strength** = gradient magnitude: $\|\nabla f\| = \sqrt{G_x^2 + G_y^2}$, trong Canny hay dùng bản xấp xỉ $|G_x| + |G_y|$.
- **Gradient direction**: $\theta = \tan^{-1}(G_y / G_x)$. Gradient chỉ về phía **sáng hơn**.
- **Edge chạy vuông góc** với gradient.

## Prewitt và Sobel

Ảnh số là một bảng số rời rạc nên không lấy derivative theo kiểu giải tích được. Có hai lối: dựng lại một ảnh liên tục rồi lấy gradient, hoặc lấy hiệu các pixel kề nhau (finite difference). Thực tế ai cũng dùng lối thứ hai. Hiệu đơn giản nhất là central difference $[-1, 0, 1]$, nhưng nó chỉ nhìn một hàng nên nhạy với noise. Hai mask $3 \times 3$ phổ biến vừa lấy derivative theo một trục vừa **làm mượt theo trục kia**:

$$
\text{Prewitt: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
\qquad
\text{Sobel: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},
\;
G_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

Để tính $G_x$, ta lấy hiệu giữa pixel bên phải và pixel bên trái trên từng hàng. Prewitt cộng ba hiệu với trọng số bằng nhau để giảm ảnh hưởng của noise. Sobel cho hiệu ở hàng giữa trọng số 2 vì hàng này đi qua pixel đang xét. Đó là lý do ta có thể tách mask Sobel thành hai phần, làm mượt theo chiều dọc với $[1, 2, 1]$ và lấy derivative theo chiều ngang với $[-1, 0, 1]$.

> [!warn] Quy ước trục y
> Trong ảnh này, trục $y$ **chỉ xuống**. Mask $G_y$ lấy tổng có trọng số của hàng dưới trừ đi tổng có trọng số của hàng trên. Vì vậy, $G_y > 0$ nghĩa là phía dưới sáng hơn. Khi $G_y < 0$, gradient có thành phần hướng lên trên.

## Tính tay Sobel

![Patch 3 nhân 3 có edge chéo, sáng ở dưới phải. Gradient chỉ xuống phải 45 độ, edge chạy vuông góc với gradient.](figures/cv12-sobel.svg)

Patch $P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}$. Nhân từng ô với mask rồi cộng (correlation, cách tính tay thường dùng):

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

Sobel cần hai mask, và edge nó cho ra dày vài pixel (nhớ ví dụ 1D: cả 20 lẫn 11 đều vượt threshold). Ở phần 1D ta đã thấy một lối khác: second derivative đổi dấu đúng tại edge. Phần này đưa lối đó lên 2D.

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

> [!warn] Ký hiệu khác nhau
> Trong *Digital Image Processing*, chương 3, Gonzalez và Woods trình bày cả hai quy ước dấu cho Laplacian. Bài này dùng mask có tâm âm như trên. Đổi dấu mọi hệ số thì mask 4-neighbour có $4$ ở tâm và $-1$ ở bốn ô kề. Mask 8-neighbour có $8$ ở tâm và $-1$ ở cả tám ô xung quanh, đúng bằng mask point detection. Mọi response đều đổi dấu cùng lúc, nên hai pixel có response trái dấu vẫn trái dấu. Vị trí zero-crossing giữ nguyên.

> [!ex] Tính tay
> Hàng giữa của một ảnh có step edge, các hàng trên dưới giống hệt: $\ldots, 10, 10, 50, 50, \ldots$. Với mask 4-neighbour:
> tại pixel 10 sát edge: $10 + 10 + 10 + 50 - 4 \cdot 10 = 40$; tại pixel 50 sát edge: $50 + 50 + 50 + 10 - 4 \cdot 50 = -40$.
> Dấu đổi từ $+40$ sang $-40$: edge nằm giữa hai pixel đó.

> [!warn] Laplacian rất nhạy với noise
> Second derivative khuếch đại noise còn mạnh hơn first derivative. Không bao giờ dùng Laplacian trần trên ảnh thật, luôn làm mượt trước.

## Laplacian of Gaussian (LoG, Marr-Hildreth)

Laplacian trần thì sợ noise. Gaussian thì trị noise. Ghép hai thứ lại là ý của Marr và Hildreth (1980): làm mượt bằng Gaussian rồi lấy Laplacian. Theo derivative theorem, hai bước gộp thành một kernel $\nabla^2 g_\sigma$:

$$
g_\sigma(x, y) = \frac{1}{2\pi\sigma^2}\, e^{-\frac{x^2 + y^2}{2\sigma^2}},
\qquad
\nabla^2 g_\sigma = \frac{x^2 + y^2 - 2\sigma^2}{\sigma^4}\, g_\sigma
$$

Ở tâm ($x = y = 0$) kernel âm. Ra xa quá bán kính $\sqrt{2}\,\sigma$ thì nó dương, rồi tắt dần về 0. Hình dạng đó là cái "mũ Mexico" lộn ngược. Nên đặt ba filter 2D cạnh nhau để so: Gaussian (làm mượt), derivative of Gaussian (tìm edge theo một hướng) và Laplacian of Gaussian (tìm edge mọi hướng). Bản số $5 \times 5$ thường gặp:

$$
\begin{bmatrix}
0 & 0 & 1 & 0 & 0 \\
0 & 1 & 2 & 1 & 0 \\
1 & 2 & -16 & 2 & 1 \\
0 & 1 & 2 & 1 & 0 \\
0 & 0 & 1 & 0 & 0
\end{bmatrix}
$$

Tổng các số bằng 0, nên vùng phẳng cho kết quả 0. Số giữa âm ($-16$), vòng ngoài dương, đúng hình dạng vừa tả.

**Tìm zero-crossing đơn giản**: tô trắng mọi giá trị dương, tô đen mọi giá trị âm, edge là ranh giới đen trắng.

| | Gradient (Sobel) | Zero-crossing (LoG) |
|---|---|---|
| Derivative | Bậc 1, tìm đỉnh | Bậc 2, tìm chỗ đổi dấu |
| Hướng edge | Có ($\theta$) | Không |
| Edge | Dày, cần làm mỏng | **Mỏng** sẵn (1 pixel) |
| Đặc điểm | | Tạo nhiều **vòng kín** (closed loops), trông như mì spaghetti |
| Noise | Vừa | Nhạy hơn |

> [!tip] DoG
> Hiệu của hai Gaussian blur với $\sigma$ khác nhau (Difference of Gaussians) xấp xỉ LoG mà rẻ hơn. Cách "edge detection by subtraction" (ảnh làm mượt trừ ảnh gốc) là cùng ý: phần bị làm mượt mất chính là phần tần số cao, tức edge và chi tiết. Viết thành filter: lấy ảnh làm mượt trừ ảnh gốc là convolve ảnh với kernel "Gaussian trừ delta function" (kernel Gaussian bị trừ 1 ở ô giữa). Kernel đó âm mạnh ở giữa, dương nhẹ xung quanh, trông giống LoG.

# Canny edge detector

Tới đây đã có đủ đồ nghề: Gaussian để trị noise, Sobel để đo độ mạnh và hướng. Nhưng đem threshold thẳng gradient magnitude thì kết quả vẫn xấu theo hai kiểu. Edge dày vài pixel. Và threshold cao thì edge đứt khúc ở chỗ tương phản yếu, threshold thấp thì đầy đốm noise.

Canny (1986) sửa cả hai chỗ. Ông đặt ra ba tiêu chí cho một edge detector tốt rồi thiết kế thuật toán theo đó:

1. **Good detection**: bắt đủ edge thật, ít edge giả.
2. **Good localization**: edge tìm được nằm sát vị trí thật.
3. **Single response**: mỗi edge chỉ cho **một** đường, không dày nhiều pixel.

## Năm bước

| Bước | Làm gì | Vì sao |
|---|---|---|
| 1. Image smoothing | Convolve với Gaussian | Bớt noise, tránh edge giả |
| 2. Gradient computation | Sobel ra $G_x, G_y$, magnitude | Tìm chỗ đổi mạnh |
| 3. Gradient direction | $\theta = \tan^{-1}(G_y/G_x)$, làm tròn về 0°, 45°, 90°, 135° | Để biết so sánh với hàng xóm nào |
| 4. Non-maximum suppression | Giữ pixel chỉ khi nó lớn hơn **cả hai** hàng xóm **theo hướng gradient** | Edge mỏng 1 pixel (single response) |
| 5. Hysteresis | Hai threshold high, low, giữ edge yếu nếu nối với edge mạnh | Edge liền mạch, bỏ đốm lẻ |

Gaussian $5 \times 5$ quen thuộc ($\sigma = 1.4$):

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

Ta đo góc $\theta$ của **gradient** từ trục $x$. Khi $G_x$ khác 0, $\theta = \tan^{-1}(G_y / G_x)$ cho ta hướng của đường thẳng dọc theo gradient, tính theo mod 180°. Muốn biết gradient chỉ về phía nào trên đường đó, dùng $\text{atan2}(G_y, G_x)$. Hàm này xét dấu của cả hai thành phần và xử lý được cả gradient thẳng đứng. Nếu cả hai thành phần đều bằng 0 thì pixel đó không có hướng gradient xác định.

Để làm mỏng edge, ta cần tìm đỉnh của gradient magnitude khi đi **ngang qua bề rộng của edge**. Vì vậy non-maximum suppression so pixel đang xét với hai hàng xóm **dọc theo gradient**, mỗi bên một ô. Chẳng hạn, nếu edge chạy dọc, ta đi ngang qua nó và so với ô bên trái và ô bên phải.

## Làm tròn hướng

Một pixel chỉ có 8 hàng xóm, nên chỉ có 4 đường thẳng đi qua nó: ngang, dọc và hai đường chéo. Gradient thì có thể chỉ theo góc bất kỳ, ví dụ $31°$. Muốn so với hàng xóm thì phải làm tròn góc về một trong 4 đường đó.

| $\theta$ (gradient, lấy theo mod 180°) | Hướng | So với hai hàng xóm |
|---|---|---|
| $[0°, 22.5°)$ hoặc $[157.5°, 180°)$ | 0° | Trái và phải |
| $[22.5°, 67.5°)$ | 45° | Hai ô chéo |
| $[67.5°, 112.5°)$ | 90° | Trên và dưới |
| $[112.5°, 157.5°)$ | 135° | Hai ô chéo còn lại |

Hai ô chéo nào ứng với 45° phụ thuộc vào trục $y$ chỉ lên hay xuống. Cứ nhớ nguyên tắc: hai ô nằm trên đường thẳng đi qua pixel theo hướng gradient.

Ví dụ $G_x = 100$, $G_y = 60$: $\theta = \tan^{-1}(0.6) \approx 31°$, thuộc nhóm 45°. Góc âm thì cộng 180° trước: $-135°$ thành $45°$, vì hai hướng ngược nhau nằm trên cùng một đường thẳng.

![Non-maximum suppression: theo nhóm góc của gradient (mũi tên đỏ), pixel vàng được so với hai hàng xóm xanh nằm trên đường gradient.](figures/cv12-nms-dir.svg)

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

Cụ thể: mỗi khi thêm một pixel vào edge, quét các hàng xóm của nó, hàng xóm nào nằm giữa low và high thì thêm vào, rồi lại quét tiếp từ pixel vừa thêm (đệ quy).

> [!key] Vì sao cần hai threshold
> Một threshold cao thì edge bị đứt khúc ở đoạn tương phản yếu. Một threshold thấp thì nhặt cả noise. Hysteresis lấy edge mạnh làm "hạt giống" rồi cho edge lan theo các pixel yếu nối liền. Canny gợi ý high gấp 2 tới 3 lần low.

# Contour

Edge detector cho một đống pixel rời. Bước tiếp theo là nối chúng thành đường và lưu cho gọn.

## Một contour tốt cần gì

- **Efficiency**: gọn, ít số.
- **Accuracy**: bám sát edge thật. Ba thứ quyết định accuracy là dạng đường cong dùng làm mô hình, chất lượng của thuật toán fit, và độ chính xác của vị trí edge đầu vào.
- **Effectiveness**: tiện cho các bước xử lý sau (nhận dạng, đo đạc).

Cách đơn giản nhất là **danh sách có thứ tự các edge pixel**: chính xác bằng đúng edge, nhưng tốn chỗ nhất và khó dùng. Cách mạnh hơn là **fit một đường cong** có công thức (đoạn thẳng, cung tròn): sai số edge được lấy trung bình bớt đi, gọn hơn, tiện hơn.

## Khái niệm cơ bản

- **Edge list**: dãy có thứ tự các edge point (hoặc edge fragment). Contour là một edge list, hoặc là đường cong dùng để biểu diễn edge list đó.
- Contour là dãy pixel **8-connected** (mỗi pixel có 8 hàng xóm: 4 cạnh và 4 chéo), từ pixel nào cũng đi tới được pixel khác trong contour.
- **Open contour**: có hai đầu, mỗi đầu chỉ có một hàng xóm. **Closed contour**: không có đầu, mọi pixel có đúng hai hàng xóm.
- **Contour length** tính bằng tổng độ dài các bước liên tiếp. Đi ngang hoặc dọc là đi 1 đơn vị. Đi chéo là đi theo đường chéo của ô vuông cạnh 1, nên theo định lý Pythagoras, mỗi bước chéo dài $\sqrt{2}$.
- **Interpolation**: đường cong đi **qua** các điểm. **Approximation**: đi **gần** các điểm, không bắt buộc qua.

## Hình học của đường cong (mức C)

Muốn nói một contour dài bao nhiêu, cong nhiều hay ít, ngoằn ngoèo cỡ nào thì cần vài thước đo. Đọc qua danh sách dưới đây là đủ.

- Ba cách viết: explicit $y = f(x)$, implicit $f(x, y) = 0$, parametric $(x(u), y(u))$.
- Độ dài cung: $\int_{u_1}^{u_2} \sqrt{x'(u)^2 + y'(u)^2}\, du$. Unit tangent $t(u) = p'(u) / \|p'(u)\|$. Normal được viết là derivative của tangent, $n(u) = p''(u)$. Điều này đúng khi tham số $u$ là độ dài cung.
- Trên contour số: **left k-slope** là hướng từ $p_{i-k}$ tới $p_i$, **right k-slope** từ $p_i$ tới $p_{i+k}$, **k-curvature** là hiệu hai hướng đó. Lấy $k > 1$ để bớt nhiễu bậc thang. Ví dụ $k = 2$ với $p_{i-2} = (0, 0)$, $p_i = (2, 0)$, $p_{i+2} = (4, 2)$: left slope là $0°$, right slope là $45°$, k-curvature là $45°$.
- Độ dài $S = \sum_{i=2}^{n} \sqrt{(x_i - x_{i-1})^2 + (y_i - y_{i-1})^2}$, khoảng cách hai đầu $D$. Tỉ số $S/D$ đo độ "ngoằn ngoèo": đường thẳng thì $S/D = 1$. Ví dụ đường đi $(0, 0)$, $(3, 0)$, $(3, 4)$: $S = 3 + 4 = 7$, $D = 5$, $S/D = 1.4$.

# Chain code

Một contour 1000 pixel mà lưu tọa độ thì tốn 2000 con số. Nhưng các pixel liên tiếp luôn kề nhau: biết pixel trước thì pixel sau chỉ có 8 khả năng, 3 bit là đủ. Nên thay vì lưu tọa độ mọi pixel, chỉ lưu **pixel đầu** và **hướng đi** tới từng pixel kế tiếp. Có 8 hướng, đánh số 0 tới 7 (Freeman chain code):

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

## Normalization (mức B, theo Gonzalez và Woods)

- **Phụ thuộc điểm bắt đầu**: xoay vòng dãy code sao cho được số nhỏ nhất. Dãy 0 7 6 4 3 2 xoay ra 076432, 764320, ..., nhỏ nhất là 076432.
- **Phụ thuộc phép xoay**: dùng **first difference**, số bước xoay ngược chiều kim đồng hồ giữa hai code liên tiếp, $(c_i - c_{i-1}) \bmod 8$, coi dãy là vòng tròn. Với 0 7 6 4 3 2: $(0 - 2) \bmod 8 = 6$, rồi $7, 7, 6, 7, 7$. Xoay hình $90°$ thì mọi code cộng 2, first difference không đổi. Thử: cộng 2 (mod 8) vào 0 7 6 4 3 2 được 2 1 0 6 5 4, first difference của nó vẫn là $6, 7, 7, 6, 7, 7$.
- Làm cả hai: xoay vòng dãy first difference về số nhỏ nhất, được **shape number**. Ở đây là 677677.

> [!key] Nhược điểm của chain code
> Phụ thuộc điểm bắt đầu, chỉ có 8 hướng, nhạy với noise (một pixel lệch đổi cả code).

# Slope representation (Ψ-s plot)

Chain code chỉ biết 8 hướng. Một đường tròn bị ép vào 8 hướng thì thành bậc thang. Nếu cho phép góc bất kỳ thì sao?

Bản "liên tục" của chain code: đi dọc contour, tại mỗi điểm ghi **góc tangent** $\psi$ theo **độ dài cung** $s$ đã đi, rồi vẽ $\psi$ theo $s$.

- Đoạn thẳng là đoạn nằm ngang trên plot (góc không đổi). Góc nhọn là bước nhảy. Cung tròn là đoạn dốc đều.
- Đổi điểm bắt đầu: plot **dịch theo trục $s$**. Xoay vật: plot **dịch theo trục $\psi$**.
- Contour đóng cho plot **tuần hoàn**.
- Không chịu noise tốt lắm.

> [!ex] Ψ-s plot của một hình vuông
> Hình vuông cạnh 10, bắt đầu ở góc trên bên trái, đi theo chiều kim đồng hồ. Sang phải: $\psi = 0°$ khi $s$ từ 0 tới 10. Xuống: $\psi = -90°$ khi $s$ từ 10 tới 20. Sang trái: $-180°$ từ 20 tới 30. Lên: $-270°$ từ 30 tới 40.
>
> Plot là bốn bậc thang, mỗi bậc dài 10, mỗi lần tụt $90°$. Xoay hình vuông $30°$ thì cả bốn bậc dịch $30°$ theo trục $\psi$. Bắt đầu ở giữa cạnh trên thì plot dịch 5 theo trục $s$. Đi hết một vòng, $\psi$ đổi đúng $360°$ rồi lặp lại: plot tuần hoàn.
>
> Với một đường tròn bán kính $r$, plot là một đường dốc đều, cứ đi được $r$ thì góc đổi 1 radian. Độ dốc của Ψ-s plot chính là curvature.

![Ψ-s plot của hình vuông cạnh 10 đi theo chiều kim đồng hồ: bốn bậc thang, mỗi bậc tụt 90°. Xoay hình vuông 30° thì cả plot dịch theo trục ψ.](figures/cv12-psi-s.svg)

**Slope density function**: histogram các góc tangent dọc contour. So khớp (correlation) histogram của mẫu với của ảnh để tìm **hướng xoay** của vật, có ích cho nhận dạng.

# Curve fitting

Chain code và Ψ-s plot vẫn giữ lại thông tin của mọi pixel. Nhưng một cạnh bàn thẳng dài 300 pixel thật ra chỉ cần hai đầu mút là tả xong. Curve fitting thay cả dãy edge point bằng vài đường có công thức.

Bốn mô hình, từ đơn giản tới phức tạp: **line segments**, **circular arcs**, **conic sections** (ellipse, parabola, hyperbola, bậc 2), **cubic splines** (bậc 3, cho đường cong trơn). Mô hình càng phức tạp thì càng ít đoạn để biểu diễn cùng một contour. Lúc nào dùng cái nào: line segments hợp khi ảnh gồm các đường thẳng và là điểm xuất phát để fit các mô hình khác, circular arcs tiện để ước lượng curvature, cubic splines hợp với đường cong trơn.

## Đo độ khớp

Fit xong thì cần một con số nói fit tốt hay tệ. Mọi phương pháp đều dựa vào sai số giữa đường fit và các edge point. Gọi $d_i$ là khoảng cách từ edge point $i$ tới đường fit, $L$ là độ dài đường.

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

> [!ex] Tính bốn đại lượng
> Đoạn thẳng từ $(2, 3)$ tới $(6, 0)$, dài $L = D = 5$. Hai edge point ở giữa là $(4, 2.5)$ và $(5, 1)$, cách đoạn thẳng $0.8$ và $0.2$ (phép tính nằm trong ví dụ polyline splitting bên dưới).
>
> Maximum absolute error $= 0.8$. Mean squared error $= \frac{0.64 + 0.04}{2} = 0.34$. Normalized maximum error $= 0.8 / 5 = 0.16$.
>
> Ba đoạn nối bốn điểm có độ dài lần lượt xấp xỉ $2.06$, $1.80$ và $1.41$. Cộng độ dài ba đoạn rồi mới làm tròn tổng, ta được $S \approx 5.28$, nên $S / D \approx 1.06$. Gần 1, tức đoạn contour này gần thẳng.

## Polyline splitting (top-down)

Một **polyline** là dãy line segment nối đuôi nhau. Hai đầu mỗi đoạn là edge point lấy từ edge list gốc, chỗ hai đoạn nối nhau gọi là **vertex**. Polyline tiết kiệm hơn nhiều so với lưu mọi edge point, và chia đoạn càng nhỏ thì sai số càng nhỏ tùy ý. Câu hỏi là đặt vertex ở đâu. Có bốn cách: splitting, merging, split and merge, hop-along.

Cách đầu tiên đi từ trên xuống: bắt đầu bằng một đoạn thật thô rồi cắt dần ở chỗ sai nhất. Nó còn có tên là thuật toán Ramer-Douglas-Peucker.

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

Nếu phóng to contour, khoảng cách từ mỗi điểm tới đoạn thẳng cũng tăng theo. Muốn quyết định cắt hay giữ dựa vào sai số tương đối, ta dùng **normalized maximum error**. Chia khoảng cách lớn nhất cho độ dài của chính đoạn đang xét, rồi so tỉ số đó với threshold. Điểm xa nhất vẫn là điểm cũ vì mọi khoảng cách trên cùng một đoạn đều được chia cho cùng một số. Với ví dụ trên và threshold normalized $0.1$: $P_0P_5$ có $3 / 6 = 0.5$, cắt. $P_0P_2$ có $0.28 / 3.61 \approx 0.08$, giữ. $P_2P_5$ có $0.8 / 5 = 0.16$, cắt. $P_3P_5$ có $0.16 / 3.20 \approx 0.05$, giữ. Kết quả vẫn là $P_0 P_2 P_3 P_5$.

Với **open contour**, ta đã có hai đầu mút để nối. Với **closed contour**, đi hết một vòng lại về đúng điểm đầu. Nối điểm đầu với điểm cuối lúc này sẽ cho một đoạn có độ dài bằng 0, nên không thể dùng độ dài ấy để tính normalized maximum error.

Ta chọn hai điểm xa nhau nhất trên closed contour. Hai điểm này chia contour thành hai phần, mỗi phần có hai đầu mút riêng biệt. Ta áp dụng splitting cho từng phần như với open contour rồi ghép hai polyline lại thành một vòng kín.

## Các cách khác

Splitting nhìn cả contour rồi mới cắt. Ba cách còn lại đi dọc contour và quyết định dần, hoặc trộn cả hai lối.

- **Segment merging (bottom-up)**: bắt đầu từ hai điểm đầu, thêm dần điểm vào đoạn hiện tại (cập nhật đường bằng least squares) cho tới khi có điểm lệch quá xa thì mở đoạn mới.
- **Split and merge**: cắt như trên, rồi cho phép **gộp** hai đoạn kề nhau nếu gộp lại vẫn đủ sát. Xen kẽ cắt và gộp tới khi không đổi nữa.
- **Hop-along**: cửa sổ trượt $k$ điểm. Fit đoạn từ điểm đầu tới điểm cuối cửa sổ. Sai số lớn thì thu cửa sổ về tới điểm lệch nhất. Fit được thì so hướng với đoạn trước, gần cùng hướng thì gộp. Rồi trượt cửa sổ tiếp.
- **Circular arcs**: thay vài đoạn thẳng liên tiếp bằng một cung tròn qua điểm đầu, điểm cuối và một điểm giữa. Tiện khi cần ước lượng curvature.
- **Conic sections và cubic splines**: biểu diễn contour phức tạp bằng ít đoạn hơn. Conic fit được qua ba vertex của polyline.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> Given the patch $\begin{bmatrix} 100 & 100 & 100 \\ 100 & 100 & 100 \\ 20 & 20 & 20 \end{bmatrix}$.
> (a) Compute Sobel $G_x$, $G_y$ at the centre, the magnitude (both formulas), the gradient direction and the edge direction.
> (b) In Canny, which two neighbours does this pixel compare with during non-maximum suppression?
> (c) Compute the Laplacian (4-neighbour mask) at the centre.

## Lời giải

(a) $G_x = (100 + 200 + 20) - (100 + 200 + 20) = 0$. $G_y = (20 + 40 + 20) - (100 + 200 + 100)$ $= 80 - 400 = -320$.

Magnitude $= 320$, xấp xỉ $|G_x| + |G_y| = 320$. Vì $G_x = 0$ nên gradient thẳng đứng. Trục $y$ chỉ xuống nên $G_y < 0$ nghĩa là phía trên sáng hơn. Gradient chỉ **lên trên** và edge nằm **ngang**. Dùng $\text{atan2}(-320, 0)$ ta được góc $-90°$. Tránh viết $\theta = \tan^{-1}(-320 / 0) = -90°$ vì phép chia cho 0 không xác định.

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

Tự làm ra giấy trước rồi mới mở lời giải.

1. Apply the Sobel operator to the centre of $\begin{bmatrix} 50 & 50 & 50 \\ 50 & 50 & 10 \\ 50 & 10 & 10 \end{bmatrix}$. Give $G_x$, $G_y$, the magnitude ($\sqrt{G_x^2 + G_y^2}$ and $|G_x| + |G_y|$) and the gradient direction. Which way does the edge run?
2. For the patch $\begin{bmatrix} 10 & 10 & 10 \\ 10 & 50 & 10 \\ 10 & 10 & 10 \end{bmatrix}$, compute the 4-neighbour Laplacian and the point-detection response at the centre. Is it a point if $T = 200$?
3. One row of gradient magnitudes is $[20, 65, 80, 75, 30, 50, 40]$ and the gradient is horizontal at every pixel. Apply non-maximum suppression along the row (ignore the two end values), then hysteresis with high $= 70$, low $= 40$, assuming every pixel in the other rows is 0. Which positions remain?
4. A contour starts at a pixel and has chain code $0\,0\,7\,6\,4\,4\,3\,2$. Is it closed? What is its length? Give its first difference.
5. Apply polyline splitting with threshold 1 to the points $(0, 0), (1, 1), (2, 3), (3, 1), (4, 0)$. Which vertices remain? What is the normalized maximum error of the very first line?

> [!sol] Câu 1
> $G_x = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50)$ $= 80 - 200 = -120$.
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

# Đi sâu hơn: vì sao lại là Gaussian

Ở ví dụ 1D, ta cho pixel giữa trọng số lớn hơn hai pixel bên cạnh. Nếu cho cả ba pixel trọng số bằng nhau thì sao? Box filter $\frac{1}{3}[1, 1, 1]$ cũng làm giảm noise. Để hiểu vì sao thường chọn Gaussian, ta sẽ so hai cách đặt trọng số trên cùng một hàng pixel, rồi xét chi phí tính toán và cách thay đổi scale.

**1. Box filter để lọt noise nhanh.** Lấy loại noise khó chịu nhất, nhảy lên xuống ở từng pixel: $0, 10, 0, 10, 0, 10$. Giá trị thật là 5 ở mọi chỗ.

| Filter | Tại pixel 10 | Tại pixel 0 | Kết quả |
|---|---|---|---|
| Box $\frac{1}{3}[1, 1, 1]$ | $\frac{0 + 10 + 0}{3} \approx 3.3$ | $\frac{10 + 0 + 10}{3} \approx 6.7$ | Vẫn nhảy, lại còn đảo ngược |
| $\frac{1}{4}[1, 2, 1]$ | $\frac{0 + 20 + 0}{4} = 5$ | $\frac{10 + 0 + 10}{4} = 5$ | Phẳng lì, đúng 5 |

Box filter cắt gọn ở mép cửa sổ, và cú cắt gắt đó làm một phần dao động nhanh lọt qua. Gaussian giảm trọng số từ từ ra xa nên không bị vậy. Kernel $\frac{1}{4}[1, 2, 1]$ là bản Gaussian nhỏ nhất.

**2. Tách được thành hai lượt 1D (separable).** Gaussian 2D bằng một cột nhân một hàng:

$$
\frac{1}{4}\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix}
\cdot
\frac{1}{4}\begin{bmatrix} 1 & 2 & 1 \end{bmatrix}
=
\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}
$$

Nên thay vì trượt mask 2D, ta làm mượt theo hàng rồi làm mượt theo cột. Kết quả giống hệt mà rẻ hơn: mask $5 \times 5$ tốn 25 phép nhân mỗi pixel, hai lượt 1D chỉ tốn 10. Mask $31 \times 31$ thì 961 so với 62.

Sobel cũng tách được, và tách ra là thấy nó làm gì:

$$
\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix}
\begin{bmatrix} -1 & 0 & 1 \end{bmatrix}
=
\begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}
$$

Cột $[1, 2, 1]$ làm mượt theo chiều dọc, hàng $[-1, 0, 1]$ lấy derivative theo chiều ngang. Sobel là một derivative of Gaussian thu nhỏ.

**3. Gaussian nối Gaussian vẫn là Gaussian.** Làm mượt bằng $[1, 2, 1]$ hai lần liên tiếp bằng làm mượt một lần với $[1, 4, 6, 4, 1]$ (chia 16), lại là một kernel hình chuông, rộng hơn. Tổng quát: blur với $\sigma_1$ rồi blur tiếp với $\sigma_2$ bằng đúng một lần blur với $\sqrt{\sigma_1^2 + \sigma_2^2}$. Áp mask $\sigma = 1.4$ ở trên hai lần thì được $\sigma \approx 1.98$. Nhờ vậy muốn xem ảnh ở nhiều scale chỉ cần blur thêm từng chút, không phải làm lại từ đầu. Image pyramid và SIFT dựa vào tính chất này.

**4. Tăng $\sigma$ không sinh ra edge mới.** Phần multi-scale nói: $\sigma$ càng lớn thì càng ít edge sống sót. Câu đó ngầm cần một điều: làm mượt mạnh hơn chỉ được **xóa** edge, không được đẻ ra edge chưa từng có. Với tín hiệu 1D người ta đã chứng minh Gaussian là kernel duy nhất bảo đảm điều này (lý thuyết scale-space, Witkin 1983 và Babaud cùng cộng sự 1986).

Thêm một ý từ chính Canny: với step edge lẫn Gaussian noise, filter tối ưu theo ba tiêu chí của ông gần trùng với derivative of Gaussian. Nên bước 1 và 2 của Canny không phải chọn bừa.

# Đi sâu hơn: Hough transform, từ edge pixel tới đường thẳng

Phần contour của bài nối các edge pixel theo thứ tự rồi fit polyline. Cách đó cần edge liền mạch. Một vạch kẻ đường bị xe che mất một khúc, hoặc vốn là vạch đứt nét, sẽ vỡ thành nhiều mảnh rời, không còn thứ tự nào để đi theo. Vậy làm sao biết các mảnh đó cùng thuộc một đường thẳng?

Hough transform không cần thứ tự. Mỗi edge pixel **bỏ phiếu** cho mọi đường thẳng có thể đi qua nó. Đường nào gom được nhiều phiếu nhất thì đó là đường có thật.

**Ghi một đường thẳng bằng hai số.** Dạng $y = mx + b$ hỏng với đường thẳng đứng vì $m$ vô cùng. Dùng dạng này thay thế:

$$
\rho = x\cos\theta + y\sin\theta
$$

$\rho$ là khoảng cách từ gốc tọa độ tới đường thẳng, $\theta$ là góc của normal vector. Mỗi cặp $(\theta, \rho)$ là một đường.

**Thuật toán.**

1. Chia các giá trị $(\theta, \rho)$ thành một lưới ô. Mỗi ô là một bộ đếm bắt đầu từ 0. Lưới này gọi là accumulator.
2. Với mỗi edge pixel $(x, y)$ và mỗi $\theta$ trong lưới: tính $\rho$, cộng 1 vào ô $(\theta, \rho)$.
3. Ô nhiều phiếu nhất (hoặc mọi ô vượt một threshold) là đường thẳng tìm được.

**Bỏ phiếu bằng tay.**

Bốn edge pixel: $(1, 1)$, $(2, 2)$, $(3, 3)$ và một pixel noise $(3, 1)$. Chỉ thử bốn góc. Mỗi ô của bảng là $\rho$ tính được:

| Pixel | $0°$ | $45°$ | $90°$ | $135°$ |
|---|---|---|---|---|
| $(1, 1)$ | 1 | 1.41 | 1 | **0** |
| $(2, 2)$ | 2 | 2.83 | 2 | **0** |
| $(3, 3)$ | 3 | 4.24 | 3 | **0** |
| $(3, 1)$ | 3 | 2.83 | 1 | −1.41 |

Ví dụ pixel $(3, 1)$ ở $45°$: $(3 + 1) \cdot 0.707 = 2.83$.

Ô $(135°, 0)$ nhận 3 phiếu. Không ô nào khác quá 2 phiếu. Vậy đường tìm được là $x\cos 135° + y\sin 135° = 0$, tức $y = x$. Đúng đường đi qua ba pixel đầu. Pixel noise không phá được kết quả.

![Hough transform: mỗi pixel bỏ phiếu cho mọi đường (θ, ρ) đi qua nó. Ô (135°, 0) được 3 phiếu, đó là đường y = x.](figures/cv12-hough.svg)

Ba điều đáng nhớ:

- Trong không gian $(\theta, \rho)$, mỗi pixel vẽ ra một đường hình sin. Các pixel thẳng hàng cho các đường sin cắt nhau tại một điểm. Tìm đường thẳng trở thành tìm điểm cao nhất trong accumulator.
- Edge đứt khúc hay bị che chỉ làm mất vài phiếu, đường vẫn thắng. Đây là điểm mạnh so với fit polyline.
- Sobel đã cho hướng gradient ở mỗi pixel, và gradient vuông góc với edge, tức trùng hướng normal vector. Nên mỗi pixel chỉ cần bỏ phiếu cho các $\theta$ gần hướng gradient của nó: nhanh hơn và ít phiếu rác hơn.

Cùng ý tưởng dùng được cho hình tròn (ba tham số: tâm và bán kính, accumulator 3D). Trong OpenCV là `cv2.HoughLines` và `cv2.HoughCircles`, thường chạy ngay sau `cv2.Canny`.

# Đi sâu hơn: edge detector học từ dữ liệu

Canny chỉ nhìn độ sáng đổi trong một cửa sổ nhỏ. Bãi cỏ hay bộ lông ngựa vằn cho ra hàng nghìn edge mà không ai coi là viền vật. Ngược lại, vai áo trắng trước bức tường trắng gần như không đổi độ sáng, nhưng người nhìn vẫn thấy viền. Viền mà người thấy phụ thuộc vào việc hiểu vật thể, không chỉ vào gradient.

Lối thoát là cho máy học từ ảnh đã có người vẽ viền sẵn. Bộ dữ liệu chuẩn là BSDS500 của Berkeley: 500 ảnh, mỗi ảnh được vài người vẽ boundary bằng tay. Đại diện quen thuộc nhất là **HED** (Holistically-Nested Edge Detection, Xie và Tu, 2015). Nó đưa cả ảnh qua một CNN (VGG-16) và xuất thẳng ra edge map. HED lấy output ở năm tầng nông sâu khác nhau: tầng nông thấy chi tiết nhỏ, tầng sâu hiểu vật thể. Mỗi tầng đều bị chấm điểm khi train, rồi năm kết quả được trộn lại. Đó chính là multi-scale của bài này, chỉ khác là các filter và cách trộn đều do máy tự học. Trên BSDS500, điểm F của Canny vào khoảng 0.60, HED đạt 0.78, còn người với nhau khoảng 0.80. Các model sau đó đã vượt mức của người trên bộ dữ liệu này.

Canny vẫn chưa bị bỏ: không cần train, chạy rất nhanh, hành vi đoán trước được, và vẫn là bước đầu của nhiều pipeline như Hough transform ở trên.

# Đọc thêm

- Gonzalez và Woods, *Digital Image Processing* (bản 4), chương 10 (point, line, edge detection, Canny, LoG) và chương 11 (chain code, polygonal approximation). Các mask point và line trong bài lấy từ đây.
- Jain, Kasturi và Schunck, *Machine Vision* (1995), chương 5 (edge detection) và chương 6 (contours). Phần contour của bài này gần như theo đúng chương 6.
- Szeliski, *Computer Vision: Algorithms and Applications* (bản 2), mục 7.2 (edges và contour tracking).
- John Canny, *A Computational Approach to Edge Detection*, IEEE TPAMI 1986.
- Marr và Hildreth, *Theory of Edge Detection*, 1980: nguồn gốc của LoG và zero-crossing.
- CMU 16-385, *Image gradients and edges* và *Hough transform*. Stanford CS131, *Edge detection* và *Lines* (Hough, RANSAC).
- Torralba, Isola và Freeman, *Foundations of Computer Vision* (MIT Press, 2024), các chương về linear filters và image derivatives.
- Forsyth và Ponce, *Computer Vision: A Modern Approach*, các chương về linear filters và edge detection.
- Duda và Hart, *Use of the Hough Transformation to Detect Lines and Curves in Pictures*, 1972.
- Xie và Tu, *Holistically-Nested Edge Detection*, ICCV 2015.
