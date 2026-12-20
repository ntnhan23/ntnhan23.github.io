---
title: "CV 7: Homography, RANSAC và tracking filters"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Homography and Tracking"
summary: "Bài này đi từ 2D transformations tới ghép panorama bằng DLT và RANSAC, rồi theo dõi một vật bằng particle filter, Kalman filter và mean-shift."
lang: "vi"
translation: "cv/7-homography-ransac-tracking-en"
---

Quay điện thoại chụp hai nửa dãy nhà ở bài 3. Máy tìm đúng cả trăm corner, nhưng lại ghép cửa sổ tầng ba của ảnh này với cửa sổ tầng hai của ảnh kia. Nếu lấy trung bình mọi độ dịch, cả mái nhà cũng lệch. Bài này dùng **homography** và **RANSAC** để ghép hai ảnh dù có cặp sai, rồi chuyển sang video, nơi ta phải tìm lại một vật qua từng frame dù mỗi lần đo đều có sai số.

> [!key] Bài này cần gì
> Bài [0.1](/learn/cv/0-1-vectors-matrices) về matrix, vector và least squares, [0.3](/learn/cv/0-3-probability-statistics) về probability, Gaussian và covariance, [1](/learn/cv/1-camera-calibration) về camera và DLT, [3](/learn/cv/3-corners-blobs) về keypoint. Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc qua.

> [!tip] Lộ trình
> Nhìn một ô vuông qua năm kiểu transformation. Dùng bốn cặp corner để tìm homography, rồi dùng RANSAC để chọn những cặp đáng tin. Sang tracking, ta giữ nhiều phỏng đoán bằng particle filter, tính hai frame bằng Kalman filter, rồi dịch cửa sổ màu bằng mean-shift. Sau thẻ ghi nhớ có hai phần mở rộng về inverse warping và lúc nào nên resample.

# 2D transformations

## Từ dãy nhà đến một ô cửa

Trong vùng hai ảnh chồng lên nhau, một corner có tọa độ $(u,v)$ ở ảnh thứ nhất và $(u',v')$ ở ảnh thứ hai. Cặp này gọi là một **correspondence**. Ta muốn một quy tắc đưa *mọi* điểm của ô cửa từ ảnh thứ nhất sang ảnh thứ hai, kể cả những pixel chẳng có descriptor nào.

Thử đặt tờ giấy kẻ ô lên bàn. Trượt giấy thì các cạnh giữ nguyên hướng. Xoay giấy thì hướng đổi nhưng độ dài giữ nguyên. Nhìn nghiêng thì hai cạnh đối diện có thể chụm lại. Mỗi lần cho phép hình đổi thêm một chút, ta phải tìm thêm vài số. Số tham số độc lập thay đổi liên tục gọi là **degrees of freedom** (DoF).

![Cùng một lưới có đánh dấu một góc. Từ translation tới projective, lần lượt cho phép đổi hướng, đổi kích thước, làm xiên và làm hai cạnh chụm lại.](figures/cv17a-transforms.svg)

## Homogeneous coordinates (mức A)

Một matrix $2\times2$ nhân vào $(0,0)^\top$ luôn ra 0. Vậy làm sao dịch gốc sang $(3,1)$? Thêm số 1 để có chỗ nhân với cột chứa độ dịch. Đó là cách ta đã dùng ở bài 1.

$$
\begin{bmatrix}1&0&3\\0&1&1\\0&0&1\end{bmatrix}
\begin{bmatrix}u\\v\\1\end{bmatrix}
=\begin{bmatrix}u+3\\v+1\\1\end{bmatrix}.
$$

> [!def] Homogeneous coordinates
> Viết $x=(u,v,1)^\top$. Ký hiệu $x\sim\lambda x$ nghĩa là hai vector biểu diễn **cùng một điểm** với mọi $\lambda\ne0$. Từ một vector khác 0, lấy lại tọa độ thường bằng $\pi(a,b,w)=(a/w,b/w)$ khi $w\ne0$. Nếu $w=0$ thì đó là **point at infinity**, không có pixel hữu hạn để đọc.

![Trong lát cắt v bằng 0, hai vector kết thúc ở cùng một tia. Chia cho w đưa cả hai về cùng điểm trên đường w bằng 1.](figures/cv17b-scale.svg)

> [!ex] Tính tay
> $(6,0,3)$ và $(-4,0,-2)$ đều cho $(2,0)$. Dịch điểm đó theo matrix trên được $(5,1)$. Nhân thẳng với $(6,0,3)^\top$ cũng được $(15,3,3)^\top$, chia cho 3 vẫn ra $(5,1)$.

## Năm matrix và điều còn giữ được (mức A)

Dùng vector cột, $x'\sim Hx$. Trong bốn kiểu đầu, hàng cuối giữ $w=1$. Ta đếm ngay trên từng matrix.

**Translation** cộng cùng $(t_u,t_v)$ cho mọi điểm. Hai số, **2 DoF**. Lấy hiệu hai điểm thì phần cộng triệt tiêu, nên giữ cả vector nối hai điểm.

$$
T=\begin{bmatrix}1&0&t_u\\0&1&t_v\\0&0&1\end{bmatrix}.
$$

**Euclidean / rigid** cho xoay thêm một góc $\theta$ trước khi dịch. Đặt $c=\cos\theta$, $s=\sin\theta$. Hai số này chỉ dùng chung một góc, nên có **3 DoF**. Rotation giữ độ dài và góc vì hai cột của khối rotation vuông góc và dài 1.

$$
E=\begin{bmatrix}c&-s&t_u\\s&c&t_v\\0&0&1\end{bmatrix}.
$$

**Similarity** cho phóng to hoặc thu nhỏ cả hai trục cùng hệ số $k>0$, được **4 DoF**. Mọi độ dài nhân $k$, nên góc và tỉ số hai độ dài không đổi.

$$
S=\begin{bmatrix}kc&-ks&t_u\\ks&kc&t_v\\0&0&1\end{bmatrix}.
$$

Hai dạng trên dùng rotation, không lật gương. Nếu cho phép thêm reflection thì có thêm một lựa chọn rời rạc, số DoF liên tục vẫn vậy. Với trục $v$ của ảnh chỉ xuống, góc dương trong matrix trên trông như quay theo chiều kim đồng hồ.

**Affine** cho bốn ô trên trái thay đổi độc lập, miễn $ad-bc\ne0$. Cộng hai độ dịch là **6 DoF**. Có thể kéo dãn riêng từng trục hoặc đẩy hàng dưới sang bên nhiều hơn hàng trên (**shear**).

$$
M=\begin{bmatrix}a&b&t_u\\c&d&t_v\\0&0&1\end{bmatrix}.
$$

Ở đây $c$ là một hệ số tự do. Hai vector song song $d_1$ và $3d_1$ qua cùng khối linear vẫn gấp ba nhau. Vì thế affine giữ song song, midpoint và tỉ số các đoạn cùng đường thẳng. Góc vuông có thể mất.

**Projective** cho cả hàng cuối thay đổi. Một **homography** là một projective transformation khả nghịch giữa hai projective plane. Matrix có dạng

$$
H=\begin{bmatrix}h_1&h_2&h_3\\h_4&h_5&h_6\\h_7&h_8&h_9\end{bmatrix},
\qquad \det H\ne0.
$$

Chín số nhưng $H$ và $2H$ cho cùng pixel sau phép chia. Bớt một scale chung còn **8 DoF**. Các điểm thẳng hàng vẫn thẳng hàng. Thật vậy, nếu $x$ là tổ hợp của hai vector homogeneous $x_1,x_2$ thì $Hx$ là cùng tổ hợp của $Hx_1,Hx_2$. Hàng cuối làm mẫu số đổi theo vị trí nên hai đường song song có thể gặp nhau ở một điểm hữu hạn.

> [!ex] Tính tay trên cùng điểm (2, 1)
> - Translation $(3,1)$ cho $(5,2)$.
> - Rigid xoay $90°$ được $(-1,2)$ rồi dịch $(3,1)$ được $(2,3)$. Nếu dịch trước rồi xoay sẽ ra $(-2,5)$. Matrix bên phải tác dụng trước.
> - Similarity nhân kết quả xoay với $k=2$ rồi mới dịch, được $(-2,4)+(3,1)=(1,5)$.
> - Affine shear $(u+v,v)$ cho $(3,1)$. Hai trục đơn vị thành $(1,0)$ và $(1,1)$, hết vuông góc.
> - Projective với tử số $u,v$ và mẫu $u+1$ cho $(2/3,1/3)$. Trên trục ngang, $0,1,2$ thành $0,1/2,2/3$. Điểm giữa cũ không còn nằm chính giữa hai đầu.

Có một tỉ số vẫn giữ được, gọi là **cross-ratio** (mức B). Trên một đường, lấy tọa độ có hướng $a,b,c,d$ của bốn điểm phân biệt. So hai tỉ số theo cùng thứ tự.

$$
\frac{(c-a)(d-b)}{(c-b)(d-a)}.
$$

Với $0,1,2,3$ được $4/3$. Qua phép chia trên, $0,1/2,2/3,3/4$ cho $(2/3)(1/4)$ chia cho $(1/6)(3/4)$, vẫn $4/3$.

# Homography và panorama

## Khi nào cả ảnh dùng chung một H?

**Cùng một mặt phẳng.** Chụp bảng thông báo từ hai phía khác nhau. Như bàn cờ ở cuối bài 1, một điểm $X$ trên bảng (hai tọa độ và số 1) cho $x\sim H_1X$ và $x'\sim H_2X$. Khi cả hai hình chiếu của bảng không suy biến, ta đi ngược về bảng rồi đi sang ảnh kia.

$$
x'\sim H_2H_1^{-1}x.
$$

**Camera chỉ xoay quanh camera centre.** Lúc này dãy nhà có chỗ gần chỗ xa cũng được. $K_1^{-1}x$ cho hướng tia ở camera đầu. Rotation $R$ đưa hướng ấy sang hệ trục camera sau, rồi $K_2$ đưa ra pixel. Độ sâu chỉ nhân cả vector với một số, mất đi lúc chia. Vậy $H=K_2RK_1^{-1}$. Cả hai lập luận đều dùng pinhole camera đã xử lý lens distortion.

![Xoay tại chỗ giữ nguyên tia nhìn. Bước sang phải tách hai vật từng nằm trên một tia, vật gần dịch trên ảnh nhiều hơn.](figures/cv17c-parallax.svg)

> [!ex] Parallax, tính tay
> Camera giữ hướng, dịch sang phải 1 m, focal length 100 pixel. Thay $X$ bằng $X-1$ trong $u=100X/Z$ tính từ principal point. Độ dịch là $-100/Z$ pixel với $Z$ đo bằng m. Cột ở 2 m dịch $-50$, tường ở 10 m dịch $-10$. Hai điểm từng trùng pixel nay cách nhau 40 pixel. Một hàm của pixel cũ không thể trả về cả hai kết quả. Hiện tượng đổi vị trí tương đối này gọi là **parallax**.

## Bốn bước trong slide

1. **Detect and describe.** Tìm keypoint. Với SIFT, mỗi vùng quanh keypoint có một vector mô tả hướng gradient, gọi là descriptor.
2. **Match.** Đo Euclidean distance giữa các descriptor. Gọi hai khoảng cách nhỏ nhất là $d_1\le d_2$. Slide loại cặp có $d_1/d_2>0.8$. Với $3,5$ thì $0.6$, giữ. Với $9,10$ thì $0.9$, loại vì có hai cửa sổ gần giống nhau. Nếu cả hai bằng 0 thì hòa, bỏ cặp mơ hồ.
3. **Estimate.** Dùng DLT trên từng nhóm bốn cặp mà RANSAC chọn. Chấm điểm bằng độ lệch vị trí trên ảnh.
4. **Project.** Chọn một mặt chung để ghép. Ví dụ lấy ảnh hai làm mốc, đưa ảnh một sang bằng $H$, rồi trộn màu ở vùng chồng nhau. Muốn chép một vùng ảnh hai về ảnh một như hình trong slide thì chiều ánh xạ điểm là $H^{-1}$.

> [!key] Hai phép thử khác nhau
> Ratio test hỏi vùng nào trông giống nhất và có dễ nhầm không. RANSAC hỏi vị trí đề xuất có khớp với chuyển động chung không. Một descriptor rất giống vẫn có thể dẫn tới sai tầng.

# Direct Linear Transformation (DLT)

## Từ một cặp tới hai hàng (mức A)

Ta biết hai pixel, chưa biết chín số của $H$. Nhân thử bằng ký hiệu để thấy ẩn nào đứng cạnh số nào. Theo thứ tự hàng trong slide, đặt $h=(h_1,\ldots,h_9)^\top$. Với $(u,v)\to(u',v')$ ta cần

$$
Hx=\begin{bmatrix}h_1u+h_2v+h_3\\h_4u+h_5v+h_6\\h_7u+h_8v+h_9\end{bmatrix}
=\begin{bmatrix}w'u'\\w'v'\\w'\end{bmatrix}.
$$

Hàng cuối cho $w'$. Thay vào hai hàng trên, chuyển hết về bên trái.

$$
\begin{aligned}
h_1u+h_2v+h_3-u'(h_7u+h_8v+h_9)&=0,\\
h_4u+h_5v+h_6-v'(h_7u+h_8v+h_9)&=0.
\end{aligned}
$$

Mọi tích kiểu $uu'$ đều là **số đã biết**. Vì thế đây là hai phương trình linear theo $h$. Đọc lần lượt hệ số của từng ẩn, ghi thành hai hàng.

$$
A_i=\begin{bmatrix}
u&v&1&0&0&0&-uu'&-vu'&-u'\\
0&0&0&u&v&1&-uv'&-vv'&-v'
\end{bmatrix}.
$$

> [!warn] Dấu và dấu phẩy trên slide
> Dạng $x'=Hx$ dùng $x'=(w'u',w'v',w')^\top$. Nếu viết $x'=(u',v',1)^\top$ thì dùng $x'\sim Hx$. Trong bản chữ trích từ slide, một số dấu trừ và dấu phẩy trên bị mất. Có thể dùng $[-x^\top,0^\top,u'x^\top]$ thay cho $[x^\top,0^\top,-u'x^\top]$, miễn đổi dấu **cả hàng**. Tích cuối dùng tọa độ của cả hai ảnh.

Chồng $n$ cặp được $A$ cỡ $2n\times9$ và $Ah=0$. Có 8 DoF nên cần ít nhất **4 cặp**. Để bốn cặp xác định duy nhất một homography, mỗi ảnh phải có bốn điểm phân biệt và không có ba điểm nào thẳng hàng. Chọn cả bốn góc trên cùng một mép mái thì không biết điểm nằm dưới mái sẽ đi đâu. Gần thẳng hàng cũng làm kết quả nhạy với noise.

## Giải đủ tám hàng (mức A)

> [!ex] Tính tay từ bốn corner
> Theo đúng thứ tự, lấy $(0,0)\to(0,0)$, $(1,0)\to(2,0)$, $(0,1)\to(0,2)$ và $(1,1)\to(2,1)$. Tìm $H$ và vị trí mới của tâm hình vuông.

![Bốn cặp A, B, C, D cho tám hàng. Hai đường chéo vẫn cắt nhau ở ảnh của tâm, dù điểm đó không còn chia đôi đường chéo.](figures/cv17d-dlt.svg)

Cặp cuối có $u'=2$, $v'=1$. Ba số cuối của hàng thứ bảy là $-2(1,1,1)$, hàng thứ tám là $-1(1,1,1)$. Điền tương tự từ trên xuống cho cả bốn cặp.

$$
A=\begin{bmatrix}
0&0&1&0&0&0&0&0&0\\
0&0&0&0&0&1&0&0&0\\
1&0&1&0&0&0&-2&0&-2\\
0&0&0&1&0&1&0&0&0\\
0&1&1&0&0&0&0&0&0\\
0&0&0&0&1&1&0&-2&-2\\
1&1&1&0&0&0&-2&-2&-2\\
0&0&0&1&1&1&-1&-1&-1
\end{bmatrix}.
$$

**Chọn scale.** $h=0$ luôn thỏa nhưng không biểu diễn homography. Ở đây gốc đi tới một điểm hữu hạn nên $w'(0,0)=h_9\ne0$. Chia cả $H$ cho $h_9$ để chốt $h_9=1$. Không được mặc định như vậy cho mọi bài.

**Khử dần.** Đọc các hàng có ít số khác 0 trước.

1. Hàng 1, 2 cho $h_3=h_6=0$. Hàng 4, 5 cho $h_4=h_2=0$.
2. Hàng 3 cho $h_1=2(h_7+1)$. Hàng 6 cho $h_5=2(h_8+1)$.
3. Hàng 7 cho $h_1=2(h_7+h_8+1)$. So với hàng 3 thì $2h_8=0$. Vậy $h_8=0$ và $h_5=2$.
4. Hàng 8 cho $h_5=h_7+h_8+1$, tức $2=h_7+1$. Suy ra $h_7=1$, $h_1=4$.

$$
h=(4,0,0,0,2,0,1,0,1)^\top,\quad
H=\begin{bmatrix}4&0&0\\0&2&0\\1&0&1\end{bmatrix}.
$$

**Kiểm tra.** $\det H=8$. Với $u=0$, ta được $(0,2v)$. Với $u=1$, chia cho 2 được $(2,v)$. Đúng cả bốn cặp. Tâm $(1/2,1/2)$ cho $(2,1,3/2)^\top$, tức **$(4/3,2/3)$**. Trung bình hai đầu đường chéo $(0,0)$ và $(2,1)$ chỉ là $(1,1/2)$.

## Singular value decomposition (SVD, mức B)

Thêm cặp thứ năm hơi lệch thì thường không còn $h\ne0$ cho $Ah=0$. Ta muốn tổng bình phương các vế trái nhỏ nhất. Phải giữ $\|h\|=1$ để tránh thu nhỏ mọi hệ số về 0. Đây là **algebraic error**, chưa phải khoảng cách pixel.

$$
\min_{\|h\|=1}\|Ah\|^2,\qquad A=UDV^\top.
$$

SVD đổi hệ trục bằng hai matrix trực giao $U,V$ và co giãn theo từng trục bằng $D$. Đặt $y=V^\top h$. Độ dài vẫn bằng 1, còn $\|Ah\|^2=\|Dy\|^2$. Dồn độ dài vào hướng bị co mạnh nhất sẽ cho kết quả nhỏ nhất. Nếu xếp singular value giảm dần thì lấy **cột cuối của $V$ đầy đủ**, tức hàng cuối của $V^\top$ chuyển vị. Tương đương lấy eigenvector của $A^\top A$ ứng với eigenvalue nhỏ nhất.

> [!warn] Full SVD khi chỉ có bốn cặp
> Với $A$ cỡ $8\times9$ ở trên, rank bằng 8. Danh sách singular value thường chỉ in tám số dương. Hướng thứ chín nằm trong **null space** vì cột thứ chín của $D$ bằng 0. Full SVD cho $V$ cỡ $9\times9$, cột cuối là $\pm h/\sqrt{22}$ trong ví dụ này. Thin SVD chỉ giữ tám cột sẽ bỏ đúng hướng cần tìm.

> [!tip] Normalisation trước DLT
> Nếu $u$ và $u'$ đều khoảng 1000 thì $uu'$ cỡ một triệu, đứng cạnh số 1 trong cùng hàng. Để giảm chênh lệch, ở **mỗi ảnh riêng** dời centroid về gốc rồi scale đều cho khoảng cách trung bình tới gốc bằng $\sqrt2$. Ví dụ hình vuông đơn vị có centroid $(1/2,1/2)$, khoảng cách $\sqrt2/2$, nên nhân 2 sau khi dời. Gọi hai transformation là $T,T'$. Giải trên điểm mới được $\tilde H$, rồi trả về pixel bằng $H=(T')^{-1}\tilde H T$.

# RANSAC

## Một nhóm nhỏ đề xuất, cả tập kiểm tra

Một cặp sai xa 100 pixel có thể góp $100^2=10000$ vào tổng bình phương khoảng cách, bằng mười nghìn cặp lệch 1 pixel. Thêm nhiều cặp vào một lần fit chưa chắc tốt. **RANdom SAmple Consensus** (RANSAC) cho mỗi cặp một phiếu nếu nó đồng ý đủ sát với model đang thử.

> [!def] Inlier, outlier, consensus set
> Tính **residual** là độ lệch giữa dự đoán và quan sát. Với homography, dùng forward transfer error trong ảnh đích.
> $$
> d_i=\left\|\pi(Hx_i)-(u_i',v_i')^\top\right\|_2.
> $$
> Theo slide, $d_i<t$ thì gọi là **inlier** của $H$ này, còn lại là **outlier**. Tập inlier là **consensus set**.

Ví dụ dự đoán $(20,15)$, đo $(22,17)$, $d=\sqrt8\approx2.83$. Với $t=3$ pixel như slide thì giữ. Đo $(23,15)$ thì $d=3$, loại theo dấu $<$ nghiêm ngặt. Chọn $t$ theo sai số định vị mong đợi ở độ phân giải đang dùng. Quá nhỏ thì mất cặp tốt, quá lớn thì cả cửa sổ sai tầng cũng được bỏ phiếu.

## Thuật toán (mức A)

1. Chọn số lần thử $N$, threshold $t$ và **minimal sample size** $s$, số mẫu ít nhất đủ xác định model. Một line cần 2 điểm khác nhau, affine cần 3 cặp không thẳng hàng, homography cần 4 cặp ở vị trí tổng quát.
2. Rút ngẫu nhiên $s$ phần tử khác nhau. Bỏ nhóm suy biến. Fit model trên nhóm này, với homography thì chạy DLT.
3. Thử trên **tất cả** phần tử. Với $H$, nhân, chia cho $w'$ rồi đo $d_i$. Điểm ra vô cùng không khớp một pixel hữu hạn. Đếm inlier.
4. Lặp bước 2 và 3. Nhớ model có nhiều inlier nhất. Nếu hòa có thể chọn tổng bình phương residual trên inlier nhỏ hơn.
5. **Refit** trên toàn bộ inlier thắng cuộc để bớt phụ thuộc vài điểm rút trúng. Kiểm tra lại residual. Nếu chỉ có bốn cặp để bắt đầu, với $H$ ta chẳng có cặp dư nào để phát hiện ghép sai.

![Rút hai điểm, fit đường qua chúng và kiểm tra cả năm điểm. AE được hai phiếu, AD được bốn. Đường cuối fit lại trên A, B, C, D.](figures/cv17e-consensus.svg)

## Line fitting qua hai lần rút

> [!ex] Tính tay
> Lấy $A(0,1)$, $B(1,2)$, $C(2,3.2)$, $D(3,4)$, $E(4,1)$. Giả sử biết đúng $x$ và chỉ đo sai $y$. Dùng đường $y=mx+b$ và residual **theo chiều dọc** $\lvert y_i-mx_i-b\rvert<0.25$.

| Sample | Model | A | B | C | D | E | Inlier |
|---|---|---|---|---|---|---|---|
| AE | $y=1$ | 0 | 1 | 2.2 | 3 | 0 | 2 |
| AD | $y=x+1$ | 0 | 0 | 0.2 | 0 | 4 | 4 |

AE nằm ngang. AD có slope $(4-1)/(3-0)=1$. Điểm C nằm lệch $3.2-3=0.2$, vẫn được tính. Giờ fit lại trên A đến D bằng least squares của bài 0.1. Hai mean là $\bar x=1.5$, $\bar y=2.55$.

$$
m=\frac{\sum (x_i-\bar x)(y_i-\bar y)}
{\sum(x_i-\bar x)^2}=\frac{5.1}{5}=1.02,
\quad b=2.55-1.02(1.5)=1.02.
$$

Bốn residual mới là $0.02,0.04,0.14,0.08$. E lệch $4.1$. Nếu fit cả năm ngay từ đầu sẽ ra $y=0.2x+1.84$. Điểm E kéo đường gần nằm ngang. Với line có thể thẳng đứng, dùng $ax+by+c=0$ và khoảng cách vuông góc $\lvert ax+by+c\rvert/\sqrt{a^2+b^2}$.

## Số lần thử N (mức A)

Ta chỉ cần rút được **ít nhất một nhóm toàn inlier**. Dễ tính hơn nếu đếm biến cố ngược lại. Gọi $e$ là tỉ lệ outlier, $p$ là xác suất mong muốn có ít nhất một nhóm tốt. Xấp xỉ các lần chọn phần tử là độc lập.

- Một phần tử tốt có xác suất $1-e$. Cả nhóm tốt có xác suất $q=(1-e)^s$.
- Một nhóm hỏng có xác suất $1-q$. Cả $N$ lần thử độc lập đều hỏng có xác suất $(1-q)^N$.
- Cần $(1-q)^N\le1-p$. Lấy log rồi chia cho $\log(1-q)<0$ nên bất đẳng thức đổi chiều. Lấy số nguyên nhỏ nhất thỏa mãn.

$$
N=\left\lceil\frac{\log(1-p)}
{\log(1-(1-e)^s)}\right\rceil.
$$

> [!ex] Tính tay với xác suất 99%
> Với $p=0.99$, xét homography có $e=0.5$, $s=4$. Cả nhóm tốt có xác suất $0.5^4=1/16$. Vậy $\log(0.01)/\log(15/16)\approx71.355$, phải thử **72** lần. Thử 71 lần chỉ được $0.989768$, thử 72 lần được $0.990407$.
> 
> Cũng $e=0.5$ nhưng tìm line, $s=2$. Khi đó $q=1/4$ và $\log(0.01)/\log(0.75)\approx16.008$, phải lấy **17**. Nếu lọc descriptor tốt hơn để $e=0.2$ thì với homography, $q=0.4096$, chỉ cần $\lceil8.739\rceil=9$ lần.

![Xác suất đã rút được một nhóm sạch sau N lần khi một nửa là outlier. Đường cho line vượt 99% sớm hơn đường cho homography.](figures/cv17f-trials.svg)

> [!warn] 99% nói về lần rút
> Với tập nhỏ, rút không hoàn lại trong một nhóm từ $M$ điểm có $I$ inlier cho $q=\binom I s/\binom M s$. Ví dụ trên có $q=6/10$ thay vì $(4/5)^2=0.64$. Có thể rút lại cùng nhóm ở lần thử sau. Nếu $q=1$ thì một lần đủ, $q=0$ thì không có $N$ hữu hạn cho $p>0$. Một nhóm sạch vẫn có thể suy biến hoặc fit kém do noise. Nếu hai mặt phẳng cạnh tranh, mặt có nhiều phiếu nhất có thể không phải mặt cần ghép.

## Ví dụ laser trong slide (mức C)

Slide còn dùng $H$ để đổi điểm ảnh $(x_1,x_2)$ sang tọa độ trên một bề mặt. Nếu chọn chiều từ ảnh tới mặt phẳng, nhân rồi chia như trên để lấy tọa độ thật. Muốn tính góc lái laser cần biết thêm vị trí thiết bị và trục đo góc.

> [!warn] Đọc hình theo trục đã chọn
> Bản chữ ghi $z_2$ là khoảng cách tới mặt nhưng dòng arctan còn đọc được dùng $z_1/z_3$. Hình trục không hiện rõ. Với góc trong mặt phẳng đo từ trục $z_3$ về $z_1$, dùng $\operatorname{atan2}(z_1,z_3)$ để giữ đúng góc phần tư. Ví dụ $(z_1,z_3)=(3,4)$ cho $0.644$ rad. Nếu đo độ nghiêng khỏi pháp tuyến với độ lệch ngang 3 và khoảng cách vuông góc $z_2=6$ thì đó là góc khác, $\arctan(3/6)\approx0.464$ rad.

# Tracking và particle filter

## Từ một khuôn mặt tới nhiều phỏng đoán

Trong panorama ta muốn biết cả bức tường đi đâu. Trong video của slide, bức tường đứng yên, người quay mặt rồi bước đi. Cho vị trí và kích thước mặt ở frame 1, ta cần tìm **chính khuôn mặt ấy** ở frame 2 rồi frame 3. Đây là single-object tracking.

**State** $x_t$ chứa những thứ ta muốn biết, ví dụ tâm và bề rộng mặt $(X,Y,b)$. **Measurement** $z_t$ là điều ta quan sát được ở frame $t$, ví dụ màu trong ảnh. **Motion model** cho biết từ state cũ vật có thể đi tới đâu. **Likelihood** $p(z_t\mid x_t)$ cho biết ảnh vừa thấy hợp với một state đến mức nào.

Nếu một người đi khuất sau cột, có thể họ ló ra ở bên trái hoặc bên phải. Lấy trung bình hai vị trí lại rơi ngay vào cột. Ta muốn giữ được cả hai khả năng cho tới khi có thêm ảnh.

> [!def] Particle filter
> Mỗi **particle** là một state giả định $x_t^{(i)}$ kèm weight $w_t^{(i)}\ge0$. Tổng weight bằng 1. Cả đám xấp xỉ **posterior** $p(x_t\mid z_{1:t})$, tức phân bố state sau khi đã xem các frame tới $t$. Cộng weight trong một vùng để ước lượng xác suất vật ở đó.

Đây là cách làm Monte Carlo, dùng mẫu ngẫu nhiên để xấp xỉ phân bố. Nó dùng được với motion model nonlinear và phân bố non-Gaussian có nhiều đỉnh. Slide nhắc đến Condensation trong vision. Ta sẽ tính bản **bootstrap filter**, trong đó motion model cũng là phân bố dùng để rút state mới.

## Vì sao phải nhân với likelihood?

Giả sử đã predict xong. Trước khi xem frame mới, hai vị trí trái và phải có xác suất $0.8$ và $0.2$. Ảnh mới lại ủng hộ bên phải, với likelihood lần lượt $0.1$ và $0.6$. Theo Bayes ở bài 0.3, ta nhân từng xác suất trước khi đo với likelihood tương ứng, rồi chia cho tổng để được xác suất sau khi đo.

$$
P(\mathrm{right}\mid z_t)
=\frac{0.2(0.6)}{0.8(0.1)+0.2(0.6)}
=\frac{0.12}{0.20}=0.6.
$$

Bên phải từ chỗ ít khả năng hơn đã vượt lên. Hai bước weight và normalise dưới đây làm cùng phép tính đó cho cả đám particle.

## Khởi tạo và một vòng lặp (mức A)

Slide đặt $N=500$ particle quanh tâm $(x_1,y_1)$ đã biết. Với mỗi particle, rút độc lập $a,b$ đều trên $[-1,1]$, đặt $(X,Y)=(x_1+da,y_1+db)$. Ví dụ tâm $(40,30)$, $d=10$, rút $(0.6,-0.2)$ được $(46,28)$. Mỗi weight bằng $1/500=0.002$. Có thể thêm width vào state và cho nó thay đổi khi người tiến lại gần.

1. **Predict.** Từ mỗi state cũ, rút một state mới theo $p(x_t\mid x_{t-1}^{(i)},u_{t-1})$. $u_{t-1}$ là control đã biết nếu có. Ví dụ cộng độ dịch dự kiến rồi thêm một độ lệch ngẫu nhiên.
2. **Weight.** So patch tại mỗi vị trí với **template**, vùng mẫu của mặt. Slide dùng khoảng cách giữa các mean intensity. Khoảng cách càng nhỏ càng tốt nên phải đổi nó thành likelihood lớn, chẳng hạn $L_i=\exp(-d_i^2/(2\sigma^2))$. Nếu $d_i=0$ thì $L_i=1$, nếu $d_i=2\sigma$ thì chỉ còn $e^{-2}\approx0.135$. Đặt $\tilde w_i=w_{t-1}^{(i)}L_i$.
3. **Normalise.** Chia cho tổng, $w_i=\tilde w_i/\sum_j\tilde w_j$. Đọc kết quả ngay ở đây. Nếu cần posterior mean thì dùng $\sum_i w_ix_t^{(i)}$. Nếu tổng bằng 0, kiểm tra lỗi số hoặc tìm lại vật trên vùng rộng hơn trước khi chia.
4. **Resample.** Rút lại $N$ lần có hoàn lại theo các weight. Một state có thể có nhiều bản sao, một state khác biến mất. Mỗi bản sao bắt đầu với $1/N$. Bước predict sau cho các bản sao rẽ sang những vị trí khác nhau nhờ noise.

> [!warn] Vì sao slide có hai công thức weight?
> Pseudocode đầu slide **resample trước predict** theo weight cũ. Khi đó cha đã được chọn theo weight, nên chỉ cần $\tilde w_i=L_i$. Dòng Sequential Importance Sampling (SIS) xét cả trường hợp chưa resample, khi đó phải giữ $\tilde w_i=w_{t-1}^{(i)}L_i$ nếu rút theo motion model. Đưa resample cuối frame này lên đầu frame sau là cùng một lần rút. Đừng nhân weight của cha lần nữa sau khi đã rút cha theo weight đó. Dòng “ISI” trong tactics nên đọc cùng mục SIS.

## Bốn particle trên một hàng pixel

> [!ex] Tính tay
> Bắt đầu ở $1,3,5,7$ với weight bằng nhau. Trong lần predict này, cả bốn dịch sang phải 1. Cho sẵn likelihood từ phép so template trong bảng.

| $i$ | $x_t^{(i)}$ | $L_i$ | $\tilde w_i$ | $w_i$ | CSW |
|---|---|---|---|---|---|
| 1 | 2 | 0.1 | 0.025 | 0.1 | 0.1 |
| 2 | 4 | 0.6 | 0.150 | 0.6 | 0.7 |
| 3 | 6 | 0.2 | 0.050 | 0.2 | 0.9 |
| 4 | 8 | 0.1 | 0.025 | 0.1 | 1 |

Tổng weight thô bằng $0.25$. Particle thứ hai được $0.15/0.25=0.6$. Tổng weight ở 4 và 6 là $0.8$. Mean trước resample bằng

$$
0.1(2)+0.6(4)+0.2(6)+0.1(8)=4.6.
$$

![Predict dịch bốn vị trí sang phải. Diện tích chấm biểu diễn weight. Ba lần rút rơi vào đoạn của 4 và một lần vào đoạn của 6.](figures/cv17g-particles.svg)

**CSW** là cumulative sum of weights, $C_k=\sum_{i=1}^k w_i$. Tưởng tượng chia một thước dài 1 thành bốn đoạn có độ dài bằng weight. Rút $u$ đều trong $[0,1)$, lấy chỉ số đầu tiên có $C_k>u$. Ví dụ $u=0.66$ vượt $0.1$ nhưng chưa tới $0.7$, chọn $k=2$, tức vị trí 4.

Với $0.14,0.40,0.66,0.84$, chỉ số là $2,2,2,3$. Đám mới là $4,4,4,6$, mỗi weight $0.25$. Mean mới là $4.5$. Chênh lệch với $4.6$ đến từ lần rút ngẫu nhiên, đó là lý do ta thường đọc mean trước resample.

## Adaptive template và background detection (mức B)

Khi đầu quay từ $23°$ tới $45°$ như trong slide, một bên má có thể khuất. Nếu mọi particle đều đem so với một ảnh chụp thẳng thì tăng số particle cũng không sửa được template tồi.

- **Adaptive template.** Thử main template trước. Nếu khớp yếu, thử các sub-template A, B, C lưu những dáng khác. Nếu B khớp tốt và chuyển động hợp lý, đưa B lên làm main. Chỉ đăng ký mẫu mới khi chắc về vị trí, nếu không dễ học cả nền rồi bám nhầm (**drift**).
- **Background detection.** Với camera cố định, lập histogram theo thời gian tại từng pixel $(i,j)$. Chọn mức xuất hiện nhiều nhất $f_1$ làm background. So frame mới với background để giới hạn vùng tìm kiếm. Một hoa văn đứng yên giống mặt sẽ ít được ưu tiên hơn vùng vừa thay đổi.

![Main template đổi khi mặt quay. Histogram của một pixel qua năm frame có đỉnh ở 20 dù mặt đã đi ngang qua.](figures/cv17h-template.svg)

> [!ex] Tính tay tại một pixel
> Năm lần đo $20,20,180,20,180$ cho 3 phiếu ở 20 và 2 ở 180. Background là 20. Frame mới đo 175, lệch $155>30$ nên đánh dấu foreground nếu threshold là 30. Cách này cần nền ổn định và đủ lần lộ ra. Người đứng yên lâu có thể bị nhập vào nền.

# Discrete Kalman filter

## Từ một đám particle đến mean và covariance

Quả bóng ở pixel 8, đang đi sang phải 2 pixel mỗi frame. Ta đoán frame sau ở 10. Detector báo 12. Nếu detector hay lệch vì ảnh mờ, ta muốn ở gần 10. Nếu bóng vừa bị đá đổi tốc độ, ta muốn nghe detector nhiều hơn. **Kalman gain** sẽ tính xem đi bao nhiêu phần đường từ 10 tới 12.

Khi state ban đầu là Gaussian, hai model linear và các noise Gaussian độc lập, posterior vẫn là Gaussian. Chỉ cần giữ mean $\hat x$ và covariance $P$ của sai số ước lượng. Đây là chỗ tiết kiệm so với việc giữ 500 particle. Đổi lại, một Gaussian không thể có hai đỉnh tách biệt như ví dụ sau cột.

## State và measurement (mức A)

Gọi $x_t$ là state thật, $z_t$ là measurement. Từ frame trước sang frame này có hai nguồn sai số. Quả bóng có thể không đi đều như ta tưởng. Và dù biết bóng đi đều, detector vẫn có thể đặt sai tâm do độ phân giải hữu hạn hoặc nhầm bóng với nền. Viết hai chuyện riêng.

$$
\begin{aligned}
x_t&=F x_{t-1}+B u_{t-1}+w_{t-1},\\
z_t&=H x_t+v_t.
\end{aligned}
$$

| Ký hiệu | Đọc thế nào |
|---|---|
| $F$ | State transition matrix, đưa state cũ đi một bước |
| $Bu_{t-1}$ | Tác động đã biết của control, bằng 0 nếu không dùng |
| $H$ | Measurement matrix, lấy phần detector nhìn thấy |
| $Q=\operatorname{cov}(w_{t-1})$ | Process noise covariance, độ bất định của bước chuyển |
| $R=\operatorname{cov}(v_t)$ | Measurement noise covariance, độ bất định của phép đo |
| $P$ | Estimation error covariance của state đang ước lượng |

> [!warn] Đổi ký hiệu khi đọc slide
> Slide viết $a_i=Aa_{i-1}+Bu_{i-1}+w_{i-1}$ và $x_i=Ha_i+v_i$. Vậy $a_i$ của slide là $x_t$ ở đây, **$x_i$ của slide là $z_t$**, $A=F$, $C=Bu_{t-1}$. Nếu control đổi thì $C$ cũng đổi. Từ đây $H$ là measurement matrix, có thể hình chữ nhật. Homography ở đầu bài đã làm xong nhiệm vụ.

Giả sử các noise có mean 0, độc lập qua thời gian, độc lập với nhau và với state ban đầu. Khởi tạo $\hat x_0,P_0$ từ điều biết trước. Nếu biết vị trí khá chắc nhưng chưa biết tốc độ, cho variance tốc độ lớn. $Q,R$ đến từ model hoặc dữ liệu, ví dụ detector lệch với standard deviation 2 pixel thì $R=4$ pixel bình phương cho phép đo một chiều. Có thể cập nhật các thống kê đó khi có thêm dữ liệu phù hợp.

## Predict rồi update (mức A)

Dấu $-$ trên đầu nghĩa là đã tới thời điểm $t$ nhưng **chưa dùng** $z_t$ (prior). Viết $\hat x_t,P_t$ không dấu cho kết quả sau update (posterior). Sách cũng viết hai mốc là $t\mid t-1$ và $t\mid t$.

**1. Predict.** Noise có mean 0 nên không cộng vào dự đoán mean. Nhưng nó làm tăng sai số. Với error $e=x-\hat x$, ta có $P=E[ee^\top]$ cho estimate không chệch. Error mới trước khi đo là $F e_{t-1}+w_{t-1}$. Nhân với transpose rồi lấy expectation, hai tích chéo mất do độc lập và mean 0. Vậy

$$
\hat x_t^-=F\hat x_{t-1}+Bu_{t-1},
\qquad P_t^-=FP_{t-1}F^\top+Q.
$$

**2. Innovation.** Đưa prediction sang cùng đơn vị và kích thước với measurement bằng $H$. Lấy số đo thật trừ số đo dự kiến được **innovation** $y_t$. Nó có sai số từ cả prediction lẫn detector, nên covariance $S_t$ cộng hai phần.

$$
y_t=z_t-H\hat x_t^-,
\qquad S_t=HP_t^-H^\top+R.
$$

**3. Gain.** Mỗi thành phần state cần sửa theo mức nó liên quan đến innovation. Tử số $P_t^-H^\top$ là cross-covariance của error dự đoán với innovation. Chia theo độ bất định của innovation, ở dạng matrix là nhân bên phải với $S_t^{-1}$.

$$
K_t=P_t^-H^\top S_t^{-1}.
$$

**4. Update / correction.** Cộng phần hiệu chỉnh vào prediction. Trừ khỏi $P_t^-$ phần sai số mà measurement giúp giải thích. $I$ là identity matrix cùng cỡ với $P$.

$$
\hat x_t=\hat x_t^-+K_ty_t,
\qquad P_t=(I-K_tH)P_t^-.
$$

> [!key] Kiểm tra kích thước
> Với $n$ thành phần state và $m$ số đo, $F,P,Q$ cỡ $n\times n$, $H$ cỡ $m\times n$, $S,R$ cỡ $m\times m$, $K$ cỡ $n\times m$. Hai dòng của slide dùng lại chữ $P_i$. Đọc phép trừ là $P_i^+-P_i^-=-K_iHP_i^-$, mọi $P$ bên phải công thức update đều là **prior**.

## Vì sao gain có dạng này? (mức B)

Chỉ ước lượng vị trí, $H=1$. Nếu giữ phần $1-k$ của prediction và phần $k$ của measurement, hai sai số độc lập cho variance sau sửa là

$$
P(k)=(1-k)^2P^-+k^2R.
$$

Đặt derivative $-2(1-k)P^-+2kR=0$ được $k=P^-/(P^-+R)$. Đúng công thức matrix thu về một số. Với $P^-=3$, $R=1$, lấy $3/4$ chênh lệch, từ 10 tới $11.5$. Nếu $R=9$, chỉ lấy $1/4$, tới $10.5$. Quy tắc từ 0 tới 1 này dành cho phép đo trực tiếp một chiều. Các phần tử của gain matrix nói chung không bị chặn như vậy.

![Cùng prediction ở 10 và measurement ở 12. Khi R tăng từ 1 lên 9, đường posterior lùi từ 11.5 về 10.5 và rộng hơn.](figures/cv17i-gain.svg)

> [!warn] “Optimal” trong slide
> Với giả thiết linear Gaussian ở trên và thống kê đúng, Kalman filter cho conditional mean, tối ưu theo mean squared error. Nếu chỉ biết các moment bậc một và hai với các điều kiện không tương quan thích hợp, kết luận thông thường là tối ưu trong lớp affine estimator. Detector bám nhầm vật không tự trở thành Gaussian noise nhỏ.

## Constant velocity trong 1D, đủ hai bước (mức A)

Một chiều chuyển động nhưng cần **hai số**. Cùng ở pixel 8, bóng lăn sang trái và bóng lăn sang phải có frame kế rất khác. Lấy state $x=(p,\dot p)^\top$ gồm vị trí và vận tốc, đo bằng pixel và pixel/frame. Đi đều trong $\Delta t$ frame thì vị trí tăng $\Delta t\,\dot p$, vận tốc giữ nguyên. Detector chỉ đo vị trí.

Đọc $F$ từ hai quy tắc $p'=p+\Delta t\,\dot p$ và $\dot p'=\dot p$. Hàng đầu phải là $[1,\Delta t]$, hàng sau là $[0,1]$. Đọc $H$ từ điều detector trả về, $[1,0]$ giữ vị trí và bỏ vận tốc.

> [!ex] Tính tay từng frame
> Lấy $\Delta t=1$, không có control. Chọn các variance bằng 1 trong đơn vị tương ứng, các sai số ban đầu độc lập, process noise hai thành phần độc lập. Đây là lựa chọn cho bài tính tay. Đo $z_1=12$, $z_2=12$.
> $$
> F=\begin{bmatrix}1&1\\0&1\end{bmatrix},\quad
> H=\begin{bmatrix}1&0\end{bmatrix},\quad
> Q=I_2,\quad R=[1].
> $$
> $$
> \hat x_0=\begin{bmatrix}8\\2\end{bmatrix},\quad
> P_0=I_2=\begin{bmatrix}1&0\\0&1\end{bmatrix}.
> $$

**Frame 1, predict.** Vị trí thành $8+2=10$. Nhân $F$ bên trái cộng hàng hai vào hàng một. Nhân $F^\top$ bên phải cộng cột hai vào cột một. Sau đó mới cộng $Q$.

$$
\hat x_1^-=\begin{bmatrix}10\\2\end{bmatrix},\quad
P_1^-=\begin{bmatrix}2&1\\1&1\end{bmatrix}+I_2
=\begin{bmatrix}3&1\\1&2\end{bmatrix}.
$$

**Frame 1, update.** $H$ lấy hàng đầu, $H^\top$ bên phải lấy cột đầu. Vậy $y_1=12-10=2$, $S_1=3+1=4$.

$$
K_1=\frac14\begin{bmatrix}3\\1\end{bmatrix},
\qquad \hat x_1=\begin{bmatrix}10\\2\end{bmatrix}
+2K_1=\begin{bmatrix}11.5\\2.5\end{bmatrix}.
$$

Khai triển $P^--K(HP^-)$ để chỉ cần nhân một cột với một hàng.

$$
P_1=\begin{bmatrix}3&1\\1&2\end{bmatrix}
-\begin{bmatrix}0.75\\0.25\end{bmatrix}
\begin{bmatrix}3&1\end{bmatrix}
=\begin{bmatrix}0.75&0.25\\0.25&1.75\end{bmatrix}.
$$

Vì sao chỉ đo vị trí mà vận tốc cũng tăng $0.5$? Nếu trước đó đoán vận tốc quá thấp thì thường cũng đoán vị trí mới quá thấp. Hai error có covariance dương bằng 1 trong $P_1^-$. Đó chính là số 1 ở tử số của gain thứ hai.

**Frame 2, predict.** Mang cả $\hat x_1$ và $P_1$ vừa sửa sang. $11.5+2.5=14$ nên $\hat x_2^-=(14,2.5)^\top$.

$$
FP_1=\begin{bmatrix}1&2\\0.25&1.75\end{bmatrix},
\quad P_2^-=\begin{bmatrix}3&2\\2&1.75\end{bmatrix}+I_2
=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}.
$$

**Frame 2, update.** Lần này $y_2=12-14=-2$, $S_2=4+1=5$. Cùng một số đo 12, nhưng giờ phải kéo lùi.

$$
K_2=\frac15\begin{bmatrix}4\\2\end{bmatrix},
\quad \hat x_2=\begin{bmatrix}14\\2.5\end{bmatrix}
-2K_2=\begin{bmatrix}12.4\\1.7\end{bmatrix}.
$$

$$
P_2=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}
-\begin{bmatrix}3.2&1.6\\1.6&0.8\end{bmatrix}
=\begin{bmatrix}0.8&0.4\\0.4&1.95\end{bmatrix}.
$$

![Từ pixel 8, predict tới 10 rồi update tới 11.5. Dùng vận tốc mới 2.5 để predict tới 14 rồi lùi về 12.4.](figures/cv17j-kalman.svg)

Tự kiểm tra bằng ô trên trái. Sau update nó bằng $(1-K_{t,1})P_{t,11}^-$ trong ví dụ này, lần lượt $0.25(3)=0.75$ và $0.2(4)=0.8$. Cả hai $P$ vẫn đối xứng. Nếu frame 3 không có measurement đáng tin, chỉ predict. Vị trí là $14.1$, variance vị trí tăng lên $0.8+2(0.4)+1.95+1=4.55$. Không đưa số 0 giả vào làm measurement.

## 2D Ball Tracking trong slide (mức B)

Ảnh là 2D nhưng slide giả sử bóng luôn có mặt và chạy ngang theo một hướng. Tìm bóng bằng cách match gần vị trí dự đoán. Dùng state $a=(x,r,\dot x,\ddot x)^\top$ gồm tâm ngang, radius, vận tốc và gia tốc. Đọc matrix chuyển một frame của slide theo từng hàng.

$$
A=\begin{bmatrix}
1&0&1&0\\0&1&0&0\\0&0&1&1\\0&0&0&1
\end{bmatrix},\qquad a_i^-=A\hat a_{i-1}+C.
$$

Ví dụ $\hat a=(10,3,2,1)^\top$ thì trước khi cộng $C$ được $(12,3,3,1)^\top$. Bản chữ có vẻ ghi $C=(0,0,0,6)^\top$. Nếu dùng đúng cột đó thì gia tốc mới là $1+6=7$. Đây là số cộng vào state, không tự đặt giới hạn gia tốc.

> [!warn] Hai chỗ cần kiểm tra trên slide bóng
> - Hàng đầu dùng $x'=x+\dot x$ (Euler với bước 1). Nếu đề nói gia tốc không đổi trong cả khoảng thời gian, công thức động học chính xác là $x'=x+\dot x+\ddot x/2$, hàng đầu $[1,0,1,1/2]$. Ví dụ trên sẽ cho $12.5$.
> - Bản chữ cho $P_0=100I_4$, $Q=0.01I_4$, nhưng $H$ hiện như bốn hàng chỉ có ô đầu bằng 1 trong khi $R$ có hai hàng. Không cộng được $HP^-H^\top$ cỡ $4\times4$ với $R$ cỡ $2\times2$. Nếu đo cả tâm ngang và radius, **một cách sửa theo giả thiết đó** là
> $$
> H=\begin{bmatrix}1&0&0&0\\0&1&0&0\end{bmatrix},
> \quad R=\begin{bmatrix}0.28&0.0045\\0.0045&0.0045\end{bmatrix}.
> $$
> Nếu chỉ đo tâm ngang, dùng $H=[1,0,0,0]$ và $R=[0.28]$.

Sang bài [12](/learn/cv/12-multi-object-tracking), SORT giữ một Kalman filter cho mỗi bounding box. Cặp $(p,\dot p)$ ở đây trở thành nhiều cặp cho tâm và diện tích. Frame 1 ở trên cho đúng phép sửa $10+0.75(12-10)=11.5$ của bài đó. Khi có nhiều người, còn phải quyết định detection nào thuộc về track nào trước khi update.

# Mean-shift

## Kernel density estimate (mức B)

Kalman filter cần một measurement. Giả sử đang bám chiếc áo đỏ. Ở frame mới ta thấy nhiều pixel đỏ, nhưng chưa biết lấy đâu làm tâm áo. Hãy đặt một cửa sổ quanh vị trí cũ. Nếu pixel đỏ tụ nhiều bên phải thì dịch tâm sang phải, rồi **tính lại trên cửa sổ mới**. Đó là trực giác của mean-shift.

Trước hết bỏ màu đi. Cho $n$ vị trí $x_i$ trong không gian $d$ chiều. Để biết chỗ nào đông, đặt lên mỗi điểm một gò nhỏ có tổng khối lượng 1, gọi là **kernel**, rồi lấy trung bình. Bề rộng $h>0$ gọi là **bandwidth**. Khi kéo rộng $h$ lần trên mỗi trục, phải chia chiều cao cho $h^d$ để giữ nguyên khối lượng. Được **kernel density estimate** (KDE)

$$
\hat f_h(y)=\frac{1}{nh^d}\sum_{i=1}^n
K\left(\frac{y-x_i}{h}\right).
$$

Đỉnh cục bộ của mật độ gọi là **mode**. $h$ nhỏ có thể cho mỗi điểm một đỉnh, $h$ lớn dễ gộp hai cụm. Muốn đi lên dốc, ta cần biết phía nào có nhiều điểm kéo hơn. Với kernel đối xứng tròn, viết $K(u)=c_d k(\|u\|^2)$, trong đó $c_d$ chuẩn hóa tổng khối lượng. Đặt $r_i=\|y-x_i\|^2/h^2$ và $g(r)=-k'(r)$.

Lấy gradient theo $y$. Mỗi $r_i$ cho $2(y-x_i)/h^2$. Đổi dấu vào $g$ thì phần phụ thuộc hướng là $\sum_i g(r_i)(x_i-y)$. Chia cho tổng weight dương để được bước dịch tính bằng đơn vị vị trí.

> [!def] Mean-shift vector
> $$
> m_h(y)=\frac{\sum_i x_i g(r_i)}{\sum_i g(r_i)}-y,
> \qquad y_{\rm new}=y+m_h(y).
> $$
> Vector là **mean mới trừ tâm cũ**. Tâm mới chính là weighted mean. Lặp tới khi bước dịch đủ nhỏ hoặc hết số lần cho phép. Nếu mẫu số bằng 0 thì không có hướng để đi, cần tìm lại hoặc mở rộng vùng tìm kiếm.

- **Gaussian.** $k(r)=e^{-r/2}$ nên $g(r)=e^{-r/2}/2$. Hệ số $1/2$ triệt tiêu trong tỉ số. Điểm xa vẫn kéo, nhưng yếu.
- **Epanechnikov.** $k(r)=\max(0,1-r)$. Bên trong bán kính $h$, $g=1$, bên ngoài $g=0$. Tại biên không có derivative, ta quy ước bỏ điểm đúng biên. Vậy **KDE là các vòm parabol**, còn bước dịch chỉ lấy mean đều của các điểm bên trong.

## Mean-shift 1D (mức A)

> [!ex] Tính tay
> Cho $1,2,3,4,4,9$, hai quan sát cùng ở 4. Dùng Epanechnikov, $h=2.4$, bắt đầu $y=0.5$. Ở 1D, $K(u)=\frac34\max(0,1-u^2)$. Lần đầu chỉ 1 và 2 góp vào KDE.
> $$
> \hat f_h(0.5)=\frac{3}{4(6)(2.4)}
> \left(2-\frac{0.5^2+1.5^2}{2.4^2}\right)\approx0.0816.
> $$

| $y$ | Trong cửa sổ | Mean | $m_h(y)$ | $\hat f_h(y)$ |
|---|---|---|---|---|
| 0.5 | 1, 2 | 1.5 | +1 | 0.0816 |
| 1.5 | 1, 2, 3 | 2 | +0.5 | 0.1314 |
| 2 | 1, 2, 3, 4, 4 | 2.8 | +0.8 | 0.1700 |
| 2.8 | 1, 2, 3, 4, 4 | 2.8 | 0 | 0.1989 |

![KDE có hai đỉnh. Cửa sổ đi từ 0.5 tới 1.5 rồi 2 và 2.8. Hai chấm ở 4 cùng đóng góp, còn 9 nằm ngoài.](figures/cv17k-modes.svg)

Ở $y=2$, đầu phải cửa sổ là $4.4$ nên cả hai số 4 vừa vào. Tổng $14$ chia $5$ được $2.8$. Dịch thêm lần nữa vẫn cùng nhóm nên dừng. Bắt đầu ở 9 thì chỉ thấy 9 và đứng yên ở đỉnh thấp hơn. Mean-shift tìm **cục bộ**, phụ thuộc điểm bắt đầu.

## Colour histogram tracking (mức B)

Trên ảnh, ta cần ưu tiên màu của vật và tránh để nền ở mép cửa sổ lấn át. Các trang Object Modeling, Target Candidate và Kernel chỉ còn tiêu đề trong bản chữ. Phần này dùng cách của Comaniciu, Ramesh và Meer.

1. **Target model.** Ở frame đầu, chia màu thành các bin. Mỗi pixel bỏ vào bin của mình một lượng $k(r_i)$, nên pixel sát tâm góp nhiều hơn. Chia cho tổng để có histogram $q$ của vật.
2. **Target candidate.** Đặt cửa sổ ở tâm cũ hoặc vị trí predict trong frame mới. Tính histogram $p(y)$ tương tự. Đo độ giống bằng **Bhattacharyya coefficient** $\rho(y)=\sum_b\sqrt{p_b(y)q_b}$. Trùng hẳn thì bằng 1, không chung bin nào thì bằng 0.
3. **Weight.** Một màu nhiều trên áo nhưng hiếm trong cửa sổ hiện tại rất đáng chú ý. Derivative của $\sqrt{p_bq_b}$ theo $p_b$ là $\frac12\sqrt{q_b/p_b}$. Bỏ hệ số chung, pixel thuộc bin $b_i$ nhận weight $w_i=\sqrt{q_{b_i}/p_{b_i}(y)}$. Chỉ tính với bin có đóng góp dương trong candidate.
4. **Shift.** Nhân thêm weight màu vào bước mean-shift, với $x_i$ là **vị trí pixel**. Tính lại histogram ở tâm đề xuất. Nếu $\rho$ giảm, thử giảm nửa bước cho tới khi không giảm hoặc dừng ở tâm cũ. Lặp đến khi dịch đủ ít.

$$
y_{\rm new}=\frac{\sum_i x_i w_i g(r_i)}{\sum_i w_i g(r_i)}.
$$

![Ba pixel xanh và một đỏ. Histogram mẫu ưu tiên đỏ. Pixel đỏ ở 3 kéo tâm từ 1.5 về phía phải tới khoảng 2.14.](figures/cv17l-colour.svg)

> [!ex] Tính tay một bước theo màu
> Thứ tự bin là đỏ, xanh. Cho $q=(0.8,0.2)$. Trên một hàng chỉ có bốn pixel ở $0,1,2,3$, ba pixel đầu xanh, cuối đỏ. Tâm $1.5$, Epanechnikov $h=2.5$ cho bốn đóng góp $0.64,0.96,0.96,0.64$. Tổng $3.2$, nên $p=(0.2,0.8)$ và $\rho=0.4+0.4=0.8$.
> 
> Đỏ được $\sqrt{0.8/0.2}=2$, xanh được $0.5$. Cả bốn có $g=1$. Tâm mới là
> $$
> \frac{0.5(0+1+2)+2(3)}{3(0.5)+2}
> =\frac{15}{7}\approx2.143.
> $$
> Tính lại với cùng bốn pixel, tỉ lệ đỏ lên khoảng $0.301$, $\rho\approx0.864$, nên nhận bước này.

> [!key] Chọn công cụ theo điều chưa biết
> Mean-shift tìm một vị trí gần đó theo appearance, dễ lạc khi vật nhảy hẳn ra khỏi cửa sổ hoặc gặp nền cùng màu. Kalman filter kết hợp measurement với motion model. Particle filter giữ được nhiều khả năng, nhưng nếu cả đám bỏ sót vùng thật thì resample không tự sinh ra vị trí đã mất. Có thể dùng Kalman predict để đặt cửa sổ rồi lấy tâm mean-shift đáng tin làm measurement.

# Ví dụ tính tay kiểu đề thi

> [!ex] Đề mẫu
> A camera observes a flat court. A candidate map from the image to the reference view is
> $$
> H_c=\begin{bmatrix}2&0&2\\0&2&2\\0.5&0&1\end{bmatrix}.
> $$
> (a) Map the marker $(2,1)$ and write the two DLT rows for this exact correspondence.
> 
> (b) The measured reference point is $(3.6,2.8)$. Is it an inlier with strict threshold 1? With threshold 1.1?
> 
> (c) Estimate the RANSAC budget for a general homography with 40% outliers and confidence 0.99. Use the independent-draw approximation.
> 
> (d) In the reference view a player's horizontal position and velocity are estimated as $(5,1)^\top$. Use the one-frame constant-velocity model with no control, $P_0=I_2$, $Q=0$, $H=[1,0]$, $R=[2]$. The next position reading is 8. Compute the predicted state and covariance, gain, updated state and covariance.

## Lời giải

**(a)** Nhân $H_c(2,1,1)^\top=(6,4,2)^\top$. Chia cho 2 được $(3,2)$. Hàng đầu dùng $-3(2,1,1)$, hàng sau dùng $-2(2,1,1)$.

$$
\begin{bmatrix}2&1&1&0&0&0&-6&-3&-3\\
0&0&0&2&1&1&-4&-2&-2\end{bmatrix}.
$$

**(b)** $d=\sqrt{0.6^2+0.8^2}=1$. Bằng 1 nên trượt điều kiện $d<1$, nhưng qua $d<1.1$.

**(c)** Cần bốn cặp nên $q=0.6^4=0.1296$. Chia $\log(0.01)$ cho $\log(0.8704)$ được khoảng $33.178$. Làm tròn lên **34** lần.

**(d)** $F$ cộng vận tốc vào vị trí. Vì $P_0=I_2$ và $Q=0$, chỉ cần nhân $FF^\top$.

$$
\hat x_1^-=\begin{bmatrix}6\\1\end{bmatrix},\qquad
P_1^-=\begin{bmatrix}2&1\\1&1\end{bmatrix}.
$$

Innovation $8-6=2$, $S_1=2+2=4$. Lấy cột đầu chia cho 4 rồi dùng cả hai thành phần gain.

$$
K_1=\begin{bmatrix}0.5\\0.25\end{bmatrix},\quad
\hat x_1=\begin{bmatrix}6\\1\end{bmatrix}+2K_1
=\begin{bmatrix}7\\1.5\end{bmatrix}.
$$

$$
P_1=P_1^--K_1[2\ \ 1]
=\begin{bmatrix}1&0.5\\0.5&0.75\end{bmatrix}.
$$

> [!warn] Hay sai
> - Quên chia cho $w'$ trước khi đo khoảng cách. Nhầm chiều $H$ với $H^{-1}$.
> - Đếm tám DoF thành tám cặp hoặc chọn ba điểm thẳng hàng trong bốn điểm.
> - Dùng $e^s$ cho nhóm sạch dù $e$ là tỉ lệ outlier. Làm tròn $N$ xuống.
> - Quên $F^\top$, cộng $R$ vào predict, hoặc dùng lại $P_0$ ở frame 2.
> - Lấy chỉ số CSW làm vị trí. Giữ nguyên weight cũ của từng bản sao sau resample.
> - Cộng cả mean mới vào tâm cũ. Chỉ cộng **vector dịch**.

# Năm câu tự kiểm tra

Đề bằng tiếng Anh như đề thi. Tự làm ra giấy trước rồi mới mở lời giải.

1. Classify $(u,v)\mapsto(2u+v+3,v-1)$ by the least general family in this lesson. Write its matrix, give the family's DoF and test whether it preserves the right angle between the axes.
2. Write the DLT rows for $(2,-1)\to(4,3)$. Can four pairs determine a unique homography if three source points are collinear? Explain.
3. For an affine model, use $e=0.2$, $p=0.95$ and independent selections. Find $s$, the clean-sample probability and $N$. What happens if only two pairs are sampled?
4. Start from the updated frame 1 of the ball example, $\hat x_1=(11.5,2.5)^\top$ and $P_1$ as above. Keep $F,H,Q$ but take $R=[4]$ and $z_2=12$. Compute the new gain, state and covariance. Why does the position stay closer to 14?
5. Three equally weighted predicted particles at $1,3,7$ have likelihoods $0.2,0.3,0.5$. Compute the weighted mean and resample with $0.12,0.52,0.91$. Separately, use the original three positions as unweighted data for one Epanechnikov mean-shift step from $y=2.5$ with $h=2$. Give the shift and new centre.

> [!sol] Câu 1
> $M=\begin{bmatrix}2&1&3\\0&1&-1\\0&0&1\end{bmatrix}$. Hàng cuối cho affine, khối linear có determinant 2. Hai vector đơn vị biến thành $(2,0)$ và $(1,1)$, dot product bằng 2 nên không vuông góc. Loại similarity và mọi họ hẹp hơn. Affine có 6 DoF.

> [!sol] Câu 2
> Ba ô cuối là $-4(2,-1,1)$ và $-3(2,-1,1)$.
> $$
> \begin{bmatrix}2&-1&1&0&0&0&-8&4&-4\\
> 0&0&0&2&-1&1&-6&3&-3\end{bmatrix}.
> $$
> Không. Nếu ba điểm đích tương ứng không thẳng hàng thì không có homography. Nếu chúng thẳng hàng và dữ liệu tương thích thì nhóm suy biến, chưa xác định duy nhất cách ánh xạ phần còn lại của mặt phẳng.

> [!sol] Câu 3
> Affine có 6 ẩn, mỗi cặp cho 2 phương trình. Cần $s=3$ cặp không thẳng hàng. $q=0.8^3=0.512$, $N=\lceil\log(0.05)/\log(0.488)\rceil=\lceil4.176\rceil=5$. Hai cặp chỉ cho 4 phương trình, dù sạch cũng không xác định được affine tổng quát.

> [!sol] Câu 4
> Predict vẫn cho $(14,2.5)^\top$, $P_2^-=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}$. Chỉ $R$ đổi nên $S_2=4+4=8$, $K_2=(4,2)^\top/8$. Innovation $-2$ cho $\hat x_2=(13,2)^\top$.
> $$
> P_2=P_2^--\begin{bmatrix}2&1\\1&0.5\end{bmatrix}
> =\begin{bmatrix}2&1\\1&2.25\end{bmatrix}.
> $$
> Detector kém chắc hơn, gain vị trí giảm từ $0.8$ xuống $0.5$, nên chỉ đi nửa đường tới 12.

> [!sol] Câu 5
> Weight ban đầu bằng nhau nên sau normalise được $0.2,0.3,0.5$. Mean $=0.2+0.9+3.5=4.6$. CSW $0.2,0.5,1$ cho chỉ số $1,3,3$, vị trí $1,7,7$, mỗi weight $1/3$.
> 
> Với mean-shift, cửa sổ $(0.5,4.5)$ chứa 1 và 3. Mean bằng 2, vector dịch $2-2.5=-0.5$, tâm mới 2.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Translation | 2 DoF, giữ vector nối hai điểm |
| Rigid | 3 DoF, giữ độ dài và góc |
| Similarity | 4 DoF, giữ góc và tỉ số độ dài |
| Affine | 6 DoF, giữ song song và tỉ số trên một đường |
| Projective | 8 DoF, giữ thẳng hàng và cross-ratio |
| Homogeneous | $x'\sim Hx$, chia cho tọa độ cuối nếu khác 0 |
| Panorama | Chung mặt phẳng hoặc pure rotation. Ratio test rồi kiểm tra hình học |
| DLT | $2n\times9$, bốn cặp tổng quát, cột cuối của full $V$ |
| RANSAC | Rút $s$, fit, đếm $d<t$, lặp rồi refit |
| Trials | $q=(1-e)^s$, $N=\lceil\log(1-p)/\log(1-q)\rceil$ |
| Particle filter | Predict, weight theo likelihood, normalise, resample bằng CSW |
| Adaptive template | Đổi mẫu khi đủ tin cậy. Camera cố định có thể dùng background |
| Kalman predict | $\hat x^-=F\hat x_{\rm old}+Bu$, $P^-=FP_{\rm old}F^\top+Q$ |
| Innovation | $y=z-H\hat x^-$, $S=HP^-H^\top+R$ |
| Gain | $K=P^-H^\top S^{-1}$ |
| Update | $\hat x=\hat x^-+Ky$, $P=(I-KH)P^-$ |
| Mean-shift | $g=-k'$, dịch bằng weighted mean trừ tâm cũ |
| Colour | $w_i=\sqrt{q_{b_i}/p_{b_i}}$, kiểm tra $\rho$ sau khi dịch |

# Mở rộng: inverse warping

Phần này nằm ngoài chương trình của thầy, không thi.

Có $H$ rồi, ta còn phải **tô pixel**. Nếu cứ lấy từng pixel nguồn nhân $H$ rồi làm tròn để chép màu, một vùng phóng to sẽ có lỗ trống. Chẳng hạn $u'=2u$ đưa các cột $0,1,2$ tới $0,2,4$. Chưa ai tô cột 1 và 3.

Duyệt từng pixel **đích** $x'$ rồi hỏi nguồn nào tô nó, $x\sim H^{-1}x'$. Cột 3 lấy từ $u=1.5$. Nếu cột 1 sáng 60 và cột 2 sáng 100 thì linear interpolation cho $0.5(60)+0.5(100)=80$. Trong 2D, **bilinear interpolation** làm như vậy theo hàng rồi theo cột với bốn hàng xóm. Đánh dấu riêng nơi nguồn nằm ngoài ảnh để lúc blend không trộn nhầm với màu đen.

# Mở rộng: khi nào nên resample?

Phần này nằm ngoài chương trình của thầy, không thi.

Nếu bốn particle đã có weight bằng nhau, rút lại có thể chỉ làm mất vài vị trí tốt. Nếu một particle giữ gần hết weight, ta lại đang tốn công predict cho nhiều vị trí đóng góp rất ít. Một cách đo mức tập trung là **effective sample size** ước lượng từ weight đã normalise.

$$
N_{\rm eff}=\frac{1}{\sum_i w_i^2}.
$$

Bốn weight $1/4$ cho $1/(4/16)=4$. Một weight bằng 1 cho $N_{\rm eff}=1$. Bảng trên cho $1/(0.01+0.36+0.04+0.01)\approx2.38$. Nếu chọn chỉ resample khi $N_{\rm eff}<N/2=2$ thì lần này bỏ qua. Qua frame sau phải giữ weight cũ khi nhân likelihood. Sau resample, weight đều trở lại nhưng ba bản sao ở 4 vẫn cùng một vị trí. Con số này chỉ đo độ tập trung của weight.

# Đọc thêm

- R. Hartley, A. Zisserman. *Multiple View Geometry in Computer Vision*, bản 2, chương 2 và 4 về projective geometry, DLT và robust estimation. Xem thêm [Multiple View Geometry](https://www.robots.ox.ac.uk/~az/tutorials/tutoriala.pdf) của hai tác giả.
- D. Lowe. [Distinctive Image Features from Scale-Invariant Keypoints](https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf), 2004. Ratio test.
- M. A. Fischler, R. C. Bolles. *Random Sample Consensus: A Paradigm for Model Fitting with Applications to Image Analysis and Automated Cartography*, 1981. [CMU](https://graphics.cs.cmu.edu/courses/15-463/2005_fall/www/Lectures/RANSAC.pdf) minh họa RANSAC cho panorama.
- M. S. Arulampalam et al. [A Tutorial on Particle Filters for Online Nonlinear/Non-Gaussian Bayesian Tracking](https://abbeel.berkeley.edu/cs287-fa12/optreadings/Arulampalam_etal_2002.pdf), 2002.
- G. Welch, G. Bishop. [An Introduction to the Kalman Filter](https://www.cs.unc.edu/~welch/media/pdf/kalman_intro.pdf). Predict, gain, update.
- D. Comaniciu, P. Meer. [Mean Shift: A Robust Approach Toward Feature Space Analysis](https://pages.cs.wisc.edu/~dyer/ai-qual/comaniciu-pami02.pdf), 2002.
- D. Comaniciu, V. Ramesh, P. Meer. [Kernel-Based Object Tracking](https://cecas.clemson.edu/~stb/ece847/internal/classic_vision_papers/comaniciu_tracking_pami2003.pdf), 2003.
