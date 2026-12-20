---
title: "CV 0.5: Ảnh số và convolution"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Bài này trình bày pixel, sampling, quantization, color space, point operation, histogram equalization và cách tính tay convolution với các kernel, padding và stride khác nhau, rồi so sánh với median filter."
lang: "vi"
translation: "cv/0-5-digital-images-convolution-en"
---

Trong ảnh một con mèo, một pixel sáng có thể nằm trên sợi ria trắng hoặc giữa một mảng lông trắng. Chỉ biết độ sáng của pixel đó, máy chưa phân biệt được hai trường hợp. Hãy nhìn sang hai bên. Nếu sợi ria nằm trên nền tối, hai bên nó là những pixel tối hơn. Giữa mảng lông trắng, các pixel xung quanh cũng sáng. Bài này đi từ cách lưu ảnh thành một bảng số đến cách dùng **convolution** để làm mờ, làm nét và tìm những chỗ độ sáng thay đổi.

> [!key] Bài này cần gì
> Bạn chỉ cần biết cách tính dot product ở bài 0.1. Ở **mức A**, bạn nên tự tính được bằng tay giá trị từng pixel và kích thước output. Ở **mức B**, cần hiểu và nhớ tác dụng của từng filter. Với **mức C**, đọc để nắm ý chính về cách neural network học và dùng chung các weight.

> [!tip] Lộ trình
> Ta bắt đầu với cách lưu vị trí, độ sáng và màu của từng pixel. Sau đó ta thử đổi độ sáng từng pixel rồi xét cả vùng xung quanh để xem các filter xử lý cùng một chấm sáng ra sao. Cuối cùng, ta tính tay hai output cho cùng một ảnh có dải sáng dọc.
>
> Để thử trước bằng hình kéo thả, hãy mở [Convolution trên một hàng pixel](/learn/cv/0-5-conv-1d/) rồi đến [Convolution trên ảnh](/learn/cv/0-5-conv-2d/).

# Digital image là gì

Một tấm ảnh thật có độ sáng thay đổi liên tục. Để máy lưu được, ta làm hai việc:

1. **Sampling**: chia ảnh thành lưới ô vuông, mỗi ô là một **pixel** (picture element) mang một giá trị.
2. **Quantization**: làm tròn giá trị đó về một số mức hữu hạn. Ảnh 8-bit có $2^8 = 256$ mức, từ 0 (đen) tới 255 (trắng).

![Sampling và quantization](figures/cv05-sampling.svg)

Lưới thưa quá thì mất chi tiết (ảnh bị vỡ ô), ít mức quá thì thấy các dải màu loang thay vì chuyển mượt.

## Pixel coordinates và channel

![Toạ độ pixel và ba channel màu](figures/cv05-coords.svg)

- Ảnh xám là một matrix $H \times W$ ($H$ hàng, $W$ cột). Pixel $I[r, c]$ nằm ở hàng $r$, cột $c$. Gốc toạ độ ở **góc trên trái**, $x$ đi sang phải theo cột, $y$ đi **xuống** theo hàng (vì thế trong bài 0.2 trục $y$ của ảnh chỉ xuống).
- Ảnh màu có ba **channel** R, G, B, nên là một khối $H \times W \times 3$. Trong deep learning gọi là một **tensor**.
- Dung lượng: ảnh $640 \times 480$ màu 8-bit cần $640 \cdot 480 \cdot 3 = 921\,600$ byte, gần 1 MB.

> [!warn] Hàng trước, cột sau
> Viết $I[r, c]$ là hàng trước cột sau, nhưng toạ độ điểm $(x, y)$ là cột trước hàng sau. Lẫn hai cách này là lỗi hay gặp nhất khi tính tay và khi viết code (OpenCV, NumPy dùng `[row, col]`).

## Color space

| Color space | Ý nghĩa | Dùng khi |
|---|---|---|
| RGB | Lượng đỏ, lục, lam | Lưu và hiển thị ảnh |
| Grayscale | Một số cho độ sáng | Tìm edge, corner, feature |
| HSV | **Hue** (màu gì, góc 0 tới 360°), **Saturation** (đậm hay nhạt), **Value** (sáng hay tối) | Color histogram, tách màu mà ít bị ảnh hưởng bởi ánh sáng |

Chuyển sang ảnh xám không lấy trung bình cộng, vì mắt nhạy với màu lục hơn: $Y = 0.299R + 0.587G + 0.114B$.

> [!ex] Tính tay một pixel
> Pixel $(R, G, B) = (200, 100, 50)$.
>
> Grayscale: $0.299 \cdot 200 + 0.587 \cdot 100 + 0.114 \cdot 50 = 59.8 + 58.7 + 5.7 = 124.2 \approx 124$.
>
> HSV: $\max = 200$, $\min = 50$. $V = 200/255 \approx 0.784$. $S = \frac{\max - \min}{\max} = \frac{150}{200} = 0.75$. Vì $\max$ là R: $H = 60° \cdot \frac{G - B}{\max - \min} = 60° \cdot \frac{50}{150} = 20°$, một màu cam đỏ.

# Point operation

**Point operation** đổi mỗi pixel chỉ dựa vào chính giá trị của nó, không nhìn hàng xóm:

| Phép | Công thức | Tác dụng |
|---|---|---|
| Negative | $I' = 255 - I$ | Đảo sáng tối |
| Brightness, contrast | $I' = aI + b$ | $b$ làm sáng lên, $a > 1$ tăng tương phản |
| Contrast stretching | $I' = \frac{I - I_{\min}}{I_{\max} - I_{\min}} \cdot 255$ | Kéo dải $[I_{\min}, I_{\max}]$ ra hết $[0, 255]$ |
| Thresholding | $I' = 255$ nếu $I > T$, ngược lại 0 | Ra ảnh nhị phân |

Với contrast stretching từ dải $[50, 150]$, pixel 100 nằm đúng giữa hai đầu dải. Sau khi biến đổi, giá trị của nó cũng nằm giữa dải mới, bằng $\frac{100 - 50}{100} \cdot 255 = 127.5$.

## Histogram equalization

**Histogram** đếm số pixel ở mỗi mức sáng. Ảnh tối thường có nhiều pixel ở các mức thấp nên histogram dồn về bên trái. Chia từng số đếm cho tổng số pixel, ta được tỉ lệ pixel ở từng mức (PMF). Cộng dồn các tỉ lệ từ mức thấp nhất đến hết mức $I$, ta được **cumulative distribution function** (CDF) tại $I$. **Histogram equalization** dùng tỉ lệ tích luỹ này để chọn mức sáng mới cho mỗi pixel.

$$
I' = \operatorname{round}\big((L - 1) \cdot \text{CDF}(I)\big)
$$

Ở đây $L$ là số mức xám. Xét lại ảnh 4 mức ở bài 0.3, có 16 pixel với histogram $2, 6, 6, 2$.

| Mức cũ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| PMF | 0.125 | 0.375 | 0.375 | 0.125 |
| CDF | 0.125 | 0.5 | 0.875 | 1 |
| $3 \cdot \text{CDF}$ | 0.375 | 1.5 | 2.625 | 3 |
| Mức mới | 0 | 2 | 3 | 3 |

Đọc cột của mức 1 từ trên xuống. Cộng hai giá trị PMF đầu tiên ta được 0.5. Nhân với 3 rồi làm tròn, ta được mức 2. Hai mức giữa cùng tăng một bậc (1 thành 2, 2 thành 3) nên vẫn cách nhau một bậc. Khoảng cách giữa hai mức thấp nhất tăng lên, còn mức 2 và mức 3 ban đầu cùng thành 3. Với số mức hữu hạn, histogram sau khi biến đổi có thể vẫn chưa đều.

# Convolution

Muốn biết một pixel có sáng hơn vùng xung quanh hay không, ta cần so nó với các pixel bên cạnh. Để làm mờ ảnh, ta cũng cần những pixel ấy, nhưng lần này ta lấy trung bình. Cả hai phép tính đều có thể viết thành một **dot product**. Mỗi phép tính dùng một bộ trọng số riêng.

Xếp các trọng số thành một bảng nhỏ gọi là **kernel** (còn gọi là **filter** hay **mask**), thường có kích thước $3 \times 3$. Đặt tâm kernel lên pixel ở hàng $i$, cột $j$ của ảnh $I$. Gọi $u$ và $v$ là độ lệch của một ô so với tâm theo hàng và cột. Nhân trọng số $K(u,v)$ với giá trị pixel ngay dưới ô đó, rồi cộng tất cả các tích để được $G(i,j)$. Dịch kernel sang vị trí kế tiếp và lặp lại trên toàn ảnh.

$$
G(i, j) = \sum_{u=-1}^{1}\sum_{v=-1}^{1} K(u, v)\, I(i + u, j + v)
$$

Công thức trên, kernel đặt nguyên như nó là, chính xác tên là **correlation**. **Convolution** đúng nghĩa toán học thì lật kernel 180° trước:

$$
G(i, j) = \sum_{u}\sum_{v} K(u, v)\, I(i - u, j - v)
$$

![Correlation và convolution](figures/cv05-flip.svg)

> [!key] Khi nào xoay kernel làm thay đổi kết quả
> Xoay kernel của box filter, Gaussian hay Laplacian 180° thì mỗi ô vẫn mang trọng số cũ. Vì thế correlation và convolution cho cùng kết quả. Với $[-1, 0, 1]$, phép xoay đổi chỗ hai trọng số ở hai đầu. Correlation lấy bên phải trừ bên trái, còn convolution lấy bên trái trừ bên phải nên kết quả đổi dấu. Với một kernel bất kỳ, hãy xem từng trọng số chuyển đến đâu sau khi xoay.

Hình dưới tính correlation. Chọn **Edge x** rồi kéo khung vàng từ mép trái sang mép phải của ô vuông sáng. Quan sát dấu của tổng ở mỗi mép. Giữ nguyên vị trí khung và đổi sang **Box** để xem từng tích thay đổi thế nào.

![Trượt kernel trên ảnh](figures/conv.fig)

## Tính tay trên một chấm sáng

Ảnh 5 × 5 toàn giá trị 10, riêng pixel giữa là 80.

**Box filter** ($\frac{1}{9}$ mọi ô) tại tâm: $\frac{8 \cdot 10 + 80}{9} = \frac{160}{9} \approx 17.8$. Chấm sáng bị san ra.

**Gaussian** $\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}$:

- Tại tâm: $\frac{4 \cdot 80 + 4 \cdot 2 \cdot 10 + 4 \cdot 1 \cdot 10}{16} = \frac{440}{16} = 27.5$.
- Tại pixel ngay trên tâm: chấm 80 rơi vào ô trọng số 2, còn lại là 10: $\frac{2 \cdot 80 + 14 \cdot 10}{16} = \frac{300}{16} = 18.75$.

Gaussian giữ tâm sáng hơn box và làm mờ mượt hơn, vì ô gần được tính nặng hơn ô xa.

**Laplacian** $\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}$:

- Tại tâm: $4 \cdot 10 - 4 \cdot 80 = -280$.
- Tại pixel ngay trên tâm: $10 + 80 + 10 + 10 - 4 \cdot 10 = 70$.

Một giá trị âm lớn bao quanh bởi vòng dương: Laplacian phản ứng mạnh ở chỗ độ sáng thay đổi đột ngột, đúng như second derivative ở bài 0.2.

## Padding ở viền ảnh

Ở pixel sát mép, kernel thò ra ngoài ảnh. Ba cách xử lý:

- **Zero padding**: coi ngoài ảnh là 0. Đơn giản, rất hay dùng, nhưng làm viền tối đi khi blur.
- **Replicate**: lặp lại pixel mép.
- **Reflect**: soi gương ảnh qua mép.

![Padding và kích thước output](figures/cv05-padding.svg)

Ảnh rộng $W$ có thêm $P$ pixel ở mỗi bên sau khi padding. Đặt kernel rộng $F$ sát bên trái. Phần chiều rộng còn lại cho biết kernel có thể đi sang phải bao xa. Mỗi bước đi $S$ pixel, gọi là **stride**. Đếm số bước trọn vẹn rồi cộng thêm vị trí ban đầu. Khi quãng đường chia hết cho $S$, chiều rộng output được tính như sau.

$$
W_{\text{out}} = \frac{W - F + 2P}{S} + 1
$$

Nếu phép chia có dư, chỉ lấy phần nguyên của thương rồi mới cộng 1. Với ảnh rộng 5 và kernel rộng 3, stride 1 cho output rộng 3 khi không padding và rộng 5 khi padding 1 (giữ nguyên kích thước, gọi là **same**). Giữ padding 1 và tăng stride lên 2 thì output rộng 3.

## Các filter hay gặp

| Filter | Kernel | Tác dụng |
|---|---|---|
| Box (mean) | $\frac{1}{9}$ mọi ô | Làm mờ, giảm nhiễu, nhưng tạo viền vuông |
| Gaussian | $\frac{1}{16}[1, 2, 1]^T[1, 2, 1]$ | Làm mờ mượt, bớt noise trước khi lấy derivative |
| Difference | $[-1, 0, 1]$ (bài 0.2) | Độ sáng đổi theo $x$ |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$ | Second derivative, nhạy với edge và nhiễu |
| Sharpen | $[0, -1, 0; -1, 5, -1; 0, -1, 0]$ | Ảnh gốc trừ Laplacian: làm nét |

Box, Gaussian, Laplacian, sharpen đều có tổng các ô bằng 1 hoặc 0. Tổng bằng 1 thì vùng phẳng giữ nguyên độ sáng; tổng bằng 0 (difference, Laplacian) thì vùng phẳng ra 0, chỉ chỗ thay đổi mới có giá trị.

## Median filter

Với **median filter**, ta cũng đặt một cửa sổ lên ảnh. Trong cửa sổ $3 \times 3$, ta sắp 9 giá trị từ nhỏ đến lớn rồi lấy giá trị đứng giữa, gọi là **median**. Phép này không phải convolution vì không tính tổng có trọng số cố định. Nó đặc biệt hữu ích với **salt-and-pepper noise**, khi một vài pixel lẻ tẻ chuyển hẳn sang trắng hoặc đen.

> [!ex] Median so với mean
> Vùng $3 \times 3$: $10, 12, 11, 255, 10, 13, 12, 0, 11$ (có một pixel trắng 255 và một pixel đen 0).
>
> Sắp xếp: $0, 10, 10, 11, \mathbf{11}, 12, 12, 13, 255$. Median $= 11$.
>
> Mean $= 334/9 \approx 37.1$: bị pixel 255 kéo lệch hẳn. Median bỏ qua được cả hai pixel nhiễu và vẫn giữ edge sắc.

## Tính chất của convolution

- **Linear**: $K * (aI_1 + bI_2) = a(K * I_1) + b(K * I_2)$.
- **Shift-invariant**: dịch ảnh thì kết quả dịch theo, kernel làm việc giống nhau ở mọi chỗ.
- **Associative**: $K_2 * (K_1 * I) = (K_2 * K_1) * I$. Blur hai lần bằng Gaussian $\sigma$ tương đương blur một lần bằng Gaussian $\sigma\sqrt{2}$.
- **Separable**: kernel $K \times K$ viết được thành tích một cột và một hàng (như Gaussian) thì làm hai lần 1D, tốn $2K$ phép nhân mỗi pixel thay vì $K^2$. Với $K = 7$: 14 thay vì 49.

Trong một **convolutional layer**, neural network học các weight của kernel từ dữ liệu. Nhiều thư viện gọi phép tính này là convolution dù thực hiện correlation. Khi học từ đầu, mạng có thể học các weight theo cả hai cách sắp xếp. Khi dùng lại một kernel đã học, ta cần biết cách đặt nó lên ảnh.

Việc dùng cùng một bộ weight ở mọi vị trí gọi là **weight sharing**. Với mỗi output channel, một filter có $F \times F$ weight cho mỗi input channel và thêm một bias dùng chung cho mọi vị trí. Để đếm số parameter của layer, ta nhân số ô trong một kernel 2D với số input channel $C_{\text{in}}$ và số output channel $C_{\text{out}}$, rồi cộng một bias cho mỗi output channel.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A $4 \times 4$ image has a bright vertical band in the middle. Kernel $D$ subtracts the sum of the left column of each patch from the sum of the right column.
> $$
> I = \begin{bmatrix} 1 & 8 & 8 & 1 \\ 2 & 9 & 8 & 1 \\ 1 & 8 & 9 & 2 \\ 1 & 7 & 8 & 1 \end{bmatrix}, \qquad D = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
> $$
> (a) Apply $D$ (correlation, stride 1, no padding). What is the output size? Compute every value and explain the signs. (b) Apply the $3 \times 3$ box filter, also without padding. (c) What padding keeps the output at $4 \times 4$?

## Lời giải

1. **Kích thước**: $\frac{4 - 3 + 0}{1} + 1 = 2$, output $2 \times 2$.
2. **Vị trí (0, 0)**, ba hàng đầu, ba cột đầu: cột phải $8 + 8 + 9 = 25$, cột trái $1 + 2 + 1 = 4$, kết quả $25 - 4 = 21$.
3. **Vị trí (0, 1)**: cột phải $1 + 1 + 2 = 4$, cột trái $8 + 9 + 8 = 25$, kết quả $-21$.
4. **Vị trí (1, 0)**: $(8 + 9 + 8) - (2 + 1 + 1) = 25 - 4 = 21$.
5. **Vị trí (1, 1)**: $(1 + 2 + 1) - (9 + 8 + 7) = 4 - 24 = -20$.
6. Output $D$: $\begin{bmatrix} 21 & -21 \\ 21 & -20 \end{bmatrix}$. Cột trái dương vì đi từ tối sang sáng (mép trái của dải sáng), cột phải âm vì đi từ sáng sang tối (mép phải).
7. **Box** (b): $(0, 0)$: $54/9 = 6$; $(0, 1)$: $54/9 = 6$; $(1, 0)$: $53/9 \approx 5.89$; $(1, 1)$: $53/9 \approx 5.89$. Dải sáng bị san đều ra, không còn thấy mép.
8. **Padding** (c): cần $\frac{4 - 3 + 2P}{1} + 1 = 4$, nên $P = 1$.

Cùng một ảnh, kernel trung bình xoá chi tiết còn kernel hiệu làm chi tiết (chỗ đổi độ sáng) nổi lên. Trang notebook [Convolution trên ảnh](/learn/cv/0-5-conv-2d/) cho kéo thử đúng hai loại kernel này.

> [!warn] Hay sai
> - Phần (a) dùng correlation nên giữ nguyên $D$. Nếu xoay kernel, cả bốn kết quả sẽ đổi dấu.
> - Ở phần (b), mỗi ô của output là trung bình của 9 pixel trong cửa sổ. Dù output chỉ có bốn ô, ta vẫn chia mỗi tổng cho 9.
> - Padding 1 nghĩa là thêm một hàng ở trên và một hàng ở dưới, một cột bên trái và một cột bên phải.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải. Nếu đã làm đúng 4 trên 5 câu, hãy thử giải thích từng bước của câu còn lại rồi tự làm lại.

1. Convert the RGB pixel $(100, 150, 200)$ to grayscale with $Y = 0.299R + 0.587G + 0.114B$. How many bytes does an uncompressed $1920 \times 1080$ 8-bit RGB image take?
2. Apply the 3 × 3 Gaussian kernel $\frac{1}{16}[1, 2, 1; 2, 4, 2; 1, 2, 1]$ and the 3 × 3 box filter to the centre of the patch with rows $(10, 20, 30)$, $(20, 40, 20)$, $(30, 20, 10)$.
3. A 3 × 3 patch has values $5, 7, 6, 255, 6, 5, 7, 6, 0$. Compute the mean and the median. Which filter is better for salt-and-pepper noise, and why?
4. A $7 \times 7$ image is filtered with a $3 \times 3$ kernel, stride 2. What is the output size with padding 1? With padding 0?
5. Filtering with the row kernel $\frac{1}{4}[1, 2, 1]$ and then with the same kernel as a column is the same as one $3 \times 3$ kernel. Write that kernel. How many multiplications per pixel does each way cost?

> [!sol] Câu 1
> $Y = 0.299 \cdot 100 + 0.587 \cdot 150 + 0.114 \cdot 200 = 29.9 + 88.05 + 22.8 = 140.75 \approx 141$.
>
> $1920 \cdot 1080 \cdot 3 = 6\,220\,800$ byte, khoảng 6.2 MB.

> [!sol] Câu 2
> Gaussian: góc $(10 + 30 + 30 + 10) \cdot 1 = 80$, cạnh $(20 + 20 + 20 + 20) \cdot 2 = 160$, tâm $40 \cdot 4 = 160$. Tổng $400/16 = 25$.
>
> Box: $(10 + 20 + 30 + 20 + 40 + 20 + 30 + 20 + 10)/9 = 200/9 \approx 22.2$.

> [!sol] Câu 3
> Mean $= 297/9 = 33$. Sắp xếp $0, 5, 5, 6, 6, 6, 7, 7, 255$, median $= 6$.
>
> Median tốt hơn: pixel nhiễu 0 và 255 nằm ở hai đầu dãy đã sắp nên không làm thay đổi median, còn mean bị 255 kéo lệch.

> [!sol] Câu 4
> Padding 1: $\frac{7 - 3 + 2}{2} + 1 = 4$, output $4 \times 4$.
>
> Padding 0: $\frac{7 - 3}{2} + 1 = 3$, output $3 \times 3$.

> [!sol] Câu 5
> Kernel là cột nhân hàng: $\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}$, chính là Gaussian 3 × 3.
>
> Hai lần 1D tốn $3 + 3 = 6$ phép nhân mỗi pixel, một kernel 3 × 3 tốn 9.

Nếu còn vướng, hãy đối chiếu câu 1 với phần Pixel coordinates và Color space, câu 2 với Tính tay trên một chấm sáng, câu 3 với Median filter, câu 4 với Padding ở viền ảnh và câu 5 với Tính chất của convolution.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| Sampling, quantization | Chia lưới pixel; làm tròn về $2^b$ mức (8-bit: 0 tới 255) |
| Toạ độ ảnh | Gốc trên trái, $I[r, c]$ hàng trước cột sau, $y$ đi xuống |
| Ảnh màu | Tensor $H \times W \times 3$ |
| Grayscale | $0.299R + 0.587G + 0.114B$ |
| HSV | Hue (góc màu), Saturation, Value |
| Histogram equalization | $I' = \operatorname{round}((L - 1)\,\text{CDF}(I))$ |
| Correlation | Giữ nguyên hướng kernel ở mỗi vị trí, nhân từng cặp rồi cộng |
| Convolution | Xoay kernel 180° rồi tính correlation. Kết quả không đổi nếu kernel đối xứng qua tâm |
| Output size | $\frac{W - F + 2P}{S} + 1$, lấy phần nguyên của thương trước khi cộng 1 |
| Box, Gaussian | Làm mờ; Gaussian $\frac{1}{16}[1,2,1;2,4,2;1,2,1]$ |
| Laplacian | $[0,1,0;1,-4,1;0,1,0]$, tổng bằng 0 |
| Median filter | Lấy giá trị ở giữa sau khi sắp xếp, giúp loại salt-and-pepper noise |
| Separable | $K^2 \to 2K$ phép nhân mỗi pixel |
| Conv layer params | $F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}$ |
| Weight sharing | Mọi vị trí dùng chung một kernel |

# Đọc thêm

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), chương 3: point operator, linear filtering, median filter và separable kernel.
- Rafael Gonzalez và Richard Woods, *Digital Image Processing* (bản 4, 2018), chương 2 và 3: sampling, quantization, histogram equalization, spatial filtering.
- Vincent Dumoulin và Francesco Visin, *A guide to convolution arithmetic for deep learning* (2016): mọi trường hợp padding và stride vẽ ra từng ô.
- Simon Prince, *Understanding Deep Learning* (2023), chương 10: convolutional network.
