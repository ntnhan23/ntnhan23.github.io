---
title: "CV 0.2: Derivative, gradient và chain rule"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Derivative trên hàng pixel, image gradient, chain rule, gradient descent và backpropagation trên một neuron, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/0-2-derivative-gradient-en"
---

Derivative đo một giá trị đổi nhanh cỡ nào khi ta nhích đầu vào một chút. Trong ảnh, chỗ độ sáng đổi nhanh chính là edge. Trong neural network, derivative của loss cho biết phải chỉnh weight theo hướng nào. Cả bài chỉ xoay quanh hai việc đó.

> [!key] Bài này cần gì
> Bài 0.1 về vector, norm và góc là đủ. Gradient là một vector, nên ta dùng lại cách tính magnitude và góc ở bài đó. Ở **mức A**, bạn cần tự tính được bằng tay. Ở **mức B**, bạn cần hiểu và nhớ. Với **mức C**, đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta bắt đầu với một hàng pixel để tìm chỗ độ sáng đổi nhanh nhất. Trên ảnh 2D, ta đo độ sáng thay đổi theo cả chiều ngang và chiều dọc, rồi dùng gradient để tìm hướng của edge. Sau khi xem second derivative cho biết thêm điều gì, ta chuyển sang neural network. Chain rule giúp ta tính ảnh hưởng của từng weight lên loss, còn gradient descent dùng kết quả đó để cập nhật weight.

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

Ảnh không phải hàm liên tục, nó chỉ có giá trị tại từng pixel, nên không cho $h$ tiến về 0 được. Bước nhỏ nhất là 1 pixel. Thay $h = 1$ vào định nghĩa ta được ==finite difference==, còn gọi là discrete derivative.

| Tên | Công thức | Mask |
|---|---|---|
| Forward difference | $I(x+1) - I(x)$ | `[−1, 1]` |
| Backward difference | $I(x) - I(x-1)$ | `[−1, 1]` |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$ | `[−1, 0, 1]` chia 2 |

Central difference được dùng nhiều nhất vì nó cân hai bên và kết quả nằm đúng tại pixel $x$.

## Tính tay trên hàng 7 pixel

Hàng pixel đi từ vùng tối (20) sang vùng sáng (100). Ta theo dõi hai đại lượng. Central difference đo độ dốc tại mỗi pixel. Để biết độ dốc thay đổi ra sao, ta lấy mức tăng từ pixel giữa sang pixel phải trừ đi mức tăng từ pixel trái sang pixel giữa. Đó là cách tính **second derivative** trong hàng cuối của bảng.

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
- Second derivative đổi dấu từ +40 sang −40 và đi qua 0 đúng tại $x = 3$. Chỗ đổi dấu đó gọi là **zero-crossing**, cũng là vị trí edge.
- Vùng phẳng ($x = 1$, $x = 5$) cho derivative bằng 0.

> [!warn] Vì sao phải làm mượt trước
> Derivative là phép trừ hai pixel cạnh nhau, nên noise nhỏ cũng bị khuếch đại thành đỉnh giả. Vì vậy trong thực tế người ta luôn làm mượt ảnh trước (bài 0.5 có kernel làm mượt) rồi mới lấy derivative.

# Partial derivative và gradient

Ảnh là hàm hai biến $I(x, y)$. Với hàm nhiều biến ta lấy derivative theo từng biến một, coi các biến còn lại là hằng số. Mỗi cái như vậy gọi là **partial derivative**, ký hiệu $\frac{\partial f}{\partial x}$ và $\frac{\partial f}{\partial y}$.

Ví dụ với $f(x, y) = x^2 + 3xy$:

- $\frac{\partial f}{\partial x}$: coi $y$ là hằng số, được $2x + 3y$.
- $\frac{\partial f}{\partial y}$: coi $x$ là hằng số, được $3x$.

## Gradient

> [!def] Gradient
> Vector gom tất cả partial derivative lại: $\nabla f = \left( \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y} \right)$.

Tại điểm $(1, 2)$ của hàm trên, ta có $\frac{\partial f}{\partial x} = 2 + 6 = 8$ và $\frac{\partial f}{\partial y} = 3$, nên $\nabla f = (8, 3)$. Viết gọn hai partial derivative là $f_x$ và $f_y$. Ta dùng hai thành phần này để tính magnitude và orientation của gradient. Công thức tính góc dưới đây áp dụng khi $f_x > 0$.

$$
\lVert \nabla f \rVert = \sqrt{f_x^2 + f_y^2}, \qquad \theta = \tan^{-1}\!\left( \frac{f_y}{f_x} \right)
$$

Với $\nabla f = (8, 3)$: magnitude $= \sqrt{73} \approx 8.54$, $\theta = \tan^{-1}(3/8) \approx 20.6°$.

Khi gradient khác 0, ta có thể dùng **atan2** với hai đối số theo thứ tự $f_y$, $f_x$. Hàm này xét dấu của cả hai thành phần nên cho đúng hướng ngay cả khi gradient chỉ sang trái hoặc thẳng đứng. Nếu cả hai thành phần đều bằng 0 thì gradient không có hướng xác định.

## Ba điều phải nhớ

1. Khi gradient khác 0, nó chỉ về hướng $f$ tăng nhanh nhất. Trong ảnh, đi một bước rất nhỏ theo hướng đó thì độ sáng tăng nhiều nhất so với các bước cùng độ dài theo hướng khác.
2. Magnitude của gradient là tốc độ tăng theo hướng đó. Trong ảnh nó là **edge strength**.
3. Gradient vuông góc với đường mà $f$ không đổi. Trong ảnh, đường đó chính là edge, nên gradient luôn vuông góc với edge và chỉ từ phía tối sang phía sáng.

> [!key]
> Đi ngược hướng gradient thì $f$ giảm nhanh nhất. Gradient descent ở phần sau dùng đúng ý này để giảm loss.

# Image gradient tính tay

Image gradient tại một pixel là vector $(I_x, I_y)$. Trục $x$ chỉ sang phải và trục $y$ chỉ **xuống dưới**. Để tính $I_x$, ta lấy độ sáng bên phải trừ bên trái. Để tính $I_y$, ta lấy độ sáng bên dưới trừ bên trên. Cả hai đều là central difference nên ta chia mỗi hiệu cho 2.

$$
I_x = \frac{\text{right pixel} - \text{left pixel}}{2}, \qquad I_y = \frac{\text{pixel below} - \text{pixel above}}{2}
$$

## Patch có edge dọc

$$
P = \begin{bmatrix} 10 & 10 & 80 \\ 10 & 10 & 80 \\ 10 & 10 & 80 \end{bmatrix}
$$

1. Tại pixel giữa: $I_x = (80 - 10)/2 = 35$.
2. $I_y = (10 - 10)/2 = 0$, vì trên và dưới bằng nhau.
3. Magnitude $= \sqrt{35^2 + 0^2} = 35$, orientation $\theta = 0°$.

Gradient chỉ sang phải, từ vùng tối sang vùng sáng. Edge vuông góc với gradient nên chạy dọc.

> [!tip] Viết thành kernel
> Đặt kernel $[-\tfrac12, \; 0, \; \tfrac12]$ lên hàng giữa của patch, nhân từng cặp số rồi cộng lại. Đây là dot product ở bài 0.1. Hệ số giữa bằng 0 nên chỉ hai pixel bên trái và bên phải góp vào $I_x$. Giữ nguyên thứ tự các hệ số như vậy là **correlation**. Với **convolution** ở bài 0.5, ta lật kernel trước khi nhân nên với kernel này, kết quả sẽ đổi dấu. Kernel Sobel 3×3 ở bài 2 cũng lấy hiệu phải trừ trái, rồi cộng các hiệu của ba hàng với trọng số lớn hơn cho hàng giữa.

## Hai công thức magnitude

| Công thức | Khi nào dùng |
|---|---|
| $\sqrt{I_x^2 + I_y^2}$ | Độ dài của vector gradient theo Euclidean norm, định nghĩa chuẩn của magnitude |
| $\lvert I_x \rvert + \lvert I_y \rvert$ | Bản xấp xỉ tính nhanh, không cần căn |

Trong patch vừa tính, hai công thức cho cùng kết quả vì một thành phần bằng 0. Khi cả hai thành phần đều khác 0, công thức xấp xỉ cho số lớn hơn. Vì vậy khi so magnitude với một threshold, cần biết threshold đó được chọn theo công thức nào.

# Second derivative, Laplacian, Hessian

Second derivative là derivative của derivative: nó đo độ dốc đang đổi nhanh cỡ nào. Trên một hàng pixel, công thức là $I(x+1) - 2I(x) + I(x-1)$, ứng với mask `[1, −2, 1]`.

## Laplacian

Trên ảnh, ta tính second derivative dọc theo hàng và dọc theo cột rồi cộng hai kết quả lại. Tổng này gọi là **Laplacian**. Mỗi lần tính, pixel giữa có hệ số −2 nên khi cộng lại, hệ số ở tâm mask là −4.

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}, \qquad \text{mask } \begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
$$

| Patch | Phép tính | Kết quả |
|---|---|---|
| Phẳng, mọi ô bằng 10 | $4 \cdot 10 - 4 \cdot 10$ | 0 |
| Một đốm sáng 50 giữa nền 10 | $4 \cdot 10 - 4 \cdot 50$ | −160 |

Vùng phẳng cho 0 vì bốn pixel xung quanh đều sáng bằng pixel giữa. Ở đốm sáng, pixel giữa sáng hơn hẳn bốn pixel xung quanh nên Laplacian có giá trị âm lớn.

- Để tìm edge, ta tìm chỗ Laplacian đổi dấu giữa hai phía của edge, giống như khi tìm zero-crossing trên một hàng pixel. Vì Laplacian rất nhạy với noise nên ta làm mượt ảnh trước.

Khác với gradient, Laplacian là một con số chứ không phải vector, nên nó không cho biết hướng của edge.

## Hessian matrix

Laplacian chỉ giữ lại tổng của hai second derivative. Để xem từng thành phần của gradient thay đổi thế nào theo từng trục, ta xếp các second partial derivative vào **Hessian matrix**. Với hàm có các second partial derivative liên tục, hai ô ngoài đường chéo bằng nhau.

$$
H = \begin{bmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{bmatrix}
$$

Với $f(x, y) = x^2 + 3xy$: $f_{xx} = 2$, $f_{xy} = 3$, $f_{yy} = 0$. Trace của $H$ chính là Laplacian, ở đây bằng 2.

# Chain rule

Khi một hàm được ghép từ nhiều bước nối tiếp, derivative của cả chuỗi bằng tích derivative của từng bước:

$$
\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}
$$

Khi $x$ thay đổi một lượng rất nhỏ, ta nhân lượng đó với $\frac{du}{dx}$ để ước lượng mức thay đổi của $u$. Nhân kết quả này với $\frac{dy}{du}$, ta ước lượng được mức thay đổi của $y$. Vì vậy hai derivative nhân với nhau.

> [!ex] Một biến
> $y = (3x + 1)^2$. Đặt $u = 3x + 1$ thì $y = u^2$, $\frac{dy}{du} = 2u$, $\frac{du}{dx} = 3$, nên $\frac{dy}{dx} = 6(3x + 1)$. Tại $x = 1$ ra 24. Khai triển $y = 9x^2 + 6x + 1$ thì $y' = 18x + 6$, cũng ra 24.

## Chain rule với f = (x + y) × z

Lấy $x = -2$, $y = 5$, $z = -4$. Đặt $q = x + y$ thì $f = q z$.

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

Một neuron tính tổng có trọng số $net$ của các input rồi đưa tổng này qua một **activation function** để tạo output. Khi đi ngược qua bước này, ta cần biết output nhạy với $net$ đến đâu. Với **sigmoid**, ta tính được derivative ngay từ output vừa tìm được.

$$
\sigma(net) = \frac{1}{1 + e^{-net}}, \qquad \sigma'(net) = \sigma(net)\,\bigl(1 - \sigma(net)\bigr)
$$

| $net$ | $\sigma(net)$ | $\sigma'(net)$ |
|---|---|---|
| 0 | 0.5 | 0.25 |
| 2 | 0.881 | 0.105 |
| 5 | 0.993 | 0.007 |

Derivative của sigmoid lớn nhất là 0.25. Khi $|net|$ lớn, output gần 0 hoặc 1 và derivative gần 0. Ta nói neuron ở trạng thái **saturation**. Khi đi ngược qua nhiều layer, việc nhân liên tiếp với các derivative nhỏ như vậy có thể làm gradient gần như biến mất.

ReLU là $\max(0, x)$. Derivative bằng 1 khi $x > 0$ và bằng 0 khi $x < 0$. Vì vậy ReLU giữ nguyên gradient ở phía dương. Nếu đầu vào của ReLU luôn âm với mọi mẫu, gradient truyền qua nó tới các weight phía trước luôn bằng 0. Trường hợp này gọi là **dead ReLU**.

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

Learning rate quá nhỏ khiến ta phải đi nhiều bước mới tới gần minimum. Nếu bước quá dài, ta có thể nhảy qua minimum rồi ngày càng xa nó. Chẳng hạn, với $\eta = 0.1$, ta lấy một phần mười derivative rồi trừ lượng đó khỏi weight hiện tại. Độ dài bước còn phụ thuộc vào độ lớn của derivative.

# Backpropagation trên một neuron

Backpropagation dùng chain rule để tính $\frac{\partial E}{\partial w}$ cho từng weight. Sau đó gradient descent dùng các derivative này để cập nhật weight. Ta thử với một neuron có hai input. Gọi $net$ là tổng có trọng số, $o$ là output của sigmoid, $t$ là target và $E$ là error.

$$
net = w_1 x_1 + w_2 x_2, \qquad o = \sigma(net), \qquad E = \tfrac{1}{2}(t - o)^2
$$

Khi một weight thay đổi, tổng có trọng số đổi theo, làm thay đổi output rồi đến error. Đi ngược từ error về weight, ta nhân ba derivative tương ứng với ba bước này.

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

## Cách viết gọn bằng δ

$$
\delta = (t - o)\, o\,(1 - o), \qquad \Delta w_i = \eta \, \delta \, x_i, \qquad w_i \leftarrow w_i + \Delta w_i
$$

Với ví dụ trên: $\delta = 0.125$, $\Delta w_1 = 0.25$, $\Delta w_2 = 0.125$, giống hệt. Dấu trừ của gradient descent đã nằm sẵn trong $(t - o)$ nên công thức cập nhật dùng dấu cộng.

Với neuron ở hidden layer, ta cần cộng đóng góp từ mọi nhánh đi ra. Nhân $\delta$ của từng neuron ở layer kế tiếp với weight nối tới nó, rồi cộng các tích lại. Nhân tổng đó với derivative của activation function tại neuron đang xét để được $\delta$ của nó. Bài 8 áp dụng cách tính này cho neural network và CNN.

# Bài tập tổng hợp có lời giải

> [!ex] Bài toán
> Given the 3×3 image patch $P$ below, use central differences to compute $I_x$ and $I_y$ at the centre pixel. Then compute the gradient magnitude and orientation. With threshold $T = 30$, is the centre pixel an edge pixel? In which direction does the edge run?

$$
P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}
$$

## Lời giải

1. $I_x$, pixel phải trừ pixel trái ở hàng giữa, chia 2: $(100 - 20)/2 = 40$.
2. $I_y$, pixel dưới trừ pixel trên ở cột giữa, chia 2: $(100 - 20)/2 = 40$.
3. Magnitude $= \sqrt{40^2 + 40^2} = 40\sqrt{2} \approx 56.6$.
4. Orientation $\theta = \tan^{-1}(40/40) = 45°$.
5. $56.6 > 30$ nên pixel giữa là edge pixel.
6. Gradient chỉ sang phải và xuống dưới, về phía góc sáng nhất. Edge vuông góc với gradient nên chạy từ góc dưới trái lên góc trên phải.

![Hình 4. Patch có edge chéo: gradient chỉ xuống phải 45°, edge chạy chéo lên, vuông góc với gradient.](figures/cv02-cheo.svg)

- Kiểm tra nhanh bằng mắt: ba ô trên đường chéo từ dưới trái lên trên phải đều bằng 60. Độ sáng không đổi dọc đường đó, nên đó là hướng của edge.
- Dùng công thức xấp xỉ, ta được magnitude $= 40 + 40 = 80$. Cả 80 và 56.6 đều lớn hơn threshold 30, nên cả hai cách tính đều xác định pixel giữa là edge pixel.

> [!warn] Hay sai
> Quên chia 2, lấy nhầm trên trừ dưới (trục $y$ của ảnh chỉ xuống), và nhầm hướng gradient với hướng edge. Hai hướng này luôn lệch nhau 90°.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải. Nếu tự giải được 4 trong 5 câu, bạn có thể chuyển sang bài 0.3 sau khi xem lại câu còn vướng.

1. Let $f(x) = 2x^3 - 4x + 1$. Find $f'(x)$ and $f'(2)$. Is $f$ increasing or decreasing at $x = 0$?
2. A row of pixels has intensities $I = [10, 10, 50, 90, 90]$ at $x = 0, 1, 2, 3, 4$. Compute the central difference and the second derivative at $x = 1, 2, 3$. Where is the edge, and how do the two results show it?
3. Let $f(x, y) = x^2 y + y^2$. Compute the gradient at the point $(1, 2)$, then its magnitude and its orientation in degrees.
4. Use central differences at the centre of the patch whose rows are $[10, 10, 10]$, $[10, 10, 10]$, $[90, 90, 90]$. Give $I_x$, $I_y$, the gradient magnitude, the orientation, and say whether the edge is horizontal or vertical.
5. A sigmoid neuron has inputs $x = (1, 2)$, weights $w = (2, -1)$, target $t = 0$ and learning rate $\eta = 2$, with $E = \frac{1}{2}(t - o)^2$. Compute $net$, $o$, $\frac{\partial E}{\partial w_1}$, $\frac{\partial E}{\partial w_2}$ and the two updated weights.

Nếu còn vướng, hãy xem lại phần tương ứng. Câu 1 dùng Derivative, câu 2 dùng Finite difference, câu 3 dùng Gradient. Với câu 4, xem lại Image gradient và bài tập tổng hợp có lời giải. Câu 5 dùng Backpropagation.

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
> Trái và phải của pixel giữa bằng nhau nên $I_x = 0$. $I_y$ = (dưới − trên)/2 $= (90 - 10)/2 = 40$.
>
> Magnitude $= 40$, $\theta = 90°$ (gradient chỉ xuống, từ tối sang sáng). Edge vuông góc với gradient nên là edge **ngang**.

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
| Edge trong 1D | Đỉnh của first derivative, zero-crossing của second derivative | Tìm edge |
| Gradient | $\nabla f = (f_x, f_y)$, chỉ hướng tăng nhanh nhất | Tìm edge, huấn luyện |
| Magnitude | $\sqrt{I_x^2 + I_y^2}$, xấp xỉ $\lvert I_x \rvert + \lvert I_y \rvert$ | Edge strength |
| Orientation | $\theta = \tan^{-1}(I_y / I_x)$, edge vuông góc với gradient | Hướng của edge |
| Image gradient | $I_x$ = (phải − trái)/2, $I_y$ = (dưới − trên)/2 | Tìm edge |
| Laplacian | $f_{xx} + f_{yy}$, mask `[0,1,0; 1,−4,1; 0,1,0]` | Zero-crossing |
| Hessian | Ma trận 2×2 của second partial derivative | Độ cong |
| Chain rule | $\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$ | Backpropagation |
| Sigmoid | $\sigma' = \sigma(1 - \sigma)$, lớn nhất 0.25 tại $net = 0$ | Neuron |
| ReLU | $\max(0, x)$, derivative 1 khi $x > 0$, 0 khi $x < 0$ | CNN |
| Gradient descent | $w \leftarrow w - \eta \frac{\partial E}{\partial w}$ | Training |
| Delta rule | $\delta = (t - o) o (1 - o)$, $\Delta w = \eta \delta x$ | Backpropagation |

# Đọc thêm

- Stanford CS231n, ghi chú *Backpropagation, Intuitions*: chain rule trên computational graph, đúng kiểu phần Backpropagation ở trên.
- Simon Prince, *Understanding Deep Learning* (2023, đọc miễn phí tại udlbook.github.io), chương 6 (gradient descent) và chương 7 (backpropagation).
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), chương 3 (linear filtering) và chương 7 (edge detection).
