---
title: "CV 5: Similarity measures"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Similarity measures"
summary: "Bài này so sánh histogram bằng Minkowski, WMV, các test statistic, divergence, intersection, quadratic form và EMD, rồi dùng Mahalanobis cho feature vector và Hausdorff, Gromov-Hausdorff cho hình dạng."
lang: "vi"
translation: "cv/5-similarity-measures-en"
---

Bạn tải ảnh một chiếc áo lên trang của cửa hàng để tìm chiếc áo có màu gần nhất. Ở ảnh B, ba pixel tối chuyển sang xám. Ở ảnh C, chỉ hai pixel đổi màu, nhưng từ tối sang hẳn trắng. Nếu đếm số pixel đổi màu thì C thắng. Nếu tính cả mức đổi thì B có thể thắng. Bài này đi từ cách so hai histogram đến cách so hai feature vector và hai tập điểm trên contour.

> [!key] Bài này cần gì
> Bài [0.1](/learn/cv/0-1-vectors-matrices) về vector, matrix và dot product, bài [0.3](/learn/cv/0-3-probability-statistics) về mean, variance, covariance và probability. Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc qua.

> [!tip] Lộ trình
> Bắt đầu với Minkowski và WMV. Sau đó so từng bin, so phần cộng dồn, rồi tính chi phí dùng nhầm distribution. Đến ground distance, ta cho phép chuyển mass giữa các bin. Cuối cùng là Mahalanobis, Hausdorff và Gromov-Hausdorff. Sau thẻ ghi nhớ có hai phần mở rộng về cách tính nhanh EMD trên một trục và cách lấy căn để có metric.

# Similarity, distance và metric

Một **feature** là một con số ta chọn để mô tả ảnh. Gom nhiều số lại thành **feature vector**. Ở đây ta chia độ sáng thành ba **bin**, lấy tâm $x_i=0,1,2$ tương ứng với tối, xám, trắng. **Histogram** ghi số pixel trong từng bin. Chia từng số cho tổng số pixel để được **normalized histogram**. Khi đó $f(i;I)$ trong slide là phần pixel của ảnh $I$ rơi vào bin $i$. Ta gọi phần này là **mass** của bin.

![Ba ảnh đều có 10 pixel. Từ A sang B, ba pixel đi một bước. Từ A sang C, hai pixel đi hai bước.](figures/cv15a-histograms.svg)

| Ảnh | Pixel count | Normalized histogram |
|---|---|---|
| A | $(5,3,2)$ | $(0.5,0.3,0.2)$ |
| B | $(2,6,2)$ | $(0.2,0.6,0.2)$ |
| C | $(3,3,4)$ | $(0.3,0.3,0.4)$ |

Dùng cùng cách chia bin cho cả ba ảnh. Từ đây $P=(p_i)$ và $Q=(q_i)$ là hai histogram đã normalize, trừ khi nói rõ dùng count. Ta tính với A và B trước, rồi so với A và C. Histogram không lưu vị trí pixel. Đảo chỗ mọi pixel vẫn cho cùng histogram, nên chỉ nhìn bảng ta không biết chính xác pixel nào đã đổi.

**Similarity** càng lớn thì càng giống. **Dissimilarity** càng nhỏ thì càng giống. Nhiều tài liệu gọi chung các dissimilarity là distance. Từ **metric** có nghĩa chặt hơn.

> [!def] Metric
> Với mọi $X,Y,Z$ trong tập đang xét, bốn điều sau phải cùng đúng.
> 1. Non-negativity. $d(X,Y)\ge 0$.
> 2. Identity of indiscernibles. $d(X,Y)=0\iff X=Y$.
> 3. Symmetry. $d(X,Y)=d(Y,X)$.
> 4. Triangle inequality. $d(X,Z)\le d(X,Y)+d(Y,Z)$.

Ví dụ trên một trục, đi từ 0 đến 2 qua 1 mất $1+1=2$. Nếu bình phương từng distance thì đi thẳng tốn $4$, qua 1 chỉ tốn $2$. Squared Euclidean distance vi phạm triangle inequality. Cũng cần nói rõ đang so cái gì. Một metric trên histogram vẫn có thể cho 0 với hai ảnh khác nhau.

# Minkowski distance (mức A)

Trừ hai vector từng tọa độ. Nếu cộng thẳng các hiệu thì với histogram đã normalize, tổng luôn bằng $1-1=0$. Lấy absolute value trước khi cộng sẽ tránh triệt tiêu. Muốn những chỗ lệch nhiều có tiếng nói lớn hơn, ta nâng từng độ lệch lên lũy thừa $p$, cộng lại rồi lấy căn bậc $p$ để về đơn vị ban đầu.

$$
D_p(I,J)=\left(\sum_i |f(i;I)-f(i;J)|^p\right)^{1/p}
$$

Với $1\le p<\infty$ đây là metric. Khi $p$ tăng, hạng lớn nhất chi phối. Nếu độ lệch lớn nhất là $m$ và có $n$ tọa độ thì $m\le D_p\le n^{1/p}m$. Hai đầu cùng tiến tới $m$, nên $L_\infty$ lấy đúng số lớn nhất và cũng là metric.

![Từ gốc tới điểm (3,4), L₁ cộng hai cạnh, L₂ đo đường thẳng, L∞ đếm bước khi được đi chéo một ô.](figures/cv15b-minkowski.svg)

> [!ex] Tính tay
> Hiệu A trừ B là $(0.3,-0.3,0)$.
> - $L_1$ (Manhattan, city block) $=0.3+0.3=0.6$.
> - $L_2$ (Euclidean) $=\sqrt{0.09+0.09}\approx0.4243$.
> - $L_\infty$ (Chebyshev) $=\max(0.3,0.3,0)=0.3$.
>
> Với A và C, hiệu là $(0.2,0,-0.2)$. Ba số lần lượt là $0.4$, $\sqrt{0.08}\approx0.2828$ và $0.2$. Cả ba chọn C. Với $L_1$, mỗi phần mass rời bin này xuất hiện lại ở bin khác nên bị đếm hai lần.

> [!warn] Ký hiệu trong slide
> Bản trích xuất có chỗ mất dấu absolute value. Viết $|a-b|^p$ thay cho $(a-b)^p$. Các tên chuẩn là Euclidean, Cramér-von Mises, Kullback-Leibler và Hausdorff. Slide có chỗ ghi Euclidian, Kramer/von Mises, Kullback-Liebler và Hausdoff.

# Weighted-Mean-Variance (WMV, mức A)

Nếu chỉ quan tâm ảnh sáng cỡ nào và các mức sáng trải rộng ra sao, ta có thể giữ lại hai số. Với một feature $r$, chẳng hạn độ sáng, lấy mean và standard deviation của **giá trị feature**. Chiều cao cột đóng vai trò weight. Mỗi pixel trong bin được coi như nằm ở tâm $x_i$.

$$
\mu_r(I)=\sum_i x_i p_i,\qquad
\sigma_r(I)=\sqrt{\sum_i x_i^2 p_i-\mu_r(I)^2}
$$

Giả sử trên cả kho ảnh, mean thường dao động nhiều còn standard deviation ít đổi. Khi ấy, cùng lệch $0.1$, số thứ hai đáng chú ý hơn. Tính trước $\sigma(\mu_r)$ trên danh sách mean của các ảnh và $\sigma(\sigma_r)$ trên danh sách standard deviation. Chia từng độ lệch cho mức dao động tương ứng, rồi cộng như $L_1$.

$$
D^r(I,J)=
\frac{|\mu_r(I)-\mu_r(J)|}{\sigma(\mu_r)}
+\frac{|\sigma_r(I)-\sigma_r(J)|}{\sigma(\sigma_r)}
$$

> [!warn] Variance trong tên WMV
> Slide dùng $\sigma_r$, tức standard deviation, dù tên có chữ variance. Thay $\sigma_r$ bằng $\sigma_r^2$ sẽ ra score khác. Hai mẫu số là scale cố định từ tập tham chiếu. Nếu một scale bằng 0, bỏ thành phần hằng đó hoặc quy định scale dương trước khi so.

> [!ex] Tính tay
> A có $\mu=0.3+2\cdot0.2=0.7$ và $\sigma^2=0.3+4\cdot0.2-0.7^2=0.61$.
> B có $\mu=0.6+2\cdot0.2=1$ và $\sigma^2=0.6+4\cdot0.2-1=0.4$.
> Giả sử hai scale đã cho là $0.2$ và $0.1$. Khi đó
>
> $$
> D^r(A,B)=\frac{0.3}{0.2}+
> \frac{\sqrt{0.61}-\sqrt{0.4}}{0.1}\approx2.9857.
> $$
>
> Với C, $\mu=1.1$, $\sigma^2=1.9-1.21=0.69$. Vậy $D^r(A,C)=2+10(\sqrt{0.69}-\sqrt{0.61})\approx2.4964$.

![Hai histogram trên các bin 0 đến 3 không có cột dương nào chung nhưng đều có mean 1.5 và variance 0.75.](figures/cv15c-moments.svg)

WMV là metric trên cặp $(\mu,\sigma)$ với scale dương cố định. Trên histogram nói chung, hai số tóm tắt có thể trùng hệt dù hai histogram khác nhau. Hình trên cho một ví dụ, câu tự kiểm tra số 2 sẽ tính lại.

# Nonparametric test statistics (mức A)

Ta muốn dùng cả histogram mà không giả định độ sáng phải theo Gaussian hay một họ distribution cụ thể. Đó là ý của **nonparametric** ở đây. Ta dùng các đại lượng dưới đây để xếp hạng ảnh. Muốn suy ra p-value của một test còn cần cỡ mẫu và các giả thiết của test.

## Chi-square

Lệch $0.1$ ở một bin vốn ít pixel đáng chú ý hơn lệch $0.1$ ở bin chứa gần hết ảnh. Lấy mức chung của mỗi bin làm mốc, bình phương độ lệch rồi chia cho mốc đó. Slide dùng $\hat f(i)=m_i=(p_i+q_i)/2$.

$$
D_{\chi^2}(P,Q)=\sum_{i:m_i>0}\frac{(p_i-m_i)^2}{m_i}
=\frac12\sum_{i:p_i+q_i>0}\frac{(p_i-q_i)^2}{p_i+q_i}
$$

Vì $p_i-m_i=(p_i-q_i)/2$ nên hai vế bằng nhau. Công thức bên phải cho thấy ngay symmetry. Bin trống ở cả hai bên đóng góp 0.

> [!ex] Tính tay
> Với A và B, $M=(0.35,0.45,0.2)$. Hai độ lệch đầu là $0.15$ và $-0.15$. Bin cuối trùng nhau.
>
> $$
> D_{\chi^2}=\frac{0.0225}{0.35}+\frac{0.0225}{0.45}
> \approx0.06429+0.05=0.11429.
> $$

> [!warn] Hệ số trong slide
> Nếu cộng cả $(p_i-m_i)^2/m_i$ và $(q_i-m_i)^2/m_i$, kết quả gấp đôi slide. Bản Pearson lấy $q_i$ làm mốc thay cho $m_i$, cho công thức $\sum_i(p_i-q_i)^2/q_i$ khi mọi $q_i>0$, thường mất symmetry. Bản slide có symmetry nhưng vẫn vi phạm triangle inequality, như bảng cuối phần so sánh sẽ cho thấy.

## Kolmogorov-Smirnov (KS) và Cramér-von Mises (CvM)

Đặt một threshold sau bin $i$. Phần ảnh có độ sáng không vượt quá threshold là tổng các cột từ đầu tới $i$. Làm cho mọi $i$, ta có **cumulative distribution function** (CDF), $F_P(i)=\sum_{j\le i}p_j$. Cột cuối luôn bằng 1. Gọi $g_i=F_P(i)-F_Q(i)$.

![Đường liền là CDF của A. Khoảng hở với B cao 0.3 ở một khoảng. Với C, khoảng hở cao 0.2 kéo dài qua hai khoảng.](figures/cv15d-cdf.svg)

KS tìm threshold tách hai ảnh rõ nhất. CvM tính cả những chỗ lệch nhỏ kéo dài qua nhiều threshold bằng cách cộng bình phương các khoảng hở.

$$
D_{KS}=\max_i |g_i|,\qquad D_{CvM}=\sum_i g_i^2
$$

> [!ex] Tính tay
> $F_A=(0.5,0.8,1)$, $F_B=(0.2,0.8,1)$, $F_C=(0.3,0.6,1)$.
>
> A và B có $g=(0.3,0,0)$, nên KS bằng $0.3$, CvM bằng $0.3^2=0.09$.
> A và C có $g=(0.2,0.2,0)$, nên KS bằng $0.2$, CvM bằng $2\cdot0.2^2=0.08$.

KS là $L_\infty$ trên CDF. Lấy hiệu hai giá trị liên tiếp khôi phục được từng bin, nên KS là metric trên histogram có thứ tự cố định. CvM ở đây là squared $L_2$ trên CDF nên không phải metric, nhưng $\sqrt{D_{CvM}}$ là metric. Đừng tự xếp các màu đỏ, xanh lá, xanh dương thành một hàng nếu thứ tự đó không có ý nghĩa.

> [!warn] CvM trong bài này
> Công thức KS và CvM không hiện trong bản trích xuất. Bài dùng công thức (8) và (9) của [Rubner và cộng sự (2001)](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf). Mỗi bin có weight bằng 1. Trong two-sample test có thể gặp dạng tích phân $\int(F_P-F_Q)^2\,dH$ với $H$ là pooled CDF, kèm hệ số theo cỡ mẫu. Hai cách cho số khác nhau.

# Information-theory divergences (mức A)

## Kullback-Leibler divergence (KL)

Giả sử pixel thật rơi vào bin $i$ với probability $p_i$, còn model dự đoán $q_i$. Trong coding lý tưởng, một biến cố càng hiếm càng cần mã dài. Với log cơ số 2, độ dài lý tưởng là $-\log_2 q_i$ bit. Dùng đúng $P$ thì chỉ cần $-\log_2 p_i$. Lấy hiệu rồi tính trung bình theo **distribution thật** $P$ cho ta chi phí tăng thêm. Đó là KL. Bài dùng natural log $\ln$, nên đơn vị là **nat**.

$$
D_{KL}(P\Vert Q)=\sum_{i:p_i>0}p_i\ln\frac{p_i}{q_i}
$$

Bin có $p_i=0$ đóng góp 0, kể cả khi $q_i=0$. Nếu $p_i>0$ mà $q_i=0$ thì KL bằng $+\infty$. Model đã coi một biến cố có thật là bất khả thi. Một hạng có thể âm nhưng cả tổng không âm. Thật vậy, $-\ln t\ge1-t$ cho $t>0$, nên mỗi hạng với $p_i>0$ ít nhất bằng $p_i-q_i$. Tổng trên các bin đó ít nhất bằng 0.

> [!ex] Tính tay cả hai chiều
> Bin cuối có tỉ số 1 nên $\ln 1=0$.
>
> $$
> \begin{aligned}
> D_{KL}(A\Vert B)&=0.5\ln(5/2)+0.3\ln(1/2)\\
> &\approx0.2502,\\
> D_{KL}(B\Vert A)&=0.2\ln(2/5)+0.6\ln 2\\
> &\approx0.2326.
> \end{aligned}
> $$
>
> Đảo thứ tự làm đổi kết quả. KL thiếu symmetry nên không phải metric.

## Jeffrey divergence (JD)

Có thể so cả hai ảnh với một model chung. Dùng lại $M=(P+Q)/2$ của chi-square. Bin nào có mass ở ít nhất một bên thì $m_i>0$. Nhờ vậy không có hạng dương nào phải chia cho 0.

$$
JD(P,Q)=D_{KL}(P\Vert M)+D_{KL}(Q\Vert M)
$$

> [!ex] Tính tay
> Lấy $M=(0.35,0.45,0.2)$.
>
> $$
> \begin{aligned}
> D_{KL}(A\Vert M)&=0.5\ln(10/7)+0.3\ln(2/3)\\
> &\approx0.05670,\\
> D_{KL}(B\Vert M)&=0.2\ln(4/7)+0.6\ln(4/3)\\
> &\approx0.06069.
> \end{aligned}
> $$
>
> Cộng trước khi làm tròn được $JD\approx0.11738$.

> [!warn] Jeffrey và Jeffreys
> Bản trích xuất chỉ còn nhận xét JD ổn định hơn KL. Công thức trên theo [Rubner và cộng sự](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf), bằng **hai lần** Jensen-Shannon divergence với hai weight bằng nhau, $JS=JD/2$.
>
> Trong information theory, **Jeffreys divergence** thường là $J(P,Q)=D_{KL}(P\Vert Q)+D_{KL}(Q\Vert P)$. Với A và B, $J\approx0.48283$. Nếu có bin dương chỉ ở một bên thì $J$ vô hạn, còn $JD$ vẫn hữu hạn. Cả hai có symmetry và đều có thể vi phạm triangle inequality. Khi làm bài hãy ghi rõ mẫu số là $m_i$ hay là bin của ảnh kia.

# Histogram intersection (mức A)

Một ảnh mẫu chỉ có chiếc áo. Ảnh chụp cả người có thêm màu của quần và nền. Ta muốn biết ảnh lớn chứa được bao nhiêu phần của mẫu. Trong mỗi bin, số pixel ghép được tối đa là chiều cao của cột thấp hơn. Cộng phần chung trên mọi bin cho **histogram intersection**.

$$
S_\cap(P,Q)=\sum_i\min(p_i,q_i)
$$

![Giữ phần chung của từng cặp cột. Các phần 0.2, 0.3 và 0.2 cộng lại bằng 0.7.](figures/cv15e-intersection.svg)

> [!ex] Tính tay
> $S_\cap(A,B)=0.2+0.3+0.2=0.7$. Với A và C, $S_\cap=0.3+0.3+0.2=0.8$. Đây là similarity nên **chọn C**, số lớn hơn.
>
> Với raw count của ảnh $P=(4,1,5)$ và mẫu $Q=(2,1,0)$, phần chung là $2+1+0=3$. Chia cho tổng của mẫu được $3/3=1$. Đảo vai thì chỉ được $3/10=0.3$. Đây là partial match. Mọi màu của mẫu đều có đủ, dù chưa biết chúng nằm ở đâu.

Vì $2\min(a,b)=a+b-|a-b|$, khi hai tổng đều bằng 1 ta có

$$
D_\cap=1-S_\cap=\tfrac12\|P-Q\|_1.
$$

Đây là metric, còn similarity gốc và cách chia theo mẫu thì không. Với A và B, $1-0.7=0.3$ đúng bằng $0.6/2$.

> [!warn] Ground distance trong slide
> Slide đặt intersection trong nhóm ground distance. **Ground distance** là chi phí chuyển một đơn vị mass từ tâm bin này tới tâm bin kia. Intersection chỉ ghép cùng bin. Với histogram đã normalize, $1-S_\cap$ tương ứng với chi phí 0 nếu cùng bin, 1 nếu khác bin, dù gần hay xa. Với count, dạng dissimilarity theo mẫu là $1-S_\cap/\sum_i q_i$ khi mẫu khác rỗng.

# Quadratic-form distance (QF, mức A)

Nếu một bin mất mass còn bin bên cạnh tăng đúng bấy nhiêu, có thể ảnh chỉ hơi sáng hơn. Ta muốn hai thay đổi ngược dấu này bù bớt cho nhau. Cho mỗi cặp bin một **similarity** $a_{ij}$. Tập hợp các số đó thành matrix $A$ trong slide. Để khỏi lẫn với ảnh A, bài gọi matrix này là $K$.

Đặt $\delta=f_I-f_J$ là column vector. Squared Euclidean distance là $\delta^\top\delta$. Chèn $K$ vào giữa để có thêm các tích chéo $a_{ij}\delta_i\delta_j$. Lấy căn để trở lại đơn vị của vector.

$$
D_{QF}=\sqrt{\delta^\top K\delta},\qquad
K=\begin{bmatrix}1&0.6&0\\0.6&1&0.6\\0&0.6&1\end{bmatrix}
$$

![Similarity giữa hai bin kề nhau là 0.6, giữa hai đầu là 0. Vì thế QF giảm nhiều hơn khi mass chuyển sang bin kế bên.](figures/cv15f-quadratic.svg)

> [!ex] Tính tay
> A và B cho $\delta=(0.3,-0.3,0)^\top$. Nhân theo hàng được $K\delta=(0.12,-0.12,-0.18)^\top$. Lấy dot product với $\delta$ được $0.036+0.036=0.072$. Vậy $D_{QF}=\sqrt{0.072}\approx0.2683$.
>
> A và C cho $\delta=(0.2,0,-0.2)^\top$ và $K\delta=\delta$. Vậy $D_{QF}=\sqrt{0.08}\approx0.2828$. Lần đầu **B thắng**. Nếu $K$ là identity matrix thì lại ra $L_2$.

> [!warn] Điều kiện “positive matrix” và dấu căn
> Ký hiệu $A\ge0$ trên slide cần hiểu là symmetric positive semidefinite, tức $v^\top A v\ge0$ với mọi $v$. Chỉ kiểm tra từng phần tử không âm là chưa đủ. Ví dụ với hai hàng $(1,2)$ và $(2,1)$, vector $(1,-1)^\top$ cho kết quả $-2$ dưới căn.
>
> Nếu giá trị đó dương với mọi $v\ne0$ thì matrix là positive definite. Với matrix như vậy cố định, dạng có căn là metric vì tương đương $L_2$ sau một phép đổi tọa độ khả nghịch. $K$ ở trên có ba eigenvalue xấp xỉ $0.1515,1,1.8485$, đều dương. Matrix suy biến có thể cho 0 với hai vector khác nhau. Nếu thiếu dấu căn trong bản trích xuất, $\delta^\top K\delta$ là **bình phương** distance.

# Earth Mover's Distance (EMD, mức A)

QF cho các bin ảnh hưởng lẫn nhau nhưng không nói chính xác bao nhiêu mass đi đâu. Hãy coi mỗi cột của $P$ là một đống đất và mỗi cột của $Q$ là một hố cần lấp. Chuyển 3 đơn vị đất đi 2 bước tốn $3\cdot2=6$ đơn vị **work**. EMD tìm cách lấp được nhiều nhất với tổng work nhỏ nhất, rồi tính work trên mỗi đơn vị đất đã chuyển.

## Linear program và bốn constraint

Không cần hai bên có cùng số bin. Một **signature** liệt kê các cluster bằng vị trí và weight. Trong mục này $p_i,q_j$ chỉ **vị trí**, còn $w_{p_i},w_{q_j}$ mới là mass. Cho $P=\{(p_i,w_{p_i})\}_{i=1}^m$ và $Q=\{(q_j,w_{q_j})\}_{j=1}^n$. Giả sử mỗi bên có tổng mass dương.

Biết trước ground distance $d_{ij}=\operatorname{dist}(p_i,q_j)$. Ẩn $f_{ij}$ là lượng đất đi từ $p_i$ tới $q_j$. Gom chúng thành flow matrix $F$, hàng là nguồn, cột là đích. Mỗi chuyến tốn $f_{ij}d_{ij}$ nên objective là

$$
\min_F W(F)=\min_F\sum_{i=1}^m\sum_{j=1}^n f_{ij}d_{ij}.
$$

1. **Non-negativity.** $f_{ij}\ge0$ cho mọi $i,j$. Chỉ gửi từ $P$ sang $Q$.
2. **Supply.** $\sum_{j=1}^n f_{ij}\le w_{p_i}$ cho từng $i$. Mỗi hàng gửi tối đa bằng lượng đang có.
3. **Demand.** $\sum_{i=1}^m f_{ij}\le w_{q_j}$ cho từng $j$. Mỗi cột nhận tối đa bằng sức chứa.
4. **Total flow.** Phải chuyển hết phần nhỏ hơn trong hai tổng. Thiếu điều kiện này thì chỉ cần đặt mọi $f_{ij}=0$ để đạt work bằng 0.

$$
\sum_{i=1}^m\sum_{j=1}^n f_{ij}
=\min\left(\sum_{i=1}^m w_{p_i},\sum_{j=1}^n w_{q_j}\right)=T
$$

Đây là **linear program** vì objective và các constraint đều linear theo $f_{ij}$. Sau khi tìm được một flow tối ưu $F^*$, chia tổng work cho $T$ cố định.

$$
\operatorname{EMD}(P,Q)=
\frac{\sum_{i,j} f^*_{ij}d_{ij}}{\sum_{i,j} f^*_{ij}}
=\frac{W(F^*)}{T}
$$

> [!warn] Hai chỗ lệch index trong slide
> Dòng khai báo ghi $P$ tới $n$, $Q$ tới $m$, còn hình và các tổng dùng $P$ có $m$ cluster, $Q$ có $n$. Bài theo hình. Ở constraint 4, tổng thứ hai in thành $\sum_j w_{p_j}$, đúng là $\sum_j w_{q_j}$. Kiểm tra bằng cách đếm hàng và cột của $F$.

## Giải tay một bài transport

> [!ex] Tính tay
> Trên một trục, $P=\{(0,3),(3,1)\}$ và $Q=\{(1,2),(4,2)\}$. Ground distance là $|p_i-q_j|$. Hàng đầu của cost matrix là quãng đường từ 0 tới 1 và từ 0 tới 4. Hai tổng đều bằng 4 nên mọi hàng và cột phải dùng hết capacity.
>
> $$
> D=\begin{bmatrix}1&4\\2&1\end{bmatrix},\qquad
> F=\begin{bmatrix}2&1\\0&1\end{bmatrix}
> $$

![Các ô ghi số còn lại. Gửi 2 từ 0 tới 1, rồi gửi 1 từ 0 tới 4 và 1 từ 3 tới 4. Work tăng từ 0 lên 2 rồi 7.](figures/cv15g-transport.svg)

**Kiểm tra flow.** Hàng có tổng $(3,1)$, cột có tổng $(2,2)$. Mọi ô không âm, tổng flow là 4. Work bằng $2\cdot1+1\cdot4+0\cdot2+1\cdot1=7$.

**Chứng minh tối ưu.** Đặt $f_{11}=t$. Từ tổng hàng đầu suy ra $f_{12}=3-t$. Tổng cột đầu cho $f_{21}=2-t$, nên $f_{22}=t-1$. Không âm buộc $1\le t\le2$.

$$
W(t)=t+4(3-t)+2(2-t)+(t-1)=15-4t
$$

Work giảm khi $t$ tăng. Chọn $t=2$ được đúng $F$ trên, nên **EMD bằng $7/4=1.75$**. Cách chọn chuyến rẻ nhất trước không bảo đảm tối ưu cho cost matrix bất kỳ. Ở đây ta đã xét mọi flow có thể có.

## Trở lại ba ảnh

> [!ex] Tính tay với histogram
> Giữ phần chung tại chỗ với cost 0. Từ A tới B chỉ cần chuyển $0.3$ từ 0 sang 1. Từ A tới C chuyển $0.2$ từ 0 sang 2. Cả hai có $T=1$.
>
> $$
> \operatorname{EMD}(A,B)=0.3,\qquad
> \operatorname{EMD}(A,C)=0.2\cdot2=0.4.
> $$
>
> Vì mọi chuyến đều sang phải hoặc đứng yên, tổng work bằng đúng mức tăng mean, $1-0.7$ và $1.1-0.7$. Đây là lower bound vì tổng các quãng đường có trọng số luôn ít nhất bằng độ lớn của tổng dịch chuyển có dấu. Vậy hai flow đều tối ưu.

Với tổng mass dương bằng nhau cố định và ground distance là metric, EMD là metric trên các distribution. Với tổng khác nhau, công thức partial match trong slide có thể cho 0 dù hai bên khác nhau. Ví dụ $P=\{(0,1)\}$ và $Q=\{(0,1),(2,1)\}$ chỉ cần ghép 1 đơn vị ở 0. Hố tại 2 còn trống nhưng $T=1$ đã đủ.

# Mahalanobis distance (mức A)

Ở một nhóm ảnh, chiều rộng vật thường dao động nhiều còn chiều cao gần như cố định. Lệch 2 pixel theo chiều cao có thể đáng ngờ hơn lệch 2 pixel theo chiều rộng. Euclidean distance cho cả hai cùng điểm. Cần đo mỗi độ lệch bằng số standard deviation của nó.

## Từ z-score tới nhiều feature

Với một feature, $z=(x-\mu)/\sigma$ giữ cả dấu. Distance tới mean là $|z|$. Với hai feature có covariance bằng 0, chia từng độ lệch cho standard deviation tương ứng rồi lấy $L_2$. Gọi $S$ là covariance matrix, $\sigma_{xx},\sigma_{yy}$ là hai variance trên diagonal. Viết $\Delta x=x_2-x_1$, $\Delta y=y_2-y_1$.

$$
D_M=\sqrt{\frac{(\Delta x)^2}{\sigma_{xx}}+
          \frac{(\Delta y)^2}{\sigma_{yy}}}
$$

> [!ex] Tính tay với diagonal covariance
> Cho mean $(0,0)$ và $S=\operatorname{diag}(4,1)$. Hai standard deviation là 2 và 1. Điểm $(2,0)$ cách mean $2/2=1$, điểm $(0,2)$ cách mean $2/1=2$. Euclidean distance đều bằng 2.

## Khi các feature thay đổi cùng nhau

Nếu chiều rộng tăng thì chiều cao cũng thường tăng, đám điểm nghiêng theo đường chéo. Hãy xoay trục theo các eigenvector của $S$. Trong hệ trục đó covariance matrix là diagonal, các eigenvalue là variance dọc từng trục. Chia từng tọa độ mới cho căn của eigenvalue rồi lấy $L_2$. Viết gọn trong hệ trục ban đầu, với $\Delta=u-v$ là column vector, ta được

$$
D_M(u,v)=\sqrt{\Delta^\top S^{-1}\Delta}.
$$

Đây chính là QF với $K=S^{-1}$. Với $S$ positive definite cố định, nó là metric giữa hai vector. Khi $v=\mu$, ta được độ lớn của một **multivariate z-score**, tức độ xa tâm sau khi tính cả scale và correlation.

![Hai ellipse có Mahalanobis distance bằng 1. Bên phải, đi theo hướng hai feature cùng tăng ít bất thường hơn đi ngược hướng nhau.](figures/cv15h-mahalanobis.svg)

> [!ex] Tính tay với covariance dương
> Giữ mean ở gốc và chọn
>
> $$
> S=\begin{bmatrix}2&1\\1&2\end{bmatrix},\qquad
> S^{-1}=\frac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}.
> $$
>
> Với $\Delta=(1,1)^\top$, $S^{-1}\Delta=(1,1)^\top/3$ nên $D_M=\sqrt{2/3}\approx0.8165$. Với $\Delta=(1,-1)^\top$, $S^{-1}\Delta=\Delta$ nên $D_M=\sqrt2\approx1.4142$. Euclidean distance đều là $\sqrt2$.

## Histogram và covariance matrix suy biến

Tổng các bin luôn bằng 1 nên biết hai bin đầu là suy ra bin cuối. Tổng này có variance bằng 0, khiến covariance matrix của cả ba bin không có inverse. Với bài này, giữ hai bin đầu và giả sử tập tham chiếu cho $S=\operatorname{diag}(0.01,0.04)$. Không ước lượng $S$ từ ba ảnh đang so.

> [!ex] Tính tay
> A trừ B còn $(0.3,-0.3)$. Chia cho $(0.1,0.2)$ được $(3,-1.5)$, nên $D_M=\sqrt{9+2.25}\approx3.3541$. A trừ C còn $(0.2,0)$, nên $D_M=2$.

> [!warn] Standard deviation và outlier trong slide
> Slide nói chia cho variance nhưng công thức đúng là $\Delta x/\sqrt{\sigma_{xx}}$ trước khi bình phương. Bỏ các phần tử ngoài diagonal chỉ chính xác khi chúng bằng 0. Ví dụ, gán mã 1, 2, 3 cho ba loại áo không có nghĩa là loại 2 gần loại 1 hơn loại 3.
>
> Với $X$ theo multivariate Gaussian có mean và covariance thật đã biết, $S$ khả nghịch, chính **$D_M^2(X,\mu)$** theo $\chi^2_k$ với $k$ feature. Ta xét probability ở đuôi phải. Ví dụ $k=2$, $D_M^2=14$ cho $P(\chi^2_2\ge14)=e^{-7}\approx0.000912$. Theo threshold $0.001$ của slide, điểm này bị đánh dấu. Đây là lựa chọn threshold. Không tự áp dụng luật đó khi dữ liệu không Gaussian hoặc khi ước lượng tham số từ chính mẫu đang kiểm tra.

# Hausdorff distance (mức A)

Hai contour có thể có số điểm khác nhau, cũng không biết điểm đầu bên này ứng với điểm nào bên kia. Đặt cả hai trong cùng hệ tọa độ. Với mỗi điểm của $X$, tìm điểm gần nhất trong $Y$. Muốn **mọi** điểm của $X$ đều có một điểm của $Y$ cách nó không quá $r$, ta phải chọn $r$ ít nhất bằng số lớn nhất trong các distance vừa tìm.

Với hai tập hữu hạn khác rỗng và point metric $d$, đó là **directed Hausdorff distance**. Đổi chiều rồi lấy số lớn hơn cho Hausdorff distance.

$$
h(X,Y)=\max_{x\in X}\min_{y\in Y}d(x,y)
$$

$$
d_H(X,Y)=\max\{h(X,Y),h(Y,X)\}
$$

![Hai tập nằm trên cùng một trục, tách hàng để nhìn rõ. Chỉ đo độ lệch ngang. Từ X sang Y cần bán kính 3, chiều ngược lại cần 1.](figures/cv15i-hausdorff.svg)

> [!ex] Tính tay
> Cho $X=\{0,2,6\}$ và $Y=\{0,3\}$ trên trục số. Từ 2 tới hai điểm của $Y$ mất 2 và 1, giữ 1. Làm cho mọi điểm được các minimum $(0,1,3)$, nên $h(X,Y)=3$. Đổi chiều được $(0,1)$, nên $h(Y,X)=1$. Vậy $d_H=3$.
>
> Bỏ riêng điểm 6 thì hai chiều đều bằng 1. Vì lấy maximum, chỉ một outlier có thể chi phối cả kết quả.

Bản directed thiếu symmetry. Bản hai chiều là metric trên các tập compact khác rỗng trong cùng metric space, bao gồm mọi tập hữu hạn khác rỗng. Để thấy triangle inequality, đi từ một điểm của $X$ tới điểm gần nhất của $Y$, rồi từ đó tới $Z$. Tổng hai chặng không vượt $d_H(X,Y)+d_H(Y,Z)$. Làm cả chiều ngược lại là đủ.

# Gromov-Hausdorff distance (mức C)

Hai cặp điểm $\{0,2\}$ và $\{10,12\}$ có $d_H=10$ dù bên nào cũng chỉ là hai điểm cách nhau 2. Nếu muốn so hình dạng mà không quan tâm vị trí, ta giữ lại các distance **bên trong** từng tập. Một tập kèm metric của nó gọi là **metric space**. Với bề mặt, có thể dùng độ dài đường ngắn nhất đi trên bề mặt làm metric.

Một **isometric embedding** $\phi$ đặt $X$ vào một metric space $Z$ mà giữ nguyên mọi distance, tức $d_Z(\phi(x),\phi(x'))=d_X(x,x')$. Đặt cả $X$ và $Y$ vào cùng $Z$ theo cách đó rồi đo Hausdorff. Cho phép thay cả $Z$ lẫn hai embedding và lấy infimum, tức lower bound lớn nhất của các giá trị có thể đạt được.

$$
d_{GH}(X,Y)=\inf_{Z,\phi,\psi}d_H^Z(\phi(X),\psi(Y))
$$

Đây là metric trên các **isometry class** của metric space compact khác rỗng. Hai space được coi là một nếu ghép được từng điểm một cách song ánh mà giữ nguyên mọi distance. Vì thế hai cặp điểm cùng cách nhau 2 ở trên có $d_{GH}=0$.

![Hai cặp điểm có khoảng cách trong mỗi cặp là 2 và 4. Khi đặt trùng tâm, mỗi đầu lệch 1. Chỉ đo theo trục ngang.](figures/cv15j-gromov.svg)

> [!ex] Tính tay
> Với $X=\{0,2\}$ và $Y=\{0,4\}$, $d_H=2$. Dời $Y$ thành $\{-1,3\}$ thì $d_H=1$, nên $d_{GH}\le1$.
>
> Có thể làm tốt hơn trong một $Z$ khác không? Nếu Hausdorff bằng $r$, mỗi đầu của cặp dài 4 cách một điểm của cặp ngắn không quá $r$. Đi vòng qua hai điểm đó cho $4\le r+2+r$, nên $r\ge1$. Vậy $d_{GH}=1$.

## Distortion và sampling

Ba hình cuối slide có thể đọc bằng hai map $f:X\to Y$ và $g:Y\to X$. Đo xem $f$ làm sai distance nhiều nhất bao nhiêu, làm tương tự với $g$, rồi kiểm tra hai map có nhất quán khi đi và về không.

$$
\operatorname{dis} f=\sup_{x,x'}|d_X(x,x')-d_Y(f(x),f(x'))|
$$

$$
\operatorname{codis}(f,g)=\sup_{x,y}|d_X(x,g(y))-d_Y(f(x),y)|
$$

Ở đây $\sup$ là upper bound nhỏ nhất, với tập hữu hạn chỉ cần lấy maximum. Đặt $y=f(x)$ trong dòng thứ hai thì còn $d_X(x,g(f(x)))$. Vì vậy hạng này kiểm tra cả sai lệch khi đi một vòng. Công thức tương đương là

$$
d_{GH}=\tfrac12\inf_{f,g}\max\{\operatorname{dis} f,
\operatorname{dis} g,\operatorname{codis}(f,g)\}.
$$

Ghép đầu trái với trái, phải với phải trong ví dụ trên. Cả ba sai lệch lớn nhất đều bằng $4-2=2$, chia đôi được 1. Với nhiều điểm, tìm map tốt nhất rất tốn công. Có một bảo đảm hữu ích khi sampling. Nếu tập hữu hạn khác rỗng $S\subset X$ dùng metric thừa hưởng từ $X$ và mọi điểm của $X$ cách $S$ không quá $\varepsilon$, ta có $d_{GH}(X,S)\le d_H^X(X,S)\le\varepsilon$ vì có thể chọn ngay $Z=X$.

# So sánh trên cùng ba ảnh (mức B)

Mỗi hàng dùng cùng ảnh A làm query. So **ngang** trong một hàng vì các hàng khác đơn vị và scale. Chỉ intersection dạng similarity chọn số lớn. Giữ nguyên các scale, matrix và ground distance đã dùng ở trên.

| Measure | A, B | A, C | Chọn |
|---|---|---|---|
| $L_1$ | 0.6 | 0.4 | C |
| $L_2$ | 0.4243 | 0.2828 | C |
| $L_\infty$ | 0.3 | 0.2 | C |
| WMV | 2.9857 | 2.4964 | C |
| $\chi^2$ | 0.1143 | 0.0583 | C |
| KS | 0.3 | 0.2 | C |
| CvM | 0.09 | 0.08 | C |
| KL | 0.2502 | 0.1168 | C |
| Jeffrey (Rubner) | 0.1174 | 0.0592 | C |
| Jeffreys | 0.4828 | 0.2408 | C |
| $S_\cap$ | 0.7 | 0.8 | C |
| QF | 0.2683 | 0.2828 | B |
| EMD | 0.3 | 0.4 | B |
| Mahalanobis | 3.3541 | 2 | C |
| Hausdorff trên support | 0 | 0 | Hòa |
| Gromov-Hausdorff trên support | 0 | 0 | Hòa |

**Support** là tập tâm bin có mass dương. Cả ba đều có support $\{0,1,2\}$. Hai dòng cuối cho thấy nếu bỏ chiều cao cột, ta đánh mất đúng thông tin cần so. Khi cần biết có bao nhiêu mass phải đổi bin, dùng $1-S_\cap$. Khi muốn phạt một lần đổi từ tối sang trắng nặng gấp đôi từ tối sang xám, EMD với ground distance trên trục làm đúng điều đó.

## Symmetry chưa đủ để có metric

Thử đi từ A qua $M=(0.35,0.45,0.2)$ tới B. Nếu là metric thì cột đi thẳng không thể lớn hơn tổng hai chặng. Thay lần lượt hai cặp $(A,M)$ và $(M,B)$ vào **cùng** công thức, tính lại histogram trung bình cho từng cặp nếu cần.

| Measure | $D(A,B)$ | $D(A,M)$ | $D(M,B)$ |
|---|---|---|---|
| $\chi^2$ | 0.11429 | 0.02824 | 0.03117 |
| CvM | 0.09000 | 0.02250 | 0.02250 |
| Jeffrey (Rubner) | 0.11738 | 0.02841 | 0.03147 |
| Jeffreys | 0.48283 | 0.11432 | 0.12709 |

Cả bốn đều vi phạm. Dễ thấy nhất là CvM. Khoảng hở CDF $0.3$ tách thành hai khoảng $0.15$, nên $0.3^2>2\cdot0.15^2$.

# Ví dụ tính tay kiểu đề thi

> [!ex] Đề mẫu
> Two normalized histograms on bins $0,1,2$ are $P=(0.4,0.1,0.5)$ and $Q=(0.1,0.6,0.3)$.
>
> (a) Compute $L_1$, $L_2$, $L_\infty$ and histogram intersection. Check the relation between two of the scores.
>
> (b) Compute the slide's chi-square score, KS and the unweighted CvM score.
>
> (c) Using $d_{ij}=|i-j|$, give an optimal transport matrix from $P$ to $Q$. Compute EMD and justify optimality.
>
> (d) Which of KS and the stated CvM score is a metric? Explain.

## Lời giải

**(a)** Trừ từng bin được $\delta=(0.3,-0.5,0.2)$. Do đó $L_1=0.3+0.5+0.2=1$, $L_\infty=0.5$ và $L_2=\sqrt{0.09+0.25+0.04}=\sqrt{0.38}\approx0.6164$.

Phần chung $S_\cap=0.1+0.1+0.3=0.5$. Kiểm tra $1-S_\cap=0.5=L_1/2$.

**(b)** Histogram trung bình là $M=(0.25,0.35,0.4)$. Lấy $P-M=(0.15,-0.25,0.1)$.

$$
D_{\chi^2}=\frac{0.0225}{0.25}+\frac{0.0625}{0.35}
+\frac{0.01}{0.4}\approx0.29357
$$

Cộng dồn được $F_P=(0.4,0.5,1)$ và $F_Q=(0.1,0.7,1)$. Hiệu là $(0.3,-0.2,0)$. KS lấy maximum của absolute value được $0.3$. CvM bằng $0.09+0.04=0.13$.

![Giữ phần chung ở ba bin. Chuyển 0.3 từ trái và 0.2 từ phải để bù đúng 0.5 còn thiếu ở giữa.](figures/cv15k-exam.svg)

**(c)** Đặt phần chung lên diagonal của $F$. Hàng 0 còn $0.3$, hàng 2 còn $0.2$. Gửi cả hai vào cột 1.

$$
F=\begin{bmatrix}
0.1&0.3&0\\
0&0.1&0\\
0&0.2&0.3
\end{bmatrix}
$$

Các ô không âm, tổng hàng là $P$, tổng cột là $Q$, tổng flow bằng 1. Bin giữa bắt buộc nhận ít nhất $0.5$ từ nơi khác, mỗi đơn vị tốn ít nhất 1. Flow này đạt đúng lower bound $0.3+0.2=0.5$, nên EMD bằng $0.5/1=0.5$.

**(d)** KS là metric vì lấy $L_\infty$ trên CDF và CDF xác định duy nhất histogram. CvM là squared $L_2$ trên CDF, vi phạm triangle inequality khi đi qua midpoint của hai histogram khác nhau.

> [!warn] Hay sai
> - Dùng chiều cao từng bin cho KS thay vì cộng dồn trước.
> - Đổi chiều KL, bỏ qua bin có $p_i>0,q_i=0$ hoặc đổi cơ số log giữa chừng.
> - Chọn intersection nhỏ nhất, hoặc quên hệ số $1/2$ trong chi-square.
> - Chỉ đếm mass đi sang bin khác trong mẫu số EMD. Phần đứng yên vẫn là flow.
> - Nhân với $S$ thay cho $S^{-1}$, hoặc quên căn khi tính Mahalanobis.
> - Lấy cặp điểm xa nhau nhất cho Hausdorff. Phải tìm nearest neighbour trước và làm cả hai chiều.

# Năm câu tự kiểm tra

Đề bằng tiếng Anh như đề thi. Tự làm ra giấy trước rồi mới mở lời giải.

1. On bins $0,1,2$, let $P=(0.5,0.5,0)$ and $Q=(0.5,0,0.5)$. Find $L_1$, intersection, the slide's chi-square score, KS and CvM. Compute QF using the matrix $K$ from this lesson.
2. On bins $0,1,2,3$, compare $P=(1,0,3,0)/4$ and $Q=(0,3,0,1)/4$. Find both means, variances and WMV for any fixed positive scales. What does this show about WMV?
3. Let $P=(1,0,0)$ and $Q=(0.5,0.5,0)$. Using natural logs, compute both directions of KL, Jeffreys divergence and Rubner's JD. Why do the last two behave differently?
4. On a line, $P=\{(0,1),(4,3)\}$ and $Q=\{(1,2),(3,1)\}$ list positions and masses. Use absolute distance. Give an optimal flow, check all four constraints and compute EMD. Where is mass left over?
5. For $S=\operatorname{diag}(4,1)$, find the Mahalanobis distance between $(0,0)$ and $(2,2)$. Separately, on the real line, find both directed Hausdorff distances and the symmetric distance for $X=\{0,1,5\}$ and $Y=\{1,2\}$.

> [!sol] Câu 1
> $\delta=(0,0.5,-0.5)$, $L_1=1$, $S_\cap=0.5$.
>
> $M=(0.5,0.25,0.25)$ nên hai bin cuối mỗi bin đóng góp $0.25^2/0.25=0.25$. Tổng chi-square bằng $0.5$.
>
> Hai CDF là $(0.5,1,1)$ và $(0.5,0.5,1)$, nên KS bằng $0.5$, CvM bằng $0.25$.
>
> Viết $\delta$ thành cột, $K\delta=(0.3,0.2,-0.2)^\top$. Dot product bằng $0.1+0.1=0.2$, nên QF bằng $\sqrt{0.2}\approx0.4472$.

> [!sol] Câu 2
> Mean của $P$ là $6/4=1.5$, của $Q$ là $(3+3)/4=1.5$. Với $P$, $E[x^2]=12/4=3$. Với $Q$, $E[x^2]=(3+9)/4=3$. Cả hai có variance $3-1.5^2=0.75$, nên standard deviation cũng bằng nhau.
>
> Hai tử số đều bằng 0, WMV bằng 0 dù $P\ne Q$. Vậy WMV không phải metric trên mọi histogram.

> [!sol] Câu 3
> $D_{KL}(P\Vert Q)=\ln 2\approx0.6931$. Chiều ngược có $q_1=0.5$ và $p_1=0$, nên $D_{KL}(Q\Vert P)=+\infty$ và $J=+\infty$.
>
> $M=(0.75,0.25,0)$. Hai KL tới $M$ là $\ln(4/3)$ và $0.5\ln(2/3)+0.5\ln 2$. Cộng được $JD=1.5\ln(4/3)\approx0.4315$. Mọi bin có mass dương đều có mẫu số dương khi tính JD. Bin cuối đóng góp 0.

> [!sol] Câu 4
> $D=\begin{bmatrix}1&3\\3&1\end{bmatrix}$, $F=\begin{bmatrix}1&0\\1&1\end{bmatrix}$.
>
> Không có ô âm. Tổng hàng $(1,2)$ không vượt supply $(1,3)$. Tổng cột $(2,1)$ vừa đủ demand. Tổng flow $3=\min(4,3)$. Còn 1 ở vị trí 4.
>
> Hố tại 1 cần 2, nguồn tại 0 chỉ có 1, nên ít nhất 1 đơn vị phải đi từ 4 tới 1 với cost 3. Hai đơn vị còn lại tốn ít nhất 1 mỗi đơn vị. Đã đạt lower bound $3+1+1=5$, nên EMD bằng $5/3\approx1.6667$.

> [!sol] Câu 5
> Chia từng thành phần cho standard deviation được $(2/2,2/1)=(1,2)$. Vậy $D_M=\sqrt5\approx2.2361$.
>
> Từ $X$ sang $Y$, các minimum là $(1,0,3)$ nên $h(X,Y)=3$. Từ $Y$ sang $X$, các minimum là $(0,1)$ nên $h(Y,X)=1$. Do đó $d_H=\max(3,1)=3$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Metric | Không âm, bằng 0 khi và chỉ khi trùng nhau, symmetry, triangle inequality |
| Minkowski | $L_1$ cộng absolute value, $L_2$ lấy căn tổng bình phương, $L_\infty$ lấy maximum. Metric khi $p\ge1$ |
| WMV | Weighted $L_1$ trên mean và standard deviation, mất thông tin về histogram |
| Chi-square | $\tfrac12\sum_i(p_i-q_i)^2/(p_i+q_i)$, bỏ bin cùng trống, không phải metric |
| KS | $L_\infty$ trên CDF, metric |
| CvM | Squared $L_2$ trên CDF, lấy căn mới là metric |
| KL | $\sum_i p_i\ln(p_i/q_i)$, có hướng, có thể vô hạn |
| Jeffrey (Rubner) | Cộng hai KL tới midpoint, bằng $2JS$, không phải metric |
| Jeffreys | Cộng hai chiều KL trực tiếp, không phải metric |
| Intersection | Cộng minimum, càng lớn càng giống. Với tổng 1, $1-S_\cap=L_1/2$ là metric |
| QF | $\sqrt{\delta^\top K\delta}$, metric với $K$ symmetric positive definite cố định |
| EMD | Min work chia total flow. Metric khi cùng tổng dương cố định và ground distance là metric |
| Flow | Không âm, không vượt supply, không vượt demand, chuyển hết tổng nhỏ hơn |
| Mahalanobis | QF với $S^{-1}$, metric khi $S$ positive definite cố định. Tới mean là độ lớn multivariate z-score |
| Hausdorff | Min rồi max, lấy cả hai chiều. Metric trên tập compact khác rỗng |
| Gromov-Hausdorff | Infimum của Hausdorff qua isometric embedding, metric trên isometry class của space compact khác rỗng |

# Mở rộng: tính EMD trên một trục bằng CDF

> [!tip] Ngoài chương trình của thầy
> Cách tính nhanh này không có trong slide và không thi.

Xét hai histogram tổng 1 trên các tâm $x_0<\ldots<x_{n-1}$, ground distance là absolute difference. Kẻ một vạch giữa $x_i$ và $x_{i+1}$. Bên trái có supply $F_P(i)$ và demand $F_Q(i)$. Nếu dư $0.2$ thì ít nhất $0.2$ phải qua vạch sang phải. Nếu thiếu thì phải chở ngược lại.

Ghép nguồn còn mass ngoài cùng bên trái với đích chưa đầy ngoài cùng bên trái. Chuyển hết bên nhỏ hơn rồi tiến sang vị trí kế tiếp của bên vừa hết. Cách ghép theo thứ tự này không có hai chuyến qua cùng một vạch theo hai chiều ngược nhau. Vì vậy nó đạt lower bound tại **mọi** vạch. Nhân lượng đi qua với bề rộng từng khoảng rồi cộng là ra 1-Wasserstein distance, tức EMD ở đây.

$$
\operatorname{EMD}(P,Q)=
\sum_{i=0}^{n-2}|F_P(i)-F_Q(i)|(x_{i+1}-x_i)
$$

> [!ex] Tính lại đề mẫu
> Hiệu CDF là $(0.3,-0.2,0)$. Hai khoảng rộng 1 cho $0.3+0.2=0.5$. Nếu giữ chiều cao cột mà dời các tâm thành $(0,1,4)$ thì EMD thành $0.3\cdot1+0.2\cdot3=0.9$. KS và CvM của bài vẫn bằng $0.3$ và $0.13$ vì thứ tự bin không đổi.

# Mở rộng: căn bậc hai của Jensen-Shannon divergence

> [!tip] Ngoài chương trình của thầy
> Phần này nằm ngoài chương trình và không thi.

Hai distribution có thể không có bin dương chung nào. Ta vẫn muốn một metric hữu hạn dựa trên coding. Với $M=(P+Q)/2$, ta luôn có $m_i\ge p_i/2$ và $m_i\ge q_i/2$. Mỗi tỉ số có tử dương trong JD vì thế không vượt 2. Mỗi KL tới $M$ nhiều nhất là $\ln2$, nên $0\le JS\le\ln2$.

Một kết quả sâu hơn là $\sqrt{JS}$ thỏa triangle inequality và là metric, xem [Nielsen (2020)](https://www.mdpi.com/1099-4300/22/2/221). Tính bị chặn ở trên chưa đủ để chứng minh điều đó. Cũng không có quy tắc lấy căn mọi divergence để được metric.

> [!ex] Tính tay
> Với $P=(1,0,0)$ và $Q=(0,0,1)$, cả hai KL trực tiếp đều vô hạn. Nhưng $M=(0.5,0,0.5)$, mỗi KL tới $M$ bằng $\ln2$. Vậy $JS=\ln2$ và $\sqrt{JS}\approx0.8326$. Với A và B, $\sqrt{JD/2}\approx0.2423$.

# Đọc thêm

- Rubner và cộng sự, [Empirical Evaluation of Dissimilarity Measures for Color and Texture](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf) (2001), trang 30 và 31 về WMV, KS, CvM, chi-square, KL, JD và QF.
- Rubner, Tomasi và Guibas, [The Earth Mover’s Distance as a Metric for Image Retrieval](https://graphics.stanford.edu/courses/cs164-09-spring/Handouts/rubnerIjcv00.pdf) (2000), mục 2 đến 4 về histogram, signature và transport.
- Chazal và cộng sự, [Gromov-Hausdorff Stable Signatures for Shapes using Persistence](https://geometrica.saclay.inria.fr/team/Fred.Chazal/papers/ccgmo-ghsss-09/ccgmo-ghsss-09.pdf) (2009), mục 2 về Hausdorff và Gromov-Hausdorff.
- SciPy, [wasserstein_distance](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.wasserstein_distance.html), mối liên hệ giữa transport và CDF trên một trục.
- Frank Nielsen, [On a Generalization of the Jensen-Shannon Divergence and the Jensen-Shannon Centroid](https://www.mdpi.com/1099-4300/22/2/221) (2020), phân biệt Jeffreys với Jensen-Shannon.
