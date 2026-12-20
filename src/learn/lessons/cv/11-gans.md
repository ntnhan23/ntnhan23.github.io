---
title: "CV 11: GANs"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, GANs"
summary: "Generator, discriminator, minimax, JS divergence, cách train GAN, mode collapse, các biến thể, ứng dụng và cách đánh giá ảnh sinh ra."
lang: "vi"
translation: "cv/11-gans-en"
---

Đưa cho một CNN ảnh chữ số viết tay, nó đọc ra số 7. Giờ ta muốn máy **viết** một trang số 7, có nét nghiêng, nét thẳng, có số gạch ngang ở giữa. Ta có cả tập chữ mẫu nhưng chẳng có đáp án duy nhất cho từng ô trống. Bài này xem cách GAN học từ những mẫu ấy, cách train hai network cùng nhau và cách kiểm tra xem máy có viết đi viết lại đúng một chữ hay không.

> [!key] Bài này cần gì
> Mức A là cần tính được bằng tay, mức B là hiểu và nhớ, mức C là đọc để nắm ý chính. Xem lại [0.3](/learn/cv/0-3-probability-statistics) về probability, expectation và Bayes rule, [0.4](/learn/cv/0-4-machine-learning-basics) về loss, sigmoid, cross-entropy và gradient descent, [8](/learn/cv/8-neural-networks-cnn) về CNN và backpropagation. Phần Wasserstein dùng lại Earth Mover's Distance ở [5](/learn/cv/5-similarity-measures).

> [!tip] Lộ trình
> Bắt đầu từ việc lấy mẫu. Theo một ảnh qua hai network, tìm cách chấm điểm tốt nhất rồi xem gradient đi ngược đường nào. Từ các lỗi khi train, ta đi tới từng biến thể (mỗi biến thể sửa một lỗi), các ứng dụng và cách đo chất lượng lẫn độ đa dạng. Phần lõi nên đọc kỹ là từ đầu tới hết non-saturating loss. Các phần mức C đọc một lần để biết bức tranh chung. Sau thẻ ghi nhớ, ta đi sâu hơn vào source prior để xem vì sao điểm tối ưu có thể khác 0.5 ngay cả khi ảnh thật và ảnh giả có cùng distribution.

# Generative models (mức B)

Gọi ảnh là $x$, class label là $y$. Một **discriminative model** như CNN classifier ước lượng $p(y\mid x)$. Với một ảnh cụ thể, nó có thể cho $p(y=7\mid x)=0.98$. Ta vẫn chưa biết đặt nét bút ở pixel nào để tạo một ảnh mới.

Một **generative model** học cách mô tả hoặc lấy mẫu từ một distribution gần với distribution thật $p_{\rm data}$. Muốn viết chữ số bất kỳ thì lấy mẫu từ $p_{\rm model}(x)$. Muốn chỉ viết số 7 thì cần **conditional generation**, lấy mẫu từ $p_{\rm model}(x\mid y=7)$. Ta sẽ bắt đầu với trường hợp dễ nhất, cả tập mẫu chỉ có số 7.

Một ảnh grayscale $28\times28$ đã có $784$ giá trị phụ thuộc nhau. Chọn độ sáng từng pixel độc lập dễ làm đứt nét. Ta chỉ thấy một số ảnh mẫu, không có sẵn bảng cho biết mỗi tổ hợp 784 số xuất hiện bao nhiêu lần trong toàn bộ chữ viết tay.

- **Explicit density**. Model định nghĩa $p_{\rm model}(x)$. Autoregressive model nhân các conditional probability, ví dụ probability của pixel thứ hai khi đã biết pixel đầu. Normalizing flow dùng phép đổi biến khả nghịch. Với variational autoencoder (VAE), ta train encoder và decoder bằng một lower bound của log likelihood, gọi là ELBO.
- **Implicit model**. GAN cho ta một cách lấy mẫu trực tiếp. Ta có thể tạo 100 ảnh rồi đếm có bao nhiêu số 7 có gạch ngang, dù network không trả về likelihood cho một ảnh cho trước.
- **Diffusion**. Model học cách đảo dần quá trình thêm noise. Khi tạo ảnh, ta thường bắt đầu từ noise rồi khử noise qua nhiều bước. Với diffusion model dạng xác suất như DDPM, ta biết distribution của noise ban đầu và model cho biết distribution ở từng bước khử noise. Các bước này cùng xác định một explicit density cho ảnh, dù việc tính trực tiếp likelihood của một ảnh cũng khó như với VAE.

Ta muốn ba thứ cùng lúc: **fidelity** (từng ảnh trông thật), **coverage** (có đủ kiểu chữ) và lấy mẫu nhanh. Xiao và cộng sự (2022) gọi khó khăn khi muốn đạt cả ba mục tiêu này là *generative learning trilemma*. Đọc từng cột dưới đây để thấy mỗi họ model làm tốt việc gì và thường phải đánh đổi điều gì.

| Tiêu chí | VAE | GAN | Diffusion |
|---|---|---|---|
| Ý chính | Encoder và decoder, train bằng ELBO | Generator đấu với discriminator | Học đảo quá trình thêm noise |
| Chất lượng mẫu | Thường mờ | Sắc nét | Sắc nét |
| Coverage | Tốt | Yếu hơn, dễ mode collapse | Tốt |
| Tốc độ lấy mẫu | Nhanh, một forward pass | Nhanh, một forward pass | Chậm, nhiều bước khử noise |
| Training | Ổn định | Không ổn định, cần nhiều mẹo | Ổn định |

Bảng này nói về xu hướng của các cấu hình điển hình, không phải quy luật. Nó cũng cho biết vì sao bài này đáng học dù diffusion đang dẫn đầu về chất lượng: GAN vẫn được dùng ở nơi cần sinh ảnh trong một forward pass, và adversarial loss xuất hiện trong nhiều model khác. Phần còn lại của bài đi theo dòng GAN: hai network, objective, cách train, các lỗi hay gặp, rồi các biến thể sửa từng lỗi.

# Generator và discriminator (mức B)

Làm sao lấy mẫu từ một distribution mà ta không viết được công thức? Máy tính rút số ngẫu nhiên đơn giản rất dễ, ví dụ standard normal. Ý tưởng của implicit model là rút một vector ngẫu nhiên $z$ như thế rồi cho nó qua một network $G$. Khi giữ nguyên weight và dùng $G$ chỉ nhận noise từ $z$, cùng một $z$ luôn cho cùng một ảnh. Đổi $z$ có thể đổi nét chữ, nhưng cũng có thể cho lại đúng ảnh cũ.

Việc còn lại là dạy $G$ sao cho các ảnh sinh ra có distribution giống ảnh thật. Khó ở chỗ không có ảnh đáp án cho từng $z$, nên không so pixel với target như các loss ở bài 0.4 được. Ta chỉ có thể hỏi một câu chung hơn: nhìn vào ảnh, có phân biệt được nó là thật hay giả không. Câu hỏi ấy lại là một bài classification, và ta đã biết train classifier.

Trong bài báo năm 2014, Goodfellow và cộng sự ví hai bên như người làm tiền giả và cảnh sát. Mỗi lần cảnh sát phát hiện một dấu hiệu mới, người làm giả lại phải sửa. **Generative Adversarial Network** (GAN) biến hai vai ấy thành hai neural network.

> [!def] Hai network
> - **Generator** $G$ nhận latent vector $z$, một dãy số ngẫu nhiên từ prior $p_z$, ví dụ $z\sim\mathcal N(0,I)$ với các phần tử standard normal độc lập. Output là ảnh giả $\tilde x=G(z)$. Khi rút $z$ nhiều lần, các ảnh có distribution $p_g$.
> - **Discriminator** $D$ nhận một ảnh và ước lượng probability ảnh đó đến từ nguồn thật. Khi train $D$, ảnh thật có label 1, ảnh giả có label 0. $D(x)$ nằm trong $[0,1]$.

![Cả hai ảnh đều là số 7. Cùng một D chấm nguồn gốc của từng ảnh. G nhận gradient đi ngược qua D.](figures/cv21a-game.svg)

Trong GAN cơ bản, $G$ không được xem một ảnh thật làm đáp án cho $z$. Nếu $D$ phát hiện nét ngang của ảnh giả quá đều, gradient qua $D$ có thể chỉ cho $G$ cách đổi nét. Khi đã train xong, chỉ cần rút $z$ rồi chạy $G$.

# Minimax objective (mức A)

## Từ một cặp ảnh tới cả distribution

Trước hết cần một con số cho biết $D$ chấm tốt tới đâu. Với ảnh thật, probability mà $D$ gán cho label đúng là $D(x)$. Với ảnh giả, con số tương ứng là $1-D(G(z))$. Coi hai lần chấm là độc lập thì probability đúng cả hai là tích của hai số ấy. Lấy log để tích thành tổng, như log likelihood ở bài 0.4. Tổng hai log là điểm của $D$. Điểm luôn không dương, càng gần 0 càng tốt. Đổi dấu điểm này ta được tổng hai binary cross-entropy loss. Cả bài dùng natural log.

> [!ex] Tính tay
> Nếu $D(x)=0.8$ và $D(G(z))=0.1$ thì điểm là $\log 0.8+\log 0.9\approx-0.329$. Nếu $D$ đoán $0.5$ cả hai lần thì được $2\log 0.5\approx-1.386$. Điểm đầu cao hơn. Đổi dấu thì loss đầu nhỏ hơn.

Lấy expectation riêng trên mỗi nguồn rồi cộng, tức cho hai nguồn trọng số bằng nhau. $D$ muốn điểm cao. Khi giữ $D$ cố định, $G$ chỉ thay đổi được số hạng thứ hai. Để kéo điểm xuống, $G$ phải làm $D(G(z))$ tăng. Hai bên tối ưu cùng một hàm theo hai chiều ngược nhau. Đó là **minimax game**.

$$
\begin{aligned}
&\min_G\max_D V(D,G),\\
V(D,G)={}&\mathbb E_{x\sim p_{\rm data}}\log D(x)\\
&+\mathbb E_{z\sim p_z}\log(1-D(G(z))).
\end{aligned}
$$

Đọc công thức từ trong ra. Với một $G$ cho trước, $D$ chọn cách chấm làm $V$ lớn nhất. $G$ muốn giá trị lớn nhất ấy càng nhỏ càng tốt. Hai phần tiếp theo giải đúng hai bước đó: tìm $D$ tốt nhất cho một $G$, rồi xem khi ấy $G$ thật ra đang giảm đại lượng nào.

## Optimal discriminator cho một G cố định

Thử trộn 4 ảnh thật với 4 ảnh giả. Trong số 7 có gạch ngang, có 3 ảnh thật và 1 ảnh giả. Nếu chỉ thấy dấu gạch, ta nên đoán probability ảnh thật là $3/4$. Ta sẽ chứng minh đó cũng là cách chọn tốt nhất theo $V$.

![A là số 7 có gạch, B là số 7 không gạch. Ở A, ba phần thật và một phần giả cho đỉnh tại d = 0.75.](figures/cv21b-optimum.svg)

Xét một thế giới chỉ có hai ảnh $A,B$. Viết $p=p_{\rm data}$, $q=p_g$. Rút $z$ rồi lấy $G(z)$ chính là rút một ảnh từ $q$. Vậy ta có thể gom cả hai số hạng theo cùng một $x$.

$$
V=\sum_x [p(x)\log D(x)+q(x)\log(1-D(x))].
$$

Với density liên tục, thay tổng bằng integral. Giả sử $D$ có thể chọn giá trị độc lập tại từng $x$. Đặt $a=p(x)$, $b=q(x)$ và $d=D(x)$. Chỉ còn một hàm một biến cần maximize.

$$
\begin{aligned}
h(d)&=a\log d+b\log(1-d),\\
h'(d)&=\frac{a}{d}-\frac{b}{1-d},\\
h''(d)&=-\frac{a}{d^2}-\frac{b}{(1-d)^2}.
\end{aligned}
$$

Khi $a,b>0$, second derivative âm trên $(0,1)$ nên điểm có $h'=0$ là maximum duy nhất. Nhân chéo được $a(1-d)=bd$, tức $a=(a+b)d$.

$$
\boxed{D^*(x)=\frac{p_{\rm data}(x)}{p_{\rm data}(x)+p_g(x)}}
$$

Công thức này chính là Bayes rule ở bài 0.3. Hai nguồn có prior bằng nhau, và $D^*(x)$ là posterior của nguồn thật sau khi thấy $x$. Nếu tại $x$ chỉ có ảnh thật thì chọn $1$, chỉ có ảnh giả thì chọn $0$. Ở hai trường hợp biên này ta dùng quy ước $0\log 0=0$. Trong ví dụ, $p=(0.75,0.25)$, $q=(0.25,0.75)$ nên $D^*(A)=0.75$, $D^*(B)=0.25$. $G$ đang tạo quá nhiều số 7 không gạch.

> [!warn] Khi nào điểm tối ưu buộc phải bằng 1/2?
> Khi $p_g=p_{\rm data}$, hai số hạng ở mẫu số bằng nhau. Vì thế $D^*=1/2$ ở mọi $x$ có $p+q>0$. Nếu cả hai bằng 0 thì ta gặp $0/0$. Cả hai nguồn đều không sinh ra ảnh này nên điểm của nó không góp gì vào $V$. Với $G$ đang xét, chọn $1/2$ hay bất kỳ điểm nào khác ở đó đều cho cùng giá trị $V$.

## Jensen-Shannon divergence (mức B)

Giờ cho $D$ luôn trả lời tốt nhất, rồi thay $D^*$ vào $V$ để xem $G$ còn phải giảm đại lượng nào. Đặt $m=(p+q)/2$, distribution của ảnh lấy từ hai nguồn với cơ hội ngang nhau. Khi ấy $D^*=p/(2m)$ và $1-D^*=q/(2m)$. Tách từng log: $\log\frac{p}{2m}=\log\frac pm-\log 2$, tương tự cho $q$. Vì $\sum_x p(x)=1$ và $\sum_x q(x)=1$, hai phần $-\log 2$ cộng lại thành $-2\log 2$.

$$
\begin{aligned}
V(D^*,G)={}&-2\log 2\\
&+\sum_x p(x)\log\frac{p(x)}{m(x)}\\
&+\sum_x q(x)\log\frac{q(x)}{m(x)}.
\end{aligned}
$$

Tổng đầu là **Kullback-Leibler divergence** $\mathrm{KL}(p\|m)$, tức trung bình của log ratio khi lấy mẫu theo $p$. KL luôn không âm và bằng 0 khi và chỉ khi hai distribution giống nhau. Lấy trung bình hai KL tới cùng $m$ được **Jensen-Shannon divergence** (JS).

$$
\begin{aligned}
\mathrm{JS}(p,q)&=\tfrac12[\mathrm{KL}(p\|m)+\mathrm{KL}(q\|m)],\\
V(D^*,G)&=-\log 4+2\,\mathrm{JS}(p,q).
\end{aligned}
$$

Goodfellow và cộng sự viết cùng đại lượng này là $\mathrm{JSD}(p_{\rm data}\,\|\,p_g)$. JS đối xứng theo hai distribution, không âm, bằng 0 khi và chỉ khi $p=q$, và không vượt quá $\log 2$. Vậy $V(D^*,G)$ nằm giữa $-\log 4$ và $0$. Giảm $V(D^*,G)$ chính là giảm JS, tức kéo $p_g$ về $p_{\rm data}$.

> [!ex] Tính tay với hai kiểu số 7
> $m=(0.5,0.5)$. Hai KL bằng nhau do đổi chỗ hai ô. Mỗi KL bằng $0.75\log 1.5+0.25\log 0.5\approx0.1308$. Vậy $\mathrm{JS}\approx0.1308$ và $V(D^*,G)\approx-1.1247$.
> Nếu $G$ sửa được tỉ lệ thành $3:1$ như ảnh thật thì JS về 0, $V$ xuống $-\log 4\approx-1.3863$. Lúc này thấy dấu gạch cũng chẳng giúp đoán nguồn ảnh.

Giá trị $-\log 4$ là global minimum của $\max_D V$, đạt được khi và chỉ khi $p_g=p_{\rm data}$, nếu $G$ biểu diễn được $p$. Kết quả của [Goodfellow và cộng sự](https://arxiv.org/pdf/1406.2661) giả sử $D$ tối ưu. Một bước train với $D$ chưa tối ưu không đảm bảo JS giảm.

# Training loop (mức B)

Không ai biết sẵn $p_g$ và $p_{\rm data}$ để thay vào công thức $D^*$. Ta có thể lấy mẫu từ cả hai. Vì thế ta thay expectation bằng trung bình trên một **minibatch**, một nhóm nhỏ gồm $m$ mẫu mỗi nguồn. Từ đây $m$ là số mẫu.

![Bước 1 rút hai batch. Bước 2 chỉ sửa D. Bước 3 rút noise mới. Bước 4 giữ weight của D nhưng truyền gradient qua D về G.](figures/cv21c-training.svg)

1. Rút $m$ ảnh thật $x_i$ và $m$ vector $z_i$. Tạo $\tilde x_i=G(z_i)$.
2. **Sửa D**. Tách ảnh giả khỏi computation graph của $G$ (detach), coi nó là input cố định. Dùng gradient ascent để tăng điểm trung bình sau. Nếu optimizer chạy gradient descent thì minimize $L_D=-\hat V$.

$$
\hat V=\frac1m\sum_{i=1}^m
[\log D(x_i)+\log(1-D(\tilde x_i))].
$$

3. Rút $m$ vector mới $z'_i$. Tính lại output qua $G$ và $D$ vừa cập nhật.
4. **Sửa G**. Giữ weight của $D$ cố định. Vẫn cần derivative của $D$ theo ảnh đầu vào để backpropagation về $G$. Theo minimax, dùng gradient descent trên phần phụ thuộc $G$.

$$
L_G^{\rm MM}=\frac1m\sum_i\log(1-D(G(z'_i))).
$$

Lặp lại. Có thể làm bước 1 và 2 tổng cộng $k$ lần trước mỗi lần sửa $G$. Với $k=1$, $m=2$, nếu $D$ cho hai ảnh thật $0.8,0.9$ và hai ảnh giả $0.2,0.1$ thì tổng bốn log là $2(\log 0.8+\log 0.9)$. Chia cho $m=2$ được $\hat V=\log 0.8+\log 0.9\approx-0.329$. Chỉ chia cho $m$, không chia cho $2m$, vì $V$ là tổng của hai trung bình, mỗi nguồn một trung bình.

## Non-saturating generator loss (mức A)

Bước 4 ở trên có một điểm yếu, lộ ra đúng lúc $G$ cần học nhất. Lúc đầu $G$ chỉ vẽ được những vệt mờ. $D$ nhận ra ảnh giả ngay, nên $D(G(z))$ gần 0. Ta muốn biết khi ấy một thay đổi nhỏ ở output của $G$ còn làm loss thay đổi bao nhiêu. Đặt $s$ là **logit**, số ngay trước sigmoid của $D$, và $t=\sigma(s)=D(G(z))$. Theo chain rule, ta nhân derivative theo $t$ với $dt/ds=t(1-t)$.

$$
\frac{d\log(1-t)}{ds}
=\frac{-1}{1-t}t(1-t)=-t.
$$

Khi $t$ gần 0, gradient gần như mất ngay ở bước này. Đó là **saturation**. Goodfellow và cộng sự đề nghị cho $G$ maximize $\log t$, tức minimize **non-saturating loss**. Ta chấm ảnh giả với target 1 trong lượt của $G$.

$$
\begin{aligned}
L_G^{\rm NS}&=-\mathbb E_z\log D(G(z)),\\
\frac{d(-\log t)}{ds}&=-\frac1t t(1-t)=t-1.
\end{aligned}
$$

![Độ lớn derivative theo logit khi D cho ảnh giả điểm t. Gần t = 0, minimax cho tín hiệu yếu nhất còn non-saturating cho tín hiệu mạnh nhất.](figures/cv21d-gradient.svg)

> [!ex] Tính tay
> Với $t=0.01$, hai derivative lần lượt là $-0.01$ và $-0.99$. Gradient descent đều đẩy $s$ lên, nhưng độ lớn ở logit chênh nhau $99$ lần. Muốn ra gradient theo weight của $G$ còn phải nhân với derivative của logit qua $D$ và $G$.

> [!warn] Dấu của generator loss
> Algorithm 1 của Goodfellow và cộng sự dùng minimax ở bước cập nhật $G$. Nếu chuyển sang non-saturating loss, ta muốn tăng điểm mà $D$ cho ảnh giả. Với một ảnh, maximize $\log D(G(z))$ và minimize $-\log D(G(z))$ cho cùng một cách cập nhật. Quên dấu trừ khi dùng gradient descent sẽ đẩy điểm theo chiều ngược lại. Cả minimax và non-saturating đều có equilibrium lý tưởng ở $p_g=p_{\rm data}$, $D=1/2$. Công thức với JS ở trên dành cho minimax với $D^*$, không phải công thức tính $L_G^{\rm NS}$.

# Training dynamics và mode collapse (mức B)

Ở **Nash equilibrium**, không bên nào tự cải thiện được khi bên kia đứng yên. Nếu $p_g=p_{\rm data}$, chọn $D=1/2$ ở mọi nơi là tối ưu. Giữ $D$ như thế thì $G$ vẽ gì cũng được cùng điểm. Ngược lại, một $D$ chưa học được gì cũng có thể trả về $1/2$. Chỉ nhìn điểm này thì chưa biết hai distribution đã khớp hay chưa. Mỗi lần cập nhật một bên lại làm thay đổi mục tiêu của bên kia, nên gradient descent có thể dao động quanh equilibrium. Loss của $G$ giảm có thể do ảnh đẹp hơn, cũng có thể do $D$ yếu đi. Vì vậy cần xem cả ảnh mẫu và các metric như FID ở cuối bài.

## Mode collapse

Một **mode** là một đỉnh của distribution. Hãy xét dữ liệu thật gồm tám cụm Gaussian cách xa nhau, xếp thành vòng tròn như hình dưới. Mỗi cụm tạo một đỉnh. Trong một lượt sửa $G$ với $D$ đứng yên, $G$ chỉ được thưởng khi qua mặt $D$ hiện tại. Không có gì trong lượt ấy đòi các ảnh phải khác nhau. Nếu $D$ tạm thời dễ tính ở một cụm, nhiều $z$ có thể cùng bị đẩy về đó. Từng điểm trông hợp lý, nhưng cả tập mất bảy cụm. Đó là **mode collapse**. Với khuôn mặt, ta sẽ thấy cùng một gương mặt lặp đi lặp lại.

![Cùng 64 điểm. Ảnh thật có tám cụm, còn G chỉ sinh một cụm. Điểm nằm đúng chỗ mà coverage vẫn kém.](figures/cv21e-modes.svg)

**Minibatch discrimination** cho $D$ so các mẫu trong batch để phát hiện lặp. **Unrolled GAN** tính thử vài bước cập nhật $D$ rồi cho $G$ tính đến phản ứng ấy. Một cách khác là đổi objective như WGAN-GP ở dưới. Không cách nào đảm bảo hết collapse.

## Instability và vanishing gradients

Khi $D$ bắt kịp, $G$ có thể nhảy sang cụm khác rồi quay về cụm cũ. Hai bên cứ thay nhau đuổi theo một mục tiêu đang đổi. Đó là **oscillation**. Nếu $D$ quá yếu, loss của $G$ có thể giảm chỉ vì $D$ dễ bị đánh lừa hơn.

Nếu hai nguồn không có phần chung, $D^*$ tách được hoàn toàn. Khi đó mỗi log cho label đúng bằng $\log 1=0$. Từ công thức trên, $V=0$ nên $\mathrm{JS}=\log 2$. Dời cụm giả lại gần cụm thật mà vẫn tách rời thì JS vẫn thế. Ngoài ra, nếu $D$ gần như phẳng quanh ảnh giả, ngay cả non-saturating loss cũng khó chỉ cho $G$ nên dời ảnh về đâu.

| Cách làm | Thay đổi gì |
|---|---|
| Adam | DCGAN dùng learning rate $0.0002$ và $\beta_1=0.5$ cho phần trung bình gradient |
| TTUR | Two time-scale update rule dùng learning rate riêng cho $D$ và $G$. Có thể thử tăng learning rate của $D$ nếu $D$ học quá chậm so với $G$ |
| Spectral normalization | Chia weight matrix cho singular value lớn nhất để hạn chế mức khuếch đại |
| One-sided label smoothing | Đổi target thật từ $1$ thành $0.9$, giữ target giả là $0$ khi train $D$ |

# Map of GAN variants (mức C)

Muốn chọn một biến thể, hãy bắt đầu từ vấn đề ở cột đầu. Chẳng hạn, nếu $G$ viết được nhiều chữ số nhưng ta không yêu cầu được đúng số 7, hãy tìm dòng nói về điều khiển output. Hai cột còn lại cho biết nên thử model nào và cần sửa gì trong GAN cơ bản.

| Vấn đề | Variant | Ý chính |
|---|---|---|
| CNN GAN train không ổn định | DCGAN (2016) | Bộ hướng dẫn kiến trúc cho convolutional GAN |
| Không điều khiển được output | cGAN (2014) | Đưa label hoặc input $y$ vào cả $G$ và $D$ |
| Vanishing gradients, mode collapse | WGAN, WGAN-GP (2017) | Wasserstein distance với critic 1-Lipschitz |
| Dịch ảnh có cặp | Pix2Pix (2017) | cGAN cộng L1 loss, PatchGAN |
| Dịch ảnh không có cặp | CycleGAN (2017) | Hai GAN cộng cycle-consistency loss |
| Resolution cao, điều khiển style | ProGAN (2018), StyleGAN (2019 tới 2021) | Progressive growing, style-based generator |
| Quy mô và độ đa dạng trên ImageNet | BigGAN (2019) | Batch lớn, class conditioning, truncation trick |

Bảng dùng năm công bố tại hội nghị khi có bản hội nghị. Chẳng hạn, DCGAN có bản arXiv từ 2015 và được công bố tại ICLR năm 2016.

# DCGAN và conditional GAN (mức B)

## DCGAN

Với ảnh, các pixel cạnh nhau thường cùng nằm trên một nét. **Deep Convolutional GAN** (DCGAN) tận dụng điều đó bằng convolution ở cả hai network. Trong kiến trúc ở hình dưới, $G$ biến 100 số thành một khối feature nhỏ rồi tăng dần kích thước tới $64\times64\times3$, tức 12 288 số.

![DCGAN tăng gấp đôi chiều dài mỗi cạnh qua bốn bước. Ở cGAN, cả G lẫn D đều biết cần viết số 7.](figures/cv21f-control.svg)

- $G$ dùng transposed convolution để tăng kích thước, ReLU ở các hidden layer và tanh ở output. Đưa ảnh thật về cùng khoảng $[-1,1]$.
- $D$ dùng strided convolution để giảm kích thước và LeakyReLU để phía âm vẫn có gradient. Cả hai tránh fully connected hidden layer. Dùng batch normalization ở nhiều layer, bỏ ở output của $G$ và input của $D$.

Trong thí nghiệm của DCGAN, hiệu giữa các latent vector trung bình của mặt cười và mặt bình thường có thể thêm nụ cười cho khuôn mặt khác. Đây là một hướng tìm được bằng thực nghiệm trong latent space, không có sẵn một tọa độ dành riêng cho nụ cười.

## Conditional GAN (cGAN)

Giờ train trên đủ 10 chữ số MNIST. Để yêu cầu số 7, thêm điều kiện $y=7$ vào **cả hai** network. $G(z,y)$ vẽ chữ. $D(x,y)$ xem cả ảnh lẫn yêu cầu. Nếu chỉ cho $G$ biết $y$, một số 3 rất đẹp vẫn có thể đánh lừa $D$ khi ta yêu cầu số 7.

Lấy cặp thật $(x,y)$ từ dataset. Với cặp giả, rút $y$ theo cùng distribution của label và rút $z$ độc lập. Giữ nguyên luật minimax.

$$
\begin{aligned}
V_{\rm cGAN}={}&\mathbb E_{x,y}\log D(x,y)\\
&+\mathbb E_{z,y}\log(1-D(G(z,y),y)).
\end{aligned}
$$

Mirza và Osindero viết $G(z\mid y)$ để nhấn mạnh vai trò của $y$. Cách viết này và $G(z,y)$ đều chỉ ảnh mà generator tạo từ noise $z$ với điều kiện $y$. Đổi $z$ nhưng giữ $y=7$ để thử xem có sinh được nhiều nét chữ khác nhau không.

# WGAN và WGAN-GP (mức B)

## Wasserstein distance

Ở phần vanishing gradients, JS kẹt ở $\log 2$ khi hai nguồn tách rời, dù chúng gần hay xa. $G$ dời ảnh lại gần hơn mà thước đo không ghi nhận. Ta cần một thước đo biết hai cụm đang cách nhau bao xa. [Bài 5](/learn/cv/5-similarity-measures) đã có một thước đo như vậy khi so histogram: Earth Mover's Distance.

Tưởng tượng toàn bộ probability thật nằm ở 0, toàn bộ probability giả ở 2. Muốn biến bên giả thành bên thật phải dời một đơn vị mass đi 2 đơn vị. **Wasserstein-1 distance** hay **Earth-Mover distance** là chi phí nhỏ nhất để vận chuyển như thế, mỗi phần mass trả phí bằng mass nhân quãng đường. Đưa điểm giả từ 2 về 1 thì chi phí giảm từ 2 xuống 1, dù JS vẫn là $\log 2$.

![Trên cùng một trục, W₁ đo đoạn phải dời. WGAN-GP lấy một điểm trên đoạn nối thật và giả để kiểm tra gradient.](figures/cv21g-transport.svg)

WGAN dùng một cách tính tương đương. Cho **critic** $f$ chấm một số thực, bỏ sigmoid. Muốn chênh lệch điểm có đơn vị khoảng cách, ta giới hạn $f$ là **1-Lipschitz**, tức $\lvert f(u)-f(v)\rvert\le\|u-v\|_2$. Khi ấy chênh lệch điểm trung bình không thể vượt chi phí vận chuyển. Theo dạng dual của Wasserstein-1, cận tốt nhất chính là khoảng cách cần tìm.

$$
W_1(p,q)=\sup_{\|f\|_{\rm Lip}\le1}
\left(\mathbb E_p f(x)-\mathbb E_q f(\tilde x)\right).
$$

Ở ví dụ trên, $f(u)=-u$ đạt đúng $0-(-2)=2$. Critic cố tăng chênh lệch. $G$ cố tăng điểm giả, tức minimize $-\mathbb E_z f(G(z))$. Để giữ critic gần với điều kiện Lipschitz, WGAN ban đầu dùng weight clipping, ép mọi weight của critic vào $[-0.01,0.01]$ sau mỗi lần cập nhật. Cách này đơn giản nhưng dễ làm critic kém linh hoạt và train chậm. Trong các thí nghiệm của Arjovsky và cộng sự, khi ảnh sinh ra đẹp dần thì chênh lệch điểm trung bình giữa ảnh thật và ảnh giả thường giảm. Ta có thể theo dõi chênh lệch này cùng với ảnh mẫu trong lúc train.

## Gradient penalty

WGAN-GP bỏ clipping. Rút $\epsilon$ uniform trên $[0,1]$, đặt $\hat x=\epsilon x+(1-\epsilon)\tilde x$. Khi viết loss của critic theo chiều minimize, ta đảo dấu chênh lệch rồi cộng penalty cho độ dốc ở $\hat x$. Gulrajani và cộng sự ký hiệu critic là $D$. Ở đây ta giữ ký hiệu $f$ để dễ nhớ rằng điểm của critic có thể là số thực bất kỳ.

$$
\begin{aligned}
L_f={}&\mathbb E_q f(\tilde x)-\mathbb E_p f(x)\\
&+\lambda\mathbb E_{\hat x}(\|\nabla_{\hat x} f(\hat x)\|_2-1)^2.
\end{aligned}
$$

> [!ex] Tính tay
> $x=0$, $\tilde x=2$, $\epsilon=0.25$ cho $\hat x=1.5$. Nếu gradient norm là $1.4$ thì với $\lambda=10$, phần phạt của mẫu này là $10(1.4-1)^2=1.6$. Gulrajani và cộng sự dùng Adam và mặc định cập nhật critic 5 lần cho mỗi lần cập nhật $G$. Họ tránh batch normalization trong critic vì nó làm điểm của một mẫu phụ thuộc vào các mẫu khác trong batch, trong khi penalty cần gradient riêng cho từng mẫu.

> [!warn] Gradient penalty kiểm soát những điểm nào?
> Khi hai nguồn tách rời, Wasserstein distance vẫn có thể cho $G$ biết nên dịch điểm giả về phía nào. Điều đó không có nghĩa là distance khả vi ở mọi nơi. Với điểm thật ở 0 và điểm giả ở $u$, $W_1=\lvert u\rvert$ có góc gãy tại 0. Clipping chỉ khống chế weight. Với hàm khả vi, 1-Lipschitz đòi gradient norm **không quá** 1 ở mọi nơi. Penalty kéo norm **gần** 1 ở các điểm đã rút, phạt cả khi norm nhỏ hơn 1, và không bảo đảm điều kiện toàn cục. Gulrajani và cộng sự chọn mức 1 vì critic tối ưu có gradient norm bằng 1 dọc các đoạn nối một điểm thật với điểm giả được ghép với nó trong phép vận chuyển tối ưu. Chênh lệch điểm của critic chỉ ước lượng $W_1$ khi critic được train đủ tốt và thỏa ràng buộc.

# Image-to-image translation (mức B)

> [!warn] Phân biệt ảnh đầu vào và ảnh đích
> Trong GAN cơ bản, $G$ chỉ nhận noise và học qua $D$. Với image-to-image translation, $G$ nhận trực tiếp một ảnh làm điều kiện. Có ảnh đầu vào chưa chắc đã có ảnh đích tương ứng. Nếu dataset cung cấp cả cặp, ta có thể tính thêm loss bằng cách so output của $G$ với ảnh đích.

## Pix2Pix với paired data

Từ một ảnh chụp $y$, ta có thể lấy edge map $x$. Như vậy mỗi input có đúng một target đi kèm trong dataset. Muốn học chiều ngược lại, Pix2Pix dùng $x$ làm điều kiện. Chú ý vai trò của hai biến. Trong ví dụ chữ số, $y$ là label dùng làm điều kiện. Với Pix2Pix, điều kiện là edge map $x$ còn $y$ là ảnh đích. $D$ so cặp thật $(x,y)$ với cặp giả $(x,G(x))$.

- **U-Net** giảm kích thước rồi tăng trở lại. Skip connection đưa feature từ encoder sang decoder cùng scale, giữ vị trí các nét. Pix2Pix dùng dropout làm nguồn noise cho generator.
- **PatchGAN** cho một lưới điểm. Mỗi điểm nhìn một patch $70\times70$ của cặp ảnh. Các patch có thể chồng lên nhau. Ta lấy trung bình trên cả lưới để chấm chi tiết cục bộ. Cùng một bộ filter quét qua mọi patch nên PatchGAN cần ít parameter hơn một discriminator nhìn cả ảnh. Khi kích thước ảnh thay đổi, kích thước lưới điểm thay đổi theo.

Một bức ảnh nét nhưng lệch cửa sổ vẫn sai so với target. Vì vậy ngoài cGAN objective ta cộng thêm L1 loss giữa $G(x)$ và target để phạt sai lệch ở từng pixel. Hệ số $\lambda=100$ cho biết ta nhân L1 loss lên bao nhiêu lần trước khi cộng hai số hạng.

$$
\begin{aligned}
G^*&=\arg\min_G\max_D\;L_{\rm cGAN}(G,D)+\lambda L_{L1}(G),\\
L_{L1}(G)&=\mathbb E\|y-G(x)\|_1.
\end{aligned}
$$

Hai số hạng chia việc cho nhau. L1 giữ cấu trúc và bố cục gần target, nhưng một mình nó cho ảnh mờ, giống MSE ở phần super-resolution bên dưới. cGAN loss thêm chi tiết sắc nét. Với cách lấy **mean absolute error** cho L1 trong các ví dụ, hai pixel lệch $0.2$ và $0.1$ góp $100(0.2+0.1)/2=15$ cho một ảnh hai pixel.

![Pix2Pix so cửa sổ sinh ra với target đi cặp. CycleGAN có hai đường đi về. Ảnh mùa hè và mùa đông ban đầu có thể chụp hai nơi khác nhau.](figures/cv21h-translation.svg)

## CycleGAN với unpaired data

Có một thư mục ảnh ngựa $X$ và một thư mục ảnh ngựa vằn $Y$. Lấy bừa một ảnh ở mỗi bên rồi so pixel sẽ phạt cả việc con ngựa đứng đúng chỗ trong ảnh gốc. CycleGAN dùng hai generator và hai discriminator.

1. $G:X\to Y$ thêm sọc. $D_Y$ so $G(x)$ với ngựa vằn thật. $F:Y\to X$ bỏ sọc. $D_X$ so $F(y)$ với ngựa thật.
2. Muốn giữ lại thông tin của chính ảnh đầu vào, dịch ngược về rồi so với ảnh ban đầu. Làm ở cả hai chiều. Đây là **cycle consistency**.

$$
\begin{aligned}
L_{\rm cyc}={}&\mathbb E_x\|F(G(x))-x\|_1\\
&+\mathbb E_y\|G(F(y))-y\|_1,\\
L={}&L_{\rm GAN}(G,D_Y)+L_{\rm GAN}(F,D_X)\\
&+10L_{\rm cyc}.
\end{aligned}
$$

Nếu hai cycle có L1 trung bình $0.1$ và $0.2$ thì phần cộng thêm là $10(0.1+0.2)=3$. Zhu và cộng sự dùng hai generator kiểu ResNet và hai discriminator PatchGAN $70\times70$ như trong Pix2Pix. Khi train, họ thay các số hạng log trong $L_{\rm GAN}$ bằng least-squares loss để training ổn định hơn. Đổi màu, texture hay mùa thường làm được. Đổi hẳn hình dáng, ví dụ chó thành mèo, thường thất bại.

> [!warn] Cycle consistency không xác định duy nhất cách ghép
> Khi thêm sọc cho ngựa, ta muốn $G$ giữ nguyên pose và background. Nhưng cycle loss chỉ so ảnh sau khi đi cả hai chiều với ảnh ban đầu. Giả sử mỗi bên chỉ có 2 ảnh đồng xác suất. Ghép chéo hai ảnh rồi cho $F$ đảo đúng phép ghép đó vẫn cho cycle loss bằng 0, kể cả khi pose bị đổi.

# ProGAN, StyleGAN và BigGAN (mức C)

Ảnh khuôn mặt $1024\times1024$ vừa phải đặt hai mắt đúng chỗ vừa phải vẽ được từng sợi tóc. ProGAN giải quyết phần bố cục bằng cách cho model học cấu trúc lớn trước. StyleGAN cho ta điều khiển chi tiết ở từng scale, từ dáng khuôn mặt tới texture của tóc.

- **ProGAN** bắt đầu train ở $4\times4$. Thêm layer cho cả $G$ lẫn $D$, tăng dần đóng góp của nhánh mới để ảnh không đổi đột ngột. Sau 8 lần nhân đôi cạnh, $4\times2^8=1024$.
- **StyleGAN** dùng mapping network gồm 8 fully connected layer biến $z$ có 512 phần tử thành $w$ cũng có 512 phần tử. Synthesis network bắt đầu từ một khối hằng học được $4\times4\times512$. Ở mỗi layer, một affine map riêng biến $w$ thành scale và bias cho **adaptive instance normalization** (AdaIN). AdaIN chuẩn hóa từng channel trong một ảnh rồi nhân scale và cộng bias. Ví dụ giá trị đã chuẩn hóa $0.5$, scale $2$, bias $-0.3$ cho $0.7$.

![Trong StyleGAN đầu tiên, cùng w đi qua các affine map khác nhau. Mỗi layer còn nhận noise riêng cho các chi tiết ngẫu nhiên.](figures/cv21i-style.svg)

Ở scale thô, style thường ảnh hưởng pose và hình dáng. Ở scale mịn, style có thể đổi màu và texture. Noise theo pixel thêm những chi tiết như tàn nhang. **StyleGAN2** thay AdaIN bằng modulation và demodulation trên weight để giảm đốm như giọt nước, thêm path length regularization để mức thay đổi ảnh đều hơn khi dịch $w$, và bỏ progressive growing. **StyleGAN3** hạn chế aliasing để chi tiết như sợi tóc đi theo đầu khi đầu di chuyển, tránh *texture sticking* vào lưới pixel.

**BigGAN** tăng quy mô train trên ImageNet với batch tới 2 048 mẫu. Label điều khiển batch normalization của $G$. Projection discriminator dùng dot product giữa image feature và class embedding để chấm độ khớp. Cả hai network dùng spectral normalization. Khi lấy mẫu, **truncation trick** rút lại từng phần tử của $z$ nếu trị tuyệt đối vượt threshold. Với threshold $1$, giữ $0.4$ và rút lại $-1.3$. Threshold nhỏ thường tăng fidelity nhưng giảm diversity.

Để chọn model đầu tiên, hãy xem ta có dữ liệu gì và muốn điều khiển phần nào của ảnh. Chẳng hạn, với image translation, chỉ cần biết có ảnh đi cặp hay không là ta đã chọn được giữa Pix2Pix và CycleGAN.

| Nếu cần | Bắt đầu với | Vì sao |
|---|---|---|
| Một baseline đơn giản để học GAN | DCGAN | Nhỏ, nhanh, dễ debug |
| Train ổn định trên dataset mới | WGAN-GP hoặc $D$ có spectral normalization | Loss mượt hơn, ít collapse hơn |
| Điều khiển bằng label | cGAN, conditioning kiểu BigGAN | Label vào cả $G$ và $D$ |
| Dịch ảnh có cặp | Pix2Pix | L1 cộng adversarial loss |
| Dịch ảnh không có cặp | CycleGAN | Cycle consistency |
| Khuôn mặt chất lượng cao, sửa trong latent space | StyleGAN2, StyleGAN3 | Không gian $w$ dễ điều khiển, có sẵn pretrained model |

# Applications (mức C)

Đổi loại dữ liệu thì có hai việc cần xem lại. $G$ phải xuất ra cấu trúc nào, và gradient từ $D$ có đi ngược qua cấu trúc đó được không?

## 1D signals

**WaveGAN** dùng transposed convolution 1D, với kernel dài 25 và stride 4, để sinh waveform. Ở 16 kHz, 16 384 mẫu dài $16384/16000=1.024$ giây. Phase shuffle dịch feature của $D$ vài mẫu ngẫu nhiên để nó khó dựa vào dấu vết lặp do upsampling. **SpecGAN** vẽ spectrogram, một ảnh biểu diễn năng lượng theo thời gian và tần số, rồi đổi về âm thanh.

Với time series, hai chuỗi có cùng histogram vẫn có thể khác nhịp. **TimeGAN** học cách mã hóa và khôi phục chuỗi, thêm supervised loss cho bước kế tiếp trong latent space. Để đánh giá, có thể dùng **TSTR** (Train on Synthetic, Test on Real): train predictor trên chuỗi giả rồi kiểm tra trên chuỗi thật đã để riêng. Esteban và cộng sự (2017) đề xuất TSTR trong nghiên cứu về RCGAN để kiểm tra xem predictor học từ tín hiệu y tế giả có dùng được trên dữ liệu thật hay không. Chuỗi giả như ECG được dùng để bổ sung cho các dataset y tế nhỏ và lệch class.

Một **vocoder** nhận mel-spectrogram, với trục tần số theo thang mel, và sinh waveform. Vocoder autoregressive như WaveNet sinh từng mẫu một nên chậm. **MelGAN** sinh mọi mẫu song song, dùng discriminator ở nhiều scale. **HiFi-GAN** còn kiểm tra nhiều chu kỳ để bắt nhịp lặp của giọng nói.

## 2D images

**Super-resolution**. Phóng $4\times$ từ $32\times32$ lên $128\times128$ làm số pixel tăng 16 lần. Nhiều ảnh nét có thể thu nhỏ thành cùng một ảnh. Nếu một pixel có hai đáp án 0 và 1 với cơ hội bằng nhau, mean squared error (MSE) nhỏ nhất khi đoán $0.5$. Làm vậy dọc cả một edge dễ cho viền mờ.

![Hai patch 2 nhân 2 khác nhau cho cùng pixel xám khi lấy trung bình. Chỉ biết pixel xám thì chưa biết edge chạy hướng nào.](figures/cv21j-detail.svg)

**SRGAN** so feature của ảnh qua một CNN đã train sẵn (VGG) và thêm adversarial loss để khuyến khích texture tự nhiên. **ESRGAN** thay các block của generator, so feature trước activation và cho discriminator so độ thật tương đối. Chi tiết trông thật vẫn có thể do model đoán ra.

**Image translation**. Với label map ghi vùng trời và vùng đất, SPADE trong GauGAN tạo scale và bias khác nhau theo vị trí từ chính map ấy. Nhờ vậy qua nhiều layer, vùng trời vẫn có thông tin mình là trời.

**Face editing**. GAN inversion tìm $w$ sao cho ảnh sinh ra gần ảnh chụp. InterFaceGAN tìm một đường phân cách tuyến tính giữa hai nhóm, chẳng hạn có kính và không kính. Dịch theo normal vector $n$ bằng $w'=w+\alpha n$. Ví dụ $w=(1,2)$, $n=(0,1)$, $\alpha=0.5$ cho $(1,2.5)$. Các thuộc tính khác cũng có thể đổi. Cần được người trong ảnh đồng ý và ghi rõ ảnh đã chỉnh sửa để tránh mạo danh.

**Data augmentation**. Có thể thêm ảnh giả của class ít gặp, như lỗi trên dây chuyền sản xuất. Chia train và test trước khi train GAN. GAN có thể chép ảnh hoặc bỏ sót trường hợp hiếm. So classifier có và không có augmentation trên cùng test set thật.

[Frid-Adar và cộng sự](https://arxiv.org/abs/1803.01229) so sánh hai cách train CNN để phân loại 182 tổn thương gan trên ảnh CT. Khi thêm ảnh GAN vào cách augmentation thông thường, sensitivity (tỉ lệ nhận đúng ca dương) tăng từ 78.6% lên 85.7%, tức 7.1 điểm phần trăm. Specificity (tỉ lệ nhận đúng ca âm) tăng từ 88.4% lên 92.4%, tức 4.0 điểm phần trăm. Đây là kết quả trên dataset của nghiên cứu đó.

## 3D data

| Output | Cách làm và điểm khó |
|---|---|
| Voxel grid | 3D-GAN biến 200 số thành lưới occupancy cho biết ô nào có vật. $64^3=262144$ ô, gấp đôi mỗi cạnh tốn gấp 8 lần số ô |
| Point cloud | r-GAN sinh trực tiếp 2 048 điểm. Đổi thứ tự điểm phải giữ nguyên điểm số của $D$, nên có thể dùng chung một network cho từng điểm rồi max pooling. l-GAN sinh code cho decoder của autoencoder |
| Nhiều góc nhìn | HoloGAN xoay khối feature 3D. pi-GAN dùng radiance field mô tả màu và density. EG3D lưu feature trên ba mặt phẳng, render theo camera rồi tăng resolution. $D$ xem cả hai resolution |
| Textured mesh | GET3D sinh bề mặt và texture. Differentiable renderer biến chúng thành ảnh màu và silhouette để gradient từ discriminator 2D đi ngược về 3D |

## Text và text-to-image

Khi train GAN ảnh, ta để pixel ở dạng số thực. Với text, sau softmax phải rút một token rời rạc. Nếu probability của một từ tăng từ $0.30$ tới $0.31$ mà từ rút được vẫn vậy, $D$ thấy nguyên câu cũ. Không thể backpropagate theo cách thông thường qua lần rút ấy.

**SeqGAN** coi $G$ là policy chọn từ kế tiếp. $D$ chấm câu hoàn chỉnh làm reward. Với nửa câu, cho $G$ viết tiếp nhiều lần (Monte Carlo rollout). Ba câu được $0.3,0.6,0.9$ cho reward ước lượng $0.6$. REINFORCE dùng reward này để điều chỉnh log probability chọn từ. Cách ước lượng ấy có variance cao. MaliGAN nhắm tới giảm variance, LeakGAN đưa feature của $D$ cho $G$, RelGAN dùng Gumbel-Softmax để xấp xỉ lựa chọn rời rạc bằng vector liên tục. Vẫn phải để ý các câu lặp đi lặp lại.

Trong SeqGAN, $D$ chỉ chấm câu hoàn chỉnh. Muốn đánh giá một từ ở đầu câu, ta phải sinh phần còn lại nhiều lần. Việc này tốn thời gian mà ước lượng policy gradient vẫn nhiễu, khiến training thiếu ổn định. Vì vậy người ta thường pre-train $G$ bằng maximum likelihood (MLE) để ngay từ đầu nó đã biết viết câu. Khi đo cả chất lượng lẫn độ đa dạng, model train bằng MLE ngang hoặc hơn text GAN (Caccia và cộng sự, 2020). Ngày nay sinh text dùng Transformer train bằng MLE. GAN hợp với dữ liệu liên tục như ảnh, âm thanh, 3D.

Đổi chiều, dùng câu “a small red bird” làm **input**. Text encoder cho embedding $e$, rồi $G(z,e)$ sinh ảnh. Gradient đi qua pixel như cũ. GAN-INT-CLS cho $D$ xem cả ảnh thật ghép sai câu. StackGAN vẽ từ $64\times64$ lên $256\times256$. AttnGAN cho từng vùng ảnh chú ý tới từng từ. GigaGAN dùng text encoder của CLIP.

## GAN hôm nay

Khi chọn model, ta lại gặp ba tiêu chí ban đầu. Trên ImageNet, Dhariwal và Nichol (2021) cho thấy diffusion model có thể tạo ảnh chất lượng cao hơn và phủ được nhiều kiểu ảnh hơn BigGAN. Diffusion cũng được dùng rộng rãi cho text-to-image quy mô lớn. Khi cần tốc độ, GAN có lợi thế vì chỉ cần một forward pass để sinh mẫu. Các ứng dụng tiêu biểu gồm vocoder, super-resolution, face editing và 3D-aware generation.

Adversarial loss cũng trở thành một mảnh ghép trong model không mang tên GAN. VQGAN và autoencoder của Stable Diffusion dùng nó để ảnh khôi phục sắc nét hơn. Trong **distillation**, ta dạy model ít bước bắt chước model nhiều bước. SDXL Turbo và SDXL-Lightning dùng adversarial loss để rút diffusion xuống còn vài bước. VideoGigaGAN dùng ý tưởng super-resolution cho video, nơi texture còn phải nhất quán giữa các frame. Với GAN thuần, R3GAN (2024) cho kết quả cạnh tranh nhờ kết hợp kiến trúc đơn giản hơn với regularization cho loss so sánh độ thật tương đối giữa ảnh thật và ảnh giả.

# Practice và evaluation

Có thể bắt đầu với MNIST (70 000 ảnh kể cả test) rồi thử CelebA cho khuôn mặt. Chọn dataset theo mục tiêu. Có thể dùng CIFAR-10 cho ảnh màu nhỏ, FFHQ cho mặt độ phân giải cao, LSUN cho cảnh và ImageNet cho class conditioning. Với dữ liệu khác, Speech Commands có tiếng đọc chữ số, ShapeNet có vật thể 3D và COCO Captions có câu mô tả ảnh. Chọn cách đo phù hợp với dữ liệu.

## Inception Score (IS)

Cho ảnh giả qua Inception-v3, một classifier đã train trên ImageNet. Viết $p(y\mid x)$ cho output của classifier và $p(y)$ cho trung bình các output trên ảnh giả. Ta muốn hai điều. Classifier tự tin với từng ảnh, tức $p(y\mid x)$ dồn vào một class (entropy thấp). Cả tập có nhiều class, tức $p(y)$ trải đều (entropy cao). Cả hai cùng xảy ra khi distribution của từng ảnh khác xa distribution trung bình. Đo độ khác ấy bằng KL đã gặp ở trên, lấy trung bình trên các ảnh giả rồi lấy exponential.

$$
\mathrm{IS}=\exp\!\left(\mathbb E_{x\sim p_g}
\mathrm{KL}(p(y\mid x)\|p(y))\right).
$$

> [!ex] Tính tay với hai class
> Hai ảnh cho $(1,0)$ và $(0,1)$. Trung bình là $(0.5,0.5)$. Mỗi KL bằng $\log 2$, nên IS bằng 2. Nếu cả hai cùng cho $(1,0)$ thì mỗi KL bằng 0 và IS bằng 1.

IS nằm từ 1 tới số class (1 000 với ImageNet), càng cao càng tốt theo tiêu chí này. Nhưng IS không xem ảnh thật. Nó cũng không thấy mode collapse bên trong một class: chép đi chép lại một ảnh cho mỗi class vẫn có thể được điểm cao. ImageNet classifier cũng không thích hợp để chấm chữ viết tay.

## Fréchet Inception Distance (FID)

Muốn so với ảnh thật, lấy feature 2 048 chiều từ Inception-v3 cho cả hai tập. Fit một Gaussian cho mỗi tập bằng mean $\mu$ và covariance $\Sigma$. Ký hiệu $r$ là thật, $g$ là giả. FID cộng sai lệch của tâm với sai lệch của độ phân tán. Với một feature duy nhất có standard deviation $\sigma$, công thức rất gọn.

$$
\mathrm{FID}_{1D}=(\mu_r-\mu_g)^2+(\sigma_r-\sigma_g)^2.
$$

Ví dụ hai cặp $(\mu,\sigma)$ là $(1,2)$ và $(3,1)$ thì được $4+1=5$. Trong nhiều chiều, dùng trace (tổng đường chéo) và matrix square root để tính cả các hướng mà feature cùng thay đổi.

$$
\begin{aligned}
C&=\Sigma_r^{1/2}\Sigma_g\Sigma_r^{1/2},\\
\mathrm{FID}&=\|\mu_r-\mu_g\|_2^2\\
&\quad+\operatorname{Tr}(\Sigma_r+\Sigma_g-2C^{1/2}).
\end{aligned}
$$

FID càng thấp càng tốt. FID bằng 0 nghĩa là khớp mean và covariance trong feature space. Hai tập ảnh vẫn có thể khác nhau. Khi so model, giữ nguyên reference set, số mẫu, preprocessing và implementation. Ước lượng FID trên ít mẫu thường bị bias. Nếu có thể, hãy dùng 50 000 ảnh sinh ra cho mỗi model và ghi rõ số mẫu khi báo cáo FID. Với dữ liệu khác có các metric cùng ý tưởng: FPD cho point cloud, FAD cho audio, FVD cho video.

> [!warn] Ký hiệu khác nhau
> Heusel và cộng sự viết $(\Sigma_r\Sigma_g)^{1/2}$ trong trace của công thức FID. Tích $\Sigma_r\Sigma_g$ nói chung không đối xứng. Ở trên ta dùng $C^{1/2}$ theo cách viết của Bhatia, Jain và Lim cho phần covariance. Vì $C$ đối xứng và positive semidefinite nên ta có thể lấy matrix square root bằng cách lấy căn từng eigenvalue trong eigendecomposition. Hai ma trận $\Sigma_r\Sigma_g$ và $C$ có cùng eigenvalue, nên trace của hai matrix square root bằng nhau và FID không đổi. Trong 1D, $C=\sigma_r^2\sigma_g^2$ và ta được lại $(\sigma_r-\sigma_g)^2$.

> [!warn] So sánh IS và FID của BigGAN
> Trên ImageNet ở resolution $128\times128$, [bài báo BigGAN](https://arxiv.org/abs/1809.11096) báo cáo IS 166.5 và FID 7.4. Kết quả tốt nhất trước đó là IS 52.52 và FID 18.65, làm tròn tới một chữ số thập phân là 52.5 và 18.7. Khi đổi threshold của truncation trick, ta thay đổi cả fidelity lẫn diversity của tập ảnh sinh ra nên IS và FID cũng có thể đổi. Khi so sánh, hãy ghi rõ nguồn và dùng cùng cấu hình lấy mẫu.

## Precision và recall

FID gộp hai loại lỗi. Để tách chúng, vẽ quanh mỗi feature thật một quả cầu có bán kính bằng khoảng cách tới nearest neighbour thứ $k$ trong cùng tập, bỏ chính nó. Hợp các quả cầu xấp xỉ vùng ảnh thật. Làm riêng như thế cho ảnh giả.

- **Precision** là phần ảnh giả nằm trong vùng thật.
- **Recall** là phần ảnh thật nằm trong vùng giả.

![Ví dụ 1D với k = 1. Cả hai điểm giả đều nằm trong vùng thật nhưng vùng giả chỉ phủ hai trong bốn điểm thật.](figures/cv21k-coverage.svg)

> [!ex] Tính tay
> Điểm thật $0,1,5,6$, điểm giả $0,1$. Với $k=1$, mọi bán kính đều là 1. Vùng thật là $[-1,2]\cup[4,7]$, vùng giả chỉ là $[-1,2]$. Precision $=2/2=1$, recall $=2/4=0.5$. Đúng kiểu mode collapse: precision cao, recall thấp. Ngược lại, ảnh mờ hoặc nhiễu rơi ra ngoài vùng thật và làm precision thấp.

Với text, BLEU đo mức trùng các cụm từ với câu tham chiếu. Self-BLEU lấy các câu sinh ra khác làm tham chiếu cho từng câu. Self-BLEU cao cảnh báo lặp, còn thấp chưa chắc câu có nghĩa.

## Thử train DCGAN (mức C)

1. Theo [DCGAN Tutorial của PyTorch](https://docs.pytorch.org/tutorials/beginner/dcgan_faces_tutorial.html). Để thử MNIST trước, resize về $64\times64$, đổi input của $D$ và output của $G$ thành 1 channel, normalize về $[-1,1]$. Với CelebA giữ 3 channel như tutorial.
2. Sau mỗi epoch, lưu hai loss và một lưới ảnh từ **cùng bộ noise** để thấy thay đổi qua thời gian. Thử cả noise mới để kiểm tra diversity. So FID ở vài checkpoint trên CelebA, ghi rõ số mẫu.
3. Làm ablation, mỗi lần chỉ đổi một thứ. Thử bỏ batch normalization, đổi về minimax loss cho $G$ hoặc đổi learning rate của $D$. Đặt các lưới ảnh cạnh loss curve và FID. Nếu thêm label cho MNIST, giữ label rồi đổi noise để xem có lặp nét không.

# Bài tập tổng hợp có lời giải

Thử làm ra giấy trước khi đọc lời giải. Dùng điểm tối ưu tìm được ở câu (a) cho cả hai câu còn lại.

> [!ex] Bài tập
> A toy GAN can produce only two images, A and B. In that order, $p_{\rm data}=(0.6,0.4)$ and $p_g=(0.2,0.8)$. Give both sources equal weight and use natural logs.
> (a) Find $D^*(A)$ and $D^*(B)$. Which image does $G$ overproduce?
> (b) Compute $V(D^*,G)$ and infer the JS divergence.
> (c) A fake A is passed to the current optimal discriminator. What is its non-saturating generator loss? What would the optimal scores be after the distributions match?

![Mỗi nguồn có 10 ảnh. Gom theo A được 6 thật và 2 giả. Gom theo B được 4 thật và 8 giả.](figures/cv21l-example.svg)

## Lời giải

(a) Quy về 10 ảnh mỗi nguồn như hình. $D^*(A)=6/(6+2)=3/4$. $D^*(B)=4/(4+8)=1/3$. $G$ sinh B quá nhiều, $0.8$ so với $0.4$.

(b) Dòng đầu lấy trung bình trên ảnh thật. Dòng sau dùng probability đoán đúng label giả.

$$
\begin{aligned}
V={}&0.6\log(3/4)+0.4\log(1/3)\\
&+0.2\log(1/4)+0.8\log(2/3)\\
\approx{}&-1.2137,\\
\mathrm{JS}&=(V+\log 4)/2\approx0.0863.
\end{aligned}
$$

(c) Lượt của $G$ muốn $D$ cho điểm thật cao. Với đúng ảnh A đó, loss là $-\log(3/4)\approx0.2877$. Khi hai distribution khớp, cả hai điểm tối ưu đều là $1/2$.

> [!warn] Hay sai
> - Chia 6 cho 10 ở câu (a). Đã biết là A thì chỉ xét 8 ảnh A từ cả hai nguồn.
> - Dùng $\log D$ cho cả hai dòng ở (b), hoặc tự chia thêm cho 2. $V$ là tổng hai expectation.
> - Detach ảnh giả trong lượt sửa $G$. Như vậy gradient không về tới $G$.

# Năm câu tự kiểm tra

Tự làm ra giấy trước khi mở lời giải.

1. At a point with $p_{\rm data}(x)=0.2$ and $p_g(x)=0.6$, find $D^*(x)$ for equal source weights.
2. A real image scores $0.8$ and a fake scores $0.2$. Compute the one-pair value and the discriminator loss $L_D=-\hat V$.
3. For a fake with $t=0.2$, find both generator loss derivatives with respect to the logit. Which has larger magnitude?
4. If the distributions match, what are JS and the optimal game value? Does a constant output of $0.5$ from an untrained discriminator prove a match?
5. You have separate folders of summer and winter photos with no pairs. Which translation model fits? If the two mean cycle errors are $0.1$ and $0.2$, what does the cycle term add for $\lambda=10$?

> [!sol] Câu 1
> $D^*(x)=0.2/(0.2+0.6)=0.25$. Tại đây ảnh giả gặp nhiều gấp 3 lần ảnh thật.

> [!sol] Câu 2
> $\hat V=\log 0.8+\log(1-0.2)$ $=2\log 0.8\approx-0.4463$. Vậy $L_D\approx0.4463$.

> [!sol] Câu 3
> Minimax cho $-t=-0.2$. Non-saturating cho $t-1=-0.8$, độ lớn gấp 4.

> [!sol] Câu 4
> $\mathrm{JS}=0$, $V(D^*,G)=-\log 4\approx-1.3863$. Không. Một $D$ bỏ qua input cũng cho $0.5$ dù hai tập khác hẳn nhau.

> [!sol] Câu 5
> CycleGAN dùng chính ảnh lúc xuất phát để so sau khi đi về. Phần cộng thêm là $10(0.1+0.2)=3$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Generator | $z\sim p_z$, ảnh $G(z)$ có distribution $p_g$ |
| Discriminator | Điểm thật cao cho ảnh thật, thấp cho ảnh giả |
| Minimax | $D$ tăng $V$, $G$ giảm $V$ |
| Optimal D | $p_{\rm data}/(p_{\rm data}+p_g)$ khi mẫu số dương, hai nguồn ngang nhau |
| JS | $\max_D V=-\log4+2\,\mathrm{JS}$, nhỏ nhất khi hai distribution khớp |
| Backpropagation | Lượt $D$ detach ảnh giả, lượt $G$ truyền gradient qua $D$ |
| Non-saturating | Minimize $-\mathbb E_z\log D(G(z))$ |
| Mode collapse | Nhiều $z$ cho cùng vài kiểu ảnh, recall thấp |
| DCGAN | Strided convolution ở $D$, transposed convolution ở $G$ |
| cGAN | Đưa điều kiện vào cả hai network |
| WGAN-GP | Critic cho điểm thực, penalty trên gradient theo input |
| Pix2Pix | Paired, PatchGAN và L1 với target |
| CycleGAN | Unpaired, hai chiều, so ảnh đi về với ảnh gốc |
| ProGAN | Tăng dần resolution khi train |
| StyleGAN | $z\to w$, điều khiển style ở từng layer |
| BigGAN | Class conditioning, truncation đổi diversity lấy fidelity |
| IS | Cao hơn tốt hơn, chỉ xét ảnh giả |
| FID | Thấp hơn tốt hơn, so mean và covariance của feature |
| Precision, recall | Bao nhiêu ảnh giả hợp lý, bao nhiêu ảnh thật được phủ |

# Đi sâu hơn: source prior và điểm 0.5

Khi tìm $D^*$, ta đã cho hai nguồn trọng số bằng nhau. Giờ ta giữ nguyên hai distribution ảnh và chỉ thay đổi cách tính trung bình loss.

Trộn 3 ảnh thật với 1 ảnh giả rồi lấy trung bình loss trên cả 4 ảnh, mỗi ảnh một phiếu. Trước khi nhìn ảnh, probability rút trúng ảnh thật đã là $\pi=3/4$. Đó là **source prior**. Ngay cả khi hai nguồn cho cùng distribution ảnh, đoán $0.5$ sẽ đánh giá thấp cơ hội gặp ảnh thật.

Làm lại phép tính $h(d)$ với $a=\pi p(x)$ và $b=(1-\pi)q(x)$. Cũng có thể dùng trực tiếp Bayes ở bài 0.3.

$$
D_\pi^*(x)=\frac{\pi p(x)}{\pi p(x)+(1-\pi)q(x)}.
$$

Với $p(x)=q(x)=0.5$, kết quả là $0.375/(0.375+0.125)=0.75$. Nếu lấy trung bình riêng trên 3 ảnh thật rồi cộng với trung bình trên 1 ảnh giả như trong $V$, hai nguồn lại có trọng số bằng nhau và kết quả về $0.5$. Cách gộp loss quyết định phải dùng prior nào.

# Đọc thêm

- Goodfellow et al., [Generative Adversarial Nets](https://arxiv.org/abs/1406.2661) (2014), Algorithm 1, Proposition 1, Theorem 1.
- Goodfellow, [NIPS 2016 Tutorial: Generative Adversarial Networks](https://arxiv.org/abs/1701.00160) (2016). Mirza and Osindero, [Conditional Generative Adversarial Nets](https://arxiv.org/abs/1411.1784) (2014).
- Radford, Metz and Chintala, [Unsupervised Representation Learning with Deep Convolutional Generative Adversarial Networks](https://arxiv.org/abs/1511.06434) (ICLR 2016).
- Arjovsky, Chintala and Bottou, [Wasserstein GAN](https://arxiv.org/abs/1701.07875) (2017). Gulrajani et al., [Improved Training of Wasserstein GANs](https://arxiv.org/abs/1704.00028) (2017).
- Isola et al., [Image-to-Image Translation with Conditional Adversarial Networks](https://arxiv.org/abs/1611.07004) (2017). Zhu et al., [Unpaired Image-to-Image Translation using Cycle-Consistent Adversarial Networks](https://arxiv.org/abs/1703.10593) (2017).
- Karras, Laine and Aila, [A Style-Based Generator Architecture for Generative Adversarial Networks](https://arxiv.org/abs/1812.04948) (2019). Brock, Donahue and Simonyan, [Large Scale GAN Training for High Fidelity Natural Image Synthesis](https://arxiv.org/abs/1809.11096) (2019).
- Salimans et al., [Improved Techniques for Training GANs](https://arxiv.org/abs/1606.03498) (2016, IS). Heusel et al., [GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium](https://arxiv.org/abs/1706.08500) (2017, FID).
- Kynkäänniemi et al., [Improved Precision and Recall Metric for Assessing Generative Models](https://arxiv.org/abs/1904.06991) (2019).
- Xiao, Kreis and Vahdat, Tackling the Generative Learning Trilemma with Denoising Diffusion GANs (ICLR 2022).
