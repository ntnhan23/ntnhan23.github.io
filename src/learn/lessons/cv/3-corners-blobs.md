---
title: "CV 3: Corner và blob"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Features"
summary: "Vì sao cần feature, ý tưởng cửa sổ dịch chuyển của Harris, từ E(u, v) tới ma trận M, đọc eigenvalue và ellipse, corner response R, thuật toán Harris từng bước, tính bất biến, rồi blob detection bằng LoG chuẩn hóa theo scale và DoG, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/3-corners-blobs-en"
---

Chụp hai tấm ảnh một dãy nhà, máy hơi xoay giữa hai lần bấm, rồi muốn ghép thành một tấm panorama. Máy tính không biết tấm nào nằm bên nào. Cách làm của mọi phần mềm ghép ảnh là: tìm vài chục điểm đặc biệt trên mỗi ảnh, tìm cặp điểm giống nhau giữa hai ảnh, rồi tính phép biến đổi đưa ảnh này chồng lên ảnh kia. Bài này lo bước đầu tiên: **điểm nào đáng chọn**. Câu trả lời là **corner** (góc) và **blob** (đốm), và ta sẽ đi từ một cửa sổ 3 nhân 3 tới thuật toán Harris và bộ dò blob theo scale.

> [!key] Bài này cần gì
> Bài [0.1](/learn/cv/0-1-vectors-matrices) (eigenvalue, eigenvector của ma trận 2 nhân 2), bài [0.2](/learn/cv/0-2-derivative-gradient) (gradient, xấp xỉ bằng hiệu), bài [0.5](/learn/cv/0-5-digital-images-convolution) (convolution, Gaussian blur) và Phần [2](/learn/cv/2-edges-contours) (Sobel, Laplacian, LoG). Ở mức A, bạn cần tự tính được bằng tay. Mức B cần hiểu và nhớ. Với mức C, đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta bắt đầu bằng cách chọn feature để ghép hai ảnh. Thử dịch một cửa sổ nhỏ trên ảnh, ta sẽ thấy vì sao Harris chọn corner. Dùng Taylor, ta đưa độ thay đổi trong cửa sổ về ma trận $M$, rồi đọc các hướng thay đổi nhanh và chậm qua eigenvalue và ellipse. Từ đó ta xây dựng corner response $R$ và thực hiện năm bước của thuật toán Harris. Ta lần lượt xoay ảnh, đổi sáng và phóng to để xem Harris còn tìm được những corner nào. Khi phóng to, ta sẽ thấy vì sao cần chọn scale. Ta xem hai edge gần nhau tạo thành blob như thế nào, rồi dùng scale-normalized LoG và DoG để tìm vị trí và characteristic scale của blob. Sau thẻ ghi nhớ, ta đi sâu hơn vào cách Shi-Tomasi chọn điểm để theo dõi, cách Harris-Laplace và affine adaptation xử lý thay đổi kích thước và góc nhìn, rồi cách detector học từ dữ liệu.

# Feature là gì

## Bài toán ghép ảnh

Một ví dụ mở đầu tốt là panorama stitching (ghép ảnh toàn cảnh), gồm ba bước:

1. **Extract features**: trên mỗi ảnh, tìm một tập điểm đặc biệt.
2. **Match features**: ghép cặp các điểm giống nhau giữa hai ảnh. Muốn so hai điểm thì phải mô tả vùng quanh nó bằng một vector, gọi là **descriptor** (Phần 4: SIFT, HOG), rồi đo khoảng cách giữa hai vector (Phần 5: similarity measures).
3. **Align images**: từ các cặp điểm, tính phép biến đổi giữa hai ảnh (Phần 7: homography, RANSAC).

Bài này chỉ làm bước 1. Một **feature** ở đây là một điểm (kèm theo một vùng nhỏ quanh nó) mà ta có thể tìm lại được trên ảnh khác.

## Thế nào là feature tốt (mức B)

> [!def] Bốn tính chất của feature tốt
> - **Repeatability**: cùng một điểm phải tìm lại được trên nhiều ảnh, dù ảnh bị xoay, phóng to thu nhỏ, đổi sáng.
> - **Saliency**: mỗi feature có vẻ ngoài riêng, đủ khác để không nhầm với điểm khác.
> - **Compactness and efficiency**: số feature ít hơn nhiều so với số pixel.
> - **Locality**: mỗi feature chỉ chiếm một vùng nhỏ, nên bị che một phần ảnh hay nền lộn xộn cũng không ảnh hưởng nhiều.

Thử từng loại điểm. Một pixel giữa nền trời xanh: xung quanh nó giống hệt mọi chỗ khác, không có saliency. Một pixel trên edge của mái nhà: trượt dọc theo edge thì chỗ nào trông cũng như nhau, nên chỉ biết nó nằm trên đường thẳng đó chứ không biết chỗ nào. Một pixel ở **góc** cửa sổ: lệch đi theo hướng nào cũng thấy khác. Đó là lý do người ta đi tìm corner.

> [!key] Tính chất then chốt của corner
> Quanh một corner, image gradient có **hai hướng trội trở lên**. Quanh một edge chỉ có một hướng trội. Ở vùng phẳng, gradient gần bằng 0.

# Ý tưởng Harris: cửa sổ dịch chuyển

## Nhìn qua một cửa sổ nhỏ

Harris và Stephens (1988) diễn đạt trực giác trên thành một phép thử: đặt một cửa sổ nhỏ lên ảnh, dịch nó đi một chút theo hướng $(u, v)$, xem độ sáng trong cửa sổ đổi bao nhiêu.

![Ba cửa sổ vàng trên ba vùng ảnh. Vùng phẳng: dịch hướng nào cũng không đổi. Edge ngang: dịch trái phải không đổi, dịch lên xuống đổi nhiều. Corner: dịch hướng nào cũng đổi nhiều.](figures/cv13-windows.svg)

- **Flat** (phẳng): dịch hướng nào cũng gần như không đổi.
- **Edge**: dịch dọc theo edge không đổi, dịch cắt ngang edge đổi nhiều.
- **Corner**: dịch hướng nào cũng đổi nhiều.

## Hàm E(u, v) (mức A)

Lượng thay đổi khi dịch cửa sổ đi $(u, v)$ đo bằng tổng bình phương độ chênh (sum of squared differences, SSD):

$$
E(u, v) = \sum_{x, y} w(x, y)\,\big[I(x + u, y + v) - I(x, y)\big]^2
$$

- $I(x, y)$ là độ sáng tại pixel $(x, y)$, $I(x+u, y+v)$ là độ sáng sau khi dịch.
- $w(x, y)$ là **window function**: hoặc bằng 1 trong cửa sổ và 0 ở ngoài (cửa sổ vuông), hoặc là một Gaussian (pixel gần tâm được tính nặng hơn). Harris dùng Gaussian.
- Bình phương để chênh lệch âm hay dương đều cộng vào, không triệt tiêu nhau.

> [!ex] Tính tay E(u, v) trên một ảnh nhỏ
> Ảnh 12 nhân 12 dưới đây có nền 0 và một khối sáng 10 ở góc dưới phải. Lấy ba cửa sổ 3 nhân 3 với $w = 1$: một ở vùng phẳng, một trên edge ngang ở mép trên của khối, một ngay góc khối.

![Ảnh 12 nhân 12: nền 0, góc dưới phải là một khối sáng 10. Ba cửa sổ 3 nhân 3: xanh ở vùng phẳng, vàng trên edge ngang, đỏ ngay góc khối. Bảng bên phải là E(u, v) của từng cửa sổ cho ba phép dịch.](figures/cv13-grid.svg)

Đọc bảng:

- Cửa sổ trên edge, dịch sang phải $(1, 0)$: cửa sổ dịch dọc theo edge, 9 pixel vẫn thấy đúng giá trị cũ, $E = 0$. Dịch xuống $(0, 1)$: hàng trên cùng của cửa sổ (đang là 0) nhận giá trị 10 của hàng bên dưới, 3 pixel đổi 10, $E = 3 \cdot 10^2 = 300$.
- Cửa sổ ở góc, dịch sang phải: cột trái của cửa sổ có 2 pixel đổi từ 0 sang 10, $E = 2 \cdot 100 = 200$. Dịch xuống cũng 200. Dịch chéo $(1, 1)$ được 500.
- Cửa sổ phẳng: luôn 0.

Đúng như trực giác: edge có một hướng $E = 0$, corner thì hướng nào $E$ cũng lớn.

Vấn đề là muốn biết một điểm có phải corner không, ta phải thử **mọi** hướng $(u, v)$. Bước tiếp theo biến cả hàm $E(u, v)$ thành một ma trận 2 nhân 2.

# Từ E(u, v) tới ma trận M

## Xấp xỉ Taylor (mức B)

Trong công thức của $E$, hai số $u, v$ nằm kẹt bên trong $I(x+u, y+v)$. Mỗi lần đổi hướng dịch là phải tính lại cả tổng. Muốn kéo $u, v$ ra ngoài, ta thay $I(x+u, y+v)$ bằng một biểu thức đơn giản hơn, trong đó $u, v$ chỉ xuất hiện dưới dạng phép nhân.

Với $(u, v)$ nhỏ, xấp xỉ bậc một (bài 0.2) cho:

$$
I(x + u, y + v) \approx I(x, y) + I_x(x, y)\,u + I_y(x, y)\,v
$$

với $I_x = \partial I / \partial x$ và $I_y = \partial I / \partial y$ là hai thành phần của gradient. Thay vào $E$, số hạng $I(x, y)$ triệt tiêu:

$$
E(u, v) \approx \sum_{x, y} w(x, y)\,\big(I_x u + I_y v\big)^2
$$

Khai triển bình phương: $(I_x u + I_y v)^2 = I_x^2 u^2 + 2 I_x I_y\,uv + I_y^2 v^2$. Viết gọn ba số hạng này dưới dạng ma trận:

$$
E(u, v) \approx \begin{bmatrix} u & v \end{bmatrix} M \begin{bmatrix} u \\ v \end{bmatrix},
\qquad
M = \sum_{x, y} w(x, y) \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}
$$

$M$ là **second moment matrix**, còn gọi là **structure tensor**. Với một cửa sổ và trọng số $w$ đã chọn, ta chỉ cần tính $M$ một lần từ các gradient trong cửa sổ. Mỗi lần muốn ước lượng $E$ theo một hướng khác, ta chỉ việc thay $u, v$ vào biểu thức trên.

Taylor cho ta một xấp xỉ bậc một của độ chênh giữa hai pixel. Trong SSD, ta **bình phương** độ chênh ấy. Vì vậy mỗi số hạng sau khi khai triển đều chứa $u^2$, $uv$ hoặc $v^2$. Biểu thức $[u\ v]\,M\,[u\ v]^T$ được gọi là **quadratic form** theo độ dịch $(u, v)$.

Ta cũng có thể dựng $M$ từng pixel một. Viết gradient thành vector cột $\nabla I = [I_x\ \ I_y]^T$. Nhân cột này với hàng $(\nabla I)^T$ được **outer product**. Hàng đầu là $I_x^2$, $I_x I_y$, hàng sau là $I_x I_y$, $I_y^2$. Nhân từng ma trận với trọng số của pixel rồi cộng lại, ta được $M$ ở trên. Khi $w = 1$ trong cửa sổ, viết gọn là $M = \sum \nabla I\,(\nabla I)^T$, với tổng lấy trên các pixel trong cửa sổ.

> [!tip] Kiểm tra lại bằng ví dụ trên
> Dùng hiệu tiến: $I_x(x, y) = I(x+1, y) - I(x, y)$, $I_y(x, y) = I(x, y+1) - I(x, y)$.
> - Cửa sổ góc: $I_x = 10$ ở 2 pixel cột trái, $I_y = 10$ ở 2 pixel hàng trên, không pixel nào có cả hai. Vậy $M = \begin{bmatrix} 200 & 0 \\ 0 & 200 \end{bmatrix}$.
> - Cửa sổ edge: $I_x = 0$ hết, $I_y = 10$ ở 3 pixel hàng trên. $M = \begin{bmatrix} 0 & 0 \\ 0 & 300 \end{bmatrix}$.
> - Cửa sổ phẳng: $M = 0$.
>
> Theo $M$: cửa sổ góc có $E(1, 0) \approx 200$, $E(0, 1) \approx 200$, $E(1, 1) \approx 200 + 0 + 200 = 400$. Hai giá trị đầu khớp đúng bảng. $E(1,1)$ thật là 500: Taylor chỉ là xấp xỉ, và ảnh bậc thang này không trơn. Nhưng kết luận về hướng nào đổi, hướng nào không thì vẫn đúng.

## Tính gradient bằng filter nào

> [!warn] Ký hiệu khác nhau
> Để tính forward difference $\partial f / \partial x \approx f(x+1, y) - f(x, y)$, ta cần lấy pixel bên phải trừ pixel hiện tại. Thứ tự hai hệ số trong mask tùy vào phép lọc. Gonzalez và Woods giải thích cách phân biệt **correlation** và **convolution** trong *Digital Image Processing*, chương 3.
> - Với correlation, đặt $[-1\ \ 1]$ lên hai pixel theo thứ tự từ trái sang phải rồi nhân từng ô và cộng. Tại chỗ độ sáng tăng từ 0 lên 10, ta được $10 - 0 = 10$.
> - Với convolution, dùng $[1\ \ {-1}]$ vì phép lọc lật kernel trước khi nhân. Kết quả vẫn là 10. Để lấy $\partial f / \partial y$, đặt mask theo cột, với $[1;\ -1]$ cho convolution và $[-1;\ 1]$ cho correlation.

Trong thực tế người ta làm mượt bằng Gaussian rồi dùng Sobel (Phần 2) để lấy $I_x$, $I_y$, vì hiệu đơn giản rất nhạy với noise. Ba thứ sau cũng sẽ dùng ở phần blob:

- Second-order filter $[1\ \ {-2}\ \ 1]$, tức $\partial^2 f / \partial x^2 \approx f(x+1, y) - 2f(x, y) + f(x-1, y)$, và bản cột cho $y$.
- Mask Laplacian $\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}$, là tổng của hai filter trên.
- Một Gaussian filter 5 nhân 5 với $\sigma = 1$.

> [!warn] Ký hiệu khác nhau
> Gonzalez và Woods trình bày cả hai quy ước dấu của Laplacian trong *Digital Image Processing*, chương 3. Ở đây ta cộng hai second derivative nên mask của $\nabla^2 f$ có $-4$ ở tâm và $1$ ở bốn ô kề. Nếu pixel ở tâm sáng hơn cả bốn ô kề, lấy tổng bốn ô ấy trừ đi bốn lần giá trị ở tâm sẽ cho kết quả âm. Đổi dấu toàn bộ mask cho ta $4$ ở tâm và $-1$ ở bốn ô kề. Khi đó response tại cùng pixel sẽ dương. Vị trí zero-crossing giữ nguyên, còn cực tiểu ở tâm blob sáng trở thành cực đại.

# Đọc ma trận M

## Trường hợp gradient thẳng trục (mức A)

Giả sử trong cửa sổ, mỗi gradient hoặc nằm ngang hoặc nằm dọc, không có cái nào xiên. Khi đó $I_x I_y = 0$ ở mọi pixel và

$$
M = \begin{bmatrix} \sum I_x^2 & 0 \\ 0 & \sum I_y^2 \end{bmatrix} = \begin{bmatrix} \lambda_1 & 0 \\ 0 & \lambda_2 \end{bmatrix}
$$

Hai eigenvalue chính là hai số trên đường chéo. (Trong một vùng nhỏ có thể bỏ qua $w$: coi $w = 1$ trong cửa sổ, như mọi ví dụ tính tay của bài này.)

- Cả hai nhỏ: ít gradient, vùng **phẳng**.
- Một lớn một nhỏ: gradient chỉ theo một hướng, **edge**. Ví dụ cửa sổ edge ở trên: $\lambda_1 = 0$, $\lambda_2 = 300$.
- Cả hai lớn: gradient theo cả hai hướng, **corner**. Ví dụ cửa sổ góc: $\lambda_1 = \lambda_2 = 200$.

Hai trục ảnh đã là hai hướng eigenvector của $M$, nên ta có thể giữ nguyên hệ trục. Trong cửa sổ edge ở trên, dịch ngang cho $E = 0$, còn dịch dọc một pixel cho $E \approx 300$. Nếu edge nằm xiên, hướng dọc theo edge cũng xiên theo. Muốn đọc được hai hướng ấy dễ như trên, ta cần xoay hệ trục.

## Trường hợp tổng quát: xoay về thẳng trục (mức B)

Edge xiên $45°$ thì $I_x I_y \ne 0$ và $M$ không chéo. Nhưng $M$ đối xứng, nên (bài 0.1) luôn viết được

$$
M = R^{-1} \begin{bmatrix} \lambda_1 & 0 \\ 0 & \lambda_2 \end{bmatrix} R
$$

với $R$ là một phép xoay (các cột của $R^{-1}$ là hai eigenvector, vuông góc với nhau). Ý nghĩa: luôn có một hệ trục xoay sao cho nhìn trong hệ đó, $M$ chéo. Nên mọi thứ ở mục trên vẫn đúng, chỉ cần thay "ngang, dọc" bằng "theo hai eigenvector".

> [!ex] Edge xiên 45°
> Một cửa sổ có 3 pixel với cùng gradient $(I_x, I_y) = (10, 10)$, các pixel khác bằng 0. Khi đó $M = \begin{bmatrix} 300 & 300 \\ 300 & 300 \end{bmatrix}$.
> Cả bốn ô đều lớn, nhìn qua tưởng là corner. Nhưng $\text{tr} = 600$, $\det = 90000 - 90000 = 0$, nên $\lambda_1 = 600$ và $\lambda_2 = 0$: một lớn, một bằng 0, đây là **edge**.
> Eigenvector của 600 là $(1, 1)/\sqrt{2}$, hướng cắt ngang edge. Eigenvector của 0 là $(1, -1)/\sqrt{2}$, hướng chạy dọc edge. Thử lại: $E(1, -1) \approx 300 - 600 + 300 = 0$.
> Bài học: đừng phân loại bằng cách nhìn các ô của $M$. Phải nhìn eigenvalue.

Còn một cách đọc eigenvalue không cần xoay trục. Với bước dịch dài 1 theo một hướng $d$ bất kỳ, $E \approx d^T M d$ luôn nằm giữa $\lambda_{min}$ và $\lambda_{max}$, và chạm hai đầu mút khi $d$ là eigenvector tương ứng. Vậy $\lambda_{min}$ là lượng thay đổi theo hướng **tệ nhất**. Corner là điểm mà ngay cả hướng tệ nhất cũng đổi nhiều, tức $\lambda_{min}$ lớn. Câu hỏi "phải thử mọi hướng" ở cuối mục trước giờ chỉ còn là tính hai con số.

Eigenvalue của ma trận $\begin{bmatrix} a & b \\ b & c \end{bmatrix}$ tính bằng

$$
\lambda_{1,2} = \frac{(a + c) \pm \sqrt{(a + c)^2 - 4(ac - b^2)}}{2}
$$

tức $\lambda = \frac{\text{tr} \pm \sqrt{\text{tr}^2 - 4 \det}}{2}$, với $\text{tr} = a + c$ và $\det = ac - b^2$.

## Ellipse của E(u, v) (mức B)

Eigenvalue là hai con số. Muốn nhìn chúng bằng hình, ta vẽ một đường mức của $E$: tập các $(u, v)$ có $[u\ v]\,M\,[u\ v]^T = \text{const}$. Lấy hằng số bằng 1 cho gọn. Tập các $(u, v)$ có $E(u, v) = 1$ là một **ellipse**. Theo hướng eigenvector của $\lambda$, nếu dịch một đoạn $t$ thì $E = \lambda t^2$, nên $E = 1$ khi $t = \lambda^{-1/2}$.

- Theo hướng của $\lambda_{max}$: trục ngắn, dài $\lambda_{max}^{-1/2}$. Đây là **hướng thay đổi nhanh nhất**.
- Theo hướng của $\lambda_{min}$: trục dài, dài $\lambda_{min}^{-1/2}$. Đây là **hướng thay đổi chậm nhất**.

![Đường mức E(u, v) = 1 của ba ma trận M. Phẳng: hai eigenvalue nhỏ, ellipse to. Edge ngang: ellipse dẹt, dài dọc theo edge. Corner: ellipse nhỏ và gần tròn.](figures/cv13-ellipse.svg)

Với edge, ellipse rất dài theo hướng của edge: dịch dọc edge phải đi rất xa mới thấy đổi. Với corner, ellipse nhỏ ở mọi phía. Hai số $(\lambda_{max})^{-1/2}$ và $(\lambda_{min})^{-1/2}$ hay được gọi là "axis lengths"; nói chính xác thì đó là hai **bán trục** (từ tâm ra tới ellipse).

> [!ex] Tính tay eigenvalue
> $M = \begin{bmatrix} 8 & 4 \\ 4 & 8 \end{bmatrix}$: $\text{tr} = 16$, $\det = 64 - 16 = 48$.
> $\lambda = \frac{16 \pm \sqrt{256 - 192}}{2} = \frac{16 \pm 8}{2}$, được $\lambda_1 = 12$, $\lambda_2 = 4$.
> Eigenvector của 12: $(1, 1)/\sqrt{2}$, hướng chéo $45°$, đổi nhanh nhất. Của 4: $(1, -1)/\sqrt{2}$.
> Hai eigenvalue cùng cỡ, đều lớn: corner.

# Corner response R

## Vì sao không dùng thẳng eigenvalue

Phân loại theo $\lambda_1, \lambda_2$ thì rõ, nhưng tính eigenvalue cần căn bậc hai cho từng pixel, và ta cần một **con số duy nhất** để so với ngưỡng. Harris dùng hai đại lượng tính được ngay từ $M$:

- $\det M = \lambda_1 \lambda_2 = ac - b^2$: chỉ lớn khi **cả hai** eigenvalue lớn.
- $\text{tr}\,M = \lambda_1 + \lambda_2 = a + c$: lớn khi **ít nhất một** eigenvalue lớn.

> [!def] Harris corner response
> $$
> R = \det(M) - \alpha\,\text{trace}(M)^2 = \lambda_1 \lambda_2 - \alpha(\lambda_1 + \lambda_2)^2
> $$
> với $\alpha$ là hằng số trong khoảng $0.04$ tới $0.06$. Nhiều tài liệu viết hằng số này là $k$: cùng một thứ.

## Đọc dấu của R (mức A)

- **Corner**, $\lambda_1 \approx \lambda_2 = \lambda$ lớn: $R = \lambda^2 - 4\alpha\lambda^2 = \lambda^2(1 - 4\alpha) > 0$ và lớn.
- **Edge**, $\lambda_1 \gg \lambda_2 \approx 0$: $R \approx 0 - \alpha\lambda_1^2 < 0$.
- **Flat**, cả hai nhỏ: $|R|$ nhỏ.

Số hạng trừ $\alpha\,\text{trace}^2$ là cái phạt edge: khi một eigenvalue áp đảo, trace bình phương lớn hơn hẳn tích nên $R$ âm. Hằng số $\alpha$ là số chọn theo kinh nghiệm, không suy ra từ lý thuyết: $\alpha$ càng lớn thì càng nhiều cửa sổ bị xếp vào edge.

![Mặt phẳng hai eigenvalue, trục log. Dải đỏ quanh đường chéo là corner, R dương. Hai vùng vàng sát hai trục là edge, R âm. Góc dưới trái là vùng phẳng.](figures/cv13-lambda.svg)

> [!tip] R đổi dấu ở đâu
> Hai vùng edge trong hình đối xứng nhau vì đổi chỗ hai eigenvalue vẫn cho cùng $R$. Xét nửa có $\lambda_1 \ge \lambda_2$ và $\lambda_1 > 0$. Đặt $r = \lambda_2 / \lambda_1$. Trên đường biên $R = 0$, ta có $\lambda_1 \lambda_2 = \alpha(\lambda_1 + \lambda_2)^2$. Chia hai vế cho $\lambda_1^2$ rồi chuyển vế, ta được $\alpha r^2 + (2\alpha - 1) r + \alpha = 0$.
> Với $\alpha = 0.05$, nghiệm trong đoạn từ 0 đến 1 xấp xỉ $0.056$. Dưới tỷ số này, $R < 0$. Ngay tại đường biên, eigenvalue lớn gấp gần 18 lần eigenvalue nhỏ. Muốn phân biệt với vùng phẳng, ta còn cần xem độ lớn của $R$.

> [!ex] Tính tay R
> Với $\alpha = 0.04$ và ba cửa sổ của ví dụ đầu bài:
> - Góc: $\det = 200 \cdot 200 = 40000$, $\text{tr} = 400$. $R = 40000 - 0.04 \cdot 160000 = 33600$. Corner.
> - Edge: $\det = 0$, $\text{tr} = 300$. $R = -0.04 \cdot 90000 = -3600$. Edge.
> - Phẳng: $R = 0$.

# Thuật toán Harris

## Năm bước (mức A)

Thuật toán gồm năm bước:

1. Làm mượt ảnh bằng Gaussian để giảm noise.
2. Tính gradient $I_x$, $I_y$ tại mỗi pixel (ví dụ bằng Sobel).
3. Tính ba ảnh $I_x^2$, $I_y^2$, $I_x I_y$, rồi cộng có trọng số trong cửa sổ quanh mỗi pixel (Harris dùng cửa sổ Gaussian). Được $M$ tại mỗi pixel.
4. Tính $R = \det M - \alpha (\text{trace}\,M)^2$ tại mỗi pixel.
5. Giữ các pixel có $R > T$ (ngưỡng), rồi chỉ giữ những pixel là **cực đại địa phương** của $R$ (lớn hơn hoặc bằng 8 hàng xóm trong ô 3 nhân 3). Đây là non-maximum suppression, giống ý tưởng ở Canny.

Khi tính từng bước, hãy để ý thông tin cần giữ lại cho bước kế tiếp.

- Ở bước 2, giữ riêng hai ảnh $I_x$ và $I_y$, kể cả dấu của từng giá trị. Gradient magnitude $\sqrt{I_x^2 + I_y^2}$ dùng trong Canny chỉ cho biết độ lớn. Hai gradient $(10, 0)$ và $(0, 10)$ đều có độ lớn 10. Gradient thứ nhất đóng góp vào ô trên trái của $M$, gradient thứ hai vào ô dưới phải. Để tính đúng hai ô ngoài đường chéo ở bước 3, ta còn phải giữ dấu của từng tích $I_x I_y$ khi cộng.
- Ở bước 4, chỉ cần tính $\det M$ và $\text{tr}\,M$ từ các ô của $M$ là có thể tính $R$. Khi tính tay, nếu đã tìm cả hai eigenvalue, ta có thể kiểm tra chéo bằng $\det = \lambda_1 \lambda_2$ và $\text{tr} = \lambda_1 + \lambda_2$.

Thuật toán có hai Gaussian khác nhau, đừng lẫn: một cái làm mượt ảnh trước khi lấy gradient (bước 1), một cái là window $w$ để cộng $I_x^2$, $I_y^2$, $I_x I_y$ (bước 3).

![Năm bước Harris trên một hình vuông sáng: ảnh, Ix bình phương sáng ở hai cạnh dọc, Iy bình phương sáng ở hai cạnh ngang, bản đồ R đỏ ở bốn góc và xanh dọc các cạnh, cuối cùng chỉ còn bốn điểm ở bốn góc.](figures/cv13-steps.svg)

Hình trên chạy thật thuật toán trên một ảnh 14 nhân 14. $I_x^2$ chỉ sáng ở hai cạnh dọc vì đó là chỗ độ sáng đổi theo $x$. $R$ âm (xanh) dọc các cạnh, dương (đỏ) ở bốn góc. Sau ngưỡng và non-maximum suppression còn đúng bốn điểm.

> [!tip] Vì sao phải cộng trong cửa sổ
> Nếu không cộng, $M$ tại một pixel là $\begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}$, có $\det = I_x^2 I_y^2 - (I_x I_y)^2 = 0$ luôn luôn. Một pixel đơn lẻ chỉ có một gradient, tức một hướng. Phải gom nhiều pixel lại thì mới thấy "hai hướng trội".

# Harris bất biến với gì

## Các kiểu biến đổi ảnh (mức B)

Ta muốn chụp cùng một cảnh hai lần, đổi góc chụp hay ánh sáng, mà detector vẫn tìm ra đúng những điểm tương ứng. Có hai nhóm biến đổi:

- **Geometric**: rotation (xoay), scale (phóng to thu nhỏ), affine (đúng khi camera gần orthographic và vật gần phẳng trong vùng nhỏ).
- **Photometric**: đổi sáng kiểu affine $I \to aI + b$ ($a$ đổi độ tương phản, $b$ đổi độ sáng chung).

## Rotation: bất biến

Xoay ảnh thì ellipse của $M$ xoay theo, nhưng hình dạng của nó (hai eigenvalue) giữ nguyên. $R$ chỉ phụ thuộc eigenvalue nên **không đổi khi xoay ảnh**.

Hãy hình dung ta đánh dấu một góc cửa sổ trên ảnh dãy nhà rồi xoay cả ảnh. Ta muốn detector tìm lại đúng góc cửa sổ ấy ở tọa độ mới. **Giá trị** $R$ tại góc đó giữ nguyên, gọi là invariant. **Vị trí** của góc xoay theo ảnh, gọi là covariant (hay equivariant). Trên lưới pixel, khi xoay ảnh ta thường phải nội suy độ sáng. Cửa sổ vuông cũng có thể bao lấy một tập pixel khác. Vì vậy $R$ trong thực tế chỉ gần bằng giá trị ban đầu. Cửa sổ Gaussian đối xứng tròn giúp giữ $R$ ổn định hơn khi xoay.

## Đổi sáng: bất biến một phần (mức A)

- $I \to I + b$: gradient không đổi (cộng hằng số thì đạo hàm vẫn vậy), nên $M$ và $R$ không đổi. **Bất biến**.
- $I \to aI$: gradient nhân $a$, $M$ nhân $a^2$, $\det M$ và $(\text{trace}\,M)^2$ đều nhân $a^4$, nên $R$ nhân $a^4$. Vị trí các cực đại không đổi, nhưng với **ngưỡng cố định** thì số điểm vượt ngưỡng thay đổi. **Chỉ bất biến một phần**.

> [!warn] Cực đại có thể vẫn ở chỗ cũ mà corner biến mất
> Giả sử một cực đại của $R$ vừa đủ cao để vượt ngưỡng. Cộng cùng một hằng số $b$ vào mọi pixel thì điểm ấy vẫn vượt ngưỡng. Nếu giảm contrast bằng cách nhân ảnh với $a$, trong đó $0 < a < 1$, mọi giá trị $R$ đều được nhân với cùng hệ số $a^4$. Điểm ấy vẫn cao hơn các điểm lân cận, nhưng có thể đã thấp hơn ngưỡng cố định. Khi đó bước 5 loại nó ngay trước khi so với hàng xóm.

## Scale: không bất biến

![Cùng một góc bo tròn ở hai tỷ lệ. Phóng to: mỗi cửa sổ chỉ thấy một đoạn gần thẳng, Harris gọi là edge. Thu nhỏ: cả góc lọt vào một cửa sổ, Harris gọi là corner.](figures/cv13-scale.svg)

Cửa sổ của Harris có kích thước cố định. Phóng ảnh lên đủ lớn thì một góc bo tròn trở thành một đường cong rất thoải; cửa sổ nào cũng chỉ thấy một đoạn gần thẳng, và Harris xếp tất cả vào loại edge. Vậy Harris **không bất biến với scale**. Muốn bất biến thì kích thước cửa sổ phải tự chỉnh theo kích thước của vật. Đó là việc của phần tiếp theo.

# Blob detection và scale selection

## Blob là hai edge đứng gần nhau (mức B)

**Blob** là một vùng gần tròn sáng hơn hoặc tối hơn xung quanh: một đốm, một chiếc lá, một cửa sổ nhìn xa. Một định nghĩa gọn: "blob = superposition of nearby edges". Cắt ngang một đốm sáng theo một đường thẳng, ta được một tín hiệu 1D hình hộp: một edge đi lên, rồi ngay cạnh là một edge đi xuống.

Ở Phần 2, lọc một edge bằng second derivative của Gaussian (bản 1D của LoG) cho ra một gợn sóng: một bướu dương ở phía tối, một bướu âm ở phía sáng, và zero-crossing nằm đúng edge. Tín hiệu hình hộp có hai edge nên cho hai gợn. Hai bướu âm của hai gợn đều nằm phía trong hộp.

- Khi $\sigma$ nhỏ so với bề rộng hộp, hai gợn đứng tách nhau, ở giữa hộp đáp ứng gần 0.
- Khi $\sigma$ lớn dần, hai bướu âm phía trong tiến lại gần và **chồng lên nhau** tại tâm hộp, cộng thành một cực trị sâu.

![Một hộp sáng từ −8 tới 8 lọc bằng đạo hàm bậc hai của Gaussian. σ = 2: hai gợn rời nhau ở hai edge. σ = 8: hai bướu âm phía trong chồng lên nhau thành một cực tiểu sâu ở tâm.](figures/cv13-ripple.svg)

Vậy cùng một bộ lọc nhưng đọc theo hai cách. Phần 2 dùng **zero-crossing** của LoG để tìm edge. Ở đây dùng **cực trị** của LoG để tìm blob, và cực trị đó mạnh nhất khi kích thước bộ lọc khớp với kích thước blob.

## Ý tưởng: thử nhiều kích thước, chọn cái khớp nhất

Ta convolve ảnh với LoG ở **nhiều** giá trị $\sigma$. Tại tâm mỗi blob, ta so sánh trị tuyệt đối của các response. Giá trị $\sigma$ cho trị tuyệt đối lớn nhất giúp ta ước lượng kích thước blob.

Thử lại với box 1D từ $-8$ đến $8$, nghĩa là nửa chiều rộng bằng 8. Ta lọc với $\sigma = 1, 2, 4, 8, 16$ và mong độ lớn response ở tâm đạt cực đại tại $\sigma = 8$. Có hai hiệu ứng cùng xảy ra. Khi $\sigma$ tăng, hai bướu âm tiến lại gần tâm. Đồng thời, biên độ của từng bướu **giảm dần khi $\sigma$ tăng**. Nếu so trực tiếp các giá trị trước khi chuẩn hóa, ta dễ chọn một $\sigma$ quá nhỏ. Để tách riêng hiệu ứng thứ hai, ta thử lọc một edge đứng riêng lẻ.

## Vì sao đáp ứng giảm theo σ (mức B)

Để thấy rõ, lấy tín hiệu đơn giản nhất có thể: một step edge 1D, $H(x) = 0$ khi $x < 0$ và $1$ khi $x \ge 0$. Lọc bằng đạo hàm Gaussian $g'_\sigma$. Theo derivative theorem of convolution (Phần 2):

$$
H * g'_\sigma = H' * g_\sigma = \delta * g_\sigma = g_\sigma
$$

vì đạo hàm của step là xung $\delta$. Kết quả là đúng một Gaussian, đỉnh tại $x = 0$ cao

$$
g_\sigma(0) = \frac{1}{\sigma\sqrt{2\pi}}
$$

$\sigma$ gấp đôi thì đỉnh còn một nửa, dù edge vẫn y nguyên.

![Step edge lọc bằng đạo hàm Gaussian ra một Gaussian, đỉnh 1 chia σ căn 2π: 0.399, 0.199, 0.100 với σ = 1, 2, 4. Nhân với σ thì cả ba bằng nhau.](figures/cv13-norm.svg)

## Scale normalization (mức A)

Sửa bằng cách nhân bù: đạo hàm bậc một của Gaussian nhân với $\sigma$, khi đó đỉnh là $1/\sqrt{2\pi}$ với mọi $\sigma$. Lý do chung: Gaussian rộng gấp đôi thì dốc thoải bằng nửa, nên mỗi lần lấy đạo hàm, biên độ mất một thừa số $1/\sigma$. Laplacian là đạo hàm **bậc hai**, mất $1/\sigma^2$, nên phải nhân bù với $\sigma^2$:

$$
\nabla^2_{norm}\,g = \sigma^2 \left( \frac{\partial^2 g}{\partial x^2} + \frac{\partial^2 g}{\partial y^2} \right)
$$

Đây là **scale-normalized LoG**. Nó đối xứng tròn, nên hợp để dò blob tròn trong 2D. Chạy lại thí nghiệm 1D ở trên: sau khi nhân $\sigma^2$, đáp ứng lớn nhất rơi đúng vào $\sigma = 8$.

## Characteristic scale (mức A)

> [!def] Characteristic scale
> Characteristic scale của một điểm là $\sigma$ làm trị tuyệt đối của scale-normalized LoG response tại điểm đó đạt cực đại (Lindeberg, 1998).

Với một **đĩa tròn** bán kính $r$, độ lớn của response tại tâm đạt cực đại khi

$$
\sigma = \frac{r}{\sqrt{2}}
$$

Ví dụ đĩa bán kính 8 pixel: $\sigma = 8 / \sqrt{2} \approx 5.66$.

> [!warn] Phân biệt box 1D và disk 2D
> Cùng một giá trị $r$ có hai ý nghĩa hình học. Trên một đường thẳng, $r$ là nửa chiều rộng của box. Trên ảnh, $r$ là bán kính của disk. Để biết khi nào trị tuyệt đối của response sau chuẩn hóa đạt cực đại ở tâm, ta xem chỗ filter đổi dấu có khớp với biên hay chưa.
> - Trong **1D**, second derivative của Gaussian đổi dấu tại $x = \pm\sigma$. Hai điểm ấy trùng với hai đầu box khi $\sigma = r$. Với box từ $-8$ đến $8$, ta được $\sigma = 8$.
> - Trong **2D**, LoG đổi dấu trên đường tròn bán kính $\sigma\sqrt{2}$. Đường tròn ấy trùng với mép disk khi $\sigma\sqrt{2} = r$, tức $\sigma = r/\sqrt{2}$. Với bán kính 8 pixel, ta được $\sigma \approx 5.66$.

![Độ lớn đáp ứng LoG tại tâm đĩa bán kính 6 theo σ. LoG thường đỉnh ở σ = 3, quá nhỏ. LoG nhân σ bình phương đỉnh ở σ ≈ 4.24. Hai đường vẽ theo hai thang khác nhau.](figures/cv13-curve.svg)

> [!tip] Vì sao là r / √2 (mức C)
> LoG 2D đổi dấu trên vòng tròn bán kính $\sigma\sqrt{2}$: bên trong âm, bên ngoài dương. Đáp ứng lớn nhất khi vòng đổi dấu này trùng với mép đĩa, tức $\sigma\sqrt{2} = r$. Tính đầy đủ: tích phân của $\sigma^2 \nabla^2 g$ trên đĩa bằng $-t\,e^{-t/2}$ với $t = r^2 / \sigma^2$. Hàm $t\,e^{-t/2}$ lớn nhất tại $t = 2$, đúng $\sigma = r / \sqrt{2}$. Nếu không nhân $\sigma^2$ thì đỉnh rơi vào $\sigma = r/2$, lệch về phía nhỏ như đường vàng.

Dấu: với blob **sáng** trên nền tối, đáp ứng tại tâm **âm** (hai bướu âm chồng nhau, như ở đầu phần này); blob tối thì dương. Nếu dùng mask Laplacian đổi dấu ($4$ ở giữa) thì ngược lại. Vì vậy người ta tìm cực đại của **bình phương** (hoặc trị tuyệt đối) đáp ứng.

## Scale-space blob detector (mức A)

1. Convolve ảnh với scale-normalized LoG ở nhiều scale $\sigma_1 < \sigma_2 < \dots$. Xếp các kết quả chồng lên nhau thành một khối ba chiều $(x, y, \sigma)$, gọi là **scale space**.
2. Tìm các cực đại của bình phương đáp ứng trong scale space: một điểm phải lớn hơn mọi hàng xóm của nó, cả trong ảnh lẫn theo trục $\sigma$.
3. Mỗi cực đại cho biết **có một blob** ở $(x, y)$,
4. và **kích thước** của nó (còn gọi là intrinsic scale): $\sigma$ tại cực đại, bán kính blob khoảng $\sigma\sqrt{2}$.

Con số 26 hàng xóm trong hình dưới là cách làm chuẩn của Lowe: so với 8 pixel cùng tầng và 9 pixel ở mỗi tầng kề.

![Ba tầng scale space chồng lên nhau. Pixel đỏ ở tầng giữa là blob nếu lớn hơn cả 26 hàng xóm: 8 cùng tầng, 9 tầng trên, 9 tầng dưới.](figures/cv13-space.svg)

## Difference of Gaussians (DoG) (mức A)

Tính LoG ở nhiều scale khá tốn. Lowe (SIFT, bài hội nghị 1999 và bài tạp chí 2004) dùng một xấp xỉ rẻ hơn:

$$
DoG = G(x, y, k\sigma) - G(x, y, \sigma) \approx (k - 1)\,\sigma^2 \nabla^2 G
$$

Tức là lấy hai ảnh đã blur bằng Gaussian ở hai scale liền nhau, $k\sigma$ và $\sigma$, rồi **trừ** nhau. Kết quả xấp xỉ đúng scale-normalized LoG, chỉ nhân thêm hằng số $(k - 1)$, mà hằng số này giống nhau ở mọi scale nên không ảnh hưởng chỗ cực đại. Vế phải hay được viết là $L = \sigma^2 (G_{xx} + G_{yy})$, cùng một thứ với $\sigma^2 \nabla^2 G$.

> [!tip] Thừa số (k − 1) ở đâu ra (mức C)
> Gaussian thỏa một đẳng thức: $\partial G / \partial \sigma = \sigma \nabla^2 G$ (đạo hàm theo $\sigma$ bằng $\sigma$ nhân Laplacian). Xấp xỉ đạo hàm theo $\sigma$ bằng hiệu của hai scale gần nhau:
> $$
> \frac{\partial G}{\partial \sigma} \approx \frac{G(x, y, k\sigma) - G(x, y, \sigma)}{k\sigma - \sigma}
> $$
> Nhân chéo: $G(k\sigma) - G(\sigma) \approx (k - 1)\sigma \cdot \sigma \nabla^2 G$, đúng công thức trên. Thừa số $\sigma^2$ tự xuất hiện, nên DoG đã chuẩn hóa theo scale sẵn, không cần nhân thêm gì.

![Lát cắt qua tâm của LoG đã chuẩn hóa (liền) và DoG chia k trừ 1 (đứt nét): hai đường gần trùng nhau.](figures/cv13-dog.svg)

Rẻ vì các ảnh blur ở nhiều scale đằng nào cũng phải tính để dựng pyramid, phép trừ thì gần như miễn phí. Detector của Lowe cho ra **vị trí, scale** và (Phần 4) **hướng** của mỗi keypoint.

## Bảng so sánh

| Detector | Illumination | Rotation | Scale | Viewpoint |
|---|---|---|---|---|
| Harris corner | Một phần | Có | Không | Không |
| Lowe 1999 (DoG) | Có | Có | Có | Không |

Harris chỉ bất biến một phần với illumination. Cộng $b$ vào mọi pixel giữ nguyên $R$, còn nhân ảnh với $a$ làm $R$ thay đổi theo $a^4$ và có thể làm thay đổi tập điểm vượt ngưỡng. Lowe 1999 (DoG) là detector của SIFT. Khi ta trừ hai ảnh đã blur để tính DoG, hằng số cộng vào cả hai ảnh sẽ triệt tiêu. Nhân cả hai ảnh với cùng một hệ số dương giữ nguyên thứ tự các giá trị DoG, nên vị trí cực trị giữ nguyên. Nếu lọc tiếp bằng ngưỡng contrast cố định, tập điểm giữ lại vẫn có thể thay đổi. Cả hai detector đều nhạy với viewpoint vì khi nhìn nghiêng, hình tròn biến thành ellipse mà cửa sổ Harris và LoG tròn đều không tự biến dạng theo.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> In a $3 \times 3$ window with $w = 1$, the gradients are
> $I_x = \begin{bmatrix} 0 & 0 & 0 \\ 0 & 2 & 2 \\ 0 & 0 & 0 \end{bmatrix}$, $I_y = \begin{bmatrix} 0 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 2 & 0 \end{bmatrix}$.
> (a) Compute $M$, its eigenvalues and the Harris response $R$ with $\alpha = 0.04$. Classify the window.
> (b) In which direction does $E(u, v)$ grow fastest?
> (c) The image is changed to $2I + 5$. What are the new $M$ and $R$?
> (d) Another window has $I_x = \begin{bmatrix} 0 & 0 & 0 \\ 2 & 2 & 2 \\ 0 & 0 & 0 \end{bmatrix}$, $I_y = \begin{bmatrix} 0 & 0 & 0 \\ 1 & 1 & 1 \\ 0 & 0 & 0 \end{bmatrix}$. Classify it.
> (e) A bright disk has radius 6 pixels. At which σ does the scale-normalized LoG peak? If the DoG levels are $\sigma = 2, 2.83, 4, 5.66$, which level picks it up?

## Lời giải

(a) Chỉ có ba pixel khác 0: $(I_x, I_y) = (2, 2)$, $(2, 0)$, $(0, 2)$.
$\sum I_x^2 = 4 + 4 = 8$, $\sum I_y^2 = 4 + 4 = 8$, $\sum I_x I_y = 4$.
$M = \begin{bmatrix} 8 & 4 \\ 4 & 8 \end{bmatrix}$, $\det = 48$, $\text{tr} = 16$, $\lambda = 12$ và $4$.
$R = 48 - 0.04 \cdot 256 = 48 - 10.24 = 37.76 > 0$. Hai eigenvalue cùng cỡ: corner.

(b) Theo eigenvector của $\lambda_{max} = 12$, tức $(1, 1)/\sqrt{2}$: hướng chéo $45°$.

(c) $+5$ không đổi gradient, $\times 2$ nhân gradient lên 2. $M' = 4M = \begin{bmatrix} 32 & 16 \\ 16 & 32 \end{bmatrix}$, $R' = 2^4 R = 16 \cdot 37.76 = 604.16$. Cực đại vẫn ở chỗ cũ, nhưng nếu giữ ngưỡng cố định thì kết quả có thể đổi.

(d) Ba pixel đều có $(I_x, I_y) = (2, 1)$. $M = \begin{bmatrix} 12 & 6 \\ 6 & 3 \end{bmatrix}$, $\det = 36 - 36 = 0$, $\text{tr} = 15$, $\lambda = 15$ và $0$. $R = -0.04 \cdot 225 = -9 < 0$: edge. Mọi gradient cùng hướng $(2, 1)$, edge chạy vuông góc với hướng đó.

(e) Đĩa là hình 2D nên $\sigma = r/\sqrt{2} = 6/\sqrt{2} \approx 4.24$. Tầng gần nhất là $\sigma = 4$ (cách 0.24, trong khi $5.66$ cách 1.42). Detector sẽ báo bán kính khoảng $4\sqrt{2} \approx 5.66$, hơi nhỏ hơn 6 vì các tầng scale thưa.

> [!warn] Hay sai
> - Quên cộng trong cửa sổ, tính $M$ từ một pixel (khi đó $\det = 0$ luôn).
> - Tính $\sum I_x I_y$ bằng $\sum I_x \cdot \sum I_y$. Phải nhân từng pixel rồi mới cộng.
> - Nhầm dấu: $R < 0$ là edge, không phải "không có gì".
> - Nói hướng của $\lambda_{min}$ là hướng thay đổi nhanh nhất. Ngược lại: $\lambda_{max}$.
> - Nói Harris bất biến hoàn toàn với ánh sáng.
> - Quên nhân $\sigma^2$ khi so đáp ứng LoG giữa các scale.
> - Viết $\sigma = r\sqrt{2}$ thay vì $r/\sqrt{2}$.
> - Nhìn bốn ô của $M$ đều lớn rồi kết luận corner. Edge xiên cũng cho bốn ô lớn, phải tính $\det$ hoặc eigenvalue.
> - Lấy $\sigma = 8$ từ thí nghiệm 1D để trả lời cho hình tròn bán kính 8. Hình tròn 2D: $8/\sqrt{2} \approx 5.66$.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải.

1. With $\alpha = 0.05$ and the rule "flat if $|R| < 100$", classify the windows with $M_1 = \begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix}$, $M_2 = \begin{bmatrix} 200 & 0 \\ 0 & 5 \end{bmatrix}$, $M_3 = \begin{bmatrix} 150 & 30 \\ 30 & 150 \end{bmatrix}$. For $M_2$, which way does the edge run?
2. A $3 \times 3$ window ($w = 1$) has $I_x = \begin{bmatrix} 0 & 1 & 2 \\ 0 & 1 & 0 \\ 0 & 0 & 0 \end{bmatrix}$ and $I_y = \begin{bmatrix} 0 & 1 & 0 \\ 0 & 1 & 1 \\ 0 & 0 & 0 \end{bmatrix}$. Compute $M$, its eigenvalues and $R$ with $\alpha = 0.04$.
3. For $M = \begin{bmatrix} 4 & 1 \\ 1 & 2 \end{bmatrix}$, use the quadratic approximation to compute $E(1, 0)$, $E(0, 1)$, $E(1, 1)$ and $E(1, -1)$. Find the eigenvalues, the direction of fastest change, and the two semi-axes of the ellipse $E(u, v) = 1$.
4. A pixel has $R = 50$ and the threshold is $T = 1000$. What is $R$ after the image is multiplied by 3? After 20 is added to every pixel instead? What does this say about Harris and illumination?
5. The plain (unnormalized) $|\text{LoG}|$ responses at the centre of a bright disk, times $10^4$, are $250, 601, 457, 280, 168$ for $\sigma = 2, 3, 4, 5, 6$. Normalize them. Which σ wins with and without normalization? What radius does the winner suggest, and what is the exact peak for that radius?

> [!sol] Câu 1
> $M_1$: $\det = 2$, $\text{tr} = 3$, $R = 2 - 0.05 \cdot 9 = 1.55$. Flat.
> $M_2$: $\det = 1000$, $\text{tr} = 205$, $R = 1000 - 0.05 \cdot 42025$ $= 1000 - 2101.25 = -1101.25$. Edge. $\lambda_1 = 200$ thuộc $I_x$: gradient nằm ngang, nên edge chạy **dọc**.
> $M_3$: $\det = 22500 - 900 = 21600$, $\text{tr} = 300$, $R = 21600 - 0.05 \cdot 90000 = 17100$. Corner ($\lambda = 180$ và $120$).

> [!sol] Câu 2
> Các pixel khác 0: $(1, 1)$, $(2, 0)$, $(1, 1)$, $(0, 1)$.
> $\sum I_x^2 = 1 + 4 + 1 = 6$, $\sum I_y^2 = 1 + 1 + 1 = 3$, $\sum I_x I_y = 1 + 0 + 1 + 0 = 2$.
> $M = \begin{bmatrix} 6 & 2 \\ 2 & 3 \end{bmatrix}$, $\det = 14$, $\text{tr} = 9$.
> $\lambda = \frac{9 \pm \sqrt{81 - 56}}{2} = \frac{9 \pm 5}{2}$: $7$ và $2$.
> $R = 14 - 0.04 \cdot 81 = 14 - 3.24 = 10.76$.
> Kiểm tra chéo: $7 \cdot 2 = 14 = \det$ và $7 + 2 = 9 = \text{tr}$. $R > 0$, hai eigenvalue cùng cỡ: nghiêng về corner (còn tùy ngưỡng).

> [!sol] Câu 3
> $E(u, v) \approx 4u^2 + 2uv + 2v^2$.
> $E(1, 0) = 4$, $E(0, 1) = 2$, $E(1, 1) = 4 + 2 + 2 = 8$, $E(1, -1) = 4 - 2 + 2 = 4$.
> $\text{tr} = 6$, $\det = 7$, $\lambda = 3 \pm \sqrt{2}$: $4.414$ và $1.586$.
> Eigenvector của $4.414$: $(4 - 4.414)v_1 + v_2 = 0$, tức $v_2 = 0.414\,v_1$, hướng $(0.924, 0.383)$, góc $22.5°$. Đổi nhanh nhất theo hướng này.
> Bán trục: $4.414^{-1/2} \approx 0.476$ (hướng nhanh), $1.586^{-1/2} \approx 0.794$ (hướng chậm).

> [!sol] Câu 4
> Nhân 3: gradient nhân 3, $M$ nhân 9, $R$ nhân $81$: $R = 4050 > 1000$, giờ thành corner.
> Cộng 20: gradient không đổi, $R = 50$, vẫn không phải corner.
> Harris bất biến với cộng hằng số, chỉ bất biến một phần với nhân hằng số (khi giữ ngưỡng cố định).

> [!sol] Câu 5
> Nhân $\sigma^2$: $250 \cdot 4 = 1000$, $601 \cdot 9 = 5409$, $457 \cdot 16 = 7312$, $280 \cdot 25 = 7000$, $168 \cdot 36 = 6048$.
> Có chuẩn hóa: thắng ở $\sigma = 4$. Không chuẩn hóa: thắng ở $\sigma = 3$ (lệch về scale nhỏ).
> Bán kính ước lượng $r \approx 4\sqrt{2} \approx 5.7$. Dùng bán kính ước lượng trước khi làm tròn thành $5.7$ thì đỉnh nằm đúng tại $\sigma = 4$. Các giá trị LoG đã cho được tính từ một đĩa bán kính 6, đỉnh đúng ở $6/\sqrt{2} \approx 4.24$, nằm giữa 4 và 5. Lưới $\sigma$ thưa nên bán kính ước lượng lệch một chút.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Feature tốt | Repeatability, saliency, compactness, locality |
| Corner | Gradient có hai hướng trội trở lên |
| SSD | $E(u, v) = \sum w\,[I(x+u, y+v) - I(x, y)]^2$ |
| Window | Vuông (1 trong, 0 ngoài) hoặc Gaussian |
| Taylor | $E \approx [u\ v]\,M\,[u\ v]^T$ |
| Second moment matrix | $M = \sum w \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}$ |
| Eigenvalue | Phẳng: hai cái nhỏ. Edge: một lớn một nhỏ. Corner: hai cái lớn |
| Ellipse $E = 1$ | Bán trục $\lambda^{-1/2}$, $\lambda_{max}$ là hướng đổi nhanh nhất |
| Harris R | $\det M - \alpha\,\text{tr}(M)^2$, $\alpha = 0.04$ tới $0.06$ |
| Dấu R | Corner $R > 0$ lớn, edge $R < 0$, phẳng $\lvert R \rvert$ nhỏ |
| Thuật toán | Gaussian, gradient, cộng trong cửa sổ, R, ngưỡng và cực đại 3 × 3 |
| Bất biến | Xoay: có. $I + b$: có. $aI$: một phần ($R \times a^4$). Scale: không |
| Scale normalization | Đạo hàm bậc 1 nhân $\sigma$, bậc 2 (LoG) nhân $\sigma^2$ |
| Blob | Hai edge gần nhau. LoG: zero-crossing cho edge, cực trị cho blob. Blob sáng: đáp ứng âm ở tâm |
| Characteristic scale | $\sigma$ làm trị tuyệt đối của response LoG chuẩn hóa đạt cực đại. Đĩa 2D bán kính $r$: $\sigma = r/\sqrt{2}$. Hình hộp 1D: $\sigma = r$ |
| Blob detector | LoG chuẩn hóa nhiều scale, cực đại của bình phương trong $(x, y, \sigma)$, 26 hàng xóm |
| DoG | $G(k\sigma) - G(\sigma) \approx (k - 1)\sigma^2 \nabla^2 G$, rẻ, dùng trong SIFT |

# Đi sâu hơn: Shi-Tomasi, chọn thẳng eigenvalue nhỏ

Shi và Tomasi (1994, "Good Features to Track") đề xuất bỏ công thức $R$ và dùng thẳng

$$
R_{ST} = \min(\lambda_1, \lambda_2)
$$

Lý do: một điểm chỉ tốt khi **eigenvalue nhỏ hơn** đủ lớn, tức là hướng thay đổi chậm nhất cũng đã đủ nhanh. Họ lập luận rằng tiêu chí này chính là điều kiện để bộ theo dõi Lucas-Kanade (KLT) giải ổn định ở điểm đó. Vì vậy hàm `goodFeaturesToTrack` của OpenCV dùng Shi-Tomasi, và đây là detector quen thuộc trong theo dõi điểm qua video. Trên mặt phẳng $(\lambda_1, \lambda_2)$, vùng corner của Shi-Tomasi là một góc vuông $\lambda_1 > T$, $\lambda_2 > T$, thay cho dải cong của Harris.

Một biến thể khác dùng một nửa harmonic mean của hai eigenvalue, $\det M / \text{tr}\,M = \frac{\lambda_1 \lambda_2}{\lambda_1 + \lambda_2}$ (Brown, Szeliski, Winder 2005), không cần chọn $\alpha$.

# Đi sâu hơn: Harris-Laplace và vùng affine

Harris định vị góc rất chính xác nhưng không biết scale. LoG biết scale nhưng thích blob hơn góc. **Harris-Laplace** (Mikolajczyk và Schmid, 2004) ghép hai cái: tìm điểm Harris ở nhiều scale, rồi chỉ giữ điểm nào mà scale-normalized LoG đạt cực đại theo $\sigma$ tại đúng scale đó. Kết quả là góc có kèm kích thước riêng.

Đi xa hơn, khi nhìn một mặt phẳng từ góc nghiêng, hình tròn biến thành ellipse. **Affine adaptation** dùng chính ma trận $M$: kéo giãn vùng quanh điểm sao cho hai eigenvalue của $M$ bằng nhau, tức là "làm tròn" ellipse lại. Vùng tìm được là một ellipse đi theo phối cảnh của mặt phẳng, nên gần như bất biến với viewpoint, ô cuối cùng còn trống trong bảng so sánh. Một detector vùng affine nổi tiếng khác là MSER (Matas và cộng sự, 2002): các vùng giữ nguyên hình dạng khi ta tăng dần ngưỡng nhị phân hóa ảnh.

# Đi sâu hơn: detector học từ dữ liệu

Harris và DoG là công thức viết tay. Từ khoảng 2016, người ta huấn luyện mạng CNN để tự tìm keypoint. Một ví dụ nổi bật là **SuperPoint** (DeTone, Malisiewicz, Rabinovich, 2018): mạng học trước trên ảnh tổng hợp có góc biết sẵn (tam giác, khối hộp), rồi tự gán nhãn ảnh thật bằng cách biến dạng ảnh bằng nhiều homography ngẫu nhiên, dò điểm trên từng phiên bản, đưa kết quả về lại ảnh gốc rồi gộp lại. Điểm nào được tìm lại nhiều lần thì thành nhãn. Chính là tiêu chí **repeatability** ở đầu bài, nhưng dùng làm tín hiệu huấn luyện. Mạng trả ra cùng lúc vị trí điểm và descriptor. Muốn hiểu phần này cần Phần 8 (CNN) trước.

# Đọc thêm

- C. Harris, M. Stephens. *A Combined Corner and Edge Detector*. Alvey Vision Conference, 1988. Bài báo gốc, 5 trang, đọc được.
- J. Shi, C. Tomasi. *Good Features to Track*. CVPR 1994.
- T. Lindeberg. *Feature Detection with Automatic Scale Selection*. IJCV 30(2), 1998. Nguồn của scale normalization và characteristic scale.
- D. Lowe. *Distinctive Image Features from Scale-Invariant Keypoints*. IJCV 60(2), 2004. Phần DoG ở mục 3.
- K. Mikolajczyk, C. Schmid. *Scale and Affine Invariant Interest Point Detectors*. IJCV 60(1), 2004.
- R. Szeliski. *Computer Vision: Algorithms and Applications*, bản 2 (2022), chương 7, mục 7.1 về điểm và patch.
- CMU 16-385 (Harris corner) và Cornell CS5670 (feature detection) có hình động minh họa cách tìm feature trên ảnh.
