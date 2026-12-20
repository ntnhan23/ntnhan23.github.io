---
title: "CV 10: Attention and Vision Transformers"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Transformers"
summary: "Bài này đi từ cách tính attention với query, key, value tới cách Transformer xử lý một dãy token và cách Vision Transformer phân loại ảnh bằng patch."
lang: "vi"
translation: "cv/10-attention-transformers-en"
---

Trong ảnh có một con chó ở bên trái và một quả bóng ở tận bên phải. Máy đang viết câu “a dog chases a ball”. Lúc viết “dog” thì cái tai cụp có ích. Đến “ball” thì cần nhìn sang phía bên kia ảnh. **Attention** cho máy đổi phần thông tin nó lấy từ cùng một ảnh ở từng bước. Ta sẽ tính sự thay đổi đó bằng tay, ghép attention thành Transformer rồi dùng chính phần encoder để phân loại ảnh.

> [!key] Bài này cần gì
> Bài [0.1](/learn/cv/0-1-vectors-matrices) (dot product, matrix multiplication), [0.4](/learn/cv/0-4-machine-learning-basics) (softmax, loss) và [8](/learn/cv/8-neural-networks-cnn) (linear layer, convolution, residual connection). Ở **mức A**, bạn nên tự tính được bằng tay. **Mức B** cần hiểu và nhớ. Với **mức C**, đọc để nắm ý chính.

> [!tip] Lộ trình
> Xem thông tin đi được bao xa trong RNN và CNN. Từ một query đọc ba vùng ảnh, ta chuyển sang ba query tính cùng lúc. Sau đó thêm vị trí, nhiều head và mask để ráp encoder và decoder. Cuối cùng theo một ảnh qua ViT. Sau thẻ ghi nhớ, ta đi sâu hơn vào hai bước của ViT. Ta dùng convolution để tạo patch embedding rồi xem cách điều chỉnh position embeddings khi fine-tune trên ảnh có độ phân giải cao hơn.

# Sequence models và context (mức B)

Một **sequence** gồm các phần tử có thứ tự, chẳng hạn các từ trong câu hay các mẫu âm thanh theo thời gian. Ta gọi mỗi đơn vị đưa vào model là một **token**. Một token có thể là một phần của từ, hoặc một mảnh ảnh gọi là **patch**. Model làm việc với một vector số cho mỗi token, gọi là **embedding**. Xếp $N$ vector dài $D$ thành các hàng, ta được $X$ có shape $N\times D$.

Model loại này được giao nhiều kiểu việc. Label có thể là một số hay một class cho cả dãy (ECG classification, stock prediction). Label cũng có thể là một dãy khác (machine translation, speech recognition, image captioning). Attention được nghĩ ra cho nhóm sau cùng nên ta đi theo nhóm đó.

Muốn hiểu “bank” trong “we rested on the bank of the river”, ta cần chữ “river”. Những thông tin xung quanh giúp hiểu một token là **context**. Thử đặt hai manh mối ở vị trí 1 và 7.

![RNN truyền qua sáu bước. Một convolution ở giữa đọc ba ô. Một query của full attention đọc được cả bảy ô.](figures/cv20a-context.svg)

- **Recurrent neural network (RNN)** giữ một vector gọi là hidden state. Ở bước $t$, nó tính $h_t=f(x_t,h_{t-1})$. Từ $h_1$ tới $h_7$ có sáu lần cập nhật liên tiếp. RNN có thể giữ thông tin từ xa, nhưng phải chờ bước trước và có thể mất chi tiết qua nhiều bước. RNN chỉ chạy xuôi còn chưa thấy “river” khi tới “bank”. Các biến thể của $f$ như LSTM và GRU có thêm các gate để quyết định giữ gì và quên gì, và có thể xếp chồng nhiều RNN layer. Chuỗi bước nối tiếp thì vẫn còn đó.
- **1D convolution** tính được nhiều vị trí song song. Với kernel rộng 3, stride 1, không dilation, mỗi layer mở rộng vùng input nhìn thấy (receptive field) thêm một ô mỗi bên. Sau 1, 2, 3 layer, ô giữa thấy 3, 5, 7 ô. CNN dùng kernel $3\times3$ trên ảnh cũng mở rộng dần như vậy. Dilated convolution bỏ cách ô khi lấy mẫu nên có thể đi xa nhanh hơn. WaveNet, một model cho raw audio, dùng đúng cách này.
- **Full self-attention** cho mỗi token đọc trực tiếp cả dãy trong một layer. Đường đi giữa vị trí 1 và 7 chỉ dài một bước. Việc còn lại là quyết định nên lấy bao nhiêu từ mỗi vị trí, và cả phần sau của bài nói về quyết định đó.

# Attention từ một query

## Seq2Seq và bottleneck

Trong **sequence-to-sequence (Seq2Seq)**, chẳng hạn dịch một câu, **encoder** đọc dãy nguồn, **decoder** sinh dãy đích. Ở bản RNN đơn giản, encoder chỉ chuyển một **context vector** cố định sang decoder. Dù dịch câu 5 từ hay 50 từ, nếu vector dài 256 thì vẫn chỉ có 256 số cho cả câu. Đó là bottleneck của Seq2Seq.

Bottleneck này có hai hệ quả. Chất lượng giảm nhanh khi câu nguồn dài ra. Và decoder nhìn cùng một bản tóm tắt ở mọi bước, dù mỗi bước cần một phần khác nhau của câu nguồn.

Bahdanau và cộng sự (2014) gỡ bottleneck bằng một thay đổi đơn giản: đừng bỏ các state của encoder đi. Giữ lại cả $N$ state thành các hàng $X_j$ và cho decoder nhìn lại chúng ở mỗi bước. Decoder dùng trạng thái hiện tại làm **query** $q$. Ta cần một số đo độ phù hợp của từng hàng với điều query đang tìm. Gọi hàm cho số đó là $f_{\rm att}$. Attention gồm ba bước.

1. Tính **attention score** $e_j=f_{\rm att}(q,X_j)$. Có thể dùng một neural network nhỏ (additive attention) hoặc dot product khi hai vector dài bằng nhau.
2. Đổi score thành **attention weight** $a_j$ bằng softmax. Hàng khớp hơn được phần lớn hơn.
3. Nhân từng hàng với phần của nó rồi cộng lại. Đó là context vector riêng cho bước này.

$$
a_j=\frac{\exp(e_j)}{\sum_{\ell=1}^N\exp(e_\ell)},
\qquad c=\sum_{j=1}^N a_j X_j.
$$

Các weight đều dương và có tổng bằng 1, nên $c$ là weighted average của các hàng. Nó luôn dài bằng một hàng, dù câu nguồn dài bao nhiêu. Bottleneck biến mất vì $c$ được tính lại ở mỗi bước với bộ weight mới.

**Chọn hàm score nào? (mức C)** Paper của Luong và paper của Bahdanau dùng các hàm score chỉ khác nhau ở cách so $q$ với $X_j$. Viết $[q,X_j]$ cho hai hàng đặt cạnh nhau.

| Score | Công thức | Phần phải học |
|---|---|---|
| Dot product (Luong 2015) | $q X_j^\top$ | Không có. Hai vector phải dài bằng nhau |
| Bilinear, còn gọi là general (Luong 2015) | $q W X_j^\top$ | Một matrix $W$ |
| MLP, còn gọi là additive (Bahdanau 2014) | $\tanh([q,X_j]W_1)\,w_2$ | Một matrix $W_1$ và một cột $w_2$ |

Transformer giữ dòng đầu và thêm một bước scale. Phần còn lại của bài chỉ dùng dòng đó.

Xếp các dãy weight qua từng bước sẽ thấy **alignment**, tức bước nào dùng nhiều thông tin ở vị trí nào. Với image captioning, các vị trí nguồn có thể là các ô trên feature map của CNN.

![Cùng ba vùng chó, cỏ, bóng. Weight lớn nhất chuyển từ vùng đầu sang vùng cuối khi decoder đổi query.](figures/cv20b-caption.svg)

> [!ex] Tính tay
> Giả sử ba vùng chó, cỏ, bóng cho ba hàng $(2,0),(0,0),(0,2)$. Khi viết “dog”, với weight $(0.7,0.2,0.1)$ ta được $c=(1.4,0.2)$. Khi viết “ball”, đổi weight thành $(0.1,0.2,0.7)$ thì $c=(0.2,1.4)$. Đây là các số minh họa. Khi train, model học cách cho score qua loss của bài toán.

## Self-attention và cross-attention

Khi viết “ball”, decoder tạo query từ phần câu đã viết, còn ba vùng chó, cỏ, bóng cung cấp thông tin để trả lời. Query đến từ một dãy và đọc một dãy khác. Đó là **cross-attention**. Nếu chính chữ “bank” hỏi các từ trong cùng câu, ta có **self-attention**, còn gọi là **intra-attention**. Nó nắm các quan hệ bên trong một dãy. Có thể làm tương tự với một ảnh bằng cách dùng mỗi ô của feature map làm một token. Một ví dụ là đặt nó trong một CNN (Self-Attention GAN, Zhang và cộng sự, ICML 2019), nơi một ô đọc được các ô nằm xa ngoài kernel của convolution.

| Kiểu | Query đến từ đâu | Query đọc những gì |
|---|---|---|
| Cross-attention | State hiện tại của decoder | Tất cả state của encoder |
| Self-attention | Từng state trong một dãy | Các state của chính dãy đó |

> [!tip] Đọc đường chéo của bảng attention
> Trong full self-attention, mỗi token đọc được **cả chính nó**. Hãy xếp các token theo cùng một thứ tự trên hai trục của bảng. Hàng 2 cho biết token thứ hai đọc từng token với weight bao nhiêu. Ô $(2,2)$ nằm trên đường chéo và có thể nhận weight lớn nhất trong hàng. Muốn loại một ô khỏi phép tính, ta phải chặn ô đó bằng mask.

# Scaled dot-product attention (mức A)

## Query, key, value

Hãy nghĩ tới việc tra từ điển. Bạn cầm một query, so nó với các key (các mục từ) rồi đọc value ghi dưới key khớp. Một dict trong Python đòi khớp chính xác và trả về đúng một value. Attention là kiểu tra mềm: key nào cũng khớp ở một mức nào đó, và câu trả lời trộn tất cả value theo mức khớp.

Trong công thức $c$ ở trên, cùng một $X_j$ đóng cả hai vai. Nó là key để so khớp và cũng là value để đưa vào tổng. Hai việc có thể cần hai loại thông tin khác nhau. Ví dụ tìm quả bóng theo hình tròn rồi lấy màu của nó để viết tiếp câu. Ta cho model học ba linear projection, tức ba phép nhân với các matrix học được. Tạm bỏ bias.

| Vector | Vai trò | Ví dụ |
|---|---|---|
| Query $q_i$ | Vị trí $i$ cần tìm gì | Dấu hiệu hình tròn |
| Key $k_j$ | Vị trí $j$ đưa gì ra để so khớp | Thông tin về hình dạng |
| Value $v_j$ | Vị trí $j$ đóng góp gì vào kết quả | Thông tin về màu |

Đây chỉ là cách hình dung. Ta không gán trước ý nghĩa cho từng feature. Gọi $U$ là dãy tạo query, $X$ là dãy được đọc. Mỗi hàng dùng chung bộ weight với các hàng khác trong cùng projection.

$$
Q=UW_q,\qquad K=XW_k,\qquad V=XW_v.
$$

Với self-attention, $U=X$. Vẫn có ba bộ weight riêng nên thường $Q,K,V$ khác nhau. Khi đó một score chưa scale là $x_i W_q W_k^\top x_j^\top$, tức dòng bilinear ở bảng trên với $W=W_q W_k^\top$. Với cross-attention, $U$ có thể có $M=2$ hàng decoder, $X$ có $N=3$ hàng encoder. Mỗi query so với cả ba key nên có $2\times3=6$ score.

## Từ một hàng tới cả matrix

Để so mọi cặp, nhân $Q$ với $K^\top$. Cột $j$ của $K^\top$ chính là key thứ $j$ dựng đứng. Dot product cần hai vector dài bằng nhau, gọi độ dài đó là $d_k$ (còn viết là $D_q=D_k$). Ta chia score cho $\sqrt{d_k}$ để tránh chênh lệch quá lớn trước softmax. Sẽ tính thử ngay bên dưới.

$$
E_{ij}=\frac{q_i k_j^\top}{\sqrt{d_k}},
\qquad A_{ij}=\frac{\exp(E_{ij})}{\sum_{\ell=1}^N\exp(E_{i\ell})}.
$$

Mỗi hàng của $A$ cho một bộ weight. Nhân với $V$ để lấy tổng theo các hàng $v_j$.

$$
y_i=\sum_{j=1}^N A_{ij}v_j,\qquad Y=AV.
$$

> [!def] Scaled dot-product attention
> $$
> \operatorname{Attention}(Q,K,V)=
> \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
> $$
> Softmax chạy **ngang từng hàng**, qua các key của cùng một query. Trong code, đó là dim=1 cho matrix hai chiều, đếm trục từ 0.

Tạm xét một mẫu. Batch là nhóm mẫu xử lý cùng lúc. Đặt $D_u,D_x$ là độ dài mỗi hàng của $U,X$ và $d_v$ là độ dài một value.

| Phép tính | Shape của hai thừa số | Shape kết quả |
|---|---|---|
| $UW_q$ | $(M\times D_u)(D_u\times d_k)$ | $M\times d_k$ |
| $XW_k$ | $(N\times D_x)(D_x\times d_k)$ | $N\times d_k$ |
| $XW_v$ | $(N\times D_x)(D_x\times d_v)$ | $N\times d_v$ |
| $QK^\top$ | $(M\times d_k)(d_k\times N)$ | $M\times N$ |
| $AV$ | $(M\times N)(N\times d_v)$ | $M\times d_v$ |

Ta có thể đi từ một query đọc các vùng ảnh tới self-attention qua bảy bước. Ban đầu mỗi hàng của $X$ dài $D$ và vừa làm key vừa làm value. Ở mỗi bước, hãy theo dõi hai việc riêng biệt. Ta dùng gì để tính score và lấy weighted average của những hàng nào?

| Bước | Thay đổi | Công thức |
|---|---|---|
| 1 | Một query, hàm score bất kỳ | $e_i=f_{\rm att}(q,X_i)$ và $c=\sum_i a_i X_i$ |
| 2 | Score là dot product | $e_i=q\cdot X_i$ |
| 3 | Score được scale | $e_i=q\cdot X_i/\sqrt D$ |
| 4 | $M$ query cùng lúc, viết dạng matrix | $E=QX^\top/\sqrt D$ và $Y=AX$ |
| 5 | Key và value có projection riêng | $K=XW_k$, $V=XW_v$, $Y=AV$ |
| 6 | Mỗi hàng của input tạo một query | $Q=XW_q$ |
| 7 | Self-attention dùng cùng một dãy cho cả ba projection | Dot product cần $D_q=D_k$ |

> [!tip] Kiểm tra scale và shape trước khi nhân
> - **Scale.** Mỗi ô của $QX^\top$ hay $QK^\top$ là một dot product thô. Khi gom nhiều query thành một matrix, độ dài của từng query vẫn như cũ. Vì vậy ta vẫn chia từng ô trước khi tính softmax. Khi dùng trực tiếp các hàng của $X$ làm key, ta có $E=QX^\top/\sqrt D$. Sau khi tách key bằng projection, ta có $E=QK^\top/\sqrt{D_q}$ vì query và key cùng độ dài.
> - **Số hàng của mỗi projection matrix.** Mỗi projection tác động riêng lên từng token, nên số hàng của matrix phải bằng số feature của token. Với $X$ cỡ $N\times D_x$, phải dùng **$D_x$** cho chiều đầu của $W_k,W_v$ và cả $W_q$ trong self-attention. Ví dụ $(3\times2)(2\times2)$ nhân được, $(3\times2)(3\times2)$ thì không.
> - **Số hàng của output.** Mỗi query tạo một hàng của $A$ và một hàng của $Y$. Trong self-attention, mỗi token tạo một query nên $M=N$. Vậy $A$ là $N\times N$ và $Y$ là $N\times d_v$.

## Softmax và scale

Softmax biến các score, còn gọi là **logit** trước khi chuẩn hóa, thành một probability distribution trên các key. Có ba cách kiểm tra nhanh.

- Với score hữu hạn, mọi weight đều dương, tổng **mỗi hàng** bằng 1. Tổng mỗi cột có thể khác 1. Nếu ba score bằng nhau thì mỗi key nhận $1/3$.
- Score lớn hơn cho weight lớn hơn. Hai score lệch $\ln 2$ thì weight lớn gấp đôi vì $\exp(\ln 2)=2$. Softmax của $(0,\ln 2)$ là $(1/3,2/3)$.
- Cộng cùng một số $b$ vào cả hàng không đổi kết quả vì tử và mẫu cùng nhân với $e^b$. Khi tính trên máy, trừ score lớn nhất để tránh overflow. Chẳng hạn $(1001,1000)$ cho cùng kết quả với $(1,0)$.

**Vì sao chia cho căn?** Dot product cộng $d_k$ số dạng $q_r k_r$. Để ước lượng, giả sử tất cả các thành phần độc lập, mean 0, variance 1. Khi đó mỗi tích có mean 0 và variance 1 vì $\mathbb E[q_r^2 k_r^2]=1$. Các variance cộng lại thành $d_k$. Vậy standard deviation của tổng là $\sqrt{d_k}$. Chia cho nó đưa standard deviation về 1 theo giả thiết này. Đây là lý do chọn scale, không có gì bảo đảm các feature sau khi học vẫn độc lập.

> [!ex] Tính tay với key dài 64
> Với $d_k=64$, hai dot product là $(8,0)$. Softmax cho $(0.999665,0.000335)$ sau khi làm tròn. Chia **trước** cho $\sqrt{64}=8$, ta có $(1,0)$ rồi $(0.731059,0.268941)$. Khi một weight $a$ gần 1, derivative của nó theo chính logit tương ứng là $a(1-a)$, rất nhỏ. Trong ví dụ này derivative theo logit đầu tăng từ khoảng $0.000335$ lên $0.197$.

![Trừ cùng một số giữ nguyên tỉ lệ. Chia cả hàng cho 8 làm hai weight bớt chênh lệch.](figures/cv20c-scale.svg)

# Self-attention với ba token (mức A)

> [!ex] Tính tay
> Cho ba token $(1,0),(0,1),(1,1)$. Chọn $W_q=I_2$, $W_k=\operatorname{diag}(1,-1)$ và $W_v=\operatorname{diag}(2,1)$. Tính $E,A,Y$ khi không có mask. Làm tròn kết quả tới ba chữ số sau dấu phẩy.

## 1. Tạo Q, K, V

$I_2$ là identity matrix, còn $\operatorname{diag}$ đặt các số trên đường chéo, các ô khác bằng 0. Vì vậy $W_q$ giữ nguyên hàng input, $W_k$ đổi dấu số thứ hai, $W_v$ nhân đôi số đầu. Mỗi key dài 2 nên $d_k=2$, dù có ba token.

$$
Q=X=\begin{bmatrix}1&0\\0&1\\1&1\end{bmatrix},
\quad K=\begin{bmatrix}1&0\\0&-1\\1&-1\end{bmatrix},
\quad V=\begin{bmatrix}2&0\\0&1\\2&1\end{bmatrix}.
$$

## 2. Tính chín score

Ví dụ $q_3 k_2^\top=1\cdot0+1\cdot(-1)=-1$, còn $q_3 k_3^\top=1-1=0$. Tính tương tự cho cả ba hàng.

$$
QK^\top=\begin{bmatrix}1&0&1\\0&-1&-1\\1&-1&0\end{bmatrix},
\quad E=\frac{QK^\top}{\sqrt 2}
\approx\begin{bmatrix}
0.707&0&0.707\\
0&-0.707&-0.707\\
0.707&-0.707&0
\end{bmatrix}.
$$

## 3. Softmax từng hàng

Đặt $t=\exp(1/\sqrt2)\approx2.028115$. Vậy $\exp(-1/\sqrt2)=1/t\approx0.493069$. Chỉ cần tính hai số này một lần.

| Query | Sau exp | Tổng để chia | Weight |
|---|---|---|---|
| 1 | $(t,1,t)$ | $2t+1\approx5.056230$ | $(0.401,0.198,0.401)$ |
| 2 | $(1,1/t,1/t)$ | $1+2/t\approx1.986137$ | $(0.503,0.248,0.248)$ |
| 3 | $(t,1/t,1)$ | $t+1/t+1\approx3.521184$ | $(0.576,0.140,0.284)$ |

Ghép ba hàng ở cột Weight thành $A$. Hàng 2 cộng lại ra $0.999$ vì làm tròn. Cột 1 cộng các số đã in ra $1.480$, hoàn toàn hợp lệ.

## 4. Nhân với V

Với một hàng weight $(a,b,c)$, lấy $a(2,0)+b(0,1)+c(2,1)$. Số đầu là $2(a+c)$, số sau là $b+c$. Ví dụ hàng 3 cho

$$
y_3=\frac{(2t+2,\;1/t+1)}{t+1/t+1}
\approx(1.720,0.424).
$$

Dùng weight chưa làm tròn cho cả ba hàng.

$$
Y=AV\approx\begin{bmatrix}
1.604&0.599\\
1.503&0.497\\
1.720&0.424
\end{bmatrix}.
$$

![Mỗi hàng đi từ dot product qua scale và softmax tới một output. Hàng 3 cho key đầu weight lớn nhất, 0.576.](figures/cv20d-attention.svg)

> [!tip] Kiểm tra khoảng giá trị và sai số làm tròn
> Mỗi output của một head ở bước $AV$ là weighted average của các value. Số đầu phải nằm trong $[0,2]$, số sau trong $[0,1]$. Nếu dùng luôn các weight đã in ở hàng 2, ta ra $(1.502,0.496)$, lệch ở cả hai số. Chỉ làm tròn ở cuối.

# Transformer và positional encoding

Transformer gốc của Vaswani và cộng sự xếp nhiều **encoder block** rồi dùng các **decoder block** để sinh câu. Mỗi block giữ một hàng dài $d_{\rm model}$ cho mỗi token. Ta đã có cách trộn các hàng. Còn thiếu thứ tự.

## Đổi chỗ hai token (mức B)

“Dog chases cat” và “cat chases dog” có cùng ba từ. Nếu chỉ dùng full self-attention trên embedding của từng từ, query của “chases” vẫn so với đúng ba key cũ. Hai weight đổi chỗ cùng hai value, tổng vẫn y hệt. Không có gì cho nó biết con nào đứng trước.

> [!tip] Permutation equivariance và permutation invariance
> Thử theo dõi cả ba hàng output. Khi đổi chỗ token 1 và 3, hàng của “chases” vẫn ở giữa, còn hàng của “dog” và “cat” đi theo hai từ đó. Gọi $P$ là permutation matrix dùng để đổi thứ tự các hàng. Với full self-attention $F$ không có thông tin vị trí hay mask, ta có $F(PX)=PF(X)$. Ta gọi tính chất này là **permutation equivariance**. Nếu lấy thêm mean của tất cả các hàng output thì đổi thứ tự hàng vẫn cho cùng một vector. Phép tính gồm cả bước lấy mean đó có tính **permutation invariance**. Với $F$ ký hiệu cho cả phép tính, ta viết $F(PX)=F(X)$.

## Sinusoidal positional encoding (mức A)

Cách sửa là gắn cho mỗi hàng một mã vị trí trước khi vào block đầu tiên. Một mã tốt nên thỏa các yêu cầu sau.

- Mỗi vị trí có một mã riêng.
- Khoảng cách giữa hai vị trí giống nhau ở câu ngắn và câu dài.
- Dùng được cho câu dài hơn lúc train, và các giá trị bị chặn.
- Deterministic: cùng một vị trí luôn nhận cùng một mã.

Ta thử ba cách theo danh sách này.

1. **Naive.** Gắn chính số thứ tự $p$ làm một số thêm vào. Số đó tăng không giới hạn. Chia cho chỉ số cuối thì chặn được giá trị nhưng vi phạm yêu cầu thứ hai: vị trí 3 thành $3/4=0.75$ trong câu 5 token và $3/10=0.3$ trong câu 11 token. Thêm nữa, vị trí tuyệt đối vốn là tín hiệu yếu, vì vị trí tương đối quan trọng hơn.
2. **Learned lookup table.** Học một vector cho mỗi vị trí, giống cách học embedding của token. Cách này chạy tốt (ViT ở dưới dùng nó) nhưng bảng không có hàng cho vị trí vượt quá kích thước bảng.
3. **Fixed function.** Transformer gốc tạo **positional encoding** từ sin và cos. Một cặp cột thay đổi nhanh để phân biệt hai vị trí gần nhau, cặp khác thay đổi chậm để phân biệt hai vị trí xa nhau. Mọi số đều nằm trong $[-1,1]$ và vị trí nào cũng tính được mã.

Đếm vị trí và cột từ 0. Đặt $d=d_{\rm model}$ chẵn. Với mỗi cặp cột $2i,2i+1$, lấy cùng một góc tính bằng radian.

$$
\begin{aligned}
PE(p,2i)&=\sin\left(p/10000^{2i/d}\right),\\
PE(p,2i+1)&=\cos\left(p/10000^{2i/d}\right).
\end{aligned}
$$

Cộng $PE(p)$ vào embedding tại vị trí $p$. Cũng có thể concatenate thay vì cộng. Với hai vector dài 4, cộng vẫn dài 4, concatenate dài 8.

> [!ex] Tính tay với bốn cột
> Với $d=4$, $i=0$ cho mẫu số $1$, $i=1$ cho $10000^{2/4}=100$. Vậy $PE(p)$ gồm $\sin p,\cos p,\sin(p/100),\cos(p/100)$.
> $PE(0)=(0,1,0,1)$. Tại $p=1$ hai góc là 1 và 0.01, nên $PE(1)\approx(0.8415,0.5403,0.0100,1.0000)$. Số cuối trước khi làm tròn là $\cos(0.01)\approx0.999950$.

![Hai cột sin của cùng một positional encoding. Từ vị trí 0 tới 8, cột 0 đã đi hơn một chu kỳ, cột 2 mới đi 0.08 radian.](figures/cv20e-position.svg)

Dịch vị trí thêm một bước thì góc của mỗi cặp tăng một lượng cố định, bất kể câu dài bao nhiêu. Công thức tính được cho vị trí mới, còn model có dùng tốt ở câu dài hơn lúc train hay không vẫn phải kiểm tra.

> [!tip] Đi sâu hơn: vì sao sin và cos đi thành cặp
> Gọi $\omega$ là góc tăng thêm sau mỗi bước của một cặp cột. Viết một cặp là $(\sin\theta,\cos\theta)$ với $\theta=p\omega$. Dịch $k$ vị trí thì góc tăng thêm $k\omega$, và $\sin(\theta+k\omega)=\sin\theta\cos k\omega+\cos\theta\sin k\omega$. Công thức cộng của cos cũng dùng đúng hai số này. Vậy cặp ở vị trí $p+k$ là cặp ở vị trí $p$ quay đi một góc chỉ phụ thuộc $k$. Vaswani và cộng sự chọn cách mã hóa này vì với mỗi độ dịch cố định, một linear map có thể đưa mã của vị trí cũ sang mã của vị trí mới.

# Multi-head attention (mức A)

Mục tiêu là cho mỗi token liên hệ với các token khác theo nhiều cách. Trong một head, cùng một hàng weight dùng cho mọi cột của $V$. Nếu cần lấy màu từ một vùng và hình dạng từ vùng khác thì một bộ weight có thể bất tiện. **Multi-head attention (MHA)** chạy $h$ phép attention song song. Mỗi head có các projection riêng, do đó có thể học một cách so khớp riêng.

Với self-attention trên $X$ cỡ $N\times d$, head $r$ đọc toàn bộ $X$. Sau đó ghép các output cạnh nhau theo chiều feature và dùng output projection $W_O$ để trộn các cột.

$$
H_r=\operatorname{Attention}(XW_q^{(r)},XW_k^{(r)},XW_v^{(r)}),
$$

$$
\operatorname{MHA}(X)=\operatorname{Concat}(H_1,\ldots,H_h)W_O.
$$

| Thành phần | Shape | $N=3,d=8,h=2,d_k=d_v=4$ |
|---|---|---|
| $W_q^{(r)},W_k^{(r)}$ | $d\times d_k$ | $8\times4$ |
| $W_v^{(r)}$ | $d\times d_v$ | $8\times4$ |
| $A_r$ | $N\times N$ | $3\times3$ |
| $H_r$ | $N\times d_v$ | $3\times4$ |
| Concat | $N\times(h d_v)$ | $3\times8$ |
| $W_O$ | $(h d_v)\times d$ | $8\times8$ |
| MHA | $N\times d$ | $3\times8$ |

![Hai head cùng đọc ba token. Mỗi head có một bảng weight riêng. Ghép các cột của hai output rồi nhân với Wₒ.](figures/cv20f-heads.svg)

> [!ex] Tính tay
> Cách chia thường gặp là $d_k=d_v=d/h$. Ở bảng trên mỗi head chia dot product cho $\sqrt4=2$. Hai head tính tổng cộng $2\cdot3^2=18$ score. Với Transformer base gốc, $d=512,h=8$ nên mỗi head rộng 64, chia cho 8.

# Masked attention (mức A)

Khi train decoder để đoán từ kế tiếp, ta đã có cả câu đúng. Nếu cho hàng 2 nhìn hàng 3 thì model có thể đọc luôn đáp án. **Causal mask** cho hàng $i$ đọc các cột $j\le i$. Thêm matrix $B$ vào score đã scale, trước softmax.

$$
B_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases},
\qquad A=\operatorname{softmax}(E+B).
$$

Vì $\exp(-\infty)=0$ theo giới hạn, ô bị chặn biến mất khỏi cả tử và mẫu. **Padding mask** cũng làm như vậy với các cột thêm vào cho đủ chiều dài khi ghép nhiều câu thành một batch.

![Causal mask trên ví dụ ba token. Hàng 1 chỉ còn một lựa chọn. Hàng 2 chia lại weight cho hai key đầu. Hàng 3 giữ nguyên.](figures/cv20g-mask.svg)

> [!ex] Tính lại hàng 2
> Score mới là $(0,-1/\sqrt2,-\infty)$. Sau exp được $(1,1/t,0)$, chia cho $1+1/t$ được khoảng $(0.670,0.330,0)$. Vậy $y_2$ đổi từ $(1.503,0.497)$ thành khoảng $(1.340,0.330)$. Hàng 1 cho đúng $v_1=(2,0)$.

> [!warn] Score bằng 0 vẫn có weight
> $\exp(0)=1$. Đặt score bị cấm bằng 0 vẫn cho đọc key đó. Xóa weight sau softmax mà quên chia lại thì tổng hàng có thể nhỏ hơn 1. Nếu chặn hết cả hàng thì mẫu bằng 0, softmax không xác định. Mỗi query cần dùng phải còn ít nhất một key hợp lệ.

# Encoder block (mức B)

Attention đã cho các token trao đổi thông tin. Tiếp theo mỗi token cần xử lý các feature vừa nhận, đồng thời giữ được thông tin cũ qua nhiều layer. Đây là hai việc của **feed-forward network** và **residual connection**.

## Feed-forward network (FFN)

Dùng cùng một network cho từng hàng $x$ riêng biệt. Linear layer đầu mở rộng từ $d$ lên $d_{\rm ff}$, activation $\phi$ thêm tính phi tuyến, linear layer sau đưa về $d$ để cộng được với hàng cũ. Transformer gốc dùng ReLU, giữ số dương và đưa số âm về 0.

$$
\operatorname{FFN}(x)=\phi(xW_1+b_1)W_2+b_2.
$$

> [!ex] Tính tay
> Với $x=(2,1)$, chọn layer đầu cho $(x_1,x_2,x_2-x_1)=(2,1,-1)$. Qua ReLU được $u=(2,1,0)$. Layer sau cho $(u_1+u_3,u_2)=(2,1)$. Vẫn là một hàng, chiều rộng đi từ 2 lên 3 rồi về 2.

> [!tip] Khi nào FFN chiếm 2/3 số weight?
> Khi $d_{\rm ff}=4d$, linear layer đầu của FFN đưa mỗi hàng từ $d$ lên $4d$ feature, layer sau đưa từ $4d$ về $d$. Hai matrix này có tổng cộng $8d^2$ weight. MHA với $h d_k=h d_v=d$ có $4d^2$ weight cho bốn projection. Tỉ lệ $8/(8+4)=2/3$ đúng khi chỉ đếm các matrix này trong một encoder block. Cả model còn có embedding, bias và có thể có cross-attention.

## Add and Norm

**Add** là cộng input vào output của một phần trong block, $z=x+F(x)$. Nhánh đi thẳng này gọi là residual connection, cùng ý tưởng với ResNet.

Hãy bắt đầu từ **batch normalization**, phép chuẩn hóa từng feature bằng mean và variance tính qua các mẫu trong một batch. Cách đó khó dùng cho sequence. Các câu trong một batch dài ngắn khác nhau, và các thống kê phụ thuộc vào việc câu nào nằm chung batch. **Layer normalization (LN)** chỉ dùng các số của một token. Nó đưa các feature của từng hàng về cùng thang đo, rồi nhân và cộng với hai vector học được $\gamma,\beta$. Gọi $\mu$ là mean của $d$ số trên hàng, $\sigma^2$ là mean của các bình phương độ lệch so với $\mu$. Thêm $\epsilon>0$ nhỏ để tránh chia cho 0.

$$
\operatorname{LN}(z)_j=\gamma_j\frac{z_j-\mu}{\sqrt{\sigma^2+\epsilon}}+\beta_j.
$$

> [!ex] Tính tay
> $x=(1,2)$, $F(x)=(1,2)$ cho $z=(2,4)$. Khi đó $\mu=3$, $\sigma^2=(1+1)/2=1$. Với $\gamma=(1,1)$, $\beta=(0,0)$ và $\epsilon$ rất nhỏ, kết quả xấp xỉ $(-1,1)$.

> [!tip] Layer normalization tính mean và variance theo trục nào?
> Với input có shape $(B,N,d)$, chọn một mẫu trong batch và một token trong mẫu đó. Ta còn lại một hàng gồm $d$ feature. LN trong Transformer tính mean và variance chỉ theo **trục feature** của hàng này. Với $(2,3,8)$, hai mẫu có ba token mỗi mẫu. Ta tính riêng sáu mean và sáu variance, mỗi cặp từ tám số của cùng một token.

## Ghép một block

Transformer gốc đặt LN sau phép cộng (**post-LN**). Bỏ qua dropout, tức bước tắt ngẫu nhiên một số phần tử khi train, ta đi qua hai bước sau.

$$
\begin{aligned}
S&=\operatorname{LN}(X+\operatorname{MHA}(X)),\\
Z&=\operatorname{LN}(S+\operatorname{FFN}(S)).
\end{aligned}
$$

![Encoder gốc có hai đường cộng tắt. MHA trộn các hàng, FFN xử lý từng hàng. Mỗi lần cộng xong mới qua LN.](figures/cv20h-encoder.svg)

$X,S,Z$ đều có shape $N\times d$. Nhờ vậy ta có thể xếp $N_e$ encoder block liên tiếp. Mỗi block có bộ weight riêng.

# Decoder (mức B)

Để sinh caption, cho decoder đọc các token đã biết và output cuối của encoder. Transformer gốc xếp $N_d$ decoder block. Mỗi block có ba phần, mỗi phần kèm Add and Norm.

1. **Masked self-attention** đọc các token đích tới vị trí hiện tại.
2. **Cross-attention** lấy query từ phần vừa tính, key và value từ output của **encoder block cuối**. Mọi decoder block đều đọc nguồn này. Có thể đọc toàn bộ ảnh.
3. **FFN** xử lý từng hàng. Sau block cuối, một linear layer cho một logit mỗi từ trong vocabulary. Softmax lần này chạy qua các từ có thể sinh.

![Một decoder block của Transformer gốc. Masked self-attention đọc các token đích. Cross-attention lấy Q từ decoder, K và V từ encoder block cuối. Sau đó là FFN. Mỗi phần kết thúc bằng Add and Norm.](figures/cv20m-decoder.svg)

> [!ex] Dịch dãy đi một bước khi train
> Để sinh “a dog” rồi dừng, input là (START, a, dog), target là (a, dog, END). Hàng 2 đọc START và “a” để đoán “dog”. Đường chéo được phép vì input đã dịch. Khi train, ba hàng tính được song song. Khi sinh câu, phải có “a” rồi mới dùng nó để đoán tiếp.

## Mỗi phần để làm gì

Quay lại lúc decoder đang viết “a dog”. Ta cần biết thứ tự hai từ, tìm vùng ảnh phù hợp và xử lý thông tin vừa lấy được. Khi train, ta còn phải giữ kín từ sắp đoán. Bốn thành phần sau chia nhau làm những việc đó.

| Thành phần | Vai trò | Cách thực hiện |
|---|---|---|
| Positional encoding | Cho biết thứ tự token | Cộng mã vị trí vào embedding để phân biệt cùng một từ ở các vị trí khác nhau |
| Multi-head attention | Đọc nhiều vị trí theo nhiều cách trong cùng một layer | Mỗi head có một bảng weight $A$ riêng nên có thể tập trung vào một vùng khác nhau |
| Feed-forward network | Xử lý các feature của từng token | ReLU hoặc GELU giữa hai linear layer tạo tính phi tuyến |
| Masked multi-head attention | Chặn các token tương lai trong decoder | Đặt các score phía trên đường chéo bằng $-\infty$ trước softmax |

Transformer có ba hyperparameter chính. Cột cuối cho giá trị của base model trong paper gốc để tham khảo.

| Hyperparameter | Ý nghĩa | Vaswani và cộng sự, base model |
|---|---|---|
| #Layers $N_e$, $N_d$ | Số encoder block và số decoder block | 6 và 6 |
| #Heads $h$ | Số attention head trong mỗi MHA | 8 |
| #Width $d_{\rm ff}$ | Độ rộng hidden layer của FFN | 2048, với $d_{\rm model}=512$ |

## RNN, CNN hay Transformer

Trở lại hai manh mối ở vị trí 1 và 7. Để chọn model, ta cần biết thông tin đi qua bao nhiêu bước để tới đích, những bước nào chạy song song được và phải lưu bao nhiêu score.

| Model | Điểm mạnh | Điểm yếu |
|---|---|---|
| RNN | Hidden state cuối có thể mang thông tin từ mọi vị trí trước đó | Phải tính xong hidden state trước mới tính được state sau |
| 1D convolution | Các vị trí output của cùng một layer tính được song song | Với kernel nhỏ và không dilation, phải xếp nhiều layer để mỗi output thấy cả dãy dài |
| Transformer | Full self-attention cho mỗi token đọc cả input trong một bước. Các query tính được song song. Có thể xử lý tập không thứ tự hoặc thêm positional encoding để xử lý dãy có thứ tự | Lưu cả bảng attention cần bộ nhớ $O(n^2)$ với dãy dài $n$ |

> [!tip] Độ dài đường đi và bộ nhớ
> - Trong RNN, thông tin từ vị trí 1 phải đi qua sáu lần cập nhật mới tới vị trí 7. Mỗi lần cập nhật có thể giữ chi tiết cũ hoặc thay nó bằng thông tin mới. Vì thế dù hidden state cuối phụ thuộc vào cả dãy, nó vẫn có thể mất chi tiết ở đầu câu. Đây là bottleneck khi decoder chỉ nhận hidden state cuối của encoder.
> - Full self-attention nối trực tiếp vị trí 1 với vị trí 7 trong một bước. Để làm được vậy cho mọi cặp token, mỗi head tính $N^2$ score. Tăng từ 100 lên 200 token làm số score tăng từ 10 000 lên 40 000, và bộ nhớ để lưu bảng cũng gấp bốn. Convolution với kernel nhỏ cố định chỉ tăng số vị trí gấp đôi.

# Vision Transformer (ViT, mức A)

Phân loại ảnh chỉ cần một dự đoán cho cả ảnh. Ta có thể dùng encoder mà bỏ decoder sinh câu. Vướng mắc còn lại là biến ảnh thành dãy. Nếu mỗi pixel là một token, chỉ một ảnh $224\times224$ đã có $50\,176$ token. ViT của Dosovitskiy và cộng sự gom các pixel gần nhau thành patch.

## 1. Patch và linear patch embedding

Ảnh cao $H$, rộng $W$, có $C$ channel. Cắt thành các patch $P\times P$ không chồng nhau. Giả sử cả $H,W$ đều chia hết cho $P$. Đọc lần lượt từ trái sang phải, từ trên xuống dưới.

$$
N=\frac H P\frac W P,\qquad F=P^2 C.
$$

$N$ đếm **patch**, $F$ đếm **số trong một patch**. Trải phẳng từng patch thành một hàng dài $F$ (flatten). Ta được $X_p$ cỡ $N\times F$. Dùng chung một linear layer với weight $E_p$ cỡ $F\times D$ để mỗi patch cho một embedding dài $D$. Chữ $D$ ở ViT đóng vai trò $d_{\rm model}$.

![Ảnh một channel 4 × 4 cho bốn patch. Patch đầu trải thành hàng 1, 2, 3, 4 rồi qua cùng projection với ba patch còn lại.](figures/cv20i-patches.svg)

> [!ex] Tính tay
> Với $P=2,C=1,D=2$, patch đầu có hai hàng $(1,2)$ và $(3,4)$. Chọn hai cột của $E_p$ là $(1,1,1,1)^\top$ và $(1,0,0,-1)^\top$, bias bằng 0. Embedding là $(1+2+3+4,1-4)=(10,-3)$. Cả bốn patch cho shape $4\times2$.

## 2. Class token và position embeddings

Muốn lấy một vector đại diện cả ảnh, ViT gốc thêm một hàng học được $x_{\rm class}$ vào **đầu** dãy. Hàng này gọi là **class token** hay **[CLS]**. Ban đầu mọi ảnh dùng chung vector đó. Qua self-attention, nó nhận thông tin từ các patch nên output phụ thuộc vào ảnh. Nó không chứa sẵn nhãn đúng.

Thêm vị trí để model phân biệt trời ở trên với trời ở dưới. ViT gốc học bảng **position embeddings** $E_{\rm pos}$ có một hàng cho mỗi vị trí, kể cả [CLS]. Bỏ bias để viết gọn.

$$
Z_0=\begin{bmatrix}x_{\rm class}\\X_p E_p\end{bmatrix}+E_{\rm pos},
\qquad E_{\rm pos}\in\mathbb R^{(N+1)\times D}.
$$

Ở ví dụ nhỏ, thêm [CLS] đưa $4\times2$ lên $5\times2$. Cộng position embeddings vẫn là $5\times2$. Ví dụ patch đầu nhận thêm $(0.5,1)$ thì hàng này thành $(10.5,-2)$.

## 3. Encoder và classification head

Có một thay đổi so với encoder gốc. ViT dùng **pre-LN**, đặt LN trước MHA và FFN. Nhánh residual vẫn đi thẳng. FFN ở đây dùng GELU, một activation trơn với công thức $x\Phi(x)$, trong đó $\Phi$ là cumulative distribution function của standard normal.

$$
\begin{aligned}
S_\ell&=Z_{\ell-1}+\operatorname{MHA}(\operatorname{LN}(Z_{\ell-1})),\\
Z_\ell&=S_\ell+\operatorname{FFN}(\operatorname{LN}(S_\ell)).
\end{aligned}
$$

Mọi patch đều đã có sẵn nên không cần causal mask. Qua $L$ block, lấy hàng 0 của $Z_L$ rồi áp dụng LN cuối. **Classification head** biến vector này thành một logit cho mỗi class. Trong paper, head là một MLP nhỏ có một hidden layer khi pre-train và là một linear layer duy nhất khi **fine-tune** (train tiếp model đã học trên bài toán đích). Ta dùng bản linear.

## 4. Theo một ảnh qua ViT-B/16

Chữ B chỉ cấu hình Base, số 16 là cạnh patch. Với ảnh RGB $224\times224$, mỗi chiều có $224/16=14$ patch. Vậy có $14^2=196$ patch và **197 token** kể cả [CLS]. Mỗi patch chứa $16^2\cdot3=768$ số. ViT-Base cũng chọn $D=768$. Hai số này tình cờ bằng nhau, projection vẫn có weight phải học.

![ViT-B/16 có 196 patch, thêm một class token, cộng vị trí rồi qua 12 encoder block. Chỉ hàng đầu đi tới classification head.](figures/cv20j-vit.svg)

| Bước | Shape cho một ảnh |
|---|---|
| Input | $224\times224\times3$ |
| Flatten | $196\times768$ |
| $X_p E_p$ | $(196\times768)(768\times768)=196\times768$ |
| [CLS] và $E_{\rm pos}$ | $197\times768$ |
| $Q,K,V$ mỗi head | Mỗi matrix $197\times64$ vì $768/12=64$ |
| $A$ mỗi head | $197\times197$, tức $38\,809$ weight |
| $AV$ và concat 12 head | $197\times64$ rồi $197\times768$ |
| FFN | $197\times768\to197\times3072\to197\times768$ |
| Sau mỗi block trong 12 block | $197\times768$ |
| LN của hàng 0 | $1\times768$ |
| Linear head cho 10 class | $(1\times768)(768\times10)=1\times10$ |

Với batch gồm $B$ ảnh, $Z_0$ có shape $(B,197,768)$. Gom các head lại, $A$ có shape $(B,12,197,197)$ ở mỗi block. Với 10 class, linear head cho shape $B\times10$.

## 5. Các cỡ model và parameter nằm ở đâu (mức C)

Bảng 1 của paper định nghĩa ba cỡ. Tên như ViT-L/16 nghĩa là model Large với patch $16\times16$. Patch nhỏ hơn cho nhiều token hơn nên tốn hơn.

| Model | Số block $L$ | Độ rộng $D$ | Độ rộng FFN | Số head | Parameter |
|---|---|---|---|---|---|
| ViT-Base | 12 | 768 | 3072 | 12 | 86M |
| ViT-Large | 24 | 1024 | 4096 | 16 | 307M |
| ViT-Huge | 32 | 1280 | 5120 | 16 | 632M |

> [!ex] Đếm tay 86 triệu parameter
> Lấy ViT-B/16 với input $224\times224$, linear head cho 1000 class, tính cả bias.
> - Patch projection: $768\cdot768+768=590\,592$. [CLS]: $768$. Bảng vị trí: $197\cdot768=151\,296$.
> - MHA trong một block: 12 head gộp lại dùng $768\times768$ weight cho mỗi matrix $W_q,W_k,W_v$, và $W_O$ cũng cỡ đó. Tính cả bias là $4\cdot590\,592=2\,362\,368$.
> - FFN trong một block: $(768\cdot3072+3072)+(3072\cdot768+768)=4\,722\,432$.
> - Hai LN trong một block: $2\cdot(768+768)=3072$. Một block có $7\,087\,872$, mười hai block có $85\,054\,464$.
> - LN cuối: $1536$. Linear head: $768\cdot1000+1000=769\,000$.
>
> Tổng là $86\,567\,656$. Riêng các FFN giữ $12\cdot4\,722\,432=56\,669\,184$, khoảng $65\%$. Đây chính là con số 2/3 của FFN ở phần encoder block, kiểm tra trên một model thật.

# Transformer trong computer vision (mức C)

**ViT và ResNet.** Có hai khác biệt nên nhớ.

- **Shape qua các layer.** ResNet có dạng hierarchical. Mỗi stage giảm độ phân giải một nửa và tăng số channel. Với input $224\times224$, ResNet-18 đi qua $56\times56\times64$, $28\times28\times128$, $14\times14\times256$ và $7\times7\times512$. ViT giữ một shape ở mọi block, với ViT-B/16 là $197\times768$.
- **Thứ có sẵn trong kiến trúc.** Convolution ưu tiên vùng lân cận và xử lý mọi vị trí như nhau ngay từ cách xây dựng. ViT cắt patch cục bộ, nhưng ngay ở block đầu hai patch ở hai góc ảnh đã có thể trao đổi thông tin, và model phải học phần lớn quan hệ không gian từ dữ liệu. Trong thí nghiệm của paper ViT, ViT chỉ train trên ImageNet (khoảng 1.3 triệu ảnh) thấp hơn ResNet cùng cỡ vài điểm. Khi pre-train trên tập lớn hơn (ImageNet-21k với 14 triệu ảnh, JFT với 300 triệu ảnh), nó đuổi kịp rồi vượt lên. DeiT cho thấy có thể train ViT đạt kết quả tốt chỉ với ImageNet. Augmentation mạnh hơn tạo nhiều phiên bản của cùng một ảnh. Ở bản dùng distillation, model còn học từ dự đoán của một model đã train trước đó. Kết quả so sánh phụ thuộc vào dữ liệu và cách train.

**Swin Transformer.** Swin là một “Hierarchical ViT”, đúng như tên paper. Swin đưa các stage của CNN trở lại và làm attention rẻ hơn. Để giảm số cặp, chia lưới thành các window, chỉ tính attention trong từng window. Dịch cách chia ở block sau để các ô trước đó khác nhóm có thể gặp nhau. Giữa các stage, patch merging gom mỗi nhóm $2\times2$ token thành một, nên mỗi cạnh của lưới giảm một nửa và độ rộng tăng gấp đôi. Paper bắt đầu từ patch $4\times4$ và dùng window $7\times7$.

![Lưới 8 × 8 có bốn window 4 × 4. Dịch ranh giới hai ô theo cả hai chiều đưa hai ô A và B vào cùng một window.](figures/cv20k-windows.svg)

> [!ex] Tính tay
> Ở lưới bên trái, full attention cần $64^2=4096$ score mỗi head. Bốn window, mỗi window 16 token, cần $4\cdot16^2=1024$. Hai ô sát nhau nhưng khác window chưa đọc nhau được cho tới khi dịch. Khi cỡ window cố định, số token gấp đôi thì số score cũng chỉ gấp đôi. Full attention sẽ làm nó gấp bốn.

Còn vài cách khác để chọn token và query.

- **[CrossViT](https://arxiv.org/abs/2103.14899)** dùng hai nhánh có patch size khác nhau, trao đổi qua cross-attention. **[CCT](https://arxiv.org/abs/2104.05704)** dùng convolution để tạo token.
- **DETR** (DEtection TRansformer) của Carion và cộng sự, cũng gặp ở bài [9](/learn/cv/9-object-detection), đưa feature của CNN qua một Transformer encoder. Decoder nhận một tập cố định các **object query** học được, 100 query trong paper. Mỗi query đọc ảnh bằng cross-attention rồi cho một bounding box và một class. Một query có thể cho kết quả “no object”.
- Trong **[Taming Transformers](https://arxiv.org/abs/2012.09841)**, VQGAN biểu diễn ảnh bằng một lưới mã rời rạc. Transformer học sinh dãy mã rồi decoder của VQGAN dựng lại ảnh.

# Bài tập tổng hợp có lời giải

> [!ex] Bài tập
> A small ViT takes a $4\times8$ RGB image, non-overlapping $4\times4$ patches and one class token. Let $D=8$, $h=2$ and $d_k=d_v=D/h$. Ignore biases.
> (a) Give the patch projection shape, the encoder input shape and the attention matrix shape per head.
> (b) In one head the class query is $(2,0,0,0)$. The keys in class, left, right order are $(1,0,0,0)$, $(0,1,0,0)$ and $(-1,0,0,0)$. Compute the scaled scores and weights.
> (c) The first coordinates of the corresponding values are $2,4,8$. Find the first coordinate of the class output of this head. Repeat with the right patch masked.
> (d) Give the shapes after concatenation and after a linear classifier for five classes.

![Ảnh có hai patch. Query của class token đọc ba key. Khi mask chặn patch bên phải, ta phải tính lại mẫu số của softmax.](figures/cv20l-problem.svg)

## Lời giải

**(a)** Có $(4/4)(8/4)=2$ patch. Mỗi patch có $4^2\cdot3=48$ số nên $E_p$ cỡ $48\times8$. Hai hàng sau projection cộng thêm một hàng [CLS] cho input $3\times8$. Mỗi head có ba query và ba key, nên $A$ cỡ $3\times3$.

**(b)** Dot product thô là $(2,0,-2)$. Chia cho $\sqrt{8/2}=2$ được $(1,0,-1)$. Mẫu số $e+1+e^{-1}\approx4.086161$.

$$
a=\frac{(e,1,e^{-1})}{e+1+e^{-1}}
\approx(0.665,0.245,0.090).
$$

**(c)** Dùng cùng weight cho từng cột của $V$. Để tính tọa độ đầu của output, ta chỉ cần ba số đã cho ở cột đầu.

$$
y_{\rm first}=\frac{2e+4+8e^{-1}}{e+1+e^{-1}}\approx3.030.
$$

Che patch phải cho score $(1,0,-\infty)$. Weight mới xấp xỉ $(0.731,0.269,0)$. Kết quả giảm vì value lớn nhất không còn tham gia.

$$
y'_{\rm first}=\frac{2e+4}{e+1}\approx2.538.
$$

**(d)** Ghép hai output $3\times4$ thành $3\times8$. Sau output projection và các block, lấy hàng [CLS] qua LN được $1\times8$. Nhân với weight $8\times5$ cho $1\times5$ logit.

> [!warn] Hay sai
> - Chia cho căn của số token hoặc của $D$ thay vì căn của độ dài key **mỗi head**.
> - Softmax theo cột, hoặc dùng $AK$ ở bước cuối. Nhìn lại từng hàng $A$ rồi nhân với $V$.
> - Áp causal mask cho ViT phân loại ảnh. Khi đó hàng [CLS] đầu tiên chỉ thấy chính nó.
> - Quên [CLS] khi đếm hàng, hoặc tính mỗi position embedding thành một token mới.

# Năm câu tự kiểm tra

Tự làm ra giấy trước rồi mới mở lời giải. Đếm hàng và cột của attention từ 1. Riêng positional encoding đếm từ 0.

1. One query has scaled scores $(0,\ln 2,\ln 3)$ and scalar values $(2,4,8)$. Find the weights and output. What changes if you add 7 to every score?
2. Row 2 of a causal self-attention layer has raw dot products $(0,2,10)$, $d_k=4$ and scalar values $(1,3,100)$. Find the masked weights and output.
3. A decoder has 5 tokens and reads 7 encoder tokens. Both widths are 24. For 3 equal heads with $d_k=d_v=24/3$, give the shapes of $Q,K,V,A,AV$ per cross-attention head, the concatenation and $W_O$. How many scores are there across all heads?
4. For sinusoidal encoding with $d=4$, compute $PE(2,1)$ and $PE(2,2)$ using zero-based indices. Does adding this encoding change the width?
5. A ViT uses a $96\times128$ RGB image, $16\times16$ patches, one class token and $D=192$. Give the patch count, patch projection shape, position table shape and number of scores per head. Repeat the score count with $8\times8$ patches.

> [!sol] Câu 1
> Sau exp được $(1,2,3)$, tổng 6. Weight là $(1/6,2/6,3/6)$. Output bằng $(2+8+24)/6=17/3\approx5.667$. Cộng 7 nhân cả tử và mẫu với $e^7$, nên weight và output giữ nguyên.

> [!sol] Câu 2
> Chia cho 2 được $(0,1,5)$. Hàng 2 chặn cột 3 nên còn $(0,1,-\infty)$. Weight là $(1,e,0)/(1+e)\approx(0.269,0.731,0)$. Output bằng $(1+3e)/(1+e)\approx2.462$. Dù value cuối là 100, nó không đóng góp gì.

> [!sol] Câu 3
> Mỗi head rộng 8. Decoder cho $Q$ cỡ $5\times8$. Encoder cho $K,V$ cùng cỡ $7\times8$. Vậy $A$ cỡ $5\times7$ và $AV$ cỡ $5\times8$. Ghép ba head được $5\times24$, nhân $W_O$ cỡ $24\times24$. Tổng số score là $3\cdot5\cdot7=105$.

> [!sol] Câu 4
> Cột 1 là cos của cặp $i=0$ nên $PE(2,1)=\cos 2\approx-0.4161$. Cột 2 là sin của cặp $i=1$ nên $PE(2,2)=\sin(2/100)\approx0.0200$. Cộng theo từng phần tử vẫn rộng 4.

> [!sol] Câu 5
> Có $6\cdot8=48$ patch, mỗi patch dài $16^2\cdot3=768$. Projection có shape $768\times192$. Thêm [CLS] nên bảng vị trí có shape $49\times192$. Mỗi head tính $49^2=2401$ score. Khi $P=8$, có $12\cdot16=192$ patch, tức 193 token và $193^2=37\,249$ score.

# Thẻ ghi nhớ

| Khái niệm | Nhớ gì |
|---|---|
| Context | Mỗi bước decoder có thể lấy một tổng khác nhau từ cùng nguồn |
| Query, key, value | So $Q$ với $K$, dùng weight để lấy tổng các hàng $V$ |
| Score | $E=QK^\top/\sqrt{d_k}$ |
| Softmax | Từng hàng của $A$ cộng lại bằng 1 |
| Output | $(M\times N)(N\times d_v)=M\times d_v$ |
| Self / cross | Self lấy cả ba từ $X$. Cross lấy $Q$ từ $U$, còn $K,V$ từ $X$ |
| Position | Với sinusoidal encoding, cột chẵn sin, cột lẻ cos, cùng góc trong một cặp |
| Vì sao cần vị trí | Full self-attention không có thông tin vị trí hay mask có tính permutation equivariance. Đổi thứ tự input thì output đổi theo, $F(PX)=PF(X)$ |
| Multi-head | Ghép cột rồi nhân $W_O$, thường $d_k=d_v=d/h$ |
| Causal mask | $j>i$ nhận $-\infty$ trước softmax |
| Encoder | MHA trộn token, FFN xử lý từng token, LN theo feature |
| Decoder | Masked self-attention, cross-attention, FFN |
| Cross-attention | $Q$ từ decoder, $K,V$ từ encoder block cuối |
| FFN | $d\to d_{\rm ff}\to d$ với ReLU hoặc GELU. Khoảng 2/3 số weight khi $d_{\rm ff}=4d$ |
| LN | Mean và variance qua $d$ feature của một token |
| Hyperparameter | #Layers, #Heads, #Width của FFN |
| RNN, CNN, Transformer | Tuần tự. Song song nhưng cục bộ. Song song và toàn cục, tốn bộ nhớ $O(n^2)$ |
| ViT | $HW/P^2$ patch, mỗi patch $P^2 C$ số, thêm một [CLS] |
| ViT-B/16 | Ảnh $224\times224$ cho $197\times768$, 12 head mỗi block, 12 block |
| Swin | Attention trong window, shifted window, patch merging giữa các stage |

# Đi sâu hơn: patch embedding bằng convolution

Nhìn lại cột đầu của $E_p$ ở ví dụ ảnh $4\times4$. Nó nhân từng pixel với 1 rồi cộng. Viết hai cột thành hai kernel theo đúng thứ tự flatten.

$$
K_1=\begin{bmatrix}1&1\\1&1\end{bmatrix},
\qquad K_2=\begin{bmatrix}1&0\\0&-1\end{bmatrix}.
$$

Đặt cả hai lên patch đầu, nhân từng ô rồi cộng, được 10 và $-3$. Trượt ngang hai pixel thì vừa khít patch thứ hai. Với patch có hai hàng $(5,6),(7,8)$ ta được $(26,-3)$. Vậy một convolution theo quy ước CNN (cross-correlation, không lật kernel) đã làm luôn việc cắt patch và projection.

Tổng quát, dùng $D$ filter cỡ $P\times P\times C$, stride $P$, không padding và cùng bias với linear layer. Output cỡ $(H/P)\times(W/P)\times D$. Trải hai trục đầu theo thứ tự duyệt patch là ra đúng $N\times D$.

# Đi sâu hơn: đổi độ phân giải khi fine-tune

Đã train ViT-B/16 với ảnh $224\times224$. Giờ muốn train tiếp trên ảnh $384\times384$ để thấy chi tiết nhỏ. Cạnh patch vẫn là 16 nên projection cũ dùng được. Nhưng mỗi chiều giờ có $384/16=24$ patch. Bảng vị trí cũ có 197 hàng, dãy mới cần $24^2+1=577$ hàng.

Theo mục 3.2 của paper ViT, ta dùng **2D interpolation** cho phần ứng với các patch.

1. Tách riêng hàng vị trí của [CLS]. Đưa 196 hàng còn lại về lưới $14\times14\times768$.
2. Nội suy từng channel trên hai trục không gian thành $24\times24\times768$. Như vậy ô ở cuối một hàng sẽ không bị coi là hàng xóm ngang của ô đầu hàng sau.
3. Trải thành $576\times768$ rồi ghép lại hàng [CLS]. Bảng mới có shape $577\times768$. Số score mỗi head tăng từ $38\,809$ lên $577^2=332\,929$.

# Đọc thêm

- Lena Voita, [NLP Course: Sequence to Sequence and Attention](https://lena-voita.github.io/nlp_course/seq2seq_and_attention.html). Nhiều hình minh họa, có animation.
- Bahdanau, Cho và Bengio, [Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473), bản thảo 2014, ICLR 2015. Xem cách tính context riêng ở mỗi bước dịch.
- Luong, Pham và Manning, [Effective Approaches to Attention-based Neural Machine Translation](https://arxiv.org/abs/1508.04025), EMNLP 2015. Hàm score dot product và general.
- Xu và cộng sự, [Show, Attend and Tell: Neural Image Caption Generation with Visual Attention](https://proceedings.mlr.press/v37/xuc15.html), ICML 2015. Attention trên các vùng ảnh khi sinh caption.
- Vaswani và cộng sự, [Attention Is All You Need](https://arxiv.org/pdf/1706.03762), 2017. Mục 3 về Transformer, một footnote ở mục 3.2.1 giải thích scale và mục 4 so sánh self-attention với RNN, CNN.
- Dosovitskiy và cộng sự, [An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale](https://arxiv.org/pdf/2010.11929), bản thảo 2020, ICLR 2021. Mục 3 và bảng 1 cho kiến trúc và các cấu hình ViT.
- Liu và cộng sự, [Swin Transformer: Hierarchical Vision Transformer using Shifted Windows](https://arxiv.org/abs/2103.14030), ICCV 2021. Xem cách dịch window.
- Carion và cộng sự, [End-to-End Object Detection with Transformers](https://arxiv.org/abs/2005.12872), ECCV 2020. Object query và dự đoán theo tập.
