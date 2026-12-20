---
title: "CV 0.3: Probability và statistics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Histogram như một distribution, mean, variance, Gaussian, covariance, Mahalanobis distance, Bayes rule, so sánh histogram, RANSAC và Kalman filter, kèm ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-0-3-probability-statistics-en"
---

Ảnh thật luôn có nhiễu, detector luôn có lúc sai, và vật đang theo dõi không bao giờ đi đúng một đường thẳng. Probability là ngôn ngữ để nói "chắc cỡ nào", còn statistics là cách tóm một đống số thành vài con số dễ dùng. Bài này gom đúng những phần môn Computer Vision cần: từ histogram màu tới RANSAC và Kalman filter.

# Bài này dùng ở đâu

| Khái niệm | Slide nào dùng | Mức |
|---|---|---|
| Histogram, normalized histogram | Week 6 global features (color histogram, correlogram) | A |
| Mean, variance, standard deviation, skewness | Week 6 (color moment) | A |
| Gaussian distribution, Gaussian kernel | Week 2 (Gaussian smoothing, LoG), Week 3 (blob), Week 5 (SIFT dùng DoG) | A |
| So sánh hai histogram: L1, intersection, chi-square, KL | Week 6 similarity measurement | A |
| Covariance matrix, Mahalanobis distance | Week 6 similarity measurement, Object Tracking (DeepSORT) | B |
| Conditional probability, Bayes rule | Week 7-8 (particle filter, Kalman), correlogram | B |
| RANSAC cần bao nhiêu vòng | Week 7-8 (homography với RANSAC) | A |
| Kalman filter 1D | Week 7-8, Object Tracking (SORT) | A |
| Particle filter: weight, resampling | Week 7-8 | B |

Mức A là phải tính tay được, B là hiểu và nhớ công thức, C là đọc lướt.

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
> Chia cho $N$ là variance của chính đống dữ liệu đang có (**population variance**). Chia cho $N - 1$ là **sample variance**, dùng khi muốn đoán variance của cả tổng thể từ một mẫu nhỏ. Với tám pixel trên, sample variance là $32 / 7 \approx 4.571$. Một số slide color moment viết $N - 1$. Khi làm bài, theo đúng công thức đề cho; nếu đề không nói thì dùng $N$ và ghi rõ.

## Color moment

**Color moment** mô tả màu của cả ảnh bằng 3 con số cho mỗi channel (R, G, B hoặc H, S, V):

$$
E_c = \frac{1}{N}\sum_j p_j^c, \qquad \sigma_c = \Big(\frac{1}{N}\sum_j (p_j^c - E_c)^2\Big)^{1/2}, \qquad s_c = \Big(\frac{1}{N}\sum_j (p_j^c - E_c)^3\Big)^{1/3}
$$

**Skewness** $s_c$ đo độ lệch: dương khi có một đuôi dài về phía sáng, âm khi đuôi dài về phía tối, bằng 0 khi cân hai bên. Với tám pixel trên, lập phương của các hiệu là $-27, -1, -1, -1, 0, 0, 8, 64$, tổng 42, nên $s = (42/8)^{1/3} = 5.25^{1/3} \approx 1.738$. Dương, vì hai pixel 7 và 9 kéo đuôi về phía sáng.

Ba channel cho một feature vector 9 số $(E_R, \sigma_R, s_R, E_G, \sigma_G, s_G, E_B, \sigma_B, s_B)$. Rất gọn so với histogram 256 ô mỗi channel, đổi lại mất nhiều chi tiết.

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
> $\sigma$ càng lớn, kernel càng rộng, chi tiết nhỏ càng bị xoá. Quy tắc hay dùng: chọn kernel rộng khoảng $6\sigma$ (từ $-3\sigma$ tới $3\sigma$), vì ngoài đó Gaussian gần bằng 0. LoG ở Week 2 và DoG trong SIFT đều là Gaussian ở nhiều $\sigma$ khác nhau.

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

DeepSORT (bài Object Tracking) dùng đúng công thức này: nó chỉ cho một detection ghép vào track nếu Mahalanobis distance tới vị trí Kalman filter dự đoán đủ nhỏ.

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

1. $P(\text{báo}) = 0.9 \cdot 0.01 + 0.05 \cdot 0.99 = 0.009 + 0.0495 = 0.0585$.
2. $P(\text{mèo} \mid \text{báo}) = \frac{0.009}{0.0585} \approx 0.154$.

Chỉ khoảng 15%. Mèo hiếm (prior nhỏ) nên phần lớn lần báo là báo nhầm. Đây là lý do detection luôn phải xét cả precision chứ không chỉ "bắt được bao nhiêu" (bài 0.4).

> [!tip] Cách không nhầm
> Đổi xác suất thành số đếm, như cây ở trên: 10 000 ảnh, 100 có mèo, 90 bị báo; 9 900 không mèo, 495 bị báo. Posterior là 90 trên tổng 585 lần báo.

## Bayes trong môn này

- **Color correlogram**: "chọn pixel $p_1$ màu $C_i$, nhảy đi đúng $k$ pixel, xác suất $p_2$ cũng màu $C_i$" chính là conditional probability $P(\text{màu}(p_2) = C_i \mid \text{màu}(p_1) = C_i, |p_1 - p_2| = k)$.
- **Tracking**: prediction từ chuyển động là prior, measurement từ detector cho likelihood, kết hợp lại được posterior. Kalman filter và particle filter là hai cách tính posterior này.

# So sánh hai histogram

Week 6 liệt kê nhiều phép đo. Đây là các phép phải tính tay được, với hai histogram đã normalize $h_1 = [0.5, 0.3, 0.2]$ và $h_2 = [0.3, 0.3, 0.4]$:

| Phép đo | Công thức | Kết quả |
|---|---|---|
| L1 (Manhattan) | $\sum_m \lvert h_1(m) - h_2(m) \rvert$ | $0.2 + 0 + 0.2 = 0.4$ |
| L2 (Euclidean) | $\sqrt{\sum_m (h_1(m) - h_2(m))^2}$ | $\sqrt{0.08} \approx 0.283$ |
| Histogram intersection | $\sum_m \min(h_1(m), h_2(m))$ | $0.3 + 0.3 + 0.2 = 0.8$ |
| Chi-square $\chi^2$ | $\frac{1}{2}\sum_m \frac{(h_1(m) - h_2(m))^2}{h_1(m) + h_2(m)}$ | $\frac{1}{2}\big(\frac{0.04}{0.8} + 0 + \frac{0.04}{0.6}\big) \approx 0.058$ |
| KL divergence | $\sum_m h_1(m) \ln\frac{h_1(m)}{h_2(m)}$ | $0.5\ln\frac{5}{3} + 0.2\ln\frac{1}{2} \approx 0.117$ |

> [!warn] Similarity hay distance
> Histogram intersection là **similarity**: càng lớn càng giống, bằng 1 khi trùng nhau. Muốn ra distance thì lấy $1 - \sum \min$, ở đây $0.2$. Với histogram đã normalize, $1 - \text{intersection}$ đúng bằng nửa L1. Các phép còn lại là **distance**: càng nhỏ càng giống, bằng 0 khi trùng.

- **Chi-square** chia mỗi hiệu cho tổng hai ô, nên một chênh lệch ở ô ít pixel bị phạt nặng hơn cùng chênh lệch ở ô đông pixel.
- **KL divergence** không đối xứng: $KL(h_2 \| h_1) = 0.3\ln 0.6 + 0.4\ln 2 \approx 0.124$, khác $0.117$. Nó cũng nổ khi một ô của $h_2$ bằng 0 mà ô đó của $h_1$ khác 0. **Jeffrey divergence** sửa cả hai chỗ bằng cách so mỗi histogram với trung bình của hai cái.
- **Bhattacharyya coefficient** $\sum_m \sqrt{h_1(m) h_2(m)}$ (ở đây $\approx 0.970$) là similarity hay dùng trong mean-shift tracking.

Bài Week 6 sẽ đi kỹ từng phép, kể cả Earth Mover's Distance.

# RANSAC cần bao nhiêu vòng

RANSAC (Week 7-8) ước lượng một model, ví dụ homography, từ dữ liệu có nhiều **outlier**: mỗi vòng bốc ngẫu nhiên $s$ điểm, fit model, đếm bao nhiêu điểm khớp (**inlier**), giữ model có nhiều inlier nhất. Câu hỏi: cần bao nhiêu vòng để chắc chắn đến mức $p$ rằng ít nhất một lần bốc toàn inlier?

Gọi $w$ là tỉ lệ inlier.

1. Một lần bốc $s$ điểm toàn inlier: $w^s$ (coi các lần bốc là independent).
2. Một lần bốc có ít nhất một outlier: $1 - w^s$.
3. $N$ vòng đều hỏng: $(1 - w^s)^N$. Muốn xác suất này bằng $1 - p$:

$$
N = \frac{\log(1 - p)}{\log(1 - w^s)}
$$

rồi làm tròn **lên**.

| Model | $s$ | $w$ | $N$ với $p = 0.99$ |
|---|---|---|---|
| Đường thẳng | 2 | 0.5 | $\frac{\ln 0.01}{\ln 0.75} = 16.01 \to 17$ |
| Homography | 4 | 0.5 | $\frac{\ln 0.01}{\ln 0.9375} = 71.4 \to 72$ |
| Homography | 4 | 0.8 | $\frac{\ln 0.01}{\ln 0.5904} = 8.7 \to 9$ |
| Fundamental matrix | 8 | 0.5 | $\frac{\ln 0.01}{\ln(1 - 1/256)} \approx 1177$ |

> [!key] Đọc bảng
> $N$ tăng rất nhanh khi $s$ lớn hoặc $w$ nhỏ, vì $w^s$ co lại theo hàm mũ. Đó là lý do RANSAC chọn model cần ít điểm nhất có thể (homography 4 cặp điểm).

# Kalman filter một chiều

Kalman filter theo dõi một trạng thái (vị trí, vận tốc) khi cả chuyển động lẫn phép đo đều có nhiễu Gaussian. Mỗi bước có hai pha:

- **Prediction**: đẩy ước lượng cũ theo model chuyển động. Uncertainty tăng thêm $Q$ (nhiễu của model).
- **Correction** (update): trộn prediction với measurement mới. Uncertainty giảm.

Với một chiều, $A = H = 1$, các công thức trong slide thu lại thành:

$$
a^- = \hat{a}_{\text{cũ}} + C, \qquad P^- = P_{\text{cũ}} + Q
$$

$$
K = \frac{P^-}{P^- + R}, \qquad \hat{a} = a^- + K(x - a^-), \qquad P = (1 - K)P^-
$$

Ở đây $x$ là measurement (slide dùng $x$ cho measurement và $a$ cho state), $R$ là variance của nhiễu đo, $K$ là **Kalman gain**.

> [!key] Kalman gain là "tin ai hơn"
> $K$ gần 1 khi prediction mơ hồ ($P^-$ lớn) hoặc phép đo rất chuẩn ($R$ nhỏ): kết quả bám theo measurement. $K$ gần 0 khi ngược lại: kết quả bám theo prediction. Posterior luôn hẹp hơn cả hai, vì hai nguồn thông tin cộng lại.

Đây là Bayes rule cho Gaussian: prediction là prior, measurement là likelihood, tích của hai Gaussian là một Gaussian mới, chính là posterior. Kéo thử hai đỉnh dưới đây:

![Ghép prediction với measurement](figures/fusion.fig)

# Particle filter: weight và resampling

Khi chuyển động hay phép đo không Gaussian (vật bị che, nhiều vật giống nhau), Kalman không còn đúng. **Particle filter** thay đường Gaussian bằng $N$ mẫu (**particle**), mỗi mẫu là một giả thuyết vị trí kèm một **weight**:

1. **Predict**: dời mỗi particle theo model chuyển động, cộng thêm nhiễu ngẫu nhiên.
2. **Weight**: $w_i \propto p(z \mid x_i)$, particle nào khớp measurement thì nặng.
3. **Normalize**: chia mỗi weight cho tổng để tổng bằng 1.
4. **Estimate**: vị trí ước lượng là trung bình có trọng số $\sum_i w_i x_i$.
5. **Resample**: bốc lại $N$ particle theo weight; particle nặng được nhân bản, particle nhẹ biến mất.

## Tính tay một vòng

Bốn particle ở vị trí $2, 5, 6, 9$ có weight chưa chuẩn hoá $1, 4, 3, 2$.

1. Tổng 10, nên weight là $0.1, 0.4, 0.3, 0.2$.
2. Estimate: $0.1 \cdot 2 + 0.4 \cdot 5 + 0.3 \cdot 6 + 0.2 \cdot 9 = 0.2 + 2 + 1.8 + 1.8 = 5.8$.
3. Cumulative sum of weight (CSW): $0.1, 0.5, 0.8, 1.0$.
4. Resample kiểu systematic: bốn điểm cách đều $u = 0.15, 0.40, 0.65, 0.90$. Mỗi $u$ chọn particle đầu tiên có CSW $\geq u$: được $x_2, x_2, x_3, x_4$.

![Resampling trên đoạn cumulative weight](figures/cv03-resample.svg)

Sau resample, mọi weight đặt lại bằng $1/N$ và vòng sau bắt đầu.

# Ví dụ tính tay đầy đủ

> [!ex] Đề
> Một quả bóng chạy trên đường ngang, mỗi khung hình tiến thêm khoảng 2 pixel. Ở khung trước, Kalman filter ước lượng vị trí $\hat{a} = 8$ với $P = 3$. Nhiễu model $Q = 1$, nhiễu đo $R = 1$. Khung này detector đo được $x = 12$. Tính prediction, Kalman gain, ước lượng mới và uncertainty mới. Detector có đáng tin hơn prediction không?

## Lời giải

1. **Prediction**: $a^- = 8 + 2 = 10$, $P^- = 3 + 1 = 4$.
2. **Kalman gain**: $K = \frac{4}{4 + 1} = 0.8$.
3. **Innovation** (measurement trừ prediction): $12 - 10 = 2$.
4. **Ước lượng mới**: $\hat{a} = 10 + 0.8 \cdot 2 = 11.6$.
5. **Uncertainty mới**: $P = (1 - 0.8) \cdot 4 = 0.8$.

$K = 0.8 > 0.5$ nên kết quả nghiêng về measurement: prediction có variance 4, lớn gấp bốn lần variance của phép đo. Uncertainty giảm từ 4 xuống 0.8, nhỏ hơn cả $R = 1$, vì ta có hai nguồn thông tin chứ không phải một. Bấm "Về ví dụ trong bài" ở hình trên để xem đúng các số này.

# Năm câu tự kiểm tra

Câu hỏi viết bằng tiếng Anh như đề thi. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu thì sang bài 0.4.

1. A grey patch has pixel values $1, 3, 3, 5, 8$. Compute the mean, the variance (divide by $N$) and the standard deviation.
2. Two normalized histograms are $h_1 = [0.2, 0.5, 0.3]$ and $h_2 = [0.4, 0.4, 0.2]$. Compute the L1 distance, the histogram intersection and the chi-square distance $\frac{1}{2}\sum \frac{(h_1 - h_2)^2}{h_1 + h_2}$.
3. Data has mean $(0, 0)$ and covariance matrix with rows $(9, 0)$ and $(0, 1)$. For $P = (3, 0)$ and $Q = (0, 3)$, give the Euclidean and the Mahalanobis distance to the mean. If points beyond Mahalanobis distance 2 are outliers, which one is an outlier?
4. You fit a homography ($s = 4$) with RANSAC. About 60% of the matches are inliers. How many iterations do you need to be 99% sure of drawing at least one all-inlier sample?
5. A 1D Kalman filter predicts position $a^- = 20$ with variance $P^- = 9$. A measurement $x = 26$ arrives with variance $R = 3$. Compute the Kalman gain, the updated position and the updated variance.

> [!sol] Câu 1
> $\mu = \frac{1 + 3 + 3 + 5 + 8}{5} = 4$.
>
> Hiệu $-3, -1, -1, 1, 4$, bình phương $9, 1, 1, 1, 16$, tổng 28. $\sigma^2 = 28 / 5 = 5.6$, $\sigma \approx 2.366$.

> [!sol] Câu 2
> L1 $= 0.2 + 0.1 + 0.1 = 0.4$. Intersection $= \min(0.2, 0.4) + \min(0.5, 0.4) + \min(0.3, 0.2) = 0.2 + 0.4 + 0.2 = 0.8$.
>
> $\chi^2 = \frac{1}{2}\big(\frac{0.04}{0.6} + \frac{0.01}{0.9} + \frac{0.01}{0.5}\big) = \frac{1}{2}(0.0667 + 0.0111 + 0.02) \approx 0.049$.

> [!sol] Câu 3
> Cả hai có Euclidean distance 3. $\Sigma^{-1}$ có đường chéo $1/9$ và $1$.
>
> $d_M(P) = \sqrt{9/9} = 1$, $d_M(Q) = \sqrt{9/1} = 3$. Chỉ $Q$ là outlier.

> [!sol] Câu 4
> $w^s = 0.6^4 = 0.1296$, $1 - w^s = 0.8704$.
>
> $N = \frac{\ln 0.01}{\ln 0.8704} = \frac{-4.605}{-0.1388} \approx 33.2$, làm tròn lên thành **34** vòng.

> [!sol] Câu 5
> $K = \frac{9}{9 + 3} = 0.75$.
>
> $\hat{a} = 20 + 0.75 \cdot (26 - 20) = 24.5$, $P = (1 - 0.75) \cdot 9 = 2.25$.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Mean và variance, câu 2 So sánh hai histogram, câu 3 Mahalanobis distance, câu 4 RANSAC, câu 5 Kalman filter.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| PMF, PDF | Discrete: $P(X = k)$ cộng lại bằng 1. Continuous: diện tích dưới $p(x)$ bằng 1 |
| Normalized histogram | Đếm rồi chia tổng số pixel, là PMF của độ sáng |
| Mean, expected value | $\frac{1}{N}\sum p_j$, hay $\sum_k k\,P(k)$ |
| Variance | $\frac{1}{N}\sum (p_j - \mu)^2 = E[X^2] - \mu^2$; sample variance chia $N - 1$ |
| Skewness | $\big(\frac{1}{N}\sum (p_j - \mu)^3\big)^{1/3}$, dương là đuôi về phía sáng |
| Color moment | Mean, std, skewness mỗi channel: 9 số |
| Gaussian | $\frac{1}{\sigma\sqrt{2\pi}}e^{-(x - \mu)^2 / 2\sigma^2}$; 68, 95, 99.7% |
| Gaussian kernel $\sigma = 1$ | $[0.274, 0.452, 0.274] \approx \frac{1}{4}[1, 2, 1]$, separable |
| Covariance matrix | Symmetric, eigenvector là hướng trải rộng nhất |
| Mahalanobis distance | $\sqrt{(x - \mu)^T\Sigma^{-1}(x - \mu)}$, đơn vị là số std |
| Bayes rule | posterior $= \frac{\text{likelihood} \cdot \text{prior}}{P(B)}$ |
| Histogram intersection | $\sum \min$, similarity; distance $= 1 - \sum\min$ |
| Chi-square | $\frac{1}{2}\sum \frac{(a - b)^2}{a + b}$ |
| KL divergence | $\sum p \ln \frac{p}{q}$, không đối xứng |
| RANSAC | $N = \frac{\log(1 - p)}{\log(1 - w^s)}$, làm tròn lên |
| Kalman gain | $K = \frac{P^-}{P^- + R}$; $\hat{a} = a^- + K(x - a^-)$; $P = (1 - K)P^-$ |
| Particle filter | Predict, weight, normalize, estimate $\sum w_i x_i$, resample |

# Đọc thêm

- Arian Maleki và Tom Do, *Review of Probability Theory*, tài liệu ôn của Stanford CS229: random variable, Gaussian, covariance trong khoảng 15 trang.
- Simon Prince, *Computer Vision: Models, Learning, and Inference* (2012, có bản PDF miễn phí trên trang của tác giả), chương 2 tới 5: probability, distribution và Gaussian viết riêng cho người học vision.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), Appendix B về Bayesian modeling và chương 8 về RANSAC khi ghép ảnh.
- Sebastian Thrun, Wolfram Burgard và Dieter Fox, *Probabilistic Robotics* (2005), chương 3 (Kalman filter) và chương 4 (particle filter).
- Martin Fischler và Robert Bolles, *Random Sample Consensus* (1981): bài báo gốc của RANSAC.
- Yossi Rubner, Carlo Tomasi và Leonidas Guibas, *The Earth Mover's Distance as a Metric for Image Retrieval* (IJCV 2000): nguồn của danh sách phép đo histogram trong Week 6.

Bài tiếp theo là 0.4: machine learning cơ bản, từ classification, loss tới overfitting và cách đo một detector.
