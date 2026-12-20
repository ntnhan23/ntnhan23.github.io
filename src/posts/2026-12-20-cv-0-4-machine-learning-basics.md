---
title: "CV 0.4: Machine learning cơ bản"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Perceptron, activation function, mạng nhiều lớp và backpropagation, loss, overfitting, rồi cách chấm một classifier và một detector: precision, recall, IoU, NMS và AP, kèm ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-0-4-machine-learning-basics-en"
---

Nửa đầu môn Computer Vision dùng feature do người thiết kế: Sobel, Harris, SIFT, HOG. Nửa sau để máy tự học feature từ dữ liệu: CNN, detector, Transformer, GAN. Bài này là cây cầu giữa hai nửa: một model học như thế nào, học sai ra sao, và chấm điểm nó bằng gì.

# Bài này dùng ở đâu

| Khái niệm | Slide nào dùng | Mức |
|---|---|---|
| Perceptron, linear classifier, cập nhật weight | Generic Features | A |
| Activation function: sigmoid, tanh, ReLU | Generic Features | A |
| Mạng nhiều lớp, backpropagation với delta | Generic Features (ví dụ mạng 3-2-2) | A |
| Loss: MSE, softmax, cross-entropy | Object Detection (softmax loss, L2 loss), Transformer | A |
| SGD, epoch, batch, learning rate | Generic Features (AlexNet), Object Detection | B |
| Overfitting, dropout, data augmentation | Generic Features (AlexNet dùng dropout 0.5) | B |
| Precision, recall, F1 | Object Detection, Object Tracking | A |
| IoU, NMS | Object Detection (YOLO) | A |
| AP, mAP | Object Detection | B |

Mức A là phải tính tay được, B là hiểu và nhớ công thức, C là đọc lướt.

# Machine learning là gì

Thay vì tự viết luật ("nếu có hai mắt và một mũi thì là mặt"), ta cho máy xem rất nhiều ví dụ có đáp án rồi để nó tự chỉnh tham số cho khớp. Bốn thành phần luôn có mặt:

1. **Data**: các cặp (input $x$, đáp án $t$). Trong vision, $x$ là ảnh hoặc feature vector, $t$ là nhãn lớp hoặc box.
2. **Model**: một hàm $f(x; w)$ có tham số $w$ (weight). Ví dụ $w \cdot x + b$, hay cả một CNN.
3. **Loss**: một con số đo $f(x; w)$ sai so với $t$ bao nhiêu.
4. **Optimization**: chỉnh $w$ để loss nhỏ lại, thường bằng gradient descent (bài 0.2).

Vài từ hay gặp:

- **Supervised learning**: có đáp án cho từng ví dụ. **Classification** khi đáp án là một lớp (mèo, chó), **regression** khi đáp án là số thực (toạ độ box).
- **Unsupervised learning**: không có đáp án, máy tự tìm cấu trúc, như gom cụm (clustering).
- **Train, validation, test**: chia data làm ba. Học trên **train set**, chọn siêu tham số (learning rate, số lớp) trên **validation set**, và chỉ chấm điểm cuối cùng trên **test set** chưa từng dùng.

> [!warn] Đừng chạm vào test set
> Chỉnh model theo kết quả test rồi báo cáo chính kết quả đó là tự lừa mình: con số sẽ đẹp hơn thực tế. Test set chỉ dùng một lần ở cuối.

# Perceptron và linear classifier

**Perceptron** là neuron đơn giản nhất. Nó tính một tổng có trọng số rồi so với 0:

$$
net = w \cdot x + b = w_1 x_1 + w_2 x_2 + \dots + b, \qquad o = \begin{cases} 1 & net > 0 \\ 0 & net \leq 0 \end{cases}
$$

Tập điểm có $w \cdot x + b = 0$ là một đường thẳng (trong 2D) hoặc một **hyperplane** (nhiều chiều), gọi là **decision boundary**. $w$ vuông góc với đường đó và chỉ về phía lớp 1; $b$ dời đường đi xa hay gần gốc toạ độ. Vì boundary luôn thẳng, perceptron là một **linear classifier**.

## Luật cập nhật

Với mỗi ví dụ, nếu đoán sai thì kéo $w$ về phía đúng:

$$
w \leftarrow w + \eta\,(t - o)\,x, \qquad b \leftarrow b + \eta\,(t - o)
$$

$\eta$ là **learning rate**. Đoán đúng thì $t - o = 0$, không đổi gì. Đoán 0 mà đáp án 1 thì $w$ được cộng thêm $x$, nên lần sau $w \cdot x$ lớn hơn.

> [!key] Perceptron convergence
> Nếu hai lớp tách được bằng một đường thẳng (**linearly separable**), luật trên chắc chắn dừng sau hữu hạn bước với một đường tách đúng. Nếu không tách được, nó lặp mãi.

Thử ở hình dưới. Hai lớp dùng nhãn $t = +1$ và $t = -1$, nên luật viết gọn thành $w \leftarrow w + \eta\,t\,x$ cho mỗi điểm bị sai (cùng một luật, chỉ đổi cách đặt nhãn). Bấm "Sửa một lỗi" liên tục: sau 9 lần, đường ranh giới tách đúng cả 8 điểm.

![Perceptron trên 8 điểm](figures/perceptron.fig)

## Tính tay: perceptron học cổng AND

Input $(x_1, x_2) \in \{0, 1\}^2$, đáp án là $x_1$ AND $x_2$. Bắt đầu $w = (0, 0)$, $b = 0$, $\eta = 0.5$. Epoch đầu:

| $x$ | $t$ | $net$ | $o$ | Cập nhật | $w$, $b$ sau đó |
|---|---|---|---|---|---|
| (0, 0) | 0 | 0 | 0 | không | (0, 0), 0 |
| (0, 1) | 0 | 0 | 0 | không | (0, 0), 0 |
| (1, 0) | 0 | 0 | 0 | không | (0, 0), 0 |
| (1, 1) | 1 | 0 | 0 | $+0.5 \cdot (1, 1)$, $b + 0.5$ | (0.5, 0.5), 0.5 |

Sau thêm 4 epoch nữa thì không còn điểm nào sai, perceptron dừng ở $w = (1, 0.5)$, $b = -1$. Kiểm tra: $(1, 1)$ cho $net = 0.5 > 0$, ra 1. $(1, 0)$ cho $0$, $(0, 1)$ cho $-0.5$, $(0, 0)$ cho $-1$: đều ra 0. Đúng hết.

![AND tách được, XOR thì không](figures/cv04-xor.svg)

Với XOR thì không đường thẳng nào tách được hai điểm xanh nằm chéo nhau. Đây chính là giới hạn của perceptron một lớp, và là lý do cần **multilayer network**: slide gọi perceptron là linear classifier, còn mạng nhiều lớp là nonlinear classifier.

# Activation function

Một neuron trong mạng nhiều lớp tính $net = w \cdot x + b$ rồi đưa qua **activation function** $o = \varphi(net)$. Hàm bậc thang của perceptron không có derivative dùng được, nên mạng thật dùng hàm trơn.

![Bốn activation function](figures/cv04-activation.svg)

| Hàm | Công thức | Derivative | Ưu và nhược |
|---|---|---|---|
| Sigmoid | $\sigma(x) = \frac{1}{1 + e^{-x}}$ | $\sigma(x)(1 - \sigma(x))$ | Ra 0 tới 1, đọc như xác suất. Bão hoà ở hai đầu nên gradient gần 0 (**vanishing gradient**); output không lấy 0 làm tâm |
| Tanh | $\tanh(x)$ | $1 - \tanh^2(x)$ | Ra −1 tới 1, tâm ở 0. Vẫn bão hoà |
| ReLU | $\max(0, x)$ | 1 nếu $x > 0$, 0 nếu $x < 0$ | Rất rẻ, không bão hoà phía dương, hội tụ nhanh hơn sigmoid nhiều lần (AlexNet). Neuron có thể "chết" nếu luôn nhận $x < 0$ |
| Leaky ReLU | $\max(0.1x, x)$ | 1 hoặc 0.1 | Giống ReLU nhưng phía âm vẫn có gradient nhỏ, không chết |

> [!tip] Vì sao phải có activation
> Nếu bỏ activation, hai lớp tuyến tính chồng lên nhau $W_2(W_1 x)$ vẫn chỉ là một phép tuyến tính $(W_2 W_1)x$. Mạng sâu bao nhiêu cũng chỉ vẽ được đường thẳng. Activation phi tuyến là thứ cho mạng uốn được ranh giới.

Derivative của sigmoid đáng nhớ vì nó xuất hiện trong mọi bài backprop tính tay: tại $\sigma = 0.5$ nó bằng $0.25$, và đó là giá trị lớn nhất. Mỗi lớp sigmoid nhân gradient với tối đa 0.25, nên qua nhiều lớp gradient teo dần.

# Mạng nhiều lớp và backpropagation

Một **multilayer network** (MLP) xếp các lớp neuron nối tiếp: input, một hay nhiều **hidden layer**, rồi output. Mỗi neuron nhận output của mọi neuron lớp trước (**fully connected**).

**Forward pass** tính từ trái qua phải. **Backpropagation** tính gradient từ phải qua trái bằng chain rule (bài 0.2). Với sigmoid và loss $E = \frac{1}{2}\sum (t - o)^2$, slide viết gọn bằng đại lượng $\delta$:

$$
\delta_k = o_k(1 - o_k)(t_k - o_k) \quad \text{(neuron output } k\text{)}
$$

$$
\delta_h = o_h(1 - o_h)\sum_k w_{kh}\,\delta_k \quad \text{(neuron ẩn } h\text{)}
$$

$$
\Delta w_{ji} = \eta\,\delta_j\,x_{ji}
$$

trong đó $x_{ji}$ là input thứ $i$ đi vào neuron $j$. $\delta_j$ chính là $-\frac{\partial E}{\partial net_j}$, nên $w \leftarrow w + \eta\,\delta\,x$ cũng là $w \leftarrow w - \eta\,\frac{\partial E}{\partial w}$ của bài 0.2.

> [!key] Delta của neuron ẩn
> Neuron ẩn không có đáp án riêng. Nó nhận "lỗi" gửi ngược từ các neuron output, mỗi phần nặng theo weight nối tới đó. Đó là toàn bộ ý tưởng của backpropagation.

Phần Ví dụ tính tay đầy đủ ở cuối bài làm trọn một vòng trên mạng 2-2-1.

# Loss function

Loss biến "sai bao nhiêu" thành một con số để tối ưu.

## Mean squared error

Cho regression (toạ độ box, giá trị pixel):

$$
\text{MSE} = \frac{1}{N}\sum_{i=1}^{N} (y_i - t_i)^2
$$

Ví dụ: dự đoán $2, 4, 5$, đáp án $3, 4, 7$. Sai số $-1, 0, -2$, bình phương $1, 0, 4$, MSE $= 5/3 \approx 1.667$. Slide detection gọi đây là **L2 loss** khi dùng cho box.

## Softmax và cross-entropy

Cho classification nhiều lớp. Model ra một **score** $s_k$ cho mỗi lớp. **Softmax** biến score thành xác suất:

$$
p_k = \frac{e^{s_k}}{\sum_j e^{s_j}}
$$

rồi **cross-entropy loss** phạt theo xác suất của lớp đúng $y$:

$$
L = -\ln p_y
$$

Tính tay với score $s = (2, 1, 0)$:

1. $e^2 \approx 7.389$, $e^1 \approx 2.718$, $e^0 = 1$, tổng $11.107$.
2. $p = (0.665, 0.245, 0.090)$.
3. Nếu lớp đúng là lớp đầu: $L = -\ln 0.665 \approx 0.408$. Nếu lớp đúng là lớp cuối: $L = -\ln 0.090 \approx 2.408$.

Đoán đúng và tự tin thì loss gần 0; tự tin mà sai thì loss lớn. Với hai lớp, softmax thu về sigmoid và loss là **binary cross-entropy** $-[t\ln o + (1 - t)\ln(1 - o)]$: với $o = 0.8$, đáp án 1 cho $0.223$, đáp án 0 cho $1.609$. "Softmax loss" trong slide R-CNN chính là softmax kèm cross-entropy.

> [!warn] Score không phải xác suất
> Score có thể âm hay lớn tuỳ ý. Chỉ sau softmax (hoặc sigmoid) mới đọc được như xác suất. Cộng cùng một hằng số vào mọi score thì softmax không đổi.

# Huấn luyện: SGD, batch, epoch

- **Gradient descent** dùng gradient của loss trên toàn bộ train set: chính xác nhưng chậm với hàng triệu ảnh.
- **Stochastic gradient descent** (SGD) ước lượng gradient trên một **mini-batch** nhỏ (ví dụ 128 ảnh như AlexNet), cập nhật, rồi lấy batch tiếp. Nhiễu hơn nhưng nhanh hơn rất nhiều.
- Một **epoch** là một lượt đi hết train set. 50 000 ảnh, batch 128 thì một epoch là $\lceil 50000 / 128 \rceil = 391$ lần cập nhật.
- **Learning rate** quá lớn thì loss nhảy lung tung hoặc nổ; quá nhỏ thì học rất chậm. Thường bắt đầu lớn rồi giảm dần (AlexNet: bắt đầu $10^{-2}$, chia 10 mỗi khi validation accuracy ngừng tăng).

# Overfitting và cách chống

![Underfit, vừa và overfit](figures/cv04-fit.svg)

- **Underfitting**: model quá đơn giản, sai nhiều cả trên train lẫn test.
- **Overfitting**: model học thuộc cả nhiễu của train set. Train accuracy rất cao, validation thấp hẳn. Dấu hiệu rõ nhất: train loss vẫn giảm mà validation loss bắt đầu tăng.

Cách chống overfitting:

| Cách | Làm gì |
|---|---|
| Thêm data, **data augmentation** | Lật, cắt, xoay, đổi màu ảnh để có thêm ví dụ "mới" miễn phí |
| **Weight decay** (L2 regularization) | Cộng $\lambda\lVert w \rVert^2$ vào loss để weight không phình to |
| **Dropout** | Khi train, tắt ngẫu nhiên mỗi neuron với xác suất $p$ (AlexNet dùng 0.5), buộc mạng không dựa vào vài neuron |
| **Early stopping** | Dừng ở epoch validation loss thấp nhất |
| Model nhỏ hơn | Ít tham số thì khó học thuộc |

# Chấm điểm một classifier

Với bài toán hai lớp (có hay không có vật), mỗi dự đoán rơi vào một trong bốn ô của **confusion matrix**:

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

Ví dụ 100 ảnh với $TP = 40$, $FP = 10$, $FN = 20$, $TN = 30$: accuracy $= 70/100 = 0.7$, precision $= 40/50 = 0.8$, recall $= 40/60 \approx 0.667$, $F_1 = \frac{2 \cdot 0.8 \cdot 0.667}{1.467} \approx 0.727$.

> [!warn] Accuracy dễ lừa
> Nếu 99% ảnh không có mèo, một model luôn trả lời "không" đạt accuracy 99% mà recall bằng 0. Với dữ liệu lệch (như detection: hầu hết vị trí là nền), luôn nhìn precision và recall.

# Chấm điểm một detector

Detector trả về các box kèm score. Muốn biết box nào đúng, ta cần đo hai box trùng nhau cỡ nào.

## IoU

**Intersection over Union** của hai box $A$, $B$:

$$
\text{IoU}(A, B) = \frac{\text{diện tích}(A \cap B)}{\text{diện tích}(A \cup B)} = \frac{|A \cap B|}{|A| + |B| - |A \cap B|}
$$

![IoU của hai box](figures/cv04-iou.svg)

Với box viết dạng $(x_1, y_1, x_2, y_2)$, phần giao là $(\max x_1, \max y_1, \min x_2, \min y_2)$, nếu chiều nào âm thì giao bằng 0. Ground truth $(1, 1, 5, 4)$ và prediction $(2, 2, 6, 5)$:

1. Giao: $(2, 2, 5, 4)$, rộng 3 cao 2, diện tích 6.
2. Mỗi box có diện tích $4 \times 3 = 12$, hợp $= 12 + 12 - 6 = 18$.
3. IoU $= 6/18 \approx 0.33$.

Quy ước thường dùng (PASCAL VOC): prediction đúng lớp và IoU $\geq 0.5$ với một ground truth chưa được ghép thì là TP, ngược lại là FP. Ở đây $0.33 < 0.5$ nên là FP.

## Non-maximum suppression

Detector hay trả nhiều box chồng lên cùng một vật. **NMS** giữ box tốt nhất và xoá các box trùng nó:

1. Sắp các box theo score giảm dần.
2. Lấy box score cao nhất, đưa vào kết quả.
3. Xoá mọi box còn lại có IoU với nó vượt ngưỡng (ví dụ 0.5).
4. Lặp lại bước 2 với những box còn sót, tới khi hết.

> [!ex] NMS tính tay
> Bốn box: A (score 0.9), B (0.8), C (0.7), D (0.6). IoU: A với B là 0.7, A với C là 0.1, A với D là 0.2, C với D là 0.6. Ngưỡng 0.5.
>
> Giữ A, xoá B (0.7 > 0.5); C và D ở lại. Box cao nhất còn lại là C: giữ C, xoá D (0.6 > 0.5). Kết quả: A và C.

## AP và mAP

Sắp mọi detection của một lớp theo score giảm dần, đánh dấu TP hay FP, rồi tính precision và recall cộng dồn sau mỗi detection. **Average precision** (AP) là diện tích dưới đường precision theo recall.

Ví dụ: có 3 vật thật, detector trả 5 box, theo thứ tự score là TP, TP, FP, TP, FP.

| Sau box thứ | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| TP hay FP | TP | TP | FP | TP | FP |
| Precision | 1/1 | 2/2 | 2/3 | 3/4 | 3/5 |
| Recall | 1/3 | 2/3 | 2/3 | 3/3 | 3/3 |

Trước khi tính diện tích, ta **nội suy**: precision tại mức recall $r$ lấy bằng precision lớn nhất ở mọi điểm có recall $\geq r$. Đường thành bậc thang: 1 cho recall tới $2/3$, rồi 0.75 tới recall 1.

![Đường precision theo recall](figures/cv04-pr.svg)

$$
\text{AP} = \tfrac{1}{3} \cdot 1 + \tfrac{1}{3} \cdot 1 + \tfrac{1}{3} \cdot 0.75 \approx 0.917
$$

**mAP** là trung bình AP của mọi lớp. COCO còn lấy trung bình thêm trên nhiều ngưỡng IoU từ 0.5 tới 0.95, nên "mAP@0.5" và "mAP@[.5:.95]" là hai con số khác nhau.

# Ví dụ tính tay đầy đủ

> [!ex] Đề
> Mạng 2-2-1 dùng sigmoid ở mọi neuron, không có bias. Input $x = (1, 1)$, target $t = 1$, learning rate $\eta = 0.5$. Weight: vào H1 là $(0.5, -0.5)$, vào H2 là $(1, 1)$, từ H1 và H2 vào output O là $(1, -1)$. Làm một forward pass, tính loss $E = \frac{1}{2}(t - o)^2$, rồi backpropagate và cập nhật mọi weight.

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

Câu hỏi viết bằng tiếng Anh như đề thi. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu thì sang bài 0.5.

1. A perceptron has $w = (1, -1)$, $b = 0.5$, step activation ($o = 1$ if $net > 0$, else 0) and learning rate $\eta = 0.5$. It sees $x = (1, 2)$ with target $t = 1$. Compute $net$ and $o$, then the updated $w$ and $b$.
2. A classifier outputs scores $(1, 3, 0)$ for three classes and the correct class is the second one. Compute the softmax probabilities and the cross-entropy loss.
3. On 200 test images a detector gives $TP = 60$, $FP = 20$, $FN = 40$, $TN = 80$. Compute accuracy, precision, recall and F1.
4. A ground-truth box is $(0, 0, 4, 4)$ and a predicted box is $(1, 1, 5, 5)$, written as $(x_1, y_1, x_2, y_2)$. Compute the IoU. With the threshold 0.5, is the prediction a true positive?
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
> Giao $(1, 1, 4, 4)$: $3 \times 3 = 9$. Hợp $= 16 + 16 - 9 = 23$. IoU $= 9/23 \approx 0.391$.
>
> $0.391 < 0.5$ nên không phải TP mà là FP.

> [!sol] Câu 5
> **Overfitting**: model học thuộc train set nên kém trên dữ liệu mới.
>
> Cách giảm (ba trong số này): thêm data hoặc data augmentation, weight decay (L2), dropout, early stopping, dùng model nhỏ hơn.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Perceptron, câu 2 Softmax và cross-entropy, câu 3 Chấm điểm một classifier, câu 4 IoU, câu 5 Overfitting.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| Train, validation, test | Học, chọn siêu tham số, chấm điểm cuối (chỉ một lần) |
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
| IoU | Giao chia hợp; TP khi $\geq 0.5$ |
| NMS | Giữ box cao nhất, xoá box có IoU với nó vượt ngưỡng, lặp lại |
| AP, mAP | Diện tích dưới đường precision theo recall (nội suy); trung bình qua các lớp |

# Đọc thêm

- Stanford CS231n, ghi chú *Linear classification*, *Neural Networks Part 1* và *Optimization*: perceptron, activation, softmax và SGD với hình rất rõ.
- Simon Prince, *Understanding Deep Learning* (2023, đọc miễn phí tại udlbook.github.io), chương 2 tới 5 (supervised learning, mạng nông và sâu, loss function), chương 8 (đo hiệu năng) và chương 9 (regularization).
- Ian Goodfellow, Yoshua Bengio và Aaron Courville, *Deep Learning* (2016), chương 5: nền tảng machine learning, overfitting, train và test.
- David Rumelhart, Geoffrey Hinton và Ronald Williams, *Learning representations by back-propagating errors* (Nature, 1986): bài báo đưa backpropagation thành phổ biến.
- Mark Everingham và các tác giả, *The PASCAL Visual Object Classes (VOC) Challenge* (IJCV 2010): định nghĩa IoU 0.5 và AP dùng trong detection.

Bài tiếp theo là 0.5: ảnh số và convolution, nền cho mọi filter và mọi CNN phía sau.
