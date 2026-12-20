---
title: "CV 12: Multi-object tracking"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Tracking"
summary: "Từ tracking-by-detection tới SORT, DeepSORT, FairMOT và ByteTrack, kèm cách tính tay Hungarian assignment, MOTA, MOTP, IDF1 và HOTA."
lang: "vi"
translation: "cv/12-multi-object-tracking-en"
---

Hai người đi ngược chiều nhau qua cửa hàng. Trước khi họ đi ngang nhau, người đeo ba lô ở bên trái. Một giây sau, người ấy ở bên phải. Camera vẫn thấy hai người, nhưng nếu cứ gán số 1 cho người bên trái thì ba lô vừa đổi chủ. Bài này đi từ cách giữ đúng **ID** qua từng frame tới cách chấm điểm khi tracker bỏ sót người hay đổi nhầm ID.

> [!key] Bài này cần gì
> Bài [7](/learn/cv/7-homography-ransac-tracking) về Kalman filter, [8](/learn/cv/8-neural-networks-cnn) về CNN và [9](/learn/cv/9-object-detection) về bounding box, detector và IoU. Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta theo hai người qua từng frame. SORT dùng motion và IoU. DeepSORT nhìn thêm appearance. FairMOT học đồng thời hai việc là tìm người và phân biệt từng người. ByteTrack tận dụng cả detection có score thấp. Sau khi tìm hiểu vài model mới, ta chấm điểm tracker trên một video bốn frame. Hai mục “Đi sâu hơn” sau thẻ ghi nhớ cho thấy vì sao đặt threshold trước hay sau assignment có thể làm đổi kết quả và cách tính HOTA trên cả 19 threshold.

# Object tracking

Một **frame** là một ảnh trong video. Object detection cho ta một tập bounding box, class và confidence score trong ảnh đó. Hai box cùng class “person” vẫn có thể thuộc hai người khác nhau. Object tracking ước lượng **state** của từng vật qua nhiều frame. Ở đây ta cần vị trí, kích thước box và một ID nhất quán cho mỗi vật.

![Hai người đổi bên. Đọc từ trái qua phải thì thứ tự ID đổi từ 1, 2 thành 2, 1.](figures/cv22a-crossing.svg)

- **Single-object tracking (SOT)** thường cho sẵn một box ở frame đầu, chẳng hạn người đeo ba lô. Ta theo đúng người đó.
- **Multi-object tracking (MOT)** theo nhiều vật cùng lúc. Người thứ ba đi vào thì phải có ID mới. Người ra khỏi cửa có thể thôi xuất hiện. Số track thay đổi theo thời gian.

Detection và tracking khác nhau ở mấy điểm sau.

| | Object detection | Object tracking |
|---|---|---|
| Câu hỏi | Đây là gì và nó ở đâu? | Vật cụ thể này đang đi đâu? |
| Input | Một ảnh tĩnh | Video, cần nhất quán theo thời gian |
| Output | Tập bounding box và class label | Bounding box nhất quán theo thời gian, kèm ID |

Một **track** lưu các ước lượng liên tiếp gắn cùng ID. Dãy vị trí theo thời gian là **trajectory**. Nhờ thế ta đo được quãng đường chạy của từng cầu thủ, biết xe nào đang tiến gần trong video lái xe, đếm lượt qua cửa hay gom các ảnh của cùng một người cho action recognition.

Khó nhất là lúc một người che người kia (**occlusion**). Detector có thể bỏ sót người phía sau (**missed detection**) hoặc nhận nhầm bóng phản chiếu là người (**false positive**). Hai người mặc giống nhau, đổi hướng đột ngột, ánh sáng thay đổi (light variation) hay camera chuyển động (camera movement) đều khiến việc ghép khó hơn.

Giả sử người đeo ba lô khuất sau cánh cửa rồi xuất hiện lại. Nếu tracker bỏ sót người ấy (**missing**), trajectory có thể bị đứt thành nhiều đoạn. Mỗi đoạn là một **fragment**. Khi nhìn thấy người ấy trở lại, tracker có thể nối đúng ID cũ hoặc gán một ID khác. Chỉ trường hợp đổi ID mới là **ID switch**. Phần MOT metrics sẽ chỉ cách đếm riêng từng lỗi.

Lịch sử của tracking có thể tóm tắt như sau (mức C). Trước 2010 là optical flow, feature tracker và các model xác suất như Kalman filter, particle filter ở bài [7](/learn/cv/7-homography-ransac-tracking). Trong thập niên 2010, deep learning đi vào SOT qua Siamese network, rồi tracking-by-detection chiếm ưu thế trong MOT với SORT, DeepSORT và các model JDE. Từ khoảng 2020 có các model end-to-end dùng Transformer như TrackFormer và MOTR, sau đó là hướng kết hợp với vision-language model như Grounding DINO.

## Ba cách phân loại (mức B)

| Tiêu chí | Hai lựa chọn |
|---|---|
| Initialization | Detection-based lấy box từ detector. Detection-free có thể bắt đầu bằng box người dùng vẽ. |
| Processing | Online ở frame 5 chỉ dùng tới frame 5. Offline có thể nhìn cả frame 6 để sửa kết quả ở frame 5. |
| Type of output | Deterministic cho cùng một kết quả mỗi lần chạy lại trên cùng video. Stochastic có bước ngẫu nhiên nên kết quả có thể khác nhau giữa các lần chạy, chẳng hạn particle filter lấy mẫu ngẫu nhiên ở bài [7](/learn/cv/7-homography-ransac-tracking). |

Ba tiêu chí độc lập với nhau. SORT là detection-based, online và deterministic. Kalman filter bên trong SORT có mô hình hóa uncertainty bằng Gaussian, nhưng các phép tính không có bước ngẫu nhiên nào, nên output vẫn là deterministic.

Ba tiêu chí trên theo cách phân loại của Luo và cộng sự trong “Multiple Object Tracking: A Literature Review” ở mục Đọc thêm. Với cảnh cửa hàng, ta chọn detection-based tracking để tracker có thể bắt đầu theo cả những người bước vào sau frame đầu.

# Tracking-by-detection

Tách bài toán làm hai. **Detector** tìm vật trong từng ảnh. **Data association** ghép các detection mới với track đã có. Chẳng hạn detector trả về box bên trái trước ở cả hai ảnh. Sau khi hai người đổi bên, detection đầu tiên phải ghép với track 2.

> [!def] Detection và tracklet
> Box mà detector trả về cho người đeo ba lô trong một frame là một **detection**. Ở frame kế tiếp, detector lại trả về một box cho người ấy. Khi ta ghép các detection của cùng một người qua vài frame liên tiếp, đoạn track ngắn thu được gọi là **tracklet**.

## Bốn bước của pipeline

![Bốn bước của tracking-by-detection. Hai bước đầu lấy thông tin từ ảnh, hai bước sau ghép detection với track.](figures/cv22n-pipeline.svg)

1. **Detection**. Chạy detector như YOLO hay SSD (one-stage), hoặc Faster R-CNN (two-stage, có bước đề xuất vùng, chậm hơn nhưng thường tốt hơn với vật nhỏ). Nếu không có box nào cho một người suốt video thì association không có gì để ghép cho người ấy. Người ta gọi điều này là garbage in, garbage out: tracker chỉ tốt bằng detector của nó.
2. **Feature extraction**. Lấy tâm và kích thước box, có thể lấy thêm feature mô tả diện mạo từ phần ảnh bên trong. Phía track dùng **motion model** để dự đoán vị trí hiện tại từ các vị trí cũ.
3. **Affinity**. So từng cặp track và detection. **Similarity** càng lớn càng giống. **Cost** hay distance càng nhỏ càng hợp. Ví dụ IoU $0.8$ cho cost $1-0.8=0.2$. Một similarity không nhất thiết là probability.
4. **Association**. Chọn các cặp sao cho mỗi track và mỗi detection được dùng nhiều nhất một lần trong frame. Sau đó sửa state của track đã ghép và xử lý phần còn dư.

Có hai lý do cần motion model. Một là thu hẹp vùng tìm kiếm: chỉ cần so mỗi track với các detection nằm gần vị trí dự đoán. Hai là làm mượt các box bị nhiễu của detector. Motion model phổ biến nhất là Kalman filter với hai pha. **Predict** ước lượng vị trí mới dựa trên velocity. **Update** (còn gọi là correction) sửa ước lượng đó bằng detection thực tế.

## Chọn cặp bằng cách nào

**Nearest neighbour** chọn detection gần nhất cho một track. Nếu hai track cùng thích một box thì thứ tự chọn có thể quyết định kết quả. **Hungarian algorithm** xét tổng cost của cả assignment trong frame. Global ở đây chỉ bao trùm các cặp trong bài toán đang giải. Tracker vẫn có thể chạy online.

Hai hướng khác (mức C) cũng xử lý được chỗ mơ hồ. Giả sử có hai cách ghép với probability $0.6$ và $0.4$. **Joint Probabilistic Data Association (JPDA)** cộng probability của các cách ghép hợp lệ có chứa từng cặp rồi dùng các trọng số đó để update. **Multiple Hypothesis Tracking (MHT)** có thể giữ cả hai lịch sử đến khi frame sau cho biết cách nào đáng tin hơn.

# SORT

**Simple Online and Realtime Tracking** (Bewley và cộng sự, 2016) chỉ cần box từ detector. Bản thân tracker không chạy thêm CNN, chỉ có Kalman filter và Hungarian algorithm. Mỗi frame được xử lý qua bốn bước: detection, prediction, association, correction. Ta đi qua từng bước với hai người ở đầu bài.

> [!tip] Tốc độ update của SORT
> Bewley và cộng sự đo được tốc độ update của tracker là 260 Hz. Khi đã có sẵn các box, SORT có thể chạy Kalman filter và giải assignment cho 260 frame mỗi giây trong phép đo này. Muốn biết cả pipeline xử lý được bao nhiêu FPS, ta còn phải tính thời gian detector tìm box ở từng frame.

## Kalman prediction trên box (mức A)

Người vừa đi sang phải 2 pixel mỗi frame thì box ở frame mới có lẽ cũng lệch phải khoảng 2 pixel. Vì vậy ta so detection với **prediction ở cùng thời điểm**. Mỗi track có một Kalman filter như bài [7](/learn/cv/7-homography-ransac-tracking). Để dự đoán cả box, SORT dùng bảy số.

$$
\mathbf x=[u,v,s,r,\dot u,\dot v,\dot s]^\top
$$

$(u,v)$ là tâm box. Với chiều rộng $w$ và chiều cao $h$, scale $s=wh$ là diện tích và aspect ratio $r=w/h$. Ba dấu chấm chỉ tốc độ thay đổi mỗi đơn vị thời gian. SORT giả sử $r$ không đổi trong bước predict. Detector chỉ đo bốn số đầu.

Với constant velocity và một bước dài một frame, cộng tốc độ vào từng giá trị tương ứng. Muốn vẽ lại box, nhân $s$ với $r$ được $w^2$, chia $s$ cho $r$ được $h^2$.

$$
(u^-,v^-,s^-,r^-)=(u+\dot u,v+\dot v,s+\dot s,r)
$$

$$
w^-=\sqrt{s^-r^-},\qquad h^-=\sqrt{s^-/r^-}
$$

> [!ex] Tính tay một bước predict
> Track 1 có state $(8,10,100,1,2,0,0)^\top$. Tâm mới là $(10,10)$, box vẫn rộng và cao $\sqrt{100}=10$. Gọi box dự đoán này là $P_1$. Track 2 đứng yên ở $(24,10)$, cho $P_2$ cũng cỡ $10\times10$.

## IoU cost matrix và correction

Detector trả về $D_1$ ở $(22,10)$ và $D_2$ ở $(12,10)$, cũng là hai hình vuông cạnh 10. Ta chưa biết ID của chúng. Nhắc lại bài [9](/learn/cv/9-object-detection), **Intersection over Union** lấy diện tích chung chia diện tích hợp.

$$
I_{ij}=\frac{|P_i\cap D_j|}{|P_i\cup D_j|},\qquad C_{ij}=1-I_{ij}
$$

![SORT dự đoán tâm 10 và 24. Hai detection có tâm 22 và 12 nên ghép chéo trong bảng.](figures/cv22b-iou.svg)

> [!ex] Tính tay cả bảng
> $P_1$ trải từ $x=5$ tới $15$, $D_2$ từ $7$ tới $17$. Phần chung rộng $15-7=8$, cao 10. IoU bằng $80/(100+100-80)=2/3$. $P_2,D_1$ cũng lệch 2 pixel. Hai cặp còn lại không giao nhau. Hàng là track, cột là detection.
>
> $I=\begin{bmatrix}0&2/3\\2/3&0\end{bmatrix}$, $C=\begin{bmatrix}1&1/3\\1/3&1\end{bmatrix}$.
>
> Ghép $1\to D_2$, $2\to D_1$ tốn $2/3$, ghép theo thứ tự trả về tốn $2$. Cả hai cặp đã chọn đều qua threshold $\mathrm{IoU}_{\min}=0.3$ của ví dụ.

**Correction** chỉ dùng measurement của detection vừa ghép. Kalman gain quyết định lấy bao nhiêu phần chênh lệch giữa measurement và prediction. Ví dụ nếu riêng tọa độ ngang có gain $0.75$ và các thành phần khác không góp vào, tâm sau update là $10+0.75(12-10)=11.5$. Kalman filter còn cập nhật uncertainty và có thể sửa cả velocity nhờ tương quan với vị trí.

## Hungarian assignment trên bảng 3 × 3 (mức A)

Nếu số cặp cố định là $n$ thì tổng cost bằng $n-\sum I_{ij}$ trên các cặp đã chọn. Giảm cost chính là tăng tổng IoU. Nhưng chọn ô rẻ nhất trước có thể đẩy track sau vào ô rất đắt.

> [!ex] Tính tay Hungarian algorithm
> Để thấy rõ từng bước, dùng bảng cost tổng quát với số nguyên, không phải IoU. Ba track A, B, C phải ghép đủ với ba detection 1, 2, 3. Mỗi hàng và mỗi cột phải chọn đúng một ô.
>
> $C=\begin{bmatrix}4&1&3\\2&0&5\\3&2&2\end{bmatrix}$.
>
> Greedy chọn B2 vì cost bằng 0, rồi C3 và A1. Tổng $0+2+4=6$. Ta có thể làm tốt hơn.

**Bước 1.** Trừ số nhỏ nhất của từng hàng, lần lượt $1,0,2$. Mọi phương án đều dùng đúng một ô trên mỗi hàng nên cùng giảm $3$. Làm tương tự với từng cột của bảng mới, trừ $1,0,0$. Thứ tự tốt xấu của các phương án vẫn giữ nguyên.

$$
\begin{bmatrix}3&0&2\\2&0&5\\1&0&0\end{bmatrix}
\longrightarrow
\begin{bmatrix}2&0&2\\1&0&5\\0&0&0\end{bmatrix}
$$

**Bước 2.** Tìm ba số 0 ở ba hàng và ba cột khác nhau. Chưa được vì A và B đều chỉ có số 0 ở cột 2. Dùng ít đường ngang dọc nhất để phủ hết số 0. Chỉ cần cột 2 và hàng C. Một đường không thể phủ cả A2 lẫn C1.

**Bước 3.** Số nhỏ nhất chưa bị phủ là $1$ ở B1. Trừ $1$ khỏi mọi ô chưa phủ, cộng $1$ vào ô bị phủ hai lần (C2), giữ nguyên ô bị phủ một lần. Cách làm này tương đương trừ $1$ ở cả hai hàng A, B rồi cộng $1$ ở cột 2. Mọi phương án lại cùng giảm $1$.

$$
\begin{bmatrix}1&0&1\\0&0&4\\0&1&0\end{bmatrix}
$$

![Hungarian algorithm từ bảng gốc tới hai đường phủ và ba số 0 độc lập.](figures/cv22c-hungarian.svg)

**Bước 4.** A chỉ còn A2 bằng 0. Cột 2 đã dùng nên B lấy B1, C lấy C3. Tổng trên bảng cuối bằng 0, thấp nhất có thể vì không có số âm. Trở lại **bảng gốc**, cost tối ưu là $1+2+2=5$. Nếu chưa đủ số 0 độc lập, lặp bước phủ và điều chỉnh.

Có hai cách kiểm tra nhanh. Tổng các lượng đã trừ ở ba lần là $3+1+1=5$, đúng bằng cost tối ưu. Ngoài ra bảng $3\times3$ chỉ có $3!=6$ phương án, liệt kê hết được $6,11,5,9,7,6$ và số nhỏ nhất là 5. Với $n$ track thì có $n!$ phương án nên không liệt kê nổi, còn Hungarian algorithm chỉ cần số phép tính cỡ $n^3$.

## Track birth và death (mức B)

Thực tế có thể có ba track nhưng chỉ hai detection. Giải assignment hình chữ nhật sẽ còn dư ít nhất một track. Ngay khi số lượng bằng nhau, một cặp được đề xuất vẫn có thể có IoU quá nhỏ. Trong cách làm của SORT, loại các cặp dưới $\mathrm{IoU}_{\min}$ sau assignment và đưa cả hai đầu về nhóm unmatched.

- **Matched track** giữ ID, update bằng detection và đặt số lần miss liên tiếp về 0.
- **Unmatched detection** khởi tạo track mới, velocity ban đầu bằng 0 với uncertainty lớn vì một ảnh chưa cho biết tốc độ. Có thể chờ nhiều lần thấy liên tiếp mới báo track để tránh false positive.
- **Unmatched track** chỉ predict. Giữ quá lâu thì prediction dễ trôi sang người khác. Xóa quá sớm thì người vừa bị che đã phải nhận ID mới.

Paper SORT đặt $\mathrm{IoU}_{\min}=0.3$ và $T_{\mathrm{Lost}}=1$, tức bỏ track gần như ngay khi mất detection. Paper giải thích rằng model constant velocity dự đoán kém khi không được correction, và việc tìm lại vật sau thời gian dài nằm ngoài mục tiêu của SORT. Hệ quả là một người bị che vài frame sẽ quay lại với ID mới. DeepSORT nhắm vào đúng điểm yếu này.

> [!ex] Tính tay với một luật xóa cụ thể
> Cho phép một miss, xóa khi số miss liên tiếp **lớn hơn** 1. Track đã ổn định có dãy hit, miss, hit, miss, miss. Bộ đếm lần lượt là $0,1,0,1,2$. Track giữ được ID ở frame 3 và bị xóa ở frame 5. Giữ track trong bộ nhớ không bắt buộc phải xuất box khi bị che.

# DeepSORT

Lúc hai người đi sát nhau, cả hai box mới có thể chồng lên cả hai prediction. Một chiếc ba lô lúc này đáng giá hơn vài pixel. **DeepSORT** (Wojke và cộng sự, 2017) thêm appearance vào association. Trong thí nghiệm của paper, số lần đổi ID giảm 45% so với SORT. Mức giảm phụ thuộc dữ liệu.

## Appearance embedding và cosine distance (mức A)

Cắt ảnh theo từng detection. Một CNN như ở bài [8](/learn/cv/8-neural-networks-cnn), học cho **re-identification (Re-ID)**, biến mỗi crop thành một vector gọi là **embedding**. Khi train, ta muốn các ảnh của cùng người dù khác góc nhìn vẫn có vector gần nhau. Model gốc cho 128 thành phần rồi chuẩn hóa để độ dài bằng 1.

Một người nhìn từ trước khác hẳn nhìn từ sau. Vì vậy mỗi track $i$ giữ một **gallery** $\mathcal R_i$ gồm tối đa 100 descriptor gần nhất theo paper. Với unit vector, dot product là cosine của góc giữa hai vector. Tìm ảnh cũ giống detection $j$ nhất bằng cách lấy cosine distance nhỏ nhất.

$$
d^{(2)}(i,j)=\min_{\mathbf r\in\mathcal R_i}
(1-\mathbf r_j^\top\mathbf r)
$$

> [!ex] Tính tay với hai chiều
> Gallery có $(1,0)$ và $(0,1)$. Detection có $\mathbf r_j=(0.6,0.8)$, độ dài $\sqrt{0.36+0.64}=1$. Hai distance là $1-0.6=0.4$ và $1-0.8=0.2$. Lấy $0.2$. Với threshold $0.25$, appearance cho phép xét cặp này.

## Mahalanobis gating (mức A)

Hai người có thể đeo ba lô giống nhau ở hai đầu ảnh. Trước khi chấp nhận một cặp, kiểm tra người đó có thể đi tới vị trí kia trong khoảng thời gian vừa qua hay không. **Gate** là điều kiện loại cặp không hợp lý.

> [!warn] State của DeepSORT khác SORT
> DeepSORT giữ lại các bước của SORT. Tuy vậy, trong paper DeepSORT, measurement là $(u,v,\gamma,h)$, với $\gamma=w/h$. State có thêm velocity của **cả bốn** số, thành 8 chiều. SORT dùng $(u,v,s,r)$ và ba velocity, thành 7 chiều.

Một sai lệch 4 pixel theo chiều ngang có thể bình thường nếu dự đoán ngang chưa chắc. Cũng 4 pixel theo chiều dọc lại rất lạ nếu dự đoán dọc rất chắc. Ta chia sai lệch theo mỗi hướng cho độ lệch chuẩn tương ứng rồi bình phương và cộng. Khi các thành phần có tương quan, dùng cả covariance matrix.

Gọi $\mathbf y_i$ là prediction chiếu xuống measurement space, $\mathbf d_j$ là measurement mới. Covariance của chênh lệch là $S_i=HP_i^-H^\top+R$ với $H$ lấy bốn thành phần đo được, $P_i^-$ là predicted covariance và $R$ là measurement noise covariance. **Squared Mahalanobis distance** là

$$
d^{(1)}(i,j)=(\mathbf d_j-\mathbf y_i)^\top
S_i^{-1}(\mathbf d_j-\mathbf y_i).
$$

Nếu sai lệch theo đúng Gaussian của model, tổng bình phương sau chuẩn hóa có phân phối $\chi^2$ với 4 degrees of freedom. Mốc 95% là $9.4877$. Ta so trực tiếp $d^{(1)}$ với số này, không lấy căn.

![Cắt gate tại γ và h cố định. Sai lệch (4, 2) lọt vào ellipse, (6, 1) nằm ngoài.](figures/cv22d-gate.svg)

> [!ex] Tính tay hai cặp
> Cho $S_i=\operatorname{diag}(4,1,0.01,9)$. Hai thành phần cuối của sai lệch đều bằng 0. Sai lệch $(4,2,0,0)$ cho $4^2/4+2^2/1=8$, qua gate. Với $(6,1,0,0)$ ta được $6^2/4+1^2/1=10$, lớn hơn $9.4877$. Cặp này bị loại trước khi xét appearance, dù cosine distance có bằng 0.

## Matching cascade và track management (mức B)

Trong paper, chỉ số trên 1 chỉ motion, còn 2 chỉ appearance. Một cặp phải qua cả hai gate mới hợp lệ trong cascade. Để xếp hạng các cặp, paper cho phép trộn hai cost.

$$
c_{ij}=\lambda d^{(1)}(i,j)+(1-\lambda)d^{(2)}(i,j)
$$

Với $\lambda=0$ như trong thí nghiệm của paper, cặp qua gate ở ví dụ trên có cost $0.2$ nếu dùng gallery vừa tính. Motion vẫn có quyền loại cặp.

> [!key] Gate và matching cascade
> Motion gate và appearance gate cho biết **một cặp** track và detection có đủ điều kiện để ghép hay không. Khi hai track cùng qua cả hai gate với một detection, ta vẫn phải chọn track nào nhận box đó. **Matching cascade** quy định nhóm track nào được xét trước.

Track lâu chưa thấy có uncertainty lớn. Cùng sai lệch 4 pixel, variance 1 cho số hạng $16$, variance 4 chỉ cho $4$. Track cũ có thể dễ qua gate quá mức. DeepSORT ưu tiên track vừa thấy.

1. Sau predict, nhóm các **confirmed track** theo số frame kể từ lần update thành công cuối. Nhóm 1 vừa thấy ở frame trước.
2. Chạy Hungarian cho nhóm 1 với các detection hợp lệ. Bỏ các detection đã ghép khỏi danh sách. Lặp với nhóm 2, 3 cho tới giới hạn tuổi.
3. Cuối cùng thử IoU matching với detection còn lại cho track chưa confirmed và confirmed track nhóm 1 chưa ghép được.

![Cascade cho track mới thấy chọn trước. Track cũ chỉ còn D2 để xét.](figures/cv22e-cascade.svg)

> [!ex] Tính tay hai lượt
> Track A ở nhóm 1 có cost $(0.10,0.20)$ với $(D_1,D_2)$. Track B ở nhóm 3 có $(0.05,0.18)$. Mọi cặp đều qua gate. A lấy $D_1$ trước, B lấy $D_2$, tổng $0.28$. Giải chung sẽ chọn A2 và B1 với $0.25$. Cascade chấp nhận chênh lệch đó để ưu tiên A.

DeepSORT dùng ba trạng thái để quản lý vòng đời của một track. Track mới tạo là **tentative**. Nếu ghép được liên tiếp trong 3 frame đầu, tính cả frame tạo track, nó chuyển sang **confirmed**. Chỉ cần một miss trong lúc còn tentative là track chuyển sang **deleted**. Với confirmed track, mỗi lần ghép thành công đưa bộ đếm miss liên tiếp về 0. Track chỉ chuyển sang deleted khi số frame kể từ lần ghép cuối vượt quá $A_{\max}=30$.

![Ba trạng thái của một track trong DeepSORT và điều kiện chuyển giữa chúng.](figures/cv22m-lifecycle.svg)

> [!ex] Đọc một dãy hit và miss
> Yêu cầu ba hit liên tiếp tính cả lúc tạo. Dãy hit, hit, hit đưa track sang confirmed ở frame thứ ba. Dãy hit, miss làm track bị xóa khi còn tentative. Một confirmed track bị che 10 frame rồi được ghép lại vẫn giữ ID, vì $10<30$. SORT với $T_{\mathrm{Lost}}=1$ đã bỏ track này từ lâu.

# Joint Detection and Embedding với FairMOT (mức B)

Nếu một frame có 20 người, pipeline tách riêng như DeepSORT phải chạy detector, rồi chạy thêm Re-ID network trên 20 crop. Cách này có mấy hạn chế. Cùng một ảnh bị tính hai lần. Re-ID network được train riêng nên feature không tối ưu cho ngữ cảnh detection. Cảnh càng đông thì càng khó đạt real-time.

**Joint Detection and Embedding (JDE)** dùng một network cho ra cả bounding box lẫn appearance embedding từ chung một feature map. Hai nhánh học cùng nhau end-to-end. Với 20 người ở trên, ta đọc embedding ngay trên feature map dùng cho detection, bỏ được bước chạy Re-ID network riêng trên 20 crop. Wang và cộng sự (2020) dùng cách này trong model JDE với một detector dùng anchor box. Mức tăng tốc phụ thuộc vào số người trong ảnh và chi phí xử lý từng crop. Để kiểm tra một ước tính như “nhanh hơn 1.5 tới 2 lần”, hãy đo thời gian xử lý cùng một video trên cùng phần cứng, rồi chia thời gian của pipeline tách riêng cho thời gian của JDE.

Hai việc học cùng nhau nhưng đòi hỏi khác nhau. Detector muốn mọi người đều cho ra đáp án “person”. Re-ID lại cần feature khác nhau cho từng người. Theo paper FairMOT, các model joint trước đó coi Re-ID là việc phụ nên identity kém chính xác. Chữ “fair” trong **FairMOT** (Zhang và cộng sự, 2021) nói về việc đối xử công bằng với hai việc này.

FairMOT cho hai nhánh ngang hàng cùng đọc một feature map có stride 4, tức mỗi ô của feature map ứng với $4\times4$ pixel của ảnh. Nhánh detection tìm đỉnh trên **heatmap** (mỗi ô cho biết có khả năng là tâm vật đến đâu), dự đoán cả phần lẻ của tâm và kích thước box. Nhánh Re-ID cho embedding ở từng ô. Đọc embedding ngay tại ô chứa tâm. Cách chọn tâm trực tiếp này gọi là **anchor-free**. Một ô ở tâm chỉ thuộc về một người, nên embedding đọc tại đó không bị lẫn giữa nhiều anchor box chồng nhau. Paper báo tốc độ khoảng 30 FPS. Network chỉ cho box và embedding trong từng frame. Ta vẫn cần association qua thời gian, với Kalman filter và Hungarian algorithm như các phần trước.

![Cùng một ô trên feature map cho tâm, offset, kích thước box và embedding qua hai nhánh.](figures/cv22f-fairmot.svg)

> [!ex] Tính tay vị trí đọc feature
> Tâm box trên ảnh là $(43,26)$ pixel. Chia cho 4 được $(10.75,6.5)$. Lấy phần nguyên bên dưới được ô $(10,6)$ tính từ 0, offset $(0.75,0.5)$. Kiểm tra lại $4(10+0.75,6+0.5)=(43,26)$.

> [!key] Ba head của nhánh detection
> Trong FairMOT, heatmap cho ta ô chứa tâm. Box offset cho biết từ góc ô đó phải đi thêm bao xa theo chiều ngang và chiều dọc để tới đúng tâm. Ta đã dùng cả hai khi tìm lại tâm ở trên. Để vẽ được box còn cần head thứ ba, box size, cho **width và height của box 2D** trên ảnh.

# ByteTrack (mức A)

Người đeo ba lô đi sau một cột nhà. Detector vẫn thấy vai áo nhưng score giảm từ $0.92$ xuống $0.34$. Nếu bỏ mọi box dưới $0.6$ thì tracker mất luôn manh mối này. Nếu mở track cho mọi box yếu thì cả bóng phản chiếu cũng có thể nhận ID.

**ByteTrack** (Zhang và cộng sự, 2022) dùng detector YOLOX và thuật toán association **BYTE**. Điểm mấu chốt là một box yếu có thể đủ bằng chứng để **tiếp tục** một track đã biết. Để **bắt đầu** một track mới ta đòi hỏi nhiều hơn. BYTE chỉ là một cách association, không cần train thêm model nào và gắn được vào nhiều detector, nhiều tracker khác.

1. Predict các track bằng Kalman filter. Tách detection theo confidence score. Ghép nhóm high trước với track bằng IoU hoặc có thêm Re-ID tùy cấu hình.
2. Dùng IoU ghép các track còn đủ điều kiện nhưng chưa khớp ở lượt đầu với nhóm low. Crop bị che thường cho appearance kém tin cậy.
3. Bỏ detection low còn dư. Detection high còn dư đủ tin cậy có thể khởi tạo track. Track vẫn chưa ghép được có thể được giữ tạm trong nhóm lost để tìm lại trước khi xóa.

![Lượt đầu A lấy H. Lượt hai B lấy L nhờ IoU 0.70. Box X còn dư bị bỏ.](figures/cv22g-byte.svg)

> [!ex] Tính tay hai lượt BYTE
> Ví dụ này dùng high từ $0.6$, low từ $0.1$ đến dưới $0.6$, IoU tối thiểu $0.5$ ở cả hai lượt. Đây là các threshold cho bài tính.
>
> H có score $0.92$, IoU với A và B lần lượt là $0.80,0.10$. A lấy H. B còn lại so với L (score $0.34$) và X (score $0.22$). IoU lần lượt là $0.70,0.05$. B lấy L, X bị bỏ. Nếu chỉ giữ nhóm high, B sẽ bị miss.

> [!warn] Ký hiệu khác nhau
> Trong Algorithm 1 của Zhang và cộng sự, BYTE dùng một threshold $\tau$ để chia detection thành hai nhóm. Score trên $\tau$ thuộc nhóm high, còn lại thuộc nhóm low. Paper dùng mặc định $\tau=0.6$ và giữ track lost trong 30 frame. Code chính thức còn lọc background trước khi ghép lượt hai. Chỉ những score lớn hơn $0.1$ và nhỏ hơn threshold của nhóm high mới vào lượt này. Khi tính tay, cần chú ý cả cách xử lý score đúng bằng threshold.

Nếu bỏ sót B sau cột nhà rồi tìm lại được B, ta có một **fragmentation** vì track bị gián đoạn. Nếu B trở lại với ID cũ thì số **ID switch** vẫn bằng 0. Phần MOT metrics sẽ đếm hai lỗi này trên cùng một video.

> [!key] Hai cách chia lượt
> DeepSORT chia **track** theo thời gian từ lần thấy cuối. BYTE chia **detection** theo score. Nếu người bị che hoàn toàn và detector không trả box, lượt hai cũng không có gì để ghép.

# SMILEtrack và các hướng mới (mức C)

**SMILEtrack** (Wang và cộng sự, 2022) xây trên ByteTrack và thêm appearance feature học được. Model học cách so hai crop. Trong **Similarity Learning Module (SLM)**, hai nhánh Siamese dùng chung trọng số. **Patch Self-Attention (PSA)** cho phép các mảnh ảnh dùng thông tin của nhau, chẳng hạn phần quai ba lô còn thấy khi lưng bị che. **Similarity Matching Cascade (SMC)** dùng cả appearance và IoU trong hai lượt high và low.

> [!ex] Kết hợp IoU và appearance
> Cách kết hợp đơn giản nhất là cộng hai similarity. Với một track và hai ứng viên, tổng IoU và appearance similarity lần lượt là $0.70+0.10=0.80$ và $0.45+0.80=1.25$. Ứng viên thứ hai thắng dù IoU nhỏ hơn. Tổng có thể lớn hơn 1 nên nó không phải probability.

> [!key] Matching và GATE trong SMILEtrack
> Trong cả hai lượt của SMC, tracker kết hợp IoU với Re-ID để chọn detection nào nối vào một track đã có. Sau lượt đầu, có thể còn một detection thuộc nhóm high mà không track nào nhận. Đó có thể là một người vừa bước vào cửa hàng. Theo [paper SMILEtrack](https://arxiv.org/abs/2211.08824), **GATE** kiểm tra score của chính detection này. Nếu score vượt threshold để tạo track, tracker mở một tracklet mới. Detection nhóm low còn dư sau lượt hai không được dùng để mở track.

Có thể xếp các tracker kiểu tracking-by-detection thành từng nhóm (mức C). Nhóm joint-detection-embedding có JDE và FairMOT. Nhóm heuristic-based có ByteTrack và BoT-SORT. Nhóm motion-based có OC-SORT. Nhóm affinity learning có SMILEtrack và StrongSORT. Nhóm offline có SUSHI. Các nhóm có thể giao nhau. Chẳng hạn, SMILEtrack học cách so hai crop nhưng vẫn chia detection thành hai nhóm theo score như ByteTrack.

Các hướng mới dùng Transformer thay đổi nơi lưu thông tin về người đang theo. **Query** ở đây là vector mà Transformer dùng để tìm thông tin liên quan trong ảnh.

| Model | Ý chính |
|---|---|
| [TrackFormer](https://arxiv.org/abs/2101.02702) | Object query tìm vật mới. Track query mang thông tin của vật đã thấy sang frame sau. |
| [MOTR](https://arxiv.org/abs/2105.03247) | Học cập nhật track query qua nhiều frame. Ví dụ query của người 1 tiếp tục được train theo người 1 khi đổi bên. |
| [MeMOT](https://arxiv.org/abs/2203.16761) | Lưu feature theo thời gian trong memory để dùng lại cả thông tin gần và xa. |
| [Grounding DINO](https://arxiv.org/abs/2303.05499) | Open-set detector nhận mô tả như “person with a backpack”. Muốn giữ ID qua video vẫn cần tracking. |

# Dataset và SOT metrics

Với SOT, **GOT-10k** có hơn 10,000 video với hơn 560 class vật chuyển động. **LaSOT** có video dài, trung bình khoảng 2,500 frame, để thử khả năng tìm lại vật sau khi nó biến mất. **VOT** là chuỗi challenge hằng năm, dataset và protocol đổi theo từng năm. Với MOT, **MOTChallenge** (MOT17, MOT20) tập trung vào người đi bộ, **BDD100K** có cảnh lái xe với nhiều class và **DanceTrack** có người nhảy thường xuyên đổi vị trí.

> [!ex] Hai người đổi chỗ trong DanceTrack
> [DanceTrack](https://arxiv.org/abs/2111.14690) chọn những nhóm người có **uniform appearance** và **diverse motion**. Hình dung hai người mặc trang phục giống nhau, đi ngang qua nhau rồi cùng quay người. Màu áo gần như không giúp ta phân biệt hai người. Nếu cứ kéo dài đường đi theo constant velocity, ta lại dự đoán sai vị trí ngay lúc họ đổi hướng.

## Precision plot và success plot (mức A)

**Ground truth (GT)** là đáp án do người gán nhãn cung cấp. Với một mục tiêu luôn hiện rõ, so box tracker báo với box GT trong từng frame. **Centre location error** đo khoảng cách Euclidean giữa hai tâm, bằng $\sqrt{(\Delta u)^2+(\Delta v)^2}$. Hai box cùng tâm nhưng khác cỡ vẫn có error bằng 0, nên ta đo thêm IoU.

- **Precision plot** vẽ tỉ lệ frame có error không quá $d$ pixel theo $d$. Khi cần báo một con số, người ta thường lấy giá trị tại $d=20$ pixel.
- **Success plot** vẽ tỉ lệ frame có IoU lớn hơn $t$ theo $t$ từ 0 tới 1. **AUC** là diện tích dưới đường này.

![Ba box lệch ngang 0, 2 và 6 pixel cho precision plot đi lên và success plot đi xuống.](figures/cv22h-sot.svg)

> [!ex] Tính tay ba frame
> Mỗi box rộng và cao 10. Chỉ lệch ngang $0,2,6$ pixel nên precision tại $d=3$ là $2/3$. Ba IoU là $1$, $80/120=2/3$, $40/160=1/4$. Tại $t=0.5$ có hai frame thành công, tại $0.75$ chỉ còn một.
>
> Mỗi frame đóng góp chiều cao $1/3$ từ 0 tới IoU của nó. Cộng diện tích ba hình chữ nhật cho AUC liên tục $(1+2/3+1/4)/3=23/36\approx0.639$. Nếu lấy mẫu một số threshold hữu hạn, kết quả có thể hơi khác.
>
> Số $23/36$ chính là trung bình của ba IoU. Điều này luôn đúng: diện tích dưới success plot bằng IoU trung bình trên các frame. Vì vậy có thể nói AUC lấy trung bình trên mọi threshold.

# MOT metrics (mức A)

Khi chạy tracker ta ghép prediction của track với detection mới. Khi **chấm điểm** ta ghép **box GT với box tracker xuất ra**. Box mà tracker chỉ giữ trong bộ nhớ không có trong bài chấm.

## Đếm từng frame

Ví dụ chỉ có một class, không có vùng bỏ qua. Lấy IoU ít nhất $0.5$. Trong mỗi frame, ghép một-một. **TP** (true positive) là một cặp khớp, **FN** (false negative) là một box GT còn dư, **FP** (false positive) là một box dự đoán còn dư. Hai box cùng bám một người thì nhiều nhất một box được TP.

**IDSW** (identity switch) xảy ra khi một GT đã từng khớp lại khớp với ID khác. Theo cách đếm CLEAR của TrackEval, so với lần khớp gần nhất, kể cả sau khoảng trống. Lần đầu nhận ID không bị tính. CLEAR ưu tiên giữ cặp từ frame trước nếu còn hợp lệ. Trong các ví dụ, mỗi box chỉ có tối đa một đối tác có IoU khác 0 nên không có tranh chấp.

![Bốn frame cho hai người. B bị miss ở frame 2. A đổi từ ID 1 sang 3 ở frame 3, khi đó còn có một box thừa ID 9.](figures/cv22i-sequence.svg)

Trong bảng, $1\ (0.90)$ nghĩa là ID 1 khớp với GT ở cột đó, IoU bằng $0.90$. Box 9 không chạm GT nào.

| Frame | A | B | Box dư | TP | FN | FP | IDSW |
|---|---|---|---|---|---|---|---|
| 1 | 1 (0.90) | 2 (0.80) | | 2 | 0 | 0 | 0 |
| 2 | 1 (0.70) | ∅ | | 1 | 1 | 0 | 0 |
| 3 | 3 (0.80) | 2 (0.90) | 9 | 2 | 0 | 1 | 1 |
| 4 | 3 (0.60) | 2 (0.90) | | 2 | 0 | 0 | 0 |
| Tổng | | | | 7 | 1 | 1 | 1 |

B quay lại với ID 2 nên không có switch. A nhận 3 ở frame 3. Sang frame 4 vẫn là 3 nên cả video chỉ có một switch. Việc B bị mất rồi tìm lại là một **fragmentation** (một lần gián đoạn từ matched sang unmatched rồi matched lại), có thể xảy ra ngay cả khi ID không đổi.

> [!key] Đếm số lượt GT
> Mỗi box GT trong một frame đóng góp một lượt vào **gtDet**, kể cả khi tracker bỏ sót box đó. Hai người cùng có mặt trong bốn frame cho $\mathrm{gtDet}=2\cdot4=8$. Mỗi box GT hoặc đã khớp hoặc còn dư, nên ta kiểm tra được bằng $TP+FN=7+1=8$. Số box tracker báo là $TP+FP=8$ cũng bằng 8 vì ở đây một box thừa vừa bù cho một box thiếu.

## MOTA và MOTP

Muốn biết trung bình mỗi lượt GT gánh bao nhiêu lỗi, cộng số lần miss, box thừa và switch rồi chia cho gtDet. Lấy 1 trừ tỉ lệ đó để điểm cao là tốt. Đó là **Multi-Object Tracking Accuracy (MOTA)**.

$$
\mathrm{MOTA}=1-\frac{FN+FP+IDSW}{\mathrm{gtDet}}
$$

Trong số các box đã khớp, ta còn muốn biết chúng bám sát GT đến đâu. **Multi-Object Tracking Precision (MOTP)** theo cách viết của TrackEval lấy trung bình similarity $S_m$ của các cặp khớp. Với box ta dùng IoU.

$$
\mathrm{MOTP}=\frac{\sum_{m=1}^{TP} S_m}{TP}
$$

> [!ex] Tính tay trên bốn frame
> $\mathrm{MOTA}=1-(1+1+1)/8=5/8=62.5\%$. Số FP có thể lớn tùy ý nên MOTA có thể âm. Mức cao nhất là 1 khi không có lỗi.
>
> Cộng IoU từng frame được $1.70,0.70,1.70,1.50$. Chia tổng cho số cặp khớp được $\mathrm{MOTP}=5.60/7=0.80$. Frame 2 chỉ góp một cặp.

> [!warn] Ký hiệu khác nhau
> TrackEval lấy trung bình similarity trên các cặp khớp, nên MOTP càng lớn càng tốt. Trong paper CLEAR MOT gốc, Bernardin và Stiefelhagen lấy trung bình distance, nên MOTP càng nhỏ càng tốt. Nếu dùng distance $1-\mathrm{IoU}$ cho chính các cặp vừa tính, ta được $1-0.80=0.20$. Trước khi so hai kết quả MOTP, hãy kiểm tra đại lượng được lấy trung bình. Khi không có TP, trung bình này không xác định về mặt toán học.

## IDF1, một assignment cho cả video

Đổi ID đúng một lần có thể làm nửa video phải mang ID khác. MOTA chỉ trừ một lỗi switch. **Identity F1 (IDF1)** hỏi có bao nhiêu lượt đúng nếu ta phải chọn **một** cách đối chiếu ID dùng suốt video. Tên ID tùy ý. A hoàn toàn có thể đi với số 3.

Lập bảng $N_{gp}$ đếm số frame mà box GT mang ID $g$ và box dự đoán mang ID $p$ cùng có mặt và đạt IoU yêu cầu. Đếm **mọi cặp đủ điều kiện** trước khi chọn mapping. Nếu có nhiều cặp tranh nhau, không thể lấy thẳng danh sách TP của CLEAR để lập bảng này.

![IDF1 giữ một cột cho mỗi hàng. A ghép với 1 hoặc 3 đều được hai lượt, B ghép với 2 được ba lượt.](figures/cv22j-identity.svg)

Chọn các cặp ID một-một sao cho tổng ô chọn lớn nhất, cho phép ID không ghép (hoặc thêm hàng, cột giả có số đếm 0). Tổng đó là **IDTP**. Số lượt GT còn lại là **IDFN**, số lượt tracker còn lại là **IDFP**. Đây là cách tính F1 với các số đếm theo identity.

$$
\mathrm{IDF1}=\frac{2\,IDTP}{2\,IDTP+IDFP+IDFN}
$$

Cũng có thể viết công thức này sau khi chia cả tử và mẫu cho 2.

$$
\mathrm{IDF1}=\frac{IDTP}{IDTP+0.5\,IDFN+0.5\,IDFP}
$$

IDF1 là harmonic mean của ID precision và ID recall, với $IDP=IDTP/(IDTP+IDFP)$ và $IDR=IDTP/(IDTP+IDFN)$.

> [!ex] Tính tay IDF1
> A ghép với 1 được 2 lượt, với 3 cũng được 2. Chọn A với 1 và B với 2. Không thể vượt $2+3=5$ vì đó đã là tổng hai số lớn nhất từng hàng.
>
> $IDTP=5$. Hai lượt A mang ID 3 và một lượt B bị miss cho $IDFN=8-5=3$. Hai box ID 3 và box 9 cho $IDFP=8-5=3$. Vậy $\mathrm{IDF1}=10/(10+3+3)=0.625$. Theo dạng chia cho 2, $5/(5+1.5+1.5)=0.625$.

Ở đây IDF1 tình cờ bằng MOTA. Nếu A mang ID 1 trong ba frame đầu và chỉ đổi sang 3 ở frame cuối, mọi IoU giữ nguyên, MOTA vẫn là $5/8$ nhưng $IDTP=3+3=6$ và IDF1 tăng lên $12/16=0.75$.

## HOTA, đo cả detection và association

**Higher Order Tracking Accuracy (HOTA)** xét hai việc ở một IoU threshold $\alpha$. Đầu tiên, trong tất cả các lượt đúng, thừa hoặc thiếu, bao nhiêu lượt đúng? Tỉ lệ này gọi là **Detection Accuracy**.

$$
\mathrm{DetA}_\alpha=\frac{TP}{TP+FP+FN}
$$

Tiếp theo, chọn một TP, chẳng hạn B với 2 ở frame 1. Xem suốt video có bao nhiêu lượt **hai ID này khớp nhau** so với tất cả các lượt có liên quan đến một trong hai. Đây là cách tính giống IoU, nhưng đếm theo trajectory.

Gọi TP đang xét là $c$. Giả sử $c$ ghép GT $g$ với tracker ID $p$. Đếm trên cả video ba loại lượt.

- **TPA** (true positive association): các TP mà $g$ khớp với đúng $p$, kể cả $c$.
- **FNA** (false negative association): các box của $g$ không khớp với $p$. Gồm lượt $g$ bị miss và lượt $g$ khớp với ID khác.
- **FPA** (false positive association): các box của $p$ không khớp với $g$. Gồm box dư của $p$ và lượt $p$ khớp với người khác.

$$
A(c)=\frac{|TPA(c)|}{|TPA(c)|+|FNA(c)|+|FPA(c)|}
$$

Mọi TP của cùng một cặp $(g,p)$ có chung một điểm, nên chỉ cần tính một lần cho mỗi cặp. Gọi $G_g$ là số box của GT $g$, $P_p$ là số box của tracker ID $p$, $m_{gp}$ là số TP giữa hai ID ở mức $\alpha$. Khi đó $|TPA|=m_{gp}$, $|FNA|=G_g-m_{gp}$ và $|FPA|=P_p-m_{gp}$. Một lượt đã khớp nằm trong cả $G_g$ lẫn $P_p$ nên phải trừ đi một lần.

$$
A(g,p)=\frac{m_{gp}}{G_g+P_p-m_{gp}}
$$

![Với A và 1 có hai TPA và hai FNA. Với B và 2 có ba TPA và một FNA. Mỗi TP đóng góp một lần.](figures/cv22k-assa.svg)

Lấy trung bình $A(c)$ trên **từng TP** để được **Association Accuracy**. Đây là dạng thứ nhất trong công thức dưới. Một cặp ID khớp ba lần có ba TP nên được tính ba lần, vì thế dạng thứ hai nhân $A(g,p)$ với $m_{gp}$.

$$
\mathrm{AssA}_\alpha=\frac{1}{|TP|}\sum_{c\in TP}A(c)
=\frac{\sum_{g,p}m_{gp}\,A(g,p)}{|TP|}
$$

Cuối cùng lấy geometric mean của hai điểm. Khác với trung bình cộng, geometric mean bị kéo xuống mạnh khi một trong hai mặt yếu. Tracker tìm đủ người nhưng đổi ID liên tục, hoặc giữ ID tốt nhưng bỏ sót nhiều, đều không thể có HOTA cao.

$$
\mathrm{HOTA}_\alpha=\sqrt{\mathrm{DetA}_\alpha\cdot\mathrm{AssA}_\alpha}
$$

> [!ex] Tính tay tại α = 0.5
> $\mathrm{DetA}=7/(7+1+1)=7/9$.
>
> A với 1 có $A(A,1)=2/(4+2-2)=1/2$. A với 3 cũng được $1/2$. B với 2 được $3/(4+3-3)=3/4$. Box 9 làm tăng FP, không tạo TP để góp vào AssA.
>
> $\mathrm{AssA}=(2\cdot1/2+2\cdot1/2+3\cdot3/4)/7=17/28$.
>
> $\mathrm{HOTA}_{0.5}=\sqrt{(7/9)(17/28)}=\sqrt{17}/6\approx0.687$.

Khi nhân DetA với AssA, số $|TP|$ ở tử của DetA triệt tiêu với mẫu của AssA. Paper HOTA viết thẳng dạng gộp này.

$$
\mathrm{HOTA}_\alpha=\sqrt{\frac{\sum_{c\in TP}A(c)}{|TP|+|FN|+|FP|}}
$$

Trong ví dụ, tổng các $A(c)$ là $1+1+2.25=4.25$ và mẫu là 9, cho lại $\sqrt{4.25/9}\approx0.687$.

Giờ so ba metric trên cùng một thay đổi. Giả sử A giữ ID 1 trong ba frame đầu và chỉ đổi sang 3 ở frame cuối, mọi thứ khác giữ nguyên. Khi đó $A(A,1)=3/(4+3-3)=3/4$ và $A(A,3)=1/(4+1-1)=1/4$. AssA bằng $(3\cdot3/4+1/4+3\cdot3/4)/7=19/28$. HOTA tại $0.5$ bằng $\sqrt{(7/9)(19/28)}=\sqrt{19}/6\approx0.726$.

| Output của tracker | MOTA | IDF1 | HOTA tại 0.5 |
|---|---|---|---|
| A đổi ID ở frame 3 | 0.625 | 0.625 | 0.687 |
| A đổi ID ở frame 4 | 0.625 | 0.750 | 0.726 |

Trong hai trường hợp trên, số miss, box thừa và switch đều như nhau nên MOTA giữ nguyên. IDF1 và HOTA đều tăng khi A giữ ID lâu hơn. Riêng với HOTA, ta còn biết điểm tăng ở đâu. Số box khớp không đổi nên DetA giữ nguyên. Cặp A và 1 khớp thêm một frame nên AssA tăng. DetA đo chất lượng detection, yếu tố cũng ảnh hưởng đến MOTA. AssA và IDF1 cùng đo mức độ nhất quán của ID nhưng dùng hai cách đếm khác nhau.

> [!key] Từ một IoU threshold tới HOTA của video
> Mỗi dòng trong bảng trên chỉ cho điểm HOTA tại **một** $\alpha$. Để tính HOTA của video, Luiten và cộng sự lấy trung bình 19 điểm từ $0.05$ tới $0.95$ cách nhau $0.05$. Khi nhiều box cùng đủ điều kiện ghép, HOTA dùng độ khớp của từng cặp ID trên cả video để hỗ trợ assignment trong từng frame. Một ID vẫn có thể khớp với các ID khác nhau qua các frame, trong khi IDF1 giữ một mapping cố định. Mục “Đi sâu hơn” sẽ tính cả 19 điểm cho video bốn frame.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> Two people A and B are present in all three frames. In frame order the reported IDs on A are $(1,1,2)$ and those on B are $(2,2,1)$. Every reported box has IoU 1 with its person and 0 with the other. There are no other predictions. Use threshold $0.5$.
>
> (a) Count TP, FN, FP and IDSW. Compute MOTA and MOTP using IoU.
>
> (b) Find the best global identity mapping. Compute IDTP, IDFP, IDFN and IDF1.
>
> (c) Compute DetA, AssA and HOTA at this threshold. Would averaging over thresholds change HOTA?

## Lời giải

![Hai người đổi ID ở frame cuối. Mọi box vẫn khớp hoàn toàn với một người.](figures/cv22l-problem.svg)

**(a)** Có $2\cdot3=6$ lượt GT. Tất cả đều khớp nên $TP=6$, $FN=FP=0$. Frame 3 có **hai** switch, một cho A và một cho B. $\mathrm{MOTA}=1-2/6=2/3$. Sáu IoU đều bằng 1 nên $\mathrm{MOTP}=6/6=1$.

**(b)** Với hàng A, B và cột 1, 2, bảng số lượt là $\begin{bmatrix}2&1\\1&2\end{bmatrix}$. Chọn A với 1 và B với 2 được $2+2=4$ so với $1+1=2$. Vậy $IDTP=4$, $IDFP=IDFN=6-4=2$ và $\mathrm{IDF1}=8/(8+2+2)=2/3$.

**(c)** $\mathrm{DetA}=6/6=1$. Mỗi GT và mỗi predicted ID đều dài ba frame. Với A và 1, hai lượt khớp, một lượt A đi với 2, một lượt 1 đi với B. Tức $TPA=2$, $FNA=FPA=1$. B và 2 tương tự. Bốn TP này mỗi lượt được $2/(3+3-2)=1/2$. Hai TP cuối mỗi lượt chỉ được $1/(3+3-1)=1/5$.

$$
\mathrm{AssA}=\frac{4(1/2)+2(1/5)}6=\frac25
$$

$$
\mathrm{HOTA}_{0.5}=\sqrt{1\cdot2/5}\approx0.632
$$

Mọi IoU đều là 0 hoặc 1. Từ $0.05$ tới $0.95$ các cặp khớp không đổi nên HOTA trung bình cũng bằng $\sqrt{2/5}$.

> [!warn] Hay sai
> - Tối thiểu hóa trực tiếp IoU, hoặc đọc cost từ bảng đã trừ hàng và cột.
> - Dùng diện tích $s$ làm chiều cao, hoặc so Mahalanobis distance đã lấy căn với $9.4877$.
> - Mở track mới từ mọi detection low còn dư.
> - Đếm một lần hoán đổi hai ID là một IDSW. Mỗi GT đổi ID tính riêng.
> - Lấy số người làm gtDet. Mẫu số của MOTA là tổng số box GT trên mọi frame.
> - Gọi fragmentation là ID switch. Track đứt rồi nối lại với cùng ID không phải là switch.
> - Chọn lại mapping của IDF1 từng frame, hoặc lấy trung bình AssA đều theo cặp ID.

# Năm câu tự kiểm tra

Thử làm trên giấy trước khi mở lời giải.

1. A SORT state is $(12,10,200,0.5,3,0,0)^\top$. Predict one frame ahead. Find the new centre, width and height. A detection of the same size is centred at $(17,10)$. Find the IoU and cost.
2. Minimise $C=\begin{bmatrix}0.1&0.3\\0.2&0.9\end{bmatrix}$ with two matches. What would greedy matching cost? If the second row represents a track last seen three frames ago, does SORT automatically give it lower priority?
3. In DeepSORT let $S=\operatorname{diag}(4,1,0.01,9)$ and the residual be $(2,3,0,0)$. The gallery contains only $(1,0)$ and the new unit descriptor is $(0.8,0.6)$. Compute both distances. Can this pair enter the cascade with thresholds $9.4877$ and $0.25$ and $\lambda=0$?
4. BYTE has one unmatched active track. Low detections L and X score $0.30$ and $0.40$ with respective IoUs $0.75$ and $0.15$. Require IoU at least $0.5$. What happens to each? Separately, a clip has three GT appearances, one FN, two FPs and one IDSW. Find MOTA.
5. One GT is detected perfectly in five frames with IDs $(1,1,1,1,2)$ and there are no extra boxes. Compute MOTA, IDF1 and HOTA at $\alpha=0.5$. What changes if ID 2 is used in the final two frames instead?

> [!sol] Câu 1
> Tâm $(12+3,10)=(15,10)$. $w=\sqrt{200\cdot0.5}=10$, $h=\sqrt{200/0.5}=20$. Lệch ngang 2 nên diện tích chung là $8\cdot20=160$, hợp là $400-160=240$. IoU $=2/3$, cost $=1/3$.

> [!sol] Câu 2
> Ghép chéo tốn $0.3+0.2=0.5$. Greedy chọn $0.1$ trước nên phải lấy $0.9$, tổng $1$. Nếu track còn trong bảng của SORT thì giải chung. Ưu tiên track vừa thấy theo nhóm là cách làm của DeepSORT.

> [!sol] Câu 3
> $d^{(1)}=2^2/4+3^2/1=10$. $d^{(2)}=1-0.8=0.2$. Appearance qua, motion trượt vì $10>9.4877$. Cặp bị loại khỏi cascade. $\lambda=0$ chỉ bỏ số hạng motion trong cost.

> [!sol] Câu 4
> Ghép L vì $0.75\ge0.5$. Bỏ X dù score cao hơn L, vì IoU chỉ $0.15$ và box low không mở track. Với clip riêng, $\mathrm{MOTA}=1-(1+2+1)/3=-1/3$.

> [!sol] Câu 5
> Một switch nên $\mathrm{MOTA}=1-1/5=0.8$. Chọn ID 1 cho $IDTP=4$, $IDFN=IDFP=1$, $\mathrm{IDF1}=8/10=0.8$. $\mathrm{DetA}=1$. Bốn TP đầu mỗi lượt được $4/5$, lượt cuối $1/5$. $\mathrm{AssA}=(4\cdot4+1)/25=17/25$, $\mathrm{HOTA}_{0.5}=\sqrt{17}/5\approx0.825$.
>
> Chia thành 3 và 2 vẫn chỉ một switch, MOTA và DetA giữ nguyên. $IDTP=3$, $IDFN=IDFP=2$ nên $\mathrm{IDF1}=6/10=0.6$. $\mathrm{AssA}=(3^2+2^2)/25=13/25$, $\mathrm{HOTA}_{0.5}=\sqrt{13}/5\approx0.721$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Tracking-by-detection | Detection, feature extraction, affinity, association |
| SORT | Predict $(u,v,s,r)$, ghép bằng IoU, rồi correct |
| Hungarian | Mỗi hàng và cột dùng tối đa một lần, giảm tổng cost với số cặp đã định |
| Birth, death | Detection dư mở track, track miss quá lâu bị xóa |
| DeepSORT | Gate bằng squared Mahalanobis, so cosine distance nhỏ nhất trong gallery |
| Cascade | Ưu tiên track vừa thấy, cuối cùng thử IoU |
| Track state | Tentative, confirmed, deleted. Paper dùng 3 frame đầu và $A_{\max}=30$ |
| FairMOT | Detection và Re-ID cùng đọc feature ở tâm |
| BYTE | High trước, low cứu track còn dư |
| SMILEtrack | SLM học similarity, SMC kết hợp với IoU |
| SOT | Precision theo centre error (thường báo tại 20 pixel), success theo IoU, AUC bằng IoU trung bình |
| MOTA | $1-(FN+FP+IDSW)/\mathrm{gtDet}$ |
| MOTP | Trung bình IoU trên các TP (dạng similarity) |
| IDF1 | Một mapping cho cả video, $IDTP/(IDTP+0.5\,IDFN+0.5\,IDFP)$ |
| DetA | $TP/(TP+FP+FN)$ |
| AssA | Trung bình $A(c)=TPA/(TPA+FNA+FPA)$ trên từng TP |
| HOTA | Tính $\sqrt{\mathrm{DetA}\cdot\mathrm{AssA}}$ ở từng mức rồi lấy trung bình |

# Đi sâu hơn: đặt threshold trước hay sau assignment

Giả sử cost tối đa chấp nhận được là $0.5$. Xét hai track và hai detection với bảng cost sau.

$$
C=\begin{bmatrix}0.1&0.4\\0.4&0.6\end{bmatrix}
$$

Giải trước thì đường chéo thắng vì $0.1+0.6=0.7$ nhỏ hơn $0.4+0.4=0.8$. Loại cặp cost $0.6$ sau đó chỉ còn **một** cặp.

Nếu mục tiêu là ghép nhiều cặp hợp lệ nhất rồi mới giảm tổng cost, cấm ô $0.6$ từ đầu. Ghép chéo cho **hai** cặp hợp lệ. Khi không thể ghép đủ, phải cho phép bỏ trống, chẳng hạn dùng dummy assignment với penalty thích hợp. Chỉ yêu cầu cost nhỏ nhất mà không phạt việc bỏ trống thì chẳng ghép gì cũng đạt cost 0.

# Đi sâu hơn: HOTA đủ 19 threshold

Quay lại video bốn frame và tính HOTA theo cách của Luiten và cộng sự trong TrackEval. Ở mỗi threshold, ta chỉ giữ những cặp có IoU ít nhất bằng threshold đó. Tăng $\alpha$ từ $0.60$ lên $0.65$ thì mất cặp A với 3 ở frame 4. Box GT và prediction đó vẫn ở trong video nên mỗi bên thêm một lỗi. $TP=6$, $FN=FP=2$. ID 3 vẫn dài hai frame nhưng chỉ khớp một lần, nên $A(A,3)=1/(4+2-1)=1/5$.

$$
\mathrm{AssA}_{0.65}=\frac{2(1/2)+1(1/5)+3(3/4)}6=\frac{23}{40}
$$

Chỉ cần tính lại khi có cặp rơi khỏi bảng. Cột $m$ ghi ba số đếm cho (A, 1), (A, 3), (B, 2). Ở mức cuối không có TP, TrackEval đặt AssA và HOTA bằng 0 cho ví dụ này.

| $\alpha$ | Số mức | $m$ | DetA | AssA | HOTA tại mức đó |
|---|---|---|---|---|---|
| 0.05 … 0.60 | 12 | 2, 2, 3 | 7/9 | 17/28 | 0.6872 |
| 0.65, 0.70 | 2 | 2, 1, 3 | 3/5 | 23/40 | 0.5874 |
| 0.75, 0.80 | 2 | 1, 1, 3 | 5/11 | 53/100 | 0.4908 |
| 0.85, 0.90 | 2 | 1, 0, 2 | 3/13 | 1/3 | 0.2774 |
| 0.95 | 1 | 0, 0, 0 | 0 | 0 | 0 |

Nhân mỗi điểm với số mức, cộng rồi chia 19. Dùng các phân số trước khi làm tròn cho $\mathrm{HOTA}\approx0.5767$. Thứ tự rất quan trọng vì lấy căn của tích hai trung bình nói chung cho kết quả khác.

# Đọc thêm

- Bewley et al. (2016), [Simple Online and Realtime Tracking](https://arxiv.org/abs/1602.00763).
- Wojke, Bewley, Paulus (2017), [Simple Online and Realtime Tracking with a Deep Association Metric](https://arxiv.org/abs/1703.07402).
- Zhang et al. (2021), [FairMOT: On the Fairness of Detection and Re-Identification in Multiple Object Tracking](https://arxiv.org/abs/2004.01888).
- Zhang et al. (2022), [ByteTrack: Multi-Object Tracking by Associating Every Detection Box](https://arxiv.org/abs/2110.06864).
- Wu, Lim, Yang (2013), [Online Object Tracking: A Benchmark](https://openaccess.thecvf.com/content_cvpr_2013/papers/Wu_Online_Object_Tracking_2013_CVPR_paper.pdf).
- Bernardin, Stiefelhagen (2008), [Evaluating Multiple Object Tracking Performance: The CLEAR MOT Metrics](https://doi.org/10.1155/2008/246309).
- Ristani et al. (2016), [Performance Measures and a Data Set for Multi-Target, Multi-Camera Tracking](https://arxiv.org/abs/1609.01775).
- Luo et al. (2021), [Multiple Object Tracking: A Literature Review](https://arxiv.org/abs/1409.7618).
- Luiten et al. (2021), [HOTA: A Higher Order Metric for Evaluating Multi-Object Tracking](https://arxiv.org/abs/2009.07736), [TrackEval](https://github.com/JonathonLuiten/TrackEval/tree/master/trackeval/metrics).
