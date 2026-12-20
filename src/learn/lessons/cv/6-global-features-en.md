---
title: "CV 6: Global features"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Global features"
summary: "This lesson compares global and local features and works through colour histograms, correlograms, colour moments and LBP for face recognition."
lang: "en"
translation: "cv/6-global-features"
twin: "yes"
---

You give a search engine a picture of a shirt with an orange top half and a blue bottom half. It returns a checked shirt in exactly the same colours, each covering half the picture. If all the engine counts is pixels of each colour, the match is perfect. This lesson starts with those counts, records which colours occur together, summarises colour with a few numbers and uses **Local Binary Patterns** to describe facial texture.

> [!key] What you need
> See [0.3](/learn/cv/0-3-probability-statistics-en) for conditional probability, mean and variance, [0.5](/learn/cv/0-5-digital-images-convolution-en) for pixels, channels and sliding windows, and [5](/learn/cv/5-similarity-measures-en) for comparing vectors. Level A means compute by hand, B means understand and remember, C means read once.

> [!tip] Roadmap
> Start with global and local features. Rearrange the same pixels to test a histogram and a correlogram. Compute three colour moments per channel, then per region. Finally go from one LBP bit to a whole face vector. After the memory card come two extensions on the circular mean of hue and multiresolution LBP.

# Global and local features (level B)

To find images like an example image (the **query**), we can store measurements for each image in a collection. A measurement such as the fraction of orange pixels is a **feature**. The list of numbers describing an image or part of it is a **descriptor**. Given a query, compute its descriptor in the same way and rank the stored images by similarity. This is **image retrieval**.

- A **global feature** describes a whole image or a whole cropped object. Each shirt might give one two-component vector. Any background left in the crop contributes too.
- A **local feature** belongs to a location and a small region around it (a **patch**). A **detector** can select a corner or a distinctive spot (a **blob**). A **descriptor** such as SIFT or SURF then describes the patch around that point. If part of the shirt is hidden, we may still match visible patches.

![X and Y have equal counts of A and B. The top left 2 × 2 patch already distinguishes them.](figures/cv16a-histogram-en.svg)

> [!ex] By hand
> Call orange A and blue B. In order $(A,B)$, both full $4\times4$ images give $(8,8)$. The marked patch gives $(4,0)$ for X and $(2,2)$ for Y. Changing the region changes what the same count tells us.

> [!warn] Global features can retain layout
> The slides list HOG (Histogram of Oriented Gradients) as global. HOG counts gradient orientations in small cells. Combining cells in spatial order gives a descriptor for the whole window. Similarly, LBP below starts at individual pixels and pools the measurements afterwards.

# Colour histogram (level A)

## From colours to bins

Give each colour a counter, called a **bin**. One bin for every RGB triple at 8 bits per channel would take $256^3=16\,777\,216$ bins. Even reds just one unit apart would land in different bins. We usually group nearby colours first. This is **colour quantisation**.

For example, divide each channel into eight intervals of width 32, numbered from zero. Pixel $(250,65,31)$ enters bin $(7,2,0)$ by integer division by 32. This **joint histogram** has $8^3=512$ bins. Counting each channel separately takes only $3\cdot8=24$ bins but loses which three values occurred together at one pixel.

> [!def] Counts and normalised histogram
> Let $I_{C_i}$ be the pixels of quantised colour $C_i$ and $N$ the total pixel count. Draw a pixel $p$ uniformly from the image. There are $h_{C_i}$ ways to draw colour $C_i$ out of $N$ choices.
>
> $$
> h_{C_i}(I)=|I_{C_i}|,\qquad H_{C_i}(I)=\frac{h_{C_i}(I)}{N}=\Pr(p\in I_{C_i}).
> $$

The slides use both $h$ and $H$ for counts. Here $\sum_i h_{C_i}=N$ and $\sum_i H_{C_i}=1$. In the square image on the slides, $N=n^2$. Merely putting each bin in $[0,1]$ is insufficient. Dividing $(8,8)$ by the largest bin gives $(1,1)$, which sums to 2. Dividing by 16 gives $(1/2,1/2)$.

## Histogram matching

Use the same colour space, bin boundaries and bin order. See [part 5](/learn/cv/5-similarity-measures-en) for the definitions. **Histogram intersection** measures overlap, so higher is better. The slides call $1$ minus the overlap **histint**, a distance for normalised histograms. We use symmetric **chi-square** with a factor of $1/2$. A bin empty in both images contributes zero.

> [!ex] By hand
> Compare X with an image Z containing 4 A and 12 B. The vectors are $(1/2,1/2)$ and $(1/4,3/4)$. The overlap is $1/4+1/2=3/4$, so histint is $1/4$. Both bins differ by $1/4$, but chi-square penalises bin A more because its total is smaller.
>
> $$
> \chi^2(X,Z)=\frac12\left(\frac{1/16}{3/4}+\frac{1/16}{5/4}\right)=\frac1{15}.
> $$
>
> For X versus Y both distances are zero. Every permutation of the pixels preserves the histogram. Rotating with interpolation or cropping can still change the colour counts.

# Colour correlogram (level A)

In X, take one step right from an A pixel. Whenever you stay in the image, you find A. In Y the same step always finds B. A **colour correlogram** collects the results of such steps over the image, keeping a separate table for each distance $k$.

## Chessboard distance

A chess king can move one square horizontally, vertically or diagonally. To go three squares across and two down, take two diagonal steps and one horizontal step. The minimum number of moves is the larger coordinate difference. For $p=(p_x,p_y)$ and $q=(q_x,q_y)$ this gives

$$
D(p,q)=\max(|p_x-q_x|,|p_y-q_y|).
$$

![The k = 1 ring has 8 positions and k = 2 has 16. At a corner only 3 pixels on the first ring are valid.](figures/cv16b-rings-en.svg)

Diagonal neighbours are $\sqrt{2}$ apart in Euclidean distance and only 1 apart in chessboard distance. Take **exactly** $D=k$. Removing the inner square from the square of side $2k+1$ leaves this many sites on a complete ring

$$
(2k+1)^2-(2k-1)^2=8k,\qquad k=1,2,\ldots
$$

## Conditional probability and autocorrelogram

Draw an **ordered pair** $(p_1,p_2)$ uniformly from pairs of image pixels. Keep only pairs that start at colour $C_i$ and are exactly $k$ apart. The fraction of surviving pairs ending at $C_j$ gives one table entry.

$$
\gamma^{(k)}_{C_i,C_j}(I)=
\Pr\big(p_2\in I_{C_j}\mid p_1\in I_{C_i},\,D(p_1,p_2)=k\big).
$$

Write $N_{ij}^{(k)}$ for the count of pairs from $C_i$ to $C_j$ at that distance. Sum row $i$ to count all valid pairs starting at $C_i$. Thus $\gamma_{C_i,C_j}^{(k)}=N_{ij}^{(k)}/\sum_t N_{it}^{(k)}$. A to B and B to A count separately. Their counts agree, but the row denominators can differ.

> [!def] Autocorrelogram
> Keep only the diagonal $i=j$, where the second pixel has the starting colour. Huang and colleagues write $\alpha_{C_i}^{(k)}=\gamma_{C_i,C_i}^{(k)}$. With $m$ colours and $d$ distances this cuts $m^2d$ entries to $md$. For 512 colours and 5 distances the sizes are $1\,310\,720$ and $2\,560$.

> [!warn] The denominator in the slides
> The slides call the same-colour case $\gamma_{C_i}^{(k)}$ and put $D=k$ **before** the conditioning bar. For $p_2$ uniform in the image that would be a joint event, different from conditioning on $k$. To reproduce the slide count, draw a centre uniformly among pixels of colour $C_i$, then draw one of the $8k$ ring offsets uniformly. An offset outside the image is a trial that matches no colour.
>
> $$
> \gamma^{(k)}_{C_i,\mathrm{slide}}=\frac{N_{ii}^{(k)}}{h_{C_i}(I)\,8k}.
> $$
>
> The two counts agree when all rings are complete. State the convention near borders. A zero denominator makes the conditional probability undefined. One storage convention is to fill missing entries with zero consistently across the collection.

## A complete table for a 4 × 4 image

![Each A cell shows adjacent A pixels followed by all in-bounds neighbours. Sum the numerators and denominators separately.](figures/cv16c-pairs-en.svg)

> [!ex] By hand for X at k = 1
> Number rows and columns from 1. At $(1,1)$ there are 3 A neighbours. At $(2,2)$ there are 3 A above, 2 A in the same row and 3 B below. Write $3/3$ and $5/8$ at those two centres.
>
> Row 1 gives $3+5+5+3=16$ A-to-A pairs out of 16. Row 2 gives $3+5+5+3=16$ out of $5+8+8+5=26$. Hence $N_{AA}=32$ and $N_{AB}=42-32=10$. Reflect X vertically and swap the colour names to recover X, so row B is $(10,32)$.
>
> Check the whole image using 4 corners, 8 other border sites and 4 interior sites. The total $4\cdot3+8\cdot5+4\cdot8=84$ agrees with $42+42$.

In Y only diagonal moves reach another A. There are 2 A centres at corners, 4 elsewhere on the border and 2 inside. The A-to-A count is $2\cdot1+4\cdot2+2\cdot4=18$ and A-to-B is $42-18=24$. A horizontal flip swaps the colours. Divide each row by 42, using A then B for both rows and columns.

$$
\gamma^{(1)}(X)=\frac1{42}\begin{bmatrix}32&10\\10&32\end{bmatrix},
\quad
\gamma^{(1)}(Y)=\frac1{42}\begin{bmatrix}18&24\\24&18\end{bmatrix}.
$$

Each row sums to 1. The diagonals are $(16/21,16/21)$ and $(3/7,3/7)$. Under the **slide convention** each colour has denominator $8\cdot8=64$. The vectors become $(1/2,1/2)$ and $(9/32,9/32)$. Either way, an A is more likely to have another A nearby in X.

**Change to $k=2$.** In X each A has two A pixels two columns away, one in each orange row. In Y each A has one A two columns away, one two rows away and one displaced by two in both coordinates. The slide convention gives $16/128=1/8$ for X and $24/128=3/16$ for Y. The order has reversed. A single $k$ captures only part of the pattern.

## Matching and cost (level B)

The slides also use a **relative distance**. For matching entries $a,b$, compute $|a-b|/(1+a+b)$ and sum over colours for histograms, or over colours and $k$ for autocorrelograms. A fixed difference contributes less when both entries are large. Keep a consistent scale because of the 1 in the denominator.

> [!ex] By hand
> Use only $k=1$ with the slide denominator. Each colour contributes $(7/32)/(57/32)=7/57$. The sum is $14/57$, while the same comparison of the two histograms gives 0.

A histogram takes one counter increment per pixel. Scanning both rings $k=1,2$ directly tests $8+16=24$ sites per centre. In the slides' changed-background example the target ranked first with a correlogram and 48th with a histogram. For the changed object size the ranks were first and 31st. These results belong to two particular queries. Enlarging a pattern changes the spacing of its colours, so a fixed-$k$ correlogram can change too.

# Colour moments (level A)

A 512-bin histogram can be sparse when an image has few colours. If we only need the typical value, spread and asymmetry of a channel, three numbers can do the job. Computing them separately for R, G and B takes just nine numbers per image.

## Mean, standard deviation, skewness

Let $p_j^C$ be channel $C$ at pixel $j$, with $N>1$. The **mean** $E_C$ is the level we would get by sharing the channel total equally among pixels.

$$
E_C=\frac1N\sum_{j=1}^N p_j^C.
$$

Write $\delta_j=p_j^C-E_C$. The deviations $\delta_j$ always sum to zero. To measure spread, square them before adding so the two sides cannot cancel, then take the square root to recover the channel units. To retain the sign, use cubes. A value far from the mean contributes heavily to this sum. The slides give the **standard deviation** and a third feature called **skewness** as

$$
\sigma_C=\sqrt{\frac{\sum_j\delta_j^2}{N-1}},
\qquad
s_C=\sqrt[3]{\frac{\sum_j\delta_j^3}{N-1}}.
$$

![Each dot is a pixel. Both channels have mean 3 and standard deviation 2. The most distant pixel switches sides and so does the sign of s.](figures/cv16d-moments-en.svg)

> [!ex] By hand
> For $[2,2,2,6]$, $E=12/4=3$. The deviations are $[-1,-1,-1,3]$. The squared deviations sum to $1+1+1+9=12$, so $\sigma=\sqrt{12/3}=2$. The cubes sum to $-1-1-1+27=24$, so $s=\sqrt[3]{24/3}=2$.
>
> For $[0,4,4,4]$ the deviations are $[-3,1,1,1]$. The squares still sum to 12, the cubes to $-24$. The real cube root gives $s=-2$. The mean and standard deviation missed this difference.

> [!warn] Two conventions to keep separate
> The slides divide both sums by $N-1$. Noah Keen's *Color Moments* divides both by $N$. Writing $m_r=\sum_j\delta_j^r/N$, his version gives $\sqrt{m_2}$ and $\sqrt[3]{m_3}$. For the first sequence those are $\sqrt{3}$ and $\sqrt[3]{6}$.
>
> In statistics the standardised skewness of the distribution is $m_3/m_2^{3/2}$. It is dimensionless and requires $m_2>0$. The slide feature $s_C$ still has channel units. A constant channel has $\sigma_C=s_C=0$ for $N>1$. Use one convention throughout a calculation.

## Weighted distance

Concatenate each channel's three numbers in slide order. For RGB this gives

$$
(E_R,\sigma_R,s_R,\ E_G,\sigma_G,s_G,\ E_B,\sigma_B,s_B).
$$

When comparing image $I$ with a template $T$, differences in either direction should increase the distance. Take absolute values and assign a nonnegative weight $w_{ij}$ to channel $i$, moment $j$. Write $\Delta E_i=E_{Ii}-E_{Ti}$, and similarly for $\sigma$ and $s$. Sum all three terms for each of the $C$ channels.

$$
d(I,T)=\sum_{i=1}^{C}\big(
w_{i1}|\Delta E_i|+w_{i2}|\Delta\sigma_i|+w_{i3}|\Delta s_i|
\big).
$$

A small distance means the vectors are close under the chosen weights. Different images can have distance zero. The phrase “more correlated” in the slides refers to ranking by this distance. No extra Pearson correlation calculation is required.

## RGB, HSV and YCbCr (level B)

- **RGB** records red, green and blue. Halving all three channels turns $(200,100,50)$ into $(100,50,25)$. Doing this across the image changes all three means in this example.
- **HSV** separates hue (H, position on a colour circle), saturation (S, colour strength) and value (V, the largest RGB channel on the chosen scale). With no rounding or clipping, H and S stay fixed in the example and V halves. Real shadows can also alter colour. Near zero saturation, hue is unstable.
- **YCbCr** separates luma Y, often used as a grayscale image, from two chroma components Cb and Cr related to blue and red differences from luma. Downweighting Y can reduce the influence of brightness changes.

> [!warn] Reading the colour space remarks on the slides
> RGB can be modelled with continuous values. The difficulty is that equal RGB steps can look unequal. H is an angle **on a circle**. Hues $359°$ and $1°$ are only $2°$ apart, yet their arithmetic mean is $180°$. YCbCr still responds to lighting, especially through Y. Changing coordinates alone guarantees neither a larger gamut nor brightness invariance.

> [!ex] By hand with an index image and two test images
> Here is a small illustrative dataset for the HSV ranking procedure in the slides. H is in degrees, S and V on a 0 to 100 scale. Each triple below is a precomputed $(E,\sigma,s)$. Hues stay away from the wrap point.

| Channel | Index $I$ | Test $T_1$ | Test $T_2$ | $(w_{i1},w_{i2},w_{i3})$ |
|---|---|---|---|---|
| H | $(30,2,0)$ | $(31,2,0)$ | $(34,2,0)$ | $(1,1,1)$ |
| S | $(60,4,2)$ | $(60,5,1)$ | $(63,4,-2)$ | $(2,2,2)$ |
| V | $(70,3,0)$ | $(72,3,0)$ | $(70,4,0)$ | $(1,1,1)$ |

- $T_1$ gives $1+2(0+1+1)+2=7$.
- $T_2$ gives $4+2(3+0+4)+1=19$. The $s_S$ difference alone is $|2-(-2)|=4$.

Choose $T_1$ because $7<19$. Here each unit of S difference deliberately costs twice as much. Rescaling S from a 100-point scale to the unit interval divides all three S moments by 100. Multiply that row of weights by 100 to keep its contribution.

## Per-region moments

X and Y contain the same pixels, so all whole-image moments agree. To keep some location information, split every image on the same grid, recompute moments inside each region and **concatenate**, meaning join the vectors in a fixed order.

![Assign 2 to A and 6 to B in channel R. Both global means are 4. Reading from top to bottom gives two different vectors.](figures/cv16e-regions-en.svg)

> [!ex] By hand
> Cut X horizontally into halves of 8 pixels each. The two R triples are $(2,0,0)$ and $(6,0,0)$. Each half of Y has four 2s and four 6s so $E=4$. Squared deviations sum to $8\cdot2^2=32$, and the cubes cancel. Both halves give $(4,\sqrt{32/7},0)$. With all three channels, two regions give $2\cdot9=18$ numbers.

With a **vertical** cut every half of both images contains four A and four B pixels. That split misses the difference. A finer grid makes the vector more sensitive to an object moving across region boundaries.

# Local Binary Pattern, LBP (level A)

Two grey fabrics may have the same mean, yet one is smooth and the other ribbed. **Texture** describes the arrangement of small variations in brightness or colour across a surface. LBP describes texture by asking one question in each direction around a pixel. Is the neighbour at least as bright as the centre?

## Choosing P and R

Let $g_c$ be the centre grayscale value. Take $P$ samples $g_0,\ldots,g_{P-1}$ at equal angles around a circle of radius $R$ pixels. Increase $R$ to look farther out and $P$ to sample more directions. Between pixel centres use **bilinear interpolation**, a weighted average of the four surrounding values based on distances along the two axes. Halfway along both axes between $2,4,6,8$, each weight is $1/4$, giving 5.

![The square patch on the left uses eight pixels directly. The two circles use 8 and 16 samples at radii 1 and 2.](figures/cv16f-sampling-en.svg)

> [!warn] Square patches and circular LBP
> The corners of a square $3\times3$ patch are $\sqrt2$ from the centre. In circular $\mathrm{LBP}_{8,1}$ all eight samples are one unit away, so the four diagonal samples need interpolation. The hand calculations below use the eight **square patch** neighbours directly. If the problem supplies circular $g_p$ values, use them as given.

## From differences to bits to an integer

The slides write the texture around the centre as $T=t(g_c,g_0,\ldots,g_{P-1})$. Adding 10 to every value leaves the pattern intact. Subtract $g_c$ from each sample to remove this common level. The centre becomes zero and the other values become $g_p-g_c$. Keeping only the sign costs one bit per direction.

$$
b_p=s(g_p-g_c),\qquad
s(x)=\begin{cases}1&x\ge0\\0&x<0.\end{cases}
$$

To get a bin index, give bit $p$ weight $2^p$. The first bit $b_0$ has weight 1, so it sits at the **right** in ordinary binary notation.

$$
\mathrm{LBP}_{P,R}=\sum_{p=0}^{P-1}b_p\,2^p.
$$

> [!warn] Sign and bit order
> The wording on the slides can suggest reversing the subtraction. The expression is $g_p-g_c$, with ties giving bit 1. Here $p=0$ is **top left** and we move **clockwise**. Ojala and colleagues start at the right. If an exam specifies a different order, redraw the weight grid accordingly.

![Compare each neighbour with 5 and add the blue weights. The top middle equals the centre so it contributes 2.](figures/cv16g-threshold-en.svg)

> [!ex] By hand
> Starting at top left gives $2,5,7,8,6,4,1,3$. Subtract 5 to get $-3,0,2,3,1,-1,-4,-2$. Thus $b_0$ through $b_7$ are $0,1,1,1,1,0,0,0$.
>
> Bits 1, 2, 3 and 4 are set, so the code is $2+4+8+16=30$. In order $b_7$ through $b_0$ it is $(00011110)_2$.

## Histogram of LBP codes

One code describes one centre. Slide over all centres with a complete neighbourhood, compute the code and increment its bin by one. There are $2^P$ possible strings, so for $P=8$ the raw histogram has 256 bins indexed from 0 to 255. Divide by the **number of centres used** for a normalised histogram.

![Skipping the border of a 4 × 4 image leaves four centres. The code map retains locations. Only occupied bins are drawn on the right.](figures/cv16h-pooling-en.svg)

> [!ex] By hand
> Four 2s sit in a field of 1s. The top left 2 has equal neighbours to the right, bottom right and below, giving $8+16+32=56$. The remaining centres in reading order give $32+64+128=224$, $2+4+8=14$ and $128+1+2=131$. Each occupied bin has count 1 and frequency $1/4$.

## Uniform patterns and rotation invariance

The four codes above all have three consecutive ones around the ring. They describe the same kind of corner turned four ways. Count the bit changes $U$ on a lap, **including the last bit back to the first**. Each unequal pair contributes one.

$$
U=|b_{P-1}-b_0|+\sum_{p=1}^{P-1}|b_p-b_{p-1}|.
$$

A **uniform pattern** has $U\le2$. Either every bit agrees or there is exactly one run of ones around the circle. With 8 bits the constant strings give 2 patterns. A run of length 1 through 7 has 7 possible lengths and 8 starting positions. That gives $2+7\cdot8=58$. The **u2** mapping keeps those patterns separate and pools all others in one extra bin, giving 59 bins. Orientation still matters.

![Read each ring from top left. The first two patterns differ only in orientation. The last changes bit at every step.](figures/cv16i-rotation-en.svg)

Two common choices discard orientation.

- **ri** takes the smallest integer over all cyclic shifts. A bit that falls off one end comes back at the other. Keep all $P$ bits, including leading zeros.
- **riu2** labels a uniform pattern by the number of ones. All other patterns go to bin $P+1$. This gives $P+2$ bins, or 10 when $P=8$.

> [!ex] Rotation by hand
> Rotate the patch giving code 56 clockwise by $90°$. The three set bits move from positions 3, 4, 5 to 5, 6, 7, giving 224. Successive one-bit circular left shifts of 56 give $56,112,224,193,131,7,14,28$. Starting from 224 visits the same numbers. Both have ri 7 and riu2 3 because $U=2$.
>
> Code $(01010101)_2=85$ has $U=8$, so its riu2 label is 9 despite having four ones. For the four centres of the $4\times4$ image the riu2 histogram has just one occupied bin, bin 3 with count 4.

> [!warn] Limits of invariance
> **Brightness invariance** holds when the order and ties of the compared values are preserved, for instance when adding 10 without clipping. Noise taking the equal neighbour from 5 to 4 in the code 30 example clears bit 1, leaving 28. **Rotation invariance** of ri and riu2 is exact for cyclic shifts of the bits. Rotating a real image may require resampling, which can change the bits.

# Face recognition with LBP

A dark streak next to a bright area can occur near an eye or the mouth. Pooling over the whole face loses that distinction. The method of Ahonen, Hadid and Pietikäinen retains three levels of information. Each pixel has a code, each region has a histogram and the whole face has a vector of joined histograms.

1. **Alignment**. Crop a grayscale image and align the eyes to corresponding positions so that matching cells cover the same facial region.
2. Compute the LBP code map. Split it into **cells** and count by centre location. A centre near a cell boundary can still use neighbours in the adjacent cell.
3. Use consistent normalisation and join histograms left to right, top to bottom. For example, $7\times7$ cells with u2 at $P=8$ give $49\cdot59=2\,891$ entries.
4. Compare corresponding cells by the chi-square distance from [part 5](/learn/cv/5-similarity-measures-en). Add the distances, optionally weighting each cell. If the person is known to be in the gallery, choose the smallest total. If unknown people are possible, a rejection rule is also needed.

![A toy example with two cells and two bins per cell. Concatenate the upper histogram before the lower one.](figures/cv16j-face-en.svg)

> [!ex] By hand, locating the difference
> Only two bins can be nonzero. Use counts, four centres per cell and unit cell weights. The query histograms are $(3,1)$ and $(1,3)$. Template F has $(2,2)$ and $(1,3)$. Template G has $(1,3)$ and $(3,1)$.
>
> For F the bottom cell matches exactly. The top gives $\frac12(1/5+1/3)=4/15$. For G each cell gives $\frac12(4/4+4/4)=1$, totalling 2. Choose F.
>
> Try adding the two histograms before matching. The query and G both become $(4,4)$. G suddenly matches perfectly even though the regions have swapped. This is why we **concatenate** the histograms.

# An exam-style worked example

> [!ex] Problem
> A grayscale image has two levels, 0 and 6. Treat them as two colours.
>
> $$
> I=\begin{bmatrix}0&0&6\\0&6&6\\0&0&0\end{bmatrix}.
> $$
>
> (a) Give the normalised histogram in order $(0,6)$.
>
> (b) Compute the autocorrelogram entry for 6 at chessboard distance 1. Use both the slide denominator and the valid ordered-pair denominator.
>
> (c) Compute the three slide moments of the grayscale channel.
>
> (d) Compute the centre LBP using the eight square neighbours. Start at the top left with weight 1, move clockwise and include ties. Give $U$, the ri code and the riu2 label.

## Solution

![Three counts on the same image. In the middle each blue cell gives its number of neighbours of value 6. On the right are the LBP bits.](figures/cv16k-exam-en.svg)

**(a)** Six zeros and three sixes give $H=(6/9,3/9)=(2/3,1/3)$.

**(b)** The three sixes are pairwise adjacent, including the diagonal pair. Each has two destinations of value 6, giving $3\cdot2=6$ ordered pairs. The slide result is $6/(3\cdot8)=1/4$. The centres are at a corner, the middle and a side, giving $3+8+5=16$ valid destinations. Counting only in-image pairs gives $6/16=3/8$.

**(c)** The mean is $E=(6\cdot0+3\cdot6)/9=2$. There are six deviations of $-2$ and three of $4$. The two sums are

$$
\begin{aligned}
\sum_j\delta_j^2&=6\cdot4+3\cdot16=72,\\
\sum_j\delta_j^3&=6\cdot(-8)+3\cdot64=144.
\end{aligned}
$$

Divide by $9-1=8$ and take roots to obtain $\sigma=\sqrt{72/8}=3$ and $s=\sqrt[3]{144/8}=\sqrt[3]{18}\approx2.621$.

**(d)** The centre is 6. Only top right and right pass the threshold. From $b_0$ to $b_7$ we get $0,0,1,1,0,0,0,0$. The code is $2^2+2^3=12$. A single run of two ones gives $U=2$. Moving those bits to positions 0 and 1 gives the smallest number $1+2=3$, so ri is 3. The riu2 label is 2.

> [!warn] Common mistakes
> - Counting the whole square $D\le k$ or dropping the diagonals at $k=1$.
> - Counting unordered pairs in the numerator but ordered pairs in the denominator.
> - Averaging per-centre fractions when the question samples valid pairs uniformly.
> - Dividing the mean by $N-1$ or taking absolute values before cubing.
> - Putting $b_0$ at the left of a binary number or omitting the closing transition in $U$.
> - Adding cells together and losing their locations before face matching.

# Five self-check questions

Work the questions on paper before opening the solutions.

1. An image has colour counts $(6,2)$ and another has $(3,1)$. Find their normalised histograms and intersection distance. Can you conclude that their layouts agree? How many bins does a joint RGB histogram with 4 levels per channel need?
2. The rows of a $3\times3$ image are ABA, BBB, ABA. For $k=1$, count B-to-B and B-to-A ordered pairs. Find the B autocorrelogram entry under both border conventions and the valid-pair A-to-B probability.
3. Channel R has values $[6,6,6,2]$ in image I and $[4,4,4,4]$ in T. Other channels match. Find both slide triples and the weighted distance with R weights $(2,1,3)$.
4. The rows of a square patch are $(5,2,5)$, $(2,5,2)$, $(5,2,5)$. Use the exam bit order and tie rule. Find the raw code, $U$, ri and riu2. What happens if every value increases by 10?
5. Two cells give count histograms $(4,0)$ and $(2,2)$ for a query, $(3,1)$ and $(2,2)$ for a template. Write both concatenated vectors and compute symmetric chi-square with the factor $1/2$ and unit cell weights. What changes if each cell is normalised first?

> [!sol] Question 1
> Dividing by 8 and 4 gives the same $(3/4,1/4)$. Intersection is 1, distance 0. Pixels can be permuted freely so the layout is unknown. The joint histogram needs $4^3=64$ bins.

> [!sol] Question 2
> The middle centre has 4 B and 4 A neighbours. Each of the four side B centres has 3 B and 2 A. Hence $N_{BB}=4+4\cdot3=16$ and $N_{BA}=4+4\cdot2=12$. The slide result is $16/40=2/5$. Valid pairs give $16/28=4/7$. Each corner A sees only B, so the A-to-B probability is $12/12=1$.

> [!sol] Question 3
> I has mean $20/4=5$ and deviations $1,1,1,-3$. The squares sum to 12 and the cubes to $-24$, giving $(5,2,-2)$ after division by 3 and taking roots. T gives $(4,0,0)$. The distance is $2\cdot1+1\cdot2+3\cdot2=10$.

> [!sol] Question 4
> The corners equal the centre, setting bits 0, 2, 4, 6. The code is $1+4+16+64=85$. Every step changes bit, so $U=8$. Shifts alternate between 85 and 170, giving ri 85. This is non-uniform, so riu2 is 9. Adding 10 preserves all differences and results.

> [!sol] Question 5
> The vectors are $(4,0,2,2)$ and $(3,1,2,2)$. Only the first cell contributes, giving $\frac12(1/7+1/1)=4/7$. Dividing each count by 4 divides each numerator by 16 and denominator by 4. The distance becomes $(4/7)/4=1/7$.

# Memory card

| Concept | Remember |
|---|---|
| Global, local | One vector for the image, or descriptors attached to patches |
| Colour histogram | $H_i=h_i/N$, sum 1, loses location |
| Matching | High intersection, low histint and chi-square mean a closer match |
| Chessboard | Maximum absolute coordinate difference, $8k$ sites per complete ring |
| Correlogram | Starting colours in rows, destinations in columns, one table per $k$ |
| Autocorrelogram | Diagonal. Slides divide by $h_i8k$, valid pairs by the row sum |
| Colour moments | $E,\sigma,s$ per channel. Slides use $N,N-1,N-1$ |
| Weighted distance | Sum absolute differences times the weight of each moment |
| Regions | Concatenate in spatial order. RGB gives 9 numbers per region |
| LBP | If $g_p\ge g_c$, add $2^p$. One code per centre |
| Uniform | $U\le2$ including wraparound. u2 has 59 bins at $P=8$ |
| ri, riu2 | ri takes the smallest rotation. riu2 counts ones if uniform, else $P+1$ |
| Face recognition | Align, compute LBP, concatenate cell histograms, compare by chi-square |

# Going further: circular mean for hue

> [!tip] Beyond the lecturer's syllabus
> This section is outside the course and is not examined.

![The hues lie at opposite ends of the number line yet their vectors point almost the same way. The right panel magnifies the vertical axis to show the cancelling components.](figures/cv16l-hue-en.svg)

Two reds at $359°$ and $1°$ give an arithmetic mean of $180°$, across the colour circle. To remove the seam between $360°$ and $0°$, draw each hue $H_j$ as a unit vector $(\cos H_j,\sin H_j)$. Add the vectors and take the direction of the sum using atan2.

$$
\bar H=\operatorname{atan2}\left(\sum_j\sin H_j,\sum_j\cos H_j\right).
$$

For the two reds the sines cancel and the cosines sum to $2\cos 1°\approx1.9997>0$. The result points straight to $0°$. For $0°$ and $180°$ the sum is the zero vector and there is no defined mean direction. Compare circular means along the shorter arc too. For $359°$ and $1°$ the gap is $\min(358°,360°-358°)=2°$.

# Going further: multiresolution LBP

> [!tip] Beyond the lecturer's syllabus
> This section is outside the course and is not examined.

A fabric can have both fine threads and broad ribs. A small ring might see only the flat middle of a rib. A larger ring reaches its edges. Ojala and colleagues combined information from several radii for texture classification.

Try the two rings in the sampling figure. Build separate riu2 histograms for $(P,R)=(8,1)$ and $(16,2)$. In a $10\times10$ image, dropping a border of width $R$ leaves $8^2=64$ and $6^2=36$ centres respectively. To give the scales equal total mass, divide the first histogram by 64 and the second by 36 before concatenating. This gives $(8+2)+(16+2)=28$ entries per cell. Bins labelled 3 at the two scales still occupy different vector positions.

# Further reading

- Swain and Ballard, [Color Indexing](https://www.cs.utexas.edu/~dana/Swain1.pdf) (1991), histogram intersection for image retrieval.
- Huang and colleagues, [Image Indexing Using Color Correlograms](https://www.cs.cornell.edu/~rdz/Papers/Huang-CVPR97.pdf) (1997), equations (2) and (3) for the correlogram and autocorrelogram.
- Stricker and Orengo, *Similarity of Color Images* (1995). See also Noah Keen, [Color Moments](https://homepages.inf.ed.ac.uk/rbf/CVonline/LOCAL_COPIES/AV0405/KEEN/av_as2_nkeen.pdf) (2005) for the weighted distance and HSV example.
- Ojala, Pietikäinen and Mäenpää, [Multiresolution Gray-Scale and Rotation Invariant Texture Classification with Local Binary Patterns](https://dev.ipol.im/~reyotero/bib/bib_all/2002_Ojala_Pietakainen_multiresolution_texture_classification.pdf) (2002), circular sampling, uniform patterns and riu2.
- Ahonen, Hadid and Pietikäinen, [Face Description with Local Binary Patterns: Application to Face Recognition](https://pubmed.ncbi.nlm.nih.gov/17108377/) (2006), combining regional histograms.
- SciPy, [circmean](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.circmean.html), computing a circular mean.
