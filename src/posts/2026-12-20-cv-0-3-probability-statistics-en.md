---
title: "CV 0.3: Probability and statistics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Histograms as distributions, mean, variance, the Gaussian, covariance, Mahalanobis distance, Bayes rule, comparing histograms, RANSAC and the Kalman filter, with hand-worked examples."
lang: "en"
translation: "2026-12-20-cv-0-3-probability-statistics"
twin: "yes"
---

Real images are always noisy, detectors are sometimes wrong, and a tracked object never moves in a perfect straight line. Probability is the language for "how sure are we", and statistics is how we squeeze a pile of numbers into a few useful ones. This lesson collects exactly the parts a Computer Vision course needs, from colour histograms to RANSAC and the Kalman filter.

# Where this shows up in the exam

| Concept | Where the slides use it | Level |
|---|---|---|
| Histogram, normalized histogram | Week 6 global features (colour histogram, correlogram) | A |
| Mean, variance, standard deviation, skewness | Week 6 (colour moments) | A |
| Gaussian distribution, Gaussian kernel | Week 2 (Gaussian smoothing, LoG), Week 3 (blobs), Week 5 (SIFT uses DoG) | A |
| Comparing two histograms: L1, intersection, chi-square, KL | Week 6 similarity measurement | A |
| Covariance matrix, Mahalanobis distance | Week 6 similarity measurement, Object Tracking (DeepSORT) | B |
| Conditional probability, Bayes rule | Week 7-8 (particle filter, Kalman), correlogram | B |
| How many RANSAC iterations | Week 7-8 (homography with RANSAC) | A |
| 1D Kalman filter | Week 7-8, Object Tracking (SORT) | A |
| Particle filter: weights, resampling | Week 7-8 | B |

Level A means you must compute it by hand, B means understand it and remember the formula, C means skim.

# Random variables and distributions

A **random variable** is a number we do not know for sure before measuring it, such as the brightness of a randomly chosen pixel. A **probability distribution** tells us how often each value turns up.

- **Discrete**: takes separate values only, like grey levels 0 to 255. The distribution is a table $P(X = k)$, the **probability mass function** (PMF). Every $P(X = k)$ lies in $[0, 1]$ and they add up to 1.
- **Continuous**: takes any real value, like an object's coordinate. The distribution is a **probability density function** (PDF) $p(x)$. The probability of landing in $[a, b]$ is the area under $p(x)$ from $a$ to $b$, and the total area is 1. The value $p(x)$ itself can exceed 1; it is not a probability.

> [!key] A histogram is a distribution
> Count the pixels at each grey level and divide by the total number of pixels: that is the **normalized histogram**. It is exactly the PMF of the random variable "brightness of a pixel picked at random".

![A 4×4 image and its histogram](figures/cv03-histogram.svg)

## By hand: the histogram of a 4×4 image

The image above has 16 pixels with grey levels 0, 1, 2, 3. Counting: level 0 has 2 pixels, level 1 has 6, level 2 has 6, level 3 has 2.

| Grey level $k$ | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| Pixels | 2 | 6 | 6 | 2 |
| $P(X = k)$ | 0.125 | 0.375 | 0.375 | 0.125 |

Check: $0.125 + 0.375 + 0.375 + 0.125 = 1$.

> [!warn] Why normalize
> A 100×100 and a 1000×1000 picture of the same scene have counts 100 times apart. Only after dividing by the pixel count can the two histograms be compared. Measures such as histogram intersection below assume normalized histograms.

A colour histogram ignores where pixels are, so rotating or moving the object barely changes it. That is a strength when searching for similar images and also a weakness: two images with completely different layouts can share a histogram. The **colour correlogram** fixes this by also asking about positions (see the Bayes part below).

# Mean, variance, standard deviation

Three numbers summarise a distribution:

$$
\mu = \frac{1}{N}\sum_{j=1}^{N} p_j, \qquad \sigma^2 = \frac{1}{N}\sum_{j=1}^{N} (p_j - \mu)^2, \qquad \sigma = \sqrt{\sigma^2}
$$

- **Mean** $\mu$: the average value, the "centre" of the distribution.
- **Variance** $\sigma^2$: the average squared distance to the mean, a measure of spread.
- **Standard deviation** $\sigma$: the square root of the variance, in the same unit as the data, so easier to picture.

Given a PMF, the mean is the **expected value** $E[X] = \sum_k k \, P(X = k)$, and $\sigma^2 = E[X^2] - \mu^2$.

## By hand with eight pixels

Eight pixels have brightness $2, 4, 4, 4, 5, 5, 7, 9$.

1. Mean: $\mu = \frac{2 + 4 + 4 + 4 + 5 + 5 + 7 + 9}{8} = \frac{40}{8} = 5$.
2. Differences from the mean: $-3, -1, -1, -1, 0, 0, 2, 4$.
3. Squares: $9, 1, 1, 1, 0, 0, 4, 16$, total 32.
4. Variance: $\sigma^2 = 32 / 8 = 4$, standard deviation $\sigma = 2$.

For the 4×4 histogram above: $\mu = 0 \cdot 0.125 + 1 \cdot 0.375 + 2 \cdot 0.375 + 3 \cdot 0.125 = 1.5$, $E[X^2] = 0 + 0.375 + 1.5 + 1.125 = 3$, so $\sigma^2 = 3 - 1.5^2 = 0.75$.

> [!warn] Divide by N or by N − 1
> Dividing by $N$ gives the variance of the data you have (**population variance**). Dividing by $N - 1$ gives the **sample variance**, used to estimate the variance of a whole population from a small sample. For the eight pixels the sample variance is $32 / 7 \approx 4.571$. Some colour-moment slides write $N - 1$. In an exam, follow the formula you are given; if none is given, use $N$ and say so.

## Colour moments

**Colour moments** describe the colour of a whole image with 3 numbers per channel (R, G, B or H, S, V):

$$
E_c = \frac{1}{N}\sum_j p_j^c, \qquad \sigma_c = \Big(\frac{1}{N}\sum_j (p_j^c - E_c)^2\Big)^{1/2}, \qquad s_c = \Big(\frac{1}{N}\sum_j (p_j^c - E_c)^3\Big)^{1/3}
$$

**Skewness** $s_c$ measures lopsidedness: positive when there is a long tail towards bright values, negative for a long tail towards dark values, zero when balanced. For the eight pixels the cubed differences are $-27, -1, -1, -1, 0, 0, 8, 64$, total 42, so $s = (42/8)^{1/3} = 5.25^{1/3} \approx 1.738$. Positive, because the pixels 7 and 9 pull a tail towards bright.

Three channels give a 9-number feature vector $(E_R, \sigma_R, s_R, E_G, \sigma_G, s_G, E_B, \sigma_B, s_B)$. Very compact next to a 256-bin histogram per channel, at the price of much detail.

# The Gaussian distribution

The Gaussian (also **normal distribution**) is the bell curve. It appears everywhere because the sum of many small independent noises almost always looks like it:

$$
\mathcal{N}(x; \mu, \sigma^2) = \frac{1}{\sigma\sqrt{2\pi}} \exp\Big(-\frac{(x - \mu)^2}{2\sigma^2}\Big)
$$

$\mu$ places the peak and $\sigma$ decides how wide the bell is. A narrow bell has a tall peak, because the area is always 1.

![The standard Gaussian with σ bands](figures/cv03-gaussian.svg)

> [!key] The 68, 95, 99.7 rule
> About 68% of values lie within $\mu \pm \sigma$, 95% within $\mu \pm 2\sigma$, 99.7% within $\mu \pm 3\sigma$. A point more than $3\sigma$ from the mean is almost surely an **outlier**.

## A Gaussian kernel by hand

To blur an image (**Gaussian smoothing**) we sample the Gaussian at integer positions and rescale so the weights sum to 1. With $\sigma = 1$, $\mu = 0$:

1. $\mathcal{N}(0) = \frac{1}{\sqrt{2\pi}} \approx 0.399$, $\mathcal{N}(\pm 1) = 0.399 \cdot e^{-1/2} \approx 0.242$.
2. Sum $0.242 + 0.399 + 0.242 = 0.883$.
3. Divide by the sum: the 3-tap kernel is $[0.274, 0.452, 0.274]$.

This is very close to $\frac{1}{4}[1, 2, 1]$, the weight row inside Sobel from lesson 0.2. A 2D Gaussian with the same $\sigma$ in both directions is the product of two 1D Gaussians (**separable**), so the 3×3 kernel is an outer product:

$$
\frac{1}{4}\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix} \cdot \frac{1}{4}\begin{bmatrix} 1 & 2 & 1 \end{bmatrix} = \frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}
$$

Separable means blurring the rows and then the columns gives exactly the same result as the 2D kernel, only much faster. Lesson 0.5 applies this kernel to an image.

> [!tip] Larger σ blurs more
> The larger $\sigma$, the wider the kernel and the more small detail is wiped out. A common rule: make the kernel about $6\sigma$ wide ($-3\sigma$ to $3\sigma$), since the Gaussian is nearly 0 beyond that. LoG in Week 2 and DoG in SIFT are both Gaussians at several $\sigma$.

# Covariance and Mahalanobis distance

When each sample has two or more numbers, like a point $(x, y)$, the variance of each coordinate is not enough: we also want to know whether the coordinates move together. **Covariance**:

$$
\operatorname{cov}(x, y) = \frac{1}{N}\sum_j (x_j - \mu_x)(y_j - \mu_y)
$$

Positive when large $x$ tends to come with large $y$, negative for the opposite, near 0 when unrelated. The **covariance matrix** holds everything:

$$
\Sigma = \begin{bmatrix} \sigma_x^2 & \operatorname{cov}(x, y) \\ \operatorname{cov}(x, y) & \sigma_y^2 \end{bmatrix}
$$

$\Sigma$ is always a symmetric matrix. Its eigenvectors point where the data spreads most and the eigenvalues are the variances along them, just as in lesson 0.1. The Harris matrix $M$ has the same shape, with $I_x$, $I_y$ in place of coordinates.

## Covariance by hand

Four points $(1, 2), (2, 3), (3, 5), (4, 6)$.

1. Mean: $\mu_x = 2.5$, $\mu_y = 4$.
2. Differences: $dx = -1.5, -0.5, 0.5, 1.5$ and $dy = -2, -1, 1, 2$.
3. $\sum dx^2 = 5$, $\sum dy^2 = 10$, $\sum dx\,dy = 3 + 0.5 + 0.5 + 3 = 7$.
4. Divide by 4: $\Sigma = \begin{bmatrix} 1.25 & 1.75 \\ 1.75 & 2.5 \end{bmatrix}$.

A large positive covariance: the points lie close to a rising line. The **correlation** $\rho = \frac{\operatorname{cov}}{\sigma_x \sigma_y} = \frac{1.75}{\sqrt{1.25 \cdot 2.5}} \approx 0.99$, very close to 1.

## Mahalanobis distance

Euclidean distance treats every direction alike. But if the data naturally spreads horizontally, being 2 off horizontally is normal while being 2 off vertically is strange. **Mahalanobis distance** measures distance in units of "how many standard deviations":

$$
d_M(x) = \sqrt{(x - \mu)^T \Sigma^{-1} (x - \mu)}
$$

![Mahalanobis versus Euclidean distance](figures/cv03-mahalanobis.svg)

With $\Sigma = \begin{bmatrix} 4 & 0 \\ 0 & 1 \end{bmatrix}$ and $\mu = (0, 0)$: $\Sigma^{-1} = \begin{bmatrix} 1/4 & 0 \\ 0 & 1 \end{bmatrix}$.

- $A = (2, 0)$: $d_M = \sqrt{2^2/4} = 1$.
- $B = (0, 2)$: $d_M = \sqrt{2^2/1} = 2$.

Both points are 2 from the centre in Euclidean terms, but B is twice as unusual. When $\Sigma$ is diagonal, Mahalanobis just divides each coordinate by its standard deviation and then takes the Euclidean distance.

> [!ex] When Σ is not diagonal
> Take $\Sigma = \begin{bmatrix} 2 & 1 \\ 1 & 2 \end{bmatrix}$ (the matrix from lesson 0.1, eigenvalue 3 along $(1, 1)$ and 1 along $(1, -1)$). $\Sigma^{-1} = \frac{1}{3}\begin{bmatrix} 2 & -1 \\ -1 & 2 \end{bmatrix}$.
>
> Point $(1, 1)$: $\frac{1}{3}(2 - 1 - 1 + 2) = \frac{2}{3}$, $d_M \approx 0.816$. Point $(1, -1)$: $\frac{1}{3}(2 + 1 + 1 + 2) = 2$, $d_M \approx 1.414$. Same Euclidean distance $\sqrt{2}$, but the point along the direction of wide spread is closer.

DeepSORT (Object Tracking lecture) uses exactly this formula: a detection may join a track only if its Mahalanobis distance to the Kalman filter's predicted position is small enough.

# Conditional probability and Bayes rule

The **conditional probability** $P(A \mid B)$ is the probability of $A$ once we know $B$ happened:

$$
P(A \mid B) = \frac{P(A, B)}{P(B)}
$$

$A$ and $B$ are **independent** when knowing $B$ tells nothing about $A$: $P(A \mid B) = P(A)$, equivalently $P(A, B) = P(A)P(B)$.

**Bayes rule** flips the condition:

$$
P(A \mid B) = \frac{P(B \mid A) \, P(A)}{P(B)}
$$

The parts: $P(A)$ is the **prior** (what we believe before looking), $P(B \mid A)$ is the **likelihood** (if $A$ is true, how easily we would see $B$), $P(A \mid B)$ is the **posterior** (what we believe after looking).

## Example: the detector says "cat"

1% of images contain a cat. The detector fires on 90% of cat images (**true positive rate**) and wrongly on 5% of the others (**false positive rate**). It just fired. What is the probability that there really is a cat?

![A frequency tree for Bayes rule](figures/cv03-bayes.svg)

1. $P(\text{alarm}) = 0.9 \cdot 0.01 + 0.05 \cdot 0.99 = 0.009 + 0.0495 = 0.0585$.
2. $P(\text{cat} \mid \text{alarm}) = \frac{0.009}{0.0585} \approx 0.154$.

Only about 15%. Cats are rare (small prior), so most alarms are false. This is why detection always looks at precision too, not only "how many did we catch" (lesson 0.4).

> [!tip] A way not to get lost
> Turn probabilities into counts, like the tree above: 10,000 images, 100 with a cat, 90 flagged; 9,900 without, 495 flagged. The posterior is 90 out of the 585 alarms.

## Bayes in this course

- **Colour correlogram**: "pick a pixel $p_1$ of colour $C_i$, step exactly $k$ pixels away, what is the chance $p_2$ also has colour $C_i$" is the conditional probability $P(\text{colour}(p_2) = C_i \mid \text{colour}(p_1) = C_i, |p_1 - p_2| = k)$.
- **Tracking**: the motion prediction is the prior, the detector's measurement gives the likelihood, and together they give the posterior. The Kalman filter and the particle filter are two ways to compute it.

# Comparing two histograms

Week 6 lists many measures. These are the ones to compute by hand, for two normalized histograms $h_1 = [0.5, 0.3, 0.2]$ and $h_2 = [0.3, 0.3, 0.4]$:

| Measure | Formula | Result |
|---|---|---|
| L1 (Manhattan) | $\sum_m \lvert h_1(m) - h_2(m) \rvert$ | $0.2 + 0 + 0.2 = 0.4$ |
| L2 (Euclidean) | $\sqrt{\sum_m (h_1(m) - h_2(m))^2}$ | $\sqrt{0.08} \approx 0.283$ |
| Histogram intersection | $\sum_m \min(h_1(m), h_2(m))$ | $0.3 + 0.3 + 0.2 = 0.8$ |
| Chi-square $\chi^2$ | $\frac{1}{2}\sum_m \frac{(h_1(m) - h_2(m))^2}{h_1(m) + h_2(m)}$ | $\frac{1}{2}\big(\frac{0.04}{0.8} + 0 + \frac{0.04}{0.6}\big) \approx 0.058$ |
| KL divergence | $\sum_m h_1(m) \ln\frac{h_1(m)}{h_2(m)}$ | $0.5\ln\frac{5}{3} + 0.2\ln\frac{1}{2} \approx 0.117$ |

> [!warn] Similarity or distance
> Histogram intersection is a **similarity**: larger means more alike, 1 when identical. For a distance take $1 - \sum \min$, here $0.2$. For normalized histograms, $1 - \text{intersection}$ is exactly half of L1. The other measures are **distances**: smaller means more alike, 0 when identical.

- **Chi-square** divides each difference by the sum of the two bins, so a difference in a sparse bin is punished more than the same difference in a crowded bin.
- **KL divergence** is not symmetric: $KL(h_2 \| h_1) = 0.3\ln 0.6 + 0.4\ln 2 \approx 0.124$, not $0.117$. It also blows up when a bin of $h_2$ is 0 where $h_1$ is not. The **Jeffrey divergence** fixes both by comparing each histogram with the average of the two.
- The **Bhattacharyya coefficient** $\sum_m \sqrt{h_1(m) h_2(m)}$ (here $\approx 0.970$) is the similarity often used in mean-shift tracking.

The Week 6 lesson covers each measure in depth, including the Earth Mover's Distance.

# How many RANSAC iterations

RANSAC (Week 7-8) estimates a model, say a homography, from data full of **outliers**: each round draws $s$ random points, fits the model, counts the points that agree (**inliers**), and keeps the model with the most inliers. The question: how many rounds do we need to be sure, with probability $p$, that at least one draw was all inliers?

Let $w$ be the inlier ratio.

1. One draw of $s$ points is all inliers with probability $w^s$ (treating the picks as independent).
2. One draw contains at least one outlier: $1 - w^s$.
3. All $N$ rounds fail: $(1 - w^s)^N$. Setting this to $1 - p$:

$$
N = \frac{\log(1 - p)}{\log(1 - w^s)}
$$

then round **up**.

| Model | $s$ | $w$ | $N$ for $p = 0.99$ |
|---|---|---|---|
| Line | 2 | 0.5 | $\frac{\ln 0.01}{\ln 0.75} = 16.01 \to 17$ |
| Homography | 4 | 0.5 | $\frac{\ln 0.01}{\ln 0.9375} = 71.4 \to 72$ |
| Homography | 4 | 0.8 | $\frac{\ln 0.01}{\ln 0.5904} = 8.7 \to 9$ |
| Fundamental matrix | 8 | 0.5 | $\frac{\ln 0.01}{\ln(1 - 1/256)} \approx 1177$ |

> [!key] Reading the table
> $N$ grows very fast when $s$ is large or $w$ is small, because $w^s$ shrinks exponentially. That is why RANSAC uses the model that needs the fewest points (4 point pairs for a homography).

# The Kalman filter in one dimension

The Kalman filter tracks a state (position, velocity) when both the motion and the measurement carry Gaussian noise. Each step has two phases:

- **Prediction**: push the old estimate through the motion model. Uncertainty grows by $Q$ (the model noise).
- **Correction** (update): blend the prediction with the new measurement. Uncertainty shrinks.

In one dimension, with $A = H = 1$, the slide equations reduce to:

$$
a^- = \hat{a}_{\text{old}} + C, \qquad P^- = P_{\text{old}} + Q
$$

$$
K = \frac{P^-}{P^- + R}, \qquad \hat{a} = a^- + K(x - a^-), \qquad P = (1 - K)P^-
$$

Here $x$ is the measurement (the slides use $x$ for the measurement and $a$ for the state), $R$ is the measurement-noise variance and $K$ is the **Kalman gain**.

> [!key] The Kalman gain is "whom to trust"
> $K$ is near 1 when the prediction is vague ($P^-$ large) or the measurement is precise ($R$ small): the result follows the measurement. $K$ is near 0 in the opposite case: the result follows the prediction. The posterior is always narrower than both, because two sources of information add up.

This is Bayes rule for Gaussians: the prediction is the prior, the measurement is the likelihood, and the product of two Gaussians is a new Gaussian, the posterior. Try dragging the two peaks:

![Combine a prediction with a measurement](figures/fusion.fig)

# Particle filter: weights and resampling

When the motion or the measurement is not Gaussian (occlusion, several look-alike objects), the Kalman filter is no longer right. A **particle filter** replaces the Gaussian with $N$ samples (**particles**); each is a guess of the position with a **weight**:

1. **Predict**: move every particle with the motion model, plus random noise.
2. **Weight**: $w_i \propto p(z \mid x_i)$, particles that fit the measurement get heavy.
3. **Normalize**: divide every weight by the total so they sum to 1.
4. **Estimate**: the estimated position is the weighted mean $\sum_i w_i x_i$.
5. **Resample**: draw $N$ particles again according to the weights; heavy particles are copied, light ones vanish.

## One round by hand

Four particles at positions $2, 5, 6, 9$ have unnormalized weights $1, 4, 3, 2$.

1. The total is 10, so the weights are $0.1, 0.4, 0.3, 0.2$.
2. Estimate: $0.1 \cdot 2 + 0.4 \cdot 5 + 0.3 \cdot 6 + 0.2 \cdot 9 = 0.2 + 2 + 1.8 + 1.8 = 5.8$.
3. Cumulative sum of weights (CSW): $0.1, 0.5, 0.8, 1.0$.
4. Systematic resampling: four evenly spaced points $u = 0.15, 0.40, 0.65, 0.90$. Each $u$ picks the first particle whose CSW is $\geq u$: $x_2, x_2, x_3, x_4$.

![Resampling on the cumulative weight line](figures/cv03-resample.svg)

After resampling every weight is reset to $1/N$ and the next round starts.

# A full worked example

> [!ex] Problem
> A ball rolls along a horizontal line, moving about 2 pixels per frame. In the previous frame the Kalman filter estimated position $\hat{a} = 8$ with $P = 3$. Model noise $Q = 1$, measurement noise $R = 1$. In this frame the detector measures $x = 12$. Compute the prediction, the Kalman gain, the new estimate and the new uncertainty. Is the detector trusted more than the prediction?

## Solution

1. **Prediction**: $a^- = 8 + 2 = 10$, $P^- = 3 + 1 = 4$.
2. **Kalman gain**: $K = \frac{4}{4 + 1} = 0.8$.
3. **Innovation** (measurement minus prediction): $12 - 10 = 2$.
4. **New estimate**: $\hat{a} = 10 + 0.8 \cdot 2 = 11.6$.
5. **New uncertainty**: $P = (1 - 0.8) \cdot 4 = 0.8$.

$K = 0.8 > 0.5$, so the result leans towards the measurement: the prediction's variance of 4 is four times the measurement's. The uncertainty drops from 4 to 0.8, below even $R = 1$, because we now have two sources of information instead of one. Press "Back to the worked example" in the figure above to see these numbers.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5, then go on to lesson 0.4.

1. A grey patch has pixel values $1, 3, 3, 5, 8$. Compute the mean, the variance (divide by $N$) and the standard deviation.
2. Two normalized histograms are $h_1 = [0.2, 0.5, 0.3]$ and $h_2 = [0.4, 0.4, 0.2]$. Compute the L1 distance, the histogram intersection and the chi-square distance $\frac{1}{2}\sum \frac{(h_1 - h_2)^2}{h_1 + h_2}$.
3. Data has mean $(0, 0)$ and covariance matrix with rows $(9, 0)$ and $(0, 1)$. For $P = (3, 0)$ and $Q = (0, 3)$, give the Euclidean and the Mahalanobis distance to the mean. If points beyond Mahalanobis distance 2 are outliers, which one is an outlier?
4. You fit a homography ($s = 4$) with RANSAC. About 60% of the matches are inliers. How many iterations do you need to be 99% sure of drawing at least one all-inlier sample?
5. A 1D Kalman filter predicts position $a^- = 20$ with variance $P^- = 9$. A measurement $x = 26$ arrives with variance $R = 3$. Compute the Kalman gain, the updated position and the updated variance.

> [!sol] Question 1
> $\mu = \frac{1 + 3 + 3 + 5 + 8}{5} = 4$.
>
> Differences $-3, -1, -1, 1, 4$, squares $9, 1, 1, 1, 16$, total 28. $\sigma^2 = 28 / 5 = 5.6$, $\sigma \approx 2.366$.

> [!sol] Question 2
> L1 $= 0.2 + 0.1 + 0.1 = 0.4$. Intersection $= \min(0.2, 0.4) + \min(0.5, 0.4) + \min(0.3, 0.2) = 0.2 + 0.4 + 0.2 = 0.8$.
>
> $\chi^2 = \frac{1}{2}\big(\frac{0.04}{0.6} + \frac{0.01}{0.9} + \frac{0.01}{0.5}\big) = \frac{1}{2}(0.0667 + 0.0111 + 0.02) \approx 0.049$.

> [!sol] Question 3
> Both have Euclidean distance 3. $\Sigma^{-1}$ has diagonal $1/9$ and $1$.
>
> $d_M(P) = \sqrt{9/9} = 1$, $d_M(Q) = \sqrt{9/1} = 3$. Only $Q$ is an outlier.

> [!sol] Question 4
> $w^s = 0.6^4 = 0.1296$, $1 - w^s = 0.8704$.
>
> $N = \frac{\ln 0.01}{\ln 0.8704} = \frac{-4.605}{-0.1388} \approx 33.2$, rounded up to **34** iterations.

> [!sol] Question 5
> $K = \frac{9}{9 + 3} = 0.75$.
>
> $\hat{a} = 20 + 0.75 \cdot (26 - 20) = 24.5$, $P = (1 - 0.75) \cdot 9 = 2.25$.

If you miss one, reread the matching part: question 1 Mean and variance, 2 Comparing two histograms, 3 Mahalanobis distance, 4 RANSAC, 5 Kalman filter.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| PMF, PDF | Discrete: $P(X = k)$ sums to 1. Continuous: area under $p(x)$ is 1 |
| Normalized histogram | Count, then divide by the pixel count: the PMF of brightness |
| Mean, expected value | $\frac{1}{N}\sum p_j$, or $\sum_k k\,P(k)$ |
| Variance | $\frac{1}{N}\sum (p_j - \mu)^2 = E[X^2] - \mu^2$; sample variance divides by $N - 1$ |
| Skewness | $\big(\frac{1}{N}\sum (p_j - \mu)^3\big)^{1/3}$, positive means a bright tail |
| Colour moments | Mean, std, skewness per channel: 9 numbers |
| Gaussian | $\frac{1}{\sigma\sqrt{2\pi}}e^{-(x - \mu)^2 / 2\sigma^2}$; 68, 95, 99.7% |
| Gaussian kernel $\sigma = 1$ | $[0.274, 0.452, 0.274] \approx \frac{1}{4}[1, 2, 1]$, separable |
| Covariance matrix | Symmetric, eigenvectors point along the widest spread |
| Mahalanobis distance | $\sqrt{(x - \mu)^T\Sigma^{-1}(x - \mu)}$, measured in standard deviations |
| Bayes rule | posterior $= \frac{\text{likelihood} \cdot \text{prior}}{P(B)}$ |
| Histogram intersection | $\sum \min$, a similarity; distance $= 1 - \sum\min$ |
| Chi-square | $\frac{1}{2}\sum \frac{(a - b)^2}{a + b}$ |
| KL divergence | $\sum p \ln \frac{p}{q}$, not symmetric |
| RANSAC | $N = \frac{\log(1 - p)}{\log(1 - w^s)}$, round up |
| Kalman gain | $K = \frac{P^-}{P^- + R}$; $\hat{a} = a^- + K(x - a^-)$; $P = (1 - K)P^-$ |
| Particle filter | Predict, weight, normalize, estimate $\sum w_i x_i$, resample |

# Further reading

- Arian Maleki and Tom Do, *Review of Probability Theory*, the Stanford CS229 review notes: random variables, Gaussians and covariance in about 15 pages.
- Simon Prince, *Computer Vision: Models, Learning, and Inference* (2012, free PDF on the author's site), chapters 2 to 5: probability, distributions and the Gaussian, written for vision students.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), Appendix B on Bayesian modelling and chapter 8 on RANSAC for image alignment.
- Sebastian Thrun, Wolfram Burgard and Dieter Fox, *Probabilistic Robotics* (2005), chapter 3 (Kalman filter) and chapter 4 (particle filter).
- Martin Fischler and Robert Bolles, *Random Sample Consensus* (1981): the original RANSAC paper.
- Yossi Rubner, Carlo Tomasi and Leonidas Guibas, *The Earth Mover's Distance as a Metric for Image Retrieval* (IJCV 2000): the source of the Week 6 list of histogram measures.

Next is lesson 0.4: machine learning basics, from classification and loss to overfitting and how to score a detector.
