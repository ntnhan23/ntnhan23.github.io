---
title: "CV 0.3: Probability and statistics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Histograms as distributions, mean, variance, the Gaussian, covariance, Mahalanobis distance, Bayes rule and combining two noisy measurements, with hand-worked examples."
lang: "en"
translation: "cv/0-3-probability-statistics"
twin: "yes"
---

Real images are always noisy, detectors are sometimes wrong, and a tracked object never moves in a perfect straight line. Probability is the language for "how sure are we", and statistics is how we squeeze a pile of numbers into a few useful ones. This lesson collects the parts the whole course needs: histograms, mean and variance, the Gaussian, covariance, Bayes rule, and how to combine two noisy measurements.

> [!key] What this lesson needs
> Only lesson 0.1 (vectors, matrices, eigenvectors). Level A means you must compute it by hand, B means understand it and know the formula.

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
> Dividing by $N$ gives the variance of the data you have (**population variance**). Dividing by $N - 1$ gives the **sample variance**, used to estimate the variance of a whole population from a small sample. For the eight pixels the sample variance is $32 / 7 \approx 4.571$. Some texts write the colour-moment formula with $N - 1$. This lesson uses $N$. When a text states $N - 1$, follow that text, and when you compute, say which one you divide by.

## Skewness

**Skewness** measures lopsidedness: positive when there is a long tail towards bright values, negative for a long tail towards dark values, zero when balanced:

$$
s = \Big(\frac{1}{N}\sum_j (p_j - \mu)^3\Big)^{1/3}
$$

For the eight pixels the cubed differences are $-27, -1, -1, -1, 0, 0, 8, 64$, total 42, so $s = (42/8)^{1/3} = 5.25^{1/3} \approx 1.738$. Positive, because the pixels 7 and 9 pull a tail towards bright. Mean, standard deviation and skewness together give a short summary of how a set of pixels is spread.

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
> The larger $\sigma$, the wider the kernel and the more small detail is wiped out. A common rule: make the kernel about $6\sigma$ wide ($-3\sigma$ to $3\sigma$), since the Gaussian is nearly 0 beyond that.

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

# Combining two noisy measurements

Suppose we have two estimates of the same number, each with Gaussian noise: a first estimate $a$ with variance $P$, and a second measurement $x$ with variance $R$. For example, a guess of where a ball is from where it just was, and a new, slightly shaky reading. The best way to combine them is a weighted average that trusts the less noisy one more:

$$
K = \frac{P}{P + R}, \qquad \hat{a} = a + K(x - a), \qquad P_{\text{new}} = (1 - K)P
$$

$K$ is the weight given to the new measurement, and $x - a$ is the disagreement between the two sources (the **innovation**).

> [!key] K is "whom to trust"
> $K$ is near 1 when the old estimate is vague ($P$ large) or the measurement is precise ($R$ small): the result follows the measurement. $K$ is near 0 in the opposite case. The new variance is always smaller than both $P$ and $R$, because two sources of information add up.

This is Bayes rule for Gaussians: the old estimate is the prior, the measurement is the likelihood, and the product of two Gaussians is a new Gaussian, the posterior. Drag the two peaks below:

![Drag the peaks of the two curves: the green one is the combined result, always narrower than both and pulled towards the narrower one.](figures/fusion.fig)

Part 7 of the course repeats this combination at every video frame to follow a moving object; that is called the Kalman filter.

# A full worked example

> [!ex] Problem
> A ball rolls along a horizontal line, moving about 2 pixels per frame. In the previous frame we estimated its position $\hat{a} = 8$ with $P = 3$. Model noise $Q = 1$, measurement noise $R = 1$. In this frame the detector measures $x = 12$. First predict this frame (move 2 pixels on, and since a guess is less certain, add $Q$ to the variance), then combine with the measurement: compute the weight $K$, the new estimate and the new variance. Is the detector trusted more than the prediction?

## Solution

1. **Prediction**: $a^- = 8 + 2 = 10$, $P^- = 3 + 1 = 4$.
2. **Weight**: $K = \frac{4}{4 + 1} = 0.8$.
3. **Innovation** (measurement minus prediction): $12 - 10 = 2$.
4. **New estimate**: $\hat{a} = 10 + 0.8 \cdot 2 = 11.6$.
5. **New uncertainty**: $P = (1 - 0.8) \cdot 4 = 0.8$.

$K = 0.8 > 0.5$, so the result leans towards the measurement: the prediction's variance of 4 is four times the measurement's. The uncertainty drops from 4 to 0.8, below even $R = 1$, because we now have two sources of information instead of one. Press "Back to the worked example" in the figure above to see these numbers.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5, then go on to lesson 0.4.

1. A grey patch has pixel values $1, 3, 3, 5, 8$. Compute the mean, the variance (divide by $N$) and the standard deviation.
2. One image in 50 has a scratch. A test flags 95% of scratched images and 10% of good ones. An image is flagged. What is the probability that it really has a scratch?
3. Data has mean $(0, 0)$ and covariance matrix with rows $(9, 0)$ and $(0, 1)$. For $P = (3, 0)$ and $Q = (0, 3)$, give the Euclidean and the Mahalanobis distance to the mean. If points beyond Mahalanobis distance 2 are outliers, which one is an outlier?
4. Pixel noise follows a Gaussian with mean 100 and standard deviation 15. About what fraction of pixels lie between 70 and 130? About what fraction lie above 145?
5. An estimate says a position is $a = 20$ with variance $P = 9$. A measurement $x = 26$ arrives with variance $R = 3$. Compute the weight $K$, the combined position and the combined variance.

> [!sol] Question 1
> $\mu = \frac{1 + 3 + 3 + 5 + 8}{5} = 4$.
>
> Differences $-3, -1, -1, 1, 4$, squares $9, 1, 1, 1, 16$, total 28. $\sigma^2 = 28 / 5 = 5.6$, $\sigma \approx 2.366$.

> [!sol] Question 2
> $P(\text{flag}) = 0.95 \cdot 0.02 + 0.10 \cdot 0.98 = 0.019 + 0.098 = 0.117$.
>
> $P(\text{scratch} \mid \text{flag}) = 0.019 / 0.117 \approx 0.162$. Only about 16%, because scratches are rare.

> [!sol] Question 3
> Both have Euclidean distance 3. $\Sigma^{-1}$ has diagonal $1/9$ and $1$.
>
> $d_M(P) = \sqrt{9/9} = 1$, $d_M(Q) = \sqrt{9/1} = 3$. Only $Q$ is an outlier.

> [!sol] Question 4
> 70 and 130 are $\mu \pm 2\sigma$, so about **95%**. 145 is $\mu + 3\sigma$; 99.7% lie within $\pm 3\sigma$, so about $0.3\% / 2 = $ **0.15%** lie above 145.

> [!sol] Question 5
> $K = \frac{9}{9 + 3} = 0.75$.
>
> $\hat{a} = 20 + 0.75 \cdot (26 - 20) = 24.5$, $P = (1 - 0.75) \cdot 9 = 2.25$.

If you miss one, reread the matching part: question 1 Mean and variance, 2 Bayes rule, 3 Mahalanobis distance, 4 The Gaussian distribution, 5 Combining two noisy measurements.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| PMF, PDF | Discrete: $P(X = k)$ sums to 1. Continuous: area under $p(x)$ is 1 |
| Normalized histogram | Count, then divide by the pixel count: the PMF of brightness |
| Mean, expected value | $\frac{1}{N}\sum p_j$, or $\sum_k k\,P(k)$ |
| Variance | $\frac{1}{N}\sum (p_j - \mu)^2 = E[X^2] - \mu^2$; sample variance divides by $N - 1$ |
| Skewness | $\big(\frac{1}{N}\sum (p_j - \mu)^3\big)^{1/3}$, positive means a bright tail |
| Gaussian | $\frac{1}{\sigma\sqrt{2\pi}}e^{-(x - \mu)^2 / 2\sigma^2}$; 68, 95, 99.7% |
| Gaussian kernel $\sigma = 1$ | $[0.274, 0.452, 0.274] \approx \frac{1}{4}[1, 2, 1]$, separable |
| Covariance matrix | Symmetric, eigenvectors point along the widest spread |
| Mahalanobis distance | $\sqrt{(x - \mu)^T\Sigma^{-1}(x - \mu)}$, measured in standard deviations |
| Bayes rule | posterior $= \frac{\text{likelihood} \cdot \text{prior}}{P(B)}$ |
| Combining two measurements | $K = \frac{P}{P + R}$; $\hat{a} = a + K(x - a)$; $P_{\text{new}} = (1 - K)P$ |

# Further reading

- Arian Maleki and Tom Do, *Review of Probability Theory*, the Stanford CS229 review notes: random variables, Gaussians and covariance in about 15 pages.
- Simon Prince, *Computer Vision: Models, Learning, and Inference* (2012, free PDF on the author's site), chapters 2 to 5: probability, distributions and the Gaussian, written for vision students.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), Appendix B on Bayesian modelling.
- Sebastian Thrun, Wolfram Burgard and Dieter Fox, *Probabilistic Robotics* (2005), chapter 3: combining noisy measurements over time.
