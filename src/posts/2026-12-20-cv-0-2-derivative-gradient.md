---
title: "CV 0.2: Derivative, gradient và chain rule"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Derivative trên hàng pixel, image gradient với Sobel, chain rule, gradient descent và backpropagation trên một neuron, kèm ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-0-2-derivative-gradient-en"
---

Derivative đo một giá trị đổi nhanh cỡ nào khi ta nhích đầu vào một chút. Trong ảnh, chỗ độ sáng đổi nhanh chính là edge. Trong neural network, derivative của loss cho biết phải chỉnh weight theo hướng nào. Cả bài chỉ xoay quanh hai việc đó.

# Bài này dùng ở đâu

| Khái niệm | Slide nào dùng | Mức |
|---|---|---|
| Derivative, finite difference | Week 2 (image gradient, Canny), Week 5 (HOG) | A |
| Gradient, magnitude, orientation | Week 2 (Canny), Week 3 (Harris dùng $I_x$, $I_y$), Week 5 (SIFT, HOG) | A |
| Sobel mask | Week 2 (bước Gradient Computation của Canny) | A |
| Second derivative, Laplacian | Week 2 (Laplacian of Gaussian), Week 3 (blob detection) | B |
| Hessian matrix | Week 5 (SIFT, chỉ nhắc tên) | C |
| Chain rule | Generic Features (backpropagation) | A |
| Gradient descent, learning rate | Generic Features (perceptron, backpropagation) | A |

Mức A là phải tính tay được, B là hiểu và nhớ công thức, C là đọc lướt. Gradient là một vector, nên magnitude và góc của nó tính y như vector ở bài 0.1.

# Derivative

Derivative của $f$ tại $x$ là độ dốc của đồ thị tại đúng điểm đó: $x$ tăng một chút thì $f$ tăng gấp bao nhiêu lần chút đó. Ký hiệu $f'(x)$ hoặc $\frac{df}{dx}$.

$$
f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}
$$

Đọc công thức: lấy hai điểm cách nhau $h$, chia độ chênh của $f$ cho $h$, rồi cho $h$ nhỏ dần.

## Tính thử với f(x) = x² tại x = 3

| $h$ | $f(3+h)$ | $\frac{f(3+h) - f(3)}{h}$ |
|---|---|---|
| 1 | 16 | 7 |
| 0.1 | 9.61 | 6.1 |
| 0.01 | 9.0601 | 6.01 |

$h$ càng nhỏ thì kết quả càng sát 6. Quy tắc cho $x^2$ là $2x$, tại $x = 3$ ra đúng 6.

## Bảng quy tắc phải thuộc

| Hàm | Derivative |
|---|---|
| $c$ (hằng số) | $0$ |
| $x^n$ | $n x^{n-1}$ |
| $c \cdot f(x)$ | $c \cdot f'(x)$ |
| $f(x) + g(x)$ | $f'(x) + g'(x)$ |
| $f(x) \cdot g(x)$ | $f'(x) g(x) + f(x) g'(x)$ |
| $e^x$ | $e^x$ |
| $\ln x$ | $1/x$ |
| $f(g(x))$ | $f'(g(x)) \cdot g'(x)$, đây là chain rule |

Ví dụ: $f(x) = 3x^2 + 2x - 5$ thì $f'(x) = 6x + 2$, và $f'(1) = 8$.

## Đọc dấu của derivative

- $f'(x) > 0$: $f$ đang tăng tại $x$.
- $f'(x) < 0$: $f$ đang giảm tại $x$.
- $f'(x) = 0$: đồ thị nằm ngang, ứng viên cho minimum hoặc maximum.

> [!key]
> Độ lớn $|f'(x)|$ cho biết $f$ đổi nhanh hay chậm. Edge detection chỉ cần đúng ý này: $|\text{derivative}|$ lớn nghĩa là độ sáng đổi gắt.

# Finite difference trên một hàng pixel

Ảnh không phải hàm liên tục, nó chỉ có giá trị tại từng pixel, nên không cho $h$ tiến về 0 được. Bước nhỏ nhất là 1 pixel. Thay $h = 1$ vào định nghĩa ta được ==finite difference==, slide Week 2 gọi là discrete derivative.

| Tên | Công thức | Mask |
|---|---|---|
| Forward difference | $I(x+1) - I(x)$ | `[−1, 1]` |
| Backward difference | $I(x) - I(x-1)$ | `[−1, 1]` |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$ | `[−1, 0, 1]` chia 2 |

Central difference được dùng nhiều nhất vì nó cân hai bên và kết quả nằm đúng tại pixel $x$.

## Tính tay trên hàng 7 pixel

Hàng pixel đi từ vùng tối (20) sang vùng sáng (100):

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| $I(x)$ | 20 | 20 | 20 | 60 | 100 | 100 | 100 |
| Central difference |  | 0 | 20 | 40 | 20 | 0 |  |
| Second derivative |  | 0 | 40 | 0 | −40 | 0 |  |

Lấy $x = 3$ làm mẫu:

- Central difference: $\frac{I(4) - I(2)}{2} = \frac{100 - 20}{2} = 40$.
- Second derivative: $I(4) - 2 I(3) + I(2) = 100 - 120 + 20 = 0$.

Hai ô ở biên ($x = 0$ và $x = 6$) để trống vì thiếu hàng xóm một bên.

![Hình 1. Hàng pixel, first derivative và second derivative xếp thẳng cột theo x. Chỗ I(x) dốc nhất là chỗ first derivative đạt đỉnh và second derivative đi qua 0.](figures/cv02-hang-pixel.svg)

- First derivative đạt đỉnh (40) tại $x = 3$. ==Đỉnh của first derivative là vị trí edge.==
- Second derivative đổi dấu từ +40 sang −40 và đi qua 0 đúng tại $x = 3$. Chỗ đổi dấu đó gọi là **zero-crossing**, cũng là vị trí edge. Laplacian of Gaussian ở Week 2 tìm edge theo cách này.
- Vùng phẳng ($x = 1$, $x = 5$) cho derivative bằng 0.

> [!warn] Vì sao phải làm mượt trước
> Derivative là phép trừ hai pixel cạnh nhau, nên noise nhỏ cũng bị khuếch đại thành đỉnh giả. Vì vậy Canny luôn làm mượt ảnh bằng Gaussian rồi mới tính gradient. Sobel mask gộp sẵn hai việc: lấy difference theo một chiều và lấy trung bình có trọng số theo chiều kia.

# Partial derivative và gradient

Ảnh là hàm hai biến $I(x, y)$. Với hàm nhiều biến ta lấy derivative theo từng biến một, coi các biến còn lại là hằng số. Mỗi cái như vậy gọi là **partial derivative**, ký hiệu $\frac{\partial f}{\partial x}$ và $\frac{\partial f}{\partial y}$.

Ví dụ với $f(x, y) = x^2 + 3xy$:

- $\frac{\partial f}{\partial x}$: coi $y$ là hằng số, được $2x + 3y$.
- $\frac{\partial f}{\partial y}$: coi $x$ là hằng số, được $3x$.

## Gradient

> [!def] Gradient
> Vector gom tất cả partial derivative lại: $\nabla f = \left( \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y} \right)$.

Tại điểm $(1, 2)$ của ví dụ trên: $\frac{\partial f}{\partial x} = 2 + 6 = 8$ và $\frac{\partial f}{\partial y} = 3$, nên $\nabla f = (8, 3)$. Vì gradient là vector nên nó có magnitude và orientation:

$$
\lVert \nabla f \rVert = \sqrt{f_x^2 + f_y^2}, \qquad \theta = \tan^{-1}\!\left( \frac{f_y}{f_x} \right)
$$

Với $\nabla f = (8, 3)$: magnitude $= \sqrt{73} \approx 8.54$, $\theta = \tan^{-1}(3/8) \approx 20.6°$.

## Ba điều phải nhớ

1. Gradient chỉ về hướng $f$ tăng nhanh nhất. Slide Week 2 viết: *the gradient points in the direction of most rapid change in intensity*.
2. Magnitude của gradient là tốc độ tăng theo hướng đó. Trong ảnh nó là **edge strength**.
3. Gradient vuông góc với đường mà $f$ không đổi. Trong ảnh, đường đó chính là edge, nên gradient luôn vuông góc với edge và chỉ từ phía tối sang phía sáng.

> [!key]
> Đi ngược hướng gradient thì $f$ giảm nhanh nhất. Gradient descent ở phần sau dùng đúng ý này để giảm loss.

# Image gradient tính tay

Image gradient tại một pixel là vector $(G_x, G_y)$: $G_x$ là derivative theo chiều ngang, $G_y$ theo chiều dọc. Trong ảnh, trục $x$ chỉ sang phải và trục $y$ chỉ **xuống dưới**.

Cách áp một mask 3×3: đặt mask chồng lên patch 3×3 quanh pixel, nhân từng ô với ô tương ứng rồi cộng hết lại. Đây chính là dot product của bài 0.1, chỉ là hai vector được xếp thành hình vuông.

## Sobel mask

$$
S_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}, \qquad S_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

> [!tip] Cách nhớ
> $S_x$ là cột phải trừ cột trái, $S_y$ là hàng dưới trừ hàng trên. Hàng hoặc cột ở giữa được nhân đôi vì nó gần pixel đang xét nhất.

## Patch có edge dọc

$$
P = \begin{bmatrix} 10 & 10 & 80 \\ 10 & 10 & 80 \\ 10 & 10 & 80 \end{bmatrix}
$$

1. $G_x$ theo từng hàng: hàng 1 cho $-10 + 80 = 70$, hàng 2 cho $2(-10 + 80) = 140$, hàng 3 cho 70. Tổng $G_x = 280$.
2. $G_y$: hàng trên cho $-(10 + 2 \cdot 10 + 80) = -110$, hàng dưới cho $110$. Tổng $G_y = 0$.
3. Magnitude $= \sqrt{280^2 + 0^2} = 280$, orientation $\theta = 0°$.

Gradient chỉ sang phải, từ vùng tối sang vùng sáng. Edge vuông góc với gradient nên chạy dọc.

Nếu dùng central difference tại pixel giữa thì $I_x = (80 - 10)/2 = 35$. Sobel ra số lớn gấp 8 lần vì nó cộng ba hàng với trọng số 1, 2, 1 và không chia 2. Hướng giống hệt, và khi tìm edge ta chỉ so magnitude với threshold nên độ lớn tuyệt đối không quan trọng.

## Hai công thức magnitude

| Công thức | Khi nào dùng |
|---|---|
| $\sqrt{G_x^2 + G_y^2}$ | Định nghĩa chuẩn, dùng khi đề không nói gì thêm |
| $\lvert G_x \rvert + \lvert G_y \rvert$ | Bản xấp xỉ tính nhanh, slide Canny viết theo kiểu này |

Khi làm bài, ghi rõ mình dùng công thức nào.

## Gradient này đi đâu tiếp

- **Canny**: lấy magnitude và $\theta$ ở mọi pixel, giữ lại pixel có magnitude lớn nhất dọc theo hướng gradient, rồi áp hai threshold.
- **Harris** (Week 3): ghép $I_x^2$, $I_y^2$, $I_x I_y$ trong một cửa sổ thành ma trận $M$ 2×2 rồi xét eigenvalue, đúng phần cuối bài 0.1.
- **HOG và SIFT** (Week 5): lập histogram của $\theta$, mỗi pixel góp phiếu nặng theo magnitude.

# Second derivative, Laplacian, Hessian

Second derivative là derivative của derivative: nó đo độ dốc đang đổi nhanh cỡ nào. Trên một hàng pixel, công thức là $I(x+1) - 2I(x) + I(x-1)$, ứng với mask `[1, −2, 1]`.

## Laplacian

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}, \qquad \text{mask } \begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
$$

| Patch | Phép tính | Kết quả |
|---|---|---|
| Phẳng, mọi ô bằng 10 | $4 \cdot 10 - 4 \cdot 10$ | 0 |
| Một đốm sáng 50 giữa nền 10 | $4 \cdot 10 - 4 \cdot 50$ | −160 |

Vùng phẳng cho 0, đốm sáng cho giá trị âm lớn. Vì vậy Laplacian dùng cho hai việc:

- Tìm edge bằng zero-crossing (Week 2). Laplacian rất nhạy noise nên luôn làm mượt bằng Gaussian trước, gộp lại thành **Laplacian of Gaussian (LoG)**.
- Tìm blob (Week 3): áp LoG ở nhiều scale, blob nằm ở chỗ response đạt cực trị.

Khác với gradient, Laplacian là một con số chứ không phải vector, nên nó không cho biết hướng của edge.

## Hessian matrix

$$
H = \begin{bmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{bmatrix}
$$

Với $f(x, y) = x^2 + 3xy$: $f_{xx} = 2$, $f_{xy} = 3$, $f_{yy} = 0$. Trace của $H$ chính là Laplacian, ở đây bằng 2. Slide Week 5 chỉ nhắc tên Hessian trong phần SIFT.

# Chain rule

Khi một hàm được ghép từ nhiều bước nối tiếp, derivative của cả chuỗi bằng tích derivative của từng bước:

$$
\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}
$$

Cách hiểu: $x$ nhích 1 thì $u$ nhích $\frac{du}{dx}$, $u$ nhích 1 thì $y$ nhích $\frac{dy}{du}$, nên $x$ nhích 1 thì $y$ nhích bằng tích hai số đó.

> [!ex] Một biến
> $y = (3x + 1)^2$. Đặt $u = 3x + 1$ thì $y = u^2$, $\frac{dy}{du} = 2u$, $\frac{du}{dx} = 3$, nên $\frac{dy}{dx} = 6(3x + 1)$. Tại $x = 1$ ra 24. Khai triển $y = 9x^2 + 6x + 1$ thì $y' = 18x + 6$, cũng ra 24.

## Ví dụ trong slide: f = (x + y) · z

Slide Generic Features dùng $x = -2$, $y = 5$, $z = -4$. Đặt $q = x + y$ thì $f = q z$.

| Bước | Phép tính | Giá trị |
|---|---|---|
| Forward | $q = x + y$ | 3 |
| Forward | $f = q z$ | −12 |
| Backward | $\frac{\partial f}{\partial z} = q$ | 3 |
| Backward | $\frac{\partial f}{\partial q} = z$ | −4 |
| Backward | $\frac{\partial f}{\partial x} = \frac{\partial f}{\partial q} \cdot \frac{\partial q}{\partial x} = -4 \cdot 1$ | −4 |
| Backward | $\frac{\partial f}{\partial y} = \frac{\partial f}{\partial q} \cdot \frac{\partial q}{\partial y} = -4 \cdot 1$ | −4 |

**Forward** là tính giá trị từ đầu vào tới đầu ra. **Backward** là đi ngược lại, mỗi bước nhân thêm derivative của riêng bước đó. Backpropagation chỉ là chain rule làm theo thứ tự này.

- Qua phép cộng, gradient đi thẳng xuống cả hai nhánh, giữ nguyên giá trị.
- Qua phép nhân, gradient của nhánh này bằng gradient từ trên nhân với giá trị của nhánh kia.
- Nếu một biến ảnh hưởng tới đầu ra qua nhiều đường, cộng đóng góp của từng đường lại.

## Derivative của activation function

$$
\sigma(net) = \frac{1}{1 + e^{-net}}, \qquad \sigma'(net) = \sigma(net)\,\bigl(1 - \sigma(net)\bigr)
$$

| $net$ | $\sigma(net)$ | $\sigma'(net)$ |
|---|---|---|
| 0 | 0.5 | 0.25 |
| 2 | 0.881 | 0.105 |
| 5 | 0.993 | 0.007 |

Derivative của sigmoid lớn nhất chỉ là 0.25 và tụt về gần 0 khi $|net|$ lớn. Nhân nhiều số nhỏ như vậy qua nhiều layer thì gradient gần như biến mất, slide gọi là *saturated neurons kill the gradients*.

ReLU là $\max(0, x)$: derivative bằng 1 khi $x > 0$ và bằng 0 khi $x < 0$. Phía dương không bị tụt gradient, nhưng neuron có đầu vào luôn âm thì không bao giờ được cập nhật, slide gọi là *ReLU units can die*.

# Gradient descent

Huấn luyện một network là tìm weight sao cho error $E$ nhỏ nhất. Gradient của $E$ chỉ về hướng $E$ tăng nhanh nhất, nên muốn $E$ giảm thì bước ngược hướng gradient một đoạn nhỏ, rồi lặp lại:

$$
w \leftarrow w - \eta \, \frac{\partial E}{\partial w}
$$

$\eta$ là **learning rate**, quyết định mỗi bước dài bao nhiêu.

## Tính tay với E(w) = (w − 3)²

Minimum nằm ở $w = 3$, derivative là $E'(w) = 2(w - 3)$. Bắt đầu từ $w = 0$ với $\eta = 0.25$:

| Bước | $w$ | $E(w)$ | $E'(w)$ | $w - 0.25 \, E'(w)$ |
|---|---|---|---|---|
| 1 | 0 | 9 | −6 | 1.5 |
| 2 | 1.5 | 2.25 | −3 | 2.25 |
| 3 | 2.25 | 0.5625 | −1.5 | 2.625 |

![Hình 2. Gradient descent trên E(w) = (w − 3)². Với η = 0.25 bước tự ngắn lại khi gần minimum; với η = 1 nhảy qua lại hai bên.](figures/cv02-gradient-descent.svg)

Derivative âm nghĩa là tăng $w$ thì $E$ giảm, nên $w$ được cộng thêm. Càng gần minimum thì derivative càng nhỏ và bước tự ngắn lại.

## Chọn learning rate

| $\eta$ | Dãy $w$ | Nhận xét |
|---|---|---|
| 0.01 | 0, 0.06, 0.119, ... | Đúng hướng nhưng rất chậm |
| 0.25 | 0, 1.5, 2.25, 2.625, ... | Hội tụ nhanh |
| 1 | 0, 6, 0, 6, ... | Nhảy qua lại, không bao giờ tới |
| 1.5 | 0, 9, −9, 27, ... | Càng lúc càng xa, diverge |

Learning rate quá nhỏ thì tốn thời gian, quá lớn thì không hội tụ. Ví dụ backpropagation trong slide dùng $\eta = 0.1$.

# Backpropagation trên một neuron

Backpropagation ghép hai phần trước: dùng chain rule để tính $\frac{\partial E}{\partial w}$ cho từng weight, rồi dùng gradient descent để cập nhật. Ký hiệu theo slide Generic Features: $net$ là tổng có trọng số, $o$ là output, $t$ là target, $E$ là error.

$$
net = w_1 x_1 + w_2 x_2, \qquad o = \sigma(net), \qquad E = \tfrac{1}{2}(t - o)^2
$$

$$
\frac{\partial E}{\partial w_i} = \frac{\partial E}{\partial o} \cdot \frac{\partial o}{\partial net} \cdot \frac{\partial net}{\partial w_i} = -(t - o) \cdot o(1 - o) \cdot x_i
$$

## Tính tay

Cho $x = (2, 1)$, $w = (0.5, -1)$, $t = 1$, $\eta = 1$.

1. Forward: $net = 0.5 \cdot 2 + (-1) \cdot 1 = 0$.
2. Forward: $o = \sigma(0) = 0.5$, $E = \frac{1}{2}(1 - 0.5)^2 = 0.125$.
3. Backward: $\frac{\partial E}{\partial o} = -(t - o) = -0.5$.
4. Backward: $\frac{\partial o}{\partial net} = o(1 - o) = 0.25$, nên $\frac{\partial E}{\partial net} = -0.125$.
5. Backward: $\frac{\partial E}{\partial w_1} = -0.125 \cdot 2 = -0.25$ và $\frac{\partial E}{\partial w_2} = -0.125 \cdot 1 = -0.125$.
6. Update: $w_1 = 0.5 + 0.25 = 0.75$ và $w_2 = -1 + 0.125 = -0.875$.

![Hình 3. Computational graph của một neuron sigmoid. Đọc từ phải sang trái: bắt đầu bằng 1 ở E, mỗi lần đi ngược qua một bước thì nhân thêm derivative của bước đó.](figures/cv02-neuron.svg)

Kiểm tra bằng một lượt forward với weight mới: $net = 0.625$, $o \approx 0.651$, $E \approx 0.061$. Error giảm từ 0.125 xuống 0.061, output nhích về phía target 1.

## Cách viết gọn trong slide

$$
\delta = (t - o)\, o\,(1 - o), \qquad \Delta w_i = \eta \, \delta \, x_i, \qquad w_i \leftarrow w_i + \Delta w_i
$$

Với ví dụ trên: $\delta = 0.125$, $\Delta w_1 = 0.25$, $\Delta w_2 = 0.125$, giống hệt. Dấu trừ của gradient descent đã nằm sẵn trong $(t - o)$ nên công thức cập nhật dùng dấu cộng.

Với neuron ở hidden layer, $\delta$ của nó lấy từ $\delta$ của các neuron phía sau nhân với weight nối tới chúng. Phần đó học ở bài Generic Features.

# Ví dụ tính tay đầy đủ

> [!ex] Đề mẫu
> Given the 3×3 image patch $P$ below, use the Sobel masks to compute $G_x$ and $G_y$ at the centre pixel. Then compute the gradient magnitude and orientation. With threshold $T = 200$, is the centre pixel an edge pixel? In which direction does the edge run?

$$
P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}
$$

## Lời giải

1. $G_x$, cột phải trừ cột trái, hàng giữa nhân đôi: $40 + 160 + 40 = 240$.
2. $G_y$, hàng dưới trừ hàng trên, cột giữa nhân đôi: $-(20 + 40 + 60) + (60 + 200 + 100) = -120 + 360 = 240$.
3. Magnitude $= \sqrt{240^2 + 240^2} = 240\sqrt{2} \approx 339.4$.
4. Orientation $\theta = \tan^{-1}(240/240) = 45°$.
5. $339.4 > 200$ nên pixel giữa là edge pixel.
6. Gradient chỉ sang phải và xuống dưới, về phía góc sáng nhất. Edge vuông góc với gradient nên chạy từ góc dưới trái lên góc trên phải.

![Hình 4. Patch có edge chéo: gradient chỉ xuống phải 45°, edge chạy chéo lên, vuông góc với gradient.](figures/cv02-sobel-cheo.svg)

- Kiểm tra nhanh bằng mắt: ba ô trên đường chéo từ dưới trái lên trên phải đều bằng 60. Độ sáng không đổi dọc đường đó, nên đó là hướng của edge.
- Nếu đề yêu cầu công thức xấp xỉ thì magnitude $= 240 + 240 = 480$. Kết luận không đổi, nhưng con số khác.

> [!warn] Hay sai
> Quên nhân đôi hàng hoặc cột giữa, và nhầm hướng gradient với hướng edge. Hai hướng này luôn lệch nhau 90°.

# Năm câu tự kiểm tra

Câu hỏi viết bằng tiếng Anh như đề thi. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu thì sang bài 0.3.

1. Let $f(x) = 2x^3 - 4x + 1$. Find $f'(x)$ and $f'(2)$. Is $f$ increasing or decreasing at $x = 0$?
2. A row of pixels has intensities $I = [10, 10, 50, 90, 90]$ at $x = 0, 1, 2, 3, 4$. Compute the central difference and the second derivative at $x = 1, 2, 3$. Where is the edge, and how do the two results show it?
3. Let $f(x, y) = x^2 y + y^2$. Compute the gradient at the point $(1, 2)$, then its magnitude and its orientation in degrees.
4. Apply the Sobel masks at the centre of the patch whose rows are $[10, 10, 10]$, $[10, 10, 10]$, $[90, 90, 90]$. Give $G_x$, $G_y$, the gradient magnitude, the orientation, and say whether the edge is horizontal or vertical.
5. A sigmoid neuron has inputs $x = (1, 2)$, weights $w = (2, -1)$, target $t = 0$ and learning rate $\eta = 2$, with $E = \frac{1}{2}(t - o)^2$. Compute $net$, $o$, $\frac{\partial E}{\partial w_1}$, $\frac{\partial E}{\partial w_2}$ and the two updated weights.

Sai câu nào thì đọc lại phần tương ứng: câu 1 phần Derivative, câu 2 phần Finite difference, câu 3 phần Gradient, câu 4 phần Image gradient và Ví dụ đầy đủ, câu 5 phần Backpropagation.

> [!sol] Câu 1
> $f'(x) = 6x^2 - 4$, nên $f'(2) = 24 - 4 = 20$. Tại $x = 0$: $f'(0) = -4 < 0$, $f$ đang **giảm**.

> [!sol] Câu 2
> Central difference $\frac{I(x + 1) - I(x - 1)}{2}$: tại $x = 1$ là $\frac{50 - 10}{2} = 20$, tại $x = 2$ là $\frac{90 - 10}{2} = 40$, tại $x = 3$ là $\frac{90 - 50}{2} = 20$.
>
> Second derivative $I(x + 1) - 2I(x) + I(x - 1)$: tại $x = 1$ là $50 - 20 + 10 = 40$, tại $x = 2$ là $90 - 100 + 10 = 0$, tại $x = 3$ là $90 - 180 + 50 = -40$.
>
> Edge ở $x = 2$: first derivative đạt đỉnh (40) và second derivative đổi dấu từ $+40$ sang $-40$ (zero-crossing).

> [!sol] Câu 3
> $\frac{\partial f}{\partial x} = 2xy = 4$, $\frac{\partial f}{\partial y} = x^2 + 2y = 5$, nên $\nabla f(1, 2) = (4, 5)$.
>
> Magnitude $= \sqrt{16 + 25} = \sqrt{41} \approx 6.40$, orientation $= \arctan(5/4) \approx 51.3°$.

> [!sol] Câu 4
> Ba cột giống nhau nên $G_x = 0$. $G_y$ = hàng dưới trừ hàng trên $= (90 + 2 \cdot 90 + 90) - (10 + 2 \cdot 10 + 10) = 360 - 40 = 320$.
>
> Magnitude $= 320$, $\theta = 90°$ (gradient chỉ xuống, từ tối sang sáng). Edge vuông góc với gradient nên là edge **ngang**.

> [!sol] Câu 5
> $net = 2 \cdot 1 + (-1) \cdot 2 = 0$, $o = \sigma(0) = 0.5$.
>
> $\frac{\partial E}{\partial net} = -(t - o) \cdot o(1 - o) = 0.5 \cdot 0.25 = 0.125$, nên $\frac{\partial E}{\partial w_1} = 0.125 \cdot 1 = 0.125$ và $\frac{\partial E}{\partial w_2} = 0.125 \cdot 2 = 0.25$.
>
> $w_1 = 2 - 2 \cdot 0.125 = 1.75$, $w_2 = -1 - 2 \cdot 0.25 = -1.5$.

# Thẻ ghi nhớ

| Khái niệm | Công thức hoặc ý chính | Dùng ở đâu |
|---|---|---|
| Derivative | Độ dốc tại một điểm, $(x^n)' = n x^{n-1}$ | Mọi chỗ |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$, mask `[−1, 0, 1]` | Image gradient |
| Second derivative | $I(x+1) - 2I(x) + I(x-1)$, mask `[1, −2, 1]` | Zero-crossing |
| Edge trong 1D | Đỉnh của first derivative, zero-crossing của second derivative | Week 2 |
| Gradient | $\nabla f = (f_x, f_y)$, chỉ hướng tăng nhanh nhất | Week 2, 3, 5 |
| Magnitude | $\sqrt{G_x^2 + G_y^2}$, xấp xỉ $\lvert G_x \rvert + \lvert G_y \rvert$ | Edge strength |
| Orientation | $\theta = \tan^{-1}(G_y / G_x)$, edge vuông góc với gradient | Canny, HOG, SIFT |
| Sobel | $S_x$: cột phải trừ cột trái; $S_y$: hàng dưới trừ hàng trên; giữa nhân 2 | Canny |
| Laplacian | $f_{xx} + f_{yy}$, mask `[0,1,0; 1,−4,1; 0,1,0]` | LoG, blob |
| Hessian | Ma trận 2×2 của second partial derivative | SIFT |
| Chain rule | $\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$ | Backpropagation |
| Sigmoid | $\sigma' = \sigma(1 - \sigma)$, lớn nhất 0.25 tại $net = 0$ | Neuron |
| ReLU | $\max(0, x)$, derivative 1 khi $x > 0$, 0 khi $x < 0$ | CNN |
| Gradient descent | $w \leftarrow w - \eta \frac{\partial E}{\partial w}$ | Training |
| Delta rule | $\delta = (t - o) o (1 - o)$, $\Delta w = \eta \delta x$ | Backpropagation |

# Đọc thêm

- Stanford CS231n, ghi chú *Backpropagation, Intuitions*: chain rule trên computational graph, đúng kiểu phần Backpropagation ở trên.
- Simon Prince, *Understanding Deep Learning* (2023, đọc miễn phí tại udlbook.github.io), chương 6 (gradient descent) và chương 7 (backpropagation).
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), chương 3 (linear filtering) và chương 7 (edge detection).

Bài tiếp theo là 0.3: probability và statistics, nền cho Gaussian, histogram, RANSAC và Kalman filter.
