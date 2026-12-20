---
title: "CV 0.1: Vector và matrix"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Vector, dot product, matrix, determinant, eigenvalue, homogeneous coordinates và least squares, mỗi thứ một ví dụ tính tay nhỏ."
lang: "vi"
translation: "2026-12-20-cv-0-1-vectors-matrices-en"
---

Ảnh là một bảng số, nên gần như mọi thuật toán trong Computer Vision đều là phép tính trên vector và matrix. Bài này dạy đúng 6 công cụ mà các phần sau dùng đi dùng lại, mỗi công cụ có một ví dụ số nhỏ để tự tính lại bằng tay.

# Bài này dùng ở đâu

| Công cụ | Keyword trong đề | Dùng ở phần nào |
|---|---|---|
| Vector, norm | vector, norm, L1/L2 distance | Image gradient, HOG và SIFT, similarity measures |
| Dot product | dot product, cosine similarity | Filtering, perceptron, attention |
| Matrix multiplication | matrix multiplication, transpose | Camera model, một layer của neural network |
| Determinant, trace, eigenvalue | determinant, trace, eigenvalue, eigenvector | Harris corner detector |
| Homogeneous coordinates | homogeneous coordinates | Camera, homography |
| Least squares | least squares, residual | Camera calibration, homography và RANSAC, Kalman filter |

# Vector

Vector là một dãy số xếp theo thứ tự. Một pixel ở cột 3, hàng 4 là vector 2 chiều $(3, 4)$. Màu của một pixel $(R, G, B) = (200, 120, 40)$ là vector 3 chiều. Một SIFT descriptor là vector 128 chiều, nhưng mọi phép tính vẫn y hệt trường hợp 2 chiều. Với vector 2 chiều, cứ hình dung nó là một mũi tên đi từ gốc $(0, 0)$ tới điểm đó.

Cả bài dùng hai vector mẫu $a = (3, 1)$ và $b = (1, 2)$.

| Phép tính | Keyword | Cách làm | Ví dụ |
|---|---|---|---|
| Cộng | vector addition | Cộng từng vị trí | $a + b = (4, 3)$ |
| Trừ | subtraction | Trừ từng vị trí | $a - b = (2, -1)$ |
| Nhân với một số | scalar multiplication | Nhân vào từng vị trí | $2a = (6, 2)$ |
| Độ dài | norm, L2 norm, magnitude | Căn của tổng bình phương | $\lVert (3, 4) \rVert = 5$ |
| Chuẩn hoá | normalization, unit vector | Chia cho norm | $(3, 4)/5 = (0.6, 0.8)$ |

$$
\lVert v \rVert = \sqrt{v_1^2 + v_2^2 + \dots + v_n^2}
$$

## L1 và L2 distance

Muốn biết hai vector giống nhau cỡ nào, cách đơn giản nhất là đo khoảng cách giữa chúng:

- **L2 distance** (Euclidean): norm của $a - b$. Với $a - b = (2, -1)$, L2 $= \sqrt{5} \approx 2.236$.
- **L1 distance** (Manhattan): cộng trị tuyệt đối từng vị trí, $|2| + |-1| = 3$.

Khoảng cách càng nhỏ thì hai vector càng giống nhau. Phần similarity measures dùng đúng hai công thức này để so hai color histogram.

# Dot product

Dot product biến hai vector thành một con số, cho biết hai vector cùng hướng tới mức nào. Cách tính: nhân từng cặp vị trí rồi cộng lại.

$$
a \cdot b = a_1 b_1 + a_2 b_2 + \dots + a_n b_n = \lVert a \rVert \, \lVert b \rVert \cos\theta
$$

Vế đầu là cách tính, vế sau là ý nghĩa hình học: $\theta$ là góc giữa hai mũi tên.

## Tính tay với a = (3, 1) và b = (1, 2)

1. $a \cdot b = 3 \cdot 1 + 1 \cdot 2 = 5$.
2. $\lVert a \rVert = \sqrt{10} \approx 3.162$ và $\lVert b \rVert = \sqrt{5} \approx 2.236$.
3. $\cos\theta = 5 / 7.071 \approx 0.707$, nên $\theta = 45°$.

![Hình 1. Cộng hai vector là đặt đuôi b vào đầu a, mũi tên đen là tổng. Góc giữa a và b là 45° như vừa tính.](figures/cv01-vector.svg)

![Hình kéo thả. Kéo đầu mũi tên a hoặc b: dot product, norm và góc tính lại ngay. Thử làm cho a · b = 0.](figures/dot-product.fig)

## Đọc dấu của dot product

| $a \cdot b$ | Góc | Ý nghĩa |
|---|---|---|
| Dương | Nhỏ hơn 90° | Cùng phía |
| Bằng 0 | Đúng 90° | **Orthogonal** (perpendicular) |
| Âm | Lớn hơn 90° | Ngược phía |

Ví dụ orthogonal: $(1, 1) \cdot (1, -1) = 0$. Cặp này gặp lại ở phần eigenvector.

## Cosine similarity

> [!def] Cosine similarity
> $\frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert}$: chỉ quan tâm hướng, không quan tâm độ dài.

Ví dụ: hai histogram $h_1 = (2, 4)$ và $h_2 = (1, 2)$. Ảnh thứ nhất có số pixel gấp đôi nhưng tỉ lệ màu y hệt. Cosine similarity $= 10 / (\sqrt{20} \cdot \sqrt{5}) = 1$, giống hệt về hướng, trong khi L2 distance là $\sqrt{5} \approx 2.236$. Vì vậy người ta chọn cosine khi độ lớn không quan trọng.

## Dot product xuất hiện ở đâu

- **Filtering / convolution**: đầu ra tại một pixel là dot product giữa kernel và vùng ảnh dưới kernel.
- **Perceptron**: neuron tính $w \cdot x + b$.
- **Attention**: điểm giữa query $q$ và key $k$ là $q \cdot k$.

# Matrix

Matrix là bảng số có rows và columns. Matrix $m \times n$ có $m$ rows và $n$ columns. Một patch ảnh xám 3×3 là một matrix 3×3, một kernel cũng vậy.

## Matrix nhân vector

Mỗi số ở đầu ra là dot product của một row với vector:

$$
A = \begin{bmatrix} 2 & 1 \\ 1 & 3 \end{bmatrix}, \quad x = \begin{bmatrix} 1 \\ 2 \end{bmatrix}, \quad Ax = \begin{bmatrix} 2 \cdot 1 + 1 \cdot 2 \\ 1 \cdot 1 + 3 \cdot 2 \end{bmatrix} = \begin{bmatrix} 4 \\ 7 \end{bmatrix}
$$

## Matrix multiplication

Số ở row $i$, column $j$ của kết quả là dot product của **row $i$ của matrix trái** với **column $j$ của matrix phải**.

$$
P = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}, \quad Q = \begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}, \quad PQ = \begin{bmatrix} 2 & 1 \\ 4 & 3 \end{bmatrix}, \quad QP = \begin{bmatrix} 3 & 4 \\ 1 & 2 \end{bmatrix}
$$

- **Không giao hoán**: nói chung $PQ \neq QP$ (*matrix multiplication is not commutative*).
- **Kích thước**: $(m \times n)$ nhân $(n \times p)$ ra $(m \times p)$. Số columns bên trái phải bằng số rows bên phải.
- **Identity matrix** $I$: 1 trên đường chéo, còn lại 0. Nhân với $I$ không đổi gì.

## Transpose

Transpose đổi rows thành columns: $P^T = \begin{bmatrix} 1 & 3 \\ 2 & 4 \end{bmatrix}$.

- Matrix bằng transpose của nó là **symmetric matrix**. $A$ ở trên là symmetric, matrix $M$ của Harris cũng vậy.
- Dot product viết theo kiểu matrix là $a^T b$.
- $(PQ)^T = Q^T P^T$.

# Matrix là một transformation

Nhân một matrix 2×2 với một điểm là dời điểm đó tới chỗ mới, nên mỗi matrix là một transformation của cả mặt phẳng.

| Transformation | Matrix | Ví dụ |
|---|---|---|
| Scaling gấp 2 theo trục x | $\begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix}$ | $(1, 1) \to (2, 1)$ |
| Rotation 90° ngược chiều kim đồng hồ | $\begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix}$ | $(1, 0) \to (0, 1)$ |

$$
R(\theta) = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}
$$

> [!key]
> Nhân hai matrix là ghép hai transformation. Trong $PQ$, $Q$ làm trước rồi mới tới $P$: đọc từ phải sang trái.

## Determinant

$$
\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc
$$

Ý nghĩa: transformation làm diện tích to lên bao nhiêu lần.

- Scaling ở bảng trên: $\det = 2$, mọi hình to gấp đôi diện tích.
- Rotation: $\det = 1$, không đổi diện tích.
- $A$ ở trên: $\det = 2 \cdot 3 - 1 \cdot 1 = 5$.
- $\det = 0$: cả mặt phẳng bị ép dẹp thành một đường thẳng. Matrix như vậy là **singular** và không có inverse.

## Trace

Trace là tổng đường chéo chính: $a + d$. Với $A$, trace $= 5$. Trace và determinant là hai con số Harris dùng trực tiếp.

## Inverse

Inverse $A^{-1}$ là transformation ngược: $A^{-1}A = I$.

$$
\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc} \begin{bmatrix} d & -b \\ -c & a \end{bmatrix}, \qquad A^{-1} = \frac{1}{5} \begin{bmatrix} 3 & -1 \\ -1 & 2 \end{bmatrix} = \begin{bmatrix} 0.6 & -0.2 \\ -0.2 & 0.4 \end{bmatrix}
$$

> [!tip] Cách nhớ
> Đổi chỗ hai số trên đường chéo chính, đổi dấu hai số còn lại, rồi chia cho determinant.

Inverse giải hệ $Ax = y$: $x = A^{-1}y$. Đi ngược từ $y = (4, 7)$: $x_1 = 0.6 \cdot 4 - 0.2 \cdot 7 = 1$, $x_2 = -0.2 \cdot 4 + 0.4 \cdot 7 = 2$. Ra đúng $(1, 2)$.

Inverse của rotation matrix chính là transpose của nó: $R^{-1} = R^T$. Matrix như vậy gọi là **orthogonal matrix**, dùng khi đổi giữa world coordinates và camera coordinates.

# Eigenvalue và eigenvector

Một matrix thường vừa xoay vừa kéo giãn vector. Nhưng có vài hướng đặc biệt mà matrix chỉ kéo giãn, không làm lệch hướng. Vector trên hướng đó là **eigenvector**, số lần kéo giãn là **eigenvalue** $\lambda$.

$$
Mv = \lambda v, \quad v \neq 0
$$

Với matrix 2×2, hai eigenvalue là nghiệm của **characteristic equation**:

$$
\lambda^2 - \operatorname{trace}(M)\,\lambda + \det(M) = 0, \qquad \lambda_1 + \lambda_2 = \operatorname{trace}(M), \quad \lambda_1 \lambda_2 = \det(M)
$$

## Tính tay với M = [[2, 1], [1, 2]]

1. trace $= 4$, $\det = 3$.
2. $\lambda^2 - 4\lambda + 3 = 0$, tức $(\lambda - 3)(\lambda - 1) = 0$: $\lambda_1 = 3$, $\lambda_2 = 1$.
3. Eigenvector của $\lambda_1 = 3$: $M - 3I$ có rows $(-1, 1)$ và $(1, -1)$, nên $v_2 = v_1$. Chọn $v = (1, 1)$.
4. Eigenvector của $\lambda_2 = 1$: $M - I$ có rows $(1, 1)$, nên $v_1 + v_2 = 0$. Chọn $v = (1, -1)$.
5. Thử lại: $M(1, 1) = (3, 3)$ và $M(1, -1) = (1, -1)$.

![Hình 2. Unit square trước và sau khi nhân M. Hướng (1, 1) dài gấp 3, hướng (1, −1) không đổi. Diện tích từ 1 thành 3, đúng bằng det M.](figures/cv01-eigen.svg)

![Hình kéo thả. Hai cột của M là chỗ (1, 0) và (0, 1) đi tới. Đường nét đứt là hướng eigenvector; số trên giấy note là trace, det, hai λ và điểm Harris R.](figures/eigen.fig)

- Eigenvector không có độ dài cố định: $(1, 1)$, $(2, 2)$ đều được. Đề hỏi **unit eigenvector** thì chia cho norm.
- Symmetric matrix luôn có eigenvalue thực và các eigenvector orthogonal với nhau: $(1, 1) \cdot (1, -1) = 0$.

## Vì sao Harris cần eigenvalue

Mỗi cửa sổ nhỏ trên ảnh cho ra một symmetric matrix $M$ 2×2. Hai eigenvalue cho biết ảnh đổi mạnh theo mấy hướng:

| $\lambda_1$ và $\lambda_2$ | Vùng ảnh |
|---|---|
| Cả hai nhỏ | Flat region |
| Một lớn, một nhỏ | Edge |
| Cả hai lớn | Corner |

Để khỏi giải phương trình ở mọi pixel, Harris dùng điểm số chỉ cần det và trace (slide lấy $\alpha$ từ 0.04 đến 0.06):

$$
R = \det(M) - \alpha \, \operatorname{trace}(M)^2 = \lambda_1 \lambda_2 - \alpha (\lambda_1 + \lambda_2)^2
$$

Với $M$ ở trên và $\alpha = 0.04$: $R = 3 - 0.64 = 2.36$. $R$ dương và lớn là corner, $R$ âm là edge, $|R|$ nhỏ là flat.

# Homogeneous coordinates

Homogeneous coordinates viết một điểm 2 chiều bằng 3 số, thêm số 1 vào cuối. Nhờ vậy translation và phép chiếu của camera đều thành một phép nhân matrix.

| Chiều đổi | Quy tắc | Ví dụ |
|---|---|---|
| Thường sang homogeneous | $(x, y) \to (x, y, 1)$ | $(2, 3) \to (2, 3, 1)$ |
| Homogeneous về thường | $(x, y, w) \to (x/w, y/w)$ | $(4, 6, 2) \to (2, 3)$ |

> [!key]
> $(2, 3, 1)$, $(4, 6, 2)$ và $(20, 30, 10)$ là cùng một điểm. Nhân cả ba số với cùng một hằng số khác 0 thì điểm không đổi. Đề hay hỏi câu này.

## Vì sao phải thêm một số

Matrix 2×2 làm được rotation và scaling nhưng không làm được **translation**, vì matrix 2×2 nào cũng giữ $(0, 0)$ đứng yên. Thêm một chiều thì được:

$$
\begin{bmatrix} 1 & 0 & t_x \\ 0 & 1 & t_y \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \\ 1 \end{bmatrix} = \begin{bmatrix} x + t_x \\ y + t_y \\ 1 \end{bmatrix}
$$

Dời $(2, 3)$ đi $(5, -1)$: row 1 cho $2 + 5 = 7$, row 2 cho $3 - 1 = 2$, row 3 cho 1. Kết quả $(7, 2)$.

Rotation, scaling, translation giờ đều là matrix 3×3, muốn ghép nhiều phép chỉ cần nhân các matrix lại. Homography cũng là một matrix 3×3 kiểu này.

## Chia cho w chính là perspective

Pinhole camera với focal length $f$ chiếu điểm 3D $(X, Y, Z)$ thành $(fX, fY, Z)$, chia cho số cuối ra điểm trên ảnh:

$$
(X, Y, Z) \;\longrightarrow\; (fX, \; fY, \; Z) \;\longrightarrow\; \left( \frac{fX}{Z}, \; \frac{fY}{Z} \right)
$$

| Điểm 3D ($f = 2$) | Homogeneous | Trên ảnh |
|---|---|---|
| $(4, 6, 2)$, ở gần | $(8, 12, 2)$ | $(4, 6)$ |
| $(4, 6, 4)$, xa gấp đôi | $(8, 12, 4)$ | $(2, 3)$ |

![Hình 3. Cùng X và Y nhưng xa gấp đôi thì ảnh nhỏ một nửa. Vật ở xa trông nhỏ chính là do phép chia cho Z.](figures/cv01-pinhole.svg)

# Least squares

Least squares tìm đáp án tốt nhất khi số liệu nhiều hơn số ẩn và có noise, nên không đáp án nào khớp hết. "Tốt nhất" là tổng bình phương sai số nhỏ nhất.

$$
\min_x \; \lVert Ax - b \rVert^2, \qquad x = (A^{T} A)^{-1} A^{T} b
$$

Công thức bên phải gọi là **normal equation**. Phần sai số còn lại ở mỗi điểm (giá trị thật trừ giá trị dự đoán) gọi là **residual**.

## Tính tay: kẻ đường thẳng qua 3 điểm

Cho $(0, 1)$, $(1, 2)$, $(2, 4)$. Tìm $y = mx + c$ khớp nhất. Ba điểm không thẳng hàng nên không đường nào đi qua cả ba.

1. Mỗi điểm cho một phương trình $mx + c = y$, ẩn là $(m, c)$:
$$
A = \begin{bmatrix} 0 & 1 \\ 1 & 1 \\ 2 & 1 \end{bmatrix}, \quad b = \begin{bmatrix} 1 \\ 2 \\ 4 \end{bmatrix}
$$
2. $A^TA = \begin{bmatrix} 5 & 3 \\ 3 & 3 \end{bmatrix}$ và $A^Tb = \begin{bmatrix} 10 \\ 7 \end{bmatrix}$.
3. $\det(A^TA) = 6$, nên $(A^TA)^{-1} = \frac{1}{6}\begin{bmatrix} 3 & -3 \\ -3 & 5 \end{bmatrix}$.
4. $m = (30 - 21)/6 = 1.5$ và $c = (-30 + 35)/6 \approx 0.833$.
5. Đường khớp nhất: $y = 1.5x + 0.833$.

| $x$ | $y$ thật | $y$ dự đoán | Residual | Bình phương |
|---|---|---|---|---|
| 0 | 1 | 0.833 | 0.167 | 0.028 |
| 1 | 2 | 2.333 | −0.333 | 0.111 |
| 2 | 4 | 3.833 | 0.167 | 0.028 |

![Hình 4. Đường khớp nhất qua ba điểm, đoạn đỏ là residual. Không đường nào khác cho tổng bình phương nhỏ hơn 0.167.](figures/cv01-least-squares.svg)

## Least squares trong môn này

- **Camera calibration**: biết nhiều cặp điểm 3D và điểm ảnh, tìm camera matrix khớp nhất.
- **Homography**: biết nhiều cặp điểm tương ứng giữa hai ảnh, tìm matrix 3×3 khớp nhất.
- **Outlier**: least squares rất nhạy với điểm sai hẳn vì sai số bị bình phương. RANSAC loại outlier trước khi khớp.
- Khi bài toán có dạng $Ax = 0$, nghiệm là eigenvector ứng với eigenvalue nhỏ nhất của $A^TA$.

# Ví dụ tính tay đầy đủ

> [!ex] Đề mẫu
> A point $P = (2, 1)$ is first rotated by 90° counter-clockwise about the origin, then translated by $(3, 2)$. (a) Write a single 3 × 3 matrix $H$ that performs both steps in homogeneous coordinates. (b) Find the new point $P'$. (c) Show that applying the two steps in the opposite order gives a different point.

## Lời giải

1. Rotation 90° và translation dạng homogeneous:
$$
R = \begin{bmatrix} 0 & -1 & 0 \\ 1 & 0 & 0 \\ 0 & 0 & 1 \end{bmatrix}, \quad T = \begin{bmatrix} 1 & 0 & 3 \\ 0 & 1 & 2 \\ 0 & 0 & 1 \end{bmatrix}
$$
2. Rotation làm trước nên đứng bên phải: $H = TR = \begin{bmatrix} 0 & -1 & 3 \\ 1 & 0 & 2 \\ 0 & 0 & 1 \end{bmatrix}$.
3. $H(2, 1, 1)$: row 1 cho $-1 + 3 = 2$, row 2 cho $2 + 2 = 4$, row 3 cho 1. Vậy $P' = (2, 4)$.
4. Kiểm tra từng bước: xoay $(2, 1)$ ra $(-1, 2)$, dời $(3, 2)$ ra $(2, 4)$. Khớp.
5. Đổi thứ tự: dời trước ra $(5, 3)$, xoay sau ra $(-3, 5)$. Khác $(2, 4)$, đúng như $TR \neq RT$.

![Hình 5. Cùng hai phép nhưng đổi thứ tự thì ra hai điểm khác nhau.](figures/cv01-thu-tu.svg)

> [!warn] Hay sai
> Viết nhầm thứ tự matrix. Phép làm trước thì matrix của nó đứng sát vector, tức là bên phải. Khi số cuối của kết quả khác 1 (camera, homography) thì phải chia cho nó trước khi trả lời.

# Năm câu tự kiểm tra

Câu hỏi viết bằng tiếng Anh như đề thi. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu thì sang bài 0.2.

1. Given $a = (1, 2, 2)$ and $b = (2, 0, 1)$. Compute $a \cdot b$, the norms $\lVert a \rVert$ and $\lVert b \rVert$, and the cosine similarity between $a$ and $b$.
2. Let $A$ have rows $(1, 2)$ and $(0, 1)$, and $B$ have rows $(3, 0)$ and $(1, 2)$. Compute $AB$ and $BA$. Are they equal?
3. Let $M$ have rows $(4, 2)$ and $(2, 1)$. Compute $\det(M)$, $\operatorname{trace}(M)$ and both eigenvalues. Is $M$ invertible? Using the Harris response $R$ with $\alpha = 0.04$, is this window a flat region, an edge or a corner?
4. Which 2D point does the homogeneous vector $(6, 9, 3)$ represent? Translate that point by $(-1, 4)$ using a 3 × 3 matrix and give the result as a 2D point.
5. In one or two sentences, explain when we need least squares instead of solving $Ax = b$ exactly. Then fit the line $y = mx$ (no intercept) to the two points $(1, 2)$ and $(2, 3)$ and give $m$.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Vector và Dot product, câu 2 Matrix, câu 3 Determinant và Eigenvalue, câu 4 Homogeneous coordinates, câu 5 Least squares.

> [!sol] Câu 1
> $a \cdot b = 1 \cdot 2 + 2 \cdot 0 + 2 \cdot 1 = 4$. $\lVert a \rVert = \sqrt{1 + 4 + 4} = 3$, $\lVert b \rVert = \sqrt{4 + 0 + 1} = \sqrt{5} \approx 2.236$.
>
> Cosine similarity $= \frac{4}{3 \cdot 2.236} \approx 0.596$, góc khoảng $53.4°$.

> [!sol] Câu 2
> $AB = \begin{bmatrix} 1 \cdot 3 + 2 \cdot 1 & 1 \cdot 0 + 2 \cdot 2 \\ 0 \cdot 3 + 1 \cdot 1 & 0 \cdot 0 + 1 \cdot 2 \end{bmatrix} = \begin{bmatrix} 5 & 4 \\ 1 & 2 \end{bmatrix}$, $BA = \begin{bmatrix} 3 & 6 \\ 1 & 4 \end{bmatrix}$.
>
> Không bằng nhau: matrix multiplication không có tính giao hoán.

> [!sol] Câu 3
> $\det(M) = 4 \cdot 1 - 2 \cdot 2 = 0$, $\operatorname{trace}(M) = 5$. Phương trình $\lambda^2 - 5\lambda + 0 = 0$ cho $\lambda_1 = 5$, $\lambda_2 = 0$.
>
> $\det = 0$ nên $M$ singular, không có inverse. $R = 0 - 0.04 \cdot 5^2 = -1 < 0$: một eigenvalue lớn, một bằng 0, nên đây là **edge**.

> [!sol] Câu 4
> $(6, 9, 3) \to (6/3, 9/3) = (2, 3)$.
>
> $\begin{bmatrix} 1 & 0 & -1 \\ 0 & 1 & 4 \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} 2 \\ 3 \\ 1 \end{bmatrix} = \begin{bmatrix} 1 \\ 7 \\ 1 \end{bmatrix}$, tức điểm $(1, 7)$.

> [!sol] Câu 5
> Dùng least squares khi có nhiều phương trình hơn ẩn và dữ liệu có nhiễu, nên không $x$ nào thoả mọi phương trình cùng lúc. Ta chọn $x$ làm tổng bình phương residual nhỏ nhất.
>
> Với $y = mx$: $A = \begin{bmatrix} 1 \\ 2 \end{bmatrix}$, $b = \begin{bmatrix} 2 \\ 3 \end{bmatrix}$, $m = \frac{A^Tb}{A^TA} = \frac{1 \cdot 2 + 2 \cdot 3}{1 + 4} = \frac{8}{5} = 1.6$.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| Norm (L2) | $\lVert v \rVert = \sqrt{\sum v_i^2}$ |
| Unit vector | $v / \lVert v \rVert$, độ dài 1 |
| L1 / L2 distance | L1: tổng trị tuyệt đối của hiệu. L2: norm của hiệu |
| Dot product | $\sum a_i b_i = \lVert a \rVert \lVert b \rVert \cos\theta$ |
| Orthogonal | $a \cdot b = 0$ |
| Cosine similarity | $\frac{a \cdot b}{\lVert a \rVert \lVert b \rVert}$, chỉ xét hướng |
| Matrix multiplication | Row trái nhân column phải, $AB \neq BA$ |
| Transpose | Đổi rows thành columns, $(AB)^T = B^TA^T$ |
| Symmetric matrix | $A = A^T$ |
| Determinant | $ad - bc$, bằng 0 thì singular |
| Trace | $a + d$ |
| Inverse | Đổi chỗ $a$, $d$, đổi dấu $b$, $c$, chia cho det |
| Rotation matrix | $\det = 1$, $R^{-1} = R^T$ |
| Eigenvalue, eigenvector | $Mv = \lambda v$, $\lambda^2 - \text{trace}\,\lambda + \det = 0$ |
| Harris response | $R = \det - \alpha\,\text{trace}^2$: corner, edge, flat |
| Homogeneous coordinates | $(x, y) \to (x, y, 1)$, $(x, y, w) \to (x/w, y/w)$ |
| Translation | Matrix 3×3 có $(t_x, t_y)$ ở column cuối |
| Least squares | $x = (A^TA)^{-1}A^Tb$, tổng bình phương residual nhỏ nhất |
| Outlier | Điểm sai hẳn, làm hỏng least squares |

# Đọc thêm

- Zico Kolter và các tác giả, *Linear Algebra Review and Reference*, tài liệu ôn của Stanford CS229: gọn, đủ mọi thứ bài này dùng.
- Gilbert Strang, MIT 18.06 Linear Algebra (MIT OpenCourseWare): bài giảng gốc nếu muốn học kỹ eigenvalue và least squares.
- 3Blue1Brown, *Essence of linear algebra*: video trực quan về matrix là transformation, determinant là diện tích.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), chương 2 (homogeneous coordinates, camera) và Appendix A (linear algebra, least squares).

Bài tiếp theo là 0.2: derivative, gradient và chain rule.
