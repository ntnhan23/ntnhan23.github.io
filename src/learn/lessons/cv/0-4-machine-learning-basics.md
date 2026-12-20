---
title: "CV 0.4: Machine learning cơ bản"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Bài này trình bày perceptron, activation function, multilayer network, backpropagation, loss, overfitting và cách tính tay accuracy, precision, recall và F1 cho một classifier."
lang: "vi"
translation: "cv/0-4-machine-learning-basics-en"
---

Khi nhìn một khuôn mặt chụp nghiêng, ta có thể chỉ thấy một mắt. Nếu máy chỉ nhận ra mặt người khi thấy đủ hai mắt và một mũi, nó sẽ bỏ sót ảnh này. Ta có thể tự chọn những **feature** cần đo trên ảnh, như khoảng cách giữa hai mắt, hoặc để máy học cách nhận ra khuôn mặt từ nhiều ảnh chụp ở các góc khác nhau. Bài này giải thích cách một model học từ những lần đoán sai và cách đánh giá nó trên ảnh mới.

> [!key] Bài này cần gì
> Cần biết dot product ở bài 0.1, chain rule và gradient descent ở bài 0.2. Ở **mức A**, bạn cần tự tính được bằng tay. Ở **mức B**, cần hiểu và nhớ cách dùng từng công thức. Với **mức C**, đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta bắt đầu bằng cách cho một perceptron học cổng AND. Với XOR, ta sẽ thấy vì sao một đường thẳng là chưa đủ. Từ đó ta thêm hidden layer và activation function, rồi dùng backpropagation để tìm xem mỗi weight ảnh hưởng đến loss ra sao. Sau khi tìm hiểu cách train và nhận biết overfitting, ta dùng confusion matrix để đếm số lần classifier báo nhầm và số lần bỏ sót. Trong bài tập tổng hợp, ta cập nhật từng weight của mạng 2-2-1.

# Machine learning là gì

Để máy học nhận ra khuôn mặt, ta chuẩn bị cả ảnh có mặt người lẫn ảnh không có mặt người. Mỗi ảnh đi kèm một **label** cho biết đáp án đúng. Máy dự đoán cho từng ảnh, so với label rồi điều chỉnh cách dự đoán. Cách học từ dữ liệu có label này gọi là **supervised learning**. Ta cần bốn thành phần sau.

1. **Data** gồm các cặp (input $x$, đáp án $t$). Trong computer vision, $x$ là ảnh hoặc một dãy số mô tả ảnh (feature vector). Đáp án $t$ có thể là class label hoặc bounding box bao quanh vật.
2. **Model** là hàm $f(x; w)$ dùng các weight $w$ để dự đoán từ $x$. Hàm này có thể đơn giản như $w \cdot x + b$, với $b$ là bias, hoặc phức tạp như cả một convolutional neural network (CNN).
3. **Loss**: một con số đo $f(x; w)$ sai so với $t$ bao nhiêu.
4. **Optimization**: chỉnh $w$ để loss nhỏ lại, thường bằng gradient descent (bài 0.2).

Vài từ hay gặp:

- Trong **supervised learning**, nếu cần chọn một class (mèo hay chó), ta có bài toán **classification**. Nếu cần dự đoán một số thực, chẳng hạn một toạ độ của bounding box, ta có bài toán **regression**.
- Với **unsupervised learning**, máy tự tìm cấu trúc trong dữ liệu không có label. Chẳng hạn, **clustering** gom những ảnh giống nhau vào cùng một nhóm.
- **Train, validation, test** là ba phần của dữ liệu, mỗi phần có một việc riêng. Model học weight trên **train set**. Ta dùng **validation set** để chọn các hyperparameter như learning rate và số layer. Đến cuối cùng ta mới chấm điểm model trên **test set** đã để riêng.

> [!warn] Đừng chạm vào test set
> Nếu ta dựa vào kết quả trên test set để chọn model, lựa chọn đó đã chịu ảnh hưởng của chính những ảnh dùng để đánh giá. Accuracy trên test set lúc này có thể cao hơn accuracy trên ảnh mới. Hãy dùng validation set để chọn model và chỉ dùng test set một lần ở cuối.

# Perceptron và linear classifier

**Perceptron** là neuron đơn giản nhất. Nó tính một tổng có trọng số rồi so với 0:

$$
net = w \cdot x + b = w_1 x_1 + w_2 x_2 + \dots + b, \qquad o = \begin{cases} 1 & net > 0 \\ 0 & net \leq 0 \end{cases}
$$

Tập điểm có $w \cdot x + b = 0$ là một đường thẳng (trong 2D) hoặc một **hyperplane** (nhiều chiều), gọi là **decision boundary**. $w$ vuông góc với đường đó và chỉ về phía lớp 1; $b$ dời đường đi xa hay gần gốc toạ độ. Vì boundary luôn thẳng, perceptron là một **linear classifier**.

## Luật cập nhật

Với mỗi input $x$, ta so output $o$ với target $t$. Hiệu $t - o$ cho biết cần tăng hay giảm $net$ cho chính input đó. Ta dùng hiệu này để cập nhật cả $w$ và $b$.

$$
w \leftarrow w + \eta\,(t - o)\,x, \qquad b \leftarrow b + \eta\,(t - o)
$$

$\eta$ là **learning rate**, quyết định độ lớn của mỗi bước cập nhật. Đoán đúng thì $t - o = 0$, cả weight và bias đều giữ nguyên. Đoán 0 khi đáp án là 1 thì ta cộng $\eta x$ vào $w$ và cộng $\eta$ vào $b$. Tính lại trên cùng input, ta sẽ được $net$ lớn hơn. Nếu đoán 1 khi đáp án là 0, hai thay đổi này đổi dấu và $net$ giảm.

> [!key] Perceptron convergence
> Nếu hai lớp tách được bằng một đường thẳng (**linearly separable**), luật trên chắc chắn dừng sau hữu hạn bước với một đường tách đúng. Nếu không tách được, nó lặp mãi.

Trong hình tương tác, hai class dùng label $t = +1$ và $t = -1$. Mỗi khi một điểm nằm sai phía hoặc ngay trên decision boundary, ta cập nhật $w \leftarrow w + \eta\,t\,x$ và cộng $\eta t$ vào bias. Để nguyên các giá trị ban đầu và bấm "Sửa một lỗi" liên tiếp. Sau 9 lần, decision boundary tách đúng cả 8 điểm.

![Perceptron trên 8 điểm](figures/perceptron.fig)

## Tính tay: perceptron học cổng AND

Quay lại với label 0 và 1. Input $(x_1, x_2) \in \{0, 1\}^2$, đáp án là $x_1$ AND $x_2$. Bắt đầu với $w = (0, 0)$, $b = 0$, $\eta = 0.5$. Một lượt đi qua tất cả input gọi là một **epoch**. Bảng dưới ghi lại epoch đầu, mỗi hàng dùng weight và bias vừa tính ở hàng trước.

| $x$ | $t$ | $net$ | $o$ | Cập nhật | $w$, $b$ sau đó |
|---|---|---|---|---|---|
| (0, 0) | 0 | 0 | 0 | không | (0, 0), 0 |
| (0, 1) | 0 | 0 | 0 | không | (0, 0), 0 |
| (1, 0) | 0 | 0 | 0 | không | (0, 0), 0 |
| (1, 1) | 1 | 0 | 0 | $+0.5 \cdot (1, 1)$, $b + 0.5$ | (0.5, 0.5), 0.5 |

Sau thêm 4 epoch nữa thì không còn điểm nào sai, perceptron dừng ở $w = (1, 0.5)$, $b = -1$. Kiểm tra: $(1, 1)$ cho $net = 0.5 > 0$, ra 1. $(1, 0)$ cho $0$, $(0, 1)$ cho $-0.5$, $(0, 0)$ cho $-1$: đều ra 0. Đúng hết.

![AND tách được, XOR thì không](figures/cv04-xor.svg)

Với AND, một đường thẳng tách được điểm duy nhất có output 1 khỏi các điểm còn lại. Với XOR, hai điểm xanh nằm ở hai góc đối diện. Đường nối hai điểm xanh cắt đường nối hai điểm đỏ, nên không thể đặt hai nhóm ở hai phía của một đường thẳng. Một perceptron chỉ vẽ được decision boundary thẳng. Để có decision boundary gấp khúc, ta có thể ghép nhiều neuron thành một **multilayer network** và cho mỗi neuron thực hiện thêm một phép biến đổi nonlinear.

# Activation function

Mỗi neuron tính $net = w \cdot x + b$ rồi dùng **activation function** để tạo output $o = \varphi(net)$. Với step function của perceptron, thay đổi nhỏ ở $net$ thường giữ nguyên output. Derivative bằng 0 ở hai phía của ngưỡng và không xác định ngay tại ngưỡng. Vì thế ta không thể dựa vào gradient này để chọn hướng cập nhật weight. Hãy nhìn độ dốc của bốn hàm dưới đây, nhất là khi input âm.

![Bốn activation function](figures/cv04-activation.svg)

| Hàm | Công thức | Derivative | Ưu và nhược |
|---|---|---|---|
| Sigmoid | $\sigma(x) = \frac{1}{1 + e^{-x}}$ | $\sigma(x)(1 - \sigma(x))$ | Ra 0 tới 1, đọc như xác suất. Bão hoà ở hai đầu nên gradient gần 0 (**vanishing gradient**); output không lấy 0 làm tâm |
| Tanh | $\tanh(x)$ | $1 - \tanh^2(x)$ | Ra −1 tới 1, tâm ở 0. Vẫn bão hoà |
| ReLU | $\max(0, x)$ | 1 nếu $x > 0$, 0 nếu $x < 0$ | Tính nhanh, không bão hoà phía dương. Neuron có thể "chết" nếu luôn nhận $x < 0$ vì cả output và derivative đều bằng 0 |
| Leaky ReLU | $\max(0.1x, x)$ | 1 hoặc 0.1 | Giống ReLU nhưng phía âm vẫn có gradient nhỏ, không chết |

> [!tip] Vì sao phải có activation
> Nếu bỏ activation, ghép hai linear layer $W_2(W_1 x)$ vẫn chỉ cho một linear map $(W_2 W_1)x$. Dù ghép bao nhiêu layer, decision boundary trong mặt phẳng vẫn là đường thẳng. Chính nonlinear activation cho phép mạng uốn cong decision boundary.

Khi tính backpropagation với sigmoid, ta đã có output từ bước dự đoán nên có thể tính ngay derivative. Tại $\sigma = 0.5$, derivative bằng $0.25$, giá trị lớn nhất của nó. Mỗi lần đi ngược qua một sigmoid, gradient được nhân với một số không quá 0.25. Nếu các weight không bù được mức giảm này, gradient về tới những layer đầu có thể rất nhỏ.

# Multilayer network và backpropagation

Một **multilayer perceptron** (MLP) gồm input layer, một hay nhiều **hidden layer**, rồi đến output layer. Hidden layer nằm giữa input và output. Mỗi neuron ở hidden layer hoặc output layer nhận output của tất cả neuron ở layer ngay trước nó. Cách nối này gọi là **fully connected**.

Trong **forward pass**, ta tính output lần lượt từ input layer đến output layer. Muốn chỉnh một weight, ta cần biết thay đổi weight đó ảnh hưởng đến loss ra sao. **Backpropagation** dùng chain rule (bài 0.2) để lần ngược từ loss về từng weight. Với sigmoid và loss $E = \frac{1}{2}\sum (t - o)^2$, ta dùng $\delta$ để ghi lại ảnh hưởng của $net$ tại mỗi neuron. Ở output neuron, ta nhân derivative của sigmoid với hiệu giữa target và output.

$$
\delta_k = o_k(1 - o_k)(t_k - o_k) \quad \text{(output neuron } k\text{)}
$$

$$
\delta_h = o_h(1 - o_h)\sum_k w_{kh}\,\delta_k \quad \text{(hidden neuron } h\text{)}
$$

$$
\Delta w_{ji} = \eta\,\delta_j\,x_{ji}
$$

trong đó $x_{ji}$ là input thứ $i$ đi vào neuron $j$. $\delta_j$ chính là $-\frac{\partial E}{\partial net_j}$, nên $w \leftarrow w + \eta\,\delta\,x$ cũng là $w \leftarrow w - \eta\,\frac{\partial E}{\partial w}$ của bài 0.2.

> [!key] Delta của hidden neuron
> Hidden neuron không có target riêng. Hãy lần theo từng đường nối từ neuron $h$ tới output neuron $k$. Mỗi đường gửi ngược một phần $\delta_k$ nhân với weight $w_{kh}$ của đường đó. Ta cộng các phần này rồi nhân với derivative của sigmoid tại $h$.

Trong phần **Bài tập tổng hợp có lời giải**, ta sẽ tính từng bước trên mạng 2-2-1, từ dự đoán ban đầu đến lần dự đoán thứ hai với weight mới.

# Loss function

Loss biến "sai bao nhiêu" thành một con số để tối ưu.

## Mean squared error

Cho regression (toạ độ box, giá trị pixel):

$$
\text{MSE} = \frac{1}{N}\sum_{i=1}^{N} (y_i - t_i)^2
$$

Giả sử model dự đoán $2, 4, 5$ khi target lần lượt là $3, 4, 7$. Lấy từng dự đoán trừ target được $-1, 0, -2$. Bình phương từng số được $1, 0, 4$, rồi lấy trung bình được MSE $= 5/3 \approx 1.667$. Đây là một dạng **L2 loss**.

## Softmax và cross-entropy

Cho classification nhiều lớp. Model ra một **score** $s_k$ cho mỗi lớp. **Softmax** biến score thành xác suất:

$$
p_k = \frac{e^{s_k}}{\sum_j e^{s_j}}
$$

Với class đúng $y$, ta muốn loss nhỏ khi $p_y$ gần 1 và tăng mạnh khi $p_y$ gần 0. **Cross-entropy loss** có đúng tính chất đó.

$$
L = -\ln p_y
$$

Tính tay với score $s = (2, 1, 0)$:

1. $e^2 \approx 7.389$, $e^1 \approx 2.718$, $e^0 = 1$, tổng $11.107$.
2. $p = (0.665, 0.245, 0.090)$.
3. Nếu lớp đúng là lớp đầu: $L = -\ln 0.665 \approx 0.408$. Nếu lớp đúng là lớp cuối: $L = -\ln 0.090 \approx 2.408$.

Đoán đúng và tự tin thì loss gần 0; tự tin mà sai thì loss lớn. Với hai lớp, softmax thu về sigmoid và loss là **binary cross-entropy** $-[t\ln o + (1 - t)\ln(1 - o)]$: với $o = 0.8$, đáp án 1 cho $0.223$, đáp án 0 cho $1.609$. "Softmax loss" của R-CNN (Phần 9) chính là softmax kèm cross-entropy.

> [!warn] Score không phải xác suất
> Score có thể âm hay lớn tuỳ ý. Chỉ sau softmax (hoặc sigmoid) mới đọc được như xác suất. Cộng cùng một hằng số vào mọi score thì softmax không đổi.

# Training: SGD, batch, epoch

- **Gradient descent** dùng gradient của loss trên toàn bộ train set: chính xác nhưng chậm với hàng triệu ảnh.
- **Stochastic gradient descent** (SGD) có thể ước lượng gradient từ một nhóm nhỏ ảnh gọi là **mini-batch**, chẳng hạn 128 ảnh. Ta cập nhật weight sau mỗi mini-batch. Gradient ước lượng dao động nhiều hơn, nhưng mỗi lần cập nhật tốn ít công tính hơn.
- Một **epoch** là một lượt đi hết train set. 50 000 ảnh, batch 128 thì một epoch là $\lceil 50000 / 128 \rceil = 391$ lần cập nhật.
- **Learning rate** quá lớn có thể làm loss dao động mạnh hoặc tăng vọt. Nếu quá nhỏ, model học rất chậm. Một cách chọn là bắt đầu với $10^{-2}$ rồi chia 10 mỗi khi validation accuracy ngừng tăng.

# Overfitting và cách chống

![Underfit, vừa và overfit](figures/cv04-fit.svg)

- **Underfitting**: model quá đơn giản, sai nhiều cả trên train lẫn test.
- **Overfitting**: model học thuộc cả nhiễu của train set. Train accuracy rất cao, validation thấp hẳn. Dấu hiệu rõ nhất: train loss vẫn giảm mà validation loss bắt đầu tăng.

Cách chống overfitting:

| Cách | Làm gì |
|---|---|
| Thêm data, **data augmentation** | Tạo thêm ảnh để train bằng cách lật, cắt, xoay hoặc đổi màu ảnh gốc sao cho label vẫn đúng |
| **Weight decay** (L2 regularization) | Cộng $\lambda\lVert w \rVert^2$ vào loss để weight không phình to |
| **Dropout** | Khi train, tắt ngẫu nhiên mỗi neuron với xác suất $p$ (hay dùng 0.5), buộc mạng không dựa vào vài neuron |
| **Early stopping** | Dừng ở epoch validation loss thấp nhất |
| Model nhỏ hơn | Ít tham số thì khó học thuộc |

# Chấm điểm một classifier

Quay lại bài toán tìm ảnh có mặt người. Máy có thể báo có mặt người trong một ảnh trống hoặc bỏ sót một khuôn mặt chụp nghiêng. Khi tính **accuracy**, tức tỉ lệ ảnh được phân loại đúng, cả hai trường hợp đều tính là một lần sai. Để phân biệt hai kiểu sai, ta lập **confusion matrix**. Mỗi hàng ghi dự đoán của classifier, mỗi cột ghi đáp án thật.

| | Thật là có | Thật là không |
|---|---|---|
| Đoán có | **TP** (true positive) | **FP** (false positive) |
| Đoán không | **FN** (false negative) | **TN** (true negative) |

$$
\text{Precision} = \frac{TP}{TP + FP}, \qquad \text{Recall} = \frac{TP}{TP + FN}, \qquad F_1 = \frac{2 \cdot P \cdot R}{P + R}
$$

- **Precision**: trong những lần báo "có", bao nhiêu phần đúng.
- **Recall**: trong những vật thật, bắt được bao nhiêu phần.
- **F1**: trung bình điều hoà của hai cái, thấp nếu một trong hai thấp.

Xét 100 ảnh với $TP = 40$, $FP = 10$, $FN = 20$, $TN = 30$. Ta tính được accuracy $= 70/100 = 0.7$, precision $= 40/50 = 0.8$, recall $= 40/60 \approx 0.667$, $F_1 = \frac{2 \cdot 0.8 \cdot 0.667}{1.467} \approx 0.727$.

> [!warn] Accuracy dễ lừa
> Nếu 99% ảnh không có mèo, một model luôn trả lời "không" đạt accuracy 99% mà recall bằng 0. Với dữ liệu lệch (như detection: hầu hết vị trí là nền), luôn nhìn precision và recall.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A 2-2-1 network uses sigmoid in every neuron and has no biases. The input is $x = (1, 1)$, the target is $t = 1$ and the learning rate is $\eta = 0.5$. The incoming weights are $(0.5, -0.5)$ for H1 and $(1, 1)$ for H2. The weights from H1 and H2 to the output neuron O are $(1, -1)$, respectively. Run a forward pass and compute the loss $E = \frac{1}{2}(t - o)^2$. Then use backpropagation to update every weight.

![Mạng 2-2-1](figures/cv04-mlp.svg)

## Lời giải

**Forward pass**

1. H1: $net = 0.5 \cdot 1 + (-0.5) \cdot 1 = 0$, $o_{H1} = \sigma(0) = 0.5$.
2. H2: $net = 1 + 1 = 2$, $o_{H2} = \sigma(2) \approx 0.8808$.
3. O: $net = 1 \cdot 0.5 + (-1) \cdot 0.8808 = -0.3808$, $o = \sigma(-0.3808) \approx 0.4059$.
4. Loss: $E = \frac{1}{2}(1 - 0.4059)^2 \approx 0.1765$.

**Backward pass**

5. Output: $\delta_O = o(1 - o)(t - o) = 0.4059 \cdot 0.5941 \cdot 0.5941 \approx 0.1433$.
6. H1: $\delta_{H1} = 0.5 \cdot 0.5 \cdot (1 \cdot 0.1433) \approx 0.0358$.
7. H2: $\delta_{H2} = 0.8808 \cdot 0.1192 \cdot (-1 \cdot 0.1433) \approx -0.0150$.

Bước 6 và 7 dùng weight **cũ** của lớp output. Tính hết mọi $\delta$ trước rồi mới cập nhật.

**Cập nhật** ($\Delta w = \eta\,\delta\,\text{input}$)

| Weight | Cũ | $\Delta w$ | Mới |
|---|---|---|---|
| H1 → O | 1 | $0.5 \cdot 0.1433 \cdot 0.5 = 0.0358$ | 1.0358 |
| H2 → O | −1 | $0.5 \cdot 0.1433 \cdot 0.8808 = 0.0631$ | −0.9369 |
| x1 → H1, x2 → H1 | 0.5, −0.5 | $0.5 \cdot 0.0358 \cdot 1 = 0.0179$ | 0.5179, −0.4821 |
| x1 → H2, x2 → H2 | 1, 1 | $0.5 \cdot (-0.0150) \cdot 1 = -0.0075$ | 0.9925, 0.9925 |

**Kiểm tra**: chạy forward lại với weight mới, H1 ra $\sigma(0.0358) \approx 0.509$, H2 ra $\sigma(1.985) \approx 0.879$, output ra $\sigma(-0.2965) \approx 0.426$. Output nhích từ 0.406 lên 0.426 về phía target 1, loss giảm từ 0.1765 xuống khoảng 0.1645. Đúng hướng.

# Năm câu tự kiểm tra

Tự làm cả năm câu ra giấy trước rồi mới mở lời giải. Khi đối chiếu, hãy kiểm tra từng bước tính để tìm chỗ sai đầu tiên. Nếu làm đúng ít nhất 4 trên 5 câu, bạn có thể chuyển sang bài 0.5.

1. A perceptron has $w = (1, -1)$, $b = 0.5$, step activation ($o = 1$ if $net > 0$, else 0) and learning rate $\eta = 0.5$. It sees $x = (1, 2)$ with target $t = 1$. Compute $net$ and $o$, then the updated $w$ and $b$.
2. A classifier outputs scores $(1, 3, 0)$ for three classes and the correct class is the second one. Compute the softmax probabilities and the cross-entropy loss.
3. On 200 test images a classifier gives $TP = 60$, $FP = 20$, $FN = 40$, $TN = 80$. Compute accuracy, precision, recall and F1.
4. A model predicts $o = (0.5, 0.2, 0.9)$ for the targets $t = (1, 0, 1)$. Compute the mean squared error. Which prediction adds the most to it?
5. A network reaches 99% accuracy on the training set but only 70% on the validation set. Name the problem and give three ways to reduce it.

> [!sol] Câu 1
> $net = 1 \cdot 1 + (-1) \cdot 2 + 0.5 = -0.5 \leq 0$, nên $o = 0$. Sai, $t - o = 1$.
>
> $w = (1, -1) + 0.5 \cdot 1 \cdot (1, 2) = (1.5, 0)$, $b = 0.5 + 0.5 = 1$.

> [!sol] Câu 2
> $e^1 \approx 2.718$, $e^3 \approx 20.086$, $e^0 = 1$, tổng $23.804$. $p \approx (0.114, 0.844, 0.042)$.
>
> $L = -\ln 0.844 \approx 0.170$.

> [!sol] Câu 3
> Accuracy $= (60 + 80)/200 = 0.7$. Precision $= 60/80 = 0.75$. Recall $= 60/100 = 0.6$.
>
> $F_1 = \frac{2 \cdot 0.75 \cdot 0.6}{1.35} \approx 0.667$.

> [!sol] Câu 4
> Đổi thứ tự phép trừ chỉ đổi dấu của hiệu, nên bình phương vẫn như nhau. Thử lấy target trừ dự đoán ở hai cặp đầu và đảo thứ tự ở cặp cuối. Ta được $0.5, -0.2, -0.1$. Bình phương từng số được $0.25, 0.04, 0.01$, tổng $0.30$. MSE $= 0.30 / 3 = 0.1$.
>
> Dự đoán đầu tiên ($0.5$ cho đáp án 1) góp $0.25$ trong $0.30$, nhiều nhất.

> [!sol] Câu 5
> **Overfitting**: model học thuộc train set nên kém trên dữ liệu mới.
>
> Cách giảm (ba trong số này): thêm data hoặc data augmentation, weight decay (L2), dropout, early stopping, dùng model nhỏ hơn.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Perceptron, câu 2 Softmax và cross-entropy, câu 3 Chấm điểm một classifier, câu 4 Mean squared error, câu 5 Overfitting.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| Train, validation, test | Học, chọn hyperparameter, chấm điểm cuối (chỉ một lần) |
| Perceptron | $o = 1$ nếu $w \cdot x + b > 0$; linear classifier |
| Perceptron rule | $w \leftarrow w + \eta(t - o)x$, $b \leftarrow b + \eta(t - o)$ |
| XOR | Không linearly separable, cần hidden layer |
| Sigmoid | $\frac{1}{1 + e^{-x}}$, derivative $\sigma(1 - \sigma) \leq 0.25$ |
| ReLU | $\max(0, x)$, nhanh, có thể chết; Leaky ReLU sửa |
| Delta output | $\delta_k = o_k(1 - o_k)(t_k - o_k)$ |
| Delta hidden | $\delta_h = o_h(1 - o_h)\sum_k w_{kh}\delta_k$ |
| Weight update | $\Delta w_{ji} = \eta\,\delta_j\,x_{ji}$ |
| MSE (L2 loss) | $\frac{1}{N}\sum (y - t)^2$ |
| Softmax | $p_k = e^{s_k} / \sum_j e^{s_j}$ |
| Cross-entropy | $-\ln p_y$ |
| Epoch, mini-batch | Một lượt hết train set; một nhóm nhỏ ảnh mỗi lần cập nhật |
| Overfitting | Train tốt, validation kém; augmentation, weight decay, dropout, early stopping |
| Precision, recall | $\frac{TP}{TP + FP}$, $\frac{TP}{TP + FN}$ |
| F1 | $\frac{2PR}{P + R}$ |

# Đọc thêm

- Stanford CS231n, ghi chú *Linear classification*, *Neural Networks Part 1* và *Optimization*: perceptron, activation, softmax và SGD với hình rất rõ.
- Simon Prince, *Understanding Deep Learning* (2023, đọc miễn phí tại udlbook.github.io), chương 2 tới 5 (supervised learning, mạng nông và sâu, loss function), chương 8 (đo hiệu năng) và chương 9 (regularization).
- Ian Goodfellow, Yoshua Bengio và Aaron Courville, *Deep Learning* (2016), chương 5: nền tảng machine learning, overfitting, train và test.
- David Rumelhart, Geoffrey Hinton và Ronald Williams, *Learning representations by back-propagating errors* (Nature, 1986): bài báo đưa backpropagation thành phổ biến.
