---
title: "CV 6: Global features"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Global features"
summary: "Bài này so sánh global feature với local feature, rồi tính tay colour histogram, correlogram, colour moments và LBP cho face recognition."
lang: "vi"
translation: "cv/6-global-features-en"
---

Bạn dùng ảnh một chiếc áo để tìm những mẫu tương tự. Nửa trên áo màu cam, nửa dưới màu xanh. Máy tìm về một chiếc áo ca rô cũng đúng hai màu ấy, mỗi màu chiếm nửa ảnh. Nếu chỉ đếm pixel theo màu thì máy có lý. Bài này đi từ cách đếm đó tới cách ghi lại màu nào nằm gần màu nào, tóm tắt màu bằng vài con số, rồi dùng **Local Binary Pattern** để phân biệt texture trên khuôn mặt.

> [!key] Bài này cần gì
> Bài [0.3](/learn/cv/0-3-probability-statistics) về conditional probability, mean và variance, [0.5](/learn/cv/0-5-digital-images-convolution) về pixel, channel và sliding window, [5](/learn/cv/5-similarity-measures) về cách so hai vector. Ở **mức A**, bạn nên tự tính được bằng tay. **Mức B** cần hiểu và nhớ. Với **mức C**, đọc để nắm ý chính.

> [!tip] Lộ trình
> Ta phân biệt global feature với local feature rồi thử đổi chỗ các pixel trên hai chiếc áo. Colour histogram có nhận ra sự thay đổi ấy không? Ta dùng correlogram để kiểm tra màu nào nằm gần màu nào. Tiếp đó, ta tính ba colour moments cho mỗi channel, trước trên cả ảnh rồi trên từng vùng. Với LBP, ta đi từ một bit đến histogram của các uniform pattern và vector mô tả cả khuôn mặt. Sau thẻ ghi nhớ, ta đi sâu hơn vào circular mean cho hue và multiresolution LBP.

# Global feature và local feature (mức B)

Muốn tìm ảnh giống một ảnh mẫu (**query**), ta có thể lưu sẵn vài số đo cho mỗi ảnh trong kho. Mỗi số đo như tỉ lệ pixel màu cam là một **feature**. Dãy số dùng để mô tả ảnh hay một phần ảnh gọi là **descriptor**. Khi có query, tính descriptor theo cùng cách rồi xếp các ảnh theo độ giống. Đó là **image retrieval**.

- **Global feature** mô tả cả ảnh hay cả vật đã cắt ra. Chẳng hạn mỗi chiếc áo cho một vector gồm hai số. Nền lọt vào ảnh cũng góp vào hai số đó.
- **Local feature** gắn với một vị trí và vùng nhỏ quanh đó (**patch**). Một **detector** có thể chọn góc (**corner**) hay một đốm nổi bật (**blob**). Sau đó một **descriptor** như SIFT hoặc SURF mô tả patch quanh điểm đã chọn. Khi áo bị che một phần, vẫn có thể so những patch còn thấy được.

![Hai ảnh X và Y có cùng số pixel A và B. Chỉ nhìn patch 2 × 2 ở góc trên trái là phân biệt được chúng.](figures/cv16a-histogram.svg)

> [!ex] Tính tay
> Gọi cam là A, xanh là B. Đếm theo thứ tự $(A,B)$ trên cả ảnh $4\times4$ thì cả X và Y đều cho $(8,8)$. Trong patch đánh dấu, X cho $(4,0)$ còn Y cho $(2,2)$. Cùng một phép đếm, đổi vùng đếm là đổi thông tin giữ lại.

Giả sử ta che khuất góc trên trái của chiếc áo. Khi đếm trên cả ảnh, phần bị che làm đổi tỉ lệ màu trong vector. Khi mô tả từng patch riêng, ta còn có thể tìm những patch khớp nhau ở phần áo nhìn thấy. Bảng dưới so sánh hai cách tổ chức descriptor ấy.

| | Global feature | Local feature |
|---|---|---|
| Vị trí | có thể gộp nhiều vị trí vào một số đo | mỗi descriptor đi kèm vị trí của patch |
| Ví dụ | colour histogram, HOG của cả vùng, histogram của LBP code | corner hoặc blob detector, rồi dùng SIFT hoặc SURF cho từng patch |
| Mô tả cái gì | cả ảnh hoặc cả vùng đã cắt | một patch nhỏ quanh một điểm |
| Số vector mỗi ảnh | một | nhiều, mỗi điểm một vector |
| Vật bị che, nền lộn xộn | dễ sai vì mọi pixel đều góp vào | vẫn so được các patch còn thấy |
| Matching | so hai vector | so nhiều cặp descriptor |

Corner và blob đã học ở [bài 3](/learn/cv/3-corners-blobs). Ta sẽ tạo một vector cho cả ảnh theo bốn cách. Colour histogram, colour correlogram và colour moments đều dựa vào màu. Cách thứ tư bắt đầu bằng một LBP code tại mỗi pixel rồi đếm các code để mô tả texture.

> [!warn] Global vẫn có thể giữ vị trí
> **HOG** (Histogram of Oriented Gradients) gom các hướng gradient thành histogram trong từng cell nhỏ. Khi ghép các histogram đã normalize theo thứ tự cell, ta được một descriptor cho cả window. Đổi chỗ hai cell có histogram khác nhau sẽ làm đổi vector ấy. LBP cũng bắt đầu bằng phép đo tại từng pixel. Cách gộp các phép đo quyết định ta giữ được bao nhiêu thông tin về vị trí.

# Colour histogram (mức A)

## Từ màu tới bin

Mỗi màu được một bộ đếm, gọi là **bin**. Nếu dành một bin cho mỗi bộ RGB với 8 bit mỗi channel thì cần $256^3=16\,777\,216$ bin. Hai màu đỏ chỉ khác một đơn vị cũng rơi vào hai bin khác nhau. Ta thường gom các màu gần nhau trước, gọi là **colour quantisation**.

Ví dụ chia mỗi channel thành 8 khoảng rộng 32, đánh số từ 0. Pixel $(250,65,31)$ vào bin $(7,2,0)$ vì chia từng số cho 32 rồi lấy phần nguyên. Có $8^3=512$ bin cho **joint histogram** này. Đếm riêng từng channel chỉ cần $3\cdot8=24$ bin nhưng mất thông tin ba giá trị nào đi cùng nhau ở một pixel.

> [!def] Count và normalized histogram
> Gọi $I_{C_i}$ là tập pixel thuộc màu $C_i$ sau quantisation và $N$ là tổng số pixel. Chọn đều một pixel $p$ trong ảnh. Có $h_{C_i}$ cách chọn trúng màu $C_i$ trong $N$ cách.
>
> $$
> h_{C_i}(I)=|I_{C_i}|,\qquad H_{C_i}(I)=\frac{h_{C_i}(I)}{N}=\Pr(p\in I_{C_i}).
> $$

Một pixel chỉ vào một bin. Vì vậy tổng các count là $\sum_i h_{C_i}=N$. Với ảnh vuông cạnh $n$ pixel, $N=n^2$. Chia từng count cho $N$ thì được $\sum_i H_{C_i}=1$, đúng bằng tổng probability của mọi màu. Chỉ đưa mỗi bin về khoảng $[0,1]$ chưa đủ. Chia $(8,8)$ cho bin lớn nhất được $(1,1)$, tổng bằng 2. Chia cho 16 mới được $(1/2,1/2)$.

## Histogram matching

Muốn so hai ảnh qua histogram, trước hết phải dùng cùng colour space, cùng ranh giới và cùng thứ tự bin. Trong hai công thức sau, $h_i,h_j$ là hai vector đã normalize, mỗi vector có $K$ bin. Ta có thể đo phần màu hai ảnh không có chung, hoặc xét độ lệch của từng bin so với tổng của chính bin đó. [Bài 5](/learn/cv/5-similarity-measures) giải thích chi tiết hai distance này.

$$
\mathrm{histint}(h_i,h_j)=1-\sum_{m=1}^{K}\min\big(h_i(m),h_j(m)\big),
$$

$$
\chi^2(h_i,h_j)=\frac12\sum_{m=1}^{K}\frac{\big(h_i(m)-h_j(m)\big)^2}{h_i(m)+h_j(m)}.
$$

Tổng các min là **histogram intersection**, tức phần chung của hai histogram. Phần chung càng lớn thì hai ảnh càng giống, nên ta lấy $1$ trừ phần chung để được distance **histint**. Công thức này cần normalized histogram, khi đó histint nằm trong $[0,1]$.

**Chi-square** chia bình phương độ lệch của mỗi bin cho tổng hai giá trị ở bin đó. Cùng một độ lệch sẽ bị phạt nặng hơn ở bin nhỏ. Bin cùng bằng 0 ở hai ảnh thì bỏ qua, coi như đóng góp 0. Đây chính là chi-square của bài 5: thay $m=(p+q)/2$ vào công thức ở đó là ra hệ số $1/2$.

> [!ex] Tính tay
> So X với ảnh Z có 4 A và 12 B. Hai vector là $(1/2,1/2)$ và $(1/4,3/4)$. Phần chung bằng $1/4+1/2=3/4$, nên histint bằng $1/4$. Hai bin đều lệch $1/4$, nhưng chi-square phạt bin A nặng hơn vì tổng của nó nhỏ hơn.
>
> $$
> \chi^2(X,Z)=\frac12\left(\frac{1/16}{3/4}+\frac{1/16}{5/4}\right)=\frac1{15}.
> $$
>
> So X với Y thì cả hai distance đều bằng 0. Mọi hoán vị pixel đều giữ nguyên histogram.

Vì sao cách đếm này có ích cho image retrieval? Nếu chiếc áo dịch sang bên hay xoay trong ảnh mà các pixel chỉ đổi chỗ, histogram vẫn giữ nguyên. Ta vẫn tìm được chiếc áo dù nó nằm ở vị trí khác. Nhưng cả việc đổi hai nửa màu thành các ô ca rô cũng chỉ là đổi chỗ pixel. Nhìn X và Y, ta thấy histogram giữ lại tỉ lệ mỗi màu nhưng làm mất thông tin về vị trí. Trong ảnh thật, phép xoay có thể cần interpolation hoặc làm một phần áo ra ngoài khung. Cả hai đều có thể làm đổi số pixel mỗi màu.

# Colour correlogram (mức A)

Ở X, đứng trên một pixel A rồi bước sang phải một ô, nếu còn trong ảnh thì luôn gặp A. Ở Y, bước đó luôn gặp B. **Colour correlogram** gom kết quả của những bước như vậy trên cả ảnh, tách riêng từng khoảng cách $k$. Với mỗi màu xuất phát, ta đọc được từ bảng những màu thường gặp ở điểm đến. So sánh các bảng, ta thấy mối liên hệ giữa hai màu thay đổi ra sao theo khoảng cách.

Ta làm hai bước. Trước hết, với mỗi pixel $p_1$, dùng chessboard distance để liệt kê các pixel $p_2$ cách nó đúng $k$. Sau đó đếm các cặp theo màu ở hai đầu để tính conditional probability. Chọn cùng màu ở hai đầu sẽ cho ta một cách đo xem màu đó có tụ thành từng mảng hay không.

## Chessboard distance

Theo Euclidean distance, ô kề ngang cách tâm 1 còn ô kề chéo cách tâm $\sqrt2$. Nếu muốn cả hai cùng thuộc vòng đầu tiên quanh $p_1$, ta có thể đếm số bước đi trên lưới. Với cách đếm sau, $k$ luôn là số nguyên và các vị trí $p_2$ cách tâm đúng $k$ nằm trên một vòng vuông.

Quân vua đi được một ô theo chiều ngang, dọc hoặc chéo. Nếu cần sang ngang 3 ô và xuống 2 ô, đi chéo 2 bước rồi ngang 1 bước là tới. Số bước ít nhất bằng độ lệch lớn hơn trong hai trục. Với $p=(p_x,p_y)$ và $q=(q_x,q_y)$, ta có

$$
D(p,q)=\max(|p_x-q_x|,|p_y-q_y|).
$$

![Vòng k = 1 có 8 vị trí, vòng k = 2 có 16. Ở góc ảnh chỉ còn 3 pixel hợp lệ trên vòng đầu.](figures/cv16b-rings.svg)

Hai ô kề chéo cách nhau $\sqrt{2}$ theo Euclidean distance nhưng chỉ cách 1 theo chessboard distance. Ta lấy **đúng** $D=k$. Bỏ hình vuông bên trong khỏi hình vuông cạnh $2k+1$ thì số vị trí trên một vòng đầy đủ là

$$
(2k+1)^2-(2k-1)^2=8k,\qquad k=1,2,\ldots
$$

## Conditional probability và autocorrelogram

Chọn đều một **ordered pair** $(p_1,p_2)$ trong các cặp pixel của ảnh. Chỉ giữ những cặp bắt đầu ở màu $C_i$ và cách nhau đúng $k$. Trong các cặp còn lại, tỉ lệ kết thúc ở màu $C_j$ là một ô của bảng.

$$
\gamma^{(k)}_{C_i,C_j}(I)=
\Pr\big(p_2\in I_{C_j}\mid p_1\in I_{C_i},\,D(p_1,p_2)=k\big).
$$

Gọi $N_{ij}^{(k)}$ là số cặp đi từ $C_i$ tới $C_j$ ở khoảng cách đó. Cộng cả hàng $i$ ra số cặp hợp lệ bắt đầu ở $C_i$. Vậy $\gamma_{C_i,C_j}^{(k)}=N_{ij}^{(k)}/\sum_t N_{it}^{(k)}$. Cặp A tới B và cặp B tới A được đếm riêng. Số cặp hai chiều bằng nhau, nhưng mẫu số hai hàng có thể khác nhau.

> [!def] Autocorrelogram
> Chỉ giữ đường chéo $i=j$, tức đi từ màu nào lại gặp màu đó. Huang và cộng sự viết $\alpha_{C_i}^{(k)}=\gamma_{C_i,C_i}^{(k)}$. Với $m$ màu và $d$ khoảng cách, từ $m^2d$ số còn $md$ số. Ví dụ 512 màu và 5 khoảng cách cho $1\,310\,720$ và $2\,560$ số.

> [!warn] Ký hiệu khác nhau
> Ở góc ảnh, vòng đầu tiên có 8 vị trí nhưng chỉ có 3 pixel trong ảnh. Ta tính 3 hay 8 lần thử? Khi chọn đều trong các cặp hợp lệ như trên, tâm ở góc góp 3 lần thử. Trong phép tính của Huang và cộng sự (1997), mỗi tâm góp đủ $8k$ lần thử. Gọi giá trị cùng màu theo cách đếm cả vòng là $\gamma_{C_i}^{(k)}$ và viết $|p_1-p_2|$ cho chessboard distance.
>
> $$
> \gamma^{(k)}_{C_i}(I)=\frac{\sum_{p_1\in I_{C_i}}\big|\{p_2\in I_{C_i}:|p_1-p_2|=k\}\big|}{h_{C_i}(I)\times 8k}.
> $$
>
> Tử số chính là $N_{ii}^{(k)}$, số ordered pair cùng màu ở khoảng cách $k$. Mẫu số coi như tâm nào cũng có đủ $8k$ vị trí trên vòng. Vị trí rơi ra ngoài ảnh vẫn tính là một lần thử và không trúng màu nào. Có $h_{C_i}$ tâm nên tổng số lần thử là $h_{C_i}8k$.
>
> Với cả hai cách, ta đã cố định $|p_1-p_2|=k$ trước khi xét màu của $p_2$. Vì thế khoảng cách nằm **sau** dấu điều kiện trong công thức probability. Nếu chọn hai pixel bất kỳ rồi mới kiểm tra cả khoảng cách lẫn màu đích, ta đã đổi tập các lần thử.
>
> Khi mọi vòng nằm trọn trong ảnh, chia cho $h_{C_i}8k$ và chia cho tổng hàng cho cùng kết quả. Sát biên, chia cho cả vòng sẽ cho giá trị nhỏ hơn nếu tử số dương. Chọn một quy tắc xử lý biên cho cả query lẫn các ảnh trong kho. Nếu tổng hàng bằng 0, conditional probability không xác định. Có thể quy ước lưu 0 cho ô đó, miễn áp dụng giống nhau cho cả kho ảnh.

## Tính đủ bảng cho ảnh 4 × 4

![Ở mỗi ô A, số trước dấu gạch là số A kề nó, số sau là tổng số pixel kề trong ảnh. Cộng riêng hai nhóm số.](figures/cv16c-pairs.svg)

> [!ex] Tính tay với X, k = 1
> Đánh số hàng và cột từ 1. Tại $(1,1)$ có 3 A. Tại $(2,2)$ có 3 A phía trên, 2 A cùng hàng và 3 B phía dưới. Ta ghi $3/3$ và $5/8$ vào hai ô đó.
>
> Hàng 1 có $3+5+5+3=16$ cặp A tới A trong 16 cặp. Hàng 2 có $3+5+5+3=16$ trong $5+8+8+5=26$ cặp. Vậy $N_{AA}=32$ và $N_{AB}=42-32=10$. Lật X theo chiều trên dưới rồi đổi tên A và B thì ta lại có X, nên hàng B là $(10,32)$.
>
> Kiểm tra cả ảnh có 4 góc, 8 ô biên khác và 4 ô trong. Tổng $4\cdot3+8\cdot5+4\cdot8=84$ đúng bằng $42+42$.

Ở Y, chỉ đi chéo mới gặp lại A. Có 2 tâm A ở góc, 4 ở biên còn lại và 2 bên trong. Số cặp A tới A bằng $2\cdot1+4\cdot2+2\cdot4=18$, tới B bằng $42-18=24$. Hai màu đổi vai khi lật ngang. Chia từng hàng cho 42, theo thứ tự A, B cho cả hàng và cột, được

$$
\gamma^{(1)}(X)=\frac1{42}\begin{bmatrix}32&10\\10&32\end{bmatrix},
\quad
\gamma^{(1)}(Y)=\frac1{42}\begin{bmatrix}18&24\\24&18\end{bmatrix}.
$$

Mỗi hàng có tổng 1. Lấy đường chéo được $(16/21,16/21)$ và $(3/7,3/7)$. Nếu tính **cả vòng**, ta chia cho $h_{C_i}$ nhân $8k$, tức $8\cdot8=64$ cho mỗi màu vì mỗi màu có 8 pixel và $k=1$. Hai vector thành $(1/2,1/2)$ và $(9/32,9/32)$. Cả hai cách đều cho thấy A hay đi với A hơn ở X.

**Đổi sang $k=2$.** Ở X, từ mỗi A có đúng hai A cách 2 cột, mỗi hàng cam một ô. Ở Y, từ mỗi A có một A cách 2 cột, một A cách 2 hàng và một A cách cả 2 hàng lẫn 2 cột. Mẫu số khi đếm cả vòng bây giờ là $8\cdot16=128$. Vậy X được $16/128=1/8$, Y được $24/128=3/16$. Thứ tự đã đảo. Một giá trị $k$ chỉ cho thấy một phần của hoa văn.

## Matching và chi phí (mức B)

Một chênh lệch nhỏ ở màu hiếm có thể đáng chú ý hơn cùng chênh lệch ấy ở màu rất phổ biến. Để tính đến điều đó khi so hai ảnh $I$ và $I'$, ta dùng **relative distance**. Mỗi hạng là độ lệch tuyệt đối chia cho 1 cộng tổng hai giá trị. Với histogram, cộng qua $m$ màu. Với autocorrelogram, cộng qua cả $m$ màu và $d$ khoảng cách.

$$
|I-I'|_h=\sum_{i=1}^{m}\frac{|h_{C_i}(I)-h_{C_i}(I')|}{1+h_{C_i}(I)+h_{C_i}(I')},
$$

$$
|I-I'|_\gamma=\sum_{i=1}^{m}\sum_{k=1}^{d}\frac{|\gamma^{(k)}_{C_i}(I)-\gamma^{(k)}_{C_i}(I')|}{1+\gamma^{(k)}_{C_i}(I)+\gamma^{(k)}_{C_i}(I')}.
$$

Chia cho tổng để cùng một độ lệch đóng góp ít hơn khi hai số đều lớn. Số 1 ở mẫu giữ cho phép chia không bao giờ gặp mẫu 0. Vì có số 1 này, kết quả phụ thuộc thang đo: dùng count hay tần suất sẽ ra số khác nhau. Giữ một thang cho cả kho ảnh.

> [!ex] Tính tay
> So X với Y, chỉ dùng $k=1$ và mẫu số 64 khi đếm cả vòng. Hai autocorrelogram là $(1/2,1/2)$ và $(9/32,9/32)$. Mỗi màu lệch $1/2-9/32=7/32$, mẫu là $1+1/2+9/32=57/32$, nên đóng góp $(7/32)/(57/32)=7/57$. Tổng hai màu là $14/57\approx0.246$. Cùng phép so trên hai histogram cho 0. Correlogram đã phân biệt được áo hai nửa với áo ca rô.

Trong ba lần thử image retrieval của Xiaoguang Feng (2002), mỗi query dùng 512 màu sau colour quantisation. Ta so hai cách xếp hạng bằng cách tìm vị trí của ảnh đích trong mỗi danh sách. Hạng càng gần 1 thì người tìm càng sớm thấy ảnh cần tìm.

- Ảnh test giống ảnh trong kho (kho 300 ảnh): cả hai feature đều trả về ảnh giống ở các hạng đầu.
- Nền của ảnh test khác nền ảnh trong kho: ảnh cần tìm đứng thứ 1 với correlogram, thứ 48 với histogram.
- Kích thước vật khác nhau: thứ 1 với correlogram, thứ 31 với histogram.

Để chọn giữa hai descriptor, hãy xét số phép đếm, độ ổn định của thứ hạng và thông tin còn lại sau khi đếm.

1. Correlogram tốn nhiều tính toán hơn colour histogram. Histogram chỉ cần một lần tăng bộ đếm cho mỗi pixel. Duyệt trực tiếp hai vòng $k=1,2$ phải thử $8+16=24$ vị trí cho mỗi tâm.
2. Trong hai lần thử có thay đổi nền hoặc kích thước vật, correlogram **robust** hơn. Ảnh đích vẫn đứng đầu dù histogram xếp nó sau nhiều ảnh khác.
3. Correlogram mô tả phân bố toàn cục của thông tin không gian gắn với màu. Nó vẫn là global feature, một vector cho cả ảnh.

Đây là kết quả của vài query cụ thể, không phải một bảo đảm. Phóng to một hoa văn cũng làm đổi khoảng cách giữa các màu, nên correlogram với $k$ cố định vẫn có thể đổi.

# Colour moments (mức A)

Một histogram 512 bin có thể rất thưa nếu ảnh ít màu. Nếu chỉ cần biết giá trị của một channel thường ở đâu, trải rộng bao nhiêu và lệch về phía nào, ta có thể giữ ba số. Tính riêng cho R, G, B thì cả ảnh chỉ tốn 9 số.

## Mean, standard deviation, skewness

Gọi $p_j^C$ là giá trị channel $C$ tại pixel thứ $j$, với $N>1$. **Mean** $E_C$ là mức mà ta nhận được nếu chia đều tổng giá trị của channel cho mọi pixel.

$$
E_C=\frac1N\sum_{j=1}^N p_j^C.
$$

Đặt $\delta_j=p_j^C-E_C$. Cộng các $\delta_j$ luôn ra 0. Muốn đo độ phân tán, bình phương trước khi cộng để hai phía khỏi triệt tiêu, rồi lấy căn để về cùng đơn vị. Muốn giữ cả dấu, dùng lũy thừa ba. Một giá trị nằm xa mean sẽ góp rất nhiều vào tổng này. Ta dùng cùng mẫu số $N-1$ cho hai tổng. Căn bậc hai cho **sample standard deviation**. Căn bậc ba giữ dấu của tổng lập phương và cho số đo **skewness** cùng đơn vị với channel.

$$
\sigma_C=\sqrt{\frac{\sum_j\delta_j^2}{N-1}},
\qquad
s_C=\sqrt[3]{\frac{\sum_j\delta_j^3}{N-1}}.
$$

![Mỗi chấm là một pixel. Hai channel có mean 3 và standard deviation 2. Pixel nằm xa nhất đổi phía nên s đổi dấu.](figures/cv16d-moments.svg)

> [!ex] Tính tay
> Với $[2,2,2,6]$, $E=12/4=3$. Các độ lệch là $[-1,-1,-1,3]$. Tổng bình phương $1+1+1+9=12$ nên $\sigma=\sqrt{12/3}=2$. Tổng lập phương $-1-1-1+27=24$ nên $s=\sqrt[3]{24/3}=2$.
>
> Với $[0,4,4,4]$, độ lệch là $[-3,1,1,1]$. Tổng bình phương vẫn là 12, tổng lập phương bằng $-24$. Lấy căn bậc ba thực được $s=-2$. Mean và standard deviation đã bỏ sót sự khác biệt này.

> [!warn] Ký hiệu khác nhau
> Cách tính trên dùng $N-1$ cho cả hai tổng. Stricker và Orengo (1995) và Noah Keen trong *Color Moments* (2005) dùng mẫu số $N$. Viết $m_r=\sum_j\delta_j^r/N$ thì bản đó là $\sqrt{m_2}$ và $\sqrt[3]{m_3}$. Với dãy đầu, ta được $\sqrt{3}$ và $\sqrt[3]{6}$.
>
> Trong statistics, standardized skewness của distribution là $m_3/m_2^{3/2}$, không có đơn vị và chỉ xác định khi $m_2>0$. Số $s_C$ tính bằng căn bậc ba vẫn có đơn vị của channel. Channel hằng có $\sigma_C=s_C=0$ với $N>1$. Dùng một quy ước xuyên suốt bài tính.

## Weighted distance

Muốn so cùng một đại lượng giữa hai ảnh, ta cần cố định thứ tự các số trong vector. Lấy từng channel theo thứ tự R, G, B. Trong mỗi channel, ghi lần lượt $E$, $\sigma$ và $s$. Ghép ba bộ ba lại được

$$
(E_R,\sigma_R,s_R,\ E_G,\sigma_G,s_G,\ E_B,\sigma_B,s_B).
$$

Khi so ảnh $I$ với ảnh mẫu $T$, ta muốn hai độ lệch ngược dấu đều làm distance tăng. Lấy trị tuyệt đối rồi gán weight không âm $w_{ij}$ cho channel $i$, moment $j$. Đặt $\Delta E_i=E_{Ii}-E_{Ti}$, tương tự cho $\sigma$ và $s$. Cộng cả ba hạng của mỗi channel trong số $C$ channel.

$$
d(I,T)=\sum_{i=1}^{C}\big(
w_{i1}|\Delta E_i|+w_{i2}|\Delta\sigma_i|+w_{i3}|\Delta s_i|
\big).
$$

Distance nhỏ nghĩa là hai vector gần nhau theo các weight đã chọn. Hai ảnh khác nhau vẫn có thể cho distance bằng 0. Chẳng hạn, tráo vị trí các pixel vẫn giữ nguyên cả ba moment. Khi tìm ảnh, ta xếp các ảnh mẫu theo distance tăng dần. Cách xếp này không cần thêm bước tính Pearson correlation.

## RGB, HSV và YCbCr (mức B)

- **RGB** lưu mức đỏ, xanh lá và xanh dương. Giảm cả ba channel đi một nửa biến $(200,100,50)$ thành $(100,50,25)$. Cả ba mean đều bị ảnh hưởng nếu làm vậy trên cả ảnh.
- **HSV** tách hue (H, màu trên vòng tròn), saturation (S, mức đậm màu) và value (V, mức sáng lấy theo channel RGB lớn nhất). Trong ví dụ trên, nếu không làm tròn hay clipping, H và S giữ nguyên còn V giảm một nửa. Bóng đổ thật có thể làm đổi cả màu. Khi S gần 0, H rất dễ dao động.
- **YCbCr** tách luma Y, thường dùng như ảnh grayscale, và hai thành phần chroma Cb, Cr liên quan đến mức chênh của xanh dương và đỏ so với luma. Có thể giảm weight của Y nếu muốn giảm ảnh hưởng của thay đổi độ sáng.

> [!warn] Đổi colour space có loại được ảnh hưởng của ánh sáng không?
> Hãy hình dung chụp cùng một chiếc áo ngoài nắng rồi trong bóng râm. Để chọn channel đem so, ta cần biết mỗi channel giữ lại thông tin nào và phép đổi ánh sáng có thể làm nó thay đổi ra sao.
>
> - **RGB** ghi trực tiếp ba thành phần màu. Hai bước dài bằng nhau trong RGB có thể trông khác nhau về độ lớn. Với chiếc áo ở trên, chỉ cần giảm ánh sáng theo cùng một tỉ lệ ở mọi channel là cả ba số đo màu cam đều thay đổi.
> - **HSV** thuận tiện cho colour detection vì ta có thể chọn một khoảng H cho màu cần tìm. Nhưng H là góc **trên vòng tròn**. Hai hue $359°$ và $1°$ chỉ cách nhau $2°$ mà mean thông thường lại là $180°$. Khi tìm màu đỏ gần $0°$, cần xét cả hai phía của chỗ nối. Trong bóng râm, V có thể giảm và S cũng có thể đổi nếu màu ánh sáng thay đổi.
> - **YCbCr** thường cho thấy rõ texture trên Y. Cb và Cr đo chênh lệch màu. Khi cộng cùng một lượng vào R, G, B mà không clipping, Y tăng còn các chênh lệch ấy giữ nguyên. Nếu nhân cả ba channel với cùng một hệ số, các chênh lệch cũng có thể thay đổi.
>
> Vì vậy, giảm weight của Y có thể giúp trong tình huống thứ nhất. Muốn biết có ích trong tình huống thứ hai hay không, cần kiểm tra trên các ảnh chụp với ánh sáng khác nhau. Cũng cần phân biệt dải số với dải màu. Có những bộ YCbCr không ứng với màu RGB hợp lệ nào. Đổi một ảnh từ RGB sang YCbCr không tạo thêm màu cho ảnh.

Chọn weight $w_{ij}$ theo colour space và theo những thay đổi ta muốn bỏ qua. Ví dụ với HSV, giảm weight của V thì distance bớt phụ thuộc độ sáng. Weight cũng phải đi cùng thang đo. Nếu đổi S từ thang 0 tới 1 sang thang 0 tới 100 thì cả ba moment của S lớn lên 100 lần. Muốn giữ nguyên đóng góp thì chia weight của S cho 100.

## HSV và weighted distance giữa ba ảnh hoa

Ta dùng bảng colour moments trong *Color Moments* của Noah Keen (2005). Index image $I$ là một bông hoa cam. Test Image 1 cũng là hoa cam, Test Image 2 là hoa trắng. Ta sẽ dùng các số đã cho để tìm xem ảnh nào gần $I$ hơn. Mỗi ảnh có một bảng $3\times3$. Ba hàng lần lượt là moment 1, 2, 3, tức $E$, $\sigma$, $s$. Ba cột là H, S, V.

| Moment | Index $I$ (H, S, V) | Test $T_1$ (H, S, V) | Test $T_2$ (H, S, V) |
|---|---|---|---|
| $E$ | 0.1016, 0.1149, 0.1779 | 0.1718, 0.0986, 0.1400 | 0.1878, 0.1671, 0.2331 |
| $\sigma$ | 0.8583, 0.1139, 0.0563 | 0.7619, 0.1508, 0.0455 | 0.2462, 0.2281, 0.2492 |
| $s$ | 0.6416, 0.2994, 0.0974 | 0.7062, 0.2242, 0.0772 | 0.6052, 0.3532, 0.1534 |

Để chênh lệch về standard deviation có weight gấp đôi, chọn weight matrix $W$ có ba hàng giống nhau $(1,2,1)$. Theo công thức, hàng $i$ là channel và cột $j$ là moment. Vậy channel nào cũng dùng weight 1 cho $E$, 2 cho $\sigma$ và 1 cho $s$.

> [!ex] Tính tay
> **Bước 1.** Lấy trị tuyệt đối của hiệu từng ô giữa $I$ và $T_1$, theo thứ tự H, S, V.
>
> - $|\Delta E|$: $0.0702$, $0.0163$, $0.0379$. Tổng $0.1244$.
> - $|\Delta\sigma|$: $0.0964$, $0.0369$, $0.0108$. Tổng $0.1441$.
> - $|\Delta s|$: $0.0646$, $0.0752$, $0.0202$. Tổng $0.1600$.
>
> **Bước 2.** Nhân weight rồi cộng.
>
> $$
> d(I,T_1)=0.1244+2(0.1441)+0.1600=0.5726.
> $$
>
> **Bước 3.** Làm lại với $T_2$. Ba tổng là $0.1936$, $0.9192$ và $0.1462$.
>
> $$
> d(I,T_2)=0.1936+2(0.9192)+0.1462=2.1782.
> $$
>
> Vì $0.5726<2.1782$, Test Image 1 gần index image hơn. Riêng $\sigma_H$ đã lệch $0.6121$ ở $T_2$: hue của hoa trắng trải rất khác hue của hoa cam.

> [!warn] Ký hiệu khác nhau
> Trong bảng của Keen, hàng thứ hai chứa $\sigma$ của ba channel, còn cột thứ hai chứa cả ba moment của S. Trong $w_{ij}$ ở đây, chỉ số đầu lại là channel. Muốn nhân đôi đóng góp của $\sigma$, ta dùng cột thứ hai của $W$ cho **hàng** thứ hai của bảng số. Chẳng hạn $0.0964$ được nhân 2 còn $0.0163$ được nhân 1.
>
> Nếu muốn nhấn mạnh saturation như Keen mô tả, hãy nhân đôi cả **cột S** của bảng số. Hai weight vừa xét sẽ đổi chỗ. Khi đó ta được $0.5569$ và $1.4792$. Hai cách chọn weight vẫn xếp $T_1$ gần $I$ hơn, nhưng chúng ưu tiên hai đặc điểm khác nhau.

## Per-region moments

X và Y có cùng các pixel, nên mọi moment tính trên cả ảnh đều trùng. Muốn giữ chút thông tin về vị trí, chia mỗi ảnh theo cùng một lưới, tính lại các moment trong mỗi vùng rồi **concatenate**, tức nối các vector theo một thứ tự cố định.

![Gán 2 cho A và 6 cho B trên channel R. Mean toàn ảnh đều là 4. Đọc từ trên xuống được hai vector khác nhau.](figures/cv16e-regions.svg)

> [!ex] Tính tay
> Chia ngang X thành hai nửa, mỗi nửa 8 pixel. Hai bộ ba của R là $(2,0,0)$ và $(6,0,0)$. Mỗi nửa Y có bốn số 2 và bốn số 6 nên $E=4$. Tổng bình phương độ lệch bằng $8\cdot2^2=32$, các lập phương triệt tiêu. Cả hai nửa cho $(4,\sqrt{32/7},0)$. Với đủ ba channel, hai vùng cho $2\cdot9=18$ số.

Nếu chia **dọc**, mỗi nửa của cả X lẫn Y đều có bốn A và bốn B. Cách chia đó lại bỏ lỡ khác biệt. Lưới càng chi tiết thì vật dịch qua ranh giới vùng càng dễ làm đổi vector.

# Local Binary Pattern, LBP (mức A)

Hai mảnh vải xám có thể có cùng mean nhưng một mảnh trơn, mảnh kia nổi gân. **Texture** là cách những thay đổi nhỏ về độ sáng hay màu sắp xếp trên bề mặt. LBP mô tả texture bằng một câu hỏi lặp quanh mỗi pixel. Theo từng hướng, pixel bên cạnh có sáng ít nhất bằng tâm không?

## Chọn P và R

Gọi $g_c$ là mức grayscale tại tâm. Lấy $P$ sample $g_0,\ldots,g_{P-1}$ cách đều theo góc trên đường tròn bán kính $R$ pixel. Tăng $R$ để nhìn xa hơn, tăng $P$ để lấy nhiều hướng hơn. Nếu sample rơi giữa các tâm pixel, dùng **bilinear interpolation**, tức lấy trung bình có weight của bốn pixel bao quanh theo khoảng cách trên hai trục. Ví dụ ở chính giữa bốn giá trị $2,4,6,8$, mỗi weight là $1/4$, được 5.

![Patch vuông bên trái lấy thẳng 8 pixel. Hai vòng bên phải lấy 8 và 16 sample ở bán kính 1 và 2.](figures/cv16f-sampling.svg)

> [!warn] Patch vuông và circular LBP
> Với patch vuông $3\times3$, bốn góc cách tâm $\sqrt2$. Với circular $\mathrm{LBP}_{8,1}$, cả tám sample đều cách tâm 1, nên bốn sample chéo cần interpolation. Các bài tính tay dưới đây dùng trực tiếp tám ô của **patch vuông**. Nếu đã có sẵn các $g_p$ trên vòng thì dùng ngay các số ấy.

## Từ hiệu tới bit rồi tới integer

Ta có thể mô tả texture quanh tâm bằng một hàm của mức grayscale ở tâm và các sample xung quanh, viết gọn là $T=t(g_c,g_0,\ldots,g_{P-1})$. Nếu mọi giá trị cùng tăng 10 thì hoa văn vẫn thế. Trừ $g_c$ khỏi mỗi sample để bỏ mức sáng chung. Tâm thành 0, còn lại $g_p-g_c$. Chỉ giữ dấu của hiệu thì mỗi hướng tốn đúng một bit.

$$
b_p=s(g_p-g_c),\qquad
s(x)=\begin{cases}1&x\ge0\\0&x<0.\end{cases}
$$

Để có một số làm chỉ số bin, cho bit thứ $p$ weight $2^p$. Bit đầu $b_0$ có weight 1, tức nằm ngoài cùng **bên phải** khi viết số nhị phân theo cách thông thường.

$$
\mathrm{LBP}_{P,R}=\sum_{p=0}^{P-1}b_p\,2^p.
$$

> [!warn] Ký hiệu khác nhau
> Trước khi gán weight, hãy kiểm tra dấu. Ta lấy giá trị hàng xóm trừ giá trị tâm, tức $g_p-g_c$. Khi hai giá trị bằng nhau, hiệu bằng 0 và bit vẫn là 1. Đổi thứ tự phép trừ sẽ làm đảo tất cả các bit ứng với hai giá trị khác nhau.
>
> Công thức $2^p$ cho biết weight khi đã biết chỉ số $p$. Muốn gán chỉ số cho từng ô, cần chọn ô bắt đầu và chiều đi quanh tâm. Còn khi viết một dãy bit thành số nhị phân, phải biết bit đọc đầu tiên nằm ở đầu nào của số.
>
> - Ojala và cộng sự (2002) đặt $g_0$ ở **bên phải** tâm và đi ngược chiều kim đồng hồ. Với tám hướng, $g_1$ ở trên phải, $g_2$ ở trên và $g_3$ ở trên trái.
> - Nếu đọc từ góc trên trái theo chiều kim đồng hồ rồi viết bit đầu ở **bên trái** của số nhị phân, bit đó là **most significant bit** (MSB). Với tám bit, weight đầu là 128. Ta sẽ thấy cách này cho $211$ ở patch thứ nhất.
> - Nếu vẫn đọc như vậy nhưng gán weight 1 cho bit đầu, bit đó là **least significant bit** (LSB). Khi viết số nhị phân, nó nằm bên phải. Cách này cho $241$ ở patch thứ hai.
>
> Trong các phép tính tay ở đây, ta đặt $p=0$ ở **góc trên trái**, đi **theo chiều kim đồng hồ** và gán weight $2^p$ cho bit $p$. Hãy vẽ bảng weight trước khi cộng. Nếu đổi quy ước, vẽ lại bảng đó và dùng nhất quán cho mọi ảnh đem so. Nếu không, cùng một pattern có thể rơi vào hai bin khác nhau.

![So từng ô với 5 rồi cộng các weight tô xanh. Ô ngay phía trên bằng tâm nên vẫn góp 2.](figures/cv16g-threshold.svg)

> [!ex] Tính tay
> Đọc từ góc trên trái được $2,5,7,8,6,4,1,3$. Trừ 5 được $-3,0,2,3,1,-1,-4,-2$. Do đó $b_0$ tới $b_7$ là $0,1,1,1,1,0,0,0$.
>
> Bật các bit 1, 2, 3, 4 nên code là $2+4+8+16=30$. Viết theo thứ tự $b_7$ tới $b_0$ được $(00011110)_2$.

## LBP thay đổi thế nào khi đổi thứ tự bit?

Ta tách hai thao tác dễ lẫn. Ở patch thứ nhất, giữ chiều đọc và đảo thứ tự weight. Ở patch thứ hai, giữ quy tắc gán weight rồi đổi ô bắt đầu và chiều đọc. Trong cả hai phép thử, các ô bật bit 1 vẫn nằm nguyên chỗ cũ.

![Hàng trên cho 211 hoặc 203 tùy weight đầu. Hàng dưới cho 241 hoặc 248 tùy cách đánh số các ô quanh tâm.](figures/cv16m-bit-order.svg)

> [!ex] Đổi weight đầu từ 128 sang 1, từ 211 thành 203
> Patch có ba hàng $(5,9,1)$, $(4,4,6)$, $(7,2,3)$, tâm bằng 4. Đọc từ góc trên trái theo chiều kim đồng hồ được $5,9,1,6,3,2,7,4$. So với 4, kể cả bằng, được dãy bit $1,1,0,1,0,0,1,1$.
>
> Viết bit đầu ở bên trái thì dãy này thành $(11010011)_2$, bằng $128+64+16+2+1=211$. Theo quy ước của bài, bit đọc trước có weight 1, nên code là $1+2+8+64+128=203$. Cùng một pattern, hai cách ghi số.

> [!ex] Đổi thứ tự các ô quanh tâm, từ 241 thành 248
> Sau threshold, ba hàng bit là $(1,0,0)$, $(1,c,0)$, $(1,1,1)$ với $c$ là tâm. Đọc từ góc trên trái theo chiều kim đồng hồ được $1,0,0,0,1,1,1,1$. Với weight $1,2,4,\ldots,128$, code là $1+16+32+64+128=241$. Viết từ $b_7$ về $b_0$ là $(11110001)_2$.
>
> Bây giờ đọc theo nhãn $g_0$ tới $g_7$ ở hàng dưới của hình. Từ ô bên phải đi ngược chiều kim đồng hồ, ta gặp ba bit 0 trước. Năm bit 1 nằm ở $g_3,g_4,g_5,g_6,g_7$, nên code là $8+16+32+64+128=248$. Cả hai lần ta đều gán weight 1 cho ô đọc đầu tiên.

## Mỗi code nói gì về texture

Muốn hình dung texture từ một code, viết lại đủ $P=8$ bit rồi đặt từng bit về đúng ô quanh tâm. Ta sẽ gặp ba pattern tiêu biểu sau.

- Code $0$: mọi hàng xóm đều tối hơn tâm. Tâm là một **bright spot**.
- Code $255$: mọi hàng xóm đều sáng ít nhất bằng tâm. Tâm là một **dark spot**, hoặc nằm trong vùng **flat**, vì bằng nhau cũng cho bit 1.
- Code $15=(00001111)_2$: bốn bit 1 liền nhau rồi bốn bit 0 liền nhau. Nửa vòng sáng, nửa vòng tối, tức tâm nằm trên một **edge**.

![Code 0 là bright spot, 255 là dark spot hoặc vùng phẳng, 15 và 240 là cùng một edge theo hai hướng. Nhãn ri được giải thích ở phần rotation invariance.](figures/cv16n-patterns.svg)

Cùng một edge có thể trông khác khi ta đổi cách lấy sample. Từ $P=8,R=1$ sang $P=8,R=2$, ta vẫn nhìn theo tám hướng nhưng mỗi sample ở xa tâm gấp đôi. Chuyển tiếp sang $P=16,R=2$, ta giữ nguyên bán kính và lấy thêm một sample giữa mỗi hai hướng cũ.

## Histogram của LBP code

Một code chỉ mô tả một tâm. Đếm các code trên cả vùng ảnh là đếm xem vùng đó có bao nhiêu spot, edge, góc và chỗ phẳng. Đó là lý do histogram của LBP code mô tả được texture. Trượt qua mọi tâm có đủ hàng xóm, tính code, rồi tăng bin ứng với code đó lên 1. Có $2^P$ chuỗi bit khả dĩ nên với $P=8$, histogram gốc có 256 bin từ 0 tới 255. Chia cho **số tâm đã dùng** nếu cần normalized histogram.

![Ảnh 4 × 4 bỏ viền còn 4 tâm. Code map giữ vị trí từng code. Histogram bên phải chỉ vẽ các bin khác 0.](figures/cv16h-pooling.svg)

> [!ex] Tính tay
> Bốn số 2 nằm giữa nền 1. Tâm trên trái của khối 2 có ba ô bằng nó ở bên phải, dưới phải và bên dưới, được $8+16+32=56$. Ba tâm còn lại theo thứ tự đọc cho $32+64+128=224$, $2+4+8=14$ và $128+1+2=131$. Mỗi bin đó có count 1, tần suất $1/4$.

## Rotation invariance

Hãy hình dung xoay vòng tám sample quanh tâm. Mỗi khi các sample dịch đi một vị trí, dãy bit cũng dịch vòng một bước. Với edge có code 15, xoay pattern từng nấc $45°$ theo chiều kim đồng hồ cho các code $15,30,60,120,240,225,195,135$. Cùng một kiểu edge lại rơi vào tám bin khác nhau của histogram chỉ vì nó đổi hướng.

Muốn cả tám code về chung một bin, ta cần một đại diện mà bắt đầu từ code nào cũng tìm được. Thử mọi cách dịch vòng, kể cả giữ nguyên dãy bit, rồi lấy số nhỏ nhất. Dùng ROR để ký hiệu phép dịch vòng sang phải, ta có

$$
\mathrm{LBP}^{ri}_{P,R}=\min\{\mathrm{ROR}(\mathrm{LBP}_{P,R},i)\mid i=0,\ldots,P-1\}.
$$

$\mathrm{ROR}(x,i)$ là rotate right: dịch vòng $P$ bit của $x$ sang phải $i$ lần, bit rơi ra ở đầu phải quay lại đầu trái. Giữ đủ $P$ bit, kể cả các số 0 ở đầu. Chữ **ri** là rotation invariant. Với edge vừa xét, cả tám code đều cho $\mathrm{LBP}^{ri}=15$. Với $P=8$ chỉ còn 36 giá trị ri khác nhau thay cho 256 code.

> [!ex] Tính tay khi xoay
> Xoay patch cho code 56 theo chiều kim đồng hồ $90°$. Ba bit đang bật ở vị trí 3, 4, 5 chuyển sang 5, 6, 7 nên code mới là $32+64+128=224$.
>
> Viết $56=(00111000)_2$. Dịch vòng phải từng bit được $28,14,7,131,193,224,112$ rồi về lại 56. Số nhỏ nhất là $7=(00000111)_2$, nên ri bằng 7. Bắt đầu từ 224 cũng gặp đúng tám số đó, nên ri cũng bằng 7.
>
> Code 30 của patch có tâm bằng 5 nằm trong dãy $15,30,60,\ldots$ nên có ri bằng 15, cùng bin với edge 15 dù hướng khác nhau.

Hai bước tạo $\mathrm{LBP}^{ri}$ cho ta hai tính chất. So sánh với tâm giúp giữ nguyên bit khi độ sáng đổi mà thứ tự các mức sáng vẫn giữ nguyên (**brightness invariance**). Lấy min qua mọi cách dịch vòng giúp giữ nguyên code đại diện khi dãy bit đổi hướng (**rotation invariance**). Ta sẽ xét giới hạn của từng tính chất sau khi thử một cách gộp bin khác.

## Uniform patterns, u2 và riu2 (mức C)

Hai edge có hướng khác nhau có thể cùng rơi vào một bin của ri. Nếu cần giữ hướng của edge mà vẫn muốn histogram gọn, ta có thể dựa vào số lần bit đổi giá trị quanh tâm. Cách làm của Ojala và cộng sự (2002) giải thích vì sao với tám sample, ta có thể dùng 59 hoặc 10 bin tùy thông tin muốn giữ.

Các code 0, 255, 15 và 56 ở trên có một điểm chung. Đi một vòng quanh tâm, bit chỉ đổi nhiều nhất hai lần. Những pattern như vậy ứng với spot, edge và góc. Pattern đổi bit liên tục thường do noise. Đếm số lần đổi bit $U$ khi đi hết vòng, **kể cả từ bit cuối về bit đầu**. Mỗi cặp kề nhau mà khác nhau góp 1.

$$
U=|b_{P-1}-b_0|+\sum_{p=1}^{P-1}|b_p-b_{p-1}|.
$$

**Uniform pattern** có $U\le2$. Hoặc tất cả bit giống nhau, hoặc có đúng một dải bit 1 liên tiếp trên vòng. Với 8 bit, hai chuỗi hằng cho 2 pattern. Dải dài 1 tới 7 có 7 cách chọn độ dài và 8 vị trí bắt đầu. Tổng $2+7\cdot8=58$. Bản **u2** giữ riêng từng pattern này và gom mọi pattern còn lại vào một bin, thành 59 bin. Bản này vẫn phân biệt hướng.

![Các vòng bắt đầu ở góc trên trái. Hai pattern đầu chỉ khác hướng. Pattern cuối đổi bit ở mọi bước.](figures/cv16i-rotation.svg)

Bản **riu2** bỏ luôn hướng. Uniform pattern vào bin bằng số bit 1 của nó. Mọi pattern khác vào bin $P+1$. Tổng cộng $P+2$ bin, tức 10 khi $P=8$.

> [!ex] Tính tay
> Code 56 và 224 đều có $U=2$ và ba bit 1, nên riu2 bằng 3. Edge 15 có bốn bit 1 nên riu2 bằng 4. Code $(01010101)_2=85$ có $U=8$, nên riu2 bằng 9 dù chỉ có bốn bit 1. Với bốn tâm của ảnh $4\times4$ ở trên, histogram riu2 chỉ có bin 3 khác 0, count bằng 4.

> [!warn] Giới hạn của invariance
> **Brightness invariance** đúng khi thứ tự và các quan hệ bằng nhau của những giá trị đem so được giữ nguyên, chẳng hạn cộng 10 mà không clipping. Noise làm ô bằng 5 tụt xuống 4 trong ví dụ code 30 sẽ tắt bit 1, còn 28. **Rotation invariance** của ri và riu2 là chính xác cho cyclic shift của dãy bit. Xoay ảnh thật có thể phải interpolation, nên dãy bit có thể đổi.

# Face recognition với LBP

Một vệt tối sát vùng sáng có thể xuất hiện ở mắt lẫn miệng. Ta thử theo dõi xem vị trí của vệt ấy mất đi ở bước nào. Với mỗi pixel có đủ hàng xóm trong input image, lấy neighbourhood $3\times3$, dùng giá trị tâm $g_c$ làm threshold rồi đổi dãy bit thành một số. Ghi số đó vào đúng vị trí của tâm để được **LBP image**. Chẳng hạn, với pattern cho code 241 ở trên, ta ghi 241 vào ô giữa.

Nếu đếm chung mọi code thành một **LBP histogram** rồi so với histogram của từng ảnh mẫu, mỗi lần gặp 241 ta đều tăng cùng một bin. Ta không còn biết tâm ấy ở mắt hay miệng. Cách của Ahonen, Hadid và Pietikäinen (2006) giữ thông tin ở ba mức. Mỗi pixel có một code, mỗi vùng có một histogram và cả khuôn mặt có một vector ghép từ các histogram. Ta có thể thực hiện theo bốn bước sau (mức B).

1. **Alignment**. Cắt ảnh grayscale và căn hai mắt về các vị trí tương ứng để cùng một cell trên hai ảnh nhìn vào cùng một phần khuôn mặt.
2. Tính LBP code map. Chia map thành các **cell** và đếm theo vị trí của tâm. Như vậy một tâm sát đường chia vẫn dùng được hàng xóm ở cell bên cạnh.
3. Dùng cùng quy tắc normalization rồi nối các histogram theo thứ tự từ trái sang phải, từ trên xuống dưới. Chẳng hạn $7\times7$ cell với u2 cho $P=8$ cần $49\cdot59=2\,891$ số.
4. So từng cặp cell tương ứng bằng chi-square của [bài 5](/learn/cv/5-similarity-measures). Cộng các distance, có thể nhân weight riêng cho từng cell. Nếu biết người cần tìm có trong kho mẫu, chọn mẫu có tổng nhỏ nhất. Nếu có thể là người lạ, cần thêm tiêu chí từ chối.

![Ví dụ rút gọn còn hai cell và hai bin mỗi cell. Ghép histogram phía trên trước, phía dưới sau.](figures/cv16j-face.svg)

> [!ex] Tính tay xem cell nào làm hai ảnh khác nhau
> Chỉ xét hai bin có thể khác 0. Mỗi cell có 4 tâm, dùng count và weight bằng 1 cho mỗi cell. Query có hai histogram $(3,1)$ và $(1,3)$. Mẫu F có $(2,2)$ và $(1,3)$. Mẫu G có $(1,3)$ và $(3,1)$.
>
> Với F, cell dưới khớp hẳn. Cell trên cho $\frac12(1/5+1/3)=4/15$. Với G, mỗi cell cho $\frac12(4/4+4/4)=1$, tổng 2. Chọn F.
>
> Thử cộng hai histogram trước khi so. Query và G đều thành $(4,4)$. G bỗng khớp hoàn toàn dù hai vùng đã đổi chỗ. Đây là lý do phải **nối** các histogram.

# Bài tập tổng hợp có lời giải

> [!ex] Bài toán
> A grayscale image has two levels, 0 and 6. Treat them as two colours.
>
> $$
> I=\begin{bmatrix}0&0&6\\0&6&6\\0&0&0\end{bmatrix}.
> $$
>
> (a) Give the normalised histogram in order $(0,6)$.
>
> (b) Compute the autocorrelogram entry for 6 at chessboard distance 1. First count every position on each full ring as a trial. Then count only valid ordered pairs inside the image.
>
> (c) Compute the grayscale moments $E$, $\sigma$ and $s$. Divide the sum of squared deviations and the sum of cubed deviations by $N-1$ before taking the respective roots.
>
> (d) Compute the centre LBP using the eight square neighbours. Start at the top left with weight 1, move clockwise and include ties. Give the ri code, $U$ and the riu2 label.

## Lời giải

![Cùng một ảnh dùng cho ba phép đếm. Ở giữa, mỗi ô xanh ghi số hàng xóm cũng có giá trị 6. Bên phải là các bit của LBP.](figures/cv16k-problem.svg)

**(a)** Sáu số 0 và ba số 6 cho $H=(6/9,3/9)=(2/3,1/3)$.

**(b)** Ba pixel 6 đôi một kề nhau, kể cả cặp chéo. Mỗi tâm có hai đích là 6, nên có $3\cdot2=6$ ordered pair. Đếm đủ 8 vị trí cho mỗi tâm thì được $6/(3\cdot8)=1/4$. Ba tâm lần lượt ở góc, giữa và cạnh, có $3+8+5=16$ đích hợp lệ. Nếu chỉ đếm cặp trong ảnh thì được $6/16=3/8$.

**(c)** Mean là $E=(6\cdot0+3\cdot6)/9=2$. Có sáu độ lệch $-2$ và ba độ lệch $4$. Tính riêng từng tổng.

$$
\begin{aligned}
\sum_j\delta_j^2&=6\cdot4+3\cdot16=72,\\
\sum_j\delta_j^3&=6\cdot(-8)+3\cdot64=144.
\end{aligned}
$$

Chia cho $9-1=8$ rồi lấy căn được $\sigma=\sqrt{72/8}=3$ và $s=\sqrt[3]{144/8}=\sqrt[3]{18}\approx2.621$.

**(d)** Tâm bằng 6. Chỉ góc trên phải và ô bên phải đạt threshold. Từ $b_0$ tới $b_7$ được $0,0,1,1,0,0,0,0$. Code bằng $2^2+2^3=12$. Có một dải hai bit 1 nên $U=2$. Dịch vòng để hai bit này về vị trí 0 và 1 cho số nhỏ nhất $1+2=3$, tức ri bằng 3. Vì uniform và có hai bit 1, nhãn riu2 bằng 2.

> [!warn] Hay sai
> - Lấy cả hình vuông $D\le k$ hoặc bỏ bốn ô chéo khi $k=1$.
> - Đếm cặp không thứ tự ở tử nhưng dùng mẫu số dành cho ordered pair.
> - Lấy trung bình các tỉ lệ từng tâm thay cho tỉ lệ của hai tổng khi chọn đều trong các cặp hợp lệ.
> - Dùng $N-1$ cho mean, hoặc lấy trị tuyệt đối trước khi lập phương.
> - Không ghi quy ước bit. Cùng patch có tâm bằng 4 cho 211 hay 203 tùy cách gán weight.
> - Viết $b_0$ ở đầu trái của số nhị phân khi dùng weight $2^p$, hoặc quên bước khép vòng khi tính $U$.
> - Lấy ri bằng cách chỉ dịch về một phía vài bước rồi dừng. Phải thử đủ $P$ cách dịch vòng.
> - Cộng các cell làm mất vị trí trước khi so khuôn mặt.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mở từng lời giải.

1. An image has colour counts $(6,2)$ and another has $(3,1)$. Find their normalised histograms and intersection distance. Can you conclude that their layouts agree? How many bins does a joint RGB histogram with 4 levels per channel need?
2. The rows of a $3\times3$ image are ABA, BBB, ABA. For $k=1$, count B-to-B and B-to-A ordered pairs. Find the B autocorrelogram entry under both border conventions and the valid-pair A-to-B probability.
3. Channel R has values $[6,6,6,2]$ in image I and $[4,4,4,4]$ in T. Other channels match. Compute both moment triples using $N-1$ for the sums of squares and cubes. Find the weighted distance with R weights $(2,1,3)$.
4. The rows of a square patch are $(5,2,5)$, $(2,5,2)$, $(5,2,5)$. Use the bit order and tie rule of the worked problem above. Find the raw code, ri, $U$ and riu2. What happens if every value increases by 10?
5. Two cells give count histograms $(4,0)$ and $(2,2)$ for a query, $(3,1)$ and $(2,2)$ for a template. Write both concatenated vectors and compute symmetric chi-square with the factor $1/2$ and unit cell weights. What changes if each cell is normalised first?

> [!sol] Câu 1
> Chia cho 8 và 4 được cùng $(3/4,1/4)$. Intersection bằng 1, distance bằng 0. Có thể tráo pixel tùy ý nên chưa biết bố cục. Joint histogram cần $4^3=64$ bin.

> [!sol] Câu 2
> Tâm giữa có 4 B và 4 A kề bên. Bốn tâm B trên cạnh, mỗi tâm có 3 B và 2 A. Vậy $N_{BB}=4+4\cdot3=16$, $N_{BA}=4+4\cdot2=12$. Đếm cả vòng cho 5 tâm B, mỗi vòng có 8 vị trí, được $16/40=2/5$. Với cặp hợp lệ được $16/28=4/7$. Mỗi A ở góc chỉ gặp B, nên chiều A tới B cho $12/12=1$.

> [!sol] Câu 3
> I có mean $20/4=5$, độ lệch $1,1,1,-3$. Tổng bình phương 12 và tổng lập phương $-24$ cho $(5,2,-2)$ sau khi chia cho 3 rồi lấy căn. T cho $(4,0,0)$. Distance bằng $2\cdot1+1\cdot2+3\cdot2=10$.

> [!sol] Câu 4
> Bốn góc bằng tâm nên bật bit 0, 2, 4, 6. Code $1+4+16+64=85$. Mỗi bước đều đổi bit, $U=8$. Dịch vòng luân phiên giữa 85 và 170, nên ri bằng 85. Non-uniform nên riu2 bằng 9. Cộng 10 giữ nguyên mọi hiệu và mọi kết quả.

> [!sol] Câu 5
> Hai vector là $(4,0,2,2)$ và $(3,1,2,2)$. Chỉ cell đầu đóng góp, $\frac12(1/7+1/1)=4/7$. Chia từng count cho 4 làm tử mỗi hạng nhỏ đi 16 lần và mẫu nhỏ đi 4 lần. Distance còn $(4/7)/4=1/7$.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Global, local | Một vector cho cả ảnh, hoặc descriptor gắn với từng patch |
| Colour histogram | $H_i=h_i/N$, tổng 1, mất vị trí |
| Matching | Intersection lớn thì giống, histint và chi-square nhỏ thì giống |
| Chessboard | Lấy max hai độ lệch tuyệt đối, vòng đủ có $8k$ vị trí |
| Correlogram | Hàng là màu đầu, cột là màu đích, mỗi $k$ một bảng |
| Autocorrelogram | Lấy đường chéo. Đếm cả vòng thì chia cho $h_i8k$, chỉ đếm cặp hợp lệ thì chia cho tổng hàng |
| Colour moments | $E,\sigma,s$ mỗi channel. Ở đây lần lượt chia cho $N,N-1,N-1$. Stricker và Orengo chia cho $N$ |
| Weighted distance | Cộng chênh lệch tuyệt đối nhân weight của từng moment |
| Regions | Nối theo thứ tự vùng. RGB có 9 số mỗi vùng |
| Relative distance | Mỗi hạng là $\lvert a-b\rvert/(1+a+b)$, cộng qua màu và qua $k$ |
| Correlogram và histogram | Correlogram tốn công đếm cặp nhưng giữ được quan hệ giữa các màu theo khoảng cách. Thứ hạng có thể ổn định hơn khi đổi nền |
| Colour space | RGB có ba channel cùng phụ thuộc ánh sáng. H trong HSV là góc trên vòng tròn. YCbCr tách luma khỏi chroma |
| LBP | $g_p\ge g_c$ thì cộng $2^p$. Mỗi tâm góp một code |
| Thứ tự bit | Ghi ô bắt đầu, chiều đọc và weight đầu. Đọc từ góc trên trái theo chiều kim đồng hồ với weight đầu 1 cho 203 và 241 |
| Pattern | 0 là bright spot, 255 là dark spot hoặc flat, 15 là edge |
| ri | Số nhỏ nhất qua mọi ROR. Edge 15, 30, 60, ... đều về 15 |
| Uniform, riu2 (mức C) | $U\le2$ kể cả khép vòng. u2 có 59 bin, riu2 có $P+2$ bin |
| Face recognition | Tính LBP image, lập histogram (theo cell rồi nối lại), so với ảnh mẫu bằng chi-square |

# Đi sâu hơn: circular mean cho hue

![Hai hue nằm ở hai đầu trục số nhưng hai vector gần như cùng hướng. Hình bên phải phóng đại trục dọc để thấy hai thành phần đối nhau.](figures/cv16l-hue.svg)

Hai màu đỏ ở $359°$ và $1°$ cho mean thông thường là $180°$, ở phía đối diện vòng màu. Để chỗ nối $360°$ với $0°$ không còn là vấn đề, vẽ mỗi hue $H_j$ thành một vector đơn vị $(\cos H_j,\sin H_j)$. Cộng các vector rồi lấy hướng của tổng bằng atan2.

$$
\bar H=\operatorname{atan2}\left(\sum_j\sin H_j,\sum_j\cos H_j\right).
$$

Với hai màu đỏ, hai giá trị sine triệt tiêu, hai giá trị cosine cộng lại bằng $2\cos 1°\approx1.9997>0$. Tổng chỉ đúng về $0°$. Với $0°$ và $180°$, tổng là vector 0 nên không có hướng chung xác định. Khi so hai circular mean, cũng cần lấy cung ngắn hơn. Ví dụ độ lệch giữa $359°$ và $1°$ là $\min(358°,360°-358°)=2°$.

# Đi sâu hơn: multiresolution LBP

Một tấm vải có cả sợi nhỏ và đường gân lớn. Vòng nhỏ có thể chỉ thấy phần phẳng ở giữa một đường gân. Vòng lớn hơn mới chạm hai bên mép. Ojala và cộng sự kết hợp thông tin từ nhiều bán kính để phân loại texture.

Thử dùng hai vòng của hình sampling. Lập histogram riu2 riêng cho $(P,R)=(8,1)$ và $(16,2)$. Ảnh $10\times10$ bỏ viền rộng bằng $R$ có $8^2=64$ và $6^2=36$ tâm tương ứng. Nếu muốn hai scale góp ngang nhau, chia histogram đầu cho 64, histogram sau cho 36 rồi nối lại. Ta có $(8+2)+(16+2)=28$ số mỗi cell. Hai bin cùng nhãn 3 ở hai scale vẫn ở hai vị trí khác nhau trong vector.

# Đọc thêm

- Swain và Ballard, [Color Indexing](https://doi.org/10.1007/BF00130487), International Journal of Computer Vision 7(1), 1991, histogram intersection trong image retrieval.
- Huang, Kumar, Mitra, Zhu và Zabih, [Image Indexing Using Color Correlograms](https://www.cs.cornell.edu/~rdz/Papers/Huang-CVPR97.pdf), CVPR 1997, định nghĩa correlogram, autocorrelogram và mẫu số $8k$.
- Stricker và Orengo, *Similarity of Color Images*, Proc. SPIE 2420, 1995, ba colour moments mỗi channel và weighted distance. Xem thêm Noah Keen, [Color Moments](https://homepages.inf.ed.ac.uk/rbf/CVonline/LOCAL_COPIES/AV0405/KEEN/av_as2_nkeen.pdf) (2005), bảng colour moments của ba ảnh hoa trong HSV.
- Ojala, Pietikäinen và Mäenpää, [Multiresolution Gray-Scale and Rotation Invariant Texture Classification with Local Binary Patterns](https://doi.org/10.1109/TPAMI.2002.1017623), IEEE TPAMI 24(7), 2002, circular sampling, uniform patterns và riu2.
- Ahonen, Hadid và Pietikäinen, [Face Description with Local Binary Patterns: Application to Face Recognition](https://doi.org/10.1109/TPAMI.2006.244), IEEE TPAMI 28(12), 2006, cách ghép histogram theo vùng.
- SciPy, [circmean](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.circmean.html), cách tính circular mean.
