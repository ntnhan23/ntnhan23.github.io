---
title: "CV 1: Camera model và calibration"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Camera"
summary: "Pinhole camera, thin lens, perspective projection bằng homogeneous coordinates, intrinsic matrix K, extrinsic [R | t], projection matrix P và cách calibrate camera bằng DLT, có ví dụ tính tay."
lang: "vi"
translation: "cv/1-camera-calibration-en"
---

Mỗi bức ảnh là thế giới 3D bị ép xuống 2D. Bài này trả lời đúng một câu: một điểm $(X, Y, Z)$ ngoài đời rơi vào pixel $(u, v)$ nào trên ảnh? Câu trả lời gọn lại thành một ma trận $3 \times 4$ tên là $P$. Biết $P$ thì ta đo được kích thước thật từ ảnh, dựng lại 3D, đặt vật ảo vào ảnh (AR). Tìm $P$ từ ảnh chụp một vật đã biết kích thước gọi là calibration.

> [!key] Bài này cần gì
> Bài [0.1](/learn/cv/0-1-vectors-matrices) (nhân ma trận, homogeneous coordinates, least squares, eigenvector) là đủ. Ở mức A, bạn nên tự tính được bằng tay. Mức B cần hiểu và nhớ công thức. Mức C chỉ cần đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta bắt đầu với pinhole camera và lens, rồi viết perspective projection dưới dạng ma trận. Intrinsic matrix $K$ cho biết cách đổi sang pixel, còn extrinsic parameters $[R \mid t]$ cho biết camera đặt ở đâu và nhìn theo hướng nào. Ghép hai phần lại được $P = K[R \mid t]$. Sau đó ta làm ngược lại, tìm $P$ từ các điểm 3D và pixel tương ứng. Sau thẻ ghi nhớ, ta đi sâu hơn vào hai ứng dụng. Đầu tiên, dùng $K$ để tính field of view và tìm vanishing point của hai thanh ray. Tiếp đó, tìm $K$ từ nhiều ảnh chụp cùng một bàn cờ phẳng.

# Pinhole camera

Thử cách đơn giản nhất để chụp ảnh: dựng một tấm film trần trước cái cây. Có ra ảnh không? Không. Mỗi điểm trên film nhận ánh sáng từ **mọi** điểm của cây cùng lúc, nên cả tấm film chỉ là một màu nhòe.

Cách sửa: chắn một tấm bìa (barrier) giữa cây và film, chỉ chừa một lỗ rất nhỏ. Lỗ đó gọi là **aperture**. Giờ ánh sáng từ mỗi điểm của cây chỉ lọt qua lỗ theo đúng một tia và rơi vào đúng một chỗ trên film. Hết nhòe, có ảnh. Đó là pinhole camera, chiếc camera đầu tiên, Aristotle đã biết tới.

Mặt hứng ảnh là image plane, lỗ là camera centre (còn gọi optical centre hay centre of projection, viết tắt COP), khoảng cách từ lỗ tới image plane là focal length $f$.

![Pinhole camera: tia sáng từ đỉnh cây đi qua lỗ kim, rơi xuống dưới image plane, nên ảnh bị lộn ngược.](figures/cv11-pinhole.svg)

Ba điều thấy ngay từ hình:

- Ảnh bị **lộn ngược** (cả trên dưới lẫn trái phải), vì tia đi thẳng qua lỗ.
- Vật **xa gấp đôi** thì ảnh **nhỏ một nửa**.
- Mọi điểm nằm trên cùng một tia qua lỗ đều rơi vào cùng một pixel. Ảnh làm **mất độ sâu** $Z$.

> [!def] Virtual image plane
> Để khỏi phải lo chuyện lộn ngược, sách vở đặt một image plane ảo ở **phía trước** lỗ, cách lỗ đúng $f$. Ảnh trên đó cùng chiều với vật, công thức gọn hơn mà kết quả hình học y hệt. Từ đây trở đi ta dùng image plane ảo. Mặt phẳng ảo này còn gọi là projection plane (PP), nằm trước COP.

> [!tip] Mắt người cũng là một camera
> Con ngươi là aperture, thủy tinh thể là lens, **retina** (võng mạc) đóng vai film. Retina gồm hai loại tế bào: **rods** nhạy với ánh sáng (nhìn được lúc tối), **cones** lo cảm nhận màu. Film hóa học ghi ảnh bằng phản ứng của tinh thể silver-halide khi gặp ánh sáng.

## Aperture: lỗ to hay lỗ nhỏ

Aperture là độ rộng của lỗ. Lỗ nhỏ cỡ nào thì vừa? Thử ba mức:

| Aperture | Điều xảy ra |
|---|---|
| Lỗ to | Mỗi điểm của vật thành một đốm tròn trên ảnh, ảnh **mờ** |
| Lỗ nhỏ | Ảnh nét hơn nhưng ít ánh sáng lọt vào, ảnh **tối**, phải phơi sáng lâu |
| Lỗ quá nhỏ | Ánh sáng bị **diffraction** (nhiễu xạ), ảnh lại mờ |

Không có kích thước lỗ nào vừa nét vừa sáng. Lens sinh ra để giải bài toán này.

# Lens

Pinhole bắt ta chọn: hoặc nét, hoặc sáng. Muốn cả hai thì cứ mở lỗ to cho nhiều ánh sáng vào, rồi đặt vào lỗ một miếng thủy tinh cong để bẻ các tia đi lạc về lại đúng chỗ. Miếng thủy tinh đó là lens.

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

Vài điều nên biết thêm về lens:

- $f$ phụ thuộc **hình dạng** lens và **index of refraction** (chiết suất) của vật liệu. Đổi hình dạng lens là đổi focal length.
- Aperture đường kính $D$ giới hạn chùm tia được đi qua. Nó nằm trước hay sau lens đều được.
- Lens thường có mặt cầu (spherical) vì dễ chế tạo.
- **Shutter speed** là thời gian màn trập mở. Mở lâu thì ảnh sáng hơn, nhưng vật đang chuyển động sẽ bị nhòe.

## Tính tay: ảnh nét nằm ở đâu

Lens 50 mm muốn chụp nét một người đứng cách 2 m thì sensor phải đặt cách lens bao xa? Thay $f = 50$ mm, $z_o = 2000$ mm vào thin lens equation:

$$
\frac{1}{z_i} = \frac{1}{50} - \frac{1}{2000} = 0.02 - 0.0005 = 0.0195
\quad\Rightarrow\quad z_i = 51.28 \text{ mm}
$$

Vật ở rất xa ($z_o \to \infty$) thì $\frac{1}{z_o} \to 0$, nên $z_i = f$. Đó là lý do pinhole model dùng luôn $f$ làm khoảng cách tới image plane.

## Circle of confusion và depth of field

Ví dụ trên cho thấy mỗi khoảng cách vật $z_o$ đòi một $z_i$ riêng. Nhưng sensor chỉ đặt được ở một khoảng $z_i$. Vật ở khoảng cách khác sẽ hội tụ trước hoặc sau sensor, nên trên sensor nó thành một **đốm tròn** thay vì một điểm. Đốm đó là **circle of confusion**. Nếu đốm nhỏ hơn một pixel thì mắt vẫn thấy nét.

> [!def] Depth of field
> Khoảng độ sâu mà vật trong đó vẫn trông nét (circle of confusion đủ nhỏ). Aperture **nhỏ** thì chùm tia hẹp, đốm nhỏ, nên depth of field **rộng**.

F-number $N = f / D$ ($D$ là đường kính aperture). Ví dụ: f/5.6 là lỗ to, chỉ người được focus là nét, nền mờ. f/32 là lỗ rất nhỏ, gần như cả cảnh đều nét nhưng cần nhiều ánh sáng hơn.

Thử với lens 50 mm. Ở f/5.6 lỗ rộng $50 / 5.6 \approx 8.9$ mm. Ở f/32 lỗ chỉ còn $50 / 32 \approx 1.6$ mm. Lượng ánh sáng lọt vào tỉ lệ với diện tích lỗ, tức với $D^2$, nên f/32 nhận ít hơn f/5.6 khoảng $(32 / 5.6)^2 \approx 33$ lần. Muốn ảnh sáng như cũ thì phải mở shutter lâu hơn 33 lần.

> [!warn] Hay nhầm
> Số f **lớn** (f/32) nghĩa là lỗ **nhỏ**, vì $N = f/D$. Lỗ nhỏ thì depth of field rộng, ảnh tối hơn.

# Perspective projection

Một cái cây cao 3 m đứng cách camera 10 m, camera có $f = 50$ mm. Trên image plane cây cao bao nhiêu? Trả lời được câu này là có công thức chiếu.

Quay lại pinhole với image plane ảo. Đặt camera centre ở gốc tọa độ, trục $Z$ nhìn thẳng ra trước (optical axis), image plane là mặt $Z = f$. Điểm $(X, Y, Z)$ chiếu thành $(x, y)$ trên image plane.

![Similar triangles: tam giác lớn có cạnh Z và Y, tam giác nhỏ có cạnh f và y, nên y / f = Y / Z.](figures/cv11-similar.svg)

Hai tam giác đồng dạng cho ngay:

$$
\frac{x}{f} = \frac{X}{Z}, \quad \frac{y}{f} = \frac{Y}{Z}
\qquad\Rightarrow\qquad
x = f\frac{X}{Z}, \quad y = f\frac{Y}{Z}
$$

Với cái cây: $f = 0.05$ m, $Y = 3$ m, $Z = 10$ m, nên $y = 0.05 \cdot 3 / 10 = 0.015$ m, tức 15 mm. Lùi ra 20 m thì còn 7.5 mm.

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

Đứng giữa một con đường thẳng và chụp một tấm. Trên ảnh, mép đường vẫn thẳng. Nhưng hai mép chụm dần lại, và cột đèn ở xa ngắn hơn cột đèn ở gần dù ngoài đời chúng cao bằng nhau. Vậy phép chia cho $Z$ giữ lại được gì và phá mất gì?

| Giữ | Mất |
|---|---|
| Đường thẳng vẫn là đường thẳng | Độ dài, kích thước (phụ thuộc $Z$) |
| Điểm thuộc đường thẳng vẫn thuộc đường đó | Góc giữa hai đường |
| | Song song: các đường song song ngoài đời gặp nhau tại **vanishing point** trên ảnh |

Hai thanh ray song song nhưng trên ảnh lại chụm về một điểm ở chân trời. Biết hướng đường ray so với camera và ma trận $K$, ta tính được cả tọa độ pixel của điểm đó. Ta sẽ thử tính bằng hai cách trong phần vanishing point sau thẻ ghi nhớ.

# Homogeneous coordinates cho phép chiếu

Câu hỏi đặt ra: phép chiếu $x = fX/Z$ có phải linear transformation không? Không, vì có phép chia cho $Z$. Mà đã không tuyến tính thì không viết được thành phép nhân ma trận, và không gộp được nhiều bước liên tiếp thành một ma trận duy nhất. Homogeneous coordinates gỡ chuyện đó: thêm một tọa độ và **để dành phép chia tới bước cuối cùng**.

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

Thử lại với bảng ở trên: $f = 2$, điểm $(4, 6, 4)$. Nhân ma trận ra $(2 \cdot 4,\; 2 \cdot 6,\; 4) = (8, 12, 4)$. Chia hai số đầu cho số cuối ra $(2, 3)$. Khớp với bảng.

> [!key]
> **Nhân ma trận** trước để được ba số $(a, b, c)$. Khi $c$ khác 0, **chia hai số đầu cho số cuối** để được $(a/c,$ $b/c)$. Nếu dừng ở $(a, b)$, ta sẽ đọc nhầm $(8, 12)$ trong ví dụ trên thành tọa độ ảnh. Chia cho 4 mới ra đúng $(2, 3)$.

# Orthographic projection

Chụp một tòa nhà từ vệ tinh cách 500 km. Tầng trệt và sân thượng chênh nhau 50 m độ sâu, chẳng đáng gì so với 500 km. Chia cho $Z$ lúc này gần như là chia mọi điểm cho cùng một số.

Khi vật ở rất xa và độ sâu các điểm trên vật gần như bằng nhau, các tia chiếu gần như **song song**. Lúc đó bỏ luôn phép chia, chỉ việc vứt $Z$ đi:

$$
x = X, \quad y = Y
\qquad
\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}
=
\begin{bmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
$$

![Bên trái perspective: tia hội tụ về camera centre, khối gần to hơn khối xa. Bên phải orthographic: tia song song, hai khối bằng nhau trên ảnh.](figures/cv11-ortho.svg)

Có thể coi orthographic là trường hợp đặc biệt của perspective khi khoảng cách từ COP tới PP là vô cùng. Tên khác là **parallel projection**: $(x, y, z) \to (x, y)$. Nó là xấp xỉ tốt cho **telephoto optics** (lens tele chụp vật ở xa). Lens **telecentric** thì được thiết kế để chiếu orthographic thật sự.

| | Perspective | Orthographic |
|---|---|---|
| Tia chiếu | Hội tụ tại camera centre | Song song với nhau |
| Vật xa | Nhỏ hơn | Bằng kích thước |
| Đường song song | Gặp nhau tại vanishing point | Vẫn song song |
| Tuyến tính | Không (chia $Z$) | Có |
| Dùng khi | Camera thường | Vật xa, telephoto, ảnh vệ tinh, **telecentric lens** trong đo lường công nghiệp |

> [!tip] Weak perspective
> Bản lai giữa hai cái: cả vật có chung một độ sâu trung bình $Z_0$, nên $x = \frac{f}{Z_0}X$, $y = \frac{f}{Z_0}Y$. Tức là orthographic rồi nhân một hệ số scale. Dùng được khi độ sâu của vật nhỏ hơn nhiều so với khoảng cách tới camera (sách thường lấy mốc cỡ 1/10 tới 1/20). Ví dụ một khuôn mặt sâu cỡ 20 cm chụp từ 4 m, tỉ lệ là 1/20.

# Intrinsic parameters

Công thức $x = fX/Z$ cho tọa độ trên image plane, đo bằng mm, gốc ở **giữa** ảnh. Ảnh số thì đo bằng **pixel**, gốc ở **góc trên bên trái**. Intrinsic parameters lo phần chuyển đổi này. Chúng là của riêng chiếc camera (lens, sensor), không đổi khi ta cầm camera đi chỗ khác.

![Image plane: gốc pixel ở góc trên bên trái, principal point (x0, y0) là chỗ optical axis xuyên qua ảnh, gần giữa ảnh. Pixel có thể không vuông.](figures/cv11-pixel.svg)

## Từng mảnh một

Đi từng bước, mỗi bước sửa một chỗ lệch giữa image plane lý tưởng và ảnh số. Lấy luôn một camera cụ thể: $f = 4$ mm, mỗi pixel rộng $0.005$ mm, ảnh $640 \times 480$.

1. **Principal point offset**. Principal point là chỗ optical axis (còn gọi là principal axis) xuyên qua image plane. Hệ tọa độ có gốc ở camera centre và lấy principal axis làm trục $Z$ gọi là normalized (camera) coordinate system. Tọa độ $x = fX/Z$ lấy nó làm gốc, còn ảnh lấy **góc** làm gốc. Gọi vị trí của principal point tính từ góc ảnh là $(p_x, p_y)$, đo bằng mm như $f$. Dời gốc là cộng thêm:
$$
x = f\frac{X}{Z} + p_x, \quad y = f\frac{Y}{Z} + p_y
$$
Camera ví dụ: sensor rộng $640 \cdot 0.005 = 3.2$ mm, cao $2.4$ mm, principal point ở giữa nên $(p_x, p_y) = (1.6, 1.2)$ mm.
2. **Pixel magnification** $m_x, m_y$: số pixel trên mỗi mm theo hai trục (cũng có thể tính theo pixels per metre, chỉ khác đơn vị). Một pixel có kích thước $\frac{1}{m_x} \times \frac{1}{m_y}$. Nhân vào để đổi mm sang pixel: $u = m_x x$, $v = m_y y$. Gom lại được $\alpha_x = f\,m_x$, $\alpha_y = f\,m_y$ (focal length tính bằng pixel) và $x_0 = m_x p_x$, $y_0 = m_y p_y$ (principal point tính bằng pixel). Camera ví dụ: $m_x = m_y = 1/0.005 = 200$ pixel/mm, nên $\alpha_x = 4 \cdot 200 = 800$, $x_0 = 200 \cdot 1.6 = 320$, $y_0 = 200 \cdot 1.2 = 240$. Pixel không vuông thì $m_x \ne m_y$, kéo theo $\alpha_x \ne \alpha_y$.
3. **Skew** $s$: do lỗi chế tạo, hai trục của sensor không vuông góc, pixel thành hình bình hành. Camera hiện đại gần như luôn có $s = 0$.

Hai bước đầu viết được thành tích hai ma trận:

$$
K =
\begin{bmatrix} m_x & 0 & 0 \\ 0 & m_y & 0 \\ 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} f & 0 & p_x \\ 0 & f & p_y \\ 0 & 0 & 1 \end{bmatrix}
=
\begin{bmatrix} \alpha_x & 0 & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

Đọc theo từng hàng sẽ thấy vì sao phải dùng đúng offset cho từng trục. Trước khi đổi mm sang pixel, hàng đầu cho $fX + Zp_x$, hàng thứ hai cho $fY + Zp_y$. Chia cả hai cho $Z$ thì mỗi tọa độ nhận đúng phần dịch của nó. Vì $m_x, m_y$ đo bằng pixel/mm còn $f, p_x, p_y$ đo bằng mm, nên $\alpha_x, \alpha_y, x_0, y_0$ đều đo bằng pixel. Hàng cuối giữ nguyên $Z$ để ta chia ở bước cuối. Thêm skew $s$ vào hàng đầu, cột thứ hai, ta được **intrinsic matrix** (camera calibration matrix) đầy đủ.

$$
K =
\begin{bmatrix} \alpha_x & s & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

> [!key] 5 intrinsic parameters
> $\alpha_x, \alpha_y, s, x_0, y_0$. Camera lý tưởng (pixel vuông, không skew) chỉ còn 3: $f, x_0, y_0$, với $K = \begin{bmatrix} f & 0 & x_0 \\ 0 & f & y_0 \\ 0 & 0 & 1 \end{bmatrix}$.

> [!warn] Ký hiệu khác nhau
> - Trong *Multiple View Geometry in Computer Vision*, Hartley và Zisserman dùng $s$ cho phần tử ở hàng đầu, cột thứ hai của $K$, như ta vừa làm. Khi hai trục pixel vuông góc, $s = 0$.
> - Trong *Computer Vision: A Modern Approach*, Forsyth và Ponce dùng **góc** $\theta$ giữa hai trục pixel. Năm tham số là $\alpha, \beta, \theta, u_0, v_0$. Hàng đầu của $K$ là $(\alpha,\; -\alpha\cot\theta,\; u_0)$ và hàng hai là $(0,\; \beta / \sin\theta,\; v_0)$.
> - So từng ô, ta có $s = -\alpha\cot\theta$ và $(u_0, v_0)$ chính là $(x_0, y_0)$. Hai trục vuông góc thì $\theta = 90°$, nên $\cot\theta = 0$ và $\sin\theta = 1$. Cả hai cách viết đều cho cùng một $K$ với skew bằng 0.

Với tọa độ camera $(X, Y, Z)$, pixel là:

$$
\begin{bmatrix} a \\ b \\ c \end{bmatrix} = K \begin{bmatrix} X \\ Y \\ Z \end{bmatrix},
\qquad (u, v) = \left(\frac{a}{c}, \frac{b}{c}\right)
$$

Hàng cuối của $K$ là $(0, 0, 1)$, nên $c$ chính là độ sâu $Z$. Với điểm 3D viết dưới dạng $(X, Y, Z, 1)$ trong camera frame, ta dùng projection matrix $P = K[I \mid 0]$. Khối $[I \mid 0]$ giữ lại ba tọa độ đầu, nên ta vẫn chia cho $Z$ như trên.

## Tính tay với K

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$ (chính là camera ví dụ ở trên: ảnh $640 \times 480$, principal point ở giữa). Điểm trong tọa độ camera $(1, 0.5, 10)$, tức lệch phải 1, lệch xuống 0.5, cách 10 đơn vị phía trước:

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

$K$ giả định đường thẳng ngoài đời vẫn thẳng trên ảnh. Chụp một cái cửa bằng camera hành trình thì thấy ngay khung cửa bị cong. Lens thật bẻ tia không hoàn hảo. Đường thẳng ngoài đời thành đường **cong** trên ảnh, càng ra mép ảnh càng cong. Phổ biến nhất là **radial distortion**:

- **Barrel**: ảnh phình ra như cái thùng, hay gặp ở lens góc rộng, camera hành trình, GoPro.
- **Pincushion**: ảnh lõm vào giữa các cạnh, hay gặp ở lens tele.

![Lưới vuông bình thường, lưới bị barrel distortion phình ra, và lưới bị pincushion lõm vào.](figures/cv11-distortion.svg)

Mô hình thường dùng, với $r$ là khoảng cách tới principal point (đã chuẩn hóa):

$$
x_d = x\,(1 + k_1 r^2 + k_2 r^4), \quad y_d = y\,(1 + k_1 r^2 + k_2 r^4)
$$

$k_1 < 0$ ra barrel, $k_1 > 0$ ra pincushion. Distortion **không tuyến tính** nên **không nằm trong $K$**. Nó được ước lượng riêng khi calibrate, rồi dùng để "nắn thẳng" ảnh (undistort) trước khi áp dụng mô hình pinhole.

> [!warn] Radial distortion và 5 tham số của K
> Giữ nguyên lens, zoom và focus rồi dời camera sang chỗ khác. Các hệ số radial distortion vẫn giữ nguyên, nên ta có thể xếp chúng vào nhóm intrinsic parameters của camera. Khi đếm **5 tham số của $K$**, ta chỉ đếm $\alpha_x, \alpha_y, s, x_0, y_0$. Các hệ số $k_1, k_2$ nằm riêng trong công thức có $r$ vì mức biến dạng thay đổi theo khoảng cách tới principal point.

# Extrinsic parameters

Đến giờ ta coi điểm đã nằm trong tọa độ camera. Ngoài đời, điểm được cho trong một **world coordinate frame** chung (ví dụ góc phòng, góc bàn cờ calibration). Extrinsic parameters cho biết camera **đặt ở đâu** và **quay hướng nào** trong world frame.

![Hai hệ tọa độ: world frame ở góc bàn cờ, camera frame ở camera centre C. Một điểm X có tọa độ khác nhau trong hai frame, nối với nhau bằng R và t.](figures/cv11-extrinsic.svg)

Thử trường hợp dễ trước. Camera đứng ở $(2, 0, 0)$ trong world frame, không xoay. Điểm world $(3, 1, 4)$ thì camera thấy ở $(3 - 2, 1, 4) = (1, 1, 4)$: chỉ cần **trừ** vị trí camera. Nếu camera còn xoay thì nhân thêm một ma trận xoay. Tổng quát:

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

Cũng có thể viết bản $4 \times 4$, thêm hàng $(0, 0, 0, 1)$ để đầu ra cũng là homogeneous:

$$
X_{cam} = \begin{bmatrix} R & -R\tilde{C} \\ 0 & 1 \end{bmatrix} \begin{bmatrix} \tilde{X} \\ 1 \end{bmatrix}
$$

> [!warn] t không phải vị trí camera
> $t = -R\tilde{C}$ là vị trí **gốc world nhìn từ camera**, không phải vị trí camera. Muốn lấy vị trí camera thì $\tilde{C} = -R^{\top}t$ (vì $R^{-1} = R^{\top}$).

# Projection matrix P = K[R | t]

Giờ đã có đủ hai mảnh. $[R \mid t]$ đưa điểm từ world về tọa độ camera, $K$ đưa tọa độ camera ra pixel. Chiếu điểm nào cũng phải làm hai bước thì phiền. Cả hai đều là phép nhân ma trận, nên ta nhân sẵn chúng với nhau một lần rồi dùng mãi:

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

Cột cuối $1600 = 320 \cdot 5$, $1200 = 240 \cdot 5$, chính là $K t$. Kiểm tra null space: $P\,(0, 0, -5, 1)^{\top}$ $= (-1600 + 1600,$ $-1200 + 1200,$ $-5 + 5)$ $= (0, 0, 0)$. Đúng.

> [!ex] Camera có xoay
> Camera ở gốc, xoay $90°$ quanh trục $Y$ để nhìn theo hướng $+X$ của world: $R = \begin{bmatrix} 0 & 0 & -1 \\ 0 & 1 & 0 \\ 1 & 0 & 0 \end{bmatrix}$, $t = 0$. Điểm world $(10, 1, 2)$ thành tọa độ camera $R\tilde{X} = (-2, 1, 10)$: điểm ở xa 10 đơn vị phía trước, lệch trái 2. Với $K$ ở trên: $u = 800 \cdot (-0.2) + 320 = 160$, $v = 800 \cdot 0.1 + 240 = 320$.

# Camera calibration

Mọi ví dụ ở trên đều cho sẵn $K$, $R$, $t$. Với một chiếc camera thật thì lấy các số đó ở đâu? Không ai mở máy ra đo $f$ bằng thước. Ta để camera tự khai: cho nó chụp một vật đã biết rõ kích thước.

Calibration là bài toán ngược: **biết** nhiều điểm 3D $X_i$ (trên một vật mẫu đo sẵn kích thước) và pixel $(u_i, v_i)$ của chúng trên ảnh, **tìm** $P$, rồi tách $P$ ra $K$, $R$, $t$.

Vật mẫu thường là bàn cờ (checkerboard), hoặc hai bàn cờ ghép vuông góc thành một góc 3D. Góc các ô cờ dễ tìm chính xác trên ảnh và biết trước tọa độ thật. World frame đặt luôn ở một góc của vật mẫu.

![Calibration rig: hai bàn cờ ghép vuông góc. Mỗi góc ô cờ có tọa độ 3D (X, Y, Z) đã biết và pixel (u, v) đo trên ảnh, cho 2 phương trình.](figures/cv11-rig.svg)

Ta dùng ký hiệu của Hartley và Zisserman. Projection matrix $P$ có kích thước $3 \times 4$, với $p_{ij}$ là phần tử ở hàng $i$, cột $j$. Ba cột đầu tạo thành khối $3 \times 3$ gọi là $M$. Khi chiếu một điểm ta cần cả bốn cột. Khi tách $K$ và $R$ ta sẽ dùng riêng khối $M$.

## Mỗi điểm cho 2 phương trình

Ta biết $X_i$ và pixel $(u_i, v_i)$, chưa biết 12 số của $P$. Mỗi cặp điểm và pixel nói cho ta được bao nhiêu điều về $P$? Viết phép chiếu ra là thấy.

Gọi ba hàng của $P$ là $p_1^{\top}, p_2^{\top}, p_3^{\top}$ (mỗi hàng 4 số). Phép chiếu:

$$
u_i = \frac{p_1^{\top} X_i}{p_3^{\top} X_i}, \qquad v_i = \frac{p_2^{\top} X_i}{p_3^{\top} X_i}
$$

Hai phân số có cùng mẫu là kết quả nhân hàng thứ ba với $X_i$. Ta nhân chéo rồi chuyển các số hạng sang cùng một vế. Ở phương trình đầu, lấy kết quả của hàng thứ nhất trừ đi $u_i$ lần kết quả của hàng thứ ba. Ở phương trình sau, lấy kết quả của hàng thứ hai trừ đi $v_i$ lần kết quả của hàng thứ ba. Vì $X_i$, $u_i$ và $v_i$ đều đã biết, hai phương trình này **tuyến tính** theo 12 ẩn của $P$.

$$
p_1^{\top} X_i - u_i\, p_3^{\top} X_i = 0, \qquad p_2^{\top} X_i - v_i\, p_3^{\top} X_i = 0
$$

Kiểm tra nhanh bằng ví dụ đầy đủ ở trên, nơi ta đã biết $P$. Ở đó ba hàng nhân với điểm ra $4000$, $2800$, $10$ và pixel là $(400, 280)$. Thay vào: $4000 - 400 \cdot 10 = 0$ và $2800 - 280 \cdot 10 = 0$. Đúng.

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

11 degrees of freedom, mỗi điểm 2 phương trình, nên cần ít nhất $\lceil 11/2 \rceil = 6$ điểm. Đếm cụ thể: 5 điểm cho 10 phương trình, thiếu 1. 6 điểm cho 12 phương trình, dư 1. Thực tế dùng vài chục tới vài trăm điểm để giảm ảnh hưởng của nhiễu.

> [!warn] Các điểm không được nằm trên một mặt phẳng
> Với DLT ở trên, nếu mọi $X_i$ cùng nằm trên một mặt phẳng thì $A$ suy biến, có vô số nghiệm. Vì vậy vật mẫu cổ điển là **hai** mặt bàn cờ vuông góc. Muốn dùng **một** bàn cờ phẳng thì phải chụp nhiều ảnh ở nhiều góc khác nhau (phương pháp Zhang, dùng trong OpenCV).

## Giải Ap = 0

Xếp $n$ điểm lại được $2n$ phương trình, vế phải toàn số 0. Có một nghiệm luôn đúng mà vô dụng: $p = 0$. Thêm nữa, nếu $p$ là nghiệm thì $2p$ cũng là nghiệm, vì $P$ chỉ xác định tới một hệ số scale. Nên trước khi giải phải chốt scale lại. Có hai cách chốt, cả hai đều dẫn về least squares ở bài 0.1:

1. **Cố định phần tử cuối**. Nếu $p_{34}$ khác 0, chia cả $P$ cho phần tử này để được $p_{34} = 1$. Phép chia giữ nguyên mọi pixel và chỉ còn 11 ẩn. Cột cuối của $A$ giờ nhân với 1. Chuyển cột này sang vế phải thì đổi dấu từng phần tử. Ta được $A' p' = b$ với $A'$ cỡ $2n \times 11$. Ở hàng 1, số cuối là $-150$ nên ta được $(1, 2, 3, 1,$ $0, 0, 0, 0,$ $-150, -300, -450)$ nhân $p'$ bằng $150$. Ở hàng 2, số cuối là $-200$ nên vế phải là $200$. Khi các cột của $A'$ độc lập, nghiệm least squares là $p' = (A'^{\top}A')^{-1}A'^{\top}b$.
2. **Cố định độ dài của vector**. Tìm $p$ với $\|p\| = 1$ làm $\|Ap\|$ nhỏ nhất. Nghiệm là **eigenvector của $A^{\top}A$ ứng với eigenvalue nhỏ nhất** (tương đương right singular vector cuối trong SVD của $A$). Ta không phải chia cho $p_{34}$, nên vẫn dùng được cách này khi $p_{34}$ bằng 0 hoặc gần 0.

## Tách P ra K, R, t

Giải xong ta có 12 con số. Nhưng thứ ta muốn biết là focal length bao nhiêu, camera đứng ở đâu, quay hướng nào. Các câu trả lời đó nằm trộn lẫn trong $P$, phải gỡ ra.

Ba cột đầu của $P$ là $M = KR$, cột cuối là $p_4 = Kt$.

- $K$ là tam giác trên, $R$ là ma trận xoay, nên tách $M$ bằng **RQ decomposition** ra đúng $K$ và $R$.
- Camera centre: $\tilde{C} = -M^{-1}p_4$.
- Rồi $t = -R\tilde{C}$.

> [!tip] Công thức tay khi không có skew (theo Forsyth và Ponce)
> Giả sử hai trục pixel vuông góc. Khi đó $\theta = 90°$ và $s = 0$. Gọi $a_1, a_2, a_3$ là ba hàng của khối $3 \times 3$ bên trái trong ma trận **vừa giải ra** (đã chốt $p_{34} = 1$), $b$ là cột cuối. Ma trận này lệch với $K[R \mid t]$ thật một hệ số $\rho$: hàng thứ $i$ của $KR$ là $\rho\,a_i$, và $Kt = \rho b$. Hàng cuối của $KR$ là $r_3$, dài đúng 1, nên $\rho = \pm 1/\|a_3\|$. Khi đó:
>
> $x_0 = \rho^2 (a_1 \cdot a_3)$, $y_0 = \rho^2 (a_2 \cdot a_3)$
>
> $\alpha_x = \rho^2 \|a_1 \times a_3\|$, $\alpha_y = \rho^2 \|a_2 \times a_3\|$
>
> $r_3 = \rho\, a_3$, $r_1 = \frac{a_2 \times a_3}{\|a_2 \times a_3\|}$, $r_2 = r_3 \times r_1$
>
> $t = \rho K^{-1} b$. Chọn dấu của $\rho$ sao cho $t_z > 0$, tức vật mẫu nằm trước camera.

Vì sao ra được như vậy: khi $s = 0$, ba hàng của $KR$ là $\alpha_x r_1 + x_0 r_3$, $\alpha_y r_2 + y_0 r_3$ và $r_3$. Các hàng $r_i$ của ma trận xoay vuông góc nhau và dài 1. Nên dot product của hàng 1 với hàng 3 chỉ còn $x_0$, còn cross product của chúng có độ dài $\alpha_x$. Làm tương tự với hàng 2 và hàng 3 sẽ lấy được $y_0$ và $\alpha_y$. Vì mỗi hàng ta vừa khôi phục đều có một thừa số $\rho$, cả dot product lẫn cross product của hai hàng đều có thừa số $\rho^2$.

Thử lại với $P$ của ví dụ đầy đủ ở trên. Chia cả $P$ cho $p_{34} = 5$ để ra đúng thứ mà cách thứ nhất ở trên trả về: $a_1 = (160, 0, 64)$, $a_2 = (0, 160, 48)$, $a_3 = (0, 0, 0.2)$. Vậy $\rho = 1/0.2 = 5$, $\rho^2 = 25$. $x_0 = 25 \cdot (64 \cdot 0.2) = 320$, $y_0 = 25 \cdot (48 \cdot 0.2) = 240$. $a_1 \times a_3 = (0, -32, 0)$, nên $\alpha_x = 25 \cdot 32 = 800$. Tương tự $a_2 \times a_3 = (32, 0, 0)$, nên $\alpha_y = 800$. Ra đúng $K$ ban đầu. Cột cuối là $b = (320, 240, 1)$, nên $K^{-1}b = (0, 0, 1)$ và $t = 5 \cdot (0, 0, 1) = (0, 0, 5)$, cũng đúng $t$ ban đầu. Nếu quên nhân lại với $\rho$, ta sẽ đọc nhầm $(0, 0, 1)$ thành $t$. Chia cả $P$ cho 5 giữ nguyên pixel vì khi chiếu ta còn chia cho tọa độ cuối. Khi lấy lại $t$ thì không còn bước chia đó nữa.

## Tinh chỉnh

Nghiệm tuyến tính chỉ là điểm xuất phát. Bước cuối là tối ưu phi tuyến (Levenberg-Marquardt) để giảm **reprojection error**: tổng bình phương khoảng cách giữa pixel đo được và pixel chiếu lại từ $P$, đồng thời ước lượng luôn hệ số distortion $k_1, k_2$. Calibration tốt thường có reprojection error dưới 0.5 pixel.

> [!tip] Ngoài đời làm thế nào
> In một bàn cờ, chụp 10 tới 20 ảnh ở nhiều góc, gọi `cv2.findChessboardCorners` rồi `cv2.calibrateCamera` trong OpenCV (hoặc Camera Calibration Toolbox của Bouguet trong MATLAB). Kết quả là $K$, hệ số distortion, và $R$, $t$ cho từng ảnh.

# Bài tập tổng hợp có lời giải

> [!ex] Bài toán
> A camera has $K = \begin{bmatrix} 100 & 0 & 50 \\ 0 & 100 & 50 \\ 0 & 0 & 1 \end{bmatrix}$, no rotation, camera centre at $\tilde{C} = (2, 0, 0)$ in the world frame.
> (a) Find $t$ and $P$. (b) Project the point $(3, 1, 4)$. (c) Show that $P$ maps $\tilde{C}$ to the zero vector. (d) How many degrees of freedom does $P$ have?

## Lời giải

(a) $t = -R\tilde{C} = (-2, 0, 0)$.

$$
P = K[I \mid t] = \begin{bmatrix} 100 & 0 & 50 & -200 \\ 0 & 100 & 50 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
$$

(b) $P\,(3, 1, 4, 1)^{\top}$ $= (300 + 200 - 200,$ $100 + 200,\; 4)$ $= (300, 300, 4)$. Chia cho 4: $(u, v) = (75, 75)$.

Kiểm tra theo từng bước: tọa độ camera $= (3 - 2, 1, 4) = (1, 1, 4)$, $u = 100 \cdot \frac{1}{4} + 50 = 75$. Khớp.

(c) $P\,(2, 0, 0, 1)^{\top} = (200 - 200, \; 0, \; 0) = (0, 0, 0)$.

(d) 11: 5 intrinsic, 3 rotation, 3 translation. Với pixel vuông và skew bằng 0 như trong bài toán này, $K$ chỉ còn 3 intrinsic parameters độc lập. Tổng cộng còn 9 degrees of freedom.

> [!warn] Hay sai
> - Quên chia cho số cuối, ghi luôn $(300, 300)$.
> - Lấy $t = \tilde{C}$ thay vì $t = -R\tilde{C}$.
> - Nói $P$ có 12 degrees of freedom.
> - Nhầm f-number lớn là lỗ to.
> - Calibrate bằng các điểm cùng nằm trên một mặt phẳng với DLT.
> - Quên rằng distortion không nằm trong $K$.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải.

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
| Mắt | Retina là film. Rods nhạy sáng, cones cảm nhận màu |
| Thin lens equation | $\frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}$ |
| Depth of field | Aperture nhỏ (f-number lớn) thì rộng |
| Perspective | $x = fX/Z$, $y = fY/Z$, chia cho độ sâu |
| Vanishing point | Chỗ các đường song song ngoài đời gặp nhau trên ảnh |
| Orthographic | $x = X$, $y = Y$, tia song song (parallel projection), tuyến tính |
| Weak perspective | $x = (f/Z_0) X$, độ sâu vật nhỏ so với khoảng cách |
| Homogeneous | Nhân ma trận xong mới chia cho số cuối |
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$: 5 intrinsic. $\alpha_x = f m_x$, $x_0 = m_x p_x$ |
| Extrinsic | $\tilde{X}_{cam} = R(\tilde{X} - \tilde{C})$, $t = -R\tilde{C}$ |
| $P$ | $K[R \mid t]$, $3 \times 4$, 11 degrees of freedom, $PC = 0$ |
| Radial distortion | Barrel ($k_1 < 0$), pincushion ($k_1 > 0$), không nằm trong $K$ |
| DLT | 2 phương trình mỗi điểm, ít nhất 6 điểm, không đồng phẳng |
| Giải | $p_{34} = 1$ rồi least squares, hoặc eigenvector nhỏ nhất của $A^{\top}A$ |
| Tách $P$ | RQ decomposition của $M = KR$, $\tilde{C} = -M^{-1}p_4$ |
| Reprojection error | Khoảng cách pixel đo với pixel chiếu lại, tối ưu ở bước cuối |

# Đi sâu hơn: field of view và vanishing point

Nhìn vào $K$ của camera vừa dùng, ta biết focal length và vị trí principal point. Biết thêm bề rộng ảnh, ta tính được camera nhìn rộng bao nhiêu. Nếu biết thêm hướng của một cặp đường thẳng song song, ta còn tìm được điểm mà hai đường chụm lại trên ảnh.

## Focal length và field of view

Đứng yên một chỗ, bật camera góc rộng của điện thoại thì thấy cả căn phòng. Chuyển sang camera tele thì chỉ còn thấy cái cửa sổ. Sensor của hai camera gần bằng nhau. Thứ khác nhau là $f$.

Nhìn lại hình similar triangles. Gọi $W$ là bề rộng ảnh. Mép phải của ảnh cách principal point $W/2$, còn image plane cách camera centre $f$. Tia đi tới mép ảnh lệch khỏi optical axis một góc có $\tan$ bằng $\frac{W/2}{f}$. **Field of view** (FOV) theo chiều ngang là hai lần góc đó:

$$
\text{FOV} = 2\tan^{-1}\frac{W}{2f}
$$

$W$ và $f$ chỉ cần cùng đơn vị, cùng mm hoặc cùng pixel.

![Cùng bề rộng ảnh W = 640, focal length f càng lớn thì field of view càng hẹp, giống như zoom vào.](figures/cv11-fov.svg)

Camera trong ví dụ có $W = 640$ pixel. Thử ba giá trị $f$. Bảng hiển thị cả nửa góc nhìn lẫn FOV đến một chữ số thập phân. Khi tính FOV, nhớ nhân đôi trước rồi mới làm tròn.

| $f$ (pixel) | $W / 2f$ | FOV | Kiểu lens |
|---|---|---|---|
| 400 | 0.8 | $2 \cdot 38.7° = 77.3°$ | Góc rộng |
| 800 | 0.4 | $2 \cdot 21.8° = 43.6°$ | Thường |
| 1600 | 0.2 | $2 \cdot 11.3° = 22.6°$ | Tele |

$f$ nhỏ thì nhìn rộng và mọi vật nhỏ lại. $f$ lớn thì nhìn hẹp và vật to lên, đó chính là zoom. Khớp với công thức $x = fX/Z$: tăng $f$ gấp đôi thì ảnh của mọi vật to gấp đôi.

Công thức này còn dùng ngược được. Chưa calibrate nhưng biết FOV (nhà sản xuất hay ghi) thì đoán được $K$. Ví dụ ảnh rộng 1920 pixel, FOV $60°$: $f = \frac{960}{\tan 30°} \approx 1663$ pixel, còn principal point thì lấy tạm ở giữa ảnh.

## Vanishing point: tính được, không chỉ nhìn thấy

Ở phần perspective ta nói hai thanh ray chụm lại ở chân trời. Chụm vào đúng pixel nào?

Lấy camera quen thuộc ($\alpha = 800$, principal point $(320, 240)$) nhìn thẳng dọc đường ray. Hai thanh ray nằm ở $X = -1$ và $X = +1$, thấp hơn camera 1 đơn vị ($Y = 1$, trục $Y$ chỉ xuống), chạy mãi theo $Z$. Chiếu vài điểm trên mỗi thanh bằng $u = 800X/Z + 320$, $v = 800Y/Z + 240$:

| $Z$ | Ray trái | Ray phải |
|---|---|---|
| 4 | $(120, 440)$ | $(520, 440)$ |
| 10 | $(240, 320)$ | $(400, 320)$ |
| 100 | $(312, 248)$ | $(328, 248)$ |
| 1000 | $(319.2, 240.8)$ | $(320.8, 240.8)$ |

Cả hai thanh cùng tiến về $(320, 240)$. Lý do nằm ngay trong công thức: khi $Z$ lớn dần, $800X/Z$ và $800Y/Z$ về 0, chỉ còn lại principal point. Vị trí $X = \pm 1$ của thanh ray không còn ảnh hưởng gì.

![Hai thanh ray song song, xa dần, gặp nhau tại vanishing point (320, 240) trên đường horizon.](figures/cv11-vanish.svg)

Tổng quát, lấy một đường thẳng đi qua điểm $A$ theo hướng $d = (d_x, d_y, d_z)$. Điểm trên đường là $A + \lambda d$. Chiếu rồi cho $\lambda$ lớn dần:

$$
u = \alpha\,\frac{A_x + \lambda d_x}{A_z + \lambda d_z} + x_0
\;\longrightarrow\;
\alpha\,\frac{d_x}{d_z} + x_0
$$

$A$ biến mất, chỉ còn hướng $d$. Viết bằng homogeneous coordinates thì gọn hẳn:

$$
v = K d
$$

> [!key] Vanishing point
> Vanishing point của hướng $d$ là $Kd$ (nhớ chia cho số cuối). Nó chỉ phụ thuộc **hướng**, không phụ thuộc đường thẳng nằm ở đâu. Nên mọi đường song song với nhau ngoài đời dùng chung một vanishing point.

Thử lại: đường ray có $d = (0, 0, 1)$, nên $Kd = (320, 240, 1)$, đúng $(320, 240)$. Một con đường rẽ chéo $45°$ sang phải có $d = (1, 0, 1)$: $Kd = (1120, 240, 1)$, tức pixel $(1120, 240)$, nằm ngoài khung ảnh rộng 640 (chuyện bình thường). Hai hướng này đều nằm trên mặt đất và cả hai vanishing point đều có $v = 240$. Mọi hướng nằm ngang đều như vậy. Đường $v = 240$ đó là **horizon** (đường chân trời). Còn hướng có $d_z = 0$, tức song song với image plane, thì số cuối của $Kd$ bằng 0: vanishing point ở vô cùng, các đường đó vẫn song song trên ảnh.

**Tìm vanishing point trên một ảnh thật.** Chọn hai đường mà ngoài đời song song, mỗi đường bấm lấy hai pixel, rồi tìm giao điểm. Với homogeneous coordinates cả hai việc đều là cross product:

- Đường thẳng qua hai điểm: $l = p_1 \times p_2$.
- Giao điểm của hai đường: $v = l_1 \times l_2$.

Nhắc lại công thức cross product:

$$
a \times b = (a_2b_3 - a_3b_2,\; a_3b_1 - a_1b_3,\; a_1b_2 - a_2b_1)
$$

Lấy bốn pixel ở hai hàng đầu của bảng trên.

- Ray trái: $(120, 440, 1) \times (240, 320, 1) = (120, 120, -67200)$. Chia cho 120 được $(1, 1, -560)$, tức đường $u + v - 560 = 0$.
- Ray phải: $(520, 440, 1) \times (400, 320, 1) = (120, -120, -9600)$. Chia cho 120 được $(1, -1, -80)$, tức đường $u - v - 80 = 0$.
- Giao điểm: $(1, 1, -560) \times (1, -1, -80) = (-640, -480, -2)$. Chia cho $-2$ được $(320, 240)$.

Ra đúng điểm mà bảng đang tiến tới, chỉ từ bốn pixel.

**Dùng để làm gì.** Vanishing point mang thông tin về $K$, nên calibrate được camera từ một tấm ảnh duy nhất chụp tòa nhà hay hành lang. Lấy hai hướng **vuông góc** nhau ngoài đời, với vanishing point $v_1$, $v_2$. Nếu pixel vuông, không skew và coi principal point $c$ ở giữa ảnh thì:

$$
(v_1 - c) \cdot (v_2 - c) = -f^2
$$

Thử với hai hướng $(1, 0, 1)$ và $(-1, 0, 1)$, vuông góc vì dot product bằng 0. Vanishing point là $(1120, 240)$ và $(-480, 240)$. Trừ $c = (320, 240)$ được $(800, 0)$ và $(-800, 0)$. Dot product là $-640000$, nên $f = 800$. Đúng focal length của camera. Đây là một ứng dụng của **single view metrology**. Chỉ từ một ảnh, ta đã dùng góc vuông ngoài đời để suy ra focal length tính bằng pixel.

# Đi sâu hơn: calibrate bằng một bàn cờ phẳng (Zhang)

In một bàn cờ lên giấy rồi chụp nhiều ảnh, mỗi lần nghiêng tờ giấy theo một hướng khác nhau. Trong từng ảnh, mọi góc ô cờ vẫn nằm trên cùng một mặt phẳng. Chỉ với một ảnh như vậy, hệ phương trình DLT có vô số nghiệm $P$. Vậy mỗi ảnh cho ta biết được phần nào?

Trong phương pháp của Zhang (2000), ta giữ nguyên lens, zoom và focus để mọi ảnh dùng chung một $K$. Mỗi lần nghiêng bàn cờ, $R$ và $t$ có thể thay đổi. Ta dùng các góc ô cờ trong từng ảnh để tìm những điều kiện mà $K$ phải thỏa mãn, rồi gộp các điều kiện từ nhiều ảnh để tìm $K$. Đó là cách `cv2.calibrateCamera` trong OpenCV có thể dùng một bàn cờ phẳng.

**Bước 1: mặt phẳng biến $P$ thành một ma trận nhỏ hơn.** Đặt world frame nằm ngay trên bàn cờ, sao cho mọi góc ô cờ có $Z = 0$. Khi đó cột thứ ba của $[R \mid t]$ luôn nhân với 0 và rơi mất. Gọi $r_1, r_2, r_3$ là ba **cột** của $R$:

$$
x = K \begin{bmatrix} r_1 & r_2 & r_3 & t \end{bmatrix}
\begin{bmatrix} X \\ Y \\ 0 \\ 1 \end{bmatrix}
= K \begin{bmatrix} r_1 & r_2 & t \end{bmatrix}
\begin{bmatrix} X \\ Y \\ 1 \end{bmatrix}
$$

Ma trận $3 \times 3$ này gọi là **homography** $H = K[r_1 \;\; r_2 \;\; t]$. Nó có 9 số, trừ 1 vì scale, còn 8 degrees of freedom. Tìm $H$ bằng đúng mẹo DLT của bài: mỗi góc ô cờ cho 2 phương trình, cần ít nhất 4 góc.

**Bước 2: đếm.** Một ảnh cho 8 con số. Ẩn thì có 5 của $K$ cộng 6 của $R$, $t$, tổng 11. Thiếu. Đây chính là lý do một ảnh phẳng không đủ. Nhưng chụp thêm ảnh thì $K$ vẫn là $K$ cũ, chỉ có $R$, $t$ mới:

| Số ảnh | Số biết ($8n$) | Số ẩn ($5 + 6n$) | Đủ chưa |
|---|---|---|---|
| 1 | 8 | 11 | Thiếu |
| 2 | 16 | 17 | Thiếu 1 |
| 3 | 24 | 23 | Đủ |

Mỗi ảnh tốn 6 ẩn mới cho 8 số, lời ra 2. Cần 5 cho $K$, nên phải có ít nhất 3 ảnh (2 ảnh nếu coi skew bằng 0). Các ảnh phải chụp bàn cờ ở những góc nghiêng khác nhau. Chỉ tịnh tiến bàn cờ thì không thêm thông tin gì về $K$.

**Bước 3: hai điều kiện đó là gì.** Gọi $h_1, h_2$ là hai cột đầu của $H$. Vì $h_1 = Kr_1$ và $h_2 = Kr_2$ (sai khác một scale), nên $r_1$ tỉ lệ với $K^{-1}h_1$ và $r_2$ tỉ lệ với $K^{-1}h_2$. Mà $r_1, r_2$ là hai cột của ma trận xoay: vuông góc nhau và dài bằng nhau. Viết hai điều đó ra:

$$
h_1^{\top}\,\omega\,h_2 = 0, \qquad h_1^{\top}\,\omega\,h_1 = h_2^{\top}\,\omega\,h_2,
\qquad \omega = K^{-\top}K^{-1}
$$

Hai phương trình này **tuyến tính** theo các số của $\omega$. Gom từ 3 ảnh trở lên, giải ra $\omega$ bằng least squares như $Ap = 0$ trong bài, rồi tách $\omega$ ra $K$ (Cholesky decomposition). Có $K$ thì mỗi ảnh cho lại $r_1$, $r_2$, $t$ từ $K^{-1}H$, và $r_3 = r_1 \times r_2$.

**Bước 4: tinh chỉnh.** Giống phần Tinh chỉnh của bài: tối ưu phi tuyến để giảm reprojection error trên mọi ảnh cùng lúc, kèm hệ số distortion.

Để ý công thức vanishing point của hai hướng vuông góc. Viết đầy đủ nó là $v_1^{\top}\,\omega\,v_2 = 0$, cùng dạng với điều kiện đầu của Zhang. Không phải trùng hợp: $h_1$ và $h_2$ chính là vanishing point của hai cạnh bàn cờ, vốn vuông góc nhau.

# Đọc thêm

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (bản 2, 2022), mục 2.1 (geometric primitives và camera) và chương 11.1 (calibration). Sách miễn phí trên trang của tác giả.
- Hartley và Zisserman, *Multiple View Geometry in Computer Vision*, chương 6 (camera models) và chương 7 (computation of the camera matrix, DLT). Đây là nguồn gốc của ký hiệu $P = K[R \mid t]$ và $\tilde{C}$.
- Forsyth và Ponce, *Computer Vision: A Modern Approach*, chương 1, nguồn của công thức tách intrinsic ở trên.
- CMU 16-385 Computer Vision, *Camera models* và *Camera calibration*.
- Stanford CS231A, *Camera models* (1) và *Single view metrology* (2) về vanishing point và cách calibrate từ một ảnh.
- Torralba, Isola và Freeman, *Foundations of Computer Vision* (MIT Press, 2024), sách của khóa MIT 6.8300, các chương về imaging và camera models.
- Zhengyou Zhang, *A Flexible New Technique for Camera Calibration*, 2000: calibrate bằng một bàn cờ phẳng.
- OpenCV tutorial *Camera Calibration* để tự làm với webcam.
