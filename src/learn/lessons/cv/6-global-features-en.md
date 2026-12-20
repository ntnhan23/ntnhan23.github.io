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
> Start with global and local features. Rearrange the same pixels to test a histogram and a correlogram. Compute three colour moments per channel, then per region. Finally go from one LBP bit to a whole face vector. The part on uniform patterns is outside the course and its heading says so. After the memory card come two extensions on the circular mean of hue and multiresolution LBP.

# Global and local features (level B)

To find images like an example image (the **query**), we can store measurements for each image in a collection. A measurement such as the fraction of orange pixels is a **feature**. The list of numbers describing an image or part of it is a **descriptor**. Given a query, compute its descriptor in the same way and rank the stored images by similarity. This is **image retrieval**.

- A **global feature** describes a whole image or a whole cropped object. Each shirt might give one two-component vector. Any background left in the crop contributes too.
- A **local feature** belongs to a location and a small region around it (a **patch**). A **detector** can select a corner or a distinctive spot (a **blob**). A **descriptor** such as SIFT or SURF then describes the patch around that point. If part of the shirt is hidden, we may still match visible patches.

![X and Y have equal counts of A and B. The top left 2 × 2 patch already distinguishes them.](figures/cv16a-histogram-en.svg)

> [!ex] By hand
> Call orange A and blue B. In order $(A,B)$, both full $4\times4$ images give $(8,8)$. The marked patch gives $(4,0)$ for X and $(2,2)$ for Y. Changing the region changes what the same count tells us.

The two kinds are usually defined very briefly. The table puts the short definitions next to what they mean in practice. Learn it for theory questions.

| | Global feature | Local feature |
|---|---|---|
| Short definition | information less dependent on local location | related to region detectors and local descriptors |
| Examples | Color, HOG, Code | detectors: Blob, Corner. Descriptors: SIFT, SURF |
| What it describes | the whole image or a whole cropped region | a small patch around one point |
| Vectors per image | one | many, one per point |
| Occlusion, cluttered background | easily wrong, since every pixel contributes | visible patches can still be matched |
| Matching | compare two vectors | compare many descriptor pairs |

Corners and blobs were covered in [part 3](/learn/cv/3-corners-blobs-en). The word "Code" in the table is usually not explained. It probably refers to binary codes such as LBP at the end of this lesson. This lesson covers four global features: colour histogram, colour correlogram, colour moments and LBP.

> [!warn] Global features can retain layout
> HOG (Histogram of Oriented Gradients) is listed as global. HOG counts gradient orientations in small cells. Combining cells in spatial order gives a descriptor for the whole window. Similarly, LBP below starts at individual pixels and pools the measurements afterwards.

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

The two symbols $h$ and $H$ are often mixed up for counts. Here $\sum_i h_{C_i}=N$ and $\sum_i H_{C_i}=1$. For a square image of side $n$, $N=n^2$. Merely putting each bin in $[0,1]$ is insufficient. Dividing $(8,8)$ by the largest bin gives $(1,1)$, which sums to 2. Dividing by 16 gives $(1/2,1/2)$.

## Histogram matching

Once we have histograms, comparing two images means comparing two vectors. Both images must use the same colour space, bin boundaries and bin order. Two distances are commonly used for histograms $h_i,h_j$ with $K$ bins. [Part 5](/learn/cv/5-similarity-measures-en) explains each formula in detail. Here we only restate them for use.

$$
\mathrm{histint}(h_i,h_j)=1-\sum_{m=1}^{K}\min\big(h_i(m),h_j(m)\big),
$$

$$
\chi^2(h_i,h_j)=\frac12\sum_{m=1}^{K}\frac{\big(h_i(m)-h_j(m)\big)^2}{h_i(m)+h_j(m)}.
$$

The sum of minima is the **histogram intersection**, the overlap of the two histograms. A larger overlap means more similar images, so we subtract it from $1$ to get a distance and call it **histint**. The formula needs normalised histograms, and then histint lies in $[0,1]$.

**Chi-square** divides the squared difference in each bin by the sum of the two values in that bin. The same difference is penalised more in a small bin. A bin empty in both images is skipped and contributes zero. This is the chi-square of part 5: substituting $m=(p+q)/2$ into the formula there produces the factor $1/2$.

> [!ex] By hand
> Compare X with an image Z containing 4 A and 12 B. The vectors are $(1/2,1/2)$ and $(1/4,3/4)$. The overlap is $1/4+1/2=3/4$, so histint is $1/4$. Both bins differ by $1/4$, but chi-square penalises bin A more because its total is smaller.
>
> $$
> \chi^2(X,Z)=\frac12\left(\frac{1/16}{3/4}+\frac{1/16}{5/4}\right)=\frac1{15}.
> $$
>
> For X versus Y both distances are zero. Every permutation of the pixels preserves the histogram.

A colour histogram does not depend on the direction and location of objects in the image ("independent to direction and location of objects in image"). The good side is that moving or rotating an object inside the image hardly changes the count of each colour, so it is still found. The bad side is the X and Y example: two very different layouts share one histogram. This is the drawback of "no spatial information". Do not read too much into it either: rotating with interpolation or cropping part of the image still changes the colour counts.

# Colour correlogram (level A)

In X, take one step right from an A pixel. Whenever you stay in the image, you find A. In Y the same step always finds B. A **colour correlogram** collects the results of such steps over the image, keeping a separate table for each distance $k$. In short, it expresses "how the correlation of a pair of colors changes with distance", so it uses both colour and spatial information.

Two questions need answering. Starting from $p_1$, how do we find the positions $p_2$ at distance $k$ in a simple way? And how do we compute the probability that $p_2$ has colour $C_i$? The chessboard distance answers the first, and pair counting answers the second.

## Chessboard distance

With Euclidean distance a diagonal neighbour is $\sqrt2$ from the centre, which is not an integer, and "the pixels exactly $k$ away" are awkward to list on a grid. We choose a distance for which $k$ is a natural number and $p_2$ lies on a square ring around $p_1$.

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

> [!warn] Course lecture: the formula and its denominator
> The lecture writes only the same-colour case, called $\gamma_{C_i}^{(k)}$, and use $|p_1-p_2|$ for the chessboard distance.
>
> $$
> \gamma^{(k)}_{C_i}(I)=\frac{\sum_{p_1\in I_{C_i}}\big|\{p_2\in I_{C_i}:|p_1-p_2|=k\}\big|}{h_{C_i}(I)\times 8k}.
> $$
>
> The numerator is exactly $N_{ii}^{(k)}$, the number of same-colour ordered pairs at distance $k$. The denominator assumes every centre has all $8k$ ring positions, so this lesson calls it the **full-ring denominator**. A position outside the image still counts as one trial, and it matches no colour. Huang and colleagues use the same denominator $h_{C_i}8k$ in their computation.
>
> In the defining line the lecture puts $|p_1-p_2|=k$ **before** the conditioning bar. Read it as a given condition, because the counting formula just below divides by the number of ring positions.
>
> When every ring lies fully inside the image, dividing by $h_{C_i}8k$ and dividing by the row sum agree. Near borders they differ. In the exam use the lecture's formula and state the denominator. If a question asks to count only in-image pairs, divide by the row sum. If a row sum is zero the conditional probability is undefined. One convention is to store zero for that entry, applied consistently across the collection.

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

Each row sums to 1. The diagonals are $(16/21,16/21)$ and $(3/7,3/7)$. With the **full-ring denominator** we divide by $h_{C_i}$ times $8k$, that is $8\cdot8=64$ for each colour, since each colour has 8 pixels and $k=1$. The vectors become $(1/2,1/2)$ and $(9/32,9/32)$. Either way, an A is more likely to have another A nearby in X.

**Change to $k=2$.** In X each A has two A pixels two columns away, one in each orange row. In Y each A has one A two columns away, one two rows away and one displaced by two in both coordinates. The full-ring denominator is now $8\cdot16=128$. This gives $16/128=1/8$ for X and $24/128=3/16$ for Y. The order has reversed. A single $k$ captures only part of the pattern.

## Matching and cost (level B)

To compare two images $I$ and $I'$, we use a **relative distance**. Each term is an absolute difference divided by 1 plus the sum of the two values. For histograms, sum over the $m$ colours. For autocorrelograms, sum over the $m$ colours and the $d$ distances.

$$
|I-I'|_h=\sum_{i=1}^{m}\frac{|h_{C_i}(I)-h_{C_i}(I')|}{1+h_{C_i}(I)+h_{C_i}(I')},
$$

$$
|I-I'|_\gamma=\sum_{i=1}^{m}\sum_{k=1}^{d}\frac{|\gamma^{(k)}_{C_i}(I)-\gamma^{(k)}_{C_i}(I')|}{1+\gamma^{(k)}_{C_i}(I)+\gamma^{(k)}_{C_i}(I')}.
$$

Dividing by the sum makes a fixed difference contribute less when both values are large. The 1 keeps the denominator away from zero. Because of that 1 the result depends on scale: counts and frequencies give different numbers. Keep one scale for the whole collection.

> [!ex] By hand
> Compare X with Y using only $k=1$ and the full-ring denominator. The autocorrelograms are $(1/2,1/2)$ and $(9/32,9/32)$. Each colour differs by $1/2-9/32=7/32$ and has denominator $1+1/2+9/32=57/32$, so it contributes $(7/32)/(57/32)=7/57$. The two colours sum to $14/57\approx0.246$. The same comparison of the two histograms gives 0. The correlogram has separated the two-halves shirt from the checked one.

Three retrieval experiments by Xiaoguang Feng (2002) show this difference, with the query quantised to 512 colours.

- Test image similar to the stored images (300 stored images): both features return similar images at the top ranks.
- Test image with a different background: the target ranks 1st with the correlogram and 48th with the histogram.
- Different object size: 1st with the correlogram, 31st with the histogram.

Three points follow from them.

1. A correlogram costs more computation than a colour histogram. A histogram takes one counter increment per pixel. Scanning both rings $k=1,2$ directly tests $8+16=24$ positions per centre.
2. A correlogram is more **robust** than a colour histogram: its ranking is disturbed less when the background or the object size changes.
3. A correlogram describes the global distribution of spatial information tied to colour. It is still a global feature, one vector per image.

These are results for a few particular queries, not a guarantee. Enlarging a pattern changes the spacing of its colours, so a fixed-$k$ correlogram can change too.

# Colour moments (level A)

A 512-bin histogram can be sparse when an image has few colours. If we only need the typical value, spread and asymmetry of a channel, three numbers can do the job. Computing them separately for R, G and B takes just nine numbers per image.

## Mean, standard deviation, skewness

Let $p_j^C$ be channel $C$ at pixel $j$, with $N>1$. The **mean** $E_C$ is the level we would get by sharing the channel total equally among pixels.

$$
E_C=\frac1N\sum_{j=1}^N p_j^C.
$$

Write $\delta_j=p_j^C-E_C$. The deviations $\delta_j$ always sum to zero. To measure spread, square them before adding so the two sides cannot cancel, then take the square root to recover the channel units. To retain the sign, use cubes. A value far from the mean contributes heavily to this sum. The course lecture computes the **standard deviation** and a third feature called **skewness** as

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

> [!warn] Course lecture: two conventions to keep separate
> The lecture divides both sums by $N-1$. Stricker and Orengo (1995), and Noah Keen's *Color Moments* from which the lecture takes its example, divide both by $N$. Writing $m_r=\sum_j\delta_j^r/N$, that version gives $\sqrt{m_2}$ and $\sqrt[3]{m_3}$. For the first sequence those are $\sqrt{3}$ and $\sqrt[3]{6}$.
>
> In statistics the standardised skewness of the distribution is $m_3/m_2^{3/2}$. It is dimensionless and requires $m_2>0$. The lecture's feature $s_C$ still has channel units. A constant channel has $\sigma_C=s_C=0$ for $N>1$. Use one convention throughout a calculation.

## Weighted distance

Concatenate each channel's three numbers in the order mean, standard deviation, skewness. For RGB this gives

$$
(E_R,\sigma_R,s_R,\ E_G,\sigma_G,s_G,\ E_B,\sigma_B,s_B).
$$

When comparing image $I$ with a template $T$, differences in either direction should increase the distance. Take absolute values and assign a nonnegative weight $w_{ij}$ to channel $i$, moment $j$. Write $\Delta E_i=E_{Ii}-E_{Ti}$, and similarly for $\sigma$ and $s$. Sum all three terms for each of the $C$ channels.

$$
d(I,T)=\sum_{i=1}^{C}\big(
w_{i1}|\Delta E_i|+w_{i2}|\Delta\sigma_i|+w_{i3}|\Delta s_i|
\big).
$$

A small distance means the vectors are close under the chosen weights. Different images can have distance zero. Calling two images “more correlated” refers to ranking by this distance. No extra Pearson correlation calculation is required.

## RGB, HSV and YCbCr (level B)

- **RGB** records red, green and blue. Halving all three channels turns $(200,100,50)$ into $(100,50,25)$. Doing this across the image changes all three means in this example.
- **HSV** separates hue (H, position on a colour circle), saturation (S, colour strength) and value (V, the largest RGB channel on the chosen scale). With no rounding or clipping, H and S stay fixed in the example and V halves. Real shadows can also alter colour. Near zero saturation, hue is unstable.
- **YCbCr** separates luma Y, often used as a grayscale image, from two chroma components Cb and Cr related to blue and red differences from luma. Downweighting Y can reduce the influence of brightness changes.

> [!warn] Course lecture: three statements on colour spaces, and how to read them
> Three statements from the lecture. Learn them for theory questions.
>
> - RGB is the most popular and its analog-to-digital converter is simple, but RGB space "is not continuous in changes of color system".
> - HSV: the H channel is "a continuous space" and is usually used for colour detection. S and V are sensitive to changes of brightness and shadow.
> - YCbCr: Y is a gray image. Cb and Cr play the role of blue and red in RGB. The texture of Y is better than that of Cb and Cr. The colour range of YCbCr is larger than that of RGB. YCbCr "is not sensitive to brightness and contrast".
>
> How to read them correctly. The point about RGB is that equal steps in RGB can look unequal, and a brightness change moves all three channels together. H packs the question "which colour" into one number, which suits colour detection. But H is an angle **on a circle**: hues $359°$ and $1°$ are only $2°$ apart, yet their arithmetic mean is $180°$. In YCbCr the parts that change little with brightness are Cb and Cr, while Y is the brightness itself and still changes. The YCbCr cube also contains triples that correspond to no valid RGB colour, but an image converted from RGB gains no new colours.

The weights $w_{ij}$ can be changed with the colour space to get more stable results. With HSV, for example, a smaller weight on V makes the distance depend less on brightness. Weights must also follow the scale. If S moves from a 0 to 1 scale to a 0 to 100 scale, all three S moments grow 100 times. Divide the S weights by 100 to keep its contribution.

## An HSV example: orange and white flowers

The following example comes from Noah Keen (2005): the index image is an orange flower, Test Image 1 is also an orange flower and Test Image 2 is a white flower. Each image has a $3\times3$ table. Rows are moments 1, 2, 3, that is $E$, $\sigma$, $s$. Columns are H, S, V. The numbers below are copied exactly as printed in the course lecture.

| Moment | Index $I$ (H, S, V) | Test $T_1$ (H, S, V) | Test $T_2$ (H, S, V) |
|---|---|---|---|
| $E$ | 0.1016, 0.1149, 0.1779 | 0.1718, 0.0986, 0.1400 | 0.1878, 0.1671, 0.2331 |
| $\sigma$ | 0.8583, 0.1139, 0.0563 | 0.7619, 0.1508, 0.0455 | 0.2462, 0.2281, 0.2492 |
| $s$ | 0.6416, 0.2994, 0.0974 | 0.7062, 0.2242, 0.0772 | 0.6052, 0.3532, 0.1534 |

The weight matrix $W$ of the example has three identical rows $(1,2,1)$. In the formula, row $i$ is the channel and column $j$ is the moment. So every channel uses weight 1 for $E$, 2 for $\sigma$ and 1 for $s$.

> [!ex] By hand
> **Step 1.** Take the absolute difference of each entry between $I$ and $T_1$, in order H, S, V.
>
> - $|\Delta E|$: $0.0702$, $0.0163$, $0.0379$. Sum $0.1244$.
> - $|\Delta\sigma|$: $0.0964$, $0.0369$, $0.0108$. Sum $0.1441$.
> - $|\Delta s|$: $0.0646$, $0.0752$, $0.0202$. Sum $0.1600$.
>
> **Step 2.** Multiply by the weights and add.
>
> $$
> d(I,T_1)=0.1244+2(0.1441)+0.1600=0.5726.
> $$
>
> **Step 3.** Repeat with $T_2$. The three sums are $0.1936$, $0.9192$ and $0.1462$.
>
> $$
> d(I,T_2)=0.1936+2(0.9192)+0.1462=2.1782.
> $$
>
> Since $0.5726<2.1782$, Test Image 1 is closer to the index image. The $\sigma_H$ entry alone differs by $0.6121$ for $T_2$: the hue of the white flower is spread very differently from the hue of the orange one.

> [!warn] Course lecture: the two printed results
> The lecture prints $d(I,T_1)=0.5878$ and $d(I,T_2)=1.5585$. Recomputing from that same table does not reproduce these two numbers exactly. If the weight 2 is read as belonging to the S column, following the H, S, V column layout of the table, the results are $0.5569$ and $1.4792$. Every reading gives the same conclusion, $T_1$ is closer. In the exam, state which weight multiplies which entry and compute from the formula. The third entry of row $E$ for $T_1$ is printed as "0..1400". This lesson reads it as $0.1400$.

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

The texture around the centre is written as $T=t(g_c,g_0,\ldots,g_{P-1})$. Adding 10 to every value leaves the pattern intact. Subtract $g_c$ from each sample to remove this common level. The centre becomes zero and the other values become $g_p-g_c$. Keeping only the sign costs one bit per direction.

$$
b_p=s(g_p-g_c),\qquad
s(x)=\begin{cases}1&x\ge0\\0&x<0.\end{cases}
$$

To get a bin index, give bit $p$ weight $2^p$. The first bit $b_0$ has weight 1, so it sits at the **right** in ordinary binary notation.

$$
\mathrm{LBP}_{P,R}=\sum_{p=0}^{P-1}b_p\,2^p.
$$

> [!warn] Course lecture: sign and bit order in three conventions
> The wording in the lecture can suggest reversing the subtraction. The expression is $g_p-g_c$, and a tie gives bit 1.
>
> The formula only says that bit $p$ has weight $2^p$. It does not say which neighbour is $g_0$ or which way to go round. The lecture is not consistent here.
>
> - The neighbourhood drawing and the face recognition diagram label $g_0$ at the **right** and go anticlockwise: $g_1$ top right, $g_2$ top, $g_3$ top left. This is the order of Ojala and colleagues.
> - The example giving $211$ reads from the top left clockwise and writes the first bit read at the **left** of the binary number.
> - The example giving $241$ also reads from the top left clockwise, but the first bit read has weight 1.
>
> This lesson uses the third convention in every hand calculation: $p=0$ at the **top left**, moving **clockwise**, bit $p$ with weight $2^p$. If an exam specifies another order, redraw the weight grid accordingly. If it specifies none, state your convention on the first line. Any convention works as long as it is the same for every image being compared.

![Compare each neighbour with 5 and add the blue weights. The top middle equals the centre so it contributes 2.](figures/cv16g-threshold-en.svg)

> [!ex] By hand
> Starting at top left gives $2,5,7,8,6,4,1,3$. Subtract 5 to get $-3,0,2,3,1,-1,-4,-2$. Thus $b_0$ through $b_7$ are $0,1,1,1,1,0,0,0$.
>
> Bits 1, 2, 3 and 4 are set, so the code is $2+4+8+16=30$. In order $b_7$ through $b_0$ it is $(00011110)_2$.

## Two easily confused numeric examples

The course lecture has two numeric examples that use two different weightings and are easy to confuse, so we recompute both.

![Two LBP examples, giving 211 and 241. The same bit sequence gives different numbers under different weightings.](figures/cv16m-slide-lbp-en.svg)

> [!ex] The example giving 211
> The patch has rows $(5,9,1)$, $(4,4,6)$, $(7,2,3)$ and centre 4. Reading from the top left clockwise gives $5,9,1,6,3,2,7,4$. Comparing with 4, ties included, gives the bits $1,1,0,1,0,0,1,1$.
>
> Writing this sequence left to right as $(11010011)_2$ gives $128+64+16+2+1=211$, the number in the example. Under this lesson's convention the first bit read has weight 1, so the code is $1+2+8+64+128=203$. One pattern, two ways of writing the number.

> [!ex] The example giving 241 in the face recognition diagram
> After thresholding, the rows of bits are $(1,0,0)$, $(1,c,0)$, $(1,1,1)$ where $c$ is the centre. Reading from the top left clockwise gives $1,0,0,0,1,1,1,1$. With weights $1,2,4,\ldots,128$ the code is $1+16+32+64+128=241$, exactly the number in the example. Written from $b_7$ down to $b_0$ it is $(11110001)_2$.
>
> Using the labels $g_0$ to $g_7$ printed on that same figure, the set bits are $g_3,g_4,g_5,g_6,g_7$ and the code is $8+16+32+64+128=248$. So the number 241 does not follow the $g_p$ labels of the figure.

## What each code says about texture

A code is a small picture of the area around the centre. There are three typical patterns for $P=8$.

- Code $0$: every neighbour is darker than the centre. The centre is a **bright spot**.
- Code $255$: every neighbour is at least as bright as the centre. The centre is a **dark spot**, or lies in a **flat** area, because a tie also gives bit 1.
- Code $15=(00001111)_2$: four consecutive ones, then four consecutive zeros. Half the ring is bright and half is dark, so the centre lies on an **edge**.

![Code 0 is a bright spot, 255 a dark spot or flat area, 15 and 240 are the same edge in two directions. The ri label is explained in the rotation invariance section.](figures/cv16n-patterns-en.svg)

There are three common sampling choices: $P=8,R=1$, then $P=8,R=2$, then $P=16,R=2$. The idea is the same. Only how far we look and how many directions we take change.

## Histogram of LBP codes

One code describes one centre. Counting codes over a region counts how many spots, edges, corners and flat places the region has. That is why a histogram of LBP codes describes texture. Slide over all centres with a complete neighbourhood, compute the code and increment its bin by one. There are $2^P$ possible strings, so for $P=8$ the raw histogram has 256 bins indexed from 0 to 255. Divide by the **number of centres used** for a normalised histogram.

![Skipping the border of a 4 × 4 image leaves four centres. The code map retains locations. Only occupied bins are drawn on the right.](figures/cv16h-pooling-en.svg)

> [!ex] By hand
> Four 2s sit in a field of 1s. The top left 2 has equal neighbours to the right, bottom right and below, giving $8+16+32=56$. The remaining centres in reading order give $32+64+128=224$, $2+4+8=14$ and $128+1+2=131$. Each occupied bin has count 1 and frequency $1/4$.

## Rotation invariance

Rotating the image moves the neighbours around the centre. The bit sequence shifts cyclically and the code changes. Take the edge 15 as an example. Rotating the pattern in steps of $45°$ gives the codes $15,30,60,120,240,225,195,135$. Eight different numbers for one kind of edge, and they fall into eight different histogram bins.

To bring those eight numbers into one bin, pick a representative: the smallest number over all cyclic shifts. The formula is

$$
\mathrm{LBP}^{ri}_{P,R}=\min\{\mathrm{ROR}(\mathrm{LBP}_{P,R},i)\mid i=0,\ldots,P-1\}.
$$

$\mathrm{ROR}(x,i)$ is rotate right: shift the $P$ bits of $x$ cyclically to the right $i$ times, so a bit that falls off the right end comes back at the left. Keep all $P$ bits, including leading zeros. The letters **ri** stand for rotation invariant. For the edge 15 above all eight codes give $\mathrm{LBP}^{ri}=15$. With $P=8$ only 36 distinct ri values remain instead of 256 codes.

> [!ex] Rotation by hand
> Rotate the patch giving code 56 clockwise by $90°$. The three set bits move from positions 3, 4, 5 to 5, 6, 7, so the new code is $32+64+128=224$.
>
> Write $56=(00111000)_2$. Rotating right one bit at a time gives $28,14,7,131,193,224,112$ and then 56 again. The smallest is $7=(00000111)_2$, so ri is 7. Starting from 224 visits the same eight numbers, so its ri is also 7.
>
> Code 30 from the first hand example belongs to the sequence $15,30,60,\ldots$, so its ri is 15, the same bin as the edge above.

So $\mathrm{LBP}^{ri}$ has two properties: **brightness invariance** and **rotation invariance**. The warning at the end of this section says how far each one holds.

## Uniform patterns, u2 and riu2 (outside the course, level C)

This part follows Ojala and colleagues (2002). It is outside the course and is not examined, but every library uses it. It explains why practical LBP histograms have only 59 or 10 bins.

Codes 0, 255, 15 and 56 above share one property. Going once round the centre, the bit changes at most twice. Such patterns correspond to spots, edges and corners. Patterns whose bits keep changing are usually noise. Count the bit changes $U$ on a lap, **including the last bit back to the first**. Each unequal adjacent pair contributes one.

$$
U=|b_{P-1}-b_0|+\sum_{p=1}^{P-1}|b_p-b_{p-1}|.
$$

A **uniform pattern** has $U\le2$. Either every bit agrees or there is exactly one run of ones around the circle. With 8 bits the constant strings give 2 patterns. A run of length 1 through 7 has 7 possible lengths and 8 starting positions. That gives $2+7\cdot8=58$. The **u2** mapping keeps those patterns separate and pools all others in one extra bin, giving 59 bins. Orientation still matters in this mapping.

![Read each ring from top left. The first two patterns differ only in orientation. The last changes bit at every step.](figures/cv16i-rotation-en.svg)

The **riu2** mapping also discards orientation. A uniform pattern goes to the bin equal to its number of ones. All other patterns go to bin $P+1$. This gives $P+2$ bins, or 10 when $P=8$.

> [!ex] By hand
> Codes 56 and 224 both have $U=2$ and three ones, so riu2 is 3. The edge 15 has four ones, so riu2 is 4. Code $(01010101)_2=85$ has $U=8$, so its riu2 label is 9 despite having four ones. For the four centres of the $4\times4$ image above, the riu2 histogram has one occupied bin, bin 3 with count 4.

> [!warn] Limits of invariance
> **Brightness invariance** holds when the order and ties of the compared values are preserved, for instance when adding 10 without clipping. Noise taking the equal neighbour from 5 to 4 in the code 30 example clears bit 1, leaving 28. **Rotation invariance** of ri and riu2 is exact for cyclic shifts of the bits. Rotating a real image may require resampling, which can change the bits.

# Face recognition with LBP

A dark streak next to a bright area can occur near an eye or the mouth. Pooling over the whole face loses that distinction. The face recognition diagram with LBP goes as follows. For each pixel $g_c$ of the input image, take its $3\times3$ neighbourhood, threshold against $g_c$, turn the bits into a number and write that number at the position of $g_c$. Doing this for every pixel gives the **LBP image**. Counting the codes gives the **LBP histogram**, and the histogram of the test image is matched against those of the stored images (sampling images). The example giving 241 above comes from this diagram.

The diagram above uses a single histogram for the whole image. One shared histogram forgets location, just like the colour histogram at the start of the lesson. The method of Ahonen, Hadid and Pietikäinen (2006) fixes this by keeping three levels of information. Each pixel has a code, each region has a histogram and the whole face has a vector of joined histograms. The detailed steps below follow that paper and are worth knowing at level B.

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
> (b) Compute the autocorrelogram entry for 6 at chessboard distance 1. Use both the full-ring denominator and the valid ordered-pair denominator.
>
> (c) Compute this lesson's three moments of the grayscale channel.
>
> (d) Compute the centre LBP using the eight square neighbours. Start at the top left with weight 1, move clockwise and include ties. Give the ri code. Beyond the course: also give $U$ and the riu2 label.

## Solution

![Three counts on the same image. In the middle each blue cell gives its number of neighbours of value 6. On the right are the LBP bits.](figures/cv16k-exam-en.svg)

**(a)** Six zeros and three sixes give $H=(6/9,3/9)=(2/3,1/3)$.

**(b)** The three sixes are pairwise adjacent, including the diagonal pair. Each has two destinations of value 6, giving $3\cdot2=6$ ordered pairs. The full-ring denominator gives $6/(3\cdot8)=1/4$. The centres are at a corner, the middle and a side, giving $3+8+5=16$ valid destinations. Counting only in-image pairs gives $6/16=3/8$.

**(c)** The mean is $E=(6\cdot0+3\cdot6)/9=2$. There are six deviations of $-2$ and three of $4$. The two sums are

$$
\begin{aligned}
\sum_j\delta_j^2&=6\cdot4+3\cdot16=72,\\
\sum_j\delta_j^3&=6\cdot(-8)+3\cdot64=144.
\end{aligned}
$$

Divide by $9-1=8$ and take roots to obtain $\sigma=\sqrt{72/8}=3$ and $s=\sqrt[3]{144/8}=\sqrt[3]{18}\approx2.621$.

**(d)** The centre is 6. Only top right and right pass the threshold. From $b_0$ to $b_7$ we get $0,0,1,1,0,0,0,0$. The code is $2^2+2^3=12$. A single run of two ones gives $U=2$. Shifting cyclically so those bits sit at positions 0 and 1 gives the smallest number $1+2=3$, so ri is 3. The pattern is uniform with two ones, so the riu2 label is 2.

> [!warn] Common mistakes
> - Counting the whole square $D\le k$ or dropping the diagonals at $k=1$.
> - Counting unordered pairs in the numerator but ordered pairs in the denominator.
> - Averaging per-centre fractions when the question samples valid pairs uniformly.
> - Dividing the mean by $N-1$ or taking absolute values before cubing.
> - Not stating the bit convention. The same patch gives 211 or 203 depending on the weighting.
> - Putting $b_0$ at the left of a binary number when the question gives weight $2^p$, or omitting the closing transition in $U$.
> - Finding ri by shifting a few steps one way and stopping. All $P$ cyclic shifts must be tried.
> - Adding cells together and losing their locations before face matching.

# Five self-check questions

Work the questions on paper before opening the solutions.

1. An image has colour counts $(6,2)$ and another has $(3,1)$. Find their normalised histograms and intersection distance. Can you conclude that their layouts agree? How many bins does a joint RGB histogram with 4 levels per channel need?
2. The rows of a $3\times3$ image are ABA, BBB, ABA. For $k=1$, count B-to-B and B-to-A ordered pairs. Find the B autocorrelogram entry under both border conventions and the valid-pair A-to-B probability.
3. Channel R has values $[6,6,6,2]$ in image I and $[4,4,4,4]$ in T. Other channels match. Find both moment triples as defined in this lesson and the weighted distance with R weights $(2,1,3)$.
4. The rows of a square patch are $(5,2,5)$, $(2,5,2)$, $(5,2,5)$. Use the bit order and tie rule of the worked example above. Find the raw code and ri. Beyond the course: find $U$ and riu2. What happens if every value increases by 10?
5. Two cells give count histograms $(4,0)$ and $(2,2)$ for a query, $(3,1)$ and $(2,2)$ for a template. Write both concatenated vectors and compute symmetric chi-square with the factor $1/2$ and unit cell weights. What changes if each cell is normalised first?

> [!sol] Question 1
> Dividing by 8 and 4 gives the same $(3/4,1/4)$. Intersection is 1, distance 0. Pixels can be permuted freely so the layout is unknown. The joint histogram needs $4^3=64$ bins.

> [!sol] Question 2
> The middle centre has 4 B and 4 A neighbours. Each of the four side B centres has 3 B and 2 A. Hence $N_{BB}=4+4\cdot3=16$ and $N_{BA}=4+4\cdot2=12$. The full-ring denominator gives $16/40=2/5$. Valid pairs give $16/28=4/7$. Each corner A sees only B, so the A-to-B probability is $12/12=1$.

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
| Autocorrelogram | Diagonal. Full-ring denominator divides by $h_i8k$, valid pairs by the row sum |
| Colour moments | $E,\sigma,s$ per channel. The lecture divides by $N,N-1,N-1$. Stricker and Orengo divide by $N$ |
| Weighted distance | Sum absolute differences times the weight of each moment |
| Regions | Concatenate in spatial order. RGB gives 9 numbers per region |
| Relative distance | Each term is $\lvert a-b\rvert/(1+a+b)$, summed over colours and over $k$ |
| Discussions | A correlogram costs more, is more robust, and is still a global description |
| Colour spaces | Know the three statements on RGB, HSV, YCbCr. H is an angle on a circle |
| LBP | If $g_p\ge g_c$, add $2^p$. One code per centre |
| Bit order | Example 211 writes the first bit read at the left, example 241 gives the first bit read weight 1. Always state the convention |
| Patterns | 0 is a bright spot, 255 a dark spot or flat area, 15 an edge |
| ri | Smallest number over all ROR shifts. Edges 15, 30, 60, ... all map to 15 |
| Uniform, riu2 (outside the course) | $U\le2$ including wraparound. u2 has 59 bins, riu2 has $P+2$ bins |
| Face recognition | Compute the LBP image, build histograms (per cell, then concatenate), match stored images by chi-square |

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

- Swain and Ballard, [Color Indexing](https://doi.org/10.1007/BF00130487), International Journal of Computer Vision 7(1), 1991, histogram intersection for image retrieval.
- Huang, Kumar, Mitra, Zhu and Zabih, [Image Indexing Using Color Correlograms](https://www.cs.cornell.edu/~rdz/Papers/Huang-CVPR97.pdf), CVPR 1997, definitions of the correlogram and autocorrelogram and the $8k$ denominator.
- Stricker and Orengo, *Similarity of Color Images*, Proc. SPIE 2420, 1995, three colour moments per channel and the weighted distance. See also Noah Keen, [Color Moments](https://homepages.inf.ed.ac.uk/rbf/CVonline/LOCAL_COPIES/AV0405/KEEN/av_as2_nkeen.pdf) (2005), the source of the HSV example above.
- Ojala, Pietikäinen and Mäenpää, [Multiresolution Gray-Scale and Rotation Invariant Texture Classification with Local Binary Patterns](https://doi.org/10.1109/TPAMI.2002.1017623), IEEE TPAMI 24(7), 2002, circular sampling, uniform patterns and riu2.
- Ahonen, Hadid and Pietikäinen, [Face Description with Local Binary Patterns: Application to Face Recognition](https://doi.org/10.1109/TPAMI.2006.244), IEEE TPAMI 28(12), 2006, combining regional histograms.
- SciPy, [circmean](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.circmean.html), computing a circular mean.
