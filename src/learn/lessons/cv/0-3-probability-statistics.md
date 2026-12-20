---
title: "CV 0.3: Probability và statistics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Histogram như một distribution, mean, variance, Gaussian, covariance, Mahalanobis distance, Bayes rule và cách gộp hai phép đo có nhiễu, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/0-3-probability-statistics-en"
---

Trong video, ta dự đoán tâm quả bóng ở pixel 10 nhưng detector lại báo pixel 12. Nếu detector thường đo rất sát, ta nên dịch vị trí dự đoán về gần 12. Nếu kết quả đo cứ nhảy qua lại dù bóng đứng yên, ta nên dịch ít hơn. **Statistics** giúp ta tóm tắt độ dao động của các phép đo. **Probability** cho biết một sai lệch như thế có dễ xảy ra hay không. Bài này đi từ độ sáng của từng pixel tới cách gộp hai nguồn thông tin để theo dõi quả bóng.

> [!key] Bài này cần gì
> Bạn chỉ cần biết vector, matrix và eigenvector ở bài 0.1. Ở **mức A**, bạn nên tự tính được bằng tay. Ở **mức B**, bạn cần hiểu và nhớ công thức. Với **mức C**, hãy đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta đếm pixel để lập histogram, rồi dùng mean và variance để mô tả độ sáng và mức độ phân tán. Gaussian giúp ta hình dung sai lệch nào thường gặp. Khi vị trí có hai tọa độ, ta dùng covariance để xem chúng thay đổi cùng nhau ra sao và Mahalanobis distance để đo độ lệch so với tâm. Cuối cùng, ta dùng Bayes rule để đánh giá một lần detector báo có mèo, rồi quay lại quả bóng để gộp prediction với measurement.

# Random variable và distribution

Một **random variable** là một con số mà trước khi đo ta chưa biết chắc, ví dụ độ sáng của một pixel chọn ngẫu nhiên trong ảnh. **Probability distribution** cho biết mỗi giá trị hay xuất hiện cỡ nào.

- **Discrete**: chỉ nhận một số giá trị rời nhau, như mức xám 0 tới 255. Distribution là bảng $P(X = k)$, gọi là **probability mass function** (PMF). Mọi $P(X = k)$ nằm trong $[0, 1]$ và cộng lại bằng 1.
- **Continuous**: nhận mọi số thực, như toạ độ của một vật. Distribution là một **probability density function** (PDF) $p(x)$. Xác suất rơi vào đoạn $[a, b]$ là diện tích dưới $p(x)$ từ $a$ tới $b$, và tổng diện tích bằng 1. Bản thân $p(x)$ có thể lớn hơn 1, nó không phải xác suất.

> [!key] Normalized histogram là một distribution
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
> Ảnh 1000×1000 có số pixel gấp 100 lần ảnh 100×100. Nếu mỗi mức xám chiếm cùng một tỉ lệ trong hai ảnh thì số đếm ở mỗi mức cũng chênh nhau 100 lần. Chia cho tổng số pixel sẽ cho hai histogram giống nhau. Khi đó histogram intersection so sánh phần tỉ lệ trùng nhau ở từng mức xám.

Color histogram chỉ đếm pixel theo màu. Nếu xoay hay dịch vật mà vẫn giữ nguyên số pixel của từng màu thì histogram không đổi. Điều này có ích khi tìm ảnh giống nhau, nhưng hai ảnh có bố cục khác hẳn vẫn có thể cùng histogram. **Color correlogram** bổ sung thông tin về vị trí. Chẳng hạn, khi đã chọn một pixel đỏ, ta xét khả năng gặp một pixel xanh cách nó một khoảng cho trước.

# Mean, variance, standard deviation

Gọi $p_j$ là độ sáng của pixel thứ $j$ trong một nhóm có $N$ pixel. Ta muốn biết các giá trị tập trung quanh mức nào và thường cách mức đó bao xa. Nếu chỉ cộng các độ lệch so với mean, phần âm và phần dương sẽ triệt tiêu nhau. Vì vậy ta bình phương từng độ lệch trước khi lấy trung bình.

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

> [!warn] Ký hiệu khác nhau
> Nếu muốn mô tả độ sáng của chính tám pixel trên, ta chia cho $N$ để tính **population variance**. Đó cũng là cách tính variance cho color moment của toàn bộ vùng ảnh. Nếu coi tám pixel là một mẫu gồm các quan sát độc lập từ cùng một distribution, ta có thể dùng **sample variance** để ước lượng variance của distribution đó.
>
> Vì ta tính mean từ chính mẫu này, tổng các độ lệch luôn bằng 0. Khi đã biết bảy độ lệch đầu, ta suy ra được độ lệch thứ tám. Chia cho $N - 1$ cho ta một **unbiased estimator**. Nghĩa là nếu lấy mẫu nhiều lần, các giá trị ước lượng sẽ có trung bình tiến tới variance thật. Với tám pixel trên, ta được $32 / 7 \approx 4.571$. Trong *Pattern Recognition and Machine Learning*, mục 1.2.4, Bishop giải thích vì sao chia cho $N$ khi ước lượng variance của Gaussian từ mẫu thường cho kết quả thấp và cách hiệu chỉnh bằng $N - 1$.

## Skewness

Hai nhóm pixel có thể có cùng mean và variance nhưng khác nhau ở phía có đuôi dài. Để giữ lại dấu của độ lệch, ta dùng lũy thừa bậc ba. Trong bộ **color moments** này, đại lượng đo **skewness** là căn bậc ba của trung bình các độ lệch lập phương. Nó thường dương khi đuôi dài về phía sáng, âm khi đuôi dài về phía tối và bằng 0 khi distribution đối xứng.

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
> Khoảng 68% giá trị nằm trong $\mu \pm \sigma$, 95% trong $\mu \pm 2\sigma$, 99.7% trong $\mu \pm 3\sigma$. Một điểm cách mean hơn $3\sigma$ là trường hợp hiếm. Ta có thể đánh dấu điểm đó là **outlier** để kiểm tra thêm.

## Gaussian kernel tính tay

Để làm mờ ảnh (**Gaussian smoothing**), ta lấy mẫu Gaussian tại các vị trí nguyên rồi chuẩn hoá cho tổng bằng 1. Với $\sigma = 1$, $\mu = 0$:

1. $\mathcal{N}(0) = \frac{1}{\sqrt{2\pi}} \approx 0.399$, $\mathcal{N}(\pm 1) = 0.399 \cdot e^{-1/2} \approx 0.242$.
2. Tổng $0.242 + 0.399 + 0.242 = 0.883$.
3. Chia cho tổng: kernel 3 tap là $[0.274, 0.452, 0.274]$.

Kernel này rất gần $\frac{1}{4}[1, 2, 1]$, chính là hàng trọng số trong Sobel ở bài 0.2. Gaussian 2D isotropic với cùng $\sigma$ theo hai trục tách được thành tích của hai Gaussian 1D (**separable**). Dùng bộ trọng số xấp xỉ vừa nêu cho cả hai trục, ta lấy outer product của một cột và một hàng để được kernel 3×3.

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

Nếu $x$ và $y$ thường cùng lớn hơn hoặc cùng nhỏ hơn mean tương ứng, hai độ lệch cùng dấu nên covariance dương. Nếu chúng thường trái dấu thì covariance âm. Covariance gần 0 cho thấy quan hệ tuyến tính yếu khi so với tích hai standard deviation. **Covariance matrix** gom variance của từng tọa độ trên đường chéo và covariance ở hai ô còn lại.

$$
\Sigma = \begin{bmatrix} \sigma_x^2 & \operatorname{cov}(x, y) \\ \operatorname{cov}(x, y) & \sigma_y^2 \end{bmatrix}
$$

$\Sigma$ luôn là symmetric matrix. Mỗi eigenvalue cho biết variance theo hướng eigenvector tương ứng. Vì vậy, muốn tìm hướng dữ liệu trải rộng nhất, ta chọn eigenvector ứng với eigenvalue lớn nhất, như ở bài 0.1. Matrix $M$ trong Harris cũng có cách sắp xếp tương tự, nhưng dùng tích của các thành phần gradient $I_x$, $I_y$ mà không trừ mean.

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

Hai điểm cùng cách tâm 2 theo Euclidean, nhưng Mahalanobis distance của B gấp đôi của A. Khi $\Sigma$ là diagonal, Mahalanobis chỉ là chia từng chiều cho standard deviation của chiều đó rồi tính Euclidean.

> [!ex] Khi Σ không diagonal
> Lấy $\Sigma = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$ (matrix của bài 0.1, eigenvalue 3 theo hướng $(1, 1)$ và 1 theo hướng $(1, -1)$). $\Sigma^{-1} = \frac{1}{3}\begin{bmatrix} 2 & -1 \\ -1 & 2 \end{bmatrix}$.
>
> Điểm $(1, 1)$: $\frac{1}{3}(2 - 1 - 1 + 2) = \frac{2}{3}$, $d_M \approx 0.816$. Điểm $(1, -1)$: $\frac{1}{3}(2 + 1 + 1 + 2) = 2$, $d_M \approx 1.414$. Cùng Euclidean $\sqrt{2}$, nhưng điểm theo hướng dữ liệu trải rộng thì gần hơn.

# Conditional probability và Bayes rule

Giả sử ta biết $B$ đã xảy ra. Lúc này ta chỉ xét những trường hợp có $B$. Trong số đó, tỉ lệ trường hợp có cả $A$ là bao nhiêu? Đó là **conditional probability** $P(A \mid B)$. Khi $P(B)$ dương, ta lấy xác suất cả hai cùng xảy ra, ký hiệu là $P(A, B)$, chia cho xác suất của $B$.

$$
P(A \mid B) = \frac{P(A, B)}{P(B)}
$$

$A$ và $B$ **independent** khi biết $B$ không đổi gì về $A$: $P(A \mid B) = P(A)$, tương đương $P(A, B) = P(A)P(B)$.

Ta có thể biết xác suất detector báo khi ảnh có vật. Khi dùng detector, ta thường muốn suy ra theo chiều ngược lại. Nếu detector vừa báo, xác suất ảnh có vật là bao nhiêu? Muốn đổi chiều điều kiện, ta viết xác suất cả hai cùng xảy ra thành tích của $P(B \mid A)$ và $P(A)$. Thay vào tử số ở trên, ta được **Bayes rule**.

$$
P(A \mid B) = \frac{P(B \mid A) \, P(A)}{P(B)}
$$

Tên từng phần: $P(A)$ là **prior** (tin gì trước khi nhìn), $P(B \mid A)$ là **likelihood** (nếu $A$ đúng thì thấy $B$ dễ cỡ nào), $P(A \mid B)$ là **posterior** (tin gì sau khi nhìn).

## Ví dụ: detector báo có mèo

1% ảnh có mèo. Detector báo đúng 90% ảnh có mèo (**true positive rate**), và báo nhầm 5% ảnh không có mèo (**false positive rate**). Gọi sự kiện có mèo là **cat** và sự kiện detector báo có mèo là **alarm**. Khi detector báo, xác suất ảnh thật sự có mèo là bao nhiêu?

![Cây tần suất cho Bayes rule](figures/cv03-bayes.svg)

1. $P(\text{alarm}) = 0.9 \cdot 0.01 + 0.05 \cdot 0.99 = 0.009 + 0.0495 = 0.0585$.
2. $P(\text{cat} \mid \text{alarm}) = \frac{0.009}{0.0585} \approx 0.154$.

Chỉ khoảng 15%. Mèo hiếm (prior nhỏ) nên phần lớn lần báo là báo nhầm. Đây là lý do detection luôn phải xét cả precision chứ không chỉ "bắt được bao nhiêu" (bài 0.4).

> [!tip] Cách không nhầm
> Đổi xác suất thành số đếm, như cây ở trên: 10 000 ảnh, 100 có mèo, 90 bị báo; 9 900 không mèo, 495 bị báo. Posterior là 90 trên tổng 585 lần báo.

# Gộp hai phép đo có nhiễu

Quay lại quả bóng ở đầu bài. Từ vị trí ở khung hình trước và chuyển động của bóng, ta dự đoán vị trí hiện tại là $a$ với variance $P$. Ở khung hình này, detector đo được vị trí $x$ với variance $R$. Giả sử sai số của hai nguồn độc lập, đều theo Gaussian với mean bằng 0 và variance dương.

Từ $a$, ta dịch một phần $K$ quãng đường về phía $x$. Đây là cách lấy **weighted average** của prediction và measurement. Để variance của kết quả nhỏ nhất, ta cho nguồn ít dao động hơn trọng số lớn hơn. Với hai nguồn như trên, trọng số, vị trí và variance sau khi gộp là

$$
K = \frac{P}{P + R}, \qquad \hat{a} = a + K(x - a), \qquad P_{\text{new}} = (1 - K)P
$$

$K$ là trọng số dành cho phép đo mới, $x - a$ là phần chênh giữa hai nguồn (gọi là **innovation**).

> [!key] K là "tin ai hơn"
> Khi $P$ lớn hơn nhiều so với $R$, prediction kém chắc chắn hơn measurement nên $K$ gần 1. Kết quả nằm gần $x$. Khi $R$ lớn hơn nhiều so với $P$, $K$ gần 0 và kết quả ở gần $a$. Vì hai sai số độc lập, variance sau khi gộp nhỏ hơn cả $P$ lẫn $R$.

Ta cũng có thể nhìn phép gộp này qua Bayes rule. Gaussian của prediction là prior. Với mỗi vị trí có thể có của bóng, likelihood cho biết phép đo vừa nhận được phù hợp với vị trí đó đến đâu. Nhân prior với likelihood rồi normalize để tổng diện tích bằng 1, ta được posterior cũng là một Gaussian. Trong hình, kéo đỉnh của measurement lên cao để giảm variance và quan sát xem đỉnh của posterior dịch về phía nào.

![Ghép prediction với measurement](figures/fusion.fig)

Trong **Kalman filter** ở bài 7, phép gộp này là bước **update** khi ta theo dõi vị trí theo một chiều. Mỗi khung hình bắt đầu bằng bước **prediction**. Ta dùng vị trí vừa cập nhật ở khung trước và chuyển động dự kiến để dự đoán vị trí mới. Vì bóng có thể đi xa hơn hoặc gần hơn dự kiến, ta cộng variance $Q$ của process noise vào variance cũ. Ký hiệu $a^-$ và $P^-$ là vị trí và variance ngay trước khi dùng measurement mới.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A ball rolls along a horizontal line, moving about 2 pixels per frame. In the previous frame, the position estimate was $\hat{a} = 8$ with variance $P = 3$. The motion model adds noise with variance $Q = 1$ at each step. The detector's measurement noise has variance $R = 1$. In the current frame, the detector reports $x = 12$.
>
> (a) Predict the current position and variance. Move the ball forward by 2 pixels and add $Q$ to the variance to account for uncertainty in the motion.
>
> (b) Compute the weight $K$ and the innovation. Use them to find the updated position and variance.
>
> (c) Which carries more weight, the prediction or the detector reading? Explain why.

## Lời giải

1. **Prediction**: $a^- = 8 + 2 = 10$, $P^- = 3 + 1 = 4$.
2. **Trọng số**: $K = \frac{4}{4 + 1} = 0.8$.
3. **Innovation** (measurement trừ prediction): $12 - 10 = 2$.
4. **Ước lượng mới**: $\hat{a} = 10 + 0.8 \cdot 2 = 11.6$.
5. **Uncertainty mới**: $P = (1 - 0.8) \cdot 4 = 0.8$.

$K = 0.8 > 0.5$ nên kết quả nghiêng về measurement: prediction có variance 4, lớn gấp bốn lần variance của phép đo. Uncertainty giảm từ 4 xuống 0.8, nhỏ hơn cả $R = 1$, vì ta có hai nguồn thông tin chứ không phải một. Bấm "Về ví dụ trong bài" ở hình trên để xem đúng các số này.

> [!warn] Hay sai
> - Dùng variance của khung trước để tính $K$. Phải cộng $Q$ trước, nên variance của prediction là $P^- = 4$.
> - Lấy prediction trừ measurement. Ở đây detector báo vị trí lớn hơn prediction nên innovation phải dương. Vị trí sau update phải nằm giữa 10 và 12, gần 12 hơn.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải. Nếu làm đúng 4 trên 5 câu, bạn có thể chuyển sang bài 0.4 sau khi xem lại chỗ còn vướng.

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
| Skewness (color moment) | $\big(\frac{1}{N}\sum (p_j - \mu)^3\big)^{1/3}$, dương là đuôi về phía sáng |
| Gaussian | $\frac{1}{\sigma\sqrt{2\pi}}e^{-(x - \mu)^2 / 2\sigma^2}$; 68, 95, 99.7% |
| Gaussian kernel $\sigma = 1$ | $[0.274, 0.452, 0.274] \approx \frac{1}{4}[1, 2, 1]$, separable |
| Covariance matrix | Symmetric. Eigenvector ứng với eigenvalue lớn nhất chỉ hướng có variance lớn nhất |
| Mahalanobis distance | $\sqrt{(x - \mu)^T\Sigma^{-1}(x - \mu)}$, đơn vị là số std |
| Bayes rule | posterior $= \frac{\text{likelihood} \cdot \text{prior}}{P(B)}$ |
| Gộp hai phép đo | $K = \frac{P}{P + R}$; $\hat{a} = a + K(x - a)$; $P_{\text{new}} = (1 - K)P$ |

# Đọc thêm

- Arian Maleki và Tom Do, *Review of Probability Theory*, tài liệu ôn của Stanford CS229: random variable, Gaussian, covariance trong khoảng 15 trang.
- Simon Prince, *Computer Vision: Models, Learning, and Inference* (2012, có bản PDF miễn phí trên trang của tác giả), chương 2 tới 5: probability, distribution và Gaussian viết riêng cho người học vision.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), Appendix B về Bayesian modeling.
- Sebastian Thrun, Wolfram Burgard và Dieter Fox, *Probabilistic Robotics* (2005), chương 3: gộp các phép đo có nhiễu theo thời gian.
