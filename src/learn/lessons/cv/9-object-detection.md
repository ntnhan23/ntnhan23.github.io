---
title: "CV 9: Object detection"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Object Detection"
summary: "Bài này đi từ sliding window, Selective Search và R-CNN qua SPPNet tới các bản YOLO v1 đến v12, kèm cách tính IoU, NMS, precision, recall, AP, mAP và loss của YOLO v1."
lang: "vi"
translation: "cv/9-object-detection-en"
---

Camera ở cổng trường chụp được hai chiếc xe và một người. Biết trong ảnh có xe vẫn chưa đủ để đếm xe. Nếu máy vẽ ba khung quanh chiếc xe thứ nhất và bỏ sót chiếc thứ hai thì đếm khung cũng sai. Bài này đi từ cách tìm từng vật tới cách gỡ khung trùng, chấm kết quả và xem YOLO học vẽ khung như thế nào.

> [!key] Bài này cần gì
> Bài [8](/learn/cv/8-neural-networks-cnn) (CNN, feature map, pooling, fully connected layer) và [0.4](/learn/cv/0-4-machine-learning-basics) (classification, regression, loss). Mức A là phải tính tay được, B là hiểu và nhớ, C là đọc qua.

> [!tip] Lộ trình
> Tìm chỗ đáng nhìn bằng sliding window và Selective Search. Theo một vùng ảnh qua R-CNN và SPPNet. Dùng IoU để đọc output của YOLO v1, chạy NMS rồi tính AP. Sau đó mới tính loss và xem từng bản tới v12 đổi gì. Sau thẻ ghi nhớ có hai phần **Đi sâu hơn**. Phần đầu đi tiếp từ SPPNet tới Fast R-CNN và Faster R-CNN, kèm multi-task loss và cách RPN mã hóa box theo anchor. Phần sau tính lại AP của cùng một bảng theo VOC 2007 và theo COCO.

# Object detection

Có ba bài toán gần nhau, xếp theo độ khó tăng dần.

- **Classification**: ảnh có gì. Output là một class label, chấm bằng accuracy.
- **Classification + localization**: ảnh có **một** vật chính. Ngoài class còn phải chỉ ra vị trí bằng một **bounding box**, hình chữ nhật bao vật, trong bài này có cạnh song song với trục ảnh. Output dài cố định: một class và bốn số.
- **Object detection**: số vật không biết trước. Output là một danh sách, mỗi vật riêng biệt (mỗi **instance**) một dòng gồm class, box và **score** để xếp hạng.

![Cùng một kiểu ảnh, ba mức output. Chỉ ở detection thì số dòng output mới thay đổi theo ảnh.](figures/cv19m-tasks.svg)

Ảnh cổng trường cần hai dòng car và một dòng person. Cổng vắng có thể cho danh sách rỗng. Chính độ dài thay đổi này làm detection khó hơn hai bài toán kia. Gần như mọi phương pháp trong bài là một cách đưa nó về những câu hỏi có output cố định.

Muốn so hai detector, ta cho cả hai làm cùng một bộ ảnh có **ground truth** (GT), tức class và box do người gán sẵn. Hai benchmark hay dùng là PASCAL VOC và COCO.

> [!warn] Ba con số về class dễ lẫn
> PASCAL VOC detection có **20** object class. [COCO detection](https://docs.ultralytics.com/datasets/detect/coco/) chuẩn dùng **80** class. Con số **200** là số class của bài detection trong ImageNet (ILSVRC), không phải của COCO. Background là phần không thuộc object class cần tìm, không được tính là một class trong các con số trên.

# Sliding window và Selective Search (mức B)

## Sliding window

Giả sử đã có một binary classifier nhìn vào một mẩu ảnh và cho điểm car. Cứ trượt một cửa sổ qua ảnh, ở đâu điểm cao thì lấy cửa sổ đó làm box. Xe ở xa nhỏ hơn xe ở gần nên cần thử nhiều **scale**, chẳng hạn giữ nguyên cửa sổ và thu nhỏ ảnh dần.

> [!ex] Tính tay
> Ảnh $6\times6$, cửa sổ $4\times4$, stride 2, không padding. Góc trái trên chỉ có thể ở cột 0 hoặc 2, hàng 0 hoặc 2. Có $\lfloor(6-4)/2\rfloor+1=2$ vị trí mỗi chiều, tổng cộng 4. Hai cửa sổ kề ngang dùng chung $2\times4=8$ pixel.

![Bốn vị trí cửa sổ. Mỗi vị trí cho một số trong score map bên phải.](figures/cv19a-windows.svg)

Có hai chỗ lãng phí. Khi train, phần lớn cửa sổ chỉ có background, nhiều mẫu dễ đến mức classifier đã làm đúng. **Hard negative mining** là chạy classifier trên ảnh train, nhặt các negative mà nó cho điểm cao, chẳng hạn cánh cổng được 0.92 điểm car, rồi dùng chúng để train tiếp. Khi chạy trên ảnh mới (**inference**), nhiều cửa sổ cùng báo một xe. Ta sẽ xử lý bằng **non-maximum suppression** (NMS), giữ box điểm cao rồi loại các box trùng nhiều với nó.

## Selective Search

Bầu trời trơn ở góc ảnh khó có xe. Ta có thể đề nghị trước vài vùng đáng xét. Mỗi **region proposal** chỉ nói “ở đây có thể có vật”, chưa cần biết vật gì (**class-agnostic**). [Selective Search](https://doi.org/10.1007/s11263-013-0620-5) đi từ nhỏ lên lớn (bottom-up). Nó nhắm tới ba mục tiêu: bắt được vật ở mọi scale, dùng được nhiều tiêu chí ghép như color, texture, brightness, và chạy nhanh.

1. **Oversegmentation** chia ảnh thành nhiều mảnh nhỏ tương đối đồng nhất (superpixel). Tách cửa xe và thân xe ra còn ghép lại được. Gộp cả xe lẫn đường ngay từ đầu thì khó tách lại.
2. Tính **similarity** giữa các cặp **kề nhau**. Ghép cặp giống nhất, cập nhật các cặp kề với vùng mới rồi lặp đến khi còn một vùng. Đây là greedy algorithm vì mỗi lần chỉ chọn cặp tốt nhất lúc đó.
3. Lưu box bao từng vùng ở **mọi** mức, kể cả trước khi ghép. Chạy lại với color space hoặc tiêu chí khác rồi gộp các proposal, bỏ box trùng hệt.

![A ghép với B trước rồi mới ghép với C. Cả box AB lẫn ABC đều là proposal.](figures/cv19b-search.svg)

Còn phải nói rõ thế nào là “giống”. Cần ba điều: dùng nhiều tiêu chí, cho một hierarchy cân đối từ vùng nhỏ tới vùng lớn, và tính nhanh được cho vùng vừa ghép từ số đo của hai vùng cũ. Cũng cần chọn color space trước, vì mỗi color space bất biến với một kiểu thay đổi ánh sáng khác nhau. Paper dùng bốn tiêu chí: color, texture, size và fill.

Màu và texture giống nhau thì dễ thuộc cùng vật. Có thể so hai histogram đã chuẩn hóa bằng histogram intersection, lấy số nhỏ hơn ở mỗi bin rồi cộng. Hai tiêu chí nữa giúp các mảnh nhỏ có cơ hội ghép và tránh box có nhiều khoảng trống. Gọi $N$ là diện tích ảnh, $a,b$ là diện tích hai vùng rời nhau, $d$ là diện tích box nhỏ nhất bao cả hai.

$$
s_{\rm size}=1-\frac{a+b}{N},\qquad
s_{\rm fill}=1-\frac{d-a-b}{N}.
$$

> [!ex] Tính tay
> Trong hình $N=24$, A và B mỗi vùng 4 ô, $d=8$. Vậy $s_{\rm size}=2/3$, $s_{\rm fill}=1$. Nếu histogram màu là $(0.8,0.2)$ và $(0.7,0.3)$ thì $s_{\rm color}=0.7+0.2=0.9$. Giả sử $s_{\rm texture}=0.8$. Cộng đều bốn tiêu chí được khoảng $3.37$. Nếu mọi cặp kề khác đều dưới 3 thì ghép A với B. Sau đó phải tính lại similarity của AB với C.

# Classification + localization (mức B)

Trước khi lo nhiều vật, hãy dừng ở bài toán dễ hơn: mỗi ảnh một vật chính. ImageNet có đúng bài này. Có 1000 class như bài classification, mỗi ảnh có một class và ít nhất một bounding box, khoảng 800 ảnh train mỗi class. Thuật toán được đoán 5 cặp (class, box). Ảnh tính là đúng nếu ít nhất một cặp vừa đúng class vừa có box đạt IoU từ 0.5 trở lên so với GT. IoU đo hai box khớp nhau tới đâu, phần Intersection over Union bên dưới sẽ định nghĩa kỹ.

## Localization as regression

Tạm cho ảnh chỉ có một vật. Trả lời car hay person là classification, đo bốn số liên tục là regression. Dùng chung CNN lấy feature map, rồi gắn hai **head**, tức hai nhánh tạo output. Cách đơn giản nhất là bắt đầu với CNN đã train cho classification, giữ nguyên các weight cũ, train riêng regression head bằng stochastic gradient descent (SGD). Khi test dùng cả hai head.

> [!def] Hai cách ghi box
> Gốc ở góc trên trái, $x$ tăng sang phải, $y$ tăng xuống dưới. Dạng hai góc là $(x_1,y_1,x_2,y_2)$, từ trên trái tới dưới phải. Dạng tâm là $(x,y,w,h)$ với $x=(x_1+x_2)/2$, $y=(y_1+y_2)/2$, $w=x_2-x_1$, $h=y_2-y_1$. Một số dataset lấy $(x,y)$ ở góc trên trái. Luôn đọc quy ước trước.

> [!ex] Tính tay
> GT $(10,10,50,40)$ có tâm $(30,25)$, rộng 40, cao 30. Dự đoán dạng tâm $(32,24,40,33)$ lệch $(2,-1,0,3)$. L2 distance là $\sqrt{14}$. Nếu dùng **squared L2 loss** với quy ước cộng thì loss là $4+1+0+9=14$.

Với $C=20$, classification head cho 20 điểm. Class-agnostic regression cho 4 số. Class-specific regression cho $4C=80$ số, lấy nhóm ứng với class đã chọn. Nếu luôn biết trước $K=4$ phần cần tìm, chẳng hạn cả con mèo, đầu và hai tai, ta xuất $4K=16$ số tọa độ. Ảnh cổng trường lại không biết trước $K$.

## OverFeat

Có thể chạy cả hai head trên từng cửa sổ. Nhưng tám pixel chung trong ví dụ đầu sẽ bị xử lý nhiều lần. [OverFeat](https://arxiv.org/abs/1312.6229) tận dụng việc một fully connected layer (FC) nhìn toàn bộ feature map nhỏ cũng chính là một convolution có kernel phủ kín map đó. Mỗi neuron dùng lại đúng các weight cũ, chỉ xếp chúng về hình dạng kernel.

> [!ex] Tính tay theo sơ đồ OverFeat
> Feature map có 1024 channel, mỗi channel $5\times5$. Mỗi neuron FC nhận $1024\cdot25=25600$ số. Đổi 4096 neuron thành 4096 filter $5\times5$ đi qua đủ 1024 channel. Stride 1, không padding, map $5\times5$ cho một vị trí, map $6\times6$ cho $2\times2$. Các FC sau thành convolution $1\times1$. Ví dụ minh họa dùng input $221\times221$ và $257\times257$, với bốn điểm cat trên ảnh lớn là $0.5,0.75,0.6,0.8$. Điểm cao nhất ở dưới phải.

Lúc train, input nhỏ nên classifier cho output $1\times1$. Lúc test, ảnh lớn hơn cho output $2\times2$ và phần phải tính thêm chỉ nằm ở dải viền mới. Lặp ở nhiều scale rồi ghép box và score theo kiểu greedy. OverFeat (Sermanet et al., ICLR 2014) thắng phần localization của ILSVRC 2013 bằng cách này.

## Detection as regression hay classification?

Thử dùng lại regression cho ảnh nhiều vật. Ảnh có một chó và một mèo cần $2\cdot4=8$ số. Ảnh có bốn con vật cần 16 số. Ảnh có cả đàn mèo cần rất nhiều số. Output dài ngắn tùy ảnh, một regression head cố định không xuất được.

Thử dùng classification. Với mỗi cửa sổ ta hỏi “cat? dog?”, câu trả lời luôn có cùng dạng. Cái giá là phải thử rất nhiều vị trí và scale, mỗi lần chạy một CNN nặng. Lối ra là chỉ nhìn một tập con rất nhỏ các vị trí, tức các region proposal của Selective Search.

# R-CNN (mức B)

Với 2000 proposal ta có thể chấm 2000 lần câu hỏi quen thuộc “mẩu ảnh này có xe không?”. Số vật tìm được thay đổi theo ảnh, còn mỗi lần hỏi vẫn có cùng dạng input và output. Đó là cách **R-CNN** (Regions with CNN features) đưa classification vào detection.

![R-CNN cắt từng proposal trước CNN. SPPNet tính feature map chung trước khi lấy từng vùng.](figures/cv19c-regions.svg)

## Inference

1. Selective Search cho khoảng 2000 proposal mỗi ảnh. Mỗi vùng ta muốn xét gọi là **region of interest** (RoI).
2. **Crop and warp** cắt từng RoI rồi co giãn về kích thước cố định. Chạy CNN riêng cho từng mẩu. Trong bản dùng AlexNet, mỗi mẩu cho một vector 4096 feature ở FC.
3. Mỗi class có một linear support vector machine (SVM). Với vector $f$, SVM tính score $w^\top f+b$. Box regression học cách dịch tâm và thay đổi kích thước để khớp vật hơn. Cuối cùng chạy NMS theo class.

> [!ex] Tính tay với hai feature
> Cho $f=(2,1)$, $w=(0.6,-0.4)$, $b=-0.1$. Điểm car là $1.2-0.4-0.1=0.7$. Đây là SVM score, không thể suy ra có 70% khả năng là xe. Với 2000 proposal và 20 class, ta có $2000\cdot20=40000$ score trước khi lọc.

## Training

**Pretraining** học classification trên ImageNet với 1000 class. **Fine-tuning** thay FC cuối bằng 21 output cho VOC (20 class và background) rồi cập nhật CNN trên các region. Sau đó trích và lưu feature, train riêng từng SVM với hard negative mining và fit các linear regressor cho box. Một chiếc xe đạp là positive cho bicycle và có thể là negative cho motorbike.

> [!tip] Lưu feature ở layer nào
> Với AlexNet trong [paper R-CNN](https://arxiv.org/pdf/1311.2524), pool5 có $6\cdot6\cdot256=9216$ số. FC6 và FC7 mỗi layer cho 4096 số. Vector đưa vào SVM là 4096 số ở FC7. Paper cũng thử lấy feature ở pool5 và FC6. Sau fine-tuning, FC7 cho kết quả tốt nhất. Muốn tiết kiệm phần tính toán nặng nhất, có thể lưu pool5 ra đĩa rồi tính tiếp FC6, FC7 khi cần, vì hai layer này rẻ hơn nhiều so với các convolution phía trước.

R-CNN có ba vấn đề.

1. **Chậm lúc test**: mỗi proposal là một lần forward pass đầy đủ qua CNN. Hai proposal gần trùng nhau vẫn phải tính hai lần.
2. **SVM và regressor là post-hoc**: chúng được train sau, trên feature đã lưu. Loss của chúng không cập nhật lại CNN.
3. **Training nhiều giai đoạn**: fine-tune CNN, lưu feature ra đĩa (khoảng 200 GB), train SVM, rồi fit box regressor.

SPPNet sửa vấn đề thứ nhất.

# SPPNet (mức A cho pooling)

Convolution dùng cùng kernel ở mọi vị trí nên chạy được trên ảnh nhiều kích thước. Chỗ đòi đúng số input là FC. Vậy ta chạy convolution trên **cả ảnh một lần ở mỗi scale**, chiếu từng RoI lên feature map chung rồi lấy đúng một lượng feature cố định từ mỗi vùng.

> [!ex] Chiếu RoI lên feature map
> Giả sử feature map nhỏ hơn ảnh 16 lần mỗi chiều. RoI $(160,96,416,288)$ trên ảnh ứng với vùng $(10,6,26,18)$ trên feature map, rộng 16 ô và cao 12 ô. RoI khác cho vùng có kích thước khác. Vậy còn thiếu một bước đưa mọi vùng về cùng độ dài.

**Spatial Pyramid Pooling** (SPP) chia cùng một RoI ở vài mức. Mỗi phần nhỏ gọi là một **bin**. Lấy maximum trong từng bin, riêng cho từng channel. Mức $1\times1$ cho biết feature mạnh đến đâu trong cả vùng. Mức $2\times2$ còn cho biết nó mạnh ở góc nào. Ghép các kết quả theo thứ tự cố định.

![SPP trên một channel. Lấy max toàn vùng được 9, bốn góc được 6, 8, 9, 7 theo thứ tự hàng.](figures/cv19d-pooling.svg)

> [!ex] Tính tay
> Bin trên trái có $1,6,3,2$ nên cho 6. Hai mức trong hình cho $(9,6,8,9,7)$. Đổi RoI từ $4\times4$ sang $8\times6$ thì mỗi góc từ $2\times2$ thành $4\times3$, vẫn lấy một max. Với 256 channel, độ dài luôn là $(1+4)\cdot256=1280$. Paper SPPNet dùng bốn mức $1\times1$, $2\times2$, $3\times3$, $6\times6$ cho detection, tức 50 bin mỗi channel.

SPPNet vẫn thừa hưởng các vấn đề còn lại của R-CNN: training objective chắp vá (vẫn SVM và regressor riêng), train chậm (khoảng 25 giờ) và tốn đĩa. Nó còn có thêm một vấn đề mới: không cập nhật được các parameter nằm dưới SPP layer khi train.

> [!warn] Hiểu đúng hạn chế của SPPNet
> SPPNet chỉ dùng chung convolution. FC, SVM và box regression vẫn chạy theo từng RoI. Câu “không cập nhật được các parameter dưới SPP layer” mô tả cách fine-tune trong paper gốc: He et al. chỉ cập nhật các FC layer, giữ nguyên mọi convolution. Đây không phải giới hạn của phép toán. Bản thân max pooling vẫn truyền được gradient về vị trí đạt max. Lý do thật là hiệu năng: nếu mỗi RoI trong một mini-batch đến từ một ảnh khác nhau, mỗi RoI kéo theo gần như cả feature map của ảnh đó, nên backpropagation qua convolution rất tốn. Fast R-CNN ở phần **Đi sâu hơn** sửa đúng chỗ này bằng cách lấy nhiều RoI từ cùng một ảnh.

# Intersection over Union (mức A)

Nếu box dự đoán phủ cả ảnh thì nó chứa trọn chiếc xe nhưng còn thừa quá nhiều nền. Chỉ đo phần xe được phủ sẽ cho điểm tối đa. Ta chia diện tích chung cho **toàn bộ diện tích mà ít nhất một box phủ**. Phần thừa và phần bỏ sót đều làm tỉ số giảm.

> [!def] Intersection over Union (IoU)
> Gọi $I$ là diện tích intersection. Cộng hai diện tích đã đếm $I$ hai lần nên union là $U=|A|+|B|-I$. Tỉ số này còn được ký hiệu là $I(A,B)$. Ta viết $\operatorname{IoU}(A,B)=I/U$. Với box có diện tích dương, trùng khít được 1, rời nhau hoặc chỉ chạm mép được 0.

Để nằm trong cả hai box, một điểm phải qua cả hai mép trái và chưa vượt mép phải nào. Vậy lấy mép trái lớn hơn, mép phải nhỏ hơn. Nếu hiệu âm thì không có đoạn chung. Làm tương tự theo chiều dọc.

$$
\begin{aligned}
w_I &= \max(0,\min(x_2^A,x_2^B)-\max(x_1^A,x_1^B)),\\
h_I &= \max(0,\min(y_2^A,y_2^B)-\max(y_1^A,y_1^B)),\\
I &= w_I h_I .
\end{aligned}
$$

![Hai box rộng 40 cao 30. Phần giao rộng 30 cao 20. Union bỏ hai góc trống ngoài cả hai box.](figures/cv19e-iou.svg)

> [!ex] Tính tay
> $A=(10,10,50,40)$, $B=(20,20,60,50)$. Mỗi box có diện tích $40\cdot30=1200$. Phần giao đi từ $(20,20)$ tới $(50,40)$ nên $I=(50-20)(40-20)=600$. Vậy $U=1200+1200-600=1800$ và IoU $=600/1800=1/3$.

> [!warn] Ký hiệu khác nhau
> - **Tọa độ.** Bài này dùng tọa độ mép liên tục, không cộng 1. Nếu bài toán cho chỉ số pixel nguyên và tính cả hai đầu thì chiều rộng là $x_2-x_1+1$. [Code đánh giá VOC](https://github.com/rbgirshick/py-faster-rcnn/blob/master/lib/datasets/voc_eval.py) dùng cách cộng 1 này khi tính diện tích. Với box nhỏ, hai cách cho IoU khác nhau thấy rõ.
> - **Dấu của threshold.** Ở đây ta chấm detection bằng $\mathrm{IoU}\ge0.50$ trừ khi bài toán nói khác. Everingham et al. (PASCAL VOC) yêu cầu phần overlap **vượt** 50%, và code VOC so bằng dấu $>$. Code đánh giá của COCO chấp nhận IoU bằng đúng threshold. Nếu dùng $>0.50$ thì đúng 0.50 sẽ trượt. Dù dùng dấu nào, vẫn còn phải xét class và trùng GT.

# YOLO v1 (mức A)

R-CNN thuộc nhóm **two-stage**. Bước đầu tìm proposal, bước sau quyết định class và chỉnh box cho từng proposal. **One-stage** như YOLO hay SSD dự đoán trực tiếp trên nhiều vị trí mà không cần đưa proposal qua một classifier thứ hai. Ngoài ra còn [DETR](https://arxiv.org/abs/2005.12872), dùng Transformer để dự đoán cả tập vật và ghép dự đoán với GT theo kiểu một-một khi train. Bảng sau so ba nhóm (mức B).

| Aspect | Two-stage | One-stage (YOLO) | Transformer |
|---|---|---|---|
| Speed | Slow to medium | Fastest, designed for real time | Medium |
| Accuracy | Almost highest | High | High |
| Complexity | More complex | Simple, lightweight | Heavy |
| Training | Hard | Easy | Heavy |

Đây là nhận xét chung về xu hướng của mỗi nhóm, nên nhớ khi cần so sánh. Tốc độ thực tế còn phụ thuộc kích thước ảnh, model và phần cứng. YOLO phổ biến vì bốn lý do: chạy real-time, một network thống nhất, có sẵn nhiều pretrained weight và công cụ, cân bằng tốt giữa tốc độ và độ chính xác.

Ý chính của YOLO v1 là coi detection như **một bài toán regression duy nhất**, đi thẳng từ pixel tới tọa độ box, confidence và class probability. Một network, một forward pass, train end-to-end.

> [!def] Tên và năm
> YOLO là viết tắt của **You Only Look Once**: cả ảnh chỉ đi qua network một lần. Tác giả là Redmon, Divvala, Girshick và Farhadi. [Preprint](https://arxiv.org/abs/1506.02640) ra năm 2015, paper ở CVPR 2016.

## Grid và trách nhiệm của cell

Số xe thay đổi mà ta muốn CNN luôn xuất cùng số phần tử. YOLO v1 dành sẵn chỗ dự đoán ở từng vùng ảnh. Một forward pass nhìn toàn ảnh. Chia ảnh thành $S\times S$ cell để **gán output**. Không cắt ảnh thành $S^2$ mẩu đưa qua CNN. Khi train, cell chứa **tâm của GT box** chịu trách nhiệm về vật đó. Box có thể vượt xa mép cell.

![Ảnh 448 nhân 448. Tâm ở cột 3 hàng 2, lệch 16 pixel sang phải và 48 pixel xuống dưới so với góc cell.](figures/cv19f-grid.svg)

Mỗi cell có $B$ **box predictor**. Mỗi predictor xuất 5 số. Cả cell dùng chung $C$ số nữa.

| Output | Cách đọc khi đã decode |
|---|---|
| $x,y$ | Độ lệch tâm từ góc trên trái cell, theo chiều rộng và cao của **cell** |
| $w,h$ | Chiều rộng và cao box chia cho chiều rộng và cao **ảnh** |
| $C_{ij}$ | Confidence của predictor $j$ trong cell $i$, phản ánh cả sự có mặt của vật lẫn độ khớp box |
| $p_i(c)$ | Một số cho mỗi class $c$, ước lượng $\Pr(c\mid\mathrm{Object})$ |

Chữ $C$ đứng một mình đếm class. $C_{ij}$ có chỉ số là một score. Đếm theo từng cell được $5B+C$, nên output tensor có shape

$$
S\times S\times(5B+C).
$$

![Ba mươi số của một cell trên VOC. Hai box predictor mỗi cái 5 số, còn 20 class probability thì cả cell dùng chung.](figures/cv19n-tensor.svg)

> [!ex] Tính tay trên VOC
> $S=7$, $B=2$, $C=20$. Mỗi cell có $5+5+20=30$ số, nên tensor là $7\times7\times30$. Có $49\cdot30=1470$ số, $49\cdot2=98$ box và chỉ 49 bộ class score. Nếu hai chiếc xe có tâm chung một cell, hai predictor vẫn dùng chung một bộ class và cách gán GT gốc chỉ dành một target vật cho cell đó. Đây là điểm yếu khi nhiều vật nhỏ chen nhau.

## Decode một box

Đánh số từ 0, cột $u$, hàng $v$. Ảnh rộng $W$, cao $H$. Đi qua $u$ cell trọn vẹn rồi đi thêm phần $x$ của một cell là tới tâm theo chiều ngang. Theo chiều dọc cũng vậy. Gọi tâm theo pixel là $(X,Y)$ và kích thước theo pixel là $(W_b,H_b)$.

$$
X=(u+x)\frac{W}{S},\quad Y=(v+y)\frac{H}{S},
\qquad W_b=wW,\quad H_b=hH.
$$

> [!ex] Tính tay với hình trên
> Mỗi cell rộng và cao $448/7=64$. Với $(u,v)=(3,2)$, góc cell là $(192,128)$. Cho $(x,y)=(0.25,0.75)$, $(w,h)=(0.25,0.125)$. Tâm là $(192+16,128+48)=(208,176)$. Box rộng 112, cao 56. Trừ và cộng nửa kích thước $(56,28)$ được hai góc $(152,148)$ và $(264,204)$.

> [!tip] Raw output và kích thước sau decode
> Các ví dụ cho $w,h$ là kích thước đã normalize. Nếu bật tùy chọn square root trong [Darknet](https://github.com/pjreddie/darknet/blob/master/src/detection_layer.c), trước hết phải bình phương hai raw output chỉ kích thước. Chẳng hạn raw output cho chiều rộng là $0.5$ thì $w=0.5^2=0.25$, tức 112 pixel trên ảnh rộng 448 pixel. Nếu bài toán đã cho $w$ là tỉ lệ so với chiều rộng ảnh thì bỏ qua bước này.

## Confidence và class score

Một cell có thể rất chắc đây là xe nhưng một trong hai box lại lệch hẳn. Vì vậy YOLO v1 định nghĩa confidence theo cả hai yếu tố. Muốn xếp hạng box cho riêng class car thì nhân thêm phần class của cell.

$$
\begin{aligned}
C_{ij}&\approx \Pr(\mathrm{Object})\cdot\mathrm{IoU}_{\rm pred}^{\rm truth},\\
s_{ij}(c)&=p_i(c)\,C_{ij}.
\end{aligned}
$$

> [!ex] Tính tay
> $p_i(\mathrm{car})=0.8$. Hai confidence dự đoán là 0.9 và 0.4. Điểm car lần lượt là $0.72$ và $0.32$. Với score threshold 0.5 chỉ box đầu qua. Lúc test không có GT để tính IoU với vật thật. CNN đã học **ước lượng** confidence. Không nhân IoU thêm lần nữa.

> [!warn] Tensor là output trước NMS
> Tensor có kích thước cố định là thứ network xuất ra, **trước** NMS. Nó chưa phải kết quả cuối. Thứ tự đúng là: forward pass cho tensor, decode từng box, nhân ra class score, lọc theo score threshold, chạy NMS. Chỉ sau bước cuối ta mới có danh sách detection dài ngắn tùy ảnh.

# Non-maximum suppression (mức A)

Hai cell cạnh nhau có thể cùng báo một xe. Không có GT, ta chỉ so được **prediction với prediction**. Dùng greedy NMS riêng cho từng ảnh và từng class.

1. Bỏ score dưới ngưỡng, xếp phần còn lại theo score giảm dần. Nếu bằng nhau, ở đây lấy tên theo alphabet trước.
2. Lấy box đầu ra khỏi danh sách, **giữ** nó. So nó với mọi box còn trong danh sách.
3. Loại các box có IoU với box vừa giữ **lớn hơn** $t_{\rm NMS}$. Lặp từ bước 2 đến khi hết.

> [!ex] Tính tay với năm box
> Cùng ảnh, cùng class car. Giữ score $\ge0.50$, lấy $t_{\rm NMS}=0.50$. Mọi box đều rộng 10, cao 10.

| Box | Score | $(x_1,y_1,x_2,y_2)$ |
|---|---|---|
| A | 0.95 | $(0,0,10,10)$ |
| B | 0.90 | $(2,0,12,10)$ |
| C | 0.85 | $(4,0,14,10)$ |
| D | 0.80 | $(20,0,30,10)$ |
| E | 0.70 | $(21,0,31,10)$ |

![NMS theo từng lượt. A loại B, C còn sống, D loại E. Các hàng dùng chung trục ngang.](figures/cv19g-nms.svg)

- **A** đứng đầu. Với B, phần giao rộng 8 nên IoU $=80/(200-80)=2/3$, loại B. Với C, IoU $=60/140=3/7$, giữ C trong danh sách. D và E đều có IoU bằng 0 với A.
- **C** đứng đầu phần còn lại. C không chạm D hay E. Giữ C.
- **D** có IoU với E là $90/110=9/11$. Giữ D, bỏ E. Kết quả **A, C, D**.

> [!key] Vì sao C còn
> B và C cũng có IoU $2/3$ nhưng B đã bị loại nên không được loại tiếp C. NMS chỉ là một quy tắc gần đúng. Nó có thể để sót box trùng hoặc xóa nhầm xe thứ hai đứng sát xe thứ nhất. Score cao nhất cũng chưa chắc là box khớp nhất.

# Precision, recall, AP và mAP (mức A)

## Matching

Bây giờ người chấm có GT. Dùng luật sau cho ví dụ, bỏ qua các trường hợp đặc biệt như crowd hay difficult. Chốt class car và evaluation threshold $t_{\rm eval}=0.50$. Gom detection của class này từ **mọi ảnh** sau post-processing rồi xếp theo score giảm dần. Mỗi detection chỉ được so với GT **cùng ảnh, cùng class**.

- **True positive** (TP) khi GT có IoU cao nhất đạt threshold và chưa được ghép. Đánh dấu GT đó đã dùng.
- **False positive** (FP) nếu không có GT phù hợp, IoU quá thấp hoặc GT tốt nhất đã được dùng. Một xe không cho hai TP.
- **False negative** (FN) là GT chưa được ghép khi ta dừng. Nếu báo nhầm xe thành person thì có thể vừa thêm FP cho person vừa bỏ sót một car.

Đây là cách chọn GT kiểu VOC với dấu $\ge$ đã quy ước. Có evaluator tìm GT tốt nhất **còn trống** trước. Khi một box chạm hai vật thì hai luật có thể cho kết quả khác.

## Precision và recall

Trong các box đã báo, bao nhiêu phần đúng? Đó là **precision**. Trong số xe thật, đã tìm ra bao nhiêu phần? Đó là **recall**. Hai phân số cùng tử số nhưng mẫu số khác nhau.

$$
P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN}.
$$

> [!ex] Tính tay theo thứ hạng
> Bộ test có bốn xe $G_1,G_2,G_3,G_4$. Mỗi hàng dưới đây hạ score threshold để nhận thêm một detection. Cột GT ghi GT tốt nhất trong ảnh tương ứng. Chỉ hàng 2 lặp lại một GT đã ghép.

| Rank | Score | GT, IoU | TP/FP | $\sum TP$ | $\sum FP$ | $P$ | $R$ |
|---|---|---|---|---|---|---|---|
| 1 | 0.96 | $G_1$, 0.85 | TP | 1 | 0 | 1 | 1/4 |
| 2 | 0.91 | $G_1$, 0.60 | FP | 1 | 1 | 1/2 | 1/4 |
| 3 | 0.80 | $G_4$, 0.30 | FP | 1 | 2 | 1/3 | 1/4 |
| 4 | 0.65 | $G_2$, 0.78 | TP | 2 | 2 | 1/2 | 2/4 |
| 5 | 0.55 | $G_3$, 0.70 | TP | 3 | 2 | 3/5 | 3/4 |

Ở hàng 3, cả ba detection mới tìm được đúng một xe. Hàng 4 thêm một TP nên precision **tăng** từ $1/3$ lên $1/2$. Recall chỉ đứng yên hoặc tăng khi đọc thêm hàng. Cuối bảng còn $FN=1$ vì chưa tìm được $G_4$.

## Average Precision

Chọn đúng một score threshold sẽ che mất phần còn lại của bảng. **Average Precision** (AP) tóm tắt cả thứ hạng bằng diện tích dưới precision-recall curve theo một quy ước interpolation. Ở đây dùng **all-points interpolation** kiểu VOC 2010 trở đi.

Với mỗi mức recall yêu cầu $r$, tìm precision tốt nhất trong các hàng đạt **ít nhất** $r$. Nếu không hàng nào đạt thì lấy 0. Đó là **precision envelope**. Tính nhanh bằng cách đi từ cuối bảng lên, giữ số lớn nhất đã gặp.

$$
P_{\rm int}(r)=\max\big(\{P_k:R_k\ge r\}\cup\{0\}\big).
$$

Mỗi lần recall tăng, ta có một hình chữ nhật mới. Bề ngang là phần recall tăng thêm, chiều cao là envelope ở đầu **phải**. Với $R_0=0$, cộng diện tích được

$$
AP=\sum_{k:R_k>R_{k-1}}(R_k-R_{k-1})P_{\rm int}(R_k).
$$

![Năm điểm đo và precision envelope. Hai FP làm precision tụt tại recall 1/4. Từ sau 3/4 tới 1 diện tích bằng 0.](figures/cv19h-ap.svg)

> [!ex] Tính tay
> Đọc ngược, hàng cuối có $3/5$. Hàng 4 chỉ có $1/2$ nhưng hàng 5 vừa đạt recall cao hơn vừa có precision tốt hơn, nên dùng $3/5$ cho cả hai. Hàng 1 có 1. Chỉ các hàng 1, 4, 5 làm recall tăng, mỗi lần $1/4$.

$$
AP_{\rm car}=\tfrac14\cdot1+\tfrac14\cdot\tfrac35
+\tfrac14\cdot\tfrac35+\tfrac14\cdot0=0.55.
$$

## Mean Average Precision

Làm lại từ đầu cho mỗi class. **Mean Average Precision** (mAP) là trung bình các AP, mỗi class được tính một lần. Nếu bộ test chỉ có car và person, cả hai đều có GT, $AP_{\rm person}=0.85$ theo cùng quy ước thì

$$
\mathrm{mAP}@0.50=\frac{0.55+0.85}{2}=0.70.
$$

> [!warn] Ba threshold
> **Score threshold** quyết định báo những box nào. **NMS threshold** so hai prediction để bớt trùng. **Evaluation threshold** so prediction với GT. Số 0.50 trong mAP@0.50 là ngưỡng thứ ba. Lọc mất các score thấp trước khi lập bảng có thể làm mất phần recall cao.

# YOLO v1 training và loss (mức A)

## Architecture

YOLO v1 bản đầy đủ dùng 24 convolutional layer rồi 2 FC layer, lấy ý tưởng từ GoogLeNet. Khi làm detection trên VOC, ảnh vào $448\times448$, FC cuối cho 1470 số như đã đếm. Ở nhiều bản sau, network được chia thành **backbone** trích feature, **neck** ghép feature ở nhiều scale và **head** dự đoán. Chẳng hạn neck có thể phóng map $13\times13$ lên gấp đôi mỗi chiều để ghép với map $26\times26$ còn giữ nhiều chi tiết.

## Predictor nào học gì

Loss là tổng của ba phần, localization, confidence và classification. Phần này làm rõ ba phần đó theo paper gốc. Trước hết phải biết box nào được đem so với GT.

Nếu cả hai predictor luôn bị kéo về cùng GT, chúng khó chuyên về các kiểu box khác nhau. Với một GT trong cell, tính IoU của từng box hiện tại với GT. Chỉ predictor có IoU lớn nhất chịu trách nhiệm (**responsible predictor**). Chọn bằng IoU, dù predictor kia có confidence cao hơn.

Theo ký hiệu của [paper](https://arxiv.org/pdf/1506.02640), $i$ chạy qua $S^2$ cell, $j$ qua $B$ predictor, $c$ qua $C$ class. Dấu mũ chỉ **target** trong các công thức dưới. Dùng ba indicator nhận giá trị 0 hoặc 1 để bật đúng các phần loss.

- $\mathbf1_i^{\rm obj}=1$ khi cell nhận một GT.
- $\mathbf1_{ij}^{\rm obj}=1$ khi predictor này chịu trách nhiệm. Target confidence $\hat C_{ij}$ là IoU hiện tại với GT đó.
- $\mathbf1_{ij}^{\rm noobj}=1-\mathbf1_{ij}^{\rm obj}$. Các predictor còn lại học confidence về 0, kể cả predictor không thắng trong cell có vật, như trong [Darknet](https://github.com/pjreddie/darknet/blob/master/src/detection_layer.c).

## Localization loss

Lệch chiều rộng 0.03 với vật nhỏ rộng 0.01 là tăng gấp bốn. Cùng sai số đó trên vật rộng 0.49 chỉ tăng khoảng 6%. Nếu bình phương sai số trực tiếp thì cả hai chịu phạt như nhau. YOLO v1 lấy căn của kích thước trước khi so, để cùng một độ lệch tuyệt đối tác động mạnh hơn lên vật nhỏ. Tâm vẫn so trực tiếp.

Gọi $e_{xy}$ và $e_{wh}$ là hai sai số của box $(i,j)$, lược chỉ số bên phải cho dễ đọc.

$$
\begin{aligned}
e_{xy}^{ij}&=(x-\hat x)^2+(y-\hat y)^2,\\
e_{wh}^{ij}&=(\sqrt w-\sqrt{\hat w})^2
+(\sqrt h-\sqrt{\hat h})^2.
\end{aligned}
$$

Thử lại với hai vật ở trên. Vật nhỏ cho $(\sqrt{0.04}-\sqrt{0.01})^2=0.01$. Vật lớn cho $(\sqrt{0.52}-\sqrt{0.49})^2\approx0.0004$. Cùng lệch 0.03 nhưng vật nhỏ bị phạt nặng hơn 20 lần.

Chỉ tính trên box chịu trách nhiệm. Tăng trọng số tọa độ bằng $\lambda_{\rm coord}=5$.

$$
L_{\rm loc}=\lambda_{\rm coord}\sum_{i,j}
\mathbf1_{ij}^{\rm obj}(e_{xy}^{ij}+e_{wh}^{ij}).
$$

## Confidence loss

Nếu ảnh chỉ có một GT, trong 98 predictor có tới 97 target confidence bằng 0. Để các số 0 bớt lấn át, giảm trọng số của chúng xuống $\lambda_{\rm noobj}=0.5$.

$$
\begin{aligned}
L_{\rm conf}={}&\sum_{i,j}\mathbf1_{ij}^{\rm obj}
(C_{ij}-\hat C_{ij})^2\\
&+\lambda_{\rm noobj}\sum_{i,j}
\mathbf1_{ij}^{\rm noobj} C_{ij}^2.
\end{aligned}
$$

## Classification loss

Cell trống không có class cần học. Cell có vật chỉ tính class một lần vì cả cell dùng chung $p_i$. Target là one-hot, class đúng bằng 1, các class khác bằng 0. Bản v1 dùng squared error cho cả phần này.

$$
\begin{aligned}
L_{\rm cls}&=\sum_i\mathbf1_i^{\rm obj}
\sum_c(p_i(c)-\hat p_i(c))^2,\\
L_{\rm total}&=L_{\rm loc}+L_{\rm conf}+L_{\rm cls}.
\end{aligned}
$$

![Box 1 chứa trọn GT và có IoU 0.64 nên học tọa độ. Box 2 nhỏ hơn GT, chỉ học confidence về 0. Class tính một lần.](figures/cv19i-loss.svg)

> [!ex] Tính tay toàn bộ loss của một cell
> Chỉ xét hai class car, person. GT là car. Hai box và GT cùng tâm, cùng $h=0.25$. GT rộng $0.16$, box 1 rộng $0.25$, box 2 rộng $0.04$. Confidence lần lượt là 0.7 và 0.2. Cell cho $p=(0.8,0.2)$.

1. Các box lồng nhau, chiều cao triệt tiêu trong tỉ số diện tích. IoU lần lượt là $0.16/0.25=0.64$ và $0.04/0.16=0.25$. Box 1 thắng.
2. Chỉ chiều rộng box 1 bị sai. $L_{\rm loc}=5(0.5-0.4)^2=0.05$.
3. $L_{\rm conf}=(0.7-0.64)^2+0.5(0.2)^2$ $=0.0036+0.02=0.0236$.
4. $L_{\rm cls}=(0.8-1)^2+(0.2-0)^2=0.08$.
5. Tổng của cell là $0.05+0.0236+0.08=0.1536$. Muốn có loss cả ảnh thì cộng thêm các cell khác, kể cả confidence loss ở cell trống.

# YOLO v2 tới v12 (mức C)

Phần này chỉ cần nhớ mỗi bản đổi gì, không cần tính. Các nhóm khác nhau dùng tên YOLO. Khi đọc một bản mới, hãy tìm xem box được biểu diễn ra sao, model lấy feature ở đâu và lúc inference cần những bước nào. Không áp công thức $5B+C$ của v1 cho mọi bản.

| Bản | Năm | Tác giả | Điểm chính |
|---|---|---|---|
| v1 | 2015 | Redmon, Divvala, Girshick, Farhadi | Grid $S\times S$, một forward pass |
| v2 | 2016 | Redmon, Farhadi | Anchor box, Darknet-19, YOLO9000 |
| v3 | 2018 | Redmon, Farhadi | Darknet-53, ba scale, logistic classifier |
| v4 | 2020 | Bochkovskiy, Wang, Liao | CSPDarknet53, SPP, PANet, bag of freebies, bag of specials |
| v5 | 2020 | Ultralytics, không có paper | Dễ train và export, năm cỡ model |
| v6 | 2022 | Li et al. (Meituan) | EfficientRep, Rep-PAN, decoupled head |
| v7 | 2022 | Wang, Bochkovskiy, Liao | E-ELAN, re-parameterization, auxiliary head |
| v8 | 2023 | Ultralytics, không có paper | Anchor-free, decoupled head, nhiều task |
| v9 | 2024 | Wang, Yeh, Liao | PGI, GELAN |
| v10 | 2024 | Wang et al. (Tsinghua University) | Consistent dual assignments, bỏ NMS |
| YOLO11 | 2024 | Ultralytics | C3k2, C2PSA |
| v12 | 2025 | Tian, Ye, Doermann | Area attention, R-ELAN |

Năm trong bảng là năm công bố lần đầu (preprint hoặc mã nguồn). Paper v1 in ở CVPR 2016, paper v2 ở CVPR 2017.

## YOLOv2 và YOLO9000

[YOLOv2](https://arxiv.org/abs/1612.08242) dùng Darknet-19 làm backbone và bỏ FC ở detection head. Darknet-19 có 19 convolutional layer và 5 max-pooling layer, mọi convolution đều có batch normalization. Lý do đổi: v1 yếu với vật nhỏ và vật có tỉ lệ cạnh lạ, vì grid $7\times7$ thô và box được đoán trực tiếp, không có anchor. Một **anchor box** là box mẫu có kích thước định trước. Chẳng hạn xe thường bè ngang còn người đứng thì cao và hẹp. Dùng k-means để tìm nhóm kích thước GT tiêu biểu, với khoảng cách $1-\mathrm{IoU}$ khi đặt các box cùng tâm. Mỗi predictor học điều chỉnh từ một mẫu.

> [!ex] Tính tay
> GT $40\times20$ so với anchor $50\times20$ cùng tâm có IoU $800/1000=0.8$. Đổi anchor thành $20\times40$ thì phần giao $20\times20$, IoU $400/1200=1/3$. Khoảng cách lần lượt là $0.2$ và $2/3$. Anchor đầu gần hơn dù diện tích không bằng GT.

Classifier được pretrain ở $224\times224$ rồi fine-tune ở $448\times448$ trước khi train detection. **Multi-scale training** cứ sau một số iteration lại đổi ngẫu nhiên kích thước input, trong khoảng 320 tới 608 pixel mỗi chiều. Cùng paper còn có **YOLO9000**, kết hợp ảnh có box của COCO và ảnh classification của ImageNet qua WordTree, một cây quan hệ class. Nhờ vậy model nhận được khoảng 9000 class. Ảnh chỉ gắn nhãn chó giúp học class, còn muốn học vị trí cần tín hiệu từ ảnh có box.

## YOLOv3 và YOLOv4

[YOLOv3](https://arxiv.org/abs/1804.02767) dùng Darknet-53, có residual connection để cộng lại tín hiệu từ layer trước. **Multi-scale detection** dự đoán ở ba độ phân giải trong cùng một lần chạy. Với input 416 và stride 32, 16, 8 ta có map cạnh 13, 26, 52. Map mịn có nhiều vị trí cho vật nhỏ. Mỗi class có logistic classifier riêng nên hai nhãn có thể cùng được điểm cao.

> [!ex] Tính tay
> Với 3 anchor mỗi vị trí, có $3(13^2+26^2+52^2)=10647$ box trước khi lọc. Mỗi anchor có class score riêng. Với 80 class thì mỗi vị trí có $3(5+80)=255$ số.

[YOLOv4](https://arxiv.org/abs/2004.10934) ghép feature qua SPP và một biến thể PANet để thông tin đi từ map thô tới mịn rồi ngược lại. **Mosaic augmentation** ghép bốn ảnh train vào một ảnh, chỉnh box theo từng mảnh. Cách này thuộc “bag of freebies”, nhóm kỹ thuật chỉ đổi cách train nên không tốn thêm gì lúc inference. Cùng nhóm này còn có Self-Adversarial Training (SAT), CmBN, DropBlock và CIoU loss. “Bag of specials” là các module nhỏ thêm vào kiến trúc, ví dụ Mish activation và SAM. Head của v4 vẫn dùng anchor ở ba scale như v3.

> [!warn] Darknet-53 hay CSPDarknet53
> Backbone của YOLOv3 là Darknet-53. Backbone của YOLOv4 là **CSPDarknet53**, tức Darknet-53 thêm Cross Stage Partial (CSP) connection. CSP tách một phần feature đi theo nhánh riêng rồi ghép lại, để gradient không phải chảy lặp lại qua cùng một chuỗi layer. Hai tên rất giống nhau nên dễ gán nhầm cho nhau.

## YOLOv5 tới YOLOv9

- **[YOLOv5](https://github.com/ultralytics/yolov5)** của Ultralytics không có paper chính thức. Nó có năm cỡ model (n, s, m, l, x), công cụ train và export sang ONNX, TFLite, TensorRT. Kiến trúc gần v4: backbone kiểu CSP, neck PANet, head dùng anchor, và tự tính anchor từ dataset (auto-anchor). Khi chuyển từ xe sang vật dài như bút, cần kiểm tra các anchor có còn hợp dữ liệu.
- **[YOLOv6](https://arxiv.org/abs/2209.02976)** của Meituan nhắm tới triển khai công nghiệp. Nó có backbone EfficientRep, neck Rep-PAN và decoupled head, tách nhánh classification và box regression. Một số block có nhiều nhánh khi train, gộp thành một convolution khi chạy. [YOLOv6 v3.0](https://arxiv.org/abs/2301.05586) thêm anchor-aided training, dùng nhánh có anchor hỗ trợ lúc train và giữ head anchor-free khi inference. Các thành phần khác gồm VariFocal loss, SIoU và GIoU loss, Task-Aligned Learning (TAL), self-distillation và module BiC trong neck.
- **[YOLOv7](https://arxiv.org/abs/2207.02696)** đề xuất E-ELAN để ghép feature từ nhiều nhánh và cách train có auxiliary head. Ví dụ một GT có thể cho nhánh phụ nhiều vị trí positive hơn nhánh chính. Nhánh phụ chỉ cần lúc train. YOLOv7 cũng dùng model scaling, tức chỉnh depth và width để có nhiều cỡ model.
- **[YOLOv8](https://docs.ultralytics.com/models/yolov8/)** của Ultralytics cũng không có paper chính thức. Nó dùng head anchor-free và decoupled, hỗ trợ nhiều task ngoài detection như segmentation. Vẫn có điểm tham chiếu trên map, nhưng không cần chọn sẵn box mẫu rộng 50 cao 20. Có thể mô tả box bằng bốn khoảng cách từ một điểm tới bốn cạnh.
- **[YOLOv9](https://arxiv.org/abs/2402.13616)** đề xuất GELAN để ghép feature và Programmable Gradient Information (PGI) để hỗ trợ gradient khi train. PGI có nhánh phụ reversible, cho phép khôi phục thông tin đi vào nhánh. Khi inference dùng nhánh chính.

> [!warn] Hai kiểu re-parameterization
> Paper YOLOv7 phân biệt hai kiểu. Kiểu model-level lấy trung bình weight của nhiều model, chẳng hạn nhiều bản cùng kiến trúc train trên dữ liệu khác nhau, hoặc nhiều checkpoint ở các iteration khác nhau. Thứ YOLOv7 lên kế hoạch dùng (planned re-parameterized convolution) là kiểu module-level: lúc train một block có nhiều nhánh, lúc inference gộp các nhánh thành một convolution tương đương về đại số. Chẳng hạn hai nhánh tuyến tính cùng input cho $2x$ và $3x$, cộng output được $5x$, nên weight gộp phải là tổng. Lấy trung bình sẽ ra $2.5x$, khác hàm ban đầu.

## YOLOv10, YOLO11 và YOLOv12

**[YOLOv10](https://arxiv.org/abs/2405.14458)** xử lý box trùng ngay từ cách gán target. Trong training, nhánh **one-to-many** có thể cho nhiều dự đoán cùng học một vật. Nhánh **one-to-one** chọn một dự đoán cho vật đó. Hai nhánh dùng matching metric nhất quán để ưu tiên các ứng viên tương tự. Khi inference chỉ dùng nhánh one-to-one nên có thể bỏ NMS. Các chỉnh sửa kiến trúc khác gồm: classification head nhẹ hơn, spatial-channel decoupled downsampling, rank-guided block design, large-kernel convolution và partial self-attention (PSA).

**[YOLO11](https://github.com/ultralytics/ultralytics/blob/main/ultralytics/cfg/models/11/yolo11.yaml)** là tên Ultralytics dùng cho bản hay được gọi là YOLOv11. Trong cấu hình detection, block C3k2 thay cho C2f của v8, còn C2PSA thêm attention. **Attention** cho một vị trí trộn thông tin từ các vị trí khác với trọng số phụ thuộc nội dung.

> [!warn] Hai chỗ dễ hiểu sai ở v10 và YOLO11
> - Ở YOLOv10, consistent matching metric chỉ làm hai nhánh đồng thuận nhiều hơn. Nó không bảo đảm hai nhánh luôn chọn chung một điểm tốt nhất hay xếp hạng giống hệt nhau, và cũng không bảo đảm hết sạch box trùng.
> - Ở YOLO11, file cấu hình trên xếp C2PSA ngay sau SPPF, ở cuối backbone. Neck bắt đầu sau đó.

**[YOLOv12](https://arxiv.org/abs/2502.12524)** dùng area attention, chia feature map thành các dải và tính attention riêng trong từng dải. R-ELAN ghép feature với residual connection ở cấp block để hỗ trợ training. YOLOv12 còn dùng FlashAttention, bỏ positional encoding và thêm một separable convolution $7\times7$ (“position perceiver”) để giữ thông tin vị trí.

![Một điểm trên map 8 nhân 8 có thể so với cả 64 vị trí hoặc chỉ 16 vị trí trong dải của nó.](figures/cv19j-attention.svg)

> [!ex] Tính tay
> Map $8\times8$ có 64 vị trí. Nếu mỗi vị trí so với mọi vị trí kể cả chính nó thì có $64^2=4096$ cặp có thứ tự. Chia thành 4 dải $2\times8$ còn $4\cdot16^2=1024$ cặp. Số cặp giảm còn một phần tư. Thời gian chạy cả model còn nhiều phần khác.

Khi chọn detector cho camera, đo trên đúng phần cứng, cùng độ phân giải và cùng cách tính AP. Với 25 frame mỗi giây, nếu xử lý tuần tự thì trung bình chỉ có $1000/25=40$ ms mỗi frame cho cả đọc ảnh, chạy model và post-processing. Detector chỉ cho box trên từng frame riêng lẻ. Bài [12](/learn/cv/12-multi-object-tracking) nối các box đó thành quỹ đạo của từng vật.

Tóm lại phần YOLO. YOLO coi detection là regression trong một lần chạy nên đạt real-time. Kiến trúc gồm backbone, neck và head, thay đổi theo từng bản. Bản mới thêm backbone mạnh hơn, feature fusion tốt hơn và training trick. Chọn model là đánh đổi giữa accuracy, tốc độ và phần cứng.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A YOLO v1 style detector uses $S=4$, $B=2$, $C=3$ on a $200\times200$ image. In column 2, row 1 (zero-based), predictor A gives $(x,y,w,h)=(0.2,0.6,0.2,0.1)$ and confidence 0.90. Predictor B has the same size and vertical centre but its centre is 4 pixels farther right. Its confidence is 0.675. The cell gives car probability 0.80 conditional on an object. A third car detection D elsewhere scores 0.80 and overlaps nothing.
> (a) Give the output shape and total number of candidate boxes. Decode A and B into corners and compute their car scores.
> (b) These are the only car candidates. Apply greedy NMS with a strict threshold of 0.50.
> (c) There are two GT cars in the test set. One has corners $(100,70,140,90)$. The other overlaps no prediction. Match at IoU $\ge0.50$. Give the ranked precision and recall, then all-points interpolated AP.

![Phóng to vùng có A và B. B gần GT hơn nhưng điểm thấp hơn A.](figures/cv19k-exam.svg)

## Lời giải

**(a)** Mỗi cell xuất $2\cdot5+3=13$ số. Shape $4\times4\times13$, tổng $16\cdot13=208$ số, $16\cdot2=32$ box. Cạnh cell $200/4=50$.

- A có tâm $(2.2\cdot50,1.6\cdot50)=(110,80)$, kích thước $40\times20$. Hai góc cho $A=(90,70,130,90)$. Điểm $0.90\cdot0.80=0.72$.
- Cộng 4 vào hai tọa độ ngang được $B=(94,70,134,90)$. Điểm $0.675\cdot0.80=0.54$.

**(b)** Thứ tự D, A, B. Giữ D vì nó đứng đầu, không loại được box nào. Giữ A. A và B giao nhau trên chiều rộng $130-94=36$, cùng cao 20. IoU $=720/(1600-720)=9/11>0.50$. Loại B.

**(c)** D là FP nên $(P,R)=(0,0)$. A giao GT trên diện tích $30\cdot20=600$. IoU $=600/(1600-600)=0.6$ nên A là TP. Lúc này $(P,R)=(1/2,1/2)$. GT thứ hai không được box nào tìm ra nên là FN, recall dừng ở $1/2$. Recall chỉ tăng một lần, từ 0 lên $1/2$, với envelope $1/2$. Vậy $AP=(1/2)(1/2)=0.25$.

Kiểm tra thêm, nếu còn B thì IoU với GT là $680/920=17/23\approx0.739$, cao hơn A. NMS không biết GT nên không thể dùng con số này để chọn.

> [!warn] Hay sai
> - Nhân cả $C$ với $B$ trong v1, hoặc nhầm 1470 số là 1470 box.
> - Nhân $w,h$ với kích thước cell. Nhầm cột với hàng.
> - Dùng box đã bị loại để loại tiếp box khác. Tính IoU với GT khi chạy NMS.
> - Chia recall cho số prediction, lấy trung bình các hàng precision làm AP, hoặc bỏ quên phần recall chưa đạt.
> - Lấy căn của hiệu thay vì hiệu hai căn. Tính class loss hai lần cho cùng cell.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải.

1. A single-scale SPPNet detector has 100 proposals and 64 channels. It pools at $1\times1$, $2\times2$ and $4\times4$. How many values does each RoI produce before the FC layers? How many full convolutional feature extractions are needed for SPPNet and for original R-CNN?
2. Three same-class boxes in score order are $A=(0,0,12,6)$, $B=(4,0,16,6)$ and $C=(5,0,17,6)$. Compute all pairwise IoUs. Which survive greedy NMS suppressing IoU $>0.50$? What changes with $\ge0.50$?
3. A class has three GT objects. The ranked results are FP, TP, TP, FP. List all precision-recall pairs and compute all-points interpolated AP. A second class has AP $2/3$. What is the two-class mAP?
4. A YOLO v1 style model has $S=5$, $B=3$, $C=4$. On a $500\times300$ image, column 1, row 3 gives $(x,y,w,h)=(0.5,0.25,0.2,0.2)$. Find the tensor shape, number of boxes and pixel corners. What is the dog score if confidence is 0.6 and conditional dog probability is 0.7?
5. In one occupied two-class YOLO v1 cell, both predictors have the correct centre and height. GT width is 0.09. Predicted widths are 0.04 and 0.16, with confidences 0.7 and 0.5 respectively. The class prediction is $(0.9,0.1)$ and the target is $(1,0)$. Which predictor wins? Compute this cell's loss with the original weights.

> [!sol] Câu 1
> Mỗi channel cho $1+4+16=21$ max. Mỗi RoI cho $21\cdot64=1344$ số. SPPNet chạy convolution chung một lần rồi pooling 100 RoI. R-CNN trích feature riêng 100 lần, dù có thể gom nhiều mẩu vào một batch.

> [!sol] Câu 2
> Cùng chiều cao nên chỉ chia độ dài ngang phần giao cho phần hợp. AB cho $8/16=1/2$, AC cho $7/17$, BC cho $11/13$. Với $>$, A không loại ai, rồi B loại C. Còn **A, B**. Với $\ge$, A loại B ngay. Còn **A, C**.

> [!sol] Câu 3
> $(P,R)$ lần lượt là $(0,0)$, $(1/2,1/3)$, $(2/3,2/3)$, $(1/2,2/3)$. Cả hai bước tăng recall đều dùng envelope $2/3$. Phần cuối bằng 0. $AP=2(1/3)(2/3)=4/9$. Vậy $\mathrm{mAP}=(4/9+2/3)/2=5/9$.

> [!sol] Câu 4
> $5B+C=19$, shape $5\times5\times19$, có $25\cdot3=75$ box. Cell rộng 100 cao 60. Tâm $(1.5\cdot100,3.25\cdot60)=(150,195)$, box rộng 100 cao 60. Hai góc $(100,165)$ và $(200,225)$. Điểm dog $0.6\cdot0.7=0.42$.

> [!sol] Câu 5
> IoU là $4/9$ và $9/16=0.5625$. Predictor 2 thắng dù confidence thấp hơn.
> $L_{\rm loc}=5(0.4-0.3)^2=0.05$.
> $L_{\rm conf}=(0.5-0.5625)^2+0.5(0.7)^2$ $=0.00390625+0.245=0.24890625$.
> $L_{\rm cls}=0.1^2+0.1^2=0.02$. Tổng $0.31890625$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Detection | Mỗi instance một class, box và score |
| Sliding window | Quét nhiều vị trí và scale. OverFeat đổi FC thành convolution |
| Selective Search | Ghép vùng kề theo color, texture, size, fill. Lưu cả vùng trung gian |
| R-CNN | Proposal, crop, CNN từng vùng, SVM, box regression, NMS |
| SPPNet | Dùng chung feature map, số bin cố định ở mỗi mức |
| IoU | Intersection chia union. Trừ phần giao một lần khi tính union |
| YOLO v1 | Cell chứa tâm, $B$ box dùng chung $C$ class score |
| Tensor | $S\times S\times(5B+C)$, VOC $7\times7\times30$ |
| Decode | $x,y$ theo cell. $w,h$ theo ảnh |
| Score | Confidence nhân conditional class probability |
| NMS | Giữ score cao nhất còn lại, bỏ box quá trùng, lặp |
| Matching | Cùng ảnh, cùng class, đủ IoU, mỗi GT dùng một lần |
| Precision | $TP/(TP+FP)$ |
| Recall | $TP/(TP+FN)$ |
| AP | All-points dùng $\sum\Delta R\,P_{\rm int}$ |
| mAP | Trung bình AP theo class, ghi rõ protocol |
| Loss v1 | Tâm, căn kích thước, confidence, class. $\lambda_{\rm coord}=5$, $\lambda_{\rm noobj}=0.5$ |
| Two-stage, one-stage | R-CNN tìm proposal rồi phân loại. YOLO và SSD dự đoán thẳng. DETR dùng Transformer |
| YOLO | v2 anchor, v3 ba scale, v4 CSPDarknet53, v8 anchor-free, v10 bỏ NMS, v12 area attention |

# Đi sâu hơn: Fast R-CNN và Faster R-CNN

Phần R-CNN để lại ba vấn đề. SPPNet mới sửa vấn đề thứ nhất: convolution chạy một lần cho cả ảnh. Hai vấn đề còn lại, training nhiều giai đoạn và SVM post-hoc không cập nhật được CNN, được Fast R-CNN (Girshick, 2015) giải quyết. Khi đó bước tìm proposal lại thành phần chậm nhất, và Faster R-CNN (Ren et al., 2015) thay Selective Search bằng một network. Ba paper này nối liền nhau: mỗi bước sửa đúng một chỗ yếu của bước trước. Faster R-CNN đến nay vẫn là khung chuẩn của two-stage detector.

## Fast R-CNN

SPPNet đã chia sẻ convolution nhưng vẫn train SVM riêng. [Fast R-CNN](https://arxiv.org/abs/1504.08083) dùng **RoI pooling**, gần như SPP một mức. Trên hình pooling ở trên, nếu yêu cầu output $2\times2$ thì chỉ giữ bốn số $6,8,9,7$, bỏ mức $1\times1$. Sau FC có hai nhánh cùng train bằng một multi-task loss, một nhánh softmax cho class kể cả background, một nhánh chỉnh box cho foreground. Gradient đi qua RoI pooling về CNN. Với VGG16, mỗi RoI được pool về lưới $7\times7$ trên từng channel.

**Lấy mẫu theo ảnh.** Phần SPPNet đã nói vì sao backpropagation qua convolution tốn khi mỗi RoI đến từ một ảnh khác. Fast R-CNN lấy ít ảnh và nhiều RoI trong mỗi ảnh. Paper dùng mini-batch 2 ảnh, mỗi ảnh 64 RoI, tổng 128 RoI. Các RoI cùng ảnh dùng chung một feature map, nên convolution chỉ phải forward và backward hai lần cho cả mini-batch. Khoảng 25% RoI là foreground, tức có IoU với một GT từ 0.5 trở lên. Phần còn lại là background, với IoU lớn nhất nằm trong khoảng $[0.1,0.5)$.

**Multi-task loss.** Mỗi RoI có class đúng $u$, với $u=0$ là background, và box target $v$. Nhánh class cho phân phối xác suất $p$ qua softmax. Nhánh box cho bốn số $t^u$ ứng với class $u$. Hai nhánh được train cùng lúc bằng một loss:

$$
L=-\log p_u+\lambda\,[u\ge1]\sum_{k\in\{x,y,w,h\}}\operatorname{smooth}_{L_1}(t^u_k-v_k).
$$

Ký hiệu $[u\ge1]$ bằng 1 khi RoI là foreground và bằng 0 khi là background. Background không có box nên không có localization loss. Paper dùng $\lambda=1$. Hàm smooth L1 là

$$
\operatorname{smooth}_{L_1}(d)=\begin{cases}0.5d^2, & |d|<1,\\ |d|-0.5, & \text{otherwise.}\end{cases}
$$

Gần 0 hàm này giống squared loss nên mượt. Xa 0 nó tăng tuyến tính, derivative không vượt quá 1, nên một target lệch lớn không kéo gradient lên quá mạnh. R-CNN và SPPNet dùng L2 loss cho box regression, nhạy hơn với các target lệch xa như vậy.

> [!ex] Tính tay
> Một RoI car có $p_{\rm car}=0.8$ và độ lệch $t^u-v=(0.2,-0.4,0,3)$. Phần class là $-\ln0.8\approx0.223$. Phần box là $0.02+0.08+0+2.5=2.6$. Tổng $L\approx2.823$. Nếu dùng $0.5d^2$ cho cả bốn số thì phần box là $4.6$, và derivative theo số cuối là 3 thay vì 1.

Không còn SVM, không còn lưu feature ra đĩa, cả network train trong một giai đoạn. Theo paper, với VGG16, Fast R-CNN train nhanh hơn R-CNN 9 lần và chạy test nhanh hơn 213 lần. So với SPPNet, nó train nhanh hơn 3 lần và test nhanh hơn 10 lần. Proposal vẫn do thuật toán bên ngoài như Selective Search cung cấp.

## Faster R-CNN

Khi chấm một proposal đã rẻ thì bước tìm proposal trở nên đáng kể. [Faster R-CNN](https://arxiv.org/abs/1506.01497) cho **Region Proposal Network** (RPN) dùng luôn feature map chung. Mỗi vị trí có nhiều anchor. RPN dự đoán **objectness** (có vật hay chỉ background) và bốn điều chỉnh cho mỗi anchor. Decode, lọc và chạy NMS để lấy proposal. Head thứ hai mới xét class cụ thể và chỉnh tiếp box.

![RPN thử nhiều anchor cùng tâm. Sau khi chỉnh và lọc, mỗi proposal lấy feature từ map chung để phân loại.](figures/cv19l-rpn.svg)

> [!ex] Tính tay
> Ba scale và ba aspect ratio cho 9 anchor mỗi vị trí. Trên map $20\times30$ có $20\cdot30\cdot9=5400$ anchor trước khi lọc. RPN gốc dùng hai logit (điểm trước softmax) cho object và background, nên mỗi vị trí có 18 logit và $9\cdot4=36$ số chỉnh box.

**Mã hóa box theo anchor.** Bốn số chỉnh box không phải tọa độ pixel. Với anchor có tâm $(x_a,y_a)$ và kích thước $w_a\times h_a$, target cho GT có tâm $(x,y)$ và kích thước $w\times h$ là

$$
t_x=\frac{x-x_a}{w_a},\quad t_y=\frac{y-y_a}{h_a},\quad
t_w=\log\frac{w}{w_a},\quad t_h=\log\frac{h}{h_a}.
$$

Chia độ lệch tâm cho kích thước anchor để anchor to hay nhỏ đều học cùng một độ lệch tương đối. Lấy log của tỉ số kích thước để box gấp đôi anchor và box bằng nửa anchor cách đều 0, một bên $+0.693$, một bên $-0.693$. Cách mã hóa này có từ box regression của R-CNN, Fast R-CNN cũng dùng nó.

> [!ex] Tính tay
> Anchor có tâm $(100,100)$, kích thước $128\times64$. GT có tâm $(116,92)$, kích thước $160\times64$. Target là $t_x=16/128=0.125$, $t_y=-8/64=-0.125$, $t_w=\ln1.25\approx0.223$, $t_h=\ln1=0$. Decode ngược lại: $x=x_a+t_xw_a=116$ và $w=w_ae^{t_w}=160$.

**Gán nhãn anchor khi train.** Một anchor là positive nếu có IoU lớn hơn 0.7 với một GT nào đó, hoặc là anchor có IoU cao nhất với một GT. Điều kiện thứ hai bảo đảm GT nào cũng có ít nhất một anchor. Một anchor là negative nếu IoU dưới 0.3 với mọi GT. Các anchor còn lại không tham gia loss. Mỗi ảnh lấy 256 anchor, positive và negative theo tỉ lệ tối đa 1:1. Khi chạy, proposal sau decode được NMS với threshold 0.7 rồi mới đưa sang head thứ hai. Với VGG16, cả hệ thống chạy khoảng 5 frame mỗi giây trên GPU.

# Đi sâu hơn: cùng bảng, khác AP

Phần AP ở trên dùng all-points interpolation. Đó không phải cách duy nhất. Cùng một bảng xếp hạng có thể cho những con số AP khác nhau tùy protocol, nên một con số AP chỉ có nghĩa khi đi kèm cách tính. Ta tính lại bảng năm detection ở trên theo hai protocol hay gặp nhất, VOC 2007 và COCO.

**VOC 2007** lấy precision envelope tại 11 mức recall $0,0.1,\ldots,1$ rồi lấy trung bình. Trên bảng năm detection, các mức 0 tới 0.2 có 3 giá trị bằng 1, từ 0.3 tới 0.7 có 5 giá trị bằng 0.6, ba mức còn lại bằng 0.

$$
AP_{11}=\frac{3\cdot1+5\cdot0.6+3\cdot0}{11}
=\frac6{11}\approx0.5455.
$$

All-points cho 0.55 vì dùng bề rộng thật của từng bước recall. Cả hai đều khác cách chỉ lấy trung bình precision tại các TP, $(1+1/2+3/5)/3=0.70$, vốn còn quên chia cho đủ bốn GT.

**COCO bounding box AP** mặc định dùng 101 mức recall từ 0 tới 1 cách nhau 0.01. Lặp matching cho 10 IoU threshold từ 0.50 tới 0.95 cách nhau 0.05. Chẳng hạn IoU 0.78 qua 0.75 nhưng trượt 0.80. AP chính lấy trung bình trên các mức recall, IoU và class hợp lệ, với mọi kích thước vật và giới hạn mặc định 100 detection mỗi ảnh. AP50 chỉ lấy mức IoU 0.50. Vì vậy cần ghi cả protocol khi so kết quả.

# Đọc thêm

- Uijlings et al., [Selective Search for Object Recognition](https://doi.org/10.1007/s11263-013-0620-5), IJCV 2013.
- Sermanet et al., [OverFeat: Integrated Recognition, Localization and Detection using Convolutional Networks](https://arxiv.org/abs/1312.6229), ICLR 2014.
- Girshick et al., [Rich Feature Hierarchies for Accurate Object Detection and Semantic Segmentation](https://arxiv.org/abs/1311.2524), CVPR 2014.
- He et al., [Spatial Pyramid Pooling in Deep Convolutional Networks for Visual Recognition](https://arxiv.org/abs/1406.4729), ECCV 2014.
- Redmon et al., [You Only Look Once: Unified, Real-Time Object Detection](https://arxiv.org/pdf/1506.02640), CVPR 2016, mục 2.2 về training.
- Girshick, [Fast R-CNN](https://arxiv.org/abs/1504.08083), ICCV 2015. Ren et al., [Faster R-CNN](https://arxiv.org/abs/1506.01497), NeurIPS 2015.
- Nên đọc thêm các paper YOLO9000, YOLOv3, YOLOv4, YOLOv7, YOLOv9 (đã dẫn link ở trên) và bài tổng quan của Jegham et al., YOLO Evolution: A Comprehensive Benchmark and Architectural Review of YOLOv12, YOLO11, and Their Previous Versions, 2025.
- [PASCAL VOC 2010 Development Kit](https://www.robots.ox.ac.uk/~vgg/projects/pascal/VOC/voc2010/htmldoc/), [VOC evaluation code](https://github.com/rbgirshick/py-faster-rcnn/blob/master/lib/datasets/voc_eval.py), [COCO evaluation code](https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py).
