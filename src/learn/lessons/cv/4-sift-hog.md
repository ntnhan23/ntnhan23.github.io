---
title: "CV 4: SIFT và HOG"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Features"
summary: "Vì sao so pixel thô không đủ, năm bước của SIFT (scale space, DoG, tinh chỉnh keypoint bằng Taylor và lọc edge bằng Hessian, gán hướng, descriptor 128 số), matching với ratio test, rồi HOG của Dalal và Triggs từ gradient tới vector 3780 số, kèm ví dụ tính tay."
lang: "vi"
translation: "cv/4-sift-hog-en"
---

Phần 3 tìm được những điểm đáng chọn trên ảnh: corner, blob, kèm cả kích thước $\sigma$ của chúng. Nhưng biết "ở đây có một điểm" thì chưa ghép được hai ảnh. Ta còn phải trả lời: **điểm này trên ảnh A là điểm nào trên ảnh B?** Slide gọi đây là bài toán **correspondence**. Giải được nó thì ta tìm lại được một vật trong nhiều ảnh, hoặc bám theo vật qua các frame của video để suy ra chuyển động. Muốn vậy, mỗi điểm cần một tấm "chứng minh thư": một vector mô tả vùng quanh nó, sao cho cùng một chỗ trên vật thì cho vector gần giống nhau, dù ảnh bị xoay, phóng to hay đổi sáng. Vector đó gọi là **descriptor**. Bài này học hai descriptor nổi tiếng nhất trước thời deep learning: **SIFT** (Lowe, bản đầy đủ năm 2004) để ghép điểm, và **HOG** (Dalal và Triggs, 2005) để mô tả cả một khung hình khi dò người.

> [!key] Bài này cần gì
> Phần [3](/learn/cv/3-corners-blobs) (scale space, LoG, DoG, ma trận $M$ của Harris), bài [0.2](/learn/cv/0-2-derivative-gradient) (gradient, Taylor), bài [0.5](/learn/cv/0-5-digital-images-convolution) (Gaussian blur), Phần [5](/learn/cv/5-similarity-measures) (khoảng cách giữa hai vector, $L_1$, $L_2$). Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc qua.

> [!tip] Lộ trình
> Vì sao so pixel thô không đủ. SIFT năm bước: scale space, DoG và cực trị, tinh chỉnh và lọc keypoint, gán hướng, dựng descriptor 128 số. Matching bằng nearest neighbour và ratio test. Sau đó HOG: gradient, histogram theo cell, chuẩn hóa theo block, vector cho cả window, linear SVM. Sau thẻ ghi nhớ có ba phần mở rộng ngoài chương trình: RootSIFT, các descriptor nhanh SURF và ORB, và HOG đã dẫn tới đâu.

# Vì sao cần descriptor

## So pixel thô thì sao

Cách ngây thơ nhất: lấy một patch 16 nhân 16 pixel quanh mỗi điểm, xếp thành vector 256 số, rồi so hai patch bằng SSD (tổng bình phương độ chênh). Cách này hỏng ngay khi:

- **Đổi sáng**: ảnh B sáng hơn ảnh A đúng 20 đơn vị. Mỗi pixel lệch 20, SSD $= 256 \cdot 20^2 = 102400$, dù đó là cùng một chỗ.
- **Xoay**: ảnh B xoay $90°$. Pixel ở góc trên trái của patch A giờ nằm ở góc trên phải của patch B. So từng ô với nhau thì lệch hết.
- **Lệch vài pixel**: điểm dò được trên ảnh B lệch 1 tới 2 pixel so với chỗ thật. So từng ô thì các cạnh sắc lệch nhau, SSD tăng vọt.
- **Đổi kích thước**: vật trên ảnh B to gấp đôi, patch 16 nhân 16 chỉ phủ một phần tư vùng tương ứng.

Ý tưởng của cả SIFT lẫn HOG là: **đừng lưu độ sáng, hãy lưu hướng của gradient, và đếm chúng thành histogram trên từng ô nhỏ**. Gradient không đổi khi cộng sáng. Histogram không quan tâm gradient nằm ở pixel nào trong ô, nên lệch vài pixel cũng không sao. Còn xoay và scale thì SIFT xử lý bằng cách đo hướng và kích thước của từng điểm rồi chuẩn hóa theo đó.

## SIFT hứa gì (mức B)

Theo slide, SIFT (Scale Invariant Feature Transform) chọn feature:

- **bất biến** với scale và rotation,
- **bất biến một phần** với thay đổi ánh sáng và góc nhìn 3D,
- định vị tốt cả trong không gian lẫn tần số, nên chịu được noise, nền rối và bị che một phần,
- **rất đặc trưng**: một feature so với cả kho feature lớn vẫn tìm đúng cặp với xác suất cao.

Slide so với các phương pháp trước đó. Harris (Phần 3) tìm những chỗ có gradient lớn theo mọi hướng, nhưng nhạy với scale: phóng to ảnh thì corner biến thành một đường cong thoai thoải và Harris không còn nhận ra. Chưa phương pháp nào bất biến hoàn toàn với affine. SIFT cũng không, nhưng chịu được thay đổi affine và góc nhìn 3D đáng kể.

Slide chia SIFT thành năm bước, và bài này đi đúng thứ tự đó:

1. Constructing the scale space: dựng ảnh ở nhiều mức blur.
2. Laplacian of Gaussian approximation: dùng DoG thay cho LoG, rồi tìm cực trị.
3. Keypoint localization: tinh chỉnh vị trí và lọc điểm kém ổn định.
4. Orientation assignment: gán hướng cho mỗi keypoint.
5. SIFT construction: dựng descriptor 128 số.

Hai bước đầu trả lời "điểm ở đâu, to cỡ nào". Bước 3 dọn dẹp. Hai bước cuối trả lời "quanh điểm đó trông ra sao".

![Năm bước của SIFT: scale space, DoG và cực trị so với 26 hàng xóm, tinh chỉnh bằng Taylor và lọc, gán hướng bằng histogram 36 bin, descriptor 128 số.](figures/cv14-steps.svg)

# Bước 1: Scale space

## Ảnh ở nhiều mức blur (mức A)

Ta muốn tìm điểm ổn định qua **mọi** scale, nên cần xem ảnh ở nhiều mức chi tiết. Kernel dùng để tạo các mức đó là Gaussian (Phần 3 đã giải thích vì sao blur Gaussian ứng với "nhìn từ xa"). Mỗi ảnh trong scale space là

$$
L(x, y, \sigma) = G(x, y, \sigma) * I(x, y)
$$

với $G(x, y, \sigma)$ là Gaussian có độ rộng $\sigma$ và $I$ là ảnh gốc.

## Octave (mức A)

Blur mãi ở cùng kích thước ảnh thì tốn: $\sigma$ lớn cần kernel rất to. SIFT chia scale space thành các **octave**. Trong một octave, $\sigma$ tăng từ $\sigma_0$ lên gấp đôi. Hết một octave thì lấy ảnh có $\sigma = 2\sigma_0$, **bỏ bớt mỗi pixel thứ hai** (ảnh nhỏ còn một nửa mỗi chiều), và bắt đầu octave mới. Ảnh nhỏ đi một nửa thì một Gaussian $\sigma$ trên ảnh nhỏ tương đương $2\sigma$ trên ảnh lớn, nên kernel không phải to thêm.

- Muốn chia mỗi octave thành $s$ bước đều nhau (theo tỷ lệ), mỗi bước nhân $\sigma$ với $k = 2^{1/s}$.
- Mỗi octave cần $s + 3$ ảnh Gaussian, cho ra $s + 2$ ảnh DoG. Cực trị chỉ tìm ở $s$ tầng DoG giữa, vì mỗi tầng cần một tầng trên và một tầng dưới để so.
- Lowe dùng $s = 3$, $\sigma_0 = 1.6$, và **phóng ảnh gốc lên gấp đôi** để làm ảnh đầu của octave thứ nhất (để không mất các chi tiết nhỏ nhất). Slide ghi bước này hai lần: "we double the size of original image to generate the seed of the first octave" và "supersample original image".

> [!ex] Tính tay các σ của một octave
> $s = 3$: $k = 2^{1/3} \approx 1.26$. Sáu ảnh Gaussian có
> $\sigma = 1.6,\ 2.02,\ 2.54,\ 3.20,\ 4.03,\ 5.08$.
> Trừ từng cặp liền nhau được 5 ảnh DoG. Ảnh $\sigma = 3.20 = 2 \cdot 1.6$ được lấy mẫu cách một pixel để làm ảnh đầu của octave 2, nơi $\sigma$ lại chạy từ 3.2 tới khoảng 10.2 nếu tính theo kích thước ảnh của octave 1.

![Scale space với s = 3 và σ₀ = 1.6: octave 1 có 6 ảnh Gaussian, trừ ra 5 DoG; ảnh σ = 3.2 lấy mẫu cách một pixel thành ảnh đầu của octave 2, nhỏ bằng một nửa.](figures/cv14-octaves.svg)

Trang "Keypoint Selection" của slide gom hai bước đầu thành một quy trình. Nên thuộc quy trình này vì nó là câu trả lời gọn cho câu hỏi "SIFT tìm keypoint thế nào":

1. Supersample ảnh gốc (phóng gấp đôi).
2. Tính các ảnh blur với các $\sigma$ khác nhau cho cả octave.
3. Trừ các ảnh liền nhau để được các ảnh DoG của octave.
4. Lấy ảnh có $2\sigma$ của octave hiện tại, subsample, rồi lặp lại bước 2 và 3 cho octave sau.
5. Ở mỗi octave, tìm cực trị của DoG so với các pixel hàng xóm.

> [!warn] Cách slide ghi
> Slide ghi "scale-space is generated by a scale of σ for G(x, y, kσ) in one octave" và bước 4 là "subsample image 2σ of current octave". Ý là: trong một octave, ta nhân $\sigma$ dần với $k$. Ảnh được lấy mẫu để sang octave mới là ảnh có $\sigma$ gấp đôi $\sigma$ đầu octave, không phải "lấy mẫu với bước $2\sigma$".
> Slide cũng viết công thức là $L(x, y, k\sigma) = G(x, y, k\sigma) * I(x, y)$, tức đã thay sẵn $k\sigma$ vào chỗ $\sigma$. Đó vẫn là cùng một định nghĩa.

> [!warn] Hình trong slide dùng k = √2
> Hình "Images of process" của slide ghi các mức $\sigma,\ \sqrt{2}\sigma,\ 2\sigma,\ 2\sqrt{2}\sigma,\ 4\sigma$ cho octave đầu: 5 ảnh Gaussian và 4 ảnh DoG. Đó là trường hợp $s = 2$, $k = \sqrt{2}$ (đúng công thức $s + 3 = 5$, $s + 2 = 4$). Bài báo của Lowe thì chọn $s = 3$ sau khi thử nghiệm. Hai cách không mâu thuẫn. Đề cho $s$ bao nhiêu thì cứ thay vào $k = 2^{1/s}$, $s + 3$ và $s + 2$. Câu 1 ở phần tự kiểm tra làm đúng trường hợp $s = 2$ của hình này.

# Bước 2: DoG và cực trị

## Difference of Gaussians (mức A)

Có scale space rồi, ta cần một phép đo "ở đây, tại scale này, có blob không". Phần 3 dùng scale-normalized LoG cho việc đó và đã giới thiệu DoG như một xấp xỉ rẻ của nó. SIFT dùng chính DoG:

$$
D(x, y, \sigma) = \big(G(x, y, k\sigma) - G(x, y, \sigma)\big) * I(x, y)
$$

$$
D(x, y, \sigma) = L(x, y, k\sigma) - L(x, y, \sigma)
$$

Dòng hai có được vì convolution phân phối với phép trừ: blur bằng hiệu hai Gaussian cũng là hiệu của hai ảnh đã blur.

Slide nêu hai lý do dùng DoG:

1. **Rẻ**: các ảnh $L$ đằng nào cũng cần cho các bước sau, nên $D$ chỉ là một phép trừ ảnh.
2. **Gần đúng scale-normalized LoG** $\sigma^2 \nabla^2 G$, thứ cần cho bất biến scale thật sự (Phần 3).

## Vì sao DoG gần σ²∇²G (mức B)

Gaussian thỏa **phương trình truyền nhiệt** (heat diffusion equation):

$$
\frac{\partial G}{\partial \sigma} = \sigma \nabla^2 G
$$

Ý nghĩa trực quan: tăng $\sigma$ một chút thì ảnh blur thêm, giống nhiệt lan dần ra xung quanh. Vế trái là "ảnh đổi bao nhiêu khi tăng $\sigma$", vế phải là Laplacian, đúng thứ ta cần. Xấp xỉ đạo hàm theo $\sigma$ bằng hiệu giữa hai scale liền nhau:

$$
\sigma \nabla^2 G = \frac{\partial G}{\partial \sigma} \approx \frac{G(x, y, k\sigma) - G(x, y, \sigma)}{k\sigma - \sigma}
$$

Nhân hai vế với $(k\sigma - \sigma) = (k-1)\sigma$:

$$
G(x, y, k\sigma) - G(x, y, \sigma) \approx (k - 1)\,\sigma^2 \nabla^2 G
$$

Hằng số $(k - 1)$ giống nhau ở mọi scale nên không làm lệch vị trí cực trị. Sai số xấp xỉ tiến về 0 khi $k \to 1$. Lowe thấy trong thực tế sai số này gần như không ảnh hưởng tới độ ổn định của keypoint, kể cả khi $k$ khá lớn như $\sqrt{2}$.

## Tìm cực trị (mức A)

Một sample $X$ trong ảnh DoG là **keypoint ứng viên** nếu nó **lớn nhất hoặc nhỏ nhất** so với cả **26 hàng xóm**: 8 pixel quanh nó cùng tầng, 9 pixel tầng $\sigma$ nhỏ hơn và 9 pixel tầng $\sigma$ lớn hơn (xem hình 26 hàng xóm ở Phần 3). Lấy cả cực đại lẫn cực tiểu vì blob sáng cho DoG âm, blob tối cho DoG dương. Slide ghi "in each octave": việc so chỉ diễn ra giữa các tầng DoG của cùng một octave, vì octave khác có kích thước ảnh khác.

Phép kiểm tra này rẻ: đa số sample bị loại sau vài phép so đầu tiên.

# Bước 3: Keypoint localization

## Vấn đề

Cực trị tìm trên lưới cho vị trí chỉ chính xác tới một pixel và một tầng scale, mà ở các octave cao một pixel ứng với 2, 4, 8 pixel ảnh gốc. Hơn nữa, như slide nói, nếu dùng thẳng các cực trị này thì số keypoint trong một ảnh rất lớn, trong đó có nhiều điểm yếu (contrast thấp) hoặc nằm trên edge. Bước này làm hai việc: **tinh chỉnh vị trí** và **lọc bỏ điểm không ổn định**.

## Tinh chỉnh bằng khai triển Taylor (mức A)

Khai triển $D$ quanh sample tới bậc hai, với $\mathbf{x} = (x, y, \sigma)^T$ là độ lệch so với sample:

$$
D(\mathbf{x}) = D + \frac{\partial D}{\partial \mathbf{x}}^T \mathbf{x} + \frac{1}{2}\,\mathbf{x}^T \frac{\partial^2 D}{\partial \mathbf{x}^2}\,\mathbf{x}
$$

Đây là một parabola (trong 3 chiều) xấp xỉ $D$ quanh sample. Lấy đạo hàm theo $\mathbf{x}$ và cho bằng 0 để tìm đỉnh:

$$
\hat{\mathbf{x}} = -\left(\frac{\partial^2 D}{\partial \mathbf{x}^2}\right)^{-1} \frac{\partial D}{\partial \mathbf{x}}
$$

Đạo hàm bậc một và bậc hai tính bằng hiệu giữa các sample hàng xóm. Trong 1D, công thức gọn lại thành $\hat{x} = -D' / D''$. Đây chính là bước Newton quen thuộc: xấp xỉ hàm bằng parabola rồi nhảy tới đỉnh parabola.

> [!warn] Ký hiệu của slide
> Slide viết đỉnh là $\bar{x}$ (gạch ngang), bài báo của Lowe viết $\hat{\mathbf{x}}$ (dấu mũ). Hai ký hiệu là một. Trong công thức, $D$ và các đạo hàm đều lấy **tại sample**, còn $\mathbf{x}$ là độ lệch tính từ sample, không phải tọa độ trong ảnh.

> [!ex] Tính tay trong 1D
> Ba sample DoG liền nhau theo $x$: $D(-1) = 0.20$, $D(0) = 0.30$, $D(+1) = 0.26$.
> $D' \approx \frac{0.26 - 0.20}{2} = 0.03$ (central difference).
> $D'' \approx 0.26 - 2(0.30) + 0.20 = -0.14$.
> $\hat{x} = -\frac{0.03}{-0.14} \approx 0.214$: đỉnh thật lệch 0.214 pixel về bên phải.

![Ba sample 0.20, 0.30, 0.26 và parabola đi qua chúng. Đỉnh thật ở x̂ = 0.214, giá trị 0.3032.](figures/cv14-taylor.svg)

Nếu một thành phần của $\hat{\mathbf{x}}$ lớn hơn 0.5, đỉnh thật nằm gần một sample khác hơn: Lowe dời sang sample đó và làm lại.

## Lọc điểm contrast thấp (mức A)

Ở bước 2, mỗi cực trị chỉ cần lớn hơn hàng xóm, dù chỉ nhỉnh hơn một chút. Một gợn noise trên vùng phẳng cũng qua được. Ta loại chúng bằng độ lớn của $D$ tại đỉnh. Thay $\hat{\mathbf{x}}$ vào khai triển thì số hạng bậc hai đúng bằng trừ một nửa số hạng bậc một, nên giá trị tại đỉnh là

$$
D(\hat{\mathbf{x}}) = D + \frac{1}{2} \frac{\partial D}{\partial \mathbf{x}}^T \hat{\mathbf{x}}
$$

Nếu $|D(\hat{\mathbf{x}})| < 0.03$ thì điểm quá mờ, dễ bị noise làm sai: **bỏ**. Ngưỡng 0.03 của Lowe giả định độ sáng ảnh đã đưa về khoảng 0 tới 1. Với ảnh 0 tới 255, ngưỡng tương đương là $0.03 \times 255 \approx 7.65$. Slide chỉ ghi "the absolute value of D is less than 0.03" mà không nhắc điều này.

Ví dụ trên: $D(\hat{x}) = 0.30 + \frac{1}{2}(0.03)(0.214) \approx 0.3032 > 0.03$: giữ.

## Lọc điểm nằm trên edge (mức A)

DoG cho đáp ứng mạnh dọc theo edge, dù vị trí trên edge rất kém xác định: trượt dọc edge thì $D$ gần như không đổi, chỉ cần một chút noise là keypoint chạy đi chỗ khác. Ta nhận ra những điểm này bằng **độ cong chính** (principal curvature): cắt ngang edge thì $D$ cong mạnh, dọc theo edge thì gần như phẳng. Một blob thật thì cong mạnh theo cả hai hướng.

> [!warn] Slide ghi "perpendicular to the edge"
> Slide viết: "a large principal curvature across the edge but a small principal of curvature perpendicular to the edge". Đọc từng chữ thì vô lý, vì "across the edge" và "perpendicular to the edge" là cùng một hướng. Câu gốc của Lowe là "a large principal curvature across the edge but a small one in the perpendicular direction": độ cong **lớn khi cắt ngang** edge và **nhỏ khi đi dọc** edge.

Độ cong của $D$ tại điểm đo bằng **Hessian** 2 nhân 2 (các đạo hàm bậc hai, tính bằng hiệu hàng xóm):

$$
H = \begin{bmatrix} D_{xx} & D_{xy} \\ D_{xy} & D_{yy} \end{bmatrix}
$$

Hai eigenvalue của $H$ tỷ lệ với hai độ cong chính. Gọi $\alpha$ là eigenvalue lớn hơn, $\beta$ là eigenvalue nhỏ hơn. Giống Harris, ta không cần tính eigenvalue, chỉ cần **tỷ số** $r = \alpha / \beta$ (slide viết $\alpha = r\beta$):

$$
\text{Tr}(H) = D_{xx} + D_{yy} = \alpha + \beta
$$

$$
\text{Det}(H) = D_{xx} D_{yy} - D_{xy}^2 = \alpha\beta
$$

Chia bình phương của trace cho det thì $\beta$ triệt tiêu, chỉ còn $r$:

$$
\frac{\text{Tr}(H)^2}{\text{Det}(H)} = \frac{(\alpha + \beta)^2}{\alpha\beta} = \frac{(r\beta + \beta)^2}{r\beta^2} = \frac{(r + 1)^2}{r}
$$

Biểu thức $(r+1)^2 / r$ nhỏ nhất bằng 4 khi $r = 1$ (hai độ cong bằng nhau) và tăng dần khi $r$ lớn. Lowe chọn $r = 10$: **giữ** keypoint nếu

$$
\frac{\text{Tr}(H)^2}{\text{Det}(H)} < \frac{(10 + 1)^2}{10} = 12.1
$$

và bỏ nếu vượt. Nếu $\text{Det}(H) < 0$ thì hai độ cong trái dấu (điểm yên ngựa), cũng bỏ.

![Tr(H) bình phương chia Det(H) theo tỷ số r: nhỏ nhất 4 khi r = 1, ngưỡng 12.1 khi r = 10. Trên ngưỡng giống edge, bỏ.](figures/cv14-edge.svg)

> [!warn] Slide ghi ngược dấu bất đẳng thức
> Slide viết "In practice, we utilize r = 10 to **reject** keypoints if" rồi tới bất đẳng thức
> $$
> \frac{\text{Tr}(H)^2}{\text{Det}(H)} \le \frac{(r+1)^2}{r}
> $$
> Bất đẳng thức này thật ra là điều kiện để **giữ**. Bài báo của Lowe (mục 4.1) viết: kiểm tra xem tỷ số có **nhỏ hơn** ngưỡng không, nhỏ hơn thì giữ, lớn hơn thì bỏ. Tự kiểm chứng được: tỷ số nhỏ nhất (bằng 4) là khi hai độ cong bằng nhau, tức điểm tốt nhất. Nếu "bỏ khi nhỏ hơn" thì ta bỏ đúng những điểm tốt nhất. Đi thi cứ ghi "giữ nếu nhỏ hơn 12.1, bỏ nếu lớn hơn", và có thể chú thêm rằng slide ghi ngược.

> [!ex] Tính tay phép thử edge
> $H = \begin{bmatrix} 1 & 0.1 \\ 0.1 & 0.8 \end{bmatrix}$: $\text{Tr} = 1.8$, $\text{Det} = 0.8 - 0.01 = 0.79$, tỷ số $= 3.24 / 0.79 \approx 4.10 < 12.1$. Giữ.
> $H = \begin{bmatrix} 1.2 & 0.1 \\ 0.1 & 0.05 \end{bmatrix}$: $\text{Tr} = 1.25$, $\text{Det} = 0.06 - 0.01 = 0.05$, tỷ số $= 1.5625 / 0.05 = 31.25 > 12.1$. Bỏ, đây là edge.

Trang "Example" của slide (ảnh Einstein) cho thấy ba giai đoạn: mọi cực trị của DoG, sau khi bỏ điểm contrast thấp, và sau khi bỏ điểm trên edge. Mỗi lần lọc số điểm giảm rõ. Trong ví dụ của chính Lowe trên một ảnh $233 \times 189$ pixel: 832 cực trị ban đầu, còn 729 sau phép thử contrast, còn 536 sau phép thử edge.

> [!tip] Giống và khác Harris
> Cùng ý "hai hướng đều phải đổi mạnh", cùng mẹo dùng trace và det thay cho eigenvalue. Khác ở ma trận: Harris dùng $M$ gồm **tích các đạo hàm bậc một** cộng trong cửa sổ, SIFT dùng Hessian gồm **đạo hàm bậc hai** của $D$ tại một điểm.

# Bước 4: Gán hướng

## Vì sao cần hướng (mức A)

Đến đây mỗi keypoint có vị trí $(x, y)$ và scale $\sigma$. Nếu ta gán thêm cho nó một **hướng** $\theta$, rồi đo mọi thứ ở bước sau **tương đối với hướng đó**, thì xoay ảnh sẽ xoay cả hướng lẫn vùng đo theo, và descriptor không đổi. Đó là cách SIFT có bất biến rotation. Slide ghi hai công dụng của hướng: làm matching bất biến với rotation, và giúp quyết định ảnh mẫu (training image) có thật sự nằm trong ảnh cần kiểm tra (test image) hay không.

Hướng phải là thứ **đo được từ chính ảnh** và xoay theo ảnh. Lựa chọn tự nhiên là hướng gradient chiếm ưu thế quanh keypoint.

## Gradient tại mỗi pixel (mức A)

Dùng ảnh Gaussian $L$ có scale gần với scale của keypoint nhất (để mọi phép đo đều theo đúng kích thước của nó). Với mỗi pixel trong vùng quanh keypoint:

$$
m(x, y) = \sqrt{\big(L(x{+}1, y) - L(x{-}1, y)\big)^2 + \big(L(x, y{+}1) - L(x, y{-}1)\big)^2}
$$

$$
\theta(x, y) = \tan^{-1}\frac{L(x, y{+}1) - L(x, y{-}1)}{L(x{+}1, y) - L(x{-}1, y)}
$$

> [!warn] Dùng atan2
> $\tan^{-1}$ thường chỉ trả về góc trong khoảng $-90°$ tới $90°$, không phân biệt gradient chỉ sang trái hay sang phải. Histogram hướng của SIFT phủ đủ $360°$, nên phải dùng $\text{atan2}(\Delta y, \Delta x)$, xét dấu của cả tử và mẫu.

> [!ex] Tính tay
> Quanh một pixel: $L(x{+}1, y) = 0.6$, $L(x{-}1, y) = 0.2$, $L(x, y{+}1) = 0.5$, $L(x, y{-}1) = 0.2$.
> $\Delta x = 0.4$, $\Delta y = 0.3$, $m = \sqrt{0.16 + 0.09} = 0.5$.
> $\theta = \text{atan2}(0.3, 0.4) \approx 36.87°$: rơi vào bin $30°$ tới $40°$ trong histogram 36 bin.

## Histogram hướng (mức A)

1. Chia $360°$ thành **36 bin**, mỗi bin $10°$.
2. Mỗi pixel trong vùng quanh keypoint bỏ phiếu vào bin chứa $\theta$ của nó, với trọng số = magnitude $m$ nhân một **cửa sổ Gaussian tròn** có $\sigma$ bằng **1.5 lần scale** của keypoint (pixel xa tâm góp ít hơn).
3. **Đỉnh cao nhất** cho hướng của keypoint.
4. Mọi đỉnh khác cao **từ 80% đỉnh chính trở lên** sinh thêm một keypoint cùng vị trí và scale nhưng với hướng đó. Lowe cho biết chỉ khoảng 15% điểm có nhiều hướng, nhưng chúng giúp matching ổn định hơn hẳn.

"Đỉnh" ở đây là **đỉnh cục bộ**: bin cao hơn cả hai bin kề nó. Bin nằm ngay cạnh đỉnh chính thường cũng cao trên 80%, nhưng nó chỉ là sườn của đỉnh chính nên không sinh keypoint mới. Bước 4 là phần của Lowe, slide không ghi.

Lowe còn khớp một parabola qua đỉnh và hai bin hai bên để lấy hướng chính xác hơn $10°$, giống ý tinh chỉnh bằng Taylor ở bước 3.

![Histogram 36 bin: đỉnh chính ở 80° tới 90° là hướng của keypoint; đỉnh ở 220° tới 230° đạt 80% đỉnh chính nên sinh thêm một keypoint.](figures/cv14-orient.svg)

Đến đây mỗi keypoint có 4 con số: $x$, $y$, scale và orientation.

# Bước 5: Keypoint descriptor

## Dựng vector 128 số (mức A)

Bốn con số trên cho biết keypoint ở đâu, to cỡ nào, quay hướng nào. Giờ mới tới việc chính: mô tả vùng quanh nó bằng một vector để so giữa hai ảnh. Phần mở đầu đã nói công thức chung: histogram hướng gradient trên các ô nhỏ. Cụ thể:

1. Lấy một cửa sổ **16 nhân 16** sample quanh keypoint, trên ảnh $L$ ở scale của keypoint.
2. **Xoay** tọa độ của cửa sổ và mọi hướng gradient **tương đối với hướng của keypoint** (trừ $\theta$ của keypoint khỏi hướng mỗi gradient). Đây là chỗ bất biến rotation được thực hiện.
3. Nhân magnitude của mỗi sample với một Gaussian có $\sigma$ bằng **một nửa bề rộng cửa sổ**. Slide nêu hai lý do: cửa sổ dịch đi một chút thì descriptor không nhảy đột ngột, và gradient xa keypoint (dễ thuộc vật khác) bị giảm trọng số.
4. Chia cửa sổ thành **4 nhân 4 subregion**, mỗi subregion 4 nhân 4 sample.
5. Mỗi subregion đếm một histogram **8 hướng** (mỗi bin $45°$), có trọng số magnitude.
6. Ghép lại: $4 \times 4 \times 8 = 128$ số.

![Trái: 16 × 16 gradient quanh keypoint, chia 4 × 4 cell. Phải: mỗi cell gom thành histogram 8 hướng, vẽ như ngôi sao 8 tia. Ghép 16 histogram được 128 số.](figures/cv14-desc.svg)

Vì sao lại là histogram trên các ô nhỏ: một gradient lệch đi 1 tới 2 pixel vẫn rơi vào cùng ô, cùng bin, nên descriptor chịu được vị trí không chính xác và biến dạng nhỏ. Nhưng 16 ô vẫn giữ được thông tin "cái gì nằm ở đâu" quanh keypoint, nên descriptor vẫn rất đặc trưng. Lowe còn chia phiếu cho các bin và ô lân cận (trilinear interpolation, mức C) để một gradient nằm sát ranh giới không làm descriptor nhảy.

## Chuẩn hóa để chống đổi sáng (mức A)

- **Cộng sáng** $I + b$: gradient không đổi, descriptor không đổi.
- **Đổi contrast** $aI$: mọi gradient nhân $a$, vector nhân $a$. Chuẩn hóa vector về **độ dài 1** là triệt tiêu được $a$.
- **Đổi sáng phi tuyến** (bão hòa camera, bóng đổ trên mặt 3D): vài gradient bị phóng đại bất thường. Lowe **cắt mọi thành phần lớn hơn 0.2** xuống 0.2, rồi chuẩn hóa lại về độ dài 1. Như vậy hướng của gradient quan trọng hơn độ lớn của vài gradient mạnh.

> [!ex] Tính tay chuẩn hóa (vector rút gọn 4 số)
> $v = (3, 4, 0, 0)$, độ dài 5. Chuẩn hóa: $(0.6, 0.8, 0, 0)$. Cắt ở 0.2: $(0.2, 0.2, 0, 0)$. Chuẩn hóa lại: $(0.707, 0.707, 0, 0)$.
> Nếu ảnh có contrast gấp đôi, $v = (6, 8, 0, 0)$ cho đúng kết quả đó.
> Với vector 128 số thật, các thành phần thường nhỏ hơn nhiều, nên phép cắt chỉ chạm tới vài thành phần đặc biệt lớn.

> [!warn] Slide không ghi bước chuẩn hóa
> Trang "Keypoint Descriptor" của slide nói descriptor "provide invariance to changes in illumination and 3D camera viewpoint" nhưng không ghi cách làm. Bất biến ánh sáng đến từ bước chuẩn hóa ở trên. Còn chịu được góc nhìn 3D là nhờ histogram trên ô nhỏ chịu được biến dạng nhỏ, không phải bất biến thật.

Slide tổng kết ở trang "We now have features". Tới đây ta đã: tìm vị trí thô của feature bằng DoG, định vị keypoint chính xác hơn, lọc bỏ keypoint kém, xác định hướng, và tính một vector 128 số cho mỗi keypoint. Việc còn lại là dùng các vector đó.

# Matching keypoint giữa hai ảnh

## Nearest neighbour (mức A)

Một ảnh là mẫu chứa vật cần tìm (slide gọi là training sample). Ảnh kia là cảnh có thể chứa vật đó (slide gọi là world picture). Cả hai ảnh đều đã có keypoint và descriptor ở nhiều octave. Với mỗi keypoint của ảnh mẫu, tìm keypoint của ảnh cảnh có descriptor **gần nhất** theo khoảng cách Euclid ($L_2$, Phần 5) giữa hai vector 128 số. So keypoint ở **mọi octave** với nhau, vì cùng một chỗ có thể nằm ở octave khác nhau trên hai ảnh.

Vấn đề: nhiều keypoint của ảnh mẫu **không có cặp đúng** trong ảnh cảnh (thuộc nền, bị che). Nearest neighbour vẫn trả về một điểm nào đó, sai hoàn toàn. Đặt ngưỡng tuyệt đối cho khoảng cách cũng không ổn, vì có descriptor đặc trưng hơn descriptor khác.

## Ratio test (mức A)

Lowe so khoảng cách tới hàng xóm **gần nhất** $d_1$ và **gần nhì** $d_2$:

$$
\frac{d_1}{d_2} < 0.8
$$

thì nhận cặp, ngược lại thì bỏ. Slide chỉ nêu ý "lấy tỷ số khoảng cách gần nhất trên gần nhì" mà không ghi ngưỡng. Con số 0.8 là của Lowe.

Ý: một cặp đúng thì nổi bật hẳn so với mọi ứng viên khác. Nếu ứng viên thứ nhì gần như ngang ứng viên thứ nhất, cặp đó mơ hồ, dễ sai. Trong bài báo, ngưỡng 0.8 loại khoảng 90% cặp sai mà chỉ mất chưa tới 5% cặp đúng.

![Trên: d₁ = 0.30, d₂ = 0.45, tỷ số 0.67 nhỏ hơn 0.8, nhận. Dưới: 0.40 và 0.44, tỷ số 0.91, bỏ.](figures/cv14-ratio.svg)

Trang "Example" của slide vẽ kết quả: các đường nối keypoint của ảnh mẫu với keypoint tương ứng trong ảnh cảnh, dù vật bị xoay, đổi kích thước và bị che một phần.

Với hàng nghìn keypoint, so từng cặp thì chậm. Lowe dùng một biến thể xấp xỉ của k-d tree tên Best-Bin-First (mức C). Sau matching, các cặp còn lại được kiểm tra hình học, ví dụ bằng RANSAC và homography ở Phần 7.

## SIFT bất biến với gì

| Thay đổi | SIFT xử lý bằng |
|---|---|
| Scale | Tìm cực trị trong scale space, đo descriptor ở scale của keypoint |
| Rotation | Gán hướng, đo descriptor tương đối với hướng đó |
| Cộng sáng | Chỉ dùng gradient |
| Contrast | Chuẩn hóa độ dài 1 |
| Đổi sáng phi tuyến | Cắt ở 0.2 rồi chuẩn hóa lại (một phần) |
| Góc nhìn 3D | Histogram trên ô nhỏ chịu được biến dạng nhỏ (một phần) |

# HOG: Histogram of Oriented Gradients

## Một bài toán khác

SIFT mô tả vùng nhỏ quanh **từng keypoint** để ghép điểm. Dalal và Triggs (2005) muốn trả lời câu hỏi khác: **khung hình này có chứa một người không?** Họ không dò keypoint mà phủ **lưới dày đặc** lên cả khung, đếm histogram hướng gradient trên từng ô, rồi ghép tất cả thành một vector dài, đưa vào bộ phân loại. Người thường đứng thẳng, nên HOG **không** cần bất biến rotation. Hình dáng người được thể hiện bởi phân bố hướng của các cạnh: vai, đầu, hai chân.

Slide vẽ lại sơ đồ của bài báo, với mũi tên chỉ lần lượt vào từng khối: normalize gamma and colour, compute gradients, weighted vote into spatial and orientation cells, contrast normalize over overlapping spatial blocks, collect HOGs over detection window, linear SVM, rồi kết luận person hay non-person.

![Chuỗi HOG: chuẩn hóa gamma và màu, gradient [−1, 0, 1], vote vào cell 8 × 8 pixel 9 bin, chuẩn hóa block 2 × 2 cell, gom cả window 64 × 128 thành 3780 số, linear SVM.](figures/cv14-hogpipe.svg)

> [!warn] Slide phần HOG gần như chỉ có hình
> Các trang HOG của slide chỉ có sơ đồ, các mask gradient, hình R-HOG và C-HOG, và bốn công thức chuẩn hóa. Các con số như cell $8 \times 8$, 9 bin, block $2 \times 2$ cell, window $64 \times 128$ đều lấy từ bài báo của Dalal và Triggs mà slide dẫn ở trang cuối.

## Bước 1: Chuẩn hóa gamma và màu (mức B)

Ảnh đầu vào có thể được nén gamma (lấy căn bậc hai độ sáng) để giảm ảnh hưởng của ánh sáng. Dalal và Triggs thấy bước này chỉ giúp chút ít, vì bước chuẩn hóa block phía sau đã làm việc đó tốt hơn. Với ảnh màu, gradient tính riêng ở từng channel và giữ lại channel có magnitude lớn nhất tại mỗi pixel.

## Bước 2: Gradient (mức A)

Slide liệt kê các mask đã được thử:

| Tên | Mask |
|---|---|
| centered | $[-1,\ 0,\ 1]$ |
| uncentered | $[-1,\ 1]$ |
| cubic-corrected | $[1,\ -8,\ 0,\ 8,\ -1]$ |
| diagonal | $\begin{bmatrix} 0 & 1 \\ -1 & 0 \end{bmatrix}$ và mask chéo kia |
| Sobel | $3 \times 3$ như Phần 2 |

Kết quả bất ngờ của bài báo: mask **đơn giản nhất** $[-1, 0, 1]$, **không làm mượt trước**, cho kết quả tốt nhất. Làm mượt hay mask to làm mờ đi chính những cạnh mảnh mà ta cần. Mask này áp theo chiều ngang để có $G_x$ và theo chiều dọc để có $G_y$.

Giữa các mask, slide đặt một hình mờ có dáng người. Đó là **ảnh gradient trung bình** của các ảnh người trong tập huấn luyện: gradient mạnh tập trung ở đường viền đầu, vai và hai bên thân.

> [!ex] Tính tay gradient cho HOG
> Một pixel có hàng xóm trái 50, phải 80, trên 60, dưới 20 (trục $y$ chỉ xuống).
> $G_x = 80 - 50 = 30$, $G_y = 20 - 60 = -40$, magnitude $= \sqrt{900 + 1600} = 50$.
> $\text{atan2}(-40, 30) \approx -53.13°$. HOG cho người dùng hướng **không dấu** (unsigned, từ $0°$ tới $180°$): cộng $180°$ được $126.87°$.

## Bước 3: Vote vào cell (mức A)

- Chia khung thành các **cell** $8 \times 8$ pixel.
- Mỗi cell có một histogram **9 bin** phủ $0°$ tới $180°$ (mỗi bin $20°$). "Không dấu" nghĩa là gradient chỉ lên và chỉ xuống được coi như nhau: một cạnh sáng trên nền tối hay tối trên nền sáng đều là cạnh đó. Với người, quần áo và nền có màu bất kỳ, nên dấu không có ý nghĩa.
- Mỗi pixel bỏ phiếu với trọng số bằng **magnitude**.
- Phiếu được chia cho **hai bin gần nhất** theo khoảng cách (bilinear interpolation), để một góc nằm sát ranh giới bin không làm histogram nhảy.
- Bài báo còn chia phiếu theo **vị trí** cho các cell lân cận (mức C), cùng ý với trilinear interpolation của SIFT. Bài tập tính tay thường bỏ qua phần này.

Một quy ước thường dùng: đặt 9 bin ở $0°, 20°, \dots, 160°$. Góc $\theta$ nằm giữa hai bin $b$ và $b + 20$ thì bin $b$ nhận $m \cdot \frac{(b + 20) - \theta}{20}$, bin $b + 20$ nhận phần còn lại. Bin $160°$ và bin $0°$ là hàng xóm của nhau (vì $180° \equiv 0°$): góc $170°$ chia đều cho bin 160 và bin 0. Đây là quy ước dễ tính tay nhất. Có tài liệu đặt tâm bin ở $10°, 30°, \dots, 170°$. Nếu đề cho quy ước nào thì theo quy ước đó.

![Gradient 77°, magnitude 10, nằm giữa bin 60 và bin 80: bin 80 nhận 8.5, bin 60 nhận 1.5.](figures/cv14-vote.svg)

> [!ex] Tiếp ví dụ gradient
> $\theta = 126.87°$, $m = 50$, nằm giữa bin $120°$ và $140°$, cách bin 120 là 6.87.
> Bin 120 nhận $50 \cdot \frac{140 - 126.87}{20} \approx 32.83$, bin 140 nhận $50 - 32.83 = 17.17$.

> [!warn] Hình trong slide vẽ 8 hướng có dấu
> Hình "Histogram of gradient orientations" trong slide vẽ vòng tròn $0°$ tới $315°$ (8 hướng có dấu, cách nhau $45°$), cạnh một lưới ô cho "position", và ghi "weighted by magnitude". Hình chỉ minh họa ý "đếm theo hướng và theo vị trí". Bài báo thử cả hai kiểu hướng: với người, 9 bin không dấu trên $0°$ tới $180°$ tốt nhất; hướng có dấu có ích hơn cho một số vật khác như xe. Hỏi về cấu hình chuẩn của Dalal và Triggs thì trả lời 9 bin không dấu.

## Bước 4: Chuẩn hóa theo block (mức A)

Histogram của cell tỷ lệ với magnitude, mà magnitude tỷ lệ với contrast. Độ sáng và contrast lại thay đổi nhiều giữa các vùng trong ảnh (một nửa người trong bóng râm). Chuẩn hóa cả window một lần như SIFT thì không đủ. Nên HOG chuẩn hóa **cục bộ**:

- Gom $2 \times 2$ cell thành một **block** ($16 \times 16$ pixel). Vector của block có $4 \times 9 = 36$ số.
- Block trượt mỗi lần **một cell** (8 pixel), nên các block **chồng lên nhau** 50%. Mỗi cell có mặt trong tới 4 block, mỗi lần được chuẩn hóa theo một vùng lân cận khác. Nghe như thừa, nhưng bài báo cho thấy sự chồng lặp này cải thiện kết quả rõ rệt.
- Mỗi vector block $v$ được chuẩn hóa bằng một trong các cách slide liệt kê ($\epsilon$ là số nhỏ để tránh chia 0):

| Tên | Công thức |
|---|---|
| L1-norm | $v \to v / (\lVert v \rVert_1 + \epsilon)$ |
| L1-sqrt | $v \to \sqrt{v / (\lVert v \rVert_1 + \epsilon)}$ |
| L2-norm | $v \to v / \sqrt{\lVert v \rVert_2^2 + \epsilon^2}$ |
| L2-Hys | L2-norm, cắt các giá trị lớn hơn 0.2, rồi chuẩn hóa lại |

L2-Hys chính là cách SIFT chuẩn hóa descriptor. Trong bài báo, L2-Hys, L2-norm và L1-sqrt tốt gần như nhau, L1-norm kém hơn một chút, và không chuẩn hóa thì kém hẳn.

> [!ex] Tính tay chuẩn hóa block (rút gọn còn 4 số)
> $v = (4, 2, 1, 2)$, bỏ qua $\epsilon$.
> L2: $\lVert v \rVert_2 = \sqrt{16 + 4 + 1 + 4} = 5$, được $(0.8, 0.4, 0.2, 0.4)$.
> L1: $\lVert v \rVert_1 = 9$, được $(0.444, 0.222, 0.111, 0.222)$.
> L1-sqrt: lấy căn từng số của L1, được $(0.667, 0.471, 0.333, 0.471)$.
> Ảnh có contrast gấp đôi cho $v = (8, 4, 2, 4)$ và cả ba kết quả không đổi.

Slide còn so hai hình dạng block: **R-HOG** (block vuông gồm các cell vuông, cách làm chính ở trên) và **C-HOG** (block tròn, chia theo bán kính và góc, giống shape context). Hai cách cho kết quả gần nhau. R-HOG phổ biến hơn vì đơn giản (mức B). Với R-HOG, bài báo còn nhân phiếu của mỗi pixel với một Gaussian đặt ở tâm block để giảm trọng số pixel ở rìa block (mức C), giống cửa sổ Gaussian của SIFT.

## Bước 5: Vector của window và SVM (mức A)

Window chuẩn cho người là $64 \times 128$ pixel:

- $8 \times 16 = 128$ cell,
- block trượt từng cell nên có $(8 - 1) \times (16 - 1) = 7 \times 15 = 105$ block,
- mỗi block 36 số, vector cuối dài $105 \times 36 = 3780$.

![Window 64 × 128 chia 8 × 16 cell; block 2 × 2 cell trượt từng cell, ba block đầu chồng lên nhau; 105 block × 36 = 3780 số.](figures/cv14-hogwin.svg)

Vector này đưa vào một **linear SVM** đã học từ ảnh người và ảnh không phải người: điểm số là $\mathbf{w}^T \mathbf{x} + b$, dương thì kết luận "có người". Để dò người trong một ảnh lớn, trượt window qua mọi vị trí và qua nhiều scale của ảnh (sliding window, Phần 9 bàn tiếp).

Hai trang HOG của slide có một hình nền đen với các nét trắng ngắn. Đó là descriptor HOG của một window vẽ ra: mỗi cell một chùm nét theo các hướng, hướng nào có histogram lớn thì nét sáng hơn. Nhìn hình thấy được dáng người: đầu, vai, hai bên thân và chân. Bài báo cho thấy SVM gán trọng số dương lớn nhất cho chính các vùng đường viền đó: bộ phân loại học được "hình dáng một người" từ hướng của các cạnh.

## SIFT và HOG khác nhau thế nào

| | SIFT | HOG |
|---|---|---|
| Mục đích | Ghép điểm giữa các ảnh | Mô tả cả window để phân loại |
| Vị trí | Keypoint thưa, tự dò | Lưới dày đặc, cố định |
| Scale, rotation | Bất biến (đo theo scale và hướng của keypoint) | Không; scale xử lý bằng cách quét nhiều scale |
| Hướng gradient | 8 bin trên $360°$ | 9 bin trên $180°$ (không dấu) |
| Chuẩn hóa | Cả vector 128 số | Từng block, các block chồng nhau |
| Kích thước | 128 | 3780 cho window $64 \times 128$ |

# Ví dụ tính tay kiểu đề thi

> [!ex] Đề mẫu
> (a) SIFT uses $\sigma_0 = 1.6$ and $s = 3$ intervals per octave. Give $k$, the σ of every Gaussian image in the first octave, the number of DoG images, and the σ of the image that seeds the second octave.
> (b) Along $x$, three neighbouring DoG samples are $0.20, 0.30, 0.26$. Find the sub-pixel offset of the extremum and its value. Is it kept by the contrast test?
> (c) At a candidate keypoint, $D_{xx} = 1.2$, $D_{yy} = 0.05$, $D_{xy} = 0.1$. Is it kept with $r = 10$?
> (d) Around a pixel, $L(x{+}1, y) = 0.6$, $L(x{-}1, y) = 0.2$, $L(x, y{+}1) = 0.5$, $L(x, y{-}1) = 0.2$. Give $m$, $\theta$, and the bin in a 36-bin histogram.
> (e) A keypoint's three nearest descriptors are at distances $0.25, 0.40, 0.42$. Another keypoint's are at $0.35, 0.38, 0.60$. Which matches are accepted by the ratio test with threshold 0.8?
> (f) A HOG detector uses a $48 \times 96$ window, $8 \times 8$ cells, $2 \times 2$-cell blocks with a stride of one cell, and 9 bins. How long is the descriptor?

## Lời giải

(a) $k = 2^{1/3} \approx 1.26$. Sáu ảnh: $\sigma = 1.6, 2.02, 2.54, 3.20, 4.03, 5.08$. Có $s + 2 = 5$ ảnh DoG (cực trị tìm ở 3 tầng giữa). Octave 2 bắt đầu từ ảnh $\sigma = 3.2$, lấy mẫu cách một pixel.

(b) $D' = 0.03$, $D'' = -0.14$, $\hat{x} = 0.214$. $D(\hat{x}) = 0.30 + \frac{1}{2}(0.03)(0.214) \approx 0.3032$. Vì $|D(\hat{x})| > 0.03$: giữ.

(c) $\text{Tr} = 1.25$, $\text{Det} = 0.06 - 0.01 = 0.05 > 0$. Tỷ số $= 1.5625 / 0.05 = 31.25 > 12.1$: bỏ, điểm nằm trên edge.

(d) $\Delta x = 0.4$, $\Delta y = 0.3$, $m = 0.5$, $\theta = \text{atan2}(0.3, 0.4) \approx 36.87°$, bin $30°$ tới $40°$ (bin số 3 nếu đánh số từ 0).

(e) Điểm 1: $0.25 / 0.40 = 0.625 < 0.8$, nhận cặp với descriptor ở khoảng cách 0.25. Điểm 2: $0.35 / 0.38 \approx 0.92 > 0.8$, bỏ.

(f) $48 / 8 = 6$ cell ngang, $96 / 8 = 12$ cell dọc. Block: $(6 - 1) \times (12 - 1) = 55$. Độ dài $= 55 \times 4 \times 9 = 1980$.

> [!warn] Hay sai
> - Quên phóng ảnh gấp đôi ở octave đầu, hoặc nói octave sau to gấp đôi (thật ra nhỏ đi một nửa).
> - Chỉ so 8 hàng xóm cùng tầng thay vì 26.
> - Quên rằng cực tiểu của DoG cũng là keypoint.
> - Viết ngược điều kiện edge: **giữ** khi $\text{Tr}^2 / \text{Det} < (r+1)^2 / r$.
> - Dùng $\tan^{-1}$ thay vì atan2 cho hướng $360°$.
> - Nhầm 36 bin (gán hướng) với 8 bin (descriptor) trong SIFT, và với 9 bin của HOG.
> - Đếm block HOG bằng số cell chia 2 (quên rằng block trượt từng cell).
> - Nói HOG bất biến rotation.

# Năm câu tự kiểm tra

Đề bằng tiếng Anh như đề thi. Tự làm ra giấy trước rồi mới mở lời giải.

1. SIFT is run with $s = 2$ and $\sigma_0 = 1.6$. Give $k$, the σ values of the Gaussian images in one octave, how many DoG images there are, and in how many DoG levels extrema are searched. What σ seeds the next octave?
2. Three neighbouring DoG samples along $x$ are $0.10$, $0.16$, $0.14$. Find the refined offset $\hat{x}$ and $D(\hat{x})$. Should the sample be moved? Does the point pass the contrast test?
3. Apply the edge test with $r = 10$ to $H_1 = \begin{bmatrix} 0.5 & 0.1 \\ 0.1 & 0.4 \end{bmatrix}$, $H_2 = \begin{bmatrix} 0.9 & 0 \\ 0 & 0.05 \end{bmatrix}$, $H_3 = \begin{bmatrix} 0.3 & 0 \\ 0 & -0.2 \end{bmatrix}$. For $H_2$, what is the ratio of the principal curvatures?
4. A HOG cell uses 9 unsigned bins centred at $0°, 20°, \dots, 160°$ with bilinear voting. Three pixels have gradients $(G_x, G_y) = (8, 6)$, $(5, -5)$ and $(0, 4)$. Give the non-zero bins of the cell histogram.
5. (a) How long is a SIFT descriptor, and a HOG descriptor for a $64 \times 128$ window with the standard settings? (b) Normalize the block vector $v = (4, 2, 1, 2)$ with L2-norm, L1-norm and L1-sqrt ($\epsilon = 0$). What happens to each result if the image contrast is tripled?

> [!sol] Câu 1
> $k = 2^{1/2} \approx 1.414$. Có $s + 3 = 5$ ảnh: $\sigma = 1.6,\ 2.26,\ 3.2,\ 4.53,\ 6.4$.
> $s + 2 = 4$ ảnh DoG, cực trị tìm ở $s = 2$ tầng giữa.
> Octave sau bắt đầu từ ảnh $\sigma = 3.2 = 2\sigma_0$, lấy mẫu cách một pixel.

> [!sol] Câu 2
> $D' = (0.14 - 0.10)/2 = 0.02$, $D'' = 0.14 - 0.32 + 0.10 = -0.08$.
> $\hat{x} = -0.02 / (-0.08) = 0.25$. Nhỏ hơn 0.5 nên không cần dời sample.
> $D(\hat{x}) = 0.16 + \frac{1}{2}(0.02)(0.25) = 0.1625 > 0.03$: qua phép thử contrast.

> [!sol] Câu 3
> $H_1$: $\text{Tr} = 0.9$, $\text{Det} = 0.2 - 0.01 = 0.19$, tỷ số $= 0.81 / 0.19 \approx 4.26 < 12.1$: giữ.
> $H_2$: $\text{Tr} = 0.95$, $\text{Det} = 0.045$, tỷ số $= 0.9025 / 0.045 \approx 20.06 > 12.1$: bỏ. Hai độ cong chính tỷ lệ $0.9 / 0.05 = 18$.
> $H_3$: $\text{Det} = -0.06 < 0$, hai độ cong trái dấu (điểm yên ngựa): bỏ.

> [!sol] Câu 4
> $(8, 6)$: $m = 10$, $\theta = 36.87°$, giữa bin 20 và 40. Bin 20 nhận $10 \cdot \frac{40 - 36.87}{20} \approx 1.57$, bin 40 nhận $8.43$.
> $(5, -5)$: $m = \sqrt{50} \approx 7.07$, $\theta = -45°$, không dấu thành $135°$, giữa bin 120 và 140. Bin 120 nhận $7.07 \cdot \frac{5}{20} \approx 1.77$, bin 140 nhận $5.30$.
> $(0, 4)$: $m = 4$, $\theta = 90°$, đúng giữa bin 80 và 100: mỗi bin nhận 2.
> Histogram: bin 20: 1.57, bin 40: 8.43, bin 80: 2, bin 100: 2, bin 120: 1.77, bin 140: 5.30.

> [!sol] Câu 5
> (a) SIFT: $4 \times 4 \times 8 = 128$. HOG: $105$ block $\times 36 = 3780$.
> (b) L2: $(0.8, 0.4, 0.2, 0.4)$. L1: $(0.444, 0.222, 0.111, 0.222)$. L1-sqrt: $(0.667, 0.471, 0.333, 0.471)$.
> Contrast gấp ba thì $v$ nhân 3, cả tử và mẫu đều nhân 3 (với $\epsilon = 0$): cả ba kết quả không đổi.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Descriptor | Vector mô tả vùng quanh điểm, so được giữa hai ảnh |
| SIFT 5 bước | Scale space, DoG, localization, orientation, descriptor |
| Scale space | $L = G(\sigma) * I$, octave nhân đôi $\sigma$, ảnh octave sau nhỏ một nửa |
| Tham số Lowe | $\sigma_0 = 1.6$, $s = 3$, $k = 2^{1/s}$, $s + 3$ ảnh, $s + 2$ DoG, ảnh đầu phóng gấp đôi |
| DoG | $L(k\sigma) - L(\sigma) \approx (k - 1)\sigma^2 \nabla^2 G$, từ $\partial G / \partial \sigma = \sigma \nabla^2 G$ |
| Cực trị | Lớn nhất hoặc nhỏ nhất trong 26 hàng xóm |
| Taylor | $\hat{\mathbf{x}} = -(\partial^2 D / \partial \mathbf{x}^2)^{-1} \partial D / \partial \mathbf{x}$, 1D: $-D'/D''$ |
| Contrast | Bỏ nếu $\lvert D(\hat{\mathbf{x}}) \rvert < 0.03$ |
| Edge | Giữ nếu $\text{Tr}(H)^2 / \text{Det}(H) < (r+1)^2/r = 12.1$, bỏ nếu $\text{Det} < 0$ |
| Orientation | 36 bin, trọng số $m$ nhân Gaussian $1.5\sigma$, đỉnh từ 80% sinh keypoint mới |
| Descriptor | $16 \times 16$, xoay theo hướng, $4 \times 4$ ô, 8 bin, 128 số, chuẩn hóa, cắt 0.2, chuẩn hóa lại |
| Ratio test | $d_1 / d_2 < 0.8$ |
| HOG | Gamma, gradient $[-1, 0, 1]$, cell $8 \times 8$ 9 bin không dấu, block $2 \times 2$ trượt 1 cell |
| Vote HOG | Theo magnitude, chia cho hai bin gần nhất |
| Chuẩn hóa block | L1, L1-sqrt, L2, L2-Hys (cắt 0.2) |
| Window | $64 \times 128$: 105 block, 3780 số, linear SVM |

# Mở rộng: RootSIFT

Phần này nằm ngoài chương trình của thầy, không thi.

Arandjelović và Zisserman (2012) để ý rằng descriptor SIFT là một histogram, mà so hai histogram bằng khoảng cách Euclid thì các bin lớn lấn át các bin nhỏ. Họ đề xuất **RootSIFT**: chuẩn hóa descriptor theo $L_1$ rồi lấy căn bậc hai từng thành phần. Chính là phép **L1-sqrt** trong bảng chuẩn hóa của HOG ở trên. So hai RootSIFT bằng khoảng cách Euclid tương đương so hai SIFT gốc bằng Hellinger kernel, một cách so histogram hợp lý hơn. Lý do: với hai vector $x$, $y$ đã chuẩn hóa $L_1$, tích vô hướng của $\sqrt{x}$ và $\sqrt{y}$ là $\sum_i \sqrt{x_i y_i}$, đúng bằng Hellinger kernel. Thay đổi chỉ vài dòng code, không tốn thêm bộ nhớ, mà kết quả tìm kiếm ảnh tăng rõ, nên RootSIFT được dùng rất rộng rãi.

# Mở rộng: descriptor nhanh, SURF và ORB

Phần này nằm ngoài chương trình của thầy, không thi.

SIFT chính xác nhưng chậm cho video thời gian thực. Hai hướng làm nhanh:

- **SURF** (Bay và cộng sự, 2006): thay Gaussian bằng box filter tính bằng integral image (mỗi tổng trên một hình chữ nhật chỉ cần tra 4 ô, bất kể hình to hay nhỏ), dò điểm bằng định thức của Hessian, descriptor 64 số từ tổng các đáp ứng Haar wavelet.
- **ORB** (Rublee và cộng sự, 2011): dò điểm bằng FAST (so một vòng 16 pixel quanh tâm), gán hướng bằng trọng tâm độ sáng, descriptor là **chuỗi bit** BRIEF đã xoay theo hướng: mỗi bit trả lời "pixel $p$ có sáng hơn pixel $q$ không" cho 256 cặp điểm cố định. So hai descriptor bằng **khoảng cách Hamming** (đếm số bit khác): máy tính XOR hai chuỗi rồi đếm số bit 1, rất nhanh. ORB là lựa chọn mặc định trong nhiều hệ SLAM như ORB-SLAM.

# Mở rộng: HOG đã dẫn tới đâu

Phần này nằm ngoài chương trình của thầy, không thi.

HOG thống trị bài toán dò vật trong khoảng 2005 tới 2012. Bước tiến lớn tiếp theo là **Deformable Part Models** (Felzenszwalb và cộng sự, 2010): một vật gồm một bộ lọc HOG cho cả vật và vài bộ lọc HOG cho các bộ phận (đầu, tay, chân), các bộ phận được phép xê dịch quanh vị trí chuẩn với một chi phí. Từ 2012, đặc trưng học bằng CNN (Phần 8, Phần 9) thay thế HOG. Điều thú vị là lớp đầu của CNN sau khi học lại trông giống các bộ lọc cạnh theo nhiều hướng, và cách CNN gom thông tin theo ô rồi chuẩn hóa gợi nhớ chính ý tưởng cell và block của HOG.

# Đọc thêm

- D. Lowe. *Distinctive Image Features from Scale-Invariant Keypoints*. IJCV 60(2), 2004. Bài báo gốc, viết rất rõ. Mục 3 tới 6 ứng với các bước trong bài, mục 7 nói về matching.
- N. Dalal, B. Triggs. *Histograms of Oriented Gradients for Human Detection*. CVPR 2005. Phần thí nghiệm giải thích vì sao chọn từng tham số.
- R. Arandjelović, A. Zisserman. *Three Things Everyone Should Know to Improve Object Retrieval*. CVPR 2012 (RootSIFT).
- H. Bay, T. Tuytelaars, L. Van Gool. *SURF: Speeded Up Robust Features*. ECCV 2006.
- E. Rublee, V. Rabaud, K. Konolige, G. Bradski. *ORB: An Efficient Alternative to SIFT or SURF*. ICCV 2011.
- R. Szeliski. *Computer Vision: Algorithms and Applications*, bản 2 (2022), chương 7 về feature detection và matching.
- Bài giảng SIFT trong Stanford CS131 và bài giảng feature descriptors trong CMU 16-385.
