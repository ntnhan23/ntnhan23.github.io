---
title: "CV 0.3: Probability và statistics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Histogram như một distribution, mean, variance, Gaussian, covariance, Mahalanobis distance, Bayes rule và cách gộp hai phép đo có nhiễu, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/0-3-probability-statistics-en"
---

Ảnh thật luôn có nhiễu, detector luôn có lúc sai, và vật đang theo dõi không bao giờ đi đúng một đường thẳng. Probability là ngôn ngữ để nói "chắc cỡ nào", còn statistics là cách tóm một đống số thành vài con số dễ dùng. Bài này gom những phần cả khoá học cần: histogram, mean và variance, Gaussian, covariance, Bayes rule, và cách gộp hai phép đo có nhiễu.

> [!key] Bài này cần gì
> Chỉ cần bài 0.1 (vector, matrix, eigenvector). Mức A là phải tính tay được, B là hiểu và nhớ công thức.

# Random variable và distribution

Một **random variable** là một con số mà trước khi đo ta chưa biết chắc, ví dụ độ sáng của một pixel chọn ngẫu nhiên trong ảnh. **Probability distribution** cho biết mỗi giá trị hay xuất hiện cỡ nào.

- **Discrete**: chỉ nhận một số giá trị rời nhau, như mức xám 0 tới 255. Distribution là bảng $P(X = k)$, gọi là **probability mass function** (PMF). Mọi $P(X = k)$ nằm trong $[0, 1]$ và cộng lại bằng 1.
- **Continuous**: nhận mọi số thực, như toạ độ của một vật. Distribution là một **probability density function** (PDF) $p(x)$. Xác suất rơi vào đoạn $[a, b]$ là diện tích dưới $p(x)$ từ $a$ tới $b$, và tổng diện tích bằng 1. Bản thân $p(x)$ có thể lớn hơn 1, nó không phải xác suất.

> [!key] Histogram chính là một distribution
> Đếm số pixel ở mỗi mức xám rồi chia cho tổng số pixel, ta được **normalized histogram**. Đó đúng là PMF của random variable "độ sáng của một pixel bốc ngẫu nhiên".

![Một ảnh 4×4 và histogram của nó](figures/cv03-histogram.svg)

## Tính tay: histogram của ảnh 4×4

Ảnh trên có 16 pixel với mức xám 0, 1, 2, 3. Đếm: mức 0 có 2 pixel, mức 1 có 6, mức 2 có 6, mức 3 có 2.

| Mức xám $k$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| Số pixel | 2 | 6 | 6 | 2 |
| $P(X = k)$ | 0.125 | 0.375 | 0.375 | 0.125 |

Kiểm tra: $0.125 + 0.375 + 0.375 + 0.125 = 1$.

> [!warn] Vì sao phải normalize
> Ảnh 100×100 và ảnh 1000×1000 của cùng một cảnh có số đếm chênh nhau 100 lần. Chia cho tổng số pixel thì hai histogram mới so được với nhau. Các phép đo như histogram intersection ở dưới đều giả sử histogram đã normalize.

Color histogram không quan tâm pixel nằm ở đâu, nên xoay hay dịch vật trong ảnh thì histogram gần như không đổi. Đó là điểm mạnh khi tìm ảnh giống nhau, và cũng là điểm yếu: hai ảnh bố cục khác hẳn vẫn có thể cùng histogram. **Color correlogram** sửa chỗ này bằng cách hỏi thêm về vị trí (phần Bayes ở dưới).

# Mean, variance, standard deviation

Ba con số tóm tắt một distribution:

$$
\mu = \frac{1}{N}\sum_{j=1}^{N} p_j, \qquad \sigma^2 = \frac{1}{N}\sum_{j=1}^{N} (p_j - \mu)^2, \qquad \sigma = \sqrt{\sigma^2}
$$

- **Mean** $\mu$: giá trị trung bình, "tâm" của distribution.
- **Variance** $\sigma^2$: trung bình của bình phương khoảng cách tới mean, đo độ trải rộng.
- **Standard deviation** $\sigma$: căn của variance, cùng đơn vị với dữ liệu nên dễ hình dung hơn.

Nếu đã có PMF thì mean là **expected value** $E[X] = \sum_k k \, P(X = k)$, và $\sigma^2 = E[X^2] - \mu^2$.

## Tính tay với tám pixel

Tám pixel có độ sáng $2, 4, 4, 4, 5, 5, 7, 9$.

1. Mean: $\mu = \frac{2 + 4 + 4 + 4 + 5 + 5 + 7 + 9}{8} = \frac{40}{8} = 5$.
2. Hiệu với mean: $-3, -1, -1, -1, 0, 0, 2, 4$.
3. Bình phương: $9, 1, 1, 1, 0, 0, 4, 16$, tổng là 32.
4. Variance: $\sigma^2 = 32 / 8 = 4$, standard deviation $\sigma = 2$.

Với histogram 4×4 ở trên: $\mu = 0 \cdot 0.125 + 1 \cdot 0.375 + 2 \cdot 0.375 + 3 \cdot 0.125 = 1.5$, $E[X^2] = 0 + 0.375 + 1.5 + 1.125 = 3$, nên $\sigma^2 = 3 - 1.5^2 = 0.75$.

> [!warn] Chia cho N hay N − 1
> Chia cho $N$ là variance của chính đống dữ liệu đang có (**population variance**). Chia cho $N - 1$ là **sample variance**, dùng khi muốn đoán variance của cả tổng thể từ một mẫu nhỏ. Với tám pixel trên, sample variance là $32 / 7 \approx 4.571$. Một số tài liệu viết công thức color moment với $N - 1$. Bài này dùng $N$. Khi một tài liệu ghi rõ $N - 1$ thì theo đúng tài liệu đó, và khi tự tính thì ghi rõ mình chia cho số nào.

## Skewness

**Skewness** đo độ lệch: dương khi có một đuôi dài về phía sáng, âm khi đuôi dài về phía tối, bằng 0 khi cân hai bên:

$$
s = \Big(\frac{1}{N}\sum_j (p_j - \mu)^3\Big)^{1/3}
$$

Với tám pixel trên, lập phương của các hiệu là $-27, -1, -1, -1, 0, 0, 8, 64$, tổng 42, nên $s = (42/8)^{1/3} = 5.25^{1/3} \approx 1.738$. Dương, vì hai pixel 7 và 9 kéo đuôi về phía sáng. Mean, standard deviation và skewness gộp lại là một bản tóm tắt ngắn cho cách một nhóm pixel trải ra.

# Gaussian distribution

Gaussian (còn gọi **normal distribution**) là distribution hình chuông, xuất hiện khắp nơi vì tổng của nhiều nhiễu nhỏ độc lập gần như luôn có dạng này:

$$
\mathcal{N}(x; \mu, \sigma^2) = \frac{1}{\sigma\sqrt{2\pi}} \exp\Big(-\frac{(x - \mu)^2}{2\sigma^2}\Big)
$$

$\mu$ đặt đỉnh chuông, $\sigma$ quyết định chuông rộng hay hẹp. Chuông hẹp thì đỉnh cao, vì diện tích luôn bằng 1.

![Gaussian chuẩn với các dải σ](figures/cv03-gaussian.svg)

> [!key] Quy tắc 68, 95, 99.7
> Khoảng 68% giá trị nằm trong $\mu \pm \sigma$, 95% trong $\mu \pm 2\sigma$, 99.7% trong $\mu \pm 3\sigma$. Một điểm cách mean hơn $3\sigma$ gần như chắc là **outlier**.

## Gaussian kernel tính tay

Để làm mờ ảnh (**Gaussian smoothing**), ta lấy mẫu Gaussian tại các vị trí nguyên rồi chuẩn hoá cho tổng bằng 1. Với $\sigma = 1$, $\mu = 0$:

1. $\mathcal{N}(0) = \frac{1}{\sqrt{2\pi}} \approx 0.399$, $\mathcal{N}(\pm 1) = 0.399 \cdot e^{-1/2} \approx 0.242$.
2. Tổng $0.242 + 0.399 + 0.242 = 0.883$.
3. Chia cho tổng: kernel 3 tap là $[0.274, 0.452, 0.274]$.

Kernel này rất gần $\frac{1}{4}[1, 2, 1]$, chính là hàng trọng số trong Sobel ở bài 0.2. Gaussian 2D với cùng $\sigma$ theo hai chiều là tích của hai Gaussian 1D (**separable**), nên kernel 3×3 là tích ngoài:

$$
\frac{1}{4}\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix} \cdot \frac{1}{4}\begin{bmatrix} 1 & 2 & 1 \end{bmatrix} = \frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}
$$

Separable nghĩa là làm mờ theo hàng rồi theo cột cho kết quả y như dùng kernel 2D, mà nhanh hơn nhiều. Bài 0.5 sẽ áp kernel này lên ảnh.

> [!tip] σ lớn thì mờ hơn
> $\sigma$ càng lớn, kernel càng rộng, chi tiết nhỏ càng bị xoá. Quy tắc hay dùng: chọn kernel rộng khoảng $6\sigma$ (từ $-3\sigma$ tới $3\sigma$), vì ngoài đó Gaussian gần bằng 0.

# Covariance và Mahalanobis distance

Khi mỗi mẫu có hai số trở lên, như vị trí $(x, y)$ của một điểm, variance từng chiều chưa đủ: ta còn muốn biết hai chiều có đi cùng nhau không. **Covariance**:

$$
\operatorname{cov}(x, y) = \frac{1}{N}\sum_j (x_j - \mu_x)(y_j - \mu_y)
$$

Dương khi $x$ lớn thì $y$ cũng hay lớn, âm khi ngược lại, gần 0 khi không liên quan. **Covariance matrix** gom tất cả:

$$
\Sigma = \begin{bmatrix} \sigma_x^2 & \operatorname{cov}(x, y) \\ \operatorname{cov}(x, y) & \sigma_y^2 \end{bmatrix}
$$

$\Sigma$ luôn là symmetric matrix. Eigenvector của nó chỉ hướng dữ liệu trải rộng nhất, eigenvalue là variance theo hướng đó, đúng như bài 0.1. Ma trận $M$ trong Harris cũng có dạng này, chỉ là thay toạ độ bằng $I_x$, $I_y$.

## Tính tay covariance

Bốn điểm $(1, 2), (2, 3), (3, 5), (4, 6)$.

1. Mean: $\mu_x = 2.5$, $\mu_y = 4$.
2. Hiệu: $dx = -1.5, -0.5, 0.5, 1.5$ và $dy = -2, -1, 1, 2$.
3. $\sum dx^2 = 5$, $\sum dy^2 = 10$, $\sum dx\,dy = 3 + 0.5 + 0.5 + 3 = 7$.
4. Chia cho 4: $\Sigma = \begin{bmatrix} 1.25 & 1.75 \\ 1.75 & 2.5 \end{bmatrix}$.

Covariance dương lớn: các điểm nằm gần một đường thẳng đi lên. **Correlation** $\rho = \frac{\operatorname{cov}}{\sigma_x \sigma_y} = \frac{1.75}{\sqrt{1.25 \cdot 2.5}} \approx 0.99$, rất gần 1.

## Mahalanobis distance

Euclidean distance coi mọi hướng như nhau. Nhưng nếu dữ liệu vốn trải rộng theo chiều ngang, lệch 2 theo chiều ngang là bình thường còn lệch 2 theo chiều dọc là lạ. **Mahalanobis distance** đo khoảng cách theo đơn vị "bao nhiêu standard deviation":

$$
d_M(x) = \sqrt{(x - \mu)^T \Sigma^{-1} (x - \mu)}
$$

![Mahalanobis distance so với Euclidean](figures/cv03-mahalanobis.svg)

Với $\Sigma = \begin{bmatrix} 4 & 0 \\ 0 & 1 \end{bmatrix}$ và $\mu = (0, 0)$: $\Sigma^{-1} = \begin{bmatrix} 1/4 & 0 \\ 0 & 1 \end{bmatrix}$.

- $A = (2, 0)$: $d_M = \sqrt{2^2/4} = 1$.
- $B = (0, 2)$: $d_M = \sqrt{2^2/1} = 2$.

Hai điểm cùng cách tâm 2 theo Euclidean, nhưng B lạ gấp đôi. Khi $\Sigma$ là diagonal, Mahalanobis chỉ là chia từng chiều cho standard deviation của chiều đó rồi tính Euclidean.

> [!ex] Khi Σ không diagonal
> Lấy $\Sigma = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$ (ma trận của bài 0.1, eigenvalue 3 theo hướng $(1, 1)$ và 1 theo hướng $(1, -1)$). $\Sigma^{-1} = \frac{1}{3}\begin{bmatrix} 2 & -1 \\ -1 & 2 \end{bmatrix}$.
>
> Điểm $(1, 1)$: $\frac{1}{3}(2 - 1 - 1 + 2) = \frac{2}{3}$, $d_M \approx 0.816$. Điểm $(1, -1)$: $\frac{1}{3}(2 + 1 + 1 + 2) = 2$, $d_M \approx 1.414$. Cùng Euclidean $\sqrt{2}$, nhưng điểm theo hướng dữ liệu trải rộng thì gần hơn.

# Conditional probability và Bayes rule

**Conditional probability** $P(A \mid B)$ là xác suất của $A$ khi đã biết $B$ xảy ra:

$$
P(A \mid B) = \frac{P(A, B)}{P(B)}
$$

$A$ và $B$ **independent** khi biết $B$ không đổi gì về $A$: $P(A \mid B) = P(A)$, tương đương $P(A, B) = P(A)P(B)$.

**Bayes rule** lật chiều điều kiện:

$$
P(A \mid B) = \frac{P(B \mid A) \, P(A)}{P(B)}
$$

Tên từng phần: $P(A)$ là **prior** (tin gì trước khi nhìn), $P(B \mid A)$ là **likelihood** (nếu $A$ đúng thì thấy $B$ dễ cỡ nào), $P(A \mid B)$ là **posterior** (tin gì sau khi nhìn).

## Ví dụ: detector báo có mèo

1% ảnh có mèo. Detector báo đúng 90% ảnh có mèo (**true positive rate**), và báo nhầm 5% ảnh không có mèo (**false positive rate**). Detector vừa báo. Xác suất thật sự có mèo?

![Cây tần suất cho Bayes rule](figures/cv03-bayes.svg)

Gọi cat là sự kiện ảnh có mèo, alarm là sự kiện detector báo.

1. $P(\text{alarm}) = 0.9 \cdot 0.01 + 0.05 \cdot 0.99 = 0.009 + 0.0495 = 0.0585$.
2. $P(\text{cat} \mid \text{alarm}) = \frac{0.009}{0.0585} \approx 0.154$.

Chỉ khoảng 15%. Mèo hiếm (prior nhỏ) nên phần lớn lần báo là báo nhầm. Đây là lý do detection luôn phải xét cả precision chứ không chỉ "bắt được bao nhiêu" (bài 0.4).

> [!tip] Cách không nhầm
> Đổi xác suất thành số đếm, như cây ở trên: 10 000 ảnh, 100 có mèo, 90 bị báo; 9 900 không mèo, 495 bị báo. Posterior là 90 trên tổng 585 lần báo.

# Gộp hai phép đo có nhiễu

Có hai ước lượng của cùng một con số, mỗi cái có nhiễu Gaussian: ước lượng thứ nhất $a$ với variance $P$, phép đo thứ hai $x$ với variance $R$. Ví dụ: đoán vị trí quả bóng từ chỗ nó vừa ở, và một phép đo mới hơi rung. Cách gộp tốt nhất là trung bình có trọng số, cái nào ít nhiễu thì được tin nhiều hơn:

$$
K = \frac{P}{P + R}, \qquad \hat{a} = a + K(x - a), \qquad P_{\text{new}} = (1 - K)P
$$

$K$ là trọng số dành cho phép đo mới, $x - a$ là phần chênh giữa hai nguồn (gọi là **innovation**).

> [!key] K là "tin ai hơn"
> $K$ gần 1 khi ước lượng cũ mơ hồ ($P$ lớn) hoặc phép đo rất chuẩn ($R$ nhỏ): kết quả bám theo phép đo. $K$ gần 0 khi ngược lại. Variance mới luôn nhỏ hơn cả $P$ lẫn $R$, vì hai nguồn thông tin cộng lại.

Đây chính là Bayes rule cho Gaussian: ước lượng cũ là prior, phép đo là likelihood, tích của hai Gaussian là một Gaussian mới, chính là posterior. Kéo thử hai đỉnh dưới đây:

![Hình kéo thả. Kéo đỉnh của hai đường cong: đường xanh lá là kết quả ghép, luôn hẹp hơn cả hai và nằm lệch về phía đường hẹp hơn.](figures/fusion.fig)

Phần 7 của khoá học lặp lại phép gộp này ở mỗi khung hình video để theo dõi vật chuyển động, gọi là Kalman filter.

# Ví dụ tính tay đầy đủ

> [!ex] Bài tập
> Một quả bóng chạy trên đường ngang, mỗi khung hình tiến thêm khoảng 2 pixel. Ở khung trước, ta ước lượng vị trí $\hat{a} = 8$ với $P = 3$. Nhiễu model $Q = 1$, nhiễu đo $R = 1$. Khung này detector đo được $x = 12$. Đoán trước vị trí khung này (đi thêm 2 pixel, và vì đoán thì kém chắc hơn nên variance cộng thêm $Q$), rồi gộp với phép đo: tính trọng số $K$, ước lượng mới và variance mới. Detector có đáng tin hơn prediction không?

## Lời giải

1. **Prediction**: $a^- = 8 + 2 = 10$, $P^- = 3 + 1 = 4$.
2. **Trọng số**: $K = \frac{4}{4 + 1} = 0.8$.
3. **Innovation** (measurement trừ prediction): $12 - 10 = 2$.
4. **Ước lượng mới**: $\hat{a} = 10 + 0.8 \cdot 2 = 11.6$.
5. **Uncertainty mới**: $P = (1 - 0.8) \cdot 4 = 0.8$.

$K = 0.8 > 0.5$ nên kết quả nghiêng về measurement: prediction có variance 4, lớn gấp bốn lần variance của phép đo. Uncertainty giảm từ 4 xuống 0.8, nhỏ hơn cả $R = 1$, vì ta có hai nguồn thông tin chứ không phải một. Bấm "Về ví dụ trong bài" ở hình trên để xem đúng các số này.

# Năm câu tự kiểm tra

Câu hỏi viết bằng tiếng Anh để bạn quen với thuật ngữ gốc. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu thì sang bài 0.4.

1. A grey patch has pixel values $1, 3, 3, 5, 8$. Compute the mean, the variance (divide by $N$) and the standard deviation.
2. One image in 50 has a scratch. A test flags 95% of scratched images and 10% of good ones. An image is flagged. What is the probability that it really has a scratch?
3. Data has mean $(0, 0)$ and covariance matrix with rows $(9, 0)$ and $(0, 1)$. For $P = (3, 0)$ and $Q = (0, 3)$, give the Euclidean and the Mahalanobis distance to the mean. If points beyond Mahalanobis distance 2 are outliers, which one is an outlier?
4. Pixel noise follows a Gaussian with mean 100 and standard deviation 15. About what fraction of pixels lie between 70 and 130? About what fraction lie above 145?
5. An estimate says a position is $a = 20$ with variance $P = 9$. A measurement $x = 26$ arrives with variance $R = 3$. Compute the weight $K$, the combined position and the combined variance.

> [!sol] Câu 1
> $\mu = \frac{1 + 3 + 3 + 5 + 8}{5} = 4$.
>
> Hiệu $-3, -1, -1, 1, 4$, bình phương $9, 1, 1, 1, 16$, tổng 28. $\sigma^2 = 28 / 5 = 5.6$, $\sigma \approx 2.366$.

> [!sol] Câu 2
> $P(\text{flag}) = 0.95 \cdot 0.02 + 0.10 \cdot 0.98 = 0.019 + 0.098 = 0.117$.
>
> $P(\text{scratch} \mid \text{flag}) = 0.019 / 0.117 \approx 0.162$. Chỉ khoảng 16%, vì ảnh xước hiếm.

> [!sol] Câu 3
> Cả hai có Euclidean distance 3. $\Sigma^{-1}$ có đường chéo $1/9$ và $1$.
>
> $d_M(P) = \sqrt{9/9} = 1$, $d_M(Q) = \sqrt{9/1} = 3$. Chỉ $Q$ là outlier.

> [!sol] Câu 4
> 70 và 130 là $\mu \pm 2\sigma$, nên khoảng **95%**. 145 là $\mu + 3\sigma$; 99.7% nằm trong $\pm 3\sigma$, nên khoảng $0.3\% / 2 = $ **0.15%** lớn hơn 145.

> [!sol] Câu 5
> $K = \frac{9}{9 + 3} = 0.75$.
>
> $\hat{a} = 20 + 0.75 \cdot (26 - 20) = 24.5$, $P = (1 - 0.75) \cdot 9 = 2.25$.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Mean và variance, câu 2 Bayes rule, câu 3 Mahalanobis distance, câu 4 Gaussian distribution, câu 5 Gộp hai phép đo có nhiễu.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| PMF, PDF | Discrete: $P(X = k)$ cộng lại bằng 1. Continuous: diện tích dưới $p(x)$ bằng 1 |
| Normalized histogram | Đếm rồi chia tổng số pixel, là PMF của độ sáng |
| Mean, expected value | $\frac{1}{N}\sum p_j$, hay $\sum_k k\,P(k)$ |
| Variance | $\frac{1}{N}\sum (p_j - \mu)^2 = E[X^2] - \mu^2$; sample variance chia $N - 1$ |
| Skewness | $\big(\frac{1}{N}\sum (p_j - \mu)^3\big)^{1/3}$, dương là đuôi về phía sáng |
| Gaussian | $\frac{1}{\sigma\sqrt{2\pi}}e^{-(x - \mu)^2 / 2\sigma^2}$; 68, 95, 99.7% |
| Gaussian kernel $\sigma = 1$ | $[0.274, 0.452, 0.274] \approx \frac{1}{4}[1, 2, 1]$, separable |
| Covariance matrix | Symmetric, eigenvector là hướng trải rộng nhất |
| Mahalanobis distance | $\sqrt{(x - \mu)^T\Sigma^{-1}(x - \mu)}$, đơn vị là số std |
| Bayes rule | posterior $= \frac{\text{likelihood} \cdot \text{prior}}{P(B)}$ |
| Gộp hai phép đo | $K = \frac{P}{P + R}$; $\hat{a} = a + K(x - a)$; $P_{\text{new}} = (1 - K)P$ |

# Đọc thêm

- Arian Maleki và Tom Do, *Review of Probability Theory*, tài liệu ôn của Stanford CS229: random variable, Gaussian, covariance trong khoảng 15 trang.
- Simon Prince, *Computer Vision: Models, Learning, and Inference* (2012, có bản PDF miễn phí trên trang của tác giả), chương 2 tới 5: probability, distribution và Gaussian viết riêng cho người học vision.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), Appendix B về Bayesian modeling.
- Sebastian Thrun, Wolfram Burgard và Dieter Fox, *Probabilistic Robotics* (2005), chương 3: gộp các phép đo có nhiễu theo thời gian.
