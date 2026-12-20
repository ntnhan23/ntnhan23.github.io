---
title: "CV 5: Similarity measures"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Similarity measures"
summary: "This lesson compares histograms with Minkowski distances, WMV, test statistics, divergences, intersection, quadratic form and EMD, then covers Mahalanobis for feature vectors and Hausdorff and Gromov-Hausdorff for shapes."
lang: "en"
translation: "cv/5-similarity-measures"
twin: "yes"
---

You give a shop's search engine a photo of a shirt and ask for the closest colour match. In image B, three dark pixels turn grey. In C, only two change, but they go all the way from dark to white. Counting changed pixels favours C. Taking the size of each change into account can favour B. This lesson goes from comparing histograms to comparing feature vectors and sets of contour points.

> [!key] What you need
> Read [0.1](/learn/cv/0-1-vectors-matrices-en) for vectors, matrices and dot products and [0.3](/learn/cv/0-3-probability-statistics-en) for mean, variance, covariance and probability. At level A you should be able to do the calculation by hand. At level B, understand and remember the result. At level C, read for the main idea.

> [!tip] Roadmap
> Start with Minkowski and WMV. Compare individual bins, compare running totals, then measure the cost of using the wrong distribution. The ground distance tells us what it costs to move a unit of mass between bins. Finish with Mahalanobis, Hausdorff and Gromov-Hausdorff. The two “Going deeper” sections after the memory card show how to compute EMD on a line from CDFs and how to use the square root of Jensen-Shannon divergence as a metric.

# Similarity, distance and metric

A **feature** is a number chosen to describe an image. Several such numbers make a **feature vector**. Here we group brightness into three **bins** with centres $x_i=0,1,2$ for dark, grey and white. A **histogram** counts pixels in each bin. Divide each count by the total pixel count to get a **normalized histogram**. Write $f(i;I)$ for the fraction of pixels in image $I$ that fall in bin $i$. This fraction is the bin's **mass**. If 5 of the 10 pixels in image A fall in the dark bin, its mass is $0.5$.

![Each image has 10 pixels. From A to B three pixels move one step. From A to C two move two steps.](figures/cv15a-histograms-en.svg)

| Image | Pixel counts | Normalized histogram |
|---|---|---|
| A | $(5,3,2)$ | $(0.5,0.3,0.2)$ |
| B | $(2,6,2)$ | $(0.2,0.6,0.2)$ |
| C | $(3,3,4)$ | $(0.3,0.3,0.4)$ |

Use the same bin boundaries for all three images. From here on $P=(p_i)$ and $Q=(q_i)$ denote normalized histograms unless counts are specified. We work through A versus B first, then compare with A versus C. A histogram loses pixel positions. Shuffling every pixel preserves the histogram, so the table alone cannot tell us exactly which pixels changed.

A larger **similarity** means a closer match. A smaller **dissimilarity** means a closer match. Many authors call dissimilarities distances. The term **metric** makes a stricter promise.

> [!def] Metric
> All four conditions must hold for every $X,Y,Z$ in the space under consideration.
> 1. Non-negativity. $d(X,Y)\ge 0$.
> 2. Identity of indiscernibles. $d(X,Y)=0\iff X=Y$.
> 3. Symmetry. $d(X,Y)=d(Y,X)$.
> 4. Triangle inequality. $d(X,Z)\le d(X,Y)+d(Y,Z)$.

On a line, going from 0 to 2 via 1 costs $1+1=2$. Square the distances and the direct route costs $4$, while the two legs cost only $2$. Squared Euclidean distance violates the triangle inequality. The objects being compared also matter. A metric on histograms can give zero for two distinct images.

## A map of the lesson

To find the closest match to A, first decide what matters. If we count pixels leaving the dark bin, C is closer to A. If we also care how far those pixels travel, we need the bin positions as well. The table shows what information each group of measures uses.

| Group | Measures | What is compared |
|---|---|---|
| Heuristic | Minkowski, WMV | Bin differences, or only the mean and standard deviation |
| Nonparametric test statistics | $\chi^2$, KS, CvM | Each bin against a shared reference, or the gap between two CDFs |
| Information-theory divergences | KL, Jeffrey | The coding cost of using the wrong distribution |
| Histogram matching | Histogram intersection, QF, EMD | Shared mass, similarities between bins or the cost of moving mass |
| Feature vectors and shapes | Mahalanobis, Hausdorff, Gromov-Hausdorff | Differences scaled by covariance, point positions or distances within each set |

A second split is worth remembering. A **bin-by-bin** measure compares bin $i$ of one image only with bin $i$ of the other. Minkowski, $\chi^2$, KL, Jeffrey and intersection are of this kind. A **cross-bin** measure lets bin $i$ interact with a different bin $j$. KS and CvM do it through the CDF, QF through a similarity matrix, EMD through a ground distance. Images A, B and C were chosen so that the two kinds disagree. The comparison table near the end collects every result.

# Minkowski distance (level A)

Subtract the vectors coordinate by coordinate. Simply adding the differences of normalized histograms always gives $1-1=0$. Absolute values prevent cancellation. To give larger errors more influence, raise each magnitude to the power $p$, add, then take the $p$th root to restore the original units.

$$
D_p(I,J)=\left(\sum_i |f(i;I)-f(i;J)|^p\right)^{1/p}
$$

This is a metric for $1\le p<\infty$. As $p$ grows, the largest term dominates. With largest gap $m$ across $n$ coordinates, we have $m\le D_p\le n^{1/p}m$. Both bounds tend to $m$, so $L_\infty$ takes exactly the largest gap and is also a metric.

![From the origin to (3,4), L₁ adds the legs, L₂ measures the straight path and L∞ counts steps allowing one-cell diagonal moves.](figures/cv15b-minkowski-en.svg)

> [!ex] By hand
> Subtract B from A to get $(0.3,-0.3,0)$.
> - $L_1$ (Manhattan, city block) $=0.3+0.3=0.6$.
> - $L_2$ (Euclidean) $=\sqrt{0.09+0.09}\approx0.4243$.
> - $L_\infty$ (Chebyshev) $=\max(0.3,0.3,0)=0.3$.
>
> For A and C the difference is $(0.2,0,-0.2)$. The three scores are $0.4$, $\sqrt{0.08}\approx0.2828$ and $0.2$. All three pick C. In $L_1$, mass leaving one bin reappears in another and gets counted twice.

> [!warn] Absolute values in Minkowski distance
> The subscript $p$ in $D_p(I,J)$ tells us which power to use. Take the absolute value before raising the difference to that power, giving $|a-b|^p$. For odd $p$, $(a-b)^p$ keeps the sign of the difference. For A and B the two terms from $0.3$ and $-0.3$ would cancel, giving a distance of 0 for distinct histograms. Squaring removes the sign in $L_2$, which makes this step easy to miss when writing the general formula.

# Weighted-Mean-Variance (WMV, level A)

If we only care about brightness and its spread, we can keep two numbers. For one feature $r$, such as brightness, take the mean and standard deviation of the **feature values**. The bar heights are weights. Treat each pixel in a bin as lying at its centre $x_i$.

$$
\mu_r(I)=\sum_i x_i p_i,\qquad
\sigma_r(I)=\sqrt{\sum_i x_i^2 p_i-\mu_r(I)^2}
$$

Suppose means vary widely across the image collection while standard deviations barely change. A change of $0.1$ in the second number then matters more. Estimate $\sigma(\mu_r)$ across image means and $\sigma(\sigma_r)$ across image standard deviations. Divide each gap by its typical spread, then add as in $L_1$.

$$
D^r(I,J)=
\frac{|\mu_r(I)-\mu_r(J)|}{\sigma(\mu_r)}
+\frac{|\sigma_r(I)-\sigma_r(J)|}{\sigma(\sigma_r)}
$$

The index $r$ numbers the features. With several features, such as three colour channels or many texture channels, compute $D^r$ for each $r$ and add them. Each feature now takes just two numbers, however many bins the histogram had. Once we store those two numbers for each image, we can search a collection without reading every bar again. If the pixel values are available, we can even compute the mean and standard deviation directly without choosing bins.

> [!warn] Variance in the name WMV
> Despite the word variance in WMV, the second quantity we compare is the standard deviation $\sigma_r$. If you have the variance $\sigma_r^2$, take the square root for each image before subtracting. Substituting $\sigma_r^2$ for $\sigma_r$ changes the score. Both denominators are standard deviations across the reference collection, so they are nonnegative and taking their absolute values changes nothing. Keep these scales fixed across pairs. If one is zero, omit that constant component or specify a positive scale before comparing.

> [!ex] By hand
> A has $\mu=0.3+2\cdot0.2=0.7$ and $\sigma^2=0.3+4\cdot0.2-0.7^2=0.61$.
> B has $\mu=0.6+2\cdot0.2=1$ and $\sigma^2=0.6+4\cdot0.2-1=0.4$.
> Take the two reference scales as $0.2$ and $0.1$. Then
>
> $$
> D^r(A,B)=\frac{0.3}{0.2}+
> \frac{\sqrt{0.61}-\sqrt{0.4}}{0.1}\approx2.9857.
> $$
>
> For C, $\mu=1.1$ and $\sigma^2=1.9-1.21=0.69$. Thus $D^r(A,C)=2+10(\sqrt{0.69}-\sqrt{0.61})\approx2.4964$.

![Two histograms on bins 0 to 3 share no occupied bin, yet both have mean 1.5 and variance 0.75.](figures/cv15c-moments-en.svg)

WMV is a metric on pairs $(\mu,\sigma)$ with fixed positive scales. On general histograms it can give zero to distinct inputs with identical summaries. The figure gives one example, which you will verify in question 2.

# Nonparametric test statistics (level A)

We want to use the whole histogram without assuming a Gaussian or any particular family of brightness distributions. That is the point of **nonparametric** here. We use the following quantities to rank images. Obtaining a test p-value would also require sample sizes and the assumptions of that test.

## Chi-square

A gap of $0.1$ is more striking in a sparsely occupied bin than a gap of $0.1$ in a bin holding most of the image. Use a shared reference for each bin, square the departure and divide by the reference. To give the images equal roles, use the mean of the two bar heights as the reference, $\hat f(i)=m_i=(p_i+q_i)/2$.

$$
D_{\chi^2}(P,Q)=\sum_{i:m_i>0}\frac{(p_i-m_i)^2}{m_i}
=\frac12\sum_{i:p_i+q_i>0}\frac{(p_i-q_i)^2}{p_i+q_i}
$$

Since $p_i-m_i=(p_i-q_i)/2$, the forms agree. The right side makes symmetry visible. A bin empty on both sides contributes zero.

> [!ex] By hand
> For A and B, $M=(0.35,0.45,0.2)$. The first two departures are $0.15$ and $-0.15$. The last bin agrees.
>
> $$
> D_{\chi^2}=\frac{0.0225}{0.35}+\frac{0.0225}{0.45}
> \approx0.06429+0.05=0.11429.
> $$

> [!warn] Different conventions
> Rubner et al. (2001) measure the departure of $P$ from $M$. Since $P$ and $Q$ lie equally far on either side of the midpoint, $(p_i-m_i)^2/m_i$ and $(q_i-m_i)^2/m_i$ agree in every bin with $m_i>0$. Adding both doubles the score. The Pearson chi-square divergence uses $Q$ itself as the reference, giving $\sum_i(p_i-q_i)^2/q_i$ when every $q_i>0$. Swapping images changes the denominator, so this form generally lacks symmetry. The midpoint form is symmetric but still violates the triangle inequality, as the comparison section will show.

## Kolmogorov-Smirnov (KS) and Cramér-von Mises (CvM)

Place a threshold just after bin $i$. The fraction at or below the threshold is the sum of the bars up to $i$. Doing this for every $i$ gives the **cumulative distribution function** (CDF), $F_P(i)=\sum_{j\le i}p_j$. The last entry is always 1. Write $g_i=F_P(i)-F_Q(i)$.

![The solid curve is the CDF of A. The gap to B is 0.3 for one interval. The gap to C is 0.2 over two intervals.](figures/cv15d-cdf-en.svg)

KS finds the threshold that separates the images most clearly. CvM also counts smaller gaps that persist across several thresholds by adding the squared gaps.

$$
D_{KS}=\max_i |g_i|,\qquad D_{CvM}=\sum_i g_i^2
$$

> [!ex] By hand
> $F_A=(0.5,0.8,1)$, $F_B=(0.2,0.8,1)$, $F_C=(0.3,0.6,1)$.
>
> A and B give $g=(0.3,0,0)$, so KS is $0.3$ and CvM is $0.3^2=0.09$.
> A and C give $g=(0.2,0.2,0)$, so KS is $0.2$ and CvM is $2\cdot0.2^2=0.08$.

KS is $L_\infty$ on CDFs. Consecutive differences recover every bin, so KS is a metric on histograms with a fixed order. This CvM is squared $L_2$ on CDFs and fails to be a metric, while $\sqrt{D_{CvM}}$ is a metric. Avoid imposing an arbitrary order on categories such as red, green and blue.

> [!warn] Different conventions
> When an image has several features, specify which one we are accumulating. Write $F^r(i;X)$ for the cumulative histogram of feature $r$ in image $X$. For images $X,Y$, the first formula computes KS and the second computes CvM for that same feature.
>
> $$
> D^r(X,Y)=\max_i|F^r(i;X)-F^r(i;Y)|
> $$
>
> $$
> D^r(X,Y)=\sum_i\left(F^r(i;X)-F^r(i;Y)\right)^2
> $$
>
> If $r$ is brightness and $P$ is the brightness histogram of $X$, then $F^r(i;X)=F_P(i)$. We take one scalar feature at a time so the bins have a clear order. [Rubner et al. (2001)](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf) use these two formulas. In the CvM sum each bin has weight 1.
>
> In the Cramér-von Mises two-sample test, Anderson (1962) uses $\int(F_P-F_Q)^2\,dH$ with a factor depending on the two sample sizes. Here $H$ is the pooled CDF, computed from both samples together. Where there are more observations, $H$ increases by more, so the same gap carries more weight. The two calculations can give different results.

# Information-theory divergences (level A)

## Kullback-Leibler divergence (KL)

Suppose pixels really land in bin $i$ with probability $p_i$, while a model predicts $q_i$. In ideal coding a rarer event needs a longer code. With base-2 logs the ideal length is $-\log_2 q_i$ bits. Using the true $P$ would take $-\log_2 p_i$. Subtract the lengths and average under the **true distribution** $P$ to get the extra cost. This is KL. We use natural logs $\ln$, so the unit is the **nat**.

$$
D_{KL}(P\Vert Q)=\sum_{i:p_i>0}p_i\ln\frac{p_i}{q_i}
$$

The order of the images tells us how to read the formula. With $p_i=f(i;X)$ and $q_i=f(i;Y)$, we use the model from image $Y$ to encode pixels from image $X$. That is why $p_i$ appears both in the numerator and as the weight of each term. Changing the log base scales every score by the same constant, since $\log_2 t=\ln t/\ln 2$. Divide the sum by $\ln 2$ to convert nats to bits. The ranking stays the same if we use one base for all pairs.

A bin with $p_i=0$ contributes zero even when $q_i=0$. If $p_i>0$ and $q_i=0$, KL is $+\infty$. The model declared a real event impossible. An individual term can be negative, but the sum is nonnegative. Indeed, $-\ln t\ge1-t$ for $t>0$, so each term with $p_i>0$ is at least $p_i-q_i$. Summing over those bins gives a lower bound of at least zero.

> [!ex] By hand in both directions
> The last bin has ratio 1 and $\ln 1=0$.
>
> $$
> \begin{aligned}
> D_{KL}(A\Vert B)&=0.5\ln(5/2)+0.3\ln(1/2)\\
> &\approx0.2502,\\
> D_{KL}(B\Vert A)&=0.2\ln(2/5)+0.6\ln 2\\
> &\approx0.2326.
> \end{aligned}
> $$
>
> Reversing the arguments changes the answer. KL lacks symmetry and therefore fails to be a metric.

## Jeffrey divergence (JD)

Swapping the two images can change KL. It even becomes infinite if a bin has positive mass in $P$ but none in $Q$. To give the images equal roles, compare each with a shared model. Reuse $M=(P+Q)/2$ from chi-square. Whenever either image has mass in a bin, $m_i>0$. Every positive numerator now has a positive denominator. Adding the two extra coding costs of using $M$ gives a finite, symmetric score.

$$
JD(P,Q)=D_{KL}(P\Vert M)+D_{KL}(Q\Vert M)
$$

Combine the two sums bin by bin. Both ratios in a bin have denominator $m_i$, and each term keeps the weight from its own image.

$$
JD(P,Q)=\sum_i\left(p_i\ln\frac{p_i}{m_i}+q_i\ln\frac{q_i}{m_i}\right)
$$

> [!ex] By hand
> Take $M=(0.35,0.45,0.2)$.
>
> $$
> \begin{aligned}
> D_{KL}(A\Vert M)&=0.5\ln(10/7)+0.3\ln(2/3)\\
> &\approx0.05670,\\
> D_{KL}(B\Vert M)&=0.2\ln(4/7)+0.6\ln(4/3)\\
> &\approx0.06069.
> \end{aligned}
> $$
>
> Adding before rounding gives $JD\approx0.11738$.

> [!warn] Different conventions
> [Rubner et al.](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf) call the sum of the two KL terms to $M$ the **Jeffrey divergence**. Averaging the terms gives the equally weighted Jensen-Shannon divergence, $JS=JD/2$. Thus $JD$ is **twice** $JS$.
>
> Frank Nielsen (2020) uses **Jeffreys divergence** for the sum of the two direct KL terms, $J(P,Q)=D_{KL}(P\Vert Q)+D_{KL}(Q\Vert P)$. For A and B, $J\approx0.48283$. If just one side has positive mass in a bin then $J$ is infinite, while $JD$ stays finite. Both are symmetric and both can violate the triangle inequality. To tell the formulas apart, check whether the denominator is $m_i$ or the mass in the other image's bin.

# Histogram intersection (level A)

A template shows just a shirt. A full-length photo also contains colours from the trousers and background. We want to know how much of the template the larger photo can cover. Each bin can match at most the height of the shorter bar. Adding the shared parts gives **histogram intersection**.

$$
S_\cap(P,Q)=\sum_i\min(p_i,q_i)
$$

![Keep the shared part of each pair of bars. The parts 0.2, 0.3 and 0.2 add to 0.7.](figures/cv15e-intersection-en.svg)

> [!ex] By hand
> $S_\cap(A,B)=0.2+0.3+0.2=0.7$. For A and C, $S_\cap=0.3+0.3+0.2=0.8$. This is a similarity, so **choose C**, the larger value.
>
> With raw image counts $H=(4,1,5)$ and template counts $K=(2,1,0)$, the overlap is $2+1+0=3$. Divide by the template total to get $3/3=1$. Reverse their roles and the score is only $3/10=0.3$. This is a partial match. All template colours are available in sufficient amounts, wherever they lie.

For raw counts, Swain and Ballard (1991) use the fraction of the template matched to find objects by colour. Let $H=(h_i)$ be the image histogram and $K=(k_i)$ the template histogram. The template must contain at least one pixel so its total is positive. Subtracting the matched fraction from 1 gives the fraction of the template still missing.

$$
d_\cap(H,K)=1-\frac{\sum_i\min(h_i,k_i)}{\sum_i k_i}
$$

The denominator is the total of the **second** histogram, the template. For the counts above, $d_\cap(H,K)=1-3/3=0$ because the image supplies enough pixels in every template bin. Swap the roles and $d_\cap(K,H)=1-3/10=0.7$. With unequal totals the formula can lose symmetry. This is useful when looking for a shirt in a full-length photo. Adding background pixels to the image cannot reduce the number of template pixels already matched. When both histograms are normalized the denominator is 1 and $d_\cap=1-S_\cap$.

Since $2\min(a,b)=a+b-|a-b|$, for two unit totals we have

$$
d_\cap=1-S_\cap=\tfrac12\|P-Q\|_1.
$$

This form is a metric. The similarity $S_\cap$ and the template-normalized form are not. For A and B, $1-0.7=0.3$ agrees with $0.6/2$.

> [!warn] Does intersection distinguish nearby bins from distant ones?
> A **ground distance** is the cost of moving one unit of mass between bin centres. For normalized histograms we can read $1-S_\cap$ as the cost of moving mass when staying put costs 0 and changing bins costs 1. The overlap stays put. All remaining mass must change bins, and the cost is independent of how far it travels. Moving from dark to grey costs as much as moving the same amount from dark to white. This is why comparing bars bin by bin suffices for intersection.

# Quadratic-form distance (QF, level A)

When a bin loses mass and its neighbour gains just as much, the image may simply have brightened a little. We want opposite changes in similar bins to partly cancel. Give each pair of bins a **similarity** $a_{ij}$. Collect these numbers in a similarity matrix $K$. The entry in row $i$, column $j$ tells us how similar bins $i$ and $j$ are.

Let $\delta=f_I-f_J$ be a column vector. Squared Euclidean distance is $\delta^\top\delta$. Insert $K$ to include cross terms $a_{ij}\delta_i\delta_j$. Take a square root to return to the units of the vector.

$$
D_{QF}=\sqrt{\delta^\top K\delta},\qquad
K=\begin{bmatrix}1&0.6&0\\0.6&1&0.6\\0&0.6&1\end{bmatrix}
$$

The choice of $K$ belongs to the designer. A common recipe is $a_{ij}=1-d_{ij}/d_{\max}$, where $d_{ij}$ is the distance between two bin centres and $d_{\max}$ is the largest such distance. Bins $0,1,2$ have $d_{\max}=2$, so the recipe gives $0.5$ to neighbours and $0$ to the two ends. This lesson takes $0.6$, treating dark and grey as slightly more alike.

![Neighbouring bins have similarity 0.6 and the two ends have similarity 0. QF gives a larger reduction for an adjacent move.](figures/cv15f-quadratic-en.svg)

> [!ex] By hand
> A and B give $\delta=(0.3,-0.3,0)^\top$. Multiplying row by row gives $K\delta=(0.12,-0.12,-0.18)^\top$. The dot product with $\delta$ is $0.036+0.036=0.072$. Thus $D_{QF}=\sqrt{0.072}\approx0.2683$.
>
> A and C give $\delta=(0.2,0,-0.2)^\top$ and $K\delta=\delta$. Thus $D_{QF}=\sqrt{0.08}\approx0.2828$. **B wins** for the first time. Choosing the identity matrix for $K$ recovers $L_2$.
>
> The outcome depends on $K$. Replace $0.6$ by $0.5$ and $K\delta=(0.15,-0.15,-0.15)^\top$, so $D_{QF}(A,B)=\sqrt{0.09}=0.3$, which exceeds $0.2828$. Then C wins again.

> [!warn] When the square root in QF is defined
> To take a real square root for every difference vector, we need the expression under the root to stay nonnegative. For symmetric $K$ this condition is called **positive semidefiniteness**, meaning $v^\top K v\ge0$ for every $v$. A correlation matrix has this property. Checking that the entries are nonnegative is insufficient. For instance, with rows $(1,2)$ and $(2,1)$, the vector $(1,-1)^\top$ gives $-2$ under the root.
>
> Strict positivity for every $v\ne0$ means positive definite. With such a fixed matrix, the rooted form is a metric because it equals $L_2$ after an invertible change of coordinates. The three eigenvalues of this $K$ are approximately $0.1515,1,1.8485$, all positive. A singular matrix may give zero for distinct vectors. The square root matters. Without it, $\delta^\top K\delta$ is the **squared** distance and violates the triangle inequality.

# Earth Mover's Distance (EMD, level A)

QF lets bins influence each other but never specifies how much mass goes where. Treat each column of $P$ as a pile of earth and each column of $Q$ as a hole to fill. Moving 3 units by 2 steps costs $3\cdot2=6$ units of **work**. For several shipments, multiply the amount moved by the distance travelled on each trip and add the products. EMD fills as much as possible at minimum total work, then reports work per unit moved.

## Linear program and four constraints

The sides can have different numbers of bins. A **signature** lists clusters by position and weight. Here $p_i,q_j$ are **positions**, while $w_{p_i},w_{q_j}$ are masses. Take $P=\{(p_i,w_{p_i})\}_{i=1}^m$ and $Q=\{(q_j,w_{q_j})\}_{j=1}^n$. Assume both total masses are positive.

The ground distance $d_{ij}=\operatorname{dist}(p_i,q_j)$ is known. The unknown $f_{ij}$ is the mass sent from $p_i$ to $q_j$. Collect these flows in matrix $F$, with sources in rows and destinations in columns. Each shipment costs $f_{ij}d_{ij}$, giving the objective

$$
\min_F W(F)=\min_F\sum_{i=1}^m\sum_{j=1}^n f_{ij}d_{ij}.
$$

1. **Non-negativity.** $f_{ij}\ge0$ for all $i,j$. Send only from $P$ to $Q$.
2. **Supply.** $\sum_{j=1}^n f_{ij}\le w_{p_i}$ for each $i$. Each row can ship only what it has.
3. **Demand.** $\sum_{i=1}^m f_{ij}\le w_{q_j}$ for each $j$. Each column can receive only up to capacity.
4. **Total flow.** Move the smaller of the two totals in full. Without this constraint, setting all $f_{ij}=0$ would achieve zero work.

$$
\sum_{i=1}^m\sum_{j=1}^n f_{ij}
=\min\left(\sum_{i=1}^m w_{p_i},\sum_{j=1}^n w_{q_j}\right)=T
$$

This is a **linear program** because the objective and the constraints are linear in the flows $f_{ij}$. Once an optimal flow $F^*$ is found, divide its work by the fixed total $T$.

$$
\operatorname{EMD}(P,Q)=
\frac{\sum_{i,j} f^*_{ij}d_{ij}}{\sum_{i,j} f^*_{ij}}
=\frac{W(F^*)}{T}
$$

> [!warn] Check the rows and columns of the flow matrix
> Draw $F$ with $m$ rows for the sources in $P$ and $n$ columns for the destinations in $Q$. Sum across row $i$ to see how much source $p_i$ sent and compare it with supply $w_{p_i}$. Sum down column $j$ to see how much destination $q_j$ received and compare it with demand $w_{q_j}$. In constraint 4 one total must run over the $m$ sources and the other over the $n$ destinations. When the totals differ, the side with the smaller total must use all its capacity.

## Solving a transport problem by hand

> [!ex] By hand
> On a line, $P=\{(0,3),(3,1)\}$ and $Q=\{(1,2),(4,2)\}$. The ground distance is $|p_i-q_j|$. The first row of the cost matrix gives the distances from 0 to 1 and from 0 to 4. Both totals equal 4, so all rows and columns must use their full capacity.
>
> $$
> D=\begin{bmatrix}1&4\\2&1\end{bmatrix},\qquad
> F=\begin{bmatrix}2&1\\0&1\end{bmatrix}
> $$

![Boxes show remaining quantities. Send 2 from 0 to 1, then 1 from 0 to 4 and 1 from 3 to 4. Work rises from 0 to 2 to 7.](figures/cv15g-transport-en.svg)

**Check the flow.** Row sums are $(3,1)$ and column sums are $(2,2)$. All entries are nonnegative and total flow is 4. Work equals $2\cdot1+1\cdot4+0\cdot2+1\cdot1=7$.

**Prove optimality.** Set $f_{11}=t$. The first row sum forces $f_{12}=3-t$. The first column gives $f_{21}=2-t$, leaving $f_{22}=t-1$. Nonnegativity requires $1\le t\le2$.

$$
W(t)=t+4(3-t)+2(2-t)+(t-1)=15-4t
$$

Work decreases as $t$ grows. Taking $t=2$ gives the displayed $F$, hence **EMD is $7/4=1.75$**. Choosing the cheapest shipment first gives no general optimality guarantee for an arbitrary cost matrix. Here we considered every feasible flow.

## Back to the three images

> [!ex] Histograms by hand
> Keep common mass in place at zero cost. From A to B send $0.3$ from 0 to 1. From A to C send $0.2$ from 0 to 2. Both have $T=1$.
>
> $$
> \operatorname{EMD}(A,B)=0.3,\qquad
> \operatorname{EMD}(A,C)=0.2\cdot2=0.4.
> $$
>
> All shipments stay put or move right, so work equals the increase in mean, $1-0.7$ and $1.1-0.7$. This is a lower bound since the sum of weighted travel distances is at least the magnitude of the net signed displacement. Both flows are therefore optimal.

With fixed equal positive mass and a metric ground distance, EMD is a metric on distributions. When totals differ, only the smaller total has to move in full. This partial match can give zero to different inputs. For example, $P=\{(0,1)\}$ and $Q=\{(0,1),(2,1)\}$ need only match one unit at 0. The hole at 2 stays empty, but $T=1$ has been met.

# Mahalanobis distance (level A)

In a collection of images, object widths may vary widely while heights stay nearly fixed. A 2-pixel change in height can be more unusual than a 2-pixel change in width. Euclidean distance gives them equal scores. We need to measure each change in units of its own standard deviation.

## From a z-score to several features

For one feature the z-score $z=(x-\mu)/\sigma$ retains the sign. Distance to the mean is $|z|$. For two features with zero covariance, divide each displacement by its standard deviation and take $L_2$. Let $S$ be the covariance matrix with variances $\sigma_{xx},\sigma_{yy}$ on the diagonal. Write $\Delta x=x_2-x_1$ and $\Delta y=y_2-y_1$.

$$
D_M=\sqrt{\frac{(\Delta x)^2}{\sigma_{xx}}+
          \frac{(\Delta y)^2}{\sigma_{yy}}}
$$

> [!ex] Diagonal covariance by hand
> Take mean $(0,0)$ and $S=\operatorname{diag}(4,1)$. The standard deviations are 2 and 1. Point $(2,0)$ is $2/2=1$ from the mean, while $(0,2)$ is $2/1=2$ away. Both Euclidean distances are 2. The same 2 pixels span one standard deviation in width and two in height. That makes the second point farther from the mean in Mahalanobis distance.

## When features move together

If wider objects also tend to be taller, the point cloud tilts along a diagonal. Rotate the axes to the eigenvectors of $S$. In these coordinates the covariance matrix is diagonal and its eigenvalues are the variances along those axes. Divide each new coordinate by the square root of its eigenvalue and take $L_2$. Back in the original coordinates, with column vector $\Delta=u-v$, this gives

$$
D_M(u,v)=\sqrt{\Delta^\top S^{-1}\Delta}.
$$

This is QF with $K=S^{-1}$. For a fixed positive definite $S$ it is a metric between vectors. Setting $v=\mu$ gives the magnitude of a **multivariate z-score**, the distance from the centre after accounting for scale and correlation.

![Both ellipses mark Mahalanobis distance 1. On the right, increasing both features together is less unusual than changing them in opposite directions.](figures/cv15h-mahalanobis-en.svg)

> [!ex] Positive covariance by hand
> Keep the mean at the origin and take
>
> $$
> S=\begin{bmatrix}2&1\\1&2\end{bmatrix},\qquad
> S^{-1}=\frac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}.
> $$
>
> For $\Delta=(1,1)^\top$, $S^{-1}\Delta=(1,1)^\top/3$, so $D_M=\sqrt{2/3}\approx0.8165$. For $\Delta=(1,-1)^\top$, $S^{-1}\Delta=\Delta$, so $D_M=\sqrt2\approx1.4142$. Both Euclidean distances equal $\sqrt2$.

## Histograms and singular covariance

The bins sum to 1, so the first two determine the last. This sum has zero variance, making the full three-bin covariance matrix singular. Here we retain the first two bins and assume a reference collection gives $S=\operatorname{diag}(0.01,0.04)$. We do not estimate $S$ from the three images being compared.

> [!ex] By hand
> A minus B reduces to $(0.3,-0.3)$. Dividing by $(0.1,0.2)$ gives $(3,-1.5)$, so $D_M=\sqrt{9+2.25}\approx3.3541$. A minus C reduces to $(0.2,0)$, so $D_M=2$.

> [!warn] Standard deviation and outliers
> Divide the displacement by the standard deviation before squaring, giving $\Delta x/\sqrt{\sigma_{xx}}$. Squaring this ratio puts the variance $\sigma_{xx}$ in the denominator. Dropping the off-diagonal entries is exact only when they vanish.
>
> A displacement requires a meaningful difference between values. Measurements on an interval scale meet this requirement. For instance, assigning codes 1, 2 and 3 to shirt styles does not make style 2 more similar to style 1 than style 3 is.
>
> For multivariate Gaussian $X$ with known population mean and invertible population covariance $S$, it is **$D_M^2(X,\mu)$** that follows $\chi^2_k$ for $k$ features. Use the upper tail. For example, $k=2$ and $D_M^2=14$ give $P(\chi^2_2\ge14)=e^{-7}\approx0.000912$. A threshold of $0.001$ flags this point as an outlier because $0.000912<0.001$. The cutoff depends on the application. The same rule does not automatically apply to non-Gaussian data or parameters estimated from the sample being tested.

# Hausdorff distance (level A)

Two contours can have different numbers of points, with no agreed starting pair. Place both in the same coordinates. For each point in $X$, find its nearest point in $Y$. Suppose **every** point of $X$ must have a neighbour in $Y$ within distance $r$. Then $r$ must be at least the largest of those nearest distances.

For two nonempty finite sets and a point metric $d$, that radius is the **directed Hausdorff distance**. Repeat in reverse and take the larger value to get the Hausdorff distance.

$$
h(X,Y)=\max_{x\in X}\min_{y\in Y}d(x,y)
$$

$$
d_H(X,Y)=\max\{h(X,Y),h(Y,X)\}
$$

![Both sets lie on one axis, separated into rows for clarity. Measure horizontal gaps only. X to Y needs radius 3, the reverse needs 1.](figures/cv15i-hausdorff-en.svg)

> [!ex] By hand
> Take $X=\{0,2,6\}$ and $Y=\{0,3\}$ on a line. From 2 the distances to the two points of $Y$ are 2 and 1, so keep 1. Repeating for every point gives minima $(0,1,3)$ and $h(X,Y)=3$. In reverse they are $(0,1)$, so $h(Y,X)=1$. Thus $d_H=3$.
>
> Remove just the point 6 and both directions become 1. Taking a maximum lets one outlier dominate the result.

The directed form lacks symmetry. The two-way form is a metric on nonempty compact subsets of a common metric space, including all nonempty finite sets. To see the triangle inequality, go from a point of $X$ to a nearest point in $Y$, then from there to a nearest point in $Z$. The two legs total at most $d_H(X,Y)+d_H(Y,Z)$. Repeat in reverse.

# Gromov-Hausdorff distance (level C)

The pairs $\{0,2\}$ and $\{10,12\}$ have $d_H=10$, although each consists of two points separated by 2. To compare shape independently of position, retain the distances **within** each set. A set equipped with a metric is a **metric space**. On a surface one can use shortest path lengths along the surface.

An **isometric embedding** $\phi$ places $X$ in a space $Z$ while preserving every distance, so $d_Z(\phi(x),\phi(x'))=d_X(x,x')$. Embed both $X$ and $Y$ in the same $Z$ this way and measure Hausdorff distance. Allow both $Z$ and the embeddings to vary and take the infimum, the greatest lower bound of the achievable values.

$$
d_{GH}(X,Y)=\inf_{Z,\phi,\psi}d_H^Z(\phi(X),\psi(Y))
$$

This is a metric on **isometry classes** of nonempty compact metric spaces. Two spaces count as the same if a one-to-one matching covering both preserves all distances. Thus the two pairs of separation 2 above have $d_{GH}=0$.

![The two pairs have internal distances 2 and 4. Aligning their centres leaves a gap of 1 at either end. Only horizontal positions count.](figures/cv15j-gromov-en.svg)

> [!ex] By hand
> With $X=\{0,2\}$ and $Y=\{0,4\}$, $d_H=2$. Placing $Y$ at $\{-1,3\}$ gives $d_H=1$, hence $d_{GH}\le1$.
>
> Could another $Z$ improve it? If Hausdorff distance is $r$, each end of the longer pair lies within $r$ of some point of the shorter one. Going via those points gives $4\le r+2+r$, so $r\ge1$. Therefore $d_{GH}=1$.

## Distortion and sampling

Finding a suitable space $Z$ and two isometric embeddings can be difficult. We can compare the internal distances of the two shapes directly without constructing $Z$. Choose maps $\varphi:X\to Y$ and $\psi:Y\to X$. This time the maps may change distances. We measure the **distortion** of each map by the largest error it introduces. We also need to check that the two ways of pairing points agree with each other. That is the role of the third quantity below.

$$
\operatorname{dis}\varphi=\sup_{x,x'}|d_X(x,x')-d_Y(\varphi(x),\varphi(x'))|
$$

$$
\operatorname{dis}\psi=\sup_{y,y'}|d_Y(y,y')-d_X(\psi(y),\psi(y'))|
$$

$$
\operatorname{dis}(\varphi,\psi)=\sup_{x,y}|d_X(x,\psi(y))-d_Y(y,\varphi(x))|
$$

Here $\sup$ is the least upper bound, just a maximum for finite sets. $\operatorname{dis}\varphi$ compares the distance between two points in $X$ with the distance between their images in $Y$. If the largest error is zero, $\varphi$ is an isometric embedding. $\operatorname{dis}\psi$ checks the reverse direction. The third quantity compares two distances when we pick one point from each set. For instance, setting $y=\varphi(x)$ makes $d_Y(y,\varphi(x))=0$. The expression inside the supremum reduces to $d_X(x,\psi(\varphi(x)))$, the error after a round trip. For each pair of maps take the largest of the three errors. Taking the infimum over all pairs and dividing by two gives the same distance as the embedding definition.

$$
d_{GH}(X,Y)=\tfrac12\inf_{\varphi,\psi}\max\{\operatorname{dis}\varphi,
\operatorname{dis}\psi,\operatorname{dis}(\varphi,\psi)\}.
$$

> [!ex] By hand
> Take $X=\{0,2\}$ and $Y=\{0,4\}$ again. Match left to left and right to right, so $\varphi(0)=0$, $\varphi(2)=4$, $\psi(0)=0$, $\psi(4)=2$. Then $\operatorname{dis}\varphi=|2-4|=2$ and $\operatorname{dis}\psi=|4-2|=2$. For $x=0,y=4$ the third term is $|d_X(0,2)-d_Y(4,0)|=2$, and no other pair gives more. The maximum is 2 and half of it is 1, matching the value found with embeddings.

> [!warn] Why divide by two?
> In the embedding definition, both maps go into $Z$. In the distortion formula they go from one set to the other. Consider two pairs of points in $Z$. If corresponding points lie at most $r$ apart, the triangle inequality allows the distances measured inside the two pairs to differ by as much as $r+r=2r$. The preceding calculation attains this bound. Each endpoint is off by 1 while the lengths differ by 2. The factor $\tfrac12$ in the formula of Burago, Burago and Ivanov puts distortion on the same scale as Hausdorff distance in $Z$.
>
> We can also estimate $d_{GH}$ using a single map. If $d_{GH}(X,Y)\le\varepsilon$, there is a map from $X$ to $Y$ with distortion at most $2\varepsilon$ such that every point in $Y$ lies within $2\varepsilon$ of a point in the image of the map. Conversely, finding a map that meets both conditions with error $\varepsilon$ gives $d_{GH}\le2\varepsilon$. We need to check both how well the map preserves distances and how closely its image covers $Y$.
>
> For finite sets, each point of $X$ can map to any point of $Y$, and each point of $Y$ can map back to any point of $X$. Each extra point multiplies the number of possibilities. For large sets we usually estimate the distance by looking for a pair of maps with small distortion instead of trying every pair.

To reduce the number of points to compare, replace the surface by a sample. To bound the error, find the nearest sample to each point on the surface and take the largest of those distances. Let $X^r\subset X$ be an **$r$-covering**: every point of $X$ lies within $r$ of $X^r$, and $X^r$ inherits the metric of $X$. Taking $Z=X$ gives $d_{GH}(X,X^r)\le d_H^X(X,X^r)\le r$. The triangle inequality of $d_{GH}$, applied both ways, gives

$$
|d_{GH}(Y,X)-d_{GH}(Y,X^r)|\le r.
$$

A denser sample means a smaller $r$ and a result on the samples closer to the true one.

# Comparing the same three images (level B)

Each row uses A as the query. Compare **across** a row since units and scales change between rows. Only the intersection similarity favours larger values. Keep the scales, matrices and ground distance used above.

| Measure | A, B | A, C | Pick |
|---|---|---|---|
| $L_1$ | 0.6 | 0.4 | C |
| $L_2$ | 0.4243 | 0.2828 | C |
| $L_\infty$ | 0.3 | 0.2 | C |
| WMV | 2.9857 | 2.4964 | C |
| $\chi^2$ | 0.1143 | 0.0583 | C |
| KS | 0.3 | 0.2 | C |
| CvM | 0.09 | 0.08 | C |
| KL | 0.2502 | 0.1168 | C |
| Jeffrey (Rubner) | 0.1174 | 0.0592 | C |
| Jeffreys | 0.4828 | 0.2408 | C |
| $S_\cap$ | 0.7 | 0.8 | C |
| QF | 0.2683 | 0.2828 | B |
| EMD | 0.3 | 0.4 | B |
| Mahalanobis | 3.3541 | 2 | C |
| Hausdorff on support | 0 | 0 | Tie |
| Gromov-Hausdorff on support | 0 | 0 | Tie |

The **support** is the set of bin centres with positive mass. All three supports are $\{0,1,2\}$. The last two rows show what is lost by discarding bar heights. Every bin-by-bin measure picks C, because less mass changes bins from A to C. QF and EMD know that dark is closer to grey than to white, so they pick B. KS and CvM sit in between. They look at CDFs and so know the bin order, but KS keeps only the largest gap, and CvM gives two nearly equal scores.

To measure how much mass must change bins, use $1-S_\cap$. To charge twice as much for a dark-to-white move as for dark-to-grey, use EMD with the line distance.

## Symmetry alone is insufficient for a metric

Travel from A via $M=(0.35,0.45,0.2)$ to B. For a metric, the direct cost cannot exceed the sum of the two legs. Substitute $(A,M)$ and $(M,B)$ into the **same** formula, recomputing the midpoint histogram for each pair when needed.

| Measure | $D(A,B)$ | $D(A,M)$ | $D(M,B)$ |
|---|---|---|---|
| $\chi^2$ | 0.11429 | 0.02824 | 0.03117 |
| CvM | 0.09000 | 0.02250 | 0.02250 |
| Jeffrey (Rubner) | 0.11738 | 0.02841 | 0.03147 |
| Jeffreys | 0.48283 | 0.11432 | 0.12709 |

All four fail. CvM makes the reason easiest to see. The CDF gap of $0.3$ splits into two gaps of $0.15$, and $0.3^2>2\cdot0.15^2$.

# A full worked problem

> [!ex] Problem
> Two normalized histograms on bins $0,1,2$ are $P=(0.4,0.1,0.5)$ and $Q=(0.1,0.6,0.3)$.
>
> (a) Compute $L_1$, $L_2$, $L_\infty$ and histogram intersection. Check the relation between two of the scores.
>
> (b) Compute the symmetric chi-square score $D_{\chi^2}$ with the factor $1/2$, KS and the unweighted CvM score.
>
> (c) Using $d_{ij}=|i-j|$, give an optimal transport matrix from $P$ to $Q$. Compute EMD and justify optimality.
>
> (d) Which of KS and the stated CvM score is a metric? Explain.

## Solution

**(a)** Subtract bin by bin to get $\delta=(0.3,-0.5,0.2)$. Thus $L_1=0.3+0.5+0.2=1$, $L_\infty=0.5$ and $L_2=\sqrt{0.09+0.25+0.04}=\sqrt{0.38}\approx0.6164$.

The shared mass is $S_\cap=0.1+0.1+0.3=0.5$. Check that $1-S_\cap=0.5=L_1/2$.

**(b)** The midpoint histogram is $M=(0.25,0.35,0.4)$. Subtract to get $P-M=(0.15,-0.25,0.1)$.

$$
D_{\chi^2}=\frac{0.0225}{0.25}+\frac{0.0625}{0.35}
+\frac{0.01}{0.4}\approx0.29357
$$

The cumulative sums are $F_P=(0.4,0.5,1)$ and $F_Q=(0.1,0.7,1)$. Their difference is $(0.3,-0.2,0)$. KS takes the largest absolute value, $0.3$. CvM is $0.09+0.04=0.13$.

![Keep the overlap in all three bins. Move 0.3 from the left and 0.2 from the right to fill the middle deficit of 0.5.](figures/cv15k-exam-en.svg)

**(c)** Put the common mass on the diagonal of $F$. Row 0 has $0.3$ left and row 2 has $0.2$. Send both to column 1.

$$
F=\begin{bmatrix}
0.1&0.3&0\\
0&0.1&0\\
0&0.2&0.3
\end{bmatrix}
$$

Entries are nonnegative, row sums are $P$, column sums are $Q$ and total flow is 1. The middle bin must receive at least $0.5$ from elsewhere at a cost of at least 1 per unit. The flow achieves the lower bound $0.3+0.2=0.5$, so EMD is $0.5/1=0.5$.

**(d)** KS is a metric because it takes $L_\infty$ on CDFs and each CDF uniquely determines its histogram. CvM is squared $L_2$ on CDFs, violating the triangle inequality through the midpoint of any two distinct histograms.

> [!warn] Common mistakes
> - Feeding individual bar heights into KS before taking cumulative sums.
> - Reversing KL, skipping a bin with $p_i>0,q_i=0$ or changing log base midway.
> - Choosing the smallest intersection or dropping the factor $1/2$ in chi-square.
> - Using the image total in the denominator of $d_\cap$ instead of the total of template $K$.
> - Counting only mass that changes bins in the EMD denominator. Stationary mass is still flow.
> - Multiplying by $S$ in place of $S^{-1}$ or forgetting the root in Mahalanobis.
> - Taking the farthest pair for Hausdorff. Find nearest neighbours first and check both directions.

# Five self-check questions

Work on paper before opening the solutions.

1. On bins $0,1,2$, let $P=(0.5,0.5,0)$ and $Q=(0.5,0,0.5)$. Find $L_1$, intersection, the symmetric chi-square score $D_{\chi^2}$ with the factor $1/2$, KS and CvM. Compute QF using the matrix $K$ from this lesson.
2. On bins $0,1,2,3$, compare $P=(1,0,3,0)/4$ and $Q=(0,3,0,1)/4$. Find both means, variances and WMV for any fixed positive scales. What does this show about WMV?
3. Let $P=(1,0,0)$ and $Q=(0.5,0.5,0)$. Using natural logs, compute both directions of KL, Jeffreys divergence and Rubner's JD. Why do the last two behave differently?
4. On a line, $P=\{(0,1),(4,3)\}$ and $Q=\{(1,2),(3,1)\}$ list positions and masses. Use absolute distance. Give an optimal flow, check all four constraints and compute EMD. Where is mass left over?
5. For $S=\operatorname{diag}(4,1)$, find the Mahalanobis distance between $(0,0)$ and $(2,2)$. Separately, on the real line, find both directed Hausdorff distances and the symmetric distance for $X=\{0,1,5\}$ and $Y=\{1,2\}$.

> [!sol] Question 1
> $\delta=(0,0.5,-0.5)$, $L_1=1$, $S_\cap=0.5$.
>
> $M=(0.5,0.25,0.25)$, so the last two bins each contribute $0.25^2/0.25=0.25$. Chi-square totals $0.5$.
>
> The CDFs are $(0.5,1,1)$ and $(0.5,0.5,1)$, giving KS $0.5$ and CvM $0.25$.
>
> Treating $\delta$ as a column gives $K\delta=(0.3,0.2,-0.2)^\top$. The dot product is $0.1+0.1=0.2$, so QF is $\sqrt{0.2}\approx0.4472$.

> [!sol] Question 2
> The mean of $P$ is $6/4=1.5$ and that of $Q$ is $(3+3)/4=1.5$. For $P$, $E[x^2]=12/4=3$. For $Q$, $E[x^2]=(3+9)/4=3$. Both have variance $3-1.5^2=0.75$, hence identical standard deviations.
>
> Both numerators vanish and WMV is zero despite $P\ne Q$. This disproves the metric property on general histograms.

> [!sol] Question 3
> $D_{KL}(P\Vert Q)=\ln 2\approx0.6931$. In reverse, $q_1=0.5$ and $p_1=0$, so $D_{KL}(Q\Vert P)=+\infty$ and $J=+\infty$.
>
> $M=(0.75,0.25,0)$. The two KL terms to $M$ are $\ln(4/3)$ and $0.5\ln(2/3)+0.5\ln 2$. They sum to $JD=1.5\ln(4/3)\approx0.4315$. Every occupied bin has a positive denominator in JD. The last bin contributes zero.

> [!sol] Question 4
> $D=\begin{bmatrix}1&3\\3&1\end{bmatrix}$, $F=\begin{bmatrix}1&0\\1&1\end{bmatrix}$.
>
> No entry is negative. Row totals $(1,2)$ fit supply $(1,3)$. Column totals $(2,1)$ fill demand exactly. Total flow is $3=\min(4,3)$. One unit remains at position 4.
>
> The hole at 1 needs 2 and the source at 0 has only 1, so at least one unit must travel from 4 to 1 at cost 3. Each of the other two costs at least 1. The plan attains the lower bound $3+1+1=5$, so EMD is $5/3\approx1.6667$.

> [!sol] Question 5
> Dividing by the standard deviations gives $(2/2,2/1)=(1,2)$. Thus $D_M=\sqrt5\approx2.2361$.
>
> From $X$ to $Y$, the minima are $(1,0,3)$, so $h(X,Y)=3$. From $Y$ to $X$, the minima are $(0,1)$, so $h(Y,X)=1$. Thus $d_H=\max(3,1)=3$.

# Memory card

| Concept | Remember |
|---|---|
| Metric | Nonnegative, zero exactly for identical objects, symmetric, triangle inequality |
| Minkowski | $L_1$ sums magnitudes, $L_2$ takes the root of the sum of squares, $L_\infty$ takes the maximum. Metric for $p\ge1$ |
| WMV | Weighted $L_1$ on mean and standard deviation, loses histogram information |
| Chi-square | $\tfrac12\sum_i(p_i-q_i)^2/(p_i+q_i)$, skip jointly empty bins, fails triangle inequality |
| KS | $L_\infty$ on CDFs, a metric |
| CvM | Squared $L_2$ on CDFs, its root is a metric |
| KL | $\sum_i p_i\ln(p_i/q_i)$, directed, possibly infinite |
| Jeffrey (Rubner) | Sum two KL terms to the midpoint, equals $2JS$, fails triangle inequality |
| Jeffreys | Add forward and reverse KL, fails triangle inequality |
| Intersection | Sum minima, larger means closer. For template $K$, $d_\cap=1-\sum_i\min(h_i,k_i)/\sum_i k_i$. With unit totals $1-S_\cap=L_1/2$ is a metric |
| Bin-by-bin, cross-bin | Bin-by-bin compares equal bins only. Cross-bin (KS, CvM, QF, EMD) uses relations between bins |
| QF | $\sqrt{\delta^\top K\delta}$, metric for fixed symmetric positive definite $K$ |
| EMD | Minimum work over total flow. Metric for equal fixed positive mass with a metric ground distance |
| Flow | Nonnegative, respect supply and demand, ship the smaller total |
| Mahalanobis | QF with $S^{-1}$, metric for fixed positive definite $S$. To the mean it gives multivariate z-score magnitude |
| Hausdorff | Min then max, both directions. Metric on nonempty compact sets |
| Gromov-Hausdorff | Infimum of Hausdorff over isometric embeddings, metric on isometry classes of nonempty compact spaces. The factor $\tfrac12$ in the distortion formula accounts for errors at both endpoints |

# Going deeper: computing EMD on a line from CDFs

Take two unit histograms on centres $x_0<\ldots<x_{n-1}$, using absolute difference for ground distance. Draw a cut between $x_i$ and $x_{i+1}$. On the left, supply is $F_P(i)$ and demand is $F_Q(i)$. A surplus of $0.2$ forces at least $0.2$ across the cut to the right. A deficit forces movement to the left.

Match the leftmost remaining source to the leftmost unfilled destination. Transfer the smaller remaining amount and advance whichever side runs out. This ordered matching never sends mass both ways across a cut. It attains the lower bound at **every** cut. Multiply each crossing amount by its interval width and add to get the 1-Wasserstein distance, which is EMD here.

$$
\operatorname{EMD}(P,Q)=
\sum_{i=0}^{n-2}|F_P(i)-F_Q(i)|(x_{i+1}-x_i)
$$

> [!ex] Revisit the worked problem
> The CDF differences are $(0.3,-0.2,0)$. Two unit intervals give $0.3+0.2=0.5$. Keep the heights but change the centres to $(0,1,4)$ and EMD becomes $0.3\cdot1+0.2\cdot3=0.9$. KS and this lesson's CvM stay at $0.3$ and $0.13$ because the order is unchanged.

# Going deeper: the square root of Jensen-Shannon divergence

Two distributions may share no occupied bin. We would still like a finite metric based on coding. With $M=(P+Q)/2$, we always have $m_i\ge p_i/2$ and $m_i\ge q_i/2$. Every positive numerator in JD therefore gives a ratio at most 2. Each KL to $M$ is at most $\ln2$, so $0\le JS\le\ln2$.

A deeper result is that $\sqrt{JS}$ satisfies the triangle inequality and is a metric. Endres and Schindelin proved this in 2003. Boundedness alone does not prove this. Taking a square root is no general recipe for turning a divergence into a metric.

> [!ex] By hand
> For $P=(1,0,0)$ and $Q=(0,0,1)$, both direct KL values are infinite. But $M=(0.5,0,0.5)$, so both KL terms to $M$ equal $\ln2$. Hence $JS=\ln2$ and $\sqrt{JS}\approx0.8326$. For A and B, $\sqrt{JD/2}\approx0.2423$.

# Further reading

- Rubner et al., [Empirical Evaluation of Dissimilarity Measures for Color and Texture](https://www.cs.cmu.edu/~efros/courses/LBMV07/Papers/rubner-jcviu-01.pdf) (2001), for WMV, KS, CvM, chi-square, KL, JD and QF. The authors compare how these measures rank images by colour and texture.
- Swain and Ballard, Color Indexing, International Journal of Computer Vision (1991), the origin of histogram intersection.
- Rubner, Tomasi and Guibas, [The Earth Mover’s Distance as a Metric for Image Retrieval](https://graphics.stanford.edu/courses/cs164-09-spring/Handouts/rubnerIjcv00.pdf) (2000), sections 2 through 4 on histograms, signatures and transport.
- Chazal et al., [Gromov-Hausdorff Stable Signatures for Shapes using Persistence](https://geometrica.saclay.inria.fr/team/Fred.Chazal/papers/ccgmo-ghsss-09/ccgmo-ghsss-09.pdf) (2009), section 2 on Hausdorff and Gromov-Hausdorff.
- SciPy, [wasserstein_distance](https://docs.scipy.org/doc/scipy/reference/generated/scipy.stats.wasserstein_distance.html), the link between transport and CDFs on a line.
- Frank Nielsen, [On a Generalization of the Jensen-Shannon Divergence and the Jensen-Shannon Centroid](https://www.mdpi.com/1099-4300/22/2/221) (2020), distinguishing Jeffreys from Jensen-Shannon.
- Endres and Schindelin, A New Metric for Probability Distributions, IEEE Transactions on Information Theory (2003), proving that the root of the Jensen-Shannon divergence is a metric.
- Burago, Burago and Ivanov, A Course in Metric Geometry (2001), chapter 7 on the Gromov-Hausdorff distance and the distortion form with the factor 1/2.
- Bronstein, Bronstein and Kimmel, Numerical Geometry of Non-Rigid Shapes (2008), on the Gromov-Hausdorff distance between surfaces.
