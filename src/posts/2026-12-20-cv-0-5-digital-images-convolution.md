---
title: "CV 0.5: Ảnh số và convolution"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Pixel, sampling, quantization, không gian màu, phép biến đổi điểm, histogram equalization, rồi convolution: kernel, padding, stride, các filter quen thuộc, median filter, và lớp convolution trong CNN, kèm ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-0-5-digital-images-convolution-en"
---

Máy không nhìn thấy "con mèo", nó chỉ thấy một bảng số. Bài này nói bảng số đó từ đâu ra, và phép tính quan trọng nhất làm trên nó: convolution. Từ Gaussian blur, Sobel, Canny tới mọi lớp của CNN, tất cả đều là "đặt một kernel nhỏ lên ảnh, nhân rồi cộng".

# Bài này dùng ở đâu

| Khái niệm | Slide nào dùng | Mức |
|---|---|---|
| Pixel, toạ độ, ảnh xám và ảnh màu | Mọi bài; Week 6 (color histogram, color moment theo channel) | A |
| Không gian màu RGB, HSV, grayscale | Week 6 global features | B |
| Convolution, correlation, kernel | Week 2 (Gaussian, Sobel, LoG), Week 3 (Harris), Week 5 (HOG, SIFT) | A |
| Padding, stride, kích thước output | Generic Features (CNN, AlexNet), Object Detection | A |
| Box, Gaussian, Laplacian, sharpen, median | Week 2 (smoothing trước khi tìm edge) | A |
| Lớp convolution, số tham số, pooling | Generic Features (CNN, AlexNet), Object Detection (feature map) | A |
| Separable kernel, receptive field | Week 2, Generic Features | B |

Mức A là phải tính tay được, B là hiểu và nhớ công thức, C là đọc lướt.

# Ảnh số là gì

Một tấm ảnh thật có độ sáng thay đổi liên tục. Để máy lưu được, ta làm hai việc:

1. **Sampling**: chia ảnh thành lưới ô vuông, mỗi ô là một **pixel** (picture element) mang một giá trị.
2. **Quantization**: làm tròn giá trị đó về một số mức hữu hạn. Ảnh 8-bit có $2^8 = 256$ mức, từ 0 (đen) tới 255 (trắng).

![Sampling và quantization](figures/cv05-sampling.svg)

Lưới thưa quá thì mất chi tiết (ảnh bị vỡ ô), ít mức quá thì thấy các dải màu loang thay vì chuyển mượt.

## Toạ độ và channel

![Toạ độ pixel và ba channel màu](figures/cv05-coords.svg)

- Ảnh xám là một matrix $H \times W$ ($H$ hàng, $W$ cột). Pixel $I[r, c]$ nằm ở hàng $r$, cột $c$. Gốc toạ độ ở **góc trên trái**, $x$ đi sang phải theo cột, $y$ đi **xuống** theo hàng (vì thế trong bài 0.2 trục $y$ của Sobel chỉ xuống).
- Ảnh màu có ba **channel** R, G, B, nên là một khối $H \times W \times 3$. Trong deep learning gọi là một **tensor**.
- Dung lượng: ảnh $640 \times 480$ màu 8-bit cần $640 \cdot 480 \cdot 3 = 921\,600$ byte, gần 1 MB.

> [!warn] Hàng trước, cột sau
> Viết $I[r, c]$ là hàng trước cột sau, nhưng toạ độ điểm $(x, y)$ là cột trước hàng sau. Lẫn hai cách này là lỗi hay gặp nhất khi tính tay và khi viết code (OpenCV, NumPy dùng `[row, col]`).

## Không gian màu

| Không gian | Ý nghĩa | Dùng khi |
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

# Phép biến đổi điểm

**Point operation** đổi mỗi pixel chỉ dựa vào chính giá trị của nó, không nhìn hàng xóm:

| Phép | Công thức | Tác dụng |
|---|---|---|
| Negative | $I' = 255 - I$ | Đảo sáng tối |
| Brightness, contrast | $I' = aI + b$ | $b$ làm sáng lên, $a > 1$ tăng tương phản |
| Contrast stretching | $I' = \frac{I - I_{\min}}{I_{\max} - I_{\min}} \cdot 255$ | Kéo dải $[I_{\min}, I_{\max}]$ ra hết $[0, 255]$ |
| Thresholding | $I' = 255$ nếu $I > T$, ngược lại 0 | Ra ảnh nhị phân |

Ví dụ contrast stretching từ dải $[50, 150]$: pixel 100 thành $\frac{100 - 50}{100} \cdot 255 = 127.5$.

## Histogram equalization

Ảnh tối có histogram dồn về bên trái. **Histogram equalization** dàn đều histogram ra bằng cách dùng chính **cumulative distribution** (CDF) làm hàm biến đổi:

$$
I' = \operatorname{round}\big((L - 1) \cdot \text{CDF}(I)\big)
$$

với $L$ là số mức xám. Lấy lại ảnh 4 mức của bài 0.3 (histogram $2, 6, 6, 2$ trên 16 pixel):

| Mức cũ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| PMF | 0.125 | 0.375 | 0.375 | 0.125 |
| CDF | 0.125 | 0.5 | 0.875 | 1 |
| $3 \cdot \text{CDF}$ | 0.375 | 1.5 | 2.625 | 3 |
| Mức mới | 0 | 2 | 3 | 3 |

Hai mức giữa bị đẩy ra xa nhau (1 thành 2, 2 thành 3), nên tương phản ở vùng đông pixel nhất tăng lên.

# Convolution

Đây là phép quan trọng nhất của cả môn. Đặt một **kernel** (còn gọi **filter** hay **mask**) nhỏ, thường $3 \times 3$, lên một vùng ảnh, nhân từng ô với ô tương ứng, cộng hết lại, ghi kết quả vào pixel ở tâm. Trượt kernel qua mọi vị trí.

$$
G(i, j) = \sum_{u=-1}^{1}\sum_{v=-1}^{1} K(u, v)\, I(i + u, j + v)
$$

Công thức trên, kernel đặt nguyên như nó là, chính xác tên là **correlation**. **Convolution** đúng nghĩa toán học thì lật kernel 180° trước:

$$
G(i, j) = \sum_{u}\sum_{v} K(u, v)\, I(i - u, j - v)
$$

![Correlation và convolution](figures/cv05-flip.svg)

> [!key] Khi nào lật quan trọng
> Kernel đối xứng (box, Gaussian, Laplacian) thì lật hay không cũng vậy. Kernel không đối xứng như Sobel thì convolution cho kết quả đổi dấu so với correlation. Các thư viện CNN thật ra tính correlation nhưng vẫn gọi là convolution; vì kernel là học ra nên chuyện lật không ảnh hưởng gì.

Kéo khung vàng dưới đây và đổi kernel để thấy từng phép tính:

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

## Viền ảnh: padding

Ở pixel sát mép, kernel thò ra ngoài ảnh. Ba cách xử lý:

- **Zero padding**: coi ngoài ảnh là 0. Đơn giản, CNN hay dùng, nhưng làm viền tối đi khi blur.
- **Replicate**: lặp lại pixel mép.
- **Reflect**: soi gương ảnh qua mép.

![Padding và kích thước output](figures/cv05-padding.svg)

Với ảnh rộng $W$, kernel $F$, padding $P$, **stride** $S$ (mỗi bước nhảy $S$ pixel):

$$
W_{\text{out}} = \frac{W - F + 2P}{S} + 1
$$

Ảnh 5, kernel 3: không padding ra 3, padding 1 ra 5 (giữ nguyên cỡ, gọi là **same**), padding 1 với stride 2 ra 3.

## Các filter hay gặp

| Filter | Kernel | Tác dụng |
|---|---|---|
| Box (mean) | $\frac{1}{9}$ mọi ô | Làm mờ, giảm nhiễu, nhưng tạo viền vuông |
| Gaussian | $\frac{1}{16}[1, 2, 1]^T[1, 2, 1]$ | Làm mờ mượt; bước đầu của Canny, LoG, SIFT |
| Sobel | Bài 0.2 | Gradient theo $x$, $y$ |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$ | Second derivative, nhạy với edge và nhiễu |
| Sharpen | $[0, -1, 0; -1, 5, -1; 0, -1, 0]$ | Ảnh gốc trừ Laplacian: làm nét |

Box, Gaussian, Laplacian, sharpen đều có tổng các ô bằng 1 hoặc 0. Tổng bằng 1 thì vùng phẳng giữ nguyên độ sáng; tổng bằng 0 (Sobel, Laplacian) thì vùng phẳng ra 0, chỉ chỗ thay đổi mới có giá trị.

## Median filter

**Median filter** không phải convolution: nó lấy **trung vị** của 9 pixel thay vì tổng có trọng số. Rất hợp với nhiễu **salt-and-pepper** (pixel trắng hoặc đen lẻ tẻ).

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
- **Separable**: kernel $K \times K$ viết được thành tích một cột và một hàng (như Gaussian, Sobel) thì làm hai lần 1D, tốn $2K$ phép nhân mỗi pixel thay vì $K^2$. Với $K = 7$: 14 thay vì 49.

# Convolution trong CNN

Một **convolutional layer** là nhiều kernel học được, mỗi kernel phủ **hết mọi channel** của input:

- Input $H \times W \times C_{\text{in}}$, mỗi filter có kích thước $F \times F \times C_{\text{in}}$ và một bias.
- Mỗi filter trượt trên input, cho ra một **feature map** (activation map) 2D.
- $C_{\text{out}}$ filter cho output $H_{\text{out}} \times W_{\text{out}} \times C_{\text{out}}$.

$$
\text{Số tham số} = F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}
$$

![Lớp CONV1 của AlexNet](figures/cv05-layer.svg)

> [!ex] AlexNet CONV1
> Input $227 \times 227 \times 3$, 96 filter $11 \times 11$, stride 4, padding 0.
>
> Output: $\frac{227 - 11}{4} + 1 = 55$, tức $55 \times 55 \times 96$.
>
> Tham số: $11 \cdot 11 \cdot 3 \cdot 96 + 96 = 34\,848 + 96 = 34\,944$.
>
> Nếu thay bằng fully connected nối mọi input với mọi output thì cần $154\,587 \cdot 290\,400 \approx 4.5 \times 10^{10}$ weight. Convolution rẻ hơn hàng triệu lần nhờ hai ý: mỗi output chỉ nhìn một vùng nhỏ (**local connectivity**) và mọi vị trí dùng chung một kernel (**weight sharing**).

## Pooling

**Pooling** thu nhỏ feature map, không có tham số nào để học. **Max pooling** $2 \times 2$, stride 2 giữ số lớn nhất trong mỗi ô $2 \times 2$:

![Max pooling](figures/cv05-pool.svg)

Kết quả $\begin{bmatrix} 6 & 5 \\ 3 & 7 \end{bmatrix}$. **Average pooling** lấy trung bình: $\begin{bmatrix} 3.5 & 2 \\ 1.5 & 3.5 \end{bmatrix}$. Pooling giảm 4 lần số giá trị, và làm mạng ít nhạy hơn với những dịch chuyển nhỏ.

## Receptive field

**Receptive field** của một neuron là vùng ảnh gốc ảnh hưởng tới nó. Hai lớp $3 \times 3$ chồng lên nhau nhìn được $5 \times 5$; ba lớp nhìn được $7 \times 7$. Với $C$ channel vào và ra, ba lớp $3 \times 3$ tốn $3 \cdot 9C^2 = 27C^2$ tham số, ít hơn một lớp $7 \times 7$ ($49C^2$) mà lại có thêm hai lần ReLU. Đó là lý do VGG và các mạng sau chỉ dùng kernel $3 \times 3$.

# Ví dụ tính tay đầy đủ

> [!ex] Đề
> Input $4 \times 4$:
> $$
> I = \begin{bmatrix} 1 & 8 & 8 & 1 \\ 2 & 9 & 8 & 1 \\ 1 & 8 & 9 & 2 \\ 1 & 7 & 8 & 1 \end{bmatrix}
> $$
> Một lớp convolution có một filter là Sobel $x$ $\begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}$ (correlation, như CNN), bias $b = -2$, stride 1, không padding. Sau đó là ReLU rồi max pooling $2 \times 2$. Tính kích thước và giá trị ở mỗi bước, và số tham số của lớp.

## Lời giải

1. **Kích thước**: $\frac{4 - 3 + 0}{1} + 1 = 2$, output $2 \times 2$.
2. **Vị trí (0, 0)**, vùng 3 cột đầu, 3 hàng đầu. Mỗi hàng lấy cột phải trừ cột trái: $8 - 1 = 7$, $8 - 2 = 6$, $9 - 1 = 8$. Hàng giữa nhân 2: $7 + 2 \cdot 6 + 8 = 27$.
3. **Vị trí (0, 1)**: $1 - 8 = -7$, $1 - 9 = -8$, $2 - 8 = -6$. Tổng $-7 - 16 - 6 = -29$.
4. **Vị trí (1, 0)**: $8 - 2 = 6$, $9 - 1 = 8$, $8 - 1 = 7$. Tổng $6 + 16 + 7 = 29$.
5. **Vị trí (1, 1)**: $1 - 9 = -8$, $2 - 8 = -6$, $1 - 7 = -6$. Tổng $-8 - 12 - 6 = -26$.
6. **Cộng bias** $-2$: $\begin{bmatrix} 25 & -31 \\ 27 & -28 \end{bmatrix}$.
7. **ReLU**: $\begin{bmatrix} 25 & 0 \\ 27 & 0 \end{bmatrix}$.
8. **Max pooling** $2 \times 2$: $\max(25, 0, 27, 0) = 27$.
9. **Số tham số**: $3 \cdot 3 \cdot 1 \cdot 1 + 1 = 10$.

Cột trái của output dương (tối sang sáng, edge bên trái dải sáng), cột phải âm (sáng sang tối) và bị ReLU xoá. Một filter chỉ "thấy" một loại edge; muốn bắt cả hai chiều thì cần thêm filter.

# Năm câu tự kiểm tra

Câu hỏi viết bằng tiếng Anh như đề thi. Làm ra giấy, không nhìn lại bài. Đúng 4 trên 5 câu là xong phần nền tảng.

1. Convert the RGB pixel $(100, 150, 200)$ to grayscale with $Y = 0.299R + 0.587G + 0.114B$. How many bytes does an uncompressed $1920 \times 1080$ 8-bit RGB image take?
2. Apply the 3 × 3 Gaussian kernel $\frac{1}{16}[1, 2, 1; 2, 4, 2; 1, 2, 1]$ and the 3 × 3 box filter to the centre of the patch with rows $(10, 20, 30)$, $(20, 40, 20)$, $(30, 20, 10)$.
3. A 3 × 3 patch has values $5, 7, 6, 255, 6, 5, 7, 6, 0$. Compute the mean and the median. Which filter is better for salt-and-pepper noise, and why?
4. A convolution layer takes a $32 \times 32 \times 3$ input and has 10 filters of size $5 \times 5$, stride 1, padding 2. Give the output size and the number of parameters (with biases).
5. Apply $2 \times 2$ max pooling with stride 2 to the $4 \times 4$ map with rows $(1, 0, 2, 3)$, $(4, 6, 6, 8)$, $(3, 1, 1, 0)$, $(1, 2, 2, 4)$. How many parameters does a pooling layer learn?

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
> Median tốt hơn: pixel nhiễu 0 và 255 nằm ở hai đầu dãy đã sắp nên không ảnh hưởng tới trung vị, còn mean bị 255 kéo lệch.

> [!sol] Câu 4
> $\frac{32 - 5 + 2 \cdot 2}{1} + 1 = 32$, output $32 \times 32 \times 10$.
>
> Tham số: $5 \cdot 5 \cdot 3 \cdot 10 + 10 = 760$.

> [!sol] Câu 5
> Bốn ô $2 \times 2$: $\max(1, 0, 4, 6) = 6$, $\max(2, 3, 6, 8) = 8$, $\max(3, 1, 1, 2) = 3$, $\max(1, 0, 2, 4) = 4$. Kết quả $\begin{bmatrix} 6 & 8 \\ 3 & 4 \end{bmatrix}$.
>
> Pooling không có tham số nào để học.

Sai câu nào thì đọc lại phần tương ứng: câu 1 Toạ độ và Không gian màu, câu 2 Tính tay trên một chấm sáng, câu 3 Median filter, câu 4 Convolution trong CNN, câu 5 Pooling.

# Thẻ ghi nhớ

| Keyword | Công thức hoặc ý chính |
|---|---|
| Sampling, quantization | Chia lưới pixel; làm tròn về $2^b$ mức (8-bit: 0 tới 255) |
| Toạ độ ảnh | Gốc trên trái, $I[r, c]$ hàng trước cột sau, $y$ đi xuống |
| Ảnh màu | Tensor $H \times W \times 3$ |
| Grayscale | $0.299R + 0.587G + 0.114B$ |
| HSV | Hue (góc màu), Saturation, Value |
| Histogram equalization | $I' = \operatorname{round}((L - 1)\,\text{CDF}(I))$ |
| Correlation | Trượt kernel như nó là, nhân rồi cộng |
| Convolution | Lật kernel 180° rồi trượt; giống correlation nếu kernel đối xứng |
| Output size | $\frac{W - F + 2P}{S} + 1$ |
| Box, Gaussian | Làm mờ; Gaussian $\frac{1}{16}[1,2,1;2,4,2;1,2,1]$ |
| Laplacian | $[0,1,0;1,-4,1;0,1,0]$, tổng bằng 0 |
| Median filter | Trung vị, không phải convolution; trị salt-and-pepper |
| Separable | $K^2 \to 2K$ phép nhân mỗi pixel |
| Conv layer params | $F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}$ |
| Weight sharing | Mọi vị trí dùng chung một kernel |
| Max pooling | Giữ số lớn nhất mỗi ô, không có tham số |
| Receptive field | Hai lớp $3 \times 3$ nhìn $5 \times 5$, ba lớp nhìn $7 \times 7$ |

# Đọc thêm

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), chương 3: point operator, linear filtering, median filter và separable kernel.
- Rafael Gonzalez và Richard Woods, *Digital Image Processing* (bản 4, 2018), chương 2 và 3: sampling, quantization, histogram equalization, spatial filtering.
- Stanford CS231n, ghi chú *Convolutional Neural Networks*: conv layer, pooling, công thức kích thước và số tham số, kèm hình động.
- Vincent Dumoulin và Francesco Visin, *A guide to convolution arithmetic for deep learning* (2016): mọi trường hợp padding và stride vẽ ra từng ô.
- Simon Prince, *Understanding Deep Learning* (2023), chương 10: convolutional network.
- Alex Krizhevsky, Ilya Sutskever và Geoffrey Hinton, *ImageNet Classification with Deep Convolutional Neural Networks* (NeurIPS 2012): bài báo AlexNet.

Hết phần nền tảng. Từ đây là các phần của môn, bắt đầu với camera và calibration.
