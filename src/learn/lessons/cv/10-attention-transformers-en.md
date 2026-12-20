---
title: "CV 10: Attention and Vision Transformers"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Transformers"
summary: "This lesson works through attention with queries, keys and values, builds a Transformer for sequences and uses image patches for classification with a Vision Transformer."
lang: "en"
translation: "cv/10-attention-transformers"
twin: "yes"
---

A dog stands on the left of a photo and a ball lies at the far right. A model is writing “a dog chases a ball”. A floppy ear helps with “dog”. For “ball” it needs the other side of the photo. **Attention** lets the model draw different information from the same image at each step. We will compute that change by hand, build a Transformer around attention and use its encoder for image classification.

> [!key] What you need
> Lessons [0.1](/learn/cv/0-1-vectors-matrices) (dot products, matrix multiplication), [0.4](/learn/cv/0-4-machine-learning-basics) (softmax, loss) and [8](/learn/cv/8-neural-networks-cnn) (linear layers, convolution, residual connections). At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember the concepts. At **level C**, read for the main idea.

> [!tip] Roadmap
> Trace how far information travels in an RNN and a CNN. Start with one query reading three image regions, then compute three queries at once. Add positions, multiple heads and masks to build the encoder and decoder. Finally follow one image through ViT. After the memory card, we go deeper into two steps in ViT. We use convolution to compute patch embeddings, then adapt the position embeddings for fine-tuning on higher-resolution images.

# Sequence models and context (level B)

A **sequence** consists of items in order, such as words in a sentence or audio samples over time. We call each unit fed to the model a **token**. A token might be part of a word or a piece of an image called a **patch**. The model works with a vector of numbers for each token, its **embedding**. Stacking $N$ vectors of length $D$ as rows gives $X$ of shape $N\times D$.

Such a model can be asked for several kinds of output. The label can be one number or one class for the whole sequence (ECG classification, stock prediction). It can also be another sequence (machine translation, speech recognition, image captioning). Attention was invented for this last group, so we follow it.

To interpret “bank” in “we rested on the bank of the river”, it helps to see “river”. The surrounding information that helps interpret a token is its **context**. Suppose two clues sit at positions 1 and 7.

![An RNN passes information through six steps. A central convolution reads three cells. One full attention query can read all seven.](figures/cv20a-context-en.svg)

- A **recurrent neural network (RNN)** keeps a vector called a hidden state. At step $t$ it computes $h_t=f(x_t,h_{t-1})$. Getting from $h_1$ to $h_7$ takes six successive updates. An RNN can retain distant information, but it must wait for the previous step and can lose details along the way. A forward-only RNN has yet to see “river” when it reaches “bank”. Variants of the unit $f$ such as LSTM and GRU add gates that decide what to keep and what to forget, and several RNN layers can be stacked. The chain of steps remains.
- **1D convolution** can compute many positions in parallel. With width 3, stride 1 and no dilation, each layer extends the visible input region (the receptive field) by one cell on either side. After 1, 2 and 3 layers the centre sees 3, 5 and 7 cells. A CNN with $3\times3$ image kernels grows its field similarly. Dilated convolution spaces its samples apart to reach farther sooner. WaveNet, a model for raw audio, is built exactly this way.
- **Full self-attention** lets each token read the whole sequence directly in one layer. The path between positions 1 and 7 has length one. What is left to decide is how much to take from each position, and the rest of this lesson is about that decision.

# Attention with one query

## Seq2Seq and the bottleneck

In **sequence-to-sequence (Seq2Seq)** tasks such as translation, the **encoder** reads the source sequence and the **decoder** generates the target sequence. In a simple RNN version the encoder passes a single fixed **context vector** to the decoder. Whether a sentence has 5 words or 50, a vector of length 256 still gives the decoder just 256 numbers for the whole sentence. This is the bottleneck of Seq2Seq.

The bottleneck has two consequences. Quality drops quickly as the source sentence gets longer. And the decoder sees the same summary at every step, although different parts of the source are useful at different steps.

Bahdanau and colleagues (2014) removed the bottleneck with a simple change: do not throw the encoder states away. Keep all $N$ of them as rows $X_j$ and let the decoder look back at them at every step. The decoder uses its current state as a **query** $q$. We need a number for how well each row matches what the query seeks. Call the scoring function $f_{\rm att}$. Attention takes three steps.

1. Compute the **attention score** $e_j=f_{\rm att}(q,X_j)$. A small neural network (additive attention) can do this, or a dot product when both vectors have the same length.
2. Convert scores to **attention weights** $a_j$ with softmax. A better match gets a larger share.
3. Multiply each row by its share and add the results. This gives the context vector for this step.

$$
a_j=\frac{\exp(e_j)}{\sum_{\ell=1}^N\exp(e_\ell)},
\qquad c=\sum_{j=1}^N a_j X_j.
$$

The weights are positive and sum to 1, so $c$ is a weighted average of the rows. It always has the length of one row, however long the source is. The bottleneck is gone because $c$ is rebuilt at every step with new weights.

**Which score function? (level C)** The paper of Luong and the paper of Bahdanau use score functions that differ only in how $q$ and $X_j$ are compared. Write $[q,X_j]$ for the two rows placed side by side.

| Score | Formula | What is learned |
|---|---|---|
| Dot product (Luong 2015) | $q X_j^\top$ | Nothing. The two lengths must be equal |
| Bilinear, also called general (Luong 2015) | $q W X_j^\top$ | A matrix $W$ |
| MLP, also called additive (Bahdanau 2014) | $\tanh([q,X_j]W_1)\,w_2$ | A matrix $W_1$ and a column $w_2$ |

The Transformer keeps the first line and adds a scale. The rest of the lesson uses only that one.

Stack the weights from successive steps to see the **alignment**, which source positions each step draws on most. In image captioning the source positions can be cells of a CNN feature map.

![The same three regions show dog, grass and ball. The largest weight shifts from the first to the last region as the decoder changes its query.](figures/cv20b-caption-en.svg)

> [!ex] By hand
> Suppose the dog, grass and ball regions give rows $(2,0),(0,0),(0,2)$. For “dog”, weights $(0.7,0.2,0.1)$ give $c=(1.4,0.2)$. For “ball”, changing the weights to $(0.1,0.2,0.7)$ gives $c=(0.2,1.4)$. These numbers are illustrative. During training the model learns to score through the task loss.

## Self-attention and cross-attention

When generating “ball”, the decoder forms a query from the caption so far and reads the dog, grass and ball regions of the image. A query from one sequence reads another sequence. This is **cross-attention**. If “bank” itself queries words in its own sentence we have **self-attention**, also called **intra-attention**. It captures relations inside one sequence. The same idea works within an image by treating each feature map cell as one token. One example places it inside a CNN (Self-Attention GAN, Zhang et al., ICML 2019), where one cell can read cells far outside its convolution kernel.

| Type | Where the query comes from | What it reads |
|---|---|---|
| Cross-attention | The current decoder state | All encoder states |
| Self-attention | Each state in a sequence | The states of that same sequence |

> [!tip] Reading the diagonal of the attention table
> In full self-attention each token can **attend to itself**. List the tokens in the same order on both axes of the table. Row 2 tells us how much weight the second token gives each token. Cell $(2,2)$ lies on the diagonal and can receive the largest weight in the row. To exclude an entry we need to block it with a mask.

# Scaled dot-product attention (level A)

## Query, key, value

Think of looking a word up in a dictionary. You hold a query, compare it with the keys (the headwords) and read the value stored under the key that matches. A Python dict demands an exact match and returns one value. Attention is a soft lookup: every key matches to some degree and the answer blends all values in proportion to the match.

In the formula for $c$, the same $X_j$ plays both parts. It is the key that is matched and the value that is summed. These jobs can need different information. For instance, find a ball by its round outline and retrieve its colour to finish a sentence. We give the model three linear projections, multiplications by learned matrices. We omit biases for now.

| Vector | Role | Example |
|---|---|---|
| Query $q_i$ | What position $i$ seeks | Evidence of a circle |
| Key $k_j$ | What position $j$ offers for matching | Shape information |
| Value $v_j$ | What position $j$ contributes to the result | Colour information |

This is an illustration. We do not assign meanings to individual features. Let $U$ be the querying sequence and $X$ the sequence being read. All rows in the same projection share its weights.

$$
Q=UW_q,\qquad K=XW_k,\qquad V=XW_v.
$$

For self-attention, $U=X$. The three sets of weights remain separate, so $Q,K,V$ usually differ. An unscaled score is then $x_i W_q W_k^\top x_j^\top$, the bilinear line of the table above with $W=W_q W_k^\top$. In cross-attention $U$ could have $M=2$ decoder rows and $X$ could have $N=3$ encoder rows. Each query is compared with all three keys, giving $2\times3=6$ scores.

## From one row to a matrix

To compare every pair, multiply $Q$ by $K^\top$. Column $j$ of $K^\top$ is key $j$ standing upright. The dot product needs two vectors of equal length. Call it $d_k$ (also written $D_q=D_k$). Divide the scores by $\sqrt{d_k}$ to limit large differences before softmax. We will test this shortly.

$$
E_{ij}=\frac{q_i k_j^\top}{\sqrt{d_k}},
\qquad A_{ij}=\frac{\exp(E_{ij})}{\sum_{\ell=1}^N\exp(E_{i\ell})}.
$$

Each row of $A$ gives one set of weights. Multiply by $V$ to sum over the rows $v_j$.

$$
y_i=\sum_{j=1}^N A_{ij}v_j,\qquad Y=AV.
$$

> [!def] Scaled dot-product attention
> $$
> \operatorname{Attention}(Q,K,V)=
> \operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}\right)V
> $$
> Softmax runs **across each row**, over the keys for a single query. In code this is dim=1 for a two-dimensional matrix with axes numbered from 0.

Consider one example for now. A batch is a group of examples processed together. Let $D_u,D_x$ be the row widths of $U,X$ and $d_v$ the length of a value.

| Operation | Factor shapes | Result shape |
|---|---|---|
| $UW_q$ | $(M\times D_u)(D_u\times d_k)$ | $M\times d_k$ |
| $XW_k$ | $(N\times D_x)(D_x\times d_k)$ | $N\times d_k$ |
| $XW_v$ | $(N\times D_x)(D_x\times d_v)$ | $N\times d_v$ |
| $QK^\top$ | $(M\times d_k)(d_k\times N)$ | $M\times N$ |
| $AV$ | $(M\times N)(N\times d_v)$ | $M\times d_v$ |

We can get from one query reading image regions to self-attention in seven steps. Initially each row of $X$ has width $D$ and serves as both key and value. At each step, keep track of two things. Which vectors determine the scores, and which rows go into the weighted average?

| Step | What changes | Formula |
|---|---|---|
| 1 | One query, any score function | $e_i=f_{\rm att}(q,X_i)$ and $c=\sum_i a_i X_i$ |
| 2 | The score is a dot product | $e_i=q\cdot X_i$ |
| 3 | The score is scaled | $e_i=q\cdot X_i/\sqrt D$ |
| 4 | $M$ queries at once, matrix form | $E=QX^\top/\sqrt D$ and $Y=AX$ |
| 5 | Keys and values get their own projections | $K=XW_k$, $V=XW_v$, $Y=AV$ |
| 6 | Each input row produces a query | $Q=XW_q$ |
| 7 | Self-attention uses the same sequence for all three projections | The dot product requires $D_q=D_k$ |

> [!tip] Checking the scale and the matrix shapes
> - **Scale.** Each entry of $QX^\top$ or $QK^\top$ is a raw dot product. Stacking queries into a matrix leaves the length of each query unchanged, so we still divide every entry before applying softmax. Using the rows of $X$ directly as keys gives $E=QX^\top/\sqrt D$. Projecting the keys gives $E=QK^\top/\sqrt{D_q}$ because queries and keys have equal length.
> - **Rows in each projection matrix.** Each projection acts independently on each token, so its matrix needs one row per input feature. For $X$ of shape $N\times D_x$, **$D_x$** must be the first dimension of $W_k,W_v$ and also $W_q$ in self-attention. For instance $(3\times2)(2\times2)$ works, while $(3\times2)(3\times2)$ fails.
> - **Output rows.** Each query produces one row of $A$ and one row of $Y$. Self-attention gives us one query per input token, so $M=N$. Thus $A$ is $N\times N$ and $Y$ is $N\times d_v$.

## Softmax and scaling

Softmax turns scores, also called **logits** before normalization, into a distribution over keys. Three quick checks help.

- For finite scores every weight is positive and **each row** sums to 1. Columns can have other sums. Three equal scores give each key $1/3$.
- A higher score gives a higher weight. A gap of $\ln 2$ doubles the weight because $\exp(\ln 2)=2$. Softmax of $(0,\ln 2)$ is $(1/3,2/3)$.
- Adding a common $b$ to a row leaves the result unchanged because numerator and denominator both gain a factor $e^b$. Subtract the maximum score to avoid overflow in software. For example $(1001,1000)$ gives the same result as $(1,0)$.

**Why a square root?** A dot product adds $d_k$ terms of the form $q_r k_r$. For an estimate assume all components are independent with mean 0 and variance 1. Each product then has mean 0 and variance 1 since $\mathbb E[q_r^2 k_r^2]=1$. The variances add to $d_k$. The standard deviation of the sum is therefore $\sqrt{d_k}$. Dividing by it brings the standard deviation to 1 under these assumptions. This motivates the scale. Learned features need not remain independent.

> [!ex] By hand with 64 features per key
> For $d_k=64$, two dot products are $(8,0)$. Softmax gives $(0.999665,0.000335)$ after rounding. Divide **first** by $\sqrt{64}=8$ to get $(1,0)$ and then $(0.731059,0.268941)$. When a weight $a$ approaches 1, its derivative with respect to its own logit, $a(1-a)$, becomes tiny. Here that derivative with respect to the first logit goes from about $0.000335$ to $0.197$.

![A common shift preserves the proportions. Dividing the row by 8 narrows the gap between weights.](figures/cv20c-scale-en.svg)

# Self-attention with three tokens (level A)

> [!ex] By hand
> Take three tokens $(1,0),(0,1),(1,1)$. Set $W_q=I_2$, $W_k=\operatorname{diag}(1,-1)$ and $W_v=\operatorname{diag}(2,1)$. Compute $E,A,Y$ without a mask. Report results to three decimal places.

## 1. Form Q, K, V

$I_2$ is the identity matrix and $\operatorname{diag}$ puts its arguments on the diagonal with zeros elsewhere. So $W_q$ keeps each input row, $W_k$ flips the sign of the second number and $W_v$ doubles the first. Each key has length 2 so $d_k=2$ even though there are three tokens.

$$
Q=X=\begin{bmatrix}1&0\\0&1\\1&1\end{bmatrix},
\quad K=\begin{bmatrix}1&0\\0&-1\\1&-1\end{bmatrix},
\quad V=\begin{bmatrix}2&0\\0&1\\2&1\end{bmatrix}.
$$

## 2. Compute nine scores

For example $q_3 k_2^\top=1\cdot0+1\cdot(-1)=-1$, while $q_3 k_3^\top=1-1=0$. Do the same for all three rows.

$$
QK^\top=\begin{bmatrix}1&0&1\\0&-1&-1\\1&-1&0\end{bmatrix},
\quad E=\frac{QK^\top}{\sqrt 2}
\approx\begin{bmatrix}
0.707&0&0.707\\
0&-0.707&-0.707\\
0.707&-0.707&0
\end{bmatrix}.
$$

## 3. Apply softmax row by row

Write $t=\exp(1/\sqrt2)\approx2.028115$. Then $\exp(-1/\sqrt2)=1/t\approx0.493069$. Compute these two numbers just once.

| Query | After exp | Divisor | Weights |
|---|---|---|---|
| 1 | $(t,1,t)$ | $2t+1\approx5.056230$ | $(0.401,0.198,0.401)$ |
| 2 | $(1,1/t,1/t)$ | $1+2/t\approx1.986137$ | $(0.503,0.248,0.248)$ |
| 3 | $(t,1/t,1)$ | $t+1/t+1\approx3.521184$ | $(0.576,0.140,0.284)$ |

Stack the three weight rows to get $A$. Row 2 adds up to $0.999$ due to rounding. The displayed entries in column 1 add up to $1.480$, which is perfectly valid.

## 4. Multiply by V

For a row of weights $(a,b,c)$, form $a(2,0)+b(0,1)+c(2,1)$. The first coordinate is $2(a+c)$ and the second is $b+c$. For example row 3 gives

$$
y_3=\frac{(2t+2,\;1/t+1)}{t+1/t+1}
\approx(1.720,0.424).
$$

Use unrounded weights in all three rows.

$$
Y=AV\approx\begin{bmatrix}
1.604&0.599\\
1.503&0.497\\
1.720&0.424
\end{bmatrix}.
$$

![Each row goes from dot products through scaling and softmax to one output. Row 3 assigns the first key the largest weight, 0.576.](figures/cv20d-attention-en.svg)

> [!tip] Checking the range and rounding error
> Each head output at the $AV$ step is a weighted average of values. The first coordinate must lie in $[0,2]$ and the second in $[0,1]$. Using the printed weights for row 2 gives $(1.502,0.496)$, off in both coordinates. Round only at the end.

# The Transformer and positional encoding

The original Transformer by Vaswani and colleagues stacks **encoder blocks**, then uses **decoder blocks** to generate a sentence. Each block keeps one row of width $d_{\rm model}$ per token. We can already mix the rows. We still need order.

## Swapping two tokens (level B)

“Dog chases cat” and “cat chases dog” contain the same words. With full self-attention on word embeddings alone the query for “chases” still meets the same three keys. Two weights swap together with their values, leaving the sum unchanged. Nothing tells it which animal came first.

> [!tip] Permutation equivariance and permutation invariance
> Follow all three output rows. When tokens 1 and 3 swap, the row for “chases” stays in the middle and the rows for “dog” and “cat” follow their words. Let $P$ be the permutation matrix that reorders the rows. For full self-attention $F$ without position information or a mask, $F(PX)=PF(X)$. This property is **permutation equivariance**. Now take the mean of all output rows. Reordering them leaves that single vector unchanged. The operation that includes this final mean has **permutation invariance**. Writing $F$ for the whole operation gives $F(PX)=F(X)$.

## Sinusoidal positional encoding (level A)

The fix is to give each row a code for its position before the first block. A good code should meet these requirements.

- Each position gets its own code.
- The distance between two positions is the same in a short sentence and in a long one.
- It works for sentences longer than those seen in training, and its values are bounded.
- It is deterministic: the same position always gets the same code.

We try three approaches against this list.

1. **Naive.** Attach the index $p$ itself as one extra number. It grows without bound. Dividing by the last index fixes the range but breaks the second rule: position 3 becomes $3/4=0.75$ in a 5-token sentence and $3/10=0.3$ in an 11-token one. Besides, an absolute index is a weak signal anyway, because relative position matters more.
2. **Learned lookup table.** Learn one vector per position, the same way token embeddings are learned. This works (ViT below does it) but the table has no row for a position beyond its size.
3. **Fixed function.** The original Transformer builds a **positional encoding** from sines and cosines. One pair of columns varies quickly to tell neighbours apart, another slowly to tell distant positions apart. Every number lies in $[-1,1]$ and the code of any position can be computed.

Count positions and columns from 0. Take an even $d=d_{\rm model}$. For each pair of columns $2i,2i+1$ use the same angle in radians.

$$
\begin{aligned}
PE(p,2i)&=\sin\left(p/10000^{2i/d}\right),\\
PE(p,2i+1)&=\cos\left(p/10000^{2i/d}\right).
\end{aligned}
$$

Add $PE(p)$ to the embedding at position $p$. Concatenation instead of addition is also possible. With two vectors of length 4, addition keeps width 4 and concatenation gives width 8.

> [!ex] By hand with four columns
> Set $d=4$. For $i=0$ the divisor is $1$ and for $i=1$ it is $10000^{2/4}=100$. Thus $PE(p)$ consists of $\sin p,\cos p,\sin(p/100),\cos(p/100)$.
> $PE(0)=(0,1,0,1)$. At $p=1$ the angles are 1 and 0.01, giving $PE(1)\approx(0.8415,0.5403,0.0100,1.0000)$. Before rounding the last entry is $\cos(0.01)\approx0.999950$.

![Two sine columns of one positional encoding. From position 0 to 8, column 0 completes more than a cycle while column 2 advances just 0.08 radians.](figures/cv20e-position-en.svg)

Moving one position forward advances each pair by a fixed angle regardless of sentence length. The formula extends to new positions. How well a trained model uses them on longer sentences still needs testing.

> [!tip] Going deeper: why sine and cosine come in pairs
> Let $\omega$ be the angle a given pair of columns advances per step. Write one pair as $(\sin\theta,\cos\theta)$ with $\theta=p\omega$. Moving $k$ positions adds $k\omega$ to the angle, and $\sin(\theta+k\omega)=\sin\theta\cos k\omega+\cos\theta\sin k\omega$. The cosine addition formula uses the same two entries. So the pair at $p+k$ is the pair at $p$ rotated by an angle that depends on $k$ alone. Vaswani and colleagues chose this encoding because for each fixed offset a linear map can take the code at the original position to the code at the new one.

# Multi-head attention (level A)

The goal is to let each token relate to the other tokens in several ways. In one head the same weight row applies to every column of $V$. That can be awkward when colour matters in one region and shape in another. **Multi-head attention (MHA)** runs $h$ attention operations in parallel. Each head has its own projections and can learn its own way of matching.

For self-attention on $X$ of shape $N\times d$, head $r$ reads all of $X$. Place the outputs side by side along the feature axis and mix the columns with an output projection $W_O$.

$$
H_r=\operatorname{Attention}(XW_q^{(r)},XW_k^{(r)},XW_v^{(r)}),
$$

$$
\operatorname{MHA}(X)=\operatorname{Concat}(H_1,\ldots,H_h)W_O.
$$

| Component | Shape | $N=3,d=8,h=2,d_k=d_v=4$ |
|---|---|---|
| $W_q^{(r)},W_k^{(r)}$ | $d\times d_k$ | $8\times4$ |
| $W_v^{(r)}$ | $d\times d_v$ | $8\times4$ |
| $A_r$ | $N\times N$ | $3\times3$ |
| $H_r$ | $N\times d_v$ | $3\times4$ |
| Concat | $N\times(h d_v)$ | $3\times8$ |
| $W_O$ | $(h d_v)\times d$ | $8\times8$ |
| MHA | $N\times d$ | $3\times8$ |

![Two heads read the same three tokens. Each has its own weight matrix. Join the output columns and multiply by Wₒ.](figures/cv20f-heads-en.svg)

> [!ex] By hand
> A common choice is $d_k=d_v=d/h$. In the table each head divides dot products by $\sqrt4=2$. The two heads compute $2\cdot3^2=18$ scores in total. The original base Transformer uses $d=512,h=8$ so each head has width 64 and divides by 8.

# Masked attention (level A)

When training a decoder to predict the next word, we already have the full correct sentence. Letting row 2 see row 3 could reveal the answer. A **causal mask** lets row $i$ read columns $j\le i$. Add a matrix $B$ to the scaled scores before softmax.

$$
B_{ij}=\begin{cases}0&j\le i\\-\infty&j>i\end{cases},
\qquad A=\operatorname{softmax}(E+B).
$$

Since $\exp(-\infty)=0$ in the limit, a blocked cell drops out of both numerator and denominator. A **padding mask** does the same for columns added to make sequences equally long in a batch.

![Causal mask on the three tokens. Row 1 has one choice, row 2 redistributes weight over the first two keys and row 3 stays unchanged.](figures/cv20g-mask-en.svg)

> [!ex] Recompute row 2
> The new scores are $(0,-1/\sqrt2,-\infty)$. Exponentiating gives $(1,1/t,0)$ and dividing by $1+1/t$ gives about $(0.670,0.330,0)$. Thus $y_2$ changes from $(1.503,0.497)$ to about $(1.340,0.330)$. Row 1 gives exactly $v_1=(2,0)$.

> [!warn] A zero score still gets weight
> $\exp(0)=1$. Setting a forbidden score to 0 still lets that key contribute. Zeroing weights after softmax without renormalizing can leave a row sum below 1. Blocking an entire row gives a zero denominator and undefined softmax. Each query in use needs at least one valid key.

# Encoder block (level B)

Attention has let tokens exchange information. Each token now needs to process the features it received and retain earlier information through many layers. These are the roles of the **feed-forward network** and the **residual connection**.

## Feed-forward network (FFN)

Use the same network on each row $x$ independently. A first linear layer expands $d$ to $d_{\rm ff}$, an activation $\phi$ adds nonlinearity and a second linear layer returns to $d$ so we can add the original row. The original Transformer uses ReLU, keeping positive entries and setting negative ones to 0.

$$
\operatorname{FFN}(x)=\phi(xW_1+b_1)W_2+b_2.
$$

> [!ex] By hand
> For $x=(2,1)$ choose a first layer giving $(x_1,x_2,x_2-x_1)=(2,1,-1)$. ReLU yields $u=(2,1,0)$. Let the second layer give $(u_1+u_3,u_2)=(2,1)$. It is still one row, with width going from 2 to 3 and back to 2.

> [!tip] When does the FFN account for 2/3 of the weights?
> For $d_{\rm ff}=4d$, the first linear layer of the FFN expands each row from $d$ to $4d$ features and the second brings it back from $4d$ to $d$. The two matrices together have $8d^2$ weights. MHA with $h d_k=h d_v=d$ has $4d^2$ weights across four projections. The fraction $8/(8+4)=2/3$ holds when counting just these matrices in one encoder block. A full model also has embeddings, biases and possibly cross-attention.

## Add and Norm

**Add** adds the input of a sublayer to its output, $z=x+F(x)$. This direct path is a residual connection, the same idea as in ResNet.

Start from **batch normalization**, which normalizes each feature with a mean and variance taken over the examples of a batch. That is awkward for sequences. Sentences in one batch have different lengths, and the statistics depend on which other sentences share the batch. **Layer normalization (LN)** uses the numbers of one token only. It puts the features of each row on a common scale, then applies two learned vectors $\gamma,\beta$ for scaling and shifting. Let $\mu$ be the mean of the $d$ entries in a row and $\sigma^2$ the mean squared deviation from $\mu$. A small $\epsilon>0$ prevents division by zero.

$$
\operatorname{LN}(z)_j=\gamma_j\frac{z_j-\mu}{\sqrt{\sigma^2+\epsilon}}+\beta_j.
$$

> [!ex] By hand
> $x=(1,2)$ and $F(x)=(1,2)$ give $z=(2,4)$. Then $\mu=3$, $\sigma^2=(1+1)/2=1$. For $\gamma=(1,1)$, $\beta=(0,0)$ and very small $\epsilon$, the result is approximately $(-1,1)$.

> [!tip] Which axis does layer normalization use?
> For input of shape $(B,N,d)$, pick one sample in the batch and one token in that sample. This leaves a row of $d$ features. Transformer LN computes the mean and variance along the **feature axis** of this row alone. With shape $(2,3,8)$ there are two samples with three tokens each. We compute six means and six variances, each pair from the eight entries of a single token.

## Assembling one block

The original Transformer places LN after each addition (**post-LN**). Omitting dropout, which randomly zeros some entries during training, gives two steps.

$$
\begin{aligned}
S&=\operatorname{LN}(X+\operatorname{MHA}(X)),\\
Z&=\operatorname{LN}(S+\operatorname{FFN}(S)).
\end{aligned}
$$

![The original encoder has two residual paths. MHA mixes rows, the FFN works on each row and LN follows each addition.](figures/cv20h-encoder-en.svg)

$X,S,Z$ all have shape $N\times d$. We can therefore stack $N_e$ encoder blocks, each with its own weights.

# Decoder (level B)

For captioning, supply the decoder with the known tokens and the final encoder output. Each of the $N_d$ decoder blocks of the original Transformer has three sublayers, each with Add and Norm.

1. **Masked self-attention** reads target tokens up through the current position.
2. **Cross-attention** takes queries from the preceding sublayer and keys and values from the **last encoder block**. Every decoder block reads this source. The entire image is available.
3. The **FFN** processes each row. After the last block a linear layer gives one logit per vocabulary item. This softmax runs over possible output tokens.

![One decoder block of the original Transformer. Masked self-attention reads the target tokens. Cross-attention takes Q from the decoder and K, V from the last encoder block. The FFN follows. Each sublayer ends with Add and Norm.](figures/cv20m-decoder-en.svg)

> [!ex] Shift by one during training
> To emit “a dog” and stop, the input is (START, a, dog) and the target is (a, dog, END). Row 2 reads START and “a” to predict “dog”. The diagonal is legal because the input is shifted. Training can compute all three rows in parallel. During generation we must obtain “a” before using it to predict the next token.

## What each part is for

Return to the decoder as it writes “a dog”. It needs the order of the words, a way to find relevant image regions and a way to process what it reads. During training we also need to hide the word it is about to predict. Here is how four components do those jobs.

| Component | Role | How it works |
|---|---|---|
| Positional encoding | Supplies token order | Adding a position code to the embedding distinguishes occurrences of the same word at different positions |
| Multi-head attention | Reads multiple positions in different ways in one layer | Each head has its own weight matrix $A$ and can focus on a different region |
| Feed-forward network | Processes the features of each token | ReLU or GELU between two linear layers introduces nonlinearity |
| Masked multi-head attention | Hides future tokens in the decoder | Set scores above the diagonal to $-\infty$ before softmax |

The Transformer has three main hyperparameters. The values of the base model in the original paper are given for reference.

| Hyperparameter | Meaning | Vaswani et al., base model |
|---|---|---|
| #Layers $N_e$, $N_d$ | Number of encoder blocks and decoder blocks | 6 and 6 |
| #Heads $h$ | Attention heads in each MHA | 8 |
| #Width $d_{\rm ff}$ | Hidden width of the FFN | 2048, with $d_{\rm model}=512$ |

## RNN, CNN or Transformer

Return to the clues at positions 1 and 7. To choose a model, consider how many steps the information travels, which computations can run in parallel and how many scores we need to store.

| Model | Strength | Limitation |
|---|---|---|
| RNN | The last hidden state can carry information from every earlier position | Each hidden state must wait for the previous one |
| 1D convolution | Output positions in one layer can be computed in parallel | With small kernels and no dilation, each output needs many layers to see a long sequence in full |
| Transformer | Full self-attention lets each token read the whole input in one step. Queries run in parallel. It can process unordered sets or use positional encoding for ordered sequences | Storing the full attention matrix takes $O(n^2)$ memory for a sequence of length $n$ |

> [!tip] Path length and memory use
> - In an RNN, information from position 1 must pass through six updates to reach position 7. Each update can preserve an earlier detail or replace it with new information. So even though the last hidden state depends on the whole sequence, it can lose details from the start. This is the bottleneck when the decoder receives only the final encoder state.
> - Full self-attention connects positions 1 and 7 in one step. Providing that direct path for every pair of tokens takes $N^2$ scores per head. Going from 100 to 200 tokens increases the score count from 10,000 to 40,000, and storing the table takes four times the memory. A convolution with a fixed small kernel only visits twice as many positions.

# Vision Transformer (ViT, level A)

Image classification needs one prediction for the entire image. We can keep the encoder and dispense with the sentence decoder. The remaining task is to make a sequence from an image. With one token per pixel a $224\times224$ image would already give $50\,176$ tokens. ViT by Dosovitskiy and colleagues groups neighbouring pixels into patches.

## 1. Patches and linear patch embedding

Take an image of height $H$, width $W$ and $C$ channels. Cut it into non-overlapping $P\times P$ patches. Assume both dimensions $H,W$ are divisible by $P$. Read left to right, then top to bottom.

$$
N=\frac H P\frac W P,\qquad F=P^2 C.
$$

$N$ counts **patches** and $F$ counts **numbers in one patch**. Flatten each patch into a row of length $F$. This gives $X_p$ of shape $N\times F$. A shared linear layer with weights $E_p$ of shape $F\times D$ gives each patch an embedding of length $D$. ViT uses $D$ for $d_{\rm model}$.

![A 4 × 4 single-channel image gives four patches. The first flattens to 1, 2, 3, 4 and uses the same projection as the other three.](figures/cv20i-patches-en.svg)

> [!ex] By hand
> With $P=2,C=1,D=2$, the first patch has rows $(1,2)$ and $(3,4)$. Give $E_p$ the columns $(1,1,1,1)^\top$ and $(1,0,0,-1)^\top$ and use zero bias. The embedding is $(1+2+3+4,1-4)=(10,-3)$. All four patches give shape $4\times2$.

## 2. Class token and position embeddings

To obtain a single image representation, the original ViT prepends a learned row $x_{\rm class}$. This is the **class token** or **[CLS]**. Every image starts with the same vector. Self-attention lets it read the patches, making its output image-dependent. It carries no ground-truth label.

Supply positions so the model can distinguish sky at the top from sky at the bottom. The original ViT learns a table of **position embeddings** $E_{\rm pos}$ with one row per position, including [CLS]. Omitting bias for brevity gives

$$
Z_0=\begin{bmatrix}x_{\rm class}\\X_p E_p\end{bmatrix}+E_{\rm pos},
\qquad E_{\rm pos}\in\mathbb R^{(N+1)\times D}.
$$

In the small example [CLS] takes $4\times2$ to $5\times2$. Adding position embeddings keeps $5\times2$. For example adding $(0.5,1)$ to the first patch embedding gives $(10.5,-2)$.

## 3. Encoder and classification head

There is one change from the original encoder. ViT uses **pre-LN**, applying LN before MHA and the FFN. The residual path still passes straight through. The FFN here uses GELU, a smooth activation $x\Phi(x)$ where $\Phi$ is the standard normal cumulative distribution function.

$$
\begin{aligned}
S_\ell&=Z_{\ell-1}+\operatorname{MHA}(\operatorname{LN}(Z_{\ell-1})),\\
Z_\ell&=S_\ell+\operatorname{FFN}(\operatorname{LN}(S_\ell)).
\end{aligned}
$$

All patches are available so there is no need for a causal mask. After $L$ blocks select row 0 of $Z_L$ and apply a final LN. The **classification head** maps this vector to one logit per class. In the paper the head is a small MLP with one hidden layer during pre-training and a single linear layer during **fine-tuning** (continuing to train a pretrained model on the target task). We use the linear version.

## 4. Following one image through ViT-B/16

B denotes the Base configuration and 16 is the patch side. A $224\times224$ RGB image gives $224/16=14$ patches per side. This makes $14^2=196$ patches and **197 tokens** including [CLS]. Each patch contains $16^2\cdot3=768$ numbers. ViT-Base also chooses $D=768$. These widths happen to coincide. The projection still has weights to learn.

![ViT-B/16 adds one class token to 196 patches, adds positions and runs 12 encoder blocks. Only the first row goes to the classification head.](figures/cv20j-vit-en.svg)

| Step | Shape for one image |
|---|---|
| Input | $224\times224\times3$ |
| Flatten | $196\times768$ |
| $X_p E_p$ | $(196\times768)(768\times768)=196\times768$ |
| [CLS] and $E_{\rm pos}$ | $197\times768$ |
| $Q,K,V$ per head | Each $197\times64$ since $768/12=64$ |
| $A$ per head | $197\times197$, or $38\,809$ weights |
| $AV$ and concat of 12 heads | $197\times64$ then $197\times768$ |
| FFN | $197\times768\to197\times3072\to197\times768$ |
| After each of the 12 blocks | $197\times768$ |
| LN of row 0 | $1\times768$ |
| Linear head for 10 classes | $(1\times768)(768\times10)=1\times10$ |

For a batch of $B$ images, $Z_0$ has shape $(B,197,768)$. Grouping the heads gives $A$ of shape $(B,12,197,197)$ in each block. For 10 classes the linear head gives shape $B\times10$.

## 5. Model sizes and where the parameters sit (level C)

Table 1 of the paper defines three sizes. A name such as ViT-L/16 means the Large model with $16\times16$ patches. A smaller patch gives more tokens, so it costs more.

| Model | Blocks $L$ | Width $D$ | FFN width | Heads | Parameters |
|---|---|---|---|---|---|
| ViT-Base | 12 | 768 | 3072 | 12 | 86M |
| ViT-Large | 24 | 1024 | 4096 | 16 | 307M |
| ViT-Huge | 32 | 1280 | 5120 | 16 | 632M |

> [!ex] Counting the 86 million by hand
> Take ViT-B/16 with a $224\times224$ input, a linear head for 1000 classes and all biases.
> - Patch projection: $768\cdot768+768=590\,592$. [CLS]: $768$. Position table: $197\cdot768=151\,296$.
> - MHA in one block: the 12 heads together use $768\times768$ weights for each of $W_q,W_k,W_v$, and $W_O$ has the same size. With biases this is $4\cdot590\,592=2\,362\,368$.
> - FFN in one block: $(768\cdot3072+3072)+(3072\cdot768+768)=4\,722\,432$.
> - Two LN in one block: $2\cdot(768+768)=3072$. One block has $7\,087\,872$ and twelve blocks have $85\,054\,464$.
> - Final LN: $1536$. Linear head: $768\cdot1000+1000=769\,000$.
>
> The total is $86\,567\,656$. The FFNs hold $12\cdot4\,722\,432=56\,669\,184$ of them, about $65\%$. This is the 2/3 share of the FFN from the encoder block section, checked on a real model.

# Transformers in computer vision (level C)

**ViT and ResNet.** Two differences are worth remembering.

- **Shape through the network.** A ResNet is hierarchical. Each stage halves the resolution and widens the channels. For a $224\times224$ input, ResNet-18 goes through $56\times56\times64$, $28\times28\times128$, $14\times14\times256$ and $7\times7\times512$. ViT keeps one shape in every block, $197\times768$ for ViT-B/16.
- **What is built in.** A convolution favours local neighbourhoods and treats every location alike by construction. ViT cuts local patches, but even its first block lets opposite corners of an image exchange information, and it must learn most spatial relations from data. In the experiments of the ViT paper, ViT trained on ImageNet alone (about 1.3 million images) stays a few points below ResNets of similar size. Pre-trained on larger sets (ImageNet-21k with 14 million images, JFT with 300 million) it catches up and then overtakes them. DeiT shows that ViT can perform well when trained on ImageNet alone. Stronger augmentation creates varied versions of the same image. In the version with distillation, the model also learns from predictions made by a previously trained model. Comparisons depend on the data and the training procedure.

**Swin Transformer.** Swin is a “Hierarchical ViT”, as its paper title says. Swin brings the stages of a CNN back and makes attention cheaper. To reduce pair counts, partition the grid into windows and compute attention inside each. Shift the partition in the next block so previously separated cells can interact. Between stages, patch merging combines $2\times2$ groups of tokens into one, which halves each side of the grid and doubles the width. The paper starts from $4\times4$ patches and uses $7\times7$ windows.

![An 8 × 8 grid has four 4 × 4 windows. Shifting the boundaries two cells in both directions places A and B in one window.](figures/cv20k-windows-en.svg)

> [!ex] By hand
> On the left grid full attention needs $64^2=4096$ scores per head. Four windows with 16 tokens each need $4\cdot16^2=1024$. Two adjacent cells in different windows cannot read each other directly until the shift. With a fixed window size, doubling the number of tokens doubles the number of scores. Full attention would multiply it by four.

There are several more ways to choose tokens and queries.

- **[CrossViT](https://arxiv.org/abs/2103.14899)** uses two branches with different patch sizes and exchanges information through cross-attention. **[CCT](https://arxiv.org/abs/2104.05704)** uses convolution to form tokens.
- **DETR** (DEtection TRansformer) by Carion and colleagues, also covered in lesson [9](/learn/cv/9-object-detection), passes CNN features through a Transformer encoder. Its decoder receives a fixed set of learned **object queries**, 100 in the paper. Each query reads the image by cross-attention and outputs one bounding box and one class. A query can predict “no object”.
- In **[Taming Transformers](https://arxiv.org/abs/2012.09841)**, VQGAN represents an image by a grid of discrete codes. A Transformer learns to generate code sequences and the VQGAN decoder reconstructs images.

# A full worked problem

> [!ex] Problem
> A small ViT takes a $4\times8$ RGB image, non-overlapping $4\times4$ patches and one class token. Let $D=8$, $h=2$ and $d_k=d_v=D/h$. Ignore biases.
> (a) Give the patch projection shape, the encoder input shape and the attention matrix shape per head.
> (b) In one head the class query is $(2,0,0,0)$. The keys in class, left, right order are $(1,0,0,0)$, $(0,1,0,0)$ and $(-1,0,0,0)$. Compute the scaled scores and weights.
> (c) The first coordinates of the corresponding values are $2,4,8$. Find the first coordinate of the class output of this head. Repeat with the right patch masked.
> (d) Give the shapes after concatenation and after a linear classifier for five classes.

![The image has two patches. The class token queries three keys. Masking the right patch changes the softmax denominator.](figures/cv20l-problem-en.svg)

## Solution

**(a)** There are $(4/4)(8/4)=2$ patches. Each holds $4^2\cdot3=48$ numbers, so $E_p$ has shape $48\times8$. Two projected rows plus one [CLS] row give input $3\times8$. Each head has three queries and three keys, making $A$ of shape $3\times3$.

**(b)** The raw dot products are $(2,0,-2)$. Dividing by $\sqrt{8/2}=2$ gives $(1,0,-1)$. The denominator is $e+1+e^{-1}\approx4.086161$.

$$
a=\frac{(e,1,e^{-1})}{e+1+e^{-1}}
\approx(0.665,0.245,0.090).
$$

**(c)** Each column of $V$ uses the same weights. The requested first coordinate only needs the three numbers given.

$$
y_{\rm first}=\frac{2e+4+8e^{-1}}{e+1+e^{-1}}\approx3.030.
$$

Blocking the right patch gives scores $(1,0,-\infty)$. The new weights are about $(0.731,0.269,0)$. The result decreases because the largest value drops out.

$$
y'_{\rm first}=\frac{2e+4}{e+1}\approx2.538.
$$

**(d)** Joining two $3\times4$ outputs gives $3\times8$. After the output projection and blocks, selecting [CLS] and applying LN gives $1\times8$. Multiplying by $8\times5$ weights gives $1\times5$ logits.

> [!warn] Common mistakes
> - Using the token count or the full width $D$ under the square root. Use the key width **per head**.
> - Taking softmax down columns or computing $AK$ at the end. Read each row of $A$ and multiply by $V$.
> - Applying a causal mask to a classification ViT. The first [CLS] row would see only itself.
> - Forgetting [CLS] in the row count or counting each position embedding as another token.

# Five self-check questions

Work on paper before opening the solutions. Count attention rows and columns from 1 and positional encoding indices from 0.

1. One query has scaled scores $(0,\ln 2,\ln 3)$ and scalar values $(2,4,8)$. Find the weights and output. What changes if you add 7 to every score?
2. Row 2 of a causal self-attention layer has raw dot products $(0,2,10)$, $d_k=4$ and scalar values $(1,3,100)$. Find the masked weights and output.
3. A decoder has 5 tokens and reads 7 encoder tokens. Both widths are 24. For 3 equal heads with $d_k=d_v=24/3$, give the shapes of $Q,K,V,A,AV$ per cross-attention head, the concatenation and $W_O$. How many scores are there across all heads?
4. For sinusoidal encoding with $d=4$, compute $PE(2,1)$ and $PE(2,2)$ using zero-based indices. Does adding this encoding change the width?
5. A ViT uses a $96\times128$ RGB image, $16\times16$ patches, one class token and $D=192$. Give the patch count, patch projection shape, position table shape and number of scores per head. Repeat the score count with $8\times8$ patches.

> [!sol] Question 1
> Exponentiation gives $(1,2,3)$ with sum 6. The weights are $(1/6,2/6,3/6)$. The output is $(2+8+24)/6=17/3\approx5.667$. Adding 7 multiplies numerator and denominator by $e^7$, leaving the weights and output unchanged.

> [!sol] Question 2
> Dividing by 2 gives $(0,1,5)$. Row 2 blocks column 3, leaving $(0,1,-\infty)$. The weights are $(1,e,0)/(1+e)\approx(0.269,0.731,0)$. The output is $(1+3e)/(1+e)\approx2.462$. The last value contributes nothing despite being 100.

> [!sol] Question 3
> Each head has width 8. The decoder gives $Q$ of shape $5\times8$. The encoder gives $K,V$ each of shape $7\times8$. Thus $A$ is $5\times7$ and $AV$ is $5\times8$. Joining three heads gives $5\times24$, multiplied by $W_O$ of shape $24\times24$. There are $3\cdot5\cdot7=105$ scores.

> [!sol] Question 4
> Column 1 is the cosine in pair $i=0$, giving $PE(2,1)=\cos 2\approx-0.4161$. Column 2 is the sine in pair $i=1$, giving $PE(2,2)=\sin(2/100)\approx0.0200$. Elementwise addition preserves width 4.

> [!sol] Question 5
> There are $6\cdot8=48$ patches, each of length $16^2\cdot3=768$. The projection has shape $768\times192$. Including [CLS] gives a position table of shape $49\times192$. Each head computes $49^2=2401$ scores. With $P=8$ there are $12\cdot16=192$ patches, hence 193 tokens and $193^2=37\,249$ scores.

# Memory card

| Concept | Remember |
|---|---|
| Context | Each decoder step can take a different weighted sum from the same source |
| Query, key, value | Match $Q$ against $K$, use weights to sum rows of $V$ |
| Score | $E=QK^\top/\sqrt{d_k}$ |
| Softmax | Each row of $A$ sums to 1 |
| Output | $(M\times N)(N\times d_v)=M\times d_v$ |
| Self / cross | Self takes all three from $X$. Cross takes $Q$ from $U$ and $K,V$ from $X$ |
| Position | Sinusoidal encoding uses sine in even columns and cosine in odd ones, with one angle per pair |
| Why position matters | Full self-attention without position information or a mask is permutation equivariant. Reordering the inputs reorders the outputs, $F(PX)=PF(X)$ |
| Multi-head | Join columns then apply $W_O$, often $d_k=d_v=d/h$ |
| Causal mask | Set $j>i$ to $-\infty$ before softmax |
| Encoder | MHA mixes tokens, FFN acts per token, LN across features |
| Decoder | Masked self-attention, cross-attention, FFN |
| Cross-attention | $Q$ from the decoder, $K,V$ from the last encoder block |
| FFN | $d\to d_{\rm ff}\to d$ with ReLU or GELU. About 2/3 of the weights when $d_{\rm ff}=4d$ |
| LN | Mean and variance over the $d$ features of one token |
| Hyperparameters | #Layers, #Heads, #Width of the FFN |
| RNN, CNN, Transformer | Sequential. Parallel but local. Parallel and global with $O(n^2)$ memory |
| ViT | $HW/P^2$ patches, $P^2 C$ numbers each, prepend one [CLS] |
| ViT-B/16 | A $224\times224$ image gives $197\times768$, 12 heads per block, 12 blocks |
| Swin | Attention inside windows, shifted windows, patch merging between stages |

# Going deeper: patch embedding by convolution

Revisit the first column of $E_p$ in the $4\times4$ image example. It multiplies each pixel by 1 and adds. Reshape the two columns as kernels in the same order used to flatten.

$$
K_1=\begin{bmatrix}1&1\\1&1\end{bmatrix},
\qquad K_2=\begin{bmatrix}1&0\\0&-1\end{bmatrix}.
$$

Place both on the first patch, multiply cell by cell and sum to get 10 and $-3$. Move two pixels right to land exactly on the second patch. For rows $(5,6),(7,8)$ this gives $(26,-3)$. A convolution in the CNN convention (cross-correlation without flipping the kernel) has done both patch extraction and projection.

In general use $D$ filters of shape $P\times P\times C$, stride $P$, no padding and the same biases as the linear layer. The output has shape $(H/P)\times(W/P)\times D$. Flatten the first two axes in patch order to recover exactly $N\times D$.

# Going deeper: changing resolution during fine-tuning

Suppose ViT-B/16 was trained on $224\times224$ images. We now want to continue training on $384\times384$ images for finer detail. Patches still have side 16, so the old projection works. But each side now has $384/16=24$ patches. The old position table has 197 rows and the new sequence needs $24^2+1=577$.

Following section 3.2 of the ViT paper, apply **2D interpolation** to the patch positions.

1. Set aside the [CLS] position row. Reshape the remaining 196 rows into a $14\times14\times768$ grid.
2. Interpolate each channel over the two spatial axes to $24\times24\times768$. This avoids treating the last cell of a row as the horizontal neighbour of the first cell in the next row.
3. Flatten to $576\times768$ and prepend the saved [CLS] row. The table now has shape $577\times768$. The number of scores per head rises from $38\,809$ to $577^2=332\,929$.

# Further reading

- Lena Voita, [NLP Course: Sequence to Sequence and Attention](https://lena-voita.github.io/nlp_course/seq2seq_and_attention.html). Many illustrations, with animations.
- Bahdanau, Cho and Bengio, [Neural Machine Translation by Jointly Learning to Align and Translate](https://arxiv.org/abs/1409.0473), 2014 preprint, ICLR 2015. See how each translation step gets its own context.
- Luong, Pham and Manning, [Effective Approaches to Attention-based Neural Machine Translation](https://arxiv.org/abs/1508.04025), EMNLP 2015. The dot product and general score functions.
- Xu et al., [Show, Attend and Tell: Neural Image Caption Generation with Visual Attention](https://proceedings.mlr.press/v37/xuc15.html), ICML 2015. Attention over image regions during captioning.
- Vaswani et al., [Attention Is All You Need](https://arxiv.org/pdf/1706.03762), 2017. Section 3 covers the Transformer, a footnote in section 3.2.1 explains the scaling and section 4 compares self-attention with RNNs and CNNs.
- Dosovitskiy et al., [An Image is Worth 16x16 Words: Transformers for Image Recognition at Scale](https://arxiv.org/pdf/2010.11929), 2020 preprint, ICLR 2021. Section 3 and Table 1 give the architecture and model sizes.
- Liu et al., [Swin Transformer: Hierarchical Vision Transformer using Shifted Windows](https://arxiv.org/abs/2103.14030), ICCV 2021. See how the windows shift.
- Carion et al., [End-to-End Object Detection with Transformers](https://arxiv.org/abs/2005.12872), ECCV 2020. Object queries and set prediction.
