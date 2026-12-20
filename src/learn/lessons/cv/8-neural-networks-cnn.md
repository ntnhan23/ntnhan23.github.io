---
title: "CV 8: Neural networks và CNN"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Neural Networks"
summary: "Bài này trình bày perceptron, MLP, activation function, backpropagation tính tay, các layer của CNN, receptive field, cách đếm parameter của AlexNet và transfer learning."
lang: "vi"
translation: "cv/8-neural-networks-cnn-en"
---

Muốn tìm xe đạp trong ảnh, ta có thể bắt đầu bằng cách tìm hai bánh xe. Nhưng một bánh bị che mất nửa, bánh kia nhìn nghiêng thành ellipse. Nếu có sẵn hàng nghìn ảnh ghi rõ ảnh nào có xe đạp, liệu máy có tự học được nên tìm gì không? Bài này đi từ cách sửa một weight khi đoán sai tới cách một **convolutional neural network (CNN)** học cả bộ filter từ những ảnh như vậy.

> [!key] Bài này cần gì
> Bài [0.2](/learn/cv/0-2-derivative-gradient) (chain rule, gradient descent, một sigmoid neuron), [0.4](/learn/cv/0-4-machine-learning-basics) (classification, loss, softmax) và [0.5](/learn/cv/0-5-digital-images-convolution) (channel, kernel, convolution). Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta cho một perceptron học OR rồi xem vì sao XOR cần thêm một layer. Tiếp theo, ta lần theo gradient qua từng phép tính và dùng cả hai output của một MLP để sửa từng weight. Sau khi so sánh các activation function, ta trượt một filter trên ảnh rồi tính kích thước, số parameter và vùng ảnh mỗi neuron nhìn thấy trong AlexNet. Sau thẻ ghi nhớ, năm mục **Đi sâu hơn** giải thích vì sao network sâu thường dùng ReLU, cách tính gradient của softmax với cross-entropy và của filter dùng chung, cách dùng lại feature qua transfer learning và cách residual connection truyền gradient.

# Generic features

Ở bài ghép ảnh, feature có thể là một corner. Ở đây, **feature** là một số mô tả ảnh hay một vùng ảnh, dùng để ra quyết định. Ví dụ ta chia ảnh làm hai nửa, đếm số edge pixel gần thẳng đứng ở mỗi nửa, được vector $(12,5)$. Một **classifier** nhận vector đó rồi đoán class. Nếu hai ảnh cho cùng hai số thì classifier này hết cách phân biệt chúng.

- **Hand-crafted features** do người thiết kế. Với HOG (Histogram of Oriented Gradients), ta quyết định trước cách chia ô và gom hướng gradient vào histogram. Classifier vẫn có thể học từ dữ liệu.
- **Learned features** thay đổi được trong lúc train. Khi network nhầm xe đạp với hàng rào, ta dùng loss để chỉnh cả classifier lẫn các filter tạo feature. Train chung từ pixel tới output như vậy gọi là **end-to-end learning**.

**Generic** nói về khả năng dùng lại. Chẳng hạn một filter nhạy với edge xiên có thể giúp nhận ra cả nan hoa xe đạp lẫn mái nhà. Một feature học được có thể rất riêng cho một task. Muốn biết có dùng lại được không, ta phải đo kết quả trên task mới.

# Perceptron

## Từ hai số tới một quyết định

Giả sử $x_1,x_2$ báo có thấy vệt tròn ở nửa trái và nửa phải ảnh hay không. Muốn báo có ứng viên bánh xe khi ít nhất một bên có vệt tròn. Đây là phép OR. Một **perceptron** làm hai việc. Trước hết nhân từng input $x_i$ với một **weight** $w_i$, cộng lại và thêm một số cố định đối với mọi ảnh gọi là **bias** $b$. Sau đó dùng **step** để đổi tổng $net$ thành output $o$ bằng 0 hoặc 1.

$$
net = \sum_{i=1}^n w_i x_i+b,\qquad
o=\operatorname{step}(net)=
\begin{cases}1 & net> 0\\0 & net\le 0.\end{cases}
$$

Như ở bài [0.4](/learn/cv/0-4-machine-learning-basics), ta chỉ trả 1 khi $net$ **lớn hơn hẳn** 0. Điểm nằm đúng trên đường $net=0$ nhận output 0. Phải biết cách xử lý trường hợp này mới dự đoán được cả những điểm nằm trên đường biên.

Weight dương thì tăng input làm tăng $net$. Bias cho phép dời **decision boundary** $net=0$ mà không cần đổi hướng. Với hai input và $w\ne 0$, đó là đường thẳng vuông góc với $w$. Với nhiều input, ta gọi nó là **hyperplane**. Perceptron là một **linear classifier** vì nó dùng một hyperplane duy nhất để tách hai class.

> [!ex] Tính tay
> Chọn $w=(1,1)$ và $b=-0.5$. Với $(0,0)$, $net=-0.5$ nên $o=0$. Với $(1,0)$ hoặc $(0,1)$, $net=0.5$ nên $o=1$. Với $(1,1)$, $net=1.5$ nên $o=1$. Đúng OR. Thử đổi $b$ thành $-1$ thì $(1,0)$ cho $net=0$, rơi đúng trên đường biên và nhận $o=0$, sai. Khi tính tay, luôn xem lại trường hợp $net=0$ theo quy ước của đề.

> [!warn] Ký hiệu khác nhau
> - Bài này dùng nhãn $1,0$ như bài 0.4. Trong *Machine Learning*, chương 4, Mitchell dùng hai nhãn $+1,-1$. Với cách viết $o=\operatorname{sgn}(w\cdot x)$ ở đây, output là $1$ khi $w\cdot x>0$ và $-1$ trong mọi trường hợp còn lại, kể cả khi tổng bằng 0. Decision boundary vẫn ở chỗ cũ. Ta chỉ đổi nhãn của những điểm trước đó nhận 0. Bài này sẽ ghi rõ mỗi khi dùng $\pm1$.
> - Để viết gọn cả bias trong dot product như Mitchell, thêm một input cố định $x_0=1$ và đặt $w_0=b$. Khi đó $net=\sum_{i=0}^n w_i x_i=w\cdot x$. Tích đầu tiên luôn bằng bias, còn $x_1$ vẫn là số đầu tiên lấy từ dữ liệu. Nếu đã tính tích này thì không cộng thêm bias lần nữa.
> - Cách viết dùng threshold $\theta$, so sánh $\sum_{i=1}^n w_i x_i$ với $\theta$, tương ứng với $b=-\theta$.

## Perceptron learning rule (mức A)

Nếu biết **target** $t$ mà chưa biết weight, thử đoán trước rồi sửa. Khi $t=1$ nhưng $o=0$, ta cần tăng $net$ cho chính mẫu này. Cộng một ít $x_i$ vào $w_i$ làm tích $w_i x_i$ tăng thêm $\eta x_i^2$, kể cả khi $x_i$ âm. Khi đoán nhầm theo chiều kia thì trừ đi. Gom cả hai bằng $t-o$, với **learning rate** $\eta>0$.

$$
w_i\leftarrow w_i+\eta(t-o)x_i,\qquad
b\leftarrow b+\eta(t-o).
$$

Khi lập bảng tính tay, ta có thể tách bước sửa thành hai dòng. Tính $\Delta w_i=\eta(t-o)x_i$ từ output vừa đo được, rồi đặt $w_i\leftarrow w_i+\Delta w_i$. Bias là $w_0$ đi với $x_0=1$ nên theo cùng công thức. Đoán đúng thì $t-o=0$ và không weight nào đổi.

> [!ex] Tính tay perceptron học OR
> Bắt đầu với $(w_1,w_2,b)=(0,0,0.5)$, $\eta=1$. Chọn bias ban đầu $0.5$ để không $net$ nào đúng bằng 0, kết quả không phụ thuộc quy ước tại biên. Đọc bốn mẫu theo thứ tự dưới đây. Mỗi lượt qua hết dữ liệu gọi là một **epoch**. Tính $o$ trước khi sửa, dùng ngay weight mới cho mẫu sau.

| Epoch | $x$ | $t$ | $net$ | $o$ | $t-o$ | $(w_1,w_2,b)$ sau bước này |
|---|---|---|---|---|---|---|
| 1 | $(0,0)$ | 0 | 0.5 | 1 | −1 | $(0,0,-0.5)$ |
| 1 | $(1,0)$ | 1 | −0.5 | 0 | 1 | $(1,0,0.5)$ |
| 1 | $(0,1)$ | 1 | 0.5 | 1 | 0 | $(1,0,0.5)$ |
| 1 | $(1,1)$ | 1 | 1.5 | 1 | 0 | $(1,0,0.5)$ |
| 2 | $(0,0)$ | 0 | 0.5 | 1 | −1 | $(1,0,-0.5)$ |
| 2 | $(1,0)$ | 1 | 0.5 | 1 | 0 | $(1,0,-0.5)$ |
| 2 | $(0,1)$ | 1 | −0.5 | 0 | 1 | $(1,1,0.5)$ |
| 2 | $(1,1)$ | 1 | 2.5 | 1 | 0 | $(1,1,0.5)$ |
| 3 | $(0,0)$ | 0 | 0.5 | 1 | −1 | $(1,1,-0.5)$ |

Dòng đầu chỉ đổi bias vì cả hai input đều bằng 0. Dòng thứ hai cộng $(1,0,1)$ vào $(0,0,-0.5)$. Ta vừa sửa được $(1,0)$ nhưng lại làm sai $(0,0)$, nên phải quay lại. Sau lần sửa thứ năm, ba mẫu còn lại cho $net$ lần lượt $0.5,0.5,1.5$. Epoch 4 không sai mẫu nào, dừng. Kết quả $(1,1,-0.5)$ chính là bộ weight ta tự chọn ở ví dụ trước.

![Ba lần sửa cuối. Các điểm ghi target. Phần tô là nơi perceptron trả 1.](figures/cv18a-perceptron.svg)

> [!ex] Cùng quy tắc với nhãn ±1
> $w=(0,0)$, $b=0$, $\eta=0.5$. Mẫu $x=(1,2)$ có $t=+1$. Vì $net=0$ không lớn hơn 0 nên $o=-1$. Khi đó $t-o=2$ và mỗi weight nhận $\eta(t-o)x_i=1\cdot x_i$. Weight mới là $(1,2)$, bias mới là 1. Thử lại, $net=1+4+1=6>0$ nên $o=+1$, đúng. Với nhãn $\pm1$, $t-o$ chỉ nhận $0$, $2$ hoặc $-2$. Với nhãn $1,0$ nó nhận $0$, $1$ hoặc $-1$. Cùng $\eta$ thì bước sửa lớn gấp đôi, hướng sửa vẫn vậy.

Nếu có một hyperplane tách hẳn hai class của tập train hữu hạn (**linearly separable**), quy tắc trên với learning rate cố định dương sẽ dừng sau hữu hạn lần sửa khi ta lặp qua dữ liệu. Khi không tách được, nó có thể sửa mãi.

## Gradient descent trên error function (mức A)

Perceptron rule chỉ dùng thông tin đúng hay sai. Nó không cho biết sai **bao nhiêu**, và khi dữ liệu không tách được bằng một hyperplane thì nó không dừng. Muốn so sánh hai bộ weight ngay cả khi chúng đoán sai cùng số mẫu, ta cần một con số đo tổng lỗi trên cả tập train. Ta có thể giảm lỗi bằng cách đi ngược hướng gradient như ở bài [0.2](/learn/cv/0-2-derivative-gradient).

Để lấy được derivative, tạm bỏ step và lấy output là chính tổng có weight, $o_d=w\cdot x_d$ cho mẫu thứ $d$. Neuron như vậy gọi là **linear unit**. Error là nửa tổng bình phương sai số trên tập train $D$.

$$
E(w)=\frac12\sum_{d\in D}(t_d-o_d)^2,
$$

$$
\nabla E(w)=\left[\frac{\partial E}{\partial w_0},\frac{\partial E}{\partial w_1},\ldots,\frac{\partial E}{\partial w_n}\right].
$$

Gradient chỉ hướng làm $E$ tăng nhanh nhất, nên ta đi ngược lại, $\Delta w_i=-\eta\,\partial E/\partial w_i$. Tính derivative bằng chain rule. Số 2 của bình phương khử hệ số $1/2$. Ngoài ra $\partial o_d/\partial w_i=x_{id}$, với $x_{id}$ là input thứ $i$ của mẫu $d$.

$$
\frac{\partial E}{\partial w_i}
=-\sum_{d\in D}(t_d-o_d)\,x_{id},
\qquad
\Delta w_i=\eta\sum_{d\in D}(t_d-o_d)\,x_{id}.
$$

Công thức update bên phải gọi là **delta rule**. Mỗi số hạng trông giống perceptron rule, nhưng $o_d$ ở đây là số thực chưa qua step. Ta **cộng qua mọi mẫu** rồi mới sửa một lần, gọi là **batch** gradient descent. Cũng có thể tính gradient trên một mẫu và sửa ngay, gọi là **stochastic** (hay incremental) gradient descent. Cách này có cùng thứ tự đoán rồi sửa như bảng OR, dù cách tính bước sửa khác nhau.

> [!ex] Tính tay một bước batch
> Không có bias, $w=(0,0)$, $\eta=0.1$. Mẫu A có $x=(1,2)$, $t=1$. Mẫu B có $x=(2,0)$, $t=-1$.
> - Forward. $o_A=o_B=0$, nên $E=\tfrac12(1^2+(-1)^2)=1$.
> - Cộng qua hai mẫu. $(1-0)(1,2)+(-1-0)(2,0)=(-1,2)$.
> - Update. $w=(0,0)+0.1(-1,2)=(-0.1,0.2)$.
> - Kiểm tra. $o_A=-0.1+0.4=0.3$ và $o_B=-0.2$. $E=\tfrac12(0.7^2+0.8^2)=0.565$, nhỏ hơn 1.

> [!warn] Delta rule dùng output nào?
> Bước sửa $\Delta w_i=\eta\sum_{d\in D}(t_d-o_d)x_{id}$ ở trên dựa vào derivative của linear unit, với $o_d=w\cdot x_d$. Nếu thay $o_d$ bằng nhãn sau step hay sign, ta đã thay luôn hàm cần lấy derivative. Step có derivative bằng 0 ở cả hai phía và không có derivative tại 0. Vì vậy gradient của squared error qua step không chỉ ra cách sửa weight khi đoán sai. Với sigmoid, mỗi số hạng có thêm thừa số $o_d(1-o_d)$, như ta sẽ tính ở phần backpropagation trong MLP.

# Backpropagation qua từng phép tính

Một weight ở đầu network ảnh hưởng tới loss qua nhiều phép tính. Ta vẽ mỗi phép tính thành một **gate**, nối chúng theo thứ tự dùng kết quả, được **computational graph**. Lượt **forward** lưu giá trị tại mỗi gate. Lượt **backward** lấy gradient đi về từ phía output, nhân với **local gradient** của gate theo từng input. Đó là chain rule của bài 0.2.

Xét một gate $f$ nhận $x,y$ và trả $z$. Gate chỉ cần biết phép tính của riêng nó để có hai local gradient $\partial z/\partial x$ và $\partial z/\partial y$. Khi backward, nó nhận $\partial L/\partial z$ từ phía sau, với $L$ là loss ở cuối graph, rồi gửi về cho hai input

$$
\frac{\partial L}{\partial x}=\frac{\partial L}{\partial z}\frac{\partial z}{\partial x},
\qquad
\frac{\partial L}{\partial y}=\frac{\partial L}{\partial z}\frac{\partial z}{\partial y}.
$$

Mỗi gate làm đúng một việc nhỏ như vậy. Ghép lại, ta có gradient của cả network mà không phải viết ra một công thức khổng lồ.

> [!ex] Tính tay qua một phép cộng và một phép nhân
> Cho $x=-2$, $y=5$, $z=-4$. Forward tính $q=x+y=3$ rồi $f=qz=-12$. Backward bắt đầu với $\partial f/\partial f=1$. Qua phép nhân, $\partial f/\partial q=z=-4$ và $\partial f/\partial z=q=3$. Qua phép cộng, cả $x$ lẫn $y$ đều nhận $-4\cdot 1=-4$.

![Đọc hàng trên từ trái sang phải để tính f. Đọc hàng dưới từ phải sang trái để lấy ba partial derivative.](figures/cv18b-gates.svg)

Gọi $g$ là gradient đến gate trong lượt backward. Để biết mỗi input nhận bao nhiêu, ta nhân $g$ với local gradient tương ứng. Thử so sánh ba gate khi chúng nhận cùng hai input và cùng một $g$.

| Gate | Gradient về $(a,b)$ | Ví dụ $a=2,b=5,g=3$ |
|---|---|---|
| $a+b$ | $(g,g)$ | $(3,3)$ |
| $ab$ | $(gb,ga)$ | $(15,6)$ |
| $\max(a,b)$ | $g$ cho bên lớn hơn, 0 cho bên kia | $(0,3)$ |

Add gate có local gradient bằng 1 ở cả hai input nên chép nguyên $g$ cho mỗi bên (gradient distributor). Max gate chỉ gửi $g$ về bên lớn hơn (gradient router). Với mul gate, local gradient theo mỗi input bằng giá trị của input kia (gradient switcher). Vì vậy mỗi bên nhận $g$ nhân với giá trị bên kia. Ta có thể ghép cả ba gate rồi lần theo từng nhánh.

> [!ex] Tính tay với bốn input và ba loại gate
> $f=2\,(xy+\max(z,w))$ với $x=3$, $y=-4$, $z=2$, $w=-1$.
> - Forward. $xy=-12$, $\max(z,w)=2$, tổng là $-10$, nhân 2 được $f=-20$.
> - Backward. Bắt đầu bằng 1. Qua gate nhân 2, gradient thành 2. Add gate chép 2 cho cả hai nhánh.
> - Mul gate đổi chéo. $x$ nhận $2\cdot y=-8$, $y$ nhận $2\cdot x=6$.
> - Max gate gửi cả 2 về $z$ vì $z>w$. $w$ nhận 0.

![Số xanh là giá trị forward, số đỏ là gradient backward. Gate max chỉ gửi gradient về z vì z lớn hơn w.](figures/cv18m-flow.svg)

Nếu hai bên bằng nhau, max không có derivative duy nhất. Khi tính tay có thể quy ước chọn ô đầu tiên. Còn khi **một biến đi ra nhiều nhánh**, phải cộng các gradient quay về. Thử $f=x\cdot x$ ở $x=3$. Hai nhánh đều gửi về 3, tổng là 6, đúng bằng $2x$.

# Multilayer perceptron (MLP)

## XOR và hidden layer (mức B)

Đổi OR thành XOR, chỉ trả 1 khi **đúng một** trong hai input bằng 1. Hai điểm dương $(1,0),(0,1)$ và hai điểm âm $(0,0),(1,1)$ nằm trên hai đường chéo. Trung điểm cả hai đường chéo là $(0.5,0.5)$. Nếu một đường thẳng tách được chúng, trung điểm này vừa phải ở phía dương vừa phải ở phía âm. Vô lý.

Ta ghép nhiều neuron thành một **neural network**. Mỗi **layer** là một nhóm neuron cùng nhận dữ liệu từ bước trước. Trong **multilayer perceptron** dưới đây, ta thêm hai neuron ở giữa input và output. Chúng tạo thành một **hidden layer** vì ta không cho sẵn target riêng cho chúng. Đặt $s=x_1+x_2$. Neuron thứ nhất kiểm tra có ít nhất một số 1, neuron thứ hai kiểm tra cả hai cùng là 1.

$$
o_{H_1}=\operatorname{step}(s-0.5),\qquad
o_{H_2}=\operatorname{step}(s-1.5).
$$

Output cần giữ trường hợp neuron thứ nhất bật mà neuron thứ hai tắt. Lấy hiệu rồi so với $0.5$.

$$
o=\operatorname{step}(o_{H_1}-o_{H_2}-0.5).
$$

| $x$ | $s$ | $o_{H_1}$ | $o_{H_2}$ | $o$ |
|---|---|---|---|---|
| $(0,0)$ | 0 | 0 | 0 | 0 |
| $(1,0)$ | 1 | 1 | 0 | 1 |
| $(0,1)$ | 1 | 1 | 0 | 1 |
| $(1,1)$ | 2 | 1 | 1 | 0 |

![Hai đường của hidden layer kẹp hai điểm dương vào giữa. Trong hệ trục mới hai điểm này cùng tới vị trí (1,0), một đường là đủ.](figures/cv18c-xor.svg)

## Fully connected layer

Trong MLP kiểu này, mỗi neuron nhận mọi output của layer ngay trước. Ta gọi đó là **fully connected (FC)** hay **dense layer**. Viết mỗi bộ weight thành một hàng của matrix $W$, gom bias vào vector $b$. Phần $Wx+b$ thường gọi là **linear layer** (chính xác là affine khi có bias). **Activation function** $f$ biến từng $net_j$ thành $o_j=f(net_j)$. Với $n$ input và $m$ neuron, mỗi neuron có $n$ weight và một bias, tổng $(n+1)m$ parameter.

> [!ex] Tính tay
> MLP 2–2–1 của XOR có $(2+1)2+(2+1)1=9$ parameter nếu tính cả bias. Bỏ step ở giữa thì hai phép affine gộp được thành một. Chẳng hạn $u=2x+1$, $v=3u-4$ cho $v=6x-1$. Trong nhiều chiều cũng vậy.

$$
W_2(W_1x+b_1)+b_2=(W_2W_1)x+(W_2b_1+b_2).
$$

Thử dùng hai số đo của âm thanh để nhận dạng nguyên âm trong các từ *head*, *hid*, *who'd*, *hood*. F1 và F2 là hai formant đầu tiên, tức hai tần số cộng hưởng thấp nhất của đường phát âm. Mỗi lần phát âm cho một điểm trên mặt phẳng F1, F2. Một perceptron chỉ kẻ được một đường thẳng. Nếu cần một đường cong để phân tách hai vùng, ta có thể dùng MLP với activation thích hợp ở hidden layer.

> [!warn] Multilayer và nonlinear
> Muốn MLP tạo được decision boundary phức tạp hơn một đường thẳng, ta cần **nonlinearity giữa các layer**. Chỉ xếp thêm linear layer rồi đặt một step ở cuối vẫn chỉ cho một hyperplane, vì mọi phép affine trước step đều gộp lại được như trên.

# Backpropagation trong MLP (mức A)

## Sigmoid và error function

Với XOR ta tự chọn được weight. Muốn học weight bằng gradient descent, ta cần biết output thay đổi bao nhiêu khi $net$ nhích một chút. Step cho cùng một output ở mọi điểm cùng phía với nhau. Thay step bằng **sigmoid**, ta có một đường cong tăng trơn từ gần 0 tới gần 1. Dùng kết quả forward là tính được ngay derivative.

$$
o=\sigma(net)=\frac{1}{1+e^{-net}},\qquad
\sigma'(net)=\frac{e^{-net}}{(1+e^{-net})^2}=o(1-o).
$$

Với một mẫu $d$, lấy **squared error** của bài 0.2 ở từng output $k$ rồi cộng lại. Bình phương để hai lỗi trái dấu không triệt tiêu nhau. Hệ số $1/2$ khử số 2 khi lấy derivative.

$$
E_d=\frac12\sum_k(t_k-o_k)^2,\qquad
E(w)=\sum_{d\in D}E_d.
$$

$D$ là tập train. Trong một bước chỉ dùng một mẫu, ta viết $E=E_d$. Ví dụ $t=(1,0)$, $o=(0.8,0.3)$ cho $E=(0.2^2+0.3^2)/2=0.065$. Hai sigmoid hoạt động riêng, tổng hai output có thể khác 1.

## Forward, backward, update

Đọc $w_{ji}$ theo thứ tự **đích trước, nguồn sau**. Nó nối $i$ tới $j$. Số đi qua dây đó là $x_{ji}$, bằng $x_i$ ở input layer và bằng $o_i$ khi nguồn là hidden neuron.

Trước hết, chọn learning rate $\eta$ và dựng một network có $n_{in}$ input, $n_{hidden}$ hidden neuron và $n_{out}$ output. Mỗi mẫu train $(x,t)$ cung cấp các giá trị input và target cho từng output. Khởi tạo weight ngẫu nhiên để các hidden neuron có thể học những feature khác nhau. Với **từng** mẫu, ta làm bốn bước dưới đây rồi lặp qua dữ liệu cho tới khi lỗi đủ nhỏ hoặc đạt giới hạn số epoch đã chọn. Sửa weight ngay sau từng mẫu là cách train stochastic đã gặp ở phần perceptron.

1. **Forward**. Đi từ input tới output, lưu $net_j=\sum_i w_{ji}x_{ji}$ và $o_j=\sigma(net_j)$. Nếu có bias thì tính cả $i=0$ với $x_{j0}=1$.
2. **Backward ở output**. Đặt $\delta_j=-\partial E/\partial net_j$. Nếu $\delta_j$ dương, tăng nhẹ $net_j$ sẽ làm $E$ giảm. Với output $k$, chỉ số hạng thứ $k$ của $E$ phụ thuộc trực tiếp vào $o_k$. Ta có $\partial E/\partial o_k=-(t_k-o_k)$. Nhân với sigmoid derivative rồi đổi dấu.

$$
\delta_k=(t_k-o_k)\,o_k(1-o_k).
$$

3. **Backward ở hidden layer**. Không có $t_h$. Khi $o_h$ nhích một chút, mỗi $net_k$ của layer sau nhích theo với hệ số $w_{kh}$. Cộng qua mọi nhánh rồi nhân với derivative tại $h$. Gọi tập các neuron nhận trực tiếp output của $j$ làm input là $\mathrm{Downstream}(j)$. Trong hai công thức dưới đây, $k$ chạy qua tập đó với $j=h$.

$$
\frac{\partial E}{\partial o_h}
=\sum_k\frac{\partial E}{\partial net_k}w_{kh}
=-\sum_k w_{kh}\delta_k,
$$

$$
\delta_h=o_h(1-o_h)\sum_k w_{kh}\delta_k.
$$

4. **Update**. Lặp bước 3 cho tới hidden layer đầu tiên. Vì $\partial net_j/\partial w_{ji}=x_{ji}$, ta có $\partial E/\partial w_{ji}=-\delta_j x_{ji}$. Gradient descent của bài 0.2 trở thành **delta rule**.

$$
\Delta w_{ji}=\eta\,\delta_j x_{ji},\qquad
w_{ji}\leftarrow w_{ji}+\Delta w_{ji}.
$$

Với bias, $\Delta b_j=\eta\delta_j$. Backpropagation tính gradient. Bước update dùng gradient để sửa weight. Tách hai việc như vậy để không vô tình dùng weight mới khi còn đang tính $\delta_h$.

> [!key] Delta với activation khác
> Mỗi lần đi qua một activation, ta nhân với derivative của chính nó. Ở hidden layer chỉ cần thay $o_h(1-o_h)$ bằng $f'(net_h)$, giữ nguyên tổng từ các nhánh sau. Với output dùng squared error thì $\delta_k=(t_k-o_k)f'(net_k)$.

> [!warn] Ký hiệu khác nhau
> Mitchell (*Machine Learning*, chương 4) dùng cùng quy ước với bài này. Ta đưa dấu âm vào $\delta_j$ nên **cộng** $\eta\delta_j x_{ji}$ khi update. Nielsen (*Neural Networks and Deep Learning*, chương 2) định nghĩa delta là derivative của loss theo tổng trước activation. Viết theo ký hiệu ở đây thì $\delta_j=+\partial E/\partial net_j$ và ta **trừ** $\eta\delta_j x_{ji}$. Cả hai đều đi ngược hướng gradient. Công thức output ở trên đi với sigmoid và squared error. Với softmax và cross-entropy cho target one-hot, quy ước của bài này cho $\delta_k=t_k-o_k$, không nhân thêm sigmoid derivative.

## Tính tay một bước train cho cả network 3–2–2

> [!ex] Một bước train
> $x=(10,30,20)$, $t=(1,0)$, $\eta=0.1$. Hai hidden neuron $H_1,H_2$, hai output $O_1,O_2$, tất cả dùng sigmoid. Ví dụ này không có bias. Mỗi hàng dưới đây là các weight đi **vào** một neuron. Giữ đủ chữ số trong máy tính, chỉ làm tròn khi ghi kết quả.

$$
W_{HI}=\begin{bmatrix}0.2&-0.1&0.4\\0.7&-1.2&1.2\end{bmatrix},
\qquad
W_{OH}=\begin{bmatrix}1.1&0.1\\3.1&1.17\end{bmatrix}.
$$

**Bước 1.** Nhân mỗi hàng của $W_{HI}$ với input rồi qua sigmoid. Lấy hai kết quả làm input cho $W_{OH}$.

| Neuron | $net$ | $o$ |
|---|---|---|
| $H_1$ | $10(0.2)+30(-0.1)+20(0.4)=7$ | 0.999089 |
| $H_2$ | $10(0.7)+30(-1.2)+20(1.2)=-5$ | 0.006693 |
| $O_1$ | $1.1o_{H_1}+0.1o_{H_2}\approx1.099667$ | 0.750198 |
| $O_2$ | $3.1o_{H_1}+1.17o_{H_2}\approx3.105006$ | 0.957099 |

$E=\tfrac12[(1-o_{O_1})^2+o_{O_2}^2]\approx0.489220$. Phần lớn lỗi đến từ $O_2$. Target là 0 mà output gần 1.

**Bước 2.** $O_1$ cần tăng, $O_2$ cần giảm. Dấu của hai delta phải phù hợp.

$$
\begin{aligned}
\delta_{O_1}&=(1-o_{O_1})o_{O_1}(1-o_{O_1})\approx 0.04681322,\\
\delta_{O_2}&=(0-o_{O_2})o_{O_2}(1-o_{O_2})\approx-0.03929915.
\end{aligned}
$$

**Bước 3.** Lấy weight đi **ra** từ $H_1$, tức cột đầu của $W_{OH}$. Nhánh qua $O_1$ muốn tăng $o_{H_1}$, nhánh qua $O_2$ muốn giảm nó. Nhánh thứ hai có weight lớn hơn, kết quả chung là âm.

$$
\begin{aligned}
1.1\delta_{O_1}+3.1\delta_{O_2}&\approx-0.07033282,\\
0.1\delta_{O_1}+1.17\delta_{O_2}&\approx-0.04129868.
\end{aligned}
$$

$$
\begin{aligned}
\delta_{H_1}&\approx o_{H_1}(1-o_{H_1})(-0.07033282)\\
&\approx-0.00006402,\\
\delta_{H_2}&\approx o_{H_2}(1-o_{H_2})(-0.04129868)\\
&\approx-0.00027456.
\end{aligned}
$$

![Forward cho bốn output. Backward qua hai nhánh của H₁, cộng rồi nhân với sigmoid derivative rất nhỏ tại net = 7.](figures/cv18d-backprop.svg)

**Bước 4.** Chẳng hạn dây $H_1\to O_1$ nhận $x_{ji}=o_{H_1}$ nên $\Delta w=0.1\delta_{O_1}o_{H_1}\approx0.00467706$. Dây $I_2\to H_1$ nhận $x_{ji}=30$ nên $\Delta w=0.1\delta_{H_1}\cdot30\approx-0.00019206$. Làm tương tự cho cả mười dây.

| Từ | Tới | $w$ cũ | $\Delta w$ | $w$ mới |
|---|---|---|---|---|
| $H_1$ | $O_1$ | 1.1 | 0.00467706 | 1.10467706 |
| $H_2$ | $O_1$ | 0.1 | 0.00003133 | 0.10003133 |
| $H_1$ | $O_2$ | 3.1 | −0.00392633 | 3.09607367 |
| $H_2$ | $O_2$ | 1.17 | −0.00002630 | 1.16997370 |
| $I_1$ | $H_1$ | 0.2 | −0.00006402 | 0.19993598 |
| $I_2$ | $H_1$ | −0.1 | −0.00019206 | −0.10019206 |
| $I_3$ | $H_1$ | 0.4 | −0.00012804 | 0.39987196 |
| $I_1$ | $H_2$ | 0.7 | −0.00027456 | 0.69972544 |
| $I_2$ | $H_2$ | −1.2 | −0.00082367 | −1.20082367 |
| $I_3$ | $H_2$ | 1.2 | −0.00054911 | 1.19945089 |

Kiểm tra bằng forward lần nữa. Hai $net$ ở hidden layer thành $6.991037$ và $-5.038438$. Hai output cuối xấp xỉ $(0.751066,0.956924)$. $E$ giảm từ $0.489220$ còn $0.488836$.

> [!warn] Kiểm tra độ chính xác và bước sửa weight
> - **Làm tròn sớm.** Khi $o$ gần 1, phần dễ mất nhất khi làm tròn lại chính là phần ta cần để tính $1-o$. Với $\sigma(7)\approx0.999089$, làm tròn thành $0.999$ trước khi trừ làm $1-o$ lớn hơn thực tế. Dùng các giá trị trung gian đã làm tròn có thể cho $\delta_{H_1}\approx-0.0000705$ trong khi giữ đủ chữ số cho $\delta_{H_1}\approx-0.0000640$.
> - **Kiểm tra dấu và độ lớn.** Trên dây $H_1\to O_1$, input gần 1 nên bước sửa phải gần bằng learning rate nhân với delta. Thử ước lượng với $\Delta w=0.1\cdot0.0469\cdot0.999\approx0.00469$. Weight mới khoảng $1.10469$, sát với kết quả trong bảng.
> - **Phân biệt delta và bước sửa.** Trên dây $I_2\to H_1$, phải nhân delta với cả learning rate và input 30. Nếu dùng giá trị gần đúng $-0.0000705$ ở trên, ta được $\Delta w=-0.0002115$ và weight mới là $-0.1-0.0002115=-0.1002115$. Chênh lệch so với bảng bắt đầu từ lúc làm tròn ở hidden layer.
> - **Tự kiểm tra.** Viết công thức trước rồi thay số. Khi cần ghi kết quả trung gian, giữ ít nhất bốn chữ số có nghĩa và ghi rõ chỗ làm tròn. Muốn kiểm tra bảng, dùng số còn lưu trong máy tính cho tới hết lượt forward thứ hai.

## Momentum (mức B)

Với $\eta$ nhỏ, mỗi bước chỉ nhích weight một chút, như bảng trên cho thấy. Tăng $\eta$ thì dễ nhảy qua lại quanh đáy. Hình dung một viên bi lăn xuống dốc: nó giữ lại một phần vận tốc cũ. Hai lần update liên tiếp cùng chiều thì ta có thể giữ lại một phần bước trước để đi xa hơn. Nếu hai bước trái chiều, chúng bù nhau một phần. Đó là **momentum**. Gọi $n$ là số thứ tự bước, $\alpha$ là phần giữ lại, $0\le\alpha<1$.

$$
\Delta w_{ji}(n)=\eta\,\delta_j x_{ji}
+\alpha\,\Delta w_{ji}(n-1).
$$

> [!ex] Tính tay
> $\eta=0.1$, $\delta_j=0.03$, $x_{ji}=2$, $\alpha=0.9$. Nếu bước trước là $0.01$ thì bước này là $0.006+0.009=0.015$. Khởi đầu thường đặt $\Delta w(0)=0$. Số được giữ lại là một phần của **bước sửa**, không phải của weight cũ. Nếu số hạng gradient cứ giữ nguyên $0.006$, các bước lần lượt là $0.006$, $0.0114$, $0.01626$ và tiến dần tới $0.006/(1-0.9)=0.06$, gấp 10 lần bước không có momentum.

# Activation functions (mức A)

Ví dụ 3–2–2 vừa cho thấy một điểm yếu của sigmoid: tại $net=7$ nó gần như phẳng, nên $\delta_{H_1}$ nhỏ hơn $\delta_{O_1}$ khoảng 700 lần. Chọn activation nào vì thế ảnh hưởng thẳng tới việc network có học được hay không. CNN cũng dùng neuron, khác biệt lớn là cách nối chúng với ảnh. Trước khi xem cách nối, thử đổi activation của một neuron. Khi forward ta đọc **độ cao** của đường cong. Khi backward ta nhân gradient đi về với **độ dốc** của nó. Đặt $u=net$ cho gọn.

| Activation | $o=f(u)$ | $f'(u)$ |
|---|---|---|
| Step | $\mathbf{1}_{u>0}$ | $0$ khi $u\ne0$ |
| Sigmoid | $1/(1+e^{-u})$ | $o(1-o)$ |
| Tanh | $(e^u-e^{-u})/(e^u+e^{-u})$ | $1-o^2$ |
| ReLU | $\max(0,u)$ | $0$ khi $u<0$, $1$ khi $u>0$ |

Ký hiệu $\mathbf{1}$ bằng 1 khi điều kiện đúng và bằng 0 khi sai. **ReLU** viết đầy đủ là Rectified Linear Unit. Tại $u=0$, cả step và ReLU đều không có derivative. Với ReLU, ta quy ước dùng 0 trong backward tại điểm gãy.

![Hàng trên là activation. Hàng dưới là derivative. Vòng tròn rỗng đánh dấu điểm bị loại. Sigmoid và tanh đều gần như phẳng ở hai đầu.](figures/cv18e-activations.svg)

> [!ex] Tính tay tại cùng một input
> Tại $u=2$, step cho 1 với derivative 0. Sigmoid cho $0.8808$, derivative $0.1050$. Tanh cho $0.9640$, derivative $0.0707$. ReLU cho 2, derivative 1. Với gradient đi về bằng 1, bốn số derivative chính là bốn gradient truyền tiếp.

Để chọn activation, ta xét cả hai lượt tính. Khi forward, ta quan tâm đến chi phí tính toán và output có nằm quanh 0 hay không. Khi backward, ta xem ở vùng nào đường cong gần như phẳng và làm gradient nhỏ đi.

- **Saturation**. Khi $u$ rất lớn hoặc rất âm, sigmoid và tanh gần như nằm ngang. Ví dụ $u=7$ ở $H_1$ cho derivative chỉ $0.000910$. Vì thế chỉ một phần rất nhỏ của gradient tới $H_1$ truyền được qua sigmoid. Nhân nhiều hệ số nhỏ qua các layer có thể dẫn tới **vanishing gradient**. Sigmoid còn phải tính exponential.
- **Zero-centered**. Output của sigmoid luôn dương. Khi mọi input $x_{ji}$ đi vào một neuron đều dương, các update $\eta\delta_j x_{ji}$ của neuron đó đều cùng dấu với $\delta_j$. Trong một bước, mọi weight của nó chỉ có thể cùng tăng hoặc cùng giảm, nên đường tới nghiệm có thể đi zigzag. Tanh đối xứng qua gốc, cho cả số âm lẫn số dương. Với hai input đối nhau, hai output có mean bằng 0. ReLU chỉ cho output không âm nên cũng không zero-centered.
- **ReLU**. Phía dương, ReLU chỉ chép lại input, derivative bằng 1, không saturation và chỉ cần một phép so sánh. Trên nhánh này gradient đi qua nguyên vẹn. Khi nhiều neuron đang hoạt động, đặc điểm đó có thể giúp network học nhanh hơn so với khi dùng sigmoid hay tanh.
- **Dying ReLU**. Nếu $net$ âm trên mọi mẫu train, gradient qua ReLU về các weight của neuron đều bằng 0. Khi đó chỉ dùng gradient này để update không thể giúp neuron bật lại. **Leaky ReLU** dùng $\max(au,u)$ với $0<a<1$ để phía âm vẫn có độ dốc. Chọn $a=0.01$. Với $u=-2$, output là $-0.02$ và derivative vẫn là $0.01$.
- **ELU và Maxout (mức C)**. ELU giữ nguyên phía dương, $f(u)=u$ khi $u>0$, và dùng $f(u)=\alpha(e^u-1)$ khi $u\le0$. Với $\alpha=1$, tại $-2$ được khoảng $-0.865$. Maxout lấy max của hai hàm affine học được, $\max(w_1^\top x+b_1,\,w_2^\top x+b_2)$, nên mỗi neuron tốn gấp đôi parameter. Ví dụ $\max(2u+1,-u)$ tại $u=-2$ chọn 2 thay vì $-3$.

> [!warn] Giới hạn của activation và tốc độ học
> Với input hữu hạn, sigmoid thuộc $(0,1)$ và tanh thuộc $(-1,1)$. Hai đường cong tiến sát các đầu mút nhưng không chạm tới chúng. Leaky ReLU có độ dốc khác 0 ở phía âm nhưng gradient từ layer sau vẫn có thể bằng 0. Tốc độ học còn phụ thuộc vào network và dữ liệu. Trong hình 1 của bài báo AlexNet, CNN dùng ReLU đạt training error 25% trên CIFAR-10 với số lần update ít hơn 6 lần so với CNN tương đương dùng tanh. Tỉ lệ này chỉ mô tả thí nghiệm đó.

# Convolutional neural network (CNN)

## Tại sao lại trượt filter

Một ảnh RGB $28\times28$ đã có $28\cdot28\cdot3=2352$ số. Trải ảnh thành vector (**flatten**) rồi nối với 100 neuron FC thì cần $2353\cdot100=235300$ parameter. Hơn nữa, nếu một neuron học được vệt cong ở góc trái, một neuron khác muốn tìm đúng vệt ấy ở góc phải vẫn phải học bộ weight riêng.

CNN dùng convolution ở ít nhất một layer. Từ năm 1989, LeCun và cộng sự đã dùng các local connection với weight dùng chung để đọc chữ số viết tay trên thư. LeNet-5 (1998) tiếp tục dùng hai ý này để nhận dạng chữ số. AlexNet (2012) áp dụng trên ảnh màu với 1000 class. Hai ý giúp ta xử lý được cả ảnh lớn.

1. **Local connectivity**. Một neuron chỉ nhận một patch nhỏ, chẳng hạn $3\times3$. Trải patch thành vector $x$, trải filter thành $w$, tính $net=w^\top x+b$ như trước.
2. **Weight sharing**. Trượt cùng filter và dùng cùng bias ở mọi vị trí. Bảng các response theo vị trí là một **feature map**. Với ảnh grayscale, một filter $3\times3$ chỉ học 9 weight và 1 bias, dù đặt được ở bao nhiêu vị trí.

> [!ex] Tính tay số parameter khi dùng chung weight
> Ảnh grayscale $6\times6$, kernel $3\times3$, stride 1. Feature map có $4\times4=16$ ô, mỗi ô là một $w^\top x$ trên một patch khác nhau. Cả 16 ô dùng chung 9 weight. Thêm 1 bias nếu có thì là 10 parameter. Nếu thay bằng FC nối 36 pixel với 16 neuron, cần $36\cdot16+16=592$ parameter.

## Một CNN gồm những layer nào (mức B)

Trong CNN ở hình dưới, mỗi block có hai layer CONV rồi một layer POOL. Sau mỗi CONV ta áp dụng ReLU. CONV tìm pattern cục bộ, ReLU thêm nonlinearity và POOL thu nhỏ feature map. Sau ba block, FC gom thông tin từ mọi vị trí còn lại để tính một score cho mỗi class. Chẳng hạn, nếu năm score trong hình lần lượt ứng với car, truck, airplane, ship và horse thì score cao nhất nằm ở ô đầu tiên, nên network chọn car. Ta sẽ xem từng layer biến đổi các số ra sao.

![Feature map hẹp dần theo chiều rộng và chiều cao, số channel tăng dần. Cuối cùng 4 × 4 × 64 = 1024 số đi vào FC layer.](figures/cv18n-pipeline.svg)

Trong hình, input là $32\times32\times3$. Mỗi CONV dùng filter $3\times3$ với padding 1 nên giữ nguyên chiều rộng và chiều cao, chỉ đổi số channel. Mỗi POOL $2\times2$ với stride 2 chia đôi hai chiều. Sau ba block còn $4\times4\times64=1024$ số. Hai công thức để tự kiểm tra các con số này nằm ở mục stride và mục pooling.

## Convolution tính tay (mức A)

> [!warn] Ký hiệu khác nhau
> Khi tính $w^\top x$, ta ghép mỗi weight với pixel ngay dưới nó, giữ nguyên hướng của kernel như in dưới đây. Đó là **cross-correlation**, phép tính thường được gọi là convolution trong CNN. Chương 9 của *Deep Learning* (Goodfellow, Bengio và Courville) phân biệt phép này với convolution theo định nghĩa toán ở bài 0.5, trong đó ta xoay kernel 180° trước khi nhân. Với kernel không đối xứng, phép xoay có thể đổi kết quả. Chẳng hạn ở ví dụ dưới, xoay kernel sẽ đổi chỗ hai cột trái và phải, làm phép trừ đổi dấu.

Muốn biết bên phải patch sáng hơn bên trái bao nhiêu, thử filter sau với $b=0$. Mỗi hàng lấy số bên phải trừ số bên trái rồi cộng qua ba hàng.

$$
X=\begin{bmatrix}1&1&4&2\\1&2&5&1\\0&1&3&0\end{bmatrix},
\qquad
K=\begin{bmatrix}-1&0&1\\-1&0&1\\-1&0&1\end{bmatrix}.
$$

![Hai lần đặt cùng một filter. Patch đầu cho 10. Trượt sang phải một cột được −1. ReLU giữ 10 và đưa −1 về 0.](figures/cv18f-slide.svg)

> [!ex] Tính tay
> - Ba cột đầu cho $(4-1)+(5-1)+(3-0)=10$.
> - Ba cột cuối cho $(2-1)+(1-2)+(0-1)=-1$.
> - ReLU áp riêng lên từng ô (**elementwise**) cho $[10,0]$, kích thước giữ nguyên. Ta tự chọn số trong filter cho dễ nhìn. Khi train CNN, backpropagation cho biết cần sửa từng số bao nhiêu.

## Stride, padding và output size (mức A)

**Stride** $S$ là số pixel trượt mỗi bước. **Zero padding** $P$ là số lớp số 0 thêm ở **mỗi** bên. Xét một hàng rộng $W$ và filter rộng $F$. Sau padding có $W+2P$ ô, đánh số từ 0. Để filter nằm trọn bên trong, đầu trái của nó xa nhất là $W+2P-F$.

Các vị trí hợp lệ là $0,S,2S,\ldots$ tới giới hạn đó. Chia cho $S$ rồi lấy floor để đếm số **bước đi trọn**. Cộng 1 vì ngay trước khi bước đã đặt được một lần. Với filter thường, không giãn cách giữa các ô, và $W+2P\ge F$, ta có

$$
W_2=\left\lfloor\frac{W_1-F+2P}{S}\right\rfloor+1,
\qquad
H_2=\left\lfloor\frac{H_1-F+2P}{S}\right\rfloor+1.
$$

![Một hàng 6 pixel, filter rộng 3. Với stride 2 và padding 1, ba vị trí bắt đầu trong hàng đã thêm số 0 là 0, 2 và 4.](figures/cv18g-stride.svg)

> [!ex] Tính tay với F = 3
> - Trước hết lấy $S=1,P=0$. Với $W_1=6$ được $6-3+1=4$. Với $W_1=8$ được 6.
> - Muốn giữ nguyên 6 ô với $S=1$, cần $2P=F-1$, tức $P=(F-1)/2=1$. Hình vuông $6\times6$ thành $8\times8$ sau padding, rồi về $6\times6$ sau convolution. Cách chia đều này cần $F$ lẻ.
> - Giữ $P=1$, tăng $S$ lên 2. Ta có $\lfloor5/2\rfloor+1=3$. Lần đặt thứ tư sẽ bắt đầu ở 6 và cần đến ô 8, nhưng ô cuối là 7.

> [!warn] Khi nào bỏ được floor?
> Gọi chiều rộng input là $N$ và chiều rộng filter là $K$. Khi không padding và $N-K$ chia hết cho $S$, công thức rút gọn thành $(N-K)/S+1$. Nếu phép chia còn dư, bước tiếp theo sẽ đưa một phần filter ra ngoài hàng. Ở đây ta bỏ lần đặt đó. Một số chế độ tự thêm padding ở cuối có thể cho số ô khác.

## Channel và parameter (mức A)

Ta ghi kích thước của input theo thứ tự chiều rộng, chiều cao rồi số channel, tức $W_1\times H_1\times D_1$. **Depth** $D_1$ ở đây là số channel. Ảnh RGB có ba bảng số đặt chồng nhau. Một filter thường có ba lát, mỗi lát nhân với một channel tương ứng. Cộng **cả ba** rồi mới cộng một bias để ra **một** ô.

![Một filter 1 × 1 đọc cả ba số của pixel RGB và cho một số. Hai filter khác nhau cho hai channel tại cùng vị trí.](figures/cv18h-channels.svg)

Ví dụ pixel $(2,3,4)$. Filter $1\times1$ với weight $(1,0,-1)$ và bias 1 cho $2-4+1=-1$. Filter thứ hai với $(0,2,0)$ và bias 0 cho 6. Vậy ngay cả filter chỉ rộng một pixel cũng học được cách trộn channel.

Với $M$ filter vuông, mỗi filter có $F^2D_1$ weight và 1 bias. Mỗi filter sinh một feature map.

$$
D_2=M,\qquad \#\mathrm{parameters}=(F^2D_1+1)M.
$$

> [!warn] Depth của filter và depth của output
> Trong convolution thường, depth của **mỗi filter** bằng depth của input. Depth của **output** bằng số filter. Pooling theo từng channel mới giữ nguyên số channel một cách tự động.

> [!ex] Tính tay với input 28 × 28 × 3
> 100 filter $3\times3$, $S=1$. Chọn $P=1$ để giữ kích thước. Output $28\times28\times100$ có 78400 số, nhưng chỉ có $(3\cdot3\cdot3+1)100=2800$ parameter. Mỗi weight được dùng lại ở $28^2=784$ vị trí. Đây là lý do phải phân biệt **activation** sinh ra cho một ảnh với **parameter** lưu lại sau khi train.

# Pooling và receptive field

## Pooling (mức A)

Dịch chiếc xe một pixel có thể làm đỉnh response dịch sang ô bên cạnh. Nếu điều ta cần biết chỉ là có vệt cong trong vùng đó hay không, có thể gom vài ô thành một. **Pooling** trượt cửa sổ như convolution nhưng dùng một quy tắc cố định để gom số. Max pooling lấy số lớn nhất. Average pooling lấy trung bình.

![Chia feature map thành bốn vùng 2 × 2. So sánh max và average. Khi backward, gradient qua max chỉ về ô thắng trong mỗi vùng.](figures/cv18i-pool.svg)

> [!ex] Tính tay với cửa sổ 2 × 2, stride 2
> Vùng trên trái có $1,3,4,2$. Max là 4, average là $10/4=2.5$. Làm cả bốn vùng được
> $$
> \mathrm{max}=\begin{bmatrix}4&5\\3&8\end{bmatrix},
> \qquad \mathrm{avg}=\begin{bmatrix}2.5&2\\1.5&3\end{bmatrix}.
> $$
> Nếu gradient về ô trên trái là 6, max gửi cả 6 tới ô chứa 4. Average gửi $6/4=1.5$ tới mỗi ô. Nếu cửa sổ chồng lên nhau, cộng các phần gửi về cùng một ô.

Công thức kích thước vẫn dùng được. Ví dụ $4\times4\times3$ thành $2\times2\times3$ với **0 parameter**. Max có thể giữ nguyên khi đỉnh xê dịch trong cùng cửa sổ. Qua ranh giới cửa sổ thì kết quả có thể đổi. Pooling không đảm bảo translation invariance cho mọi phép dịch.

Ta có thể đổi cách gom số hoặc đổi hướng đặt cửa sổ. **L2 pooling** lấy norm của các số trong cửa sổ, vùng đầu cho $\sqrt{1+9+16+4}=\sqrt{30}$. **Random pooling** chọn ngẫu nhiên một ô theo một phân phối đã chọn. **Cross-channel pooling** gom qua các channel tại cùng vị trí nên có thể đổi depth. Chẳng hạn max qua ba channel của $(2,3,4)$ chỉ còn 4.

## Receptive field (mức A)

Một filter rộng 3 ở layer thứ hai nhìn ba ô của layer thứ nhất. Nhưng mỗi ô đó đã nhìn ba pixel ảnh gốc. Nếu cả hai stride đều là 1, ba vùng là $[0,2]$, $[1,3]$, $[2,4]$. Hợp lại chỉ có **5** pixel.

> [!def] Receptive field
> Receptive field của một activation là vùng trên input ban đầu có thể ảnh hưởng tới activation đó.

Để tính qua nhiều layer, cần nhớ hai số. $r$ là bề rộng receptive field. $j$ là khoảng cách giữa tâm hai ô kề nhau tính trên ảnh gốc, gọi là **jump**. Ban đầu $r=j=1$. Cửa sổ rộng $F$ giữ vùng của ô đầu rồi nới thêm $F-1$ khoảng, mỗi khoảng dài $j$. Mỗi bước của layer mới nhảy qua $S$ khoảng cũ.

$$
r_{\mathrm{new}}=r+(F-1)j,\qquad
j_{\mathrm{new}}=jS.
$$

![Đọc ngược từ một output qua ba ô pooling, sáu ô convolution rồi tám pixel ban đầu. Hai ô pooling kề nhau cách nhau hai pixel gốc.](figures/cv18j-field.svg)

> [!ex] Tính tay
> 1. CONV $3,S=1$ cho $r=1+2=3$, $j=1$.
> 2. POOL $2,S=2$ cho $r=3+1=4$, $j=2$.
> 3. CONV $3,S=1$ cho $r=4+2\cdot2=8$, $j=2$.
> Trên ảnh 2D với cửa sổ vuông ta được $8\times8$. Đây là kích thước lý thuyết. Ở sát mép một phần có thể nằm trên padding. Với một ảnh cụ thể, max và ReLU có thể chặn gradient ở nhiều pixel trong vùng.

# AlexNet

## Đọc từng layer (mức A)

AlexNet của Krizhevsky, Sutskever và Hinton (2012) có năm convolutional layer và ba FC layer có weight. Để tập tính kích thước và đếm parameter, ta bắt đầu với một bản **đơn giản hoá** trong đó mỗi filter đọc mọi input channel. Sau mỗi CONV và sau FC6, FC7 đều có ReLU. NORM là **local response normalization**, điều chỉnh độ lớn một response dựa vào các channel lân cận tại cùng vị trí. ReLU và NORM này đều giữ shape và không học thêm parameter. Kiểu NORM này ít gặp trong CNN hiện đại. Ta sẽ đối chiếu bảng với kiến trúc gốc sau khi tính xong.

> [!ex] Tính tay CONV1 và POOL1
> CONV1 có $W_2=(227-11)/4+1=55$. Có 96 filter nên output là $55\times55\times96$. Mỗi filter có $11^2\cdot3=363$ weight và 1 bias, tổng $364\cdot96=34944$. POOL1 cho $(55-3)/2+1=27$, giữ 96 channel, không thêm weight.

Bảng dùng $F/S/P$ theo thứ tự filter size, stride, padding. Cột cuối tính cả bias và cho mỗi filter đọc mọi input channel.

| Layer | $F/S/P$ | Output | Parameters |
|---|---|---|---|
| Input | | $227\times227\times3$ | 0 |
| CONV1 | 11/4/0 | $55\times55\times96$ | 34 944 |
| MAX POOL1 | 3/2/0 | $27\times27\times96$ | 0 |
| NORM1 | | $27\times27\times96$ | 0 |
| CONV2 | 5/1/2 | $27\times27\times256$ | 614 656 |
| MAX POOL2 | 3/2/0 | $13\times13\times256$ | 0 |
| NORM2 | | $13\times13\times256$ | 0 |
| CONV3 | 3/1/1 | $13\times13\times384$ | 885 120 |
| CONV4 | 3/1/1 | $13\times13\times384$ | 1 327 488 |
| CONV5 | 3/1/1 | $13\times13\times256$ | 884 992 |
| MAX POOL3 | 3/2/0 | $6\times6\times256$ | 0 |
| Flatten | | 9216 | 0 |
| FC6 | | 4096 | 37 752 832 |
| FC7 | | 4096 | 16 781 312 |
| FC8 | | 1000 | 4 097 000 |
| **Tổng** | | | **62 378 344** |

Muốn tự dựng lại bảng, lấy output của mỗi dòng làm input cho dòng kế tiếp. Tính chiều rộng và chiều cao trước, rồi dùng số channel đi vào và đi ra để đếm parameter.

- CONV2 giữ 27 vì padding bù vừa đủ cho filter 5. Có $(25\cdot96+1)256=614656$ parameter. POOL2 cho $(27-3)/2+1=13$.
- CONV3, 4, 5 đều giữ 13. Lần lượt thay cặp số channel vào và ra $(256,384)$, $(384,384)$, $(384,256)$ vào $(9D_1+1)M$. CONV3 và CONV5 có cùng số weight nhưng lệch $384-256=128$ bias.
- POOL3 cho $(13-3)/2+1=6$. Flatten được $6\cdot6\cdot256=9216$. FC6 cần $(9216+1)4096$ parameter. FC7 và FC8 đều nhận 4096 input, nên nhân 4097 lần lượt với 4096 và 1000. Ba FC chiếm $58631144$ parameter, khoảng 94% tổng số.
- FC8 cho 1000 **logit**, tức class score trước softmax. Softmax đổi chúng thành phân phối có tổng 1. Ví dụ thu nhỏ với hai score $(0,\ln 3)$ cho $(1/4,3/4)$ vì $e^0=1$ và $e^{\ln 3}=3$.

![Kích thước feature map giảm dần, receptive field tăng dần. Tại POOL3 mỗi ô có thể nhìn một vùng rộng 195 pixel, hai tâm kề nhau cách 32 pixel.](figures/cv18k-alexnet.svg)

Kiểm tra hình bằng $(r,j)$. Sau CONV1 là $(11,4)$, POOL1 là $(19,8)$, CONV2 là $(51,8)$, POOL2 là $(67,16)$. Mỗi CONV sau đó cộng $2\cdot16=32$ vào $r$, được 99, 131, 163. POOL3 cộng thêm 32 rồi nhân đôi $j$.

## Vì sao hai bảng AlexNet có thể khác nhau

> [!warn] Input, bias và thứ tự NORM
> - Bài báo AlexNet mô tả crop 224 và hình 2 cho 55 sau CONV1. Với công thức floor ở đây, $224,F=11,S=4,P=0$ chỉ ra 54. Một cách ra 55 là $224,P=2$. Bảng trên dùng $227,P=0$. Cả hai cách đều cho 55 vị trí, nhưng ở mép ảnh một cách đọc cả số 0 thêm vào, cách kia chỉ đọc pixel của ảnh.
> - CONV1 có $11\cdot11\cdot3\cdot96=34848$ weight. Thêm 96 bias được 34944 parameter. Cả hai đều làm tròn thành khoảng 35 nghìn, nên chỉ nhìn số đã làm tròn thì chưa biết có tính bias hay không. Ta tính một bias cho mỗi filter, giống như trong ví dụ $28\times28\times3$ có $3\cdot3\cdot3+1=28$ parameter cho mỗi filter. Với FC, ta tính một bias cho mỗi neuron. Cả bảng có 62 367 776 weight. Thêm 10 568 bias thì được 62 378 344 parameter.
> - Bảng đơn giản hoá đặt NORM sau POOL. Mục 3.5 của bài báo đặt normalization trước pooling ở hai block đầu. Cách thứ nhất chọn max trước rồi điều chỉnh độ lớn. Cách thứ hai điều chỉnh từng response trước khi chọn max. Đổi thứ tự giữ nguyên kích thước và số parameter nhưng có thể làm đổi giá trị.

> [!warn] Grouped convolution trong bản gốc
> Bảng simplified không ghi cách chia trên hai GPU. Trong bài báo, CONV2, CONV4 và CONV5 chia input và filter thành hai **group**. Mỗi filter chỉ đọc nửa số channel, vẫn có một bias. CONV3 đọc cả hai group. Giữ nguyên output, thay đúng ba dòng sau sẽ được **60 965 224** parameter.
> - CONV2. $(25\cdot48+1)256=307456$.
> - CONV4. $(9\cdot192+1)384=663936$.
> - CONV5. $(9\cdot192+1)256=442624$.
>
> Con số khoảng 60 triệu parameter trong bài báo ứng với bản có group này. Để chọn cách đếm, hãy nhìn vào các channel nối với một filter. Nếu filter đọc tất cả channel thì dùng bảng lớn. Nếu nó chỉ đọc các channel trong group của mình như trong kiến trúc gốc trên hai GPU thì dùng ba dòng vừa tính.

## Training và kết quả (mức B)

- **Data augmentation** tạo thêm biến thể khi train, chẳng hạn crop ngẫu nhiên và lật ngang ảnh xe đạp nếu vẫn giữ được label. **Dropout** ở FC6 và FC7 đặt ngẫu nhiên từng activation về 0 với xác suất $0.5$ khi train. Khi dự đoán, tắt việc bỏ ngẫu nhiên và dùng hệ số scale phù hợp với cách train. Cả hai giúp hạn chế overfitting.
- **Mini-batch SGD** dùng gradient trung bình trên nhóm 128 ảnh cho một bước. Momentum $0.9$, learning rate ban đầu $0.01$, chia 10 khi kết quả validation chững lại, lần đầu còn $0.001$. **L2 weight decay** hệ số $0.0005$ thêm $0.0005w$ vào gradient của weight, kéo nó về gần 0 khi update.
- **Top-5 error** đếm tỷ lệ ảnh mà class đúng nằm ngoài năm score cao nhất. Nếu class đúng xếp thứ tư, top-1 sai nhưng top-5 đúng. **Ensemble** ở đây lấy trung bình các dự đoán của nhiều CNN rồi xếp hạng.

> [!warn] Đọc đúng top-5 error của AlexNet
> Khi so sánh hai top-5 error, cần biết cả số network dùng để dự đoán và tập ảnh dùng để đo. Bảng 2 của bài báo ghi top-5 error trên **validation** ILSVRC 2012 là 18.2% cho một CNN và 15.4% cho ensemble bảy CNN. Trên **test**, ensemble đạt 15.3%. AlexNet cũng giúp ReLU phổ biến trong CNN. Ở mục 3.1, các tác giả dẫn công trình trước đó của Nair và Hinton về ReLU.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A grayscale image $X$ is processed by one filter $K$ as printed (no flip), with bias 1, stride 1 and no padding. Apply ReLU and then $3\times3$ max pooling with stride 3 and no padding. Call the pooled value $h$.
> $$
> X=\begin{bmatrix}1&2&0&1\\0&3&1&2\\2&0&7&0\\1&2&0&3\end{bmatrix},
> \qquad K=\begin{bmatrix}1&0\\0&-1\end{bmatrix}.
> $$
> (a) Give the maps before and after ReLU and find $h$.
> (b) A sigmoid neuron takes $h$ with $w=0.5$, $b=-2.5$. Count all parameters, including biases, and find the receptive field of $h$.
> (c) For $t=1$, $E=\tfrac12(t-o)^2$ and $\eta=0.2$, compute $net,o,E,\delta$ and update only the sigmoid neuron.
> (d) Using the original weights, find $\partial E/\partial h$. Which entry of the pre-ReLU map receives this gradient?

## Lời giải

**(a)** Mỗi chiều còn $4-2+1=3$ ô. Tại mỗi vị trí lấy góc trên trái của patch trừ góc dưới phải rồi cộng 1. Ô đầu là $1-3+1=-1$. Ô cuối là $7-3+1=5$.

$$
\begin{bmatrix}-1&2&-1\\1&-3&2\\1&1&5\end{bmatrix}
\xrightarrow{\mathrm{ReLU}}
\begin{bmatrix}0&2&0\\1&0&2\\1&1&5\end{bmatrix}
\xrightarrow{\mathrm{max}} h=5.
$$

![Patch dưới phải cho 5, thắng max pooling. Khi đi ngược, chỉ ô này của bảng trước ReLU nhận gradient khác 0.](figures/cv18l-exam.svg)

**(b)** CONV có $2^2+1=5$ parameter, kể cả hai weight hiện bằng 0. ReLU và max pooling có 0. Neuron cuối có 2. Tổng là 7. Sau CONV, $r=2,j=1$. Sau pooling, $r=2+(3-1)1=4$. Receptive field lý thuyết là toàn ảnh $4\times4$.

**(c)** $net=0.5\cdot5-2.5=0$, $o=0.5$, $E=0.125$.

$$
\begin{aligned}
\delta&=(1-0.5)0.5(1-0.5)=0.125,\\
w'&=0.5+0.2\cdot0.125\cdot5=0.625,\\
b'&=-2.5+0.2\cdot0.125=-2.475.
\end{aligned}
$$

Kiểm tra với $h$ giữ nguyên. $net'=0.625\cdot5-2.475=0.65$ nên $o'\approx0.657$, gần 1 hơn.

**(d)** $\partial E/\partial net=-\delta$, $\partial net/\partial h=w$. Vậy $\partial E/\partial h=-0.125\cdot0.5=-0.0625$. Max gửi hết về ô hàng 3 cột 3 (đếm từ 1). Tại 5, ReLU có derivative 1, nên ô này nhận $-0.0625$. Tám ô khác nhận 0.

> [!warn] Hay sai
> - Cho $o=1$ khi $net=0$. Với step ở đầu bài, chỉ $net>0$ mới cho 1. Tại $net=0$, step cho 0, sign với nhãn $\pm1$ cho $-1$, còn sigmoid trong bài tập cho $0.5$.
> - Dùng $t-o$ của perceptron làm luôn $\delta$ của sigmoid với squared error.
> - Đọc ngược $w_{ji}$ hoặc dùng weight vừa sửa để tính hidden delta.
> - Trừ thêm một lần khi đã đặt $\delta=-\partial E/\partial net$.
> - Quên bias, hoặc cộng một bias cho từng pixel thay vì từng filter.
> - Quên floor, quên lần đặt đầu, hoặc chỉ cộng padding một bên.
> - Lấy $j$ mới để tính $r$ của chính layer đang xét.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải.

1. A perceptron outputs $o=\operatorname{sgn}(net)$. It returns $+1$ if $net>0$ and $-1$ otherwise. Start at $(w_1,w_2,b)=(0,0,0)$ with $\eta=0.5$. Process $(2,-1)$ with target $+1$ and then $(1,1)$ with target $-1$. Give both updates and check both predictions afterwards.
2. A hidden neuron has $net=0$ and sends its output to two neurons with weights $2,-1$ and deltas $0.0625,0.25$ respectively. Find its delta for sigmoid and for tanh. What would happen with ReLU if $net=-2$ and the downstream deltas stayed the same?
3. All neurons in a 2–2–1 network are sigmoid, with no biases. Take $x=(2,1)$, hidden weight rows $(0.5,-1)$ and $(-0.25,0.5)$, output weights $(1,-1)$, target 1, half squared error and $\eta=1$. Compute all outputs, deltas and new weights.
4. A $32\times29\times4$ input goes through 12 ordinary $5\times5$ filters with stride 2, padding 1 and biases, then $3\times3$ max pooling with stride 2 and no padding. Give both shapes, the total parameter count, final receptive field and jump. Use floor throughout.
5. AlexNet CONV5 takes 384 channels and produces 256 with $3\times3$ filters. Count parameters with biases for one group and for two equal groups. Now replace FC8 by a five-class linear layer on 4096 features. If all other parameters are frozen (held fixed), how many parameters can change?

> [!sol] Câu 1
> Mẫu đầu có $net=0$. Vì 0 không lớn hơn 0 nên $o=-1$, sai. $t-o=2$, cộng $0.5\cdot2\cdot(2,-1,1)=(2,-1,1)$, được $(w_1,w_2,b)=(2,-1,1)$.
> Mẫu sau có $net=2-1+1=2$, nên $o=+1$, sai. $t-o=-2$, cộng $0.5\cdot(-2)\cdot(1,1,1)=(-1,-1,-1)$, còn $(1,-2,0)$.
> Kiểm tra. Hai $net$ mới là $2+2+0=4$ và $1-2+0=-1$. Hai output là $+1$ và $-1$, đều đúng.

> [!sol] Câu 2
> Tổng từ hai nhánh là $2(0.0625)-0.25=-0.125$. Tại 0, sigmoid có derivative $0.25$, nên $\delta_h=-0.03125$. Tanh cho $o_h=0$, derivative $1-0^2=1$, nên $\delta_h=-0.125$. Tại $-2$ ReLU có derivative 0, nên $\delta_h=0$.

> [!sol] Câu 3
> Hai hidden sum là $0.5(2)-1=0$ và $-0.25(2)+0.5=0$, nên cả hai output là $0.5$. Output cuối có $net=0.5-0.5=0$, $o=0.5$, $E=0.125$.
> $\delta_O=0.5\cdot0.25=0.125$. Dùng weight cũ $1,-1$, hai hidden delta là $0.25(1)0.125=0.03125$ và $0.25(-1)0.125=-0.03125$.
> Mỗi output weight tăng $0.125\cdot0.5=0.0625$, thành $(1.0625,-0.9375)$. Hàng hidden đầu cộng $(0.0625,0.03125)$, hàng sau trừ cùng vector. Hai hàng mới là $(0.5625,-0.96875)$ và $(-0.3125,0.46875)$.

> [!sol] Câu 4
> CONV có $W_2=\lfloor29/2\rfloor+1=15$, $H_2=26/2+1=14$, tức $15\times14\times12$. Số parameter là $(25\cdot4+1)12=1212$.
> POOL có $12/2+1=7$ và $\lfloor11/2\rfloor+1=6$, tức $7\times6\times12$, không thêm parameter. Sau CONV, $(r,j)=(5,2)$. Sau POOL, $r=5+2\cdot2=9$, $j=2\cdot2=4$. Mỗi ô nhìn $9\times9$, hai tâm kề cách 4 pixel.

> [!sol] Câu 5
> Một group có $(9\cdot384+1)256=884992$. Hai group thì mỗi filter chỉ đọc $384/2=192$ channel, nên có $(9\cdot192+1)256=442624$. Cả hai cách đều có 256 bias.
> Chỉ FC mới được train. Mỗi class cần 4096 weight và một bias, vậy có $4097\cdot5=20485$ parameter thay đổi được.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Generic features | Thử dùng lại trên task khác |
| Perceptron | $o=1$ khi $w^\top x+b>0$, còn lại trả 0 hoặc $-1$ tuỳ bộ nhãn $1,0$ hay $\pm1$, sửa bằng $\eta(t-o)x_i$ |
| Delta rule, batch | $\Delta w_i=\eta\sum_d(t_d-o_d)x_{id}$ với $o_d=w\cdot x_d$ |
| Gate | add chép gradient, mul đổi chéo, max chỉ về bên lớn hơn |
| MLP | Hidden layer cần nonlinearity để vượt giới hạn linear classifier |
| Step | Derivative bằng 0 ngoài điểm nhảy, không xác định tại điểm nhảy |
| Sigmoid, tanh | Derivative $o(1-o)$, $1-o^2$ |
| ReLU | $\max(0,net)$, derivative 0 bên âm, 1 bên dương |
| Leaky ReLU, ELU | $\max(0.01u,u)$. $\alpha(e^u-1)$ khi $u\le0$ |
| Backward | Nhân local gradient, cộng các nhánh quay về |
| Sigmoid, squared error | $\delta_k=(t_k-o_k)o_k(1-o_k)$ |
| Hidden sigmoid | $\delta_h=o_h(1-o_h)\sum_k w_{kh}\delta_k$ |
| Update | $\Delta w_{ji}=\eta\delta_j x_{ji}$, $\Delta b_j=\eta\delta_j$ |
| Momentum | Cộng $\alpha$ lần bước trước |
| CONV | Local connectivity, weight sharing |
| Output width | $\lfloor(W-F+2P)/S\rfloor+1$. Giữ size khi $S=1$, $P=(F-1)/2$ |
| CONV parameters | $(F^2D_1+1)M$ cho $M$ filter thường |
| Max / average pooling | Giữ số channel, 0 parameter |
| Receptive field | $(r,j)\to(r+(F-1)j,jS)$ |
| FC | $(n+1)m$ cho $n$ input, $m$ output |
| AlexNet | 5 CONV, 3 FC. POOL3 cho $6\times6\times256$. CONV1 có 34 848 weight, 34 944 nếu tính bias |

# Đi sâu hơn: vì sao network sâu, và vì sao ReLU

**Sâu thay vì rộng.** Dùng công thức receptive field ở trên: hai CONV $3\times3$ xếp chồng với stride 1 nhìn được $1+2+2=5$ pixel mỗi chiều, bằng một CONV $5\times5$. Với $C$ channel vào và $C$ channel ra, hai layer $3\times3$ cần $2\cdot9C^2=18C^2$ weight, còn một layer $5\times5$ cần $25C^2$. Ba layer $3\times3$ nhìn $7\times7$ với $27C^2$ weight thay vì $49C^2$. Vừa ít weight hơn, vừa có thêm ReLU ở giữa. Đây là lập luận của VGG (Simonyan và Zisserman, 2015). Ngoài ra layer sau dùng lại được feature của layer trước. Edge ghép thành góc, góc ghép thành bánh xe. Một layer rất rộng phải học riêng từng tổ hợp.

**Cái giá của độ sâu.** Trong công thức hidden delta, mỗi lần đi ngược qua một layer ta nhân với derivative của activation. Derivative của sigmoid lớn nhất là $0.25$, tại $net=0$. Đi ngược qua $n$ layer sigmoid, phần thừa số đến từ activation nhiều nhất là $0.25^n$.

| Số layer đi ngược qua | 1 | 2 | 5 | 10 |
|---|---|---|---|---|
| Sigmoid, nhiều nhất | 0.25 | 0.0625 | 0.00098 | 0.00000095 |
| ReLU, neuron đang bật | 1 | 1 | 1 | 1 |

Nếu weight không đủ lớn để bù lại, các layer đầu gần như không nhận được gradient và học rất chậm. Đó là **vanishing gradient**. ReLU có derivative đúng bằng 1 trên mọi neuron đang bật, nên thừa số này không co lại. Đây là lý do chính khiến AlexNet và các network sau nó dùng ReLU.

Hai kỹ thuật khác cũng giữ cho tín hiệu và gradient ở mức vừa phải. Một là khởi tạo weight với độ lớn phù hợp số input của mỗi neuron. Hai là **batch normalization** (Ioffe và Szegedy, 2015). Trong mỗi mini-batch, nó trừ mean và chia standard deviation của từng channel, rồi cho network học lại một scale và một shift. Ví dụ ba giá trị $(2,4,6)$ có mean 4 và standard deviation khoảng $1.633$. Sau khi chuẩn hoá, chúng thành khoảng $(-1.225,0,1.225)$.

# Đi sâu hơn: gradient của softmax với cross-entropy

Bài [0.4](/learn/cv/0-4-machine-learning-basics) đã định nghĩa softmax và cross-entropy. AlexNet dùng cặp này ở output thay cho sigmoid với squared error. Lý do nằm ở gradient. Gọi $z_k$ là logit, $p_k$ là xác suất sau softmax, $t$ là target one-hot với class đúng $y$.

$$
p_k=\frac{e^{z_k}}{\sum_j e^{z_j}},\qquad
E=-\sum_k t_k\ln p_k=-z_y+\ln\sum_j e^{z_j}.
$$

Lấy derivative theo một logit $z_k$. Số hạng $-z_y$ cho $-1$ nếu $k=y$ và $0$ nếu khác, tức $-t_k$. Số hạng logarithm cho $e^{z_k}/\sum_j e^{z_j}=p_k$. Vậy

$$
\frac{\partial E}{\partial z_k}=p_k-t_k,\qquad
\delta_k=-\frac{\partial E}{\partial z_k}=t_k-p_k.
$$

Lấy lại hai logit $(0,\ln3)$ của phần AlexNet, $p=(0.25,0.75)$. Nếu class đúng là class đầu thì $t=(1,0)$, $E=-\ln0.25\approx1.386$ và $\delta=(0.75,-0.75)$. So với $\delta_k=(t_k-o_k)o_k(1-o_k)$ của sigmoid với squared error, ở đây không còn thừa số $o_k(1-o_k)$. Khi network sai một cách rất tự tin, thừa số đó gần 0 và sigmoid học chậm đúng lúc cần sửa nhiều nhất. Với softmax và cross-entropy, $t_k-p_k$ lúc đó vẫn lớn.

# Đi sâu hơn: gradient của một filter dùng chung

Trong MLP ta tính gradient cho một dây. Trong CNN cùng một weight xuất hiện ở nhiều vị trí. Có thể tưởng tượng tạm sao chép weight cho mỗi vị trí khi forward rồi cộng tất cả gradient về bản gốc khi backward.

Trượt filter $[a,b]$ với bias $c$ trên hàng $[1,2,3]$, stride 1, không padding. Hai output trước activation là $u=a+2b+c$ và $v=2a+3b+c$. Giả sử $\partial E/\partial u=2$ và $\partial E/\partial v=-1$. Nhích $a$ lên một chút làm $u$ tăng một lần, $v$ tăng hai lần lượng đó. Vậy

$$
\begin{aligned}
\partial E/\partial a&=2(1)-1(2)=0,\\
\partial E/\partial b&=2(2)-1(3)=1,\\
\partial E/\partial c&=2(1)-1(1)=1.
\end{aligned}
$$

Hai vị trí bất đồng về $a$ và triệt tiêu nhau đúng bằng 0. Mặc dù dùng hai lần, mỗi weight chỉ nhận **một** update sau khi cộng.

**Convolution như một phép nhân matrix.** Cách nhìn sao chép weight còn cho một cách tính, thường gọi là im2col. Trải mỗi patch thành một hàng và trải filter thành một vector. Với $X$ và $K$ của ví dụ tính tay ở trên, hai patch cho hai hàng 9 số.

$$
\begin{bmatrix}1&1&4&1&2&5&0&1&3\\1&4&2&2&5&1&1&3&0\end{bmatrix}
\begin{bmatrix}-1\\0\\1\\-1\\0\\1\\-1\\0\\1\end{bmatrix}
=\begin{bmatrix}10\\-1\end{bmatrix}.
$$

Vậy một CONV layer là một FC layer bị ràng buộc: mọi hàng dùng chung một bộ weight, và mỗi hàng chỉ chứa một patch. Thư viện thường tính convolution theo cách này vì phép nhân matrix đã được tối ưu rất kỹ.

# Đi sâu hơn: transfer learning

Quay lại ảnh xe đạp. Giả sử chỉ có ít ảnh đã gán label cho ba class xe đạp, xe máy và ô tô. **Transfer learning** dùng lại điều network đã học từ một task khác. Các layer đầu có thể đã học edge và màu có ích cho nhiều vật. Các layer cuối thường gắn với class cũ hơn.

1. Lấy AlexNet đã train trên ImageNet (**pretrained**). Dùng cùng cách chuẩn bị ảnh như khi pretrain. Bỏ FC8, dùng vector 4096 số sau ReLU của FC7 làm feature.
2. **Fixed feature extractor**. Freeze phần giữ lại, tức giữ nguyên các parameter. Có thể tính sẵn vector cho mỗi ảnh với dropout tắt. Train classifier mới có $(4096+1)3=12291$ parameter.
3. **Fine-tuning**. Thử cho phép update thêm vài layer cuối, thường với learning rate nhỏ hơn ở phần pretrained. So trên validation để quyết định có đáng mở thêm layer hay không. Giữ test riêng đến cuối.

Để tìm **vị trí** từng xe, ta còn cần cấu trúc không gian. Có thể giữ cả feature map từ phần CONV làm input cho một bộ dự đoán bounding box, như các detector ở bài [9](/learn/cv/9-object-detection). Phần trích feature dùng chung này thường gọi là **backbone**. Phần chuyên dự đoán cho task mới gọi là **head**.

# Đi sâu hơn: residual connection trong ResNet

Giả sử một nhóm layer chỉ cần sửa nhẹ input $x$. Nếu muốn giữ nguyên $x$, làm sao để nhóm đó không phải học chép lại từng số? Trong ResNet, một nhánh tính phần sửa $F(x)$, một **shortcut** chuyển thẳng $x$ tới phép cộng. Ngay tại phép cộng, trước activation nếu có, ta có

$$
y=x+F(x).
$$

Với $x=(2,3)$ và $F(x)=(-0.5,1)$ thì $y=(1.5,4)$. Nếu $F(x)=0$ ta được identity. Cộng từng ô đòi hai nhánh cùng shape. Nếu khác số channel có thể chiếu nhánh tắt bằng convolution $1\times1$, thêm stride phù hợp nếu cần giảm kích thước.

Nhìn backward trong trường hợp một số, $\frac{dE}{dx}=\frac{dE}{dy}(1+F'(x))$. Số 1 là phần đi qua shortcut. Ngay cả khi $F'(x)=0$, gradient đến phép cộng vẫn truyền nguyên qua nhánh này. Đây cũng là lý do ta gặp lại phép cộng như vậy trong Transformer.

# Đọc thêm

- Stanford CS231n, [Backpropagation](https://cs231n.github.io/optimization-2/), [Neural Networks](https://cs231n.github.io/neural-networks-1/), [Convolutional Neural Networks](https://cs231n.github.io/convolutional-networks/) và [Transfer Learning](https://cs231n.github.io/transfer-learning/).
- Y. LeCun và cộng sự. [Backpropagation Applied to Handwritten Zip Code Recognition](https://ieeexplore.ieee.org/abstract/document/6795724). Neural Computation, 1989.
- Y. LeCun, L. Bottou, Y. Bengio, P. Haffner. [Gradient-Based Learning Applied to Document Recognition](https://proceedingsoftheieee.ieee.org/gradient-based-learning-applied-to-document-recognition/). Proceedings of the IEEE, 1998. LeNet-5.
- A. Krizhevsky, I. Sutskever, G. E. Hinton. [ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf). 2012. Xem hình 1, mục 3.5 và bảng 2.
- K. He, X. Zhang, S. Ren, J. Sun. [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385). CVPR 2016.
- T. Mitchell. Machine Learning. McGraw-Hill, 1997. Chương 4, Artificial Neural Networks, trình bày perceptron rule, delta rule, thuật toán backpropagation và momentum. Bảng 4.2 tóm tắt cách tính delta và update weight cho từng mẫu.
- M. Nielsen. [Neural Networks and Deep Learning](http://neuralnetworksanddeeplearning.com/). 2015. Chương 2 về backpropagation, chương 5 về vanishing gradient.
- I. Goodfellow, Y. Bengio, A. Courville. [Deep Learning](https://www.deeplearningbook.org/). MIT Press, 2016. Chương 6 (deep feedforward networks) và chương 9 (convolutional networks).
- K. Simonyan, A. Zisserman. [Very Deep Convolutional Networks for Large-Scale Image Recognition](https://arxiv.org/abs/1409.1556). ICLR 2015. VGG.
- S. Ioffe, C. Szegedy. [Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift](https://arxiv.org/abs/1502.03167). ICML 2015.
