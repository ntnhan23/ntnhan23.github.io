---
title: "CV 1: Camera model và calibration"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Camera"
summary: "Pinhole camera, thin lens, perspective projection bằng homogeneous coordinates, intrinsic matrix K, extrinsic [R | t], projection matrix P và cách calibrate camera bằng DLT, có ví dụ tính tay."
lang: "vi"
translation: "2026-12-20-cv-1-camera-calibration-en"
---

Mỗi bức ảnh là thế giới 3D bị ép xuống 2D. Bài này trả lời đúng một câu: một điểm $(X, Y, Z)$ ngoài đời rơi vào pixel $(u, v)$ nào trên ảnh? Câu trả lời gọn lại thành một ma trận $3 \times 4$ tên là $P$. Biết $P$ thì ta đo được kích thước thật từ ảnh, dựng lại 3D, đặt vật ảo vào ảnh (AR). Tìm $P$ từ ảnh chụp một vật đã biết kích thước gọi là calibration.

> [!key] Bài này cần gì
> Bài [0.1](/blog/2026-12-20-cv-0-1-vectors-matrices) (nhân ma trận, homogeneous coordinates, least squares, eigenvector) là đủ. Mức A là phải tính tay được, B là hiểu và nhớ công thức, C là đọc qua.

> [!tip] Lộ trình
> Pinhole camera, rồi lens, rồi phép chiếu perspective viết thành ma trận. Sau đó thêm từng mảnh: pixel và principal point (intrinsic $K$), vị trí và hướng camera (extrinsic $[R \mid t]$). Ghép lại được $P = K[R \mid t]$. Cuối bài làm ngược lại: biết điểm 3D và pixel, tìm $P$.

# Pinhole camera

Lấy một hộp kín, đục một lỗ rất nhỏ ở một mặt. Ánh sáng từ mỗi điểm của vật chỉ lọt qua lỗ theo đúng một tia, rơi lên mặt đối diện. Mặt đó là image plane, lỗ là camera centre (còn gọi optical centre), khoảng cách từ lỗ tới image plane là focal length $f$.

![Pinhole camera: tia sáng từ đỉnh cây đi qua lỗ kim, rơi xuống dưới image plane, nên ảnh bị lộn ngược.](figures/cv11-pinhole.svg)

Ba điều thấy ngay từ hình:

- Ảnh bị **lộn ngược** (cả trên dưới lẫn trái phải), vì tia đi thẳng qua lỗ.
- Vật **xa gấp đôi** thì ảnh **nhỏ một nửa**.
- Mọi điểm nằm trên cùng một tia qua lỗ đều rơi vào cùng một pixel. Ảnh làm **mất độ sâu** $Z$.

> [!def] Virtual image plane
> Để khỏi phải lo chuyện lộn ngược, sách vở đặt một image plane ảo ở **phía trước** lỗ, cách lỗ đúng $f$. Ảnh trên đó cùng chiều với vật, công thức gọn hơn mà kết quả hình học y hệt. Từ đây trở đi ta dùng image plane ảo.

## Aperture: lỗ to hay lỗ nhỏ

Aperture là độ rộng của lỗ.

| Aperture | Điều xảy ra |
|---|---|
| Lỗ to | Mỗi điểm của vật thành một đốm tròn trên ảnh, ảnh **mờ** |
| Lỗ nhỏ | Ảnh nét hơn nhưng ít ánh sáng lọt vào, ảnh **tối**, phải phơi sáng lâu |
| Lỗ quá nhỏ | Ánh sáng bị **diffraction** (nhiễu xạ), ảnh lại mờ |

Không có kích thước lỗ nào vừa nét vừa sáng. Lens sinh ra để giải bài toán này.

# Lens

Lens gom **cả một chùm tia** từ một điểm của vật về lại đúng một điểm trên ảnh. Lỗ to (sáng) mà vẫn nét, với điều kiện vật nằm đúng khoảng cách lens đang focus.

> [!def] Thin lens
> - Tia song song với optical axis đi qua lens sẽ hội tụ tại **focal point**, cách lens $f$.
> - Tia đi qua tâm lens thì đi thẳng, không bị bẻ.
> - Vật cách lens $z_o$, ảnh nét cách lens $z_i$, thỏa **thin lens equation**:
>
> $$
> \frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}
> $$

![Thin lens: hai tia từ đỉnh vật, một tia song song đi qua focal point, một tia qua tâm lens, gặp nhau tại ảnh nét. Sensor đặt lệch thì điểm thành đốm tròn, gọi là circle of confusion.](figures/cv11-lens.svg)

## Tính tay: ảnh nét nằm ở đâu

Lens $f = 50$ mm, vật cách $z_o = 2000$ mm (2 m).

$$
\frac{1}{z_i} = \frac{1}{50} - \frac{1}{2000} = 0.02 - 0.0005 = 0.0195
\quad\Rightarrow\quad z_i = 51.28 \text{ mm}
$$

Vật ở rất xa ($z_o \to \infty$) thì $\frac{1}{z_o} \to 0$, nên $z_i = f$. Đó là lý do pinhole model dùng luôn $f$ làm khoảng cách tới image plane.

## Circle of confusion và depth of field

Sensor chỉ đặt được ở một khoảng $z_i$. Vật ở khoảng cách khác sẽ hội tụ trước hoặc sau sensor, nên trên sensor nó thành một **đốm tròn** thay vì một điểm. Đốm đó là **circle of confusion**. Nếu đốm nhỏ hơn một pixel thì mắt vẫn thấy nét.

> [!def] Depth of field
> Khoảng độ sâu mà vật trong đó vẫn trông nét (circle of confusion đủ nhỏ). Aperture **nhỏ** thì chùm tia hẹp, đốm nhỏ, nên depth of field **rộng**.

F-number $N = f / D$ ($D$ là đường kính aperture). Trong slide: f/5.6 là lỗ to, chỉ người được focus là nét, nền mờ. f/32 là lỗ rất nhỏ, gần như cả cảnh đều nét nhưng cần nhiều ánh sáng hơn.

> [!warn] Hay nhầm
> Số f **lớn** (f/32) nghĩa là lỗ **nhỏ**, vì $N = f/D$. Lỗ nhỏ thì depth of field rộng, ảnh tối hơn.

# Perspective projection

Quay lại pinhole với image plane ảo. Đặt camera centre ở gốc tọa độ, trục $Z$ nhìn thẳng ra trước (optical axis), image plane là mặt $Z = f$. Điểm $(X, Y, Z)$ chiếu thành $(x, y)$ trên image plane.

![Similar triangles: tam giác lớn có cạnh Z và Y, tam giác nhỏ có cạnh f và y, nên y / f = Y / Z.](figures/cv11-similar.svg)

Hai tam giác đồng dạng cho ngay:

$$
\frac{x}{f} = \frac{X}{Z}, \quad \frac{y}{f} = \frac{Y}{Z}
\qquad\Rightarrow\qquad
x = f\frac{X}{Z}, \quad y = f\frac{Y}{Z}
$$

> [!key]
> Chiếu perspective là **chia cho độ sâu $Z$**. Vật càng xa thì $Z$ càng lớn, ảnh càng nhỏ. Phép chia này làm phép chiếu **không tuyến tính** theo $(X, Y, Z)$.

## Tính thử

Với $f = 2$:

| Điểm 3D | $x = 2X/Z$ | $y = 2Y/Z$ | Ảnh |
|---|---|---|---|
| $(4, 6, 2)$ | 4 | 6 | $(4, 6)$ |
| $(4, 6, 4)$ | 2 | 3 | $(2, 3)$ |
| $(8, 12, 4)$ | 4 | 6 | $(4, 6)$ |

Điểm thứ hai xa gấp đôi điểm đầu nên ảnh nhỏ một nửa. Điểm thứ ba khác hẳn điểm đầu ngoài đời nhưng cho **cùng pixel**, vì nó nằm trên cùng tia qua camera centre: $(8, 12, 4) = 2 \cdot (4, 6, 2)$.

## Perspective giữ gì, làm mất gì

| Giữ | Mất |
|---|---|
| Đường thẳng vẫn là đường thẳng | Độ dài, kích thước (phụ thuộc $Z$) |
| Điểm thuộc đường thẳng vẫn thuộc đường đó | Góc giữa hai đường |
| | Song song: các đường song song ngoài đời gặp nhau tại **vanishing point** trên ảnh |

Đường ray tàu là ví dụ quen thuộc: hai thanh ray song song nhưng trên ảnh chụm lại thành một điểm ở chân trời.

# Homogeneous coordinates cho phép chiếu

Phép chia cho $Z$ làm ta không viết được phép chiếu thành phép nhân ma trận. Homogeneous coordinates gỡ chuyện đó: thêm một tọa độ và **để dành phép chia tới bước cuối cùng**.

- Điểm ảnh $(x, y)$ viết thành $(x, y, 1)$. Ngược lại $(x, y, w)$ ứng với $(x/w,$ $y/w)$.
- Điểm 3D $(X, Y, Z)$ viết thành $(X, Y, Z, 1)$.
- Nhân một số khác 0 vào cả vector vẫn là **cùng một điểm**: $(2, 3, 1)$ và $(4, 6, 2)$ là một.

Phép chiếu pinhole giờ là một phép nhân:

$$
\begin{bmatrix} fX \\ fY \\ Z \end{bmatrix}
=
\begin{bmatrix} f & 0 & 0 & 0 \\ 0 & f & 0 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
\quad\Rightarrow\quad
(x, y) = \left(\frac{fX}{Z}, \frac{fY}{Z}\right)
$$

Ma trận $3 \times 4$ này viết gọn là $\text{diag}(f, f, 1)\,[I \mid 0]$: phần $[I \mid 0]$ giữ nguyên tọa độ camera, phần $\text{diag}(f, f, 1)$ nhân $f$.

> [!key]
> Quy trình luôn là: **nhân ma trận** ra vector 3 số $(a, b, c)$, rồi **chia hai số đầu cho số cuối**: $(a/c,$ $b/c)$. Quên bước chia là lỗi số một trong bài thi.

# Orthographic projection

Khi vật ở rất xa và độ sâu các điểm trên vật gần như bằng nhau, các tia chiếu gần như **song song**. Lúc đó bỏ luôn phép chia:

$$
x = X, \quad y = Y
\qquad
\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}
=
\begin{bmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
$$

![Bên trái perspective: tia hội tụ về camera centre, khối gần to hơn khối xa. Bên phải orthographic: tia song song, hai khối bằng nhau trên ảnh.](figures/cv11-ortho.svg)

| | Perspective | Orthographic |
|---|---|---|
| Tia chiếu | Hội tụ tại camera centre | Song song với nhau |
| Vật xa | Nhỏ hơn | Bằng kích thước |
| Đường song song | Gặp nhau tại vanishing point | Vẫn song song |
| Tuyến tính | Không (chia $Z$) | Có |
| Dùng khi | Camera thường | Vật xa, ảnh vệ tinh, **telecentric lens** trong đo lường công nghiệp |

> [!tip] Weak perspective
> Bản lai giữa hai cái: cả vật có chung một độ sâu trung bình $Z_0$, nên $x = \frac{f}{Z_0}X$, $y = \frac{f}{Z_0}Y$. Tức là orthographic rồi nhân một hệ số scale. Dùng được khi độ sâu của vật nhỏ hơn nhiều so với khoảng cách tới camera (thường lấy mốc nhỏ hơn khoảng 1/10).

# Intrinsic parameters

Công thức $x = fX/Z$ cho tọa độ trên image plane, đo bằng mm, gốc ở **giữa** ảnh. Ảnh số thì đo bằng **pixel**, gốc ở **góc trên bên trái**. Intrinsic parameters lo phần chuyển đổi này. Chúng là của riêng chiếc camera (lens, sensor), không đổi khi ta cầm camera đi chỗ khác.

![Image plane: gốc pixel ở góc trên bên trái, principal point (x0, y0) là chỗ optical axis xuyên qua ảnh, gần giữa ảnh. Pixel có thể không vuông.](figures/cv11-pixel.svg)

## Từng mảnh một

1. **Principal point** $(x_0, y_0)$: chỗ optical axis xuyên qua sensor, tính bằng pixel. Cộng nó vào để dời gốc từ giữa ảnh ra góc:
$$
u = f\frac{X}{Z} + x_0, \quad v = f\frac{Y}{Z} + y_0
$$
2. **Pixel magnification** $m_x, m_y$: số pixel trên mỗi mm theo hai trục. Đổi $f$ từ mm sang pixel: $\alpha_x = f\,m_x$, $\alpha_y = f\,m_y$. Pixel không vuông thì $\alpha_x \ne \alpha_y$.
3. **Skew** $s$: sensor lệch, hai trục pixel không vuông góc. Camera hiện đại gần như luôn có $s = 0$.

Ghép lại thành **intrinsic matrix** (camera calibration matrix):

$$
K =
\begin{bmatrix} \alpha_x & s & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

> [!key] 5 intrinsic parameters
> $\alpha_x, \alpha_y, s, x_0, y_0$. Camera lý tưởng (pixel vuông, không skew) chỉ còn 3: $f, x_0, y_0$, với $K = \begin{bmatrix} f & 0 & x_0 \\ 0 & f & y_0 \\ 0 & 0 & 1 \end{bmatrix}$.

Với tọa độ camera $(X, Y, Z)$, pixel là:

$$
\begin{bmatrix} a \\ b \\ c \end{bmatrix} = K \begin{bmatrix} X \\ Y \\ Z \end{bmatrix},
\qquad (u, v) = \left(\frac{a}{c}, \frac{b}{c}\right)
$$

Viết với điểm 4 chiều thì $P = K[I \mid 0]$.

## Tính tay với K

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$ (ảnh $640 \times 480$, principal point ở giữa). Điểm trong tọa độ camera $(1, 0.5, 10)$:

$$
K \begin{bmatrix} 1 \\ 0.5 \\ 10 \end{bmatrix}
=
\begin{bmatrix} 800 \cdot 1 + 320 \cdot 10 \\ 800 \cdot 0.5 + 240 \cdot 10 \\ 10 \end{bmatrix}
=
\begin{bmatrix} 4000 \\ 2800 \\ 10 \end{bmatrix}
\quad\Rightarrow\quad (u, v) = (400, 280)
$$

Kiểm tra bằng công thức rời: $u = 800 \cdot \frac{1}{10} + 320 = 400$, $v = 800 \cdot \frac{0.5}{10} + 240 = 280$. Khớp.

## Lens distortion

Lens thật bẻ tia không hoàn hảo. Đường thẳng ngoài đời thành đường **cong** trên ảnh, càng ra mép ảnh càng cong. Phổ biến nhất là **radial distortion**:

- **Barrel**: ảnh phình ra như cái thùng, hay gặp ở lens góc rộng, camera hành trình, GoPro.
- **Pincushion**: ảnh lõm vào giữa các cạnh, hay gặp ở lens tele.

![Lưới vuông bình thường, lưới bị barrel distortion phình ra, và lưới bị pincushion lõm vào.](figures/cv11-distortion.svg)

Mô hình thường dùng, với $r$ là khoảng cách tới principal point (đã chuẩn hóa):

$$
x_d = x\,(1 + k_1 r^2 + k_2 r^4), \quad y_d = y\,(1 + k_1 r^2 + k_2 r^4)
$$

$k_1 < 0$ ra barrel, $k_1 > 0$ ra pincushion. Distortion **không tuyến tính** nên **không nằm trong $K$**. Nó được ước lượng riêng khi calibrate, rồi dùng để "nắn thẳng" ảnh (undistort) trước khi áp dụng mô hình pinhole.

# Extrinsic parameters

Đến giờ ta coi điểm đã nằm trong tọa độ camera. Ngoài đời, điểm được cho trong một **world coordinate frame** chung (ví dụ góc phòng, góc bàn cờ calibration). Extrinsic parameters cho biết camera **đặt ở đâu** và **quay hướng nào** trong world frame.

![Hai hệ tọa độ: world frame ở góc bàn cờ, camera frame ở camera centre C. Một điểm X có tọa độ khác nhau trong hai frame, nối với nhau bằng R và t.](figures/cv11-extrinsic.svg)

- $\tilde{C}$: vị trí camera centre trong world frame (3 số).
- $R$: ma trận xoay $3 \times 3$ từ world sang camera (3 góc).

Đổi một điểm $\tilde{X}$ (world) sang tọa độ camera: dời gốc về camera rồi xoay.

$$
\tilde{X}_{cam} = R\,(\tilde{X} - \tilde{C}) = R\tilde{X} + t, \qquad t = -R\tilde{C}
$$

Viết bằng homogeneous coordinates:

$$
X_{cam} = \begin{bmatrix} R & t \end{bmatrix} \begin{bmatrix} \tilde{X} \\ 1 \end{bmatrix}
$$

> [!warn] t không phải vị trí camera
> $t = -R\tilde{C}$ là vị trí **gốc world nhìn từ camera**, không phải vị trí camera. Muốn lấy vị trí camera thì $\tilde{C} = -R^{\top}t$ (vì $R^{-1} = R^{\top}$).

# Projection matrix P = K[R | t]

Ghép hai bước: world sang camera bằng $[R \mid t]$, camera sang pixel bằng $K$.

$$
x = K\,[R \mid t]\,X = P X, \qquad P = K[R \mid t]
$$

$P$ là ma trận $3 \times 4$.

![Chuỗi phép biến đổi: điểm world 4 số, nhân [R | t] ra tọa độ camera 3 số, nhân K ra 3 số homogeneous, chia cho số cuối ra pixel (u, v).](figures/cv11-pipeline.svg)

## Đếm degrees of freedom

| Phần | Tham số | Số |
|---|---|---|
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$ | 5 |
| $R$ | 3 góc xoay | 3 |
| $t$ (hay $\tilde{C}$) | 3 tọa độ | 3 |
| **Tổng** | | **11** |

$P$ có 12 số nhưng chỉ 11 degrees of freedom, vì nhân cả $P$ với một số khác 0 không đổi pixel nào (homogeneous). Con số 11 này quyết định ở phần calibration có bao nhiêu ẩn.

> [!key] Camera centre là null space của P
> $P C = 0$ với $C = (\tilde{C}, 1)$. Kiểm tra: $[R \mid t]\,C = R\tilde{C} + t = R\tilde{C} - R\tilde{C} = 0$. Camera centre là điểm duy nhất không chiếu ra pixel nào.

## Ví dụ tính tay đầy đủ

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$, camera không xoay ($R = I$), đặt ở $\tilde{C} = (0, 0, -5)$, tức lùi ra sau 5 đơn vị. Chiếu điểm world $\tilde{X} = (1, 0.5, 5)$.

**Bước 1**, tính $t$: $t = -R\tilde{C} = (0, 0, 5)$.

**Bước 2**, sang tọa độ camera: $\tilde{X}_{cam} = \tilde{X} + t = (1, 0.5, 10)$.

**Bước 3**, nhân $K$ rồi chia, y như phần trên: $(u, v) = (400, 280)$.

Hoặc tính hẳn $P$ một lần:

$$
P = K[I \mid t] =
\begin{bmatrix} 800 & 0 & 320 & 1600 \\ 0 & 800 & 240 & 1200 \\ 0 & 0 & 1 & 5 \end{bmatrix},
\qquad
P \begin{bmatrix} 1 \\ 0.5 \\ 5 \\ 1 \end{bmatrix} = \begin{bmatrix} 4000 \\ 2800 \\ 10 \end{bmatrix}
$$

Cột cuối $1600 = 320 \cdot 5$, $1200 = 240 \cdot 5$, chính là $K t$. Kiểm tra null space: $P\,(0, 0, -5, 1)^{\top} = (-1600 + 1600, \; -1200 + 1200, \; -5 + 5) = (0, 0, 0)$. Đúng.

> [!ex] Camera có xoay
> Camera ở gốc, xoay $90°$ quanh trục $Y$ để nhìn theo hướng $+X$ của world: $R = \begin{bmatrix} 0 & 0 & -1 \\ 0 & 1 & 0 \\ 1 & 0 & 0 \end{bmatrix}$, $t = 0$. Điểm world $(10, 1, 2)$ thành tọa độ camera $R\tilde{X} = (-2, 1, 10)$: điểm ở xa 10 đơn vị phía trước, lệch trái 2. Với $K$ ở trên: $u = 800 \cdot (-0.2) + 320 = 160$, $v = 800 \cdot 0.1 + 240 = 320$.

# Camera calibration

Calibration là bài toán ngược: **biết** nhiều điểm 3D $X_i$ (trên một vật mẫu đo sẵn kích thước) và pixel $(u_i, v_i)$ của chúng trên ảnh, **tìm** $P$, rồi tách $P$ ra $K$, $R$, $t$.

Vật mẫu thường là bàn cờ (checkerboard), hoặc hai bàn cờ ghép vuông góc thành một góc 3D. Góc các ô cờ dễ tìm chính xác trên ảnh và biết trước tọa độ thật.

## Mỗi điểm cho 2 phương trình

Gọi ba hàng của $P$ là $p_1^{\top}, p_2^{\top}, p_3^{\top}$ (mỗi hàng 4 số). Phép chiếu:

$$
u_i = \frac{p_1^{\top} X_i}{p_3^{\top} X_i}, \qquad v_i = \frac{p_2^{\top} X_i}{p_3^{\top} X_i}
$$

Nhân chéo để bỏ mẫu, được hai phương trình **tuyến tính** theo 12 ẩn của $P$:

$$
p_1^{\top} X_i - u_i\, p_3^{\top} X_i = 0, \qquad p_2^{\top} X_i - v_i\, p_3^{\top} X_i = 0
$$

Xếp 12 ẩn thành vector $p = (p_1, p_2, p_3)$, mỗi điểm cho 2 hàng của ma trận $A$:

$$
\begin{bmatrix}
X_i^{\top} & 0^{\top} & -u_i X_i^{\top} \\
0^{\top} & X_i^{\top} & -v_i X_i^{\top}
\end{bmatrix} p = 0
$$

> [!ex] Viết hai hàng cho một điểm
> $X = (1, 2, 3)$, tức $X_i = (1, 2, 3, 1)$, pixel $(150, 200)$:
>
> Hàng 1: $(1, 2, 3, 1,$ $0, 0, 0, 0,$ $-150, -300, -450, -150)$
>
> Hàng 2: $(0, 0, 0, 0,$ $1, 2, 3, 1,$ $-200, -400, -600, -200)$

## Cần bao nhiêu điểm

11 degrees of freedom, mỗi điểm 2 phương trình, nên cần ít nhất $\lceil 11/2 \rceil = 6$ điểm. Thực tế dùng vài chục tới vài trăm điểm để giảm ảnh hưởng của nhiễu.

> [!warn] Các điểm không được nằm trên một mặt phẳng
> Với DLT ở trên, nếu mọi $X_i$ cùng nằm trên một mặt phẳng thì $A$ suy biến, có vô số nghiệm. Vì vậy vật mẫu cổ điển là **hai** mặt bàn cờ vuông góc. Muốn dùng **một** bàn cờ phẳng thì phải chụp nhiều ảnh ở nhiều góc khác nhau (phương pháp Zhang, dùng trong OpenCV).

## Giải Ap = 0

Có hai cách, đều là least squares ở bài 0.1:

1. **Cách trong slide**: chốt $p_{34} = 1$ (được phép vì $P$ chỉ xác định tới một hệ số scale). Còn 11 ẩn, chuyển cột cuối sang vế phải, giải $A' p' = b$ bằng least squares: $p' = (A'^{\top}A')^{-1}A'^{\top}b$.
2. **Cách chuẩn trong sách**: tìm $p$ với $\|p\| = 1$ làm $\|Ap\|$ nhỏ nhất. Nghiệm là **eigenvector của $A^{\top}A$ ứng với eigenvalue nhỏ nhất** (tương đương singular vector cuối của SVD). Cách này không hỏng khi $p_{34}$ thật sự gần 0.

## Tách P ra K, R, t

Ba cột đầu của $P$ là $M = KR$, cột cuối là $p_4 = Kt$.

- $K$ là tam giác trên, $R$ là ma trận xoay, nên tách $M$ bằng **RQ decomposition** ra đúng $K$ và $R$.
- Camera centre: $\tilde{C} = -M^{-1}p_4$.
- Rồi $t = -R\tilde{C}$.

> [!tip] Công thức tay khi không có skew (slide, theo Forsyth và Ponce)
> Viết $M = \rho\begin{bmatrix} a_1^{\top} \\ a_2^{\top} \\ a_3^{\top} \end{bmatrix}$ với $\rho = \pm 1/\|a_3\|$. Khi đó:
> $x_0 = \rho^2 (a_1 \cdot a_3)$, $y_0 = \rho^2 (a_2 \cdot a_3)$, $\alpha_x = \rho^2 \|a_1 \times a_3\|$, $\alpha_y = \rho^2 \|a_2 \times a_3\|$, $r_3 = \rho\, a_3$, $r_1 = \frac{a_2 \times a_3}{\|a_2 \times a_3\|}$, $r_2 = r_3 \times r_1$.

Thử lại với ví dụ ở trên ($M = K$ vì $R = I$): $a_1 = (800, 0, 320)$, $a_3 = (0, 0, 1)$, $\rho = 1$. $x_0 = a_1 \cdot a_3 = 320$. $a_1 \times a_3 = (0, -800, 0)$, độ dài 800 $= \alpha_x$. Đúng.

## Tinh chỉnh

Nghiệm tuyến tính chỉ là điểm xuất phát. Bước cuối là tối ưu phi tuyến (Levenberg-Marquardt) để giảm **reprojection error**: tổng bình phương khoảng cách giữa pixel đo được và pixel chiếu lại từ $P$, đồng thời ước lượng luôn hệ số distortion $k_1, k_2$. Calibration tốt thường có reprojection error dưới 0.5 pixel.

> [!tip] Ngoài đời làm thế nào
> In một bàn cờ, chụp 10 tới 20 ảnh ở nhiều góc, gọi `cv2.findChessboardCorners` rồi `cv2.calibrateCamera` trong OpenCV (hoặc Camera Calibration Toolbox của Bouguet trong MATLAB). Kết quả là $K$, hệ số distortion, và $R$, $t$ cho từng ảnh.

# Ví dụ tính tay kiểu đề thi

> [!ex] Đề mẫu
> Camera có $K = \begin{bmatrix} 100 & 0 & 50 \\ 0 & 100 & 50 \\ 0 & 0 & 1 \end{bmatrix}$, không xoay, camera centre tại $\tilde{C} = (2, 0, 0)$ trong world frame.
> (a) Tìm $t$ và $P$. (b) Chiếu điểm $(3, 1, 4)$. (c) Chứng minh $P$ chiếu $\tilde{C}$ ra vector 0. (d) $P$ có bao nhiêu degrees of freedom?

## Lời giải

(a) $t = -R\tilde{C} = (-2, 0, 0)$.

$$
P = K[I \mid t] = \begin{bmatrix} 100 & 0 & 50 & -200 \\ 0 & 100 & 50 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
$$

(b) $P\,(3, 1, 4, 1)^{\top} = (300 + 200 - 200, \; 100 + 200, \; 4) = (300, 300, 4)$. Chia cho 4: $(u, v) = (75, 75)$.

Kiểm tra theo từng bước: tọa độ camera $= (3 - 2, 1, 4) = (1, 1, 4)$, $u = 100 \cdot \frac{1}{4} + 50 = 75$. Khớp.

(c) $P\,(2, 0, 0, 1)^{\top} = (200 - 200, \; 0, \; 0) = (0, 0, 0)$.

(d) 11: 5 intrinsic, 3 rotation, 3 translation. Ở đề này $K$ có pixel vuông và skew 0 nên thật ra chỉ cần 3 intrinsic, tổng 9.

> [!warn] Hay sai
> - Quên chia cho số cuối, ghi luôn $(300, 300)$.
> - Lấy $t = \tilde{C}$ thay vì $t = -R\tilde{C}$.
> - Nói $P$ có 12 degrees of freedom.
> - Nhầm f-number lớn là lỗ to.
> - Calibrate bằng các điểm cùng nằm trên một mặt phẳng với DLT.
> - Quên rằng distortion không nằm trong $K$.

# Năm câu tự kiểm tra

Đề bằng tiếng Anh như đề thi. Tự làm ra giấy trước rồi mới mở lời giải.

1. A thin lens has $f = 50$ mm. An object is $1$ m away. How far behind the lens is the sharp image? What happens to the image distance when the object moves very far away?
2. A camera has $f = 400$ pixels, square pixels, no skew, principal point $(320, 240)$. Project the camera-frame point $(2, -1, 8)$ to pixel coordinates.
3. How many degrees of freedom does a general $3 \times 4$ camera matrix have? Split them into intrinsic and extrinsic. How many remain if the camera has zero skew and square pixels?
4. A camera has $R = I$ and centre $\tilde{C} = (0, 0, -10)$. With $K = \begin{bmatrix} 500 & 0 & 250 \\ 0 & 500 & 250 \\ 0 & 0 & 1 \end{bmatrix}$, compute $t$, then the pixel of the world point $(2, 4, 10)$.
5. In DLT calibration, a world point $(1, 0, 2)$ is seen at pixel $(10, 20)$. Write its two rows of $A$. What is the minimum number of points, and why must they not all lie on one plane?

> [!sol] Câu 1
> $\frac{1}{z_i} = \frac{1}{50} - \frac{1}{1000} = 0.019$, nên $z_i \approx 52.63$ mm. Vật ra rất xa thì $\frac{1}{z_o} \to 0$, $z_i \to f = 50$ mm.

> [!sol] Câu 2
> $u = 400 \cdot \frac{2}{8} + 320 = 420$, $v = 400 \cdot \frac{-1}{8} + 240 = 190$. Pixel $(420, 190)$.

> [!sol] Câu 3
> 11 = 5 intrinsic ($\alpha_x, \alpha_y, s, x_0, y_0$) + 3 rotation + 3 translation. Skew 0 và pixel vuông ($\alpha_x = \alpha_y$) bớt 2, còn 9.

> [!sol] Câu 4
> $t = -R\tilde{C} = (0, 0, 10)$. Tọa độ camera $(2, 4, 20)$. $u = 500 \cdot \frac{2}{20} + 250 = 300$, $v = 500 \cdot \frac{4}{20} + 250 = 350$. Pixel $(300, 350)$.

> [!sol] Câu 5
> $X_i = (1, 0, 2, 1)$.
> Hàng 1: $(1, 0, 2, 1,$ $0, 0, 0, 0,$ $-10, 0, -20, -10)$.
> Hàng 2: $(0, 0, 0, 0,$ $1, 0, 2, 1,$ $-20, 0, -40, -20)$.
> Ít nhất 6 điểm (11 ẩn, mỗi điểm 2 phương trình). Nếu mọi điểm cùng một mặt phẳng thì $A$ suy biến, nghiệm $P$ không duy nhất.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Pinhole | Ảnh lộn ngược, mất độ sâu, lỗ to thì mờ, lỗ nhỏ thì tối |
| Thin lens equation | $\frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}$ |
| Depth of field | Aperture nhỏ (f-number lớn) thì rộng |
| Perspective | $x = fX/Z$, $y = fY/Z$, chia cho độ sâu |
| Vanishing point | Chỗ các đường song song ngoài đời gặp nhau trên ảnh |
| Orthographic | $x = X$, $y = Y$, tia song song, tuyến tính |
| Weak perspective | $x = (f/Z_0) X$, độ sâu vật nhỏ so với khoảng cách |
| Homogeneous | Nhân ma trận xong mới chia cho số cuối |
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$: 5 intrinsic |
| Extrinsic | $\tilde{X}_{cam} = R(\tilde{X} - \tilde{C})$, $t = -R\tilde{C}$ |
| $P$ | $K[R \mid t]$, $3 \times 4$, 11 degrees of freedom, $PC = 0$ |
| Radial distortion | Barrel ($k_1 < 0$), pincushion ($k_1 > 0$), không nằm trong $K$ |
| DLT | 2 phương trình mỗi điểm, ít nhất 6 điểm, không đồng phẳng |
| Giải | $p_{34} = 1$ rồi least squares, hoặc eigenvector nhỏ nhất của $A^{\top}A$ |
| Tách $P$ | RQ decomposition của $M = KR$, $\tilde{C} = -M^{-1}p_4$ |
| Reprojection error | Khoảng cách pixel đo với pixel chiếu lại, tối ưu ở bước cuối |

# Đọc thêm

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), mục 2.1 (geometric primitives và camera) và chương 11.1 (calibration). Sách miễn phí trên trang của tác giả.
- Hartley và Zisserman, *Multiple View Geometry in Computer Vision*, chương 6 (camera models) và chương 7 (computation of the camera matrix, DLT). Đây là nguồn gốc của ký hiệu $P = K[R \mid t]$ và $\tilde{C}$.
- Forsyth và Ponce, *Computer Vision: A Modern Approach*, chương 1, nguồn của công thức tách intrinsic trong slide.
- CMU 16-385 Computer Vision, các bài Camera models và Camera calibration.
- Stanford CS231A, course notes 1: Camera models.
- Zhengyou Zhang, *A Flexible New Technique for Camera Calibration*, 2000: calibrate bằng một bàn cờ phẳng.
- OpenCV tutorial *Camera Calibration* để tự làm với webcam.

Bài tiếp theo là phần 2: edge và contour.
