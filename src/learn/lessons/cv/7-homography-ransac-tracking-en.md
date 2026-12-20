---
title: "CV 7: Homography, RANSAC and tracking filters"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Homography and Tracking"
summary: "We work through 2D transformations, panorama alignment with DLT and RANSAC, then single-object tracking with a particle filter, a Kalman filter and mean-shift."
lang: "en"
translation: "cv/7-homography-ransac-tracking"
twin: "yes"
---

Turn your phone to photograph the two halves of the street from lesson 3. The detector finds a hundred good corners, but the matcher pairs a third-floor window in one photo with a second-floor window in the other. Average all the displacements and even the roof slips out of place. This lesson uses **homography** and **RANSAC** to align two photos despite bad matches, then turns to video, where we have to find an object again in each frame despite noisy measurements.

> [!key] What you need
> See [0.1](/learn/cv/0-1-vectors-matrices-en) for matrices, vectors and least squares, [0.3](/learn/cv/0-3-probability-statistics-en) for probability, Gaussians and covariance, [1](/learn/cv/1-camera-calibration-en) for cameras and DLT, and [3](/learn/cv/3-corners-blobs-en) for keypoints. Level A means compute by hand, B means understand and remember, C means read once.

> [!tip] Roadmap
> Follow a square through five transformations. Use four corner pairs to recover a homography, then use RANSAC to find reliable pairs. For tracking, keep several hypotheses with a particle filter, work through two frames with a Kalman filter, then move a colour window with mean-shift. After the memory card come two extensions on inverse warping and when to resample.

# 2D transformations

## From the whole street to one window

In the overlap, a corner has coordinates $(u,v)$ in the first image and $(u',v')$ in the second. This pair is a **correspondence**. We want one rule that takes *every* point of the window from the first image to the second, even pixels with no descriptor.

Put a sheet of squared paper on a desk. Slide it and the edges keep their directions. Turn it and the directions change but the lengths stay the same. View it at an angle and opposite edges can converge. Each extra change we allow costs us parameters to estimate. The number of independent continuous parameters is the number of **degrees of freedom** (DoF).

![The same grid with one corner marked. From translation to projective, we allow rotation, resizing, shear and finally converging edges.](figures/cv17a-transforms-en.svg)

## Homogeneous coordinates (level A)

A $2\times2$ matrix always sends $(0,0)^\top$ to zero. How can we move the origin to $(3,1)$? Append a 1 to multiply a new column carrying the displacement. This is the trick from lesson 1.

$$
\begin{bmatrix}1&0&3\\0&1&1\\0&0&1\end{bmatrix}
\begin{bmatrix}u\\v\\1\end{bmatrix}
=\begin{bmatrix}u+3\\v+1\\1\end{bmatrix}.
$$

> [!def] Homogeneous coordinates
> Write $x=(u,v,1)^\top$. The notation $x\sim\lambda x$ means the two vectors represent **the same point** for any $\lambda\ne0$. Recover ordinary coordinates from a nonzero vector by $\pi(a,b,w)=(a/w,b/w)$ when $w\ne0$. If $w=0$ we have a **point at infinity** with no finite pixel to read.

![In the slice v equals 0, two vectors end on the same ray. Dividing by w brings both to the same point on the line w equals 1.](figures/cv17b-scale-en.svg)

> [!ex] By hand
> Both $(6,0,3)$ and $(-4,0,-2)$ give $(2,0)$. Translating this point with the matrix above gives $(5,1)$. Multiplying directly by $(6,0,3)^\top$ gives $(15,3,3)^\top$, again $(5,1)$ after division by 3.

## Five matrices and what survives (level A)

Use column vectors, with $x'\sim Hx$. The last row keeps $w=1$ for the first four families. Count the parameters directly in each matrix.

**Translation** adds the same $(t_u,t_v)$ to every point. Two numbers give **2 DoF**. Subtract two transformed points and the added terms cancel, preserving the entire displacement vector.

$$
T=\begin{bmatrix}1&0&t_u\\0&1&t_v\\0&0&1\end{bmatrix}.
$$

**Euclidean / rigid** adds a rotation by $\theta$ before translation. Set $c=\cos\theta$, $s=\sin\theta$. These two numbers use just one angle, giving **3 DoF**. Rotation preserves lengths and angles because the two columns of the rotation block are perpendicular unit vectors.

$$
E=\begin{bmatrix}c&-s&t_u\\s&c&t_v\\0&0&1\end{bmatrix}.
$$

**Similarity** allows the same scale $k>0$ on both axes, giving **4 DoF**. All lengths multiply by $k$, so angles and ratios of lengths survive.

$$
S=\begin{bmatrix}kc&-ks&t_u\\ks&kc&t_v\\0&0&1\end{bmatrix}.
$$

Both forms use rotation and exclude mirror flips. Allowing a reflection adds a discrete choice, leaving the continuous DoF unchanged. With image coordinate $v$ pointing down, a positive angle in these matrices looks clockwise.

**Affine** frees all four entries of the top left block, subject to $ad-bc\ne0$. Add two translations for **6 DoF**. We can stretch each axis separately or slide lower rows sideways more than upper rows (**shear**).

$$
M=\begin{bmatrix}a&b&t_u\\c&d&t_v\\0&0&1\end{bmatrix}.
$$

Here $c$ is a free coefficient. Parallel displacements $d_1$ and $3d_1$ still differ by a factor of three after the same linear block. So affine maps preserve parallelism, midpoints and ratios along a line. Right angles can disappear.

**Projective** frees the last row too. A **homography** is an invertible projective transformation between two projective planes. Its matrix has the form

$$
H=\begin{bmatrix}h_1&h_2&h_3\\h_4&h_5&h_6\\h_7&h_8&h_9\end{bmatrix},
\qquad \det H\ne0.
$$

There are nine entries, but $H$ and $2H$ give identical pixels after division. Removing one common scale leaves **8 DoF**. Collinear points stay collinear. If $x$ is a linear combination of two homogeneous vectors $x_1,x_2$, then $Hx$ is the same combination of $Hx_1,Hx_2$. The last row lets the denominator vary with position, so parallel lines may meet at a finite point.

> [!ex] By hand on the same point (2, 1)
> - Translation by $(3,1)$ gives $(5,2)$.
> - A rigid motion rotates by $90°$ to $(-1,2)$ then translates by $(3,1)$ to $(2,3)$. Translating first and then rotating gives $(-2,5)$. The rightmost matrix acts first.
> - A similarity scales the rotated point by $k=2$ before translating, giving $(-2,4)+(3,1)=(1,5)$.
> - The affine shear $(u+v,v)$ gives $(3,1)$. The unit axes become $(1,0)$ and $(1,1)$, losing their right angle.
> - A projective map with numerators $u,v$ and denominator $u+1$ gives $(2/3,1/3)$. On the horizontal axis $0,1,2$ become $0,1/2,2/3$. The old midpoint is no longer halfway between the ends.

One ratio does survive, the **cross-ratio** (level B). On a line take signed coordinates $a,b,c,d$ for four distinct points. Compare two ratios in a fixed order.

$$
\frac{(c-a)(d-b)}{(c-b)(d-a)}.
$$

For $0,1,2,3$ we get $4/3$. After the division above, $0,1/2,2/3,3/4$ give $(2/3)(1/4)$ divided by $(1/6)(3/4)$, still $4/3$.

# Homography and panoramas

## When can the whole image share one H?

**One scene plane.** Photograph a noticeboard from two viewpoints. As for the checkerboard at the end of lesson 1, a point $X$ on the board (two coordinates and a 1) gives $x\sim H_1X$ and $x'\sim H_2X$. When both views of the plane are nondegenerate, go back to the board, then into the second image.

$$
x'\sim H_2H_1^{-1}x.
$$

**Pure rotation about the camera centre.** The buildings can now be at different depths. $K_1^{-1}x$ gives a ray direction in the first camera. Rotation $R$ expresses it in the second camera frame, then $K_2$ gives the image coordinates. Depth merely scales the vector and cancels in the division. Thus $H=K_2RK_1^{-1}$. Both arguments assume pinhole images with lens distortion corrected.

![Turning in place preserves a shared viewing ray. Stepping right separates two objects that shared a ray, with a larger image shift for the nearer one.](figures/cv17c-parallax-en.svg)

> [!ex] Parallax by hand
> Keep the camera orientation and step 1 m right with focal length 100 pixels. Replace $X$ by $X-1$ in $u=100X/Z$ relative to the principal point. The shift is $-100/Z$ pixels with $Z$ in metres. A post at 2 m moves by $-50$, a wall at 10 m by $-10$. Two projections that coincided now lie 40 pixels apart. A function of the old pixel cannot return both answers. This change in relative position is **parallax**.

## The four steps in the slides

1. **Detect and describe.** Find keypoints. With SIFT each neighbourhood gets a vector describing local gradient directions, called a descriptor.
2. **Match.** Measure Euclidean distances between descriptors. Call the two smallest distances $d_1\le d_2$. The slides reject a match if $d_1/d_2>0.8$. With $3,5$ the ratio is $0.6$, so keep it. With $9,10$ it is $0.9$, so reject it because two windows look almost equally good. If both vanish, discard the ambiguous tie.
3. **Estimate.** Run DLT on groups of four matches selected by RANSAC. Score by position error in the image.
4. **Project.** Choose a common surface. For example, use image two as the reference, map image one onto it by $H$, then blend colours in the overlap. To map points of a region from image two back to image one as in the slides, use $H^{-1}$.

> [!key] Two different tests
> The ratio test asks which patch looks closest and how ambiguous the choice is. RANSAC asks whether the proposed position agrees with the common motion. A close descriptor match can still pick the wrong floor.

# Direct Linear Transformation (DLT)

## From one pair to two rows (level A)

We know the pixels and want the nine entries of $H$. Multiply symbolically to see which numbers multiply each unknown. Stack by rows as in the slides, $h=(h_1,\ldots,h_9)^\top$. For $(u,v)\to(u',v')$ we need

$$
Hx=\begin{bmatrix}h_1u+h_2v+h_3\\h_4u+h_5v+h_6\\h_7u+h_8v+h_9\end{bmatrix}
=\begin{bmatrix}w'u'\\w'v'\\w'\end{bmatrix}.
$$

The last row supplies $w'$. Substitute into the first two rows and bring everything to the left.

$$
\begin{aligned}
h_1u+h_2v+h_3-u'(h_7u+h_8v+h_9)&=0,\\
h_4u+h_5v+h_6-v'(h_7u+h_8v+h_9)&=0.
\end{aligned}
$$

Every product such as $uu'$ is **known**. This leaves two linear equations in $h$. Read off the coefficients of successive unknowns to form two rows.

$$
A_i=\begin{bmatrix}
u&v&1&0&0&0&-uu'&-vu'&-u'\\
0&0&0&u&v&1&-uv'&-vv'&-v'
\end{bmatrix}.
$$

> [!warn] Signs and primes in the slides
> The form $x'=Hx$ uses $x'=(w'u',w'v',w')^\top$. If $x'=(u',v',1)^\top$, write $x'\sim Hx$. Some minus signs and primes disappear in the extracted slide text. You can use $[-x^\top,0^\top,u'x^\top]$ in place of $[x^\top,0^\top,-u'x^\top]$ by flipping the **entire row**. The products use coordinates from both images.

Stacking $n$ pairs gives a $2n\times9$ matrix $A$ and $Ah=0$. Eight DoF require at least **four pairs**. For four pairs to determine a unique homography, each view needs four distinct points with no three collinear. Four points along a roof edge cannot tell us where a point below the roof will go. Near collinearity also makes the fit sensitive to noise.

## Solving all eight rows (level A)

> [!ex] Four corners by hand
> In order, take $(0,0)\to(0,0)$, $(1,0)\to(2,0)$, $(0,1)\to(0,2)$ and $(1,1)\to(2,1)$. Find $H$ and the new position of the centre of the square.

![Four pairs A, B, C, D supply eight rows. The diagonals still meet at the image of the centre, although it no longer bisects them.](figures/cv17d-dlt-en.svg)

The last pair has $u'=2$, $v'=1$. The final three entries of row seven are $-2(1,1,1)$ and those of row eight are $-1(1,1,1)$. Fill in all four pairs the same way.

$$
A=\begin{bmatrix}
0&0&1&0&0&0&0&0&0\\
0&0&0&0&0&1&0&0&0\\
1&0&1&0&0&0&-2&0&-2\\
0&0&0&1&0&1&0&0&0\\
0&1&1&0&0&0&0&0&0\\
0&0&0&0&1&1&0&-2&-2\\
1&1&1&0&0&0&-2&-2&-2\\
0&0&0&1&1&1&-1&-1&-1
\end{bmatrix}.
$$

**Choose a scale.** The zero vector always works algebraically but represents no homography. Here the origin maps to a finite point, so $w'(0,0)=h_9\ne0$. Divide all of $H$ by $h_9$ to set $h_9=1$. This choice is unavailable in some problems.

**Eliminate.** Start with the sparsest rows.

1. Rows 1 and 2 give $h_3=h_6=0$. Rows 4 and 5 give $h_4=h_2=0$.
2. Row 3 gives $h_1=2(h_7+1)$. Row 6 gives $h_5=2(h_8+1)$.
3. Row 7 gives $h_1=2(h_7+h_8+1)$. Compare with row 3 to get $2h_8=0$. Thus $h_8=0$ and $h_5=2$.
4. Row 8 gives $h_5=h_7+h_8+1$, so $2=h_7+1$. This gives $h_7=1$, $h_1=4$.

$$
h=(4,0,0,0,2,0,1,0,1)^\top,\quad
H=\begin{bmatrix}4&0&0\\0&2&0\\1&0&1\end{bmatrix}.
$$

**Check.** $\det H=8$. At $u=0$ we get $(0,2v)$. At $u=1$ dividing by 2 gives $(2,v)$. All four pairs agree. The centre $(1/2,1/2)$ gives $(2,1,3/2)^\top$, hence **$(4/3,2/3)$**. Averaging the diagonal endpoints $(0,0)$ and $(2,1)$ would give only $(1,1/2)$.

## Singular value decomposition (SVD, level B)

Add a slightly misplaced fifth pair and usually no nonzero $h$ solves $Ah=0$. Minimise the sum of squared left sides. Fix $\|h\|=1$ so we cannot simply shrink all entries towards zero. This measures **algebraic error**, distinct from pixel distance.

$$
\min_{\|h\|=1}\|Ah\|^2,\qquad A=UDV^\top.
$$

SVD changes coordinates with two orthogonal matrices $U,V$ and scales axes by $D$. Put $y=V^\top h$. Its length stays 1 and $\|Ah\|^2=\|Dy\|^2$. Putting all the length along the most compressed direction gives the smallest result. With descending singular values use the **last column of the full $V$**, the transpose of the last row of $V^\top$. Equivalently take the eigenvector of $A^\top A$ with smallest eigenvalue.

> [!warn] Full SVD with exactly four pairs
> The $8\times9$ example has rank 8. Singular value lists commonly show only eight positive entries. Direction nine belongs to the **null space** because column nine of $D$ is zero. Full SVD gives a $9\times9$ matrix $V$ whose last column here is $\pm h/\sqrt{22}$. A thin SVD keeping eight columns loses precisely the direction we need.

> [!tip] Normalisation before DLT
> If $u$ and $u'$ are around 1000, $uu'$ is around a million beside a 1 in the same row. To reduce this disparity, in **each image separately** move the centroid to the origin and scale uniformly until the mean distance to the origin is $\sqrt2$. The unit square has centroid $(1/2,1/2)$ and distance $\sqrt2/2$, so scale by 2 after centring. Call the transforms $T,T'$. Solve on the new points for $\tilde H$, then return to pixels by $H=(T')^{-1}\tilde H T$.

# RANSAC

## A small sample proposes, the whole set checks

One match off by 100 pixels can contribute $100^2=10000$ to a sum of squared distances, as much as ten thousand one-pixel errors. Adding matches to a single fit can hurt. **RANdom SAmple Consensus** (RANSAC) gives each match one vote if it agrees closely enough with the proposed model.

> [!def] Inlier, outlier, consensus set
> A **residual** measures disagreement between prediction and observation. For a homography use forward transfer error in the destination image.
> $$
> d_i=\left\|\pi(Hx_i)-(u_i',v_i')^\top\right\|_2.
> $$
> Following the slides, $d_i<t$ makes the pair an **inlier** of this $H$, otherwise it is an **outlier**. The inliers form the **consensus set**.

Predict $(20,15)$ and measure $(22,17)$ to get $d=\sqrt8\approx2.83$. With the slide's $t=3$ pixels this counts. Measuring $(23,15)$ gives $d=3$, excluded by strict $<$. Choose $t$ for the expected localisation error at the working resolution. Too small loses good matches, too large lets the wrong floor vote.

## Algorithm (level A)

1. Choose a trial budget $N$, threshold $t$ and **minimal sample size** $s$, the fewest observations that determine the model. A line needs 2 distinct points, affine needs 3 noncollinear pairs, a homography needs 4 pairs in general position.
2. Draw $s$ distinct observations at random. Discard degenerate samples. Fit the model on this sample, using DLT for a homography.
3. Test **all** observations. For $H$, multiply, divide by $w'$ and measure $d_i$. A point at infinity cannot match a finite pixel. Count inliers.
4. Repeat steps 2 and 3. Remember the model with the largest consensus. A possible tie-breaker is the lower sum of squared inlier residuals.
5. **Refit** using all winning inliers to reduce dependence on the few sampled points. Check residuals again. With only four pairs to begin with, a homography has no spare pair to expose a bad match.

![Draw two points, fit their line and test all five. AE gets two votes, AD gets four. Refit the final line on A, B, C, D.](figures/cv17e-consensus-en.svg)

## Line fitting in two draws

> [!ex] By hand
> Take $A(0,1)$, $B(1,2)$, $C(2,3.2)$, $D(3,4)$, $E(4,1)$. Assume $x$ is known and only $y$ is noisy. Use $y=mx+b$ with **vertical** residual $\lvert y_i-mx_i-b\rvert<0.25$.

| Sample | Model | A | B | C | D | E | Inliers |
|---|---|---|---|---|---|---|---|
| AE | $y=1$ | 0 | 1 | 2.2 | 3 | 0 | 2 |
| AD | $y=x+1$ | 0 | 0 | 0.2 | 0 | 4 | 4 |

AE is horizontal. AD has slope $(4-1)/(3-0)=1$. Point C misses by $3.2-3=0.2$ and still counts. Now refit A through D by least squares from lesson 0.1. The means are $\bar x=1.5$, $\bar y=2.55$.

$$
m=\frac{\sum (x_i-\bar x)(y_i-\bar y)}
{\sum(x_i-\bar x)^2}=\frac{5.1}{5}=1.02,
\quad b=2.55-1.02(1.5)=1.02.
$$

The four new residuals are $0.02,0.04,0.14,0.08$. E misses by $4.1$. Fitting all five immediately gives $y=0.2x+1.84$. Point E pulls the line almost horizontal. For possibly vertical lines use $ax+by+c=0$ and perpendicular distance $\lvert ax+by+c\rvert/\sqrt{a^2+b^2}$.

## Number of trials N (level A)

We want **at least one all-inlier sample**. It is easier to count the opposite event. Let $e$ be the outlier fraction and $p$ the desired probability of drawing at least one good sample. Approximate the individual selections as independent.

- One observation is good with probability $1-e$. The whole sample is good with probability $q=(1-e)^s$.
- One sample fails with probability $1-q$. All $N$ independent trials fail with probability $(1-q)^N$.
- Require $(1-q)^N\le1-p$. Taking logs and dividing by the negative $\log(1-q)$ reverses the inequality. Take the smallest integer that works.

$$
N=\left\lceil\frac{\log(1-p)}
{\log(1-(1-e)^s)}\right\rceil.
$$

> [!ex] By hand with 99% confidence
> Set $p=0.99$. For a homography with $e=0.5$, $s=4$, a clean sample has probability $0.5^4=1/16$. Thus $\log(0.01)/\log(15/16)\approx71.355$, so use **72** trials. Trial 71 brings the probability only to $0.989768$, trial 72 to $0.990407$.
> 
> Keep $e=0.5$ but fit a line with $s=2$. Now $q=1/4$ and $\log(0.01)/\log(0.75)\approx16.008$, requiring **17**. If better descriptor filtering reduces $e$ to $0.2$, a homography has $q=0.4096$ and needs only $\lceil8.739\rceil=9$ trials.

![Probability of having drawn a clean sample after N trials with half outliers. The line model crosses 99% earlier than the homography.](figures/cv17f-trials-en.svg)

> [!warn] What the 99% refers to
> For a small set, drawing without replacement within each sample from $M$ points with $I$ inliers gives $q=\binom I s/\binom M s$. The example gives $q=6/10$ instead of $(4/5)^2=0.64$. The same sample may recur on later trials. If $q=1$ one draw suffices, and if $q=0$ no finite $N$ works for $p>0$. A clean sample can still be degenerate or fit poorly due to noise. With two competing planes, the most popular one may be the wrong plane for our task.

## The laser example in the slides (level C)

The slides also use $H$ to map a pixel $(x_1,x_2)$ to coordinates on a surface. With the image-to-plane direction, multiply and divide as before to recover physical coordinates. The laser steering angle also needs the device position and the reference axis.

> [!warn] Read the angle relative to its axis
> The text calls $z_2$ the distance to the surface but shows $z_1/z_3$ in the arctangent. The axes are unclear in the extraction. For an in-plane angle from the $z_3$ axis towards $z_1$, use $\operatorname{atan2}(z_1,z_3)$ to retain the quadrant. For example $(z_1,z_3)=(3,4)$ gives $0.644$ rad. Tilt from the normal with lateral offset 3 and perpendicular distance $z_2=6$ is a different angle, $\arctan(3/6)\approx0.464$ rad.

# Tracking and the particle filter

## From one face to several hypotheses

In a panorama we ask where the whole wall goes. In the tracking slides the wall stays still while a person turns and walks. Given the position and size of the face in frame 1, find **that same face** in frame 2 and then frame 3. This is single-object tracking.

The **state** $x_t$ contains what we want to know, for example face centre and width $(X,Y,b)$. A **measurement** $z_t$ is evidence in frame $t$, such as image colours. The **motion model** tells us where the object might go from its previous state. The **likelihood** $p(z_t\mid x_t)$ says how well a proposed state explains the observed image.

A person hidden behind a post could emerge on either side. The average of the two positions could land right on the post. We want to keep both possibilities alive until another image arrives.

> [!def] Particle filter
> A **particle** is a proposed state $x_t^{(i)}$ with weight $w_t^{(i)}\ge0$. Weights sum to 1. The cloud approximates the **posterior** $p(x_t\mid z_{1:t})$, the state distribution after seeing frames through $t$. Sum weights in a region to estimate the probability of finding the object there.

This is a Monte Carlo method, using random samples to approximate a distribution. It works with nonlinear motion models and non-Gaussian distributions with several peaks. The slides mention Condensation in vision. We will compute the **bootstrap filter**, which also uses the motion model to draw new states.

## Why multiply by the likelihood?

Suppose prediction is complete. Before seeing the new frame, left and right have probabilities $0.8$ and $0.2$. The new image favours the right, with likelihoods $0.1$ and $0.6$ respectively. Bayes' rule from lesson 0.3 multiplies each prior probability by the corresponding likelihood, then divides by the total to get the posterior probability.

$$
P(\mathrm{right}\mid z_t)
=\frac{0.2(0.6)}{0.8(0.1)+0.2(0.6)}
=\frac{0.12}{0.20}=0.6.
$$

The right side started less likely and has now taken the lead. The weight and normalise steps below do the same calculation for a whole particle cloud.

## Initialisation and one cycle (level A)

The slides initialise $N=500$ particles around a known centre $(x_1,y_1)$. For each, draw independent $a,b$ uniformly on $[-1,1]$ and set $(X,Y)=(x_1+da,y_1+db)$. With centre $(40,30)$, $d=10$ and draw $(0.6,-0.2)$ we get $(46,28)$. Each weight is $1/500=0.002$. We can add width to the state and let it change as the person approaches.

1. **Predict.** Draw a new state from $p(x_t\mid x_{t-1}^{(i)},u_{t-1})$ for each old state. Here $u_{t-1}$ is a known control if available. For instance add the expected displacement and a random perturbation.
2. **Weight.** Compare each patch to a **template**, a reference crop of the face. The slides use distance between mean intensities. Small distances should give high likelihoods, for instance $L_i=\exp(-d_i^2/(2\sigma^2))$. At $d_i=0$ we get $L_i=1$, at $d_i=2\sigma$ only $e^{-2}\approx0.135$. Set $\tilde w_i=w_{t-1}^{(i)}L_i$.
3. **Normalise.** Divide by the total, $w_i=\tilde w_i/\sum_j\tilde w_j$. Read out the result now. For the posterior mean use $\sum_i w_ix_t^{(i)}$. If the sum is zero, check numerical issues or reacquire the object over a wider area before dividing.
4. **Resample.** Draw $N$ times with replacement according to the weights. One state may get several copies while another disappears. Each copy starts with $1/N$. New process noise can send copies in different directions at the next prediction.

> [!warn] Why do the slides show two weight formulas?
> The first pseudocode **resamples before prediction** from the old weights. Parent selection already accounts for them, so $\tilde w_i=L_i$ suffices. Sequential Importance Sampling (SIS) also covers the case without resampling, which needs $\tilde w_i=w_{t-1}^{(i)}L_i$ when sampling from the motion model. Moving the end-of-frame resampling to the start of the next frame is the same draw. Do not multiply by the parent's weight again after selecting by that weight. Read “ISI” in the tactics list alongside SIS.

## Four particles along a pixel row

> [!ex] By hand
> Start at $1,3,5,7$ with equal weights. In this prediction all four move one step right. The table gives the likelihoods from template matching.

| $i$ | $x_t^{(i)}$ | $L_i$ | $\tilde w_i$ | $w_i$ | CSW |
|---|---|---|---|---|---|
| 1 | 2 | 0.1 | 0.025 | 0.1 | 0.1 |
| 2 | 4 | 0.6 | 0.150 | 0.6 | 0.7 |
| 3 | 6 | 0.2 | 0.050 | 0.2 | 0.9 |
| 4 | 8 | 0.1 | 0.025 | 0.1 | 1 |

Raw weights sum to $0.25$. The second particle gets $0.15/0.25=0.6$. Total weight at 4 and 6 is $0.8$. The mean before resampling is

$$
0.1(2)+0.6(4)+0.2(6)+0.1(8)=4.6.
$$

![Prediction moves the four positions right. Dot area shows weight. Three draws land in the interval for 4 and one in the interval for 6.](figures/cv17g-particles-en.svg)

**CSW** means cumulative sum of weights, $C_k=\sum_{i=1}^k w_i$. Divide a unit ruler into four intervals of lengths equal to the weights. Draw $u$ uniformly in $[0,1)$ and take the first index with $C_k>u$. For instance $u=0.66$ passes $0.1$ but falls short of $0.7$, selecting $k=2$ at position 4.

For $0.14,0.40,0.66,0.84$ the indices are $2,2,2,3$. The new cloud is $4,4,4,6$, each weight $0.25$. Its mean is $4.5$. Random sampling caused the change from $4.6$, which is why we usually read the mean before resampling.

## Adaptive templates and background detection (level B)

As the head turns from $23°$ to $45°$ in the slides, one cheek can disappear. If every particle is compared with one frontal view, adding particles cannot fix a poor template.

- **Adaptive template.** Try the main template first. If the match is weak, test sub-templates A, B, C storing other poses. Promote B if it fits well and the motion makes sense. Register new templates only when localisation is reliable, or the tracker can learn the background and wander off (**drift**).
- **Background detection.** For a fixed camera build a histogram over time at each pixel $(i,j)$. Use the most frequent level $f_1$ as the background. Compare the new frame with this background to limit the search region. A stationary face-like texture gets lower priority than a newly changed region.

![The main template changes as the head turns. A pixel histogram over five frames peaks at 20 even though a face crossed it.](figures/cv17h-template-en.svg)

> [!ex] One pixel by hand
> Five readings $20,20,180,20,180$ give 3 votes at 20 and 2 at 180. Background is 20. A new reading of 175 differs by $155>30$ and is marked foreground with threshold 30. This needs a stable and sufficiently visible background. A person standing still for long enough can become part of the background.

# Discrete Kalman filter

## From particles to a mean and covariance

A ball at pixel 8 moves right by 2 pixels per frame. We predict 10 for the next frame. The detector says 12. A detector often fooled by blur would make us stay near 10. If a kick may have changed the speed, we want more influence from the detector. The **Kalman gain** tells us how far to move from 10 towards 12.

With a Gaussian initial state, linear models and independent Gaussian noises, the posterior stays Gaussian. We only need its mean $\hat x$ and estimation error covariance $P$. This saves us keeping 500 particles. In return a single Gaussian cannot represent two separated peaks as in the post example.

## State and measurement (level A)

Let $x_t$ be the true state and $z_t$ the measurement. Two things can go wrong between frames. The ball may depart from steady motion. Even for perfectly steady motion, finite resolution or an ambiguous background can mislead the detector. Write separate equations.

$$
\begin{aligned}
x_t&=F x_{t-1}+B u_{t-1}+w_{t-1},\\
z_t&=H x_t+v_t.
\end{aligned}
$$

| Symbol | How to read it |
|---|---|
| $F$ | State transition matrix, advances the state one step |
| $Bu_{t-1}$ | Known effect of a control, zero if unused |
| $H$ | Measurement matrix, extracts what the detector sees |
| $Q=\operatorname{cov}(w_{t-1})$ | Process noise covariance, uncertainty in a transition |
| $R=\operatorname{cov}(v_t)$ | Measurement noise covariance, uncertainty in a reading |
| $P$ | Estimation error covariance of the current state estimate |

> [!warn] Translating the notation in the slides
> The slides write $a_i=Aa_{i-1}+Bu_{i-1}+w_{i-1}$ and $x_i=Ha_i+v_i$. Thus slide $a_i$ is our $x_t$, **slide $x_i$ is our $z_t$**, $A=F$, $C=Bu_{t-1}$. Changing the control changes $C$. From here on $H$ is a possibly rectangular measurement matrix. The earlier homography has served its purpose.

Assume zero-mean noises independent over time, of each other and of the initial state. Initialise $\hat x_0,P_0$ from prior knowledge. If position is fairly certain but speed unknown, use a large velocity variance. Obtain $Q,R$ from modelling or data. For example, a detector with standard deviation 2 pixels gives $R=4$ square pixels for a scalar reading. These statistics can be revised as suitable data arrive.

## Predict then update (level A)

A superscript $-$ means we have reached time $t$ **without using** $z_t$ yet (prior). Write $\hat x_t,P_t$ without the minus for the updated result (posterior). Another notation for these two stages is $t\mid t-1$ and $t\mid t$.

**1. Predict.** Zero-mean noise contributes nothing to the predicted mean but it adds uncertainty. For error $e=x-\hat x$, an unbiased estimate has $P=E[ee^\top]$. The new error before measuring is $F e_{t-1}+w_{t-1}$. Multiply by its transpose and take expectations. Both cross terms vanish by independence and zero mean. Hence

$$
\hat x_t^-=F\hat x_{t-1}+Bu_{t-1},
\qquad P_t^-=FP_{t-1}F^\top+Q.
$$

**2. Innovation.** Use $H$ to put the prediction in the units and dimensions of the measurement. Actual minus expected measurement is the **innovation** $y_t$. Its uncertainty comes from both prediction and detector, so its covariance $S_t$ adds the two contributions.

$$
y_t=z_t-H\hat x_t^-,
\qquad S_t=HP_t^-H^\top+R.
$$

**3. Gain.** Correct each state component according to how strongly its error is related to the innovation. The numerator $P_t^-H^\top$ is the cross-covariance of prediction error and innovation. Divide by innovation uncertainty, which in matrix form means multiplying on the right by $S_t^{-1}$.

$$
K_t=P_t^-H^\top S_t^{-1}.
$$

**4. Update / correction.** Add the correction to the prediction. Subtract from $P_t^-$ the uncertainty resolved by the measurement. Here $I$ is the identity matrix of the same size as $P$.

$$
\hat x_t=\hat x_t^-+K_ty_t,
\qquad P_t=(I-K_tH)P_t^-.
$$

> [!key] Check the dimensions
> With $n$ state components and $m$ measurements, $F,P,Q$ are $n\times n$, $H$ is $m\times n$, $S,R$ are $m\times m$ and $K$ is $n\times m$. The slides reuse $P_i$ across stages. Read the subtraction as $P_i^+-P_i^-=-K_iHP_i^-$, using the **prior** wherever $P$ appears on the right of the update.

## Why this gain? (level B)

Estimate only position with $H=1$. If we use fraction $1-k$ of the prediction and fraction $k$ of the measurement, independent errors give updated variance

$$
P(k)=(1-k)^2P^-+k^2R.
$$

Setting the derivative $-2(1-k)P^-+2kR=0$ gives $k=P^-/(P^-+R)$, exactly the scalar version of the matrix formula. With $P^-=3$, $R=1$, take $3/4$ of the difference, moving from 10 to $11.5$. If $R=9$, take only $1/4$, reaching $10.5$. This zero-to-one rule is for a direct scalar measurement. Entries of a general gain matrix need not obey it.

![Same prediction at 10 and observation at 12. Raising R from 1 to 9 shifts the posterior from 11.5 to 10.5 and broadens it.](figures/cv17i-gain-en.svg)

> [!warn] “Optimal” in the slides
> Under the linear Gaussian assumptions above with correct statistics, the filter gives the conditional mean, optimal in mean squared error. With only first and second moments and the appropriate uncorrelated errors, the usual optimality claim is within affine estimators. A detector locking onto the wrong object does not automatically produce small Gaussian noise.

## Constant velocity in 1D, two complete steps (level A)

One direction of motion needs **two numbers**. At pixel 8 a ball rolling left has a different future from a ball rolling right. Take state $x=(p,\dot p)^\top$ for position and velocity in pixels and pixels/frame. In $\Delta t$ frames of steady motion the position increases by $\Delta t\,\dot p$ and velocity stays constant. The detector only measures position.

Read $F$ from the two rules $p'=p+\Delta t\,\dot p$ and $\dot p'=\dot p$. The first row must be $[1,\Delta t]$ and the second $[0,1]$. Read $H$ from what the detector returns. The row $[1,0]$ keeps position and drops velocity.

> [!ex] One frame at a time
> Set $\Delta t=1$ with no control. Choose unit variances in the respective units, independent initial errors and independent process noise components for this exercise. Measure $z_1=12$, $z_2=12$.
> $$
> F=\begin{bmatrix}1&1\\0&1\end{bmatrix},\quad
> H=\begin{bmatrix}1&0\end{bmatrix},\quad
> Q=I_2,\quad R=[1].
> $$
> $$
> \hat x_0=\begin{bmatrix}8\\2\end{bmatrix},\quad
> P_0=I_2=\begin{bmatrix}1&0\\0&1\end{bmatrix}.
> $$

**Frame 1, predict.** Position becomes $8+2=10$. Left multiplication by $F$ adds the second row to the first. Right multiplication by $F^\top$ adds the second column to the first. Then add $Q$.

$$
\hat x_1^-=\begin{bmatrix}10\\2\end{bmatrix},\quad
P_1^-=\begin{bmatrix}2&1\\1&1\end{bmatrix}+I_2
=\begin{bmatrix}3&1\\1&2\end{bmatrix}.
$$

**Frame 1, update.** $H$ selects the first row and right multiplication by $H^\top$ selects the first column. Thus $y_1=12-10=2$, $S_1=3+1=4$.

$$
K_1=\frac14\begin{bmatrix}3\\1\end{bmatrix},
\qquad \hat x_1=\begin{bmatrix}10\\2\end{bmatrix}
+2K_1=\begin{bmatrix}11.5\\2.5\end{bmatrix}.
$$

Expand $P^--K(HP^-)$ so the correction is just a column times a row.

$$
P_1=\begin{bmatrix}3&1\\1&2\end{bmatrix}
-\begin{bmatrix}0.75\\0.25\end{bmatrix}
\begin{bmatrix}3&1\end{bmatrix}
=\begin{bmatrix}0.75&0.25\\0.25&1.75\end{bmatrix}.
$$

Why did a position reading increase velocity by $0.5$? Underestimating velocity tends to make us underestimate the next position too. The two errors have positive covariance 1 in $P_1^-$. That is the 1 in the numerator of the second gain entry.

**Frame 2, predict.** Carry over both updated quantities $\hat x_1$ and $P_1$. Since $11.5+2.5=14$, we have $\hat x_2^-=(14,2.5)^\top$.

$$
FP_1=\begin{bmatrix}1&2\\0.25&1.75\end{bmatrix},
\quad P_2^-=\begin{bmatrix}3&2\\2&1.75\end{bmatrix}+I_2
=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}.
$$

**Frame 2, update.** Now $y_2=12-14=-2$, $S_2=4+1=5$. The same reading of 12 now pulls us back.

$$
K_2=\frac15\begin{bmatrix}4\\2\end{bmatrix},
\quad \hat x_2=\begin{bmatrix}14\\2.5\end{bmatrix}
-2K_2=\begin{bmatrix}12.4\\1.7\end{bmatrix}.
$$

$$
P_2=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}
-\begin{bmatrix}3.2&1.6\\1.6&0.8\end{bmatrix}
=\begin{bmatrix}0.8&0.4\\0.4&1.95\end{bmatrix}.
$$

![From pixel 8 predict 10 and update to 11.5. Use the new velocity 2.5 to predict 14 and pull back to 12.4.](figures/cv17j-kalman-en.svg)

Check the top left entry. After update it equals $(1-K_{t,1})P_{t,11}^-$ in this example, giving $0.25(3)=0.75$ and $0.2(4)=0.8$. Both covariances remain symmetric. If frame 3 has no reliable measurement, predict only. Position is $14.1$ and position variance rises to $0.8+2(0.4)+1.95+1=4.55$. Never substitute an invented zero measurement.

## The 2D Ball Tracking slides (level B)

The image is 2D but the slides assume a visible ball moving horizontally in one direction. Match near its predicted position. Use the state $a=(x,r,\dot x,\ddot x)^\top$ for horizontal centre, radius, velocity and acceleration. Read the slide's one-frame matrix row by row.

$$
A=\begin{bmatrix}
1&0&1&0\\0&1&0&0\\0&0&1&1\\0&0&0&1
\end{bmatrix},\qquad a_i^-=A\hat a_{i-1}+C.
$$

For example $\hat a=(10,3,2,1)^\top$ gives $(12,3,3,1)^\top$ before adding $C$. The extracted column appears to read $C=(0,0,0,6)^\top$. With that column the new acceleration is $1+6=7$. This is an additive input, which by itself imposes no acceleration bound.

> [!warn] Two checks on the ball slides
> - Row one uses $x'=x+\dot x$ (Euler with unit step). For acceleration held constant throughout the interval, exact kinematics give $x'=x+\dot x+\ddot x/2$, first row $[1,0,1,1/2]$. The example would give $12.5$.
> - The extraction gives $P_0=100I_4$, $Q=0.01I_4$, but $H$ looks like four rows with only the top left entry 1 while $R$ has two rows. A $4\times4$ matrix $HP^-H^\top$ cannot be added to a $2\times2$ matrix $R$. If horizontal centre and radius are measured, **one consistent choice under that assumption** is
> $$
> H=\begin{bmatrix}1&0&0&0\\0&1&0&0\end{bmatrix},
> \quad R=\begin{bmatrix}0.28&0.0045\\0.0045&0.0045\end{bmatrix}.
> $$
> If only horizontal position is observed, use $H=[1,0,0,0]$ and $R=[0.28]$.

In lesson [12](/learn/cv/12-multi-object-tracking-en), SORT keeps a Kalman filter per bounding box. Our $(p,\dot p)$ becomes several such pairs for centre coordinates and area. Frame 1 above gives exactly that lesson's correction $10+0.75(12-10)=11.5$. With several people one also has to decide which detection belongs to which track before updating.

# Mean-shift

## Kernel density estimate (level B)

A Kalman filter needs a measurement. Suppose we are tracking a red shirt. In the new frame we see many red pixels but have no centre yet. Place a window around the old position. If red pixels cluster on the right, move the centre right, then **recompute in the new window**. That is the intuition behind mean-shift.

First ignore colour. Given $n$ positions $x_i$ in $d$ dimensions, estimate where they crowd together by putting a small bump of unit mass, a **kernel**, on each point and averaging. The width parameter $h>0$ is the **bandwidth**. Stretching each axis by $h$ requires dividing the height by $h^d$ to preserve mass. This gives the **kernel density estimate** (KDE)

$$
\hat f_h(y)=\frac{1}{nh^d}\sum_{i=1}^n
K\left(\frac{y-x_i}{h}\right).
$$

A local density peak is a **mode**. A small $h$ can give each point a peak. A large $h$ can merge clusters. To climb the slope we need the direction in which points exert more pull. For a radially symmetric kernel write $K(u)=c_d k(\|u\|^2)$, where $c_d$ normalises the mass. Set $r_i=\|y-x_i\|^2/h^2$ and $g(r)=-k'(r)$.

Take the gradient with respect to $y$. Each $r_i$ contributes $2(y-x_i)/h^2$. Moving the minus sign into $g$ leaves the direction term $\sum_i g(r_i)(x_i-y)$. Divide by the positive sum of weights to obtain a step in position units.

> [!def] Mean-shift vector
> $$
> m_h(y)=\frac{\sum_i x_i g(r_i)}{\sum_i g(r_i)}-y,
> \qquad y_{\rm new}=y+m_h(y).
> $$
> The vector is **the new mean minus the old centre**. The new centre is the weighted mean itself. Repeat until the step is small or the iteration limit is reached. A zero denominator leaves no direction to follow, so reacquire or widen the search.

- **Gaussian.** $k(r)=e^{-r/2}$ gives $g(r)=e^{-r/2}/2$. The factor $1/2$ cancels. Distant points still pull weakly.
- **Epanechnikov.** $k(r)=\max(0,1-r)$. Inside radius $h$, $g=1$, outside $g=0$. At the nondifferentiable boundary we choose to exclude ties. Thus the **KDE uses parabolic bumps**, while the shift takes the ordinary mean of the points inside.

## Mean-shift in 1D (level A)

> [!ex] By hand
> Take $1,2,3,4,4,9$, with two observations at 4. Use Epanechnikov, $h=2.4$, starting at $y=0.5$. In 1D, $K(u)=\frac34\max(0,1-u^2)$. Initially only 1 and 2 contribute to the KDE.
> $$
> \hat f_h(0.5)=\frac{3}{4(6)(2.4)}
> \left(2-\frac{0.5^2+1.5^2}{2.4^2}\right)\approx0.0816.
> $$

| $y$ | Inside window | Mean | $m_h(y)$ | $\hat f_h(y)$ |
|---|---|---|---|---|
| 0.5 | 1, 2 | 1.5 | +1 | 0.0816 |
| 1.5 | 1, 2, 3 | 2 | +0.5 | 0.1314 |
| 2 | 1, 2, 3, 4, 4 | 2.8 | +0.8 | 0.1700 |
| 2.8 | 1, 2, 3, 4, 4 | 2.8 | 0 | 0.1989 |

![The KDE has two peaks. The window moves from 0.5 to 1.5, 2 and 2.8. Both observations at 4 contribute while 9 stays outside.](figures/cv17k-modes-en.svg)

At $y=2$ the right endpoint is $4.4$, so both 4s have just entered. The sum $14$ divided by $5$ gives $2.8$. Another shift retains the same group and stops. Start at 9 and only 9 is visible, so we stay at the lower peak. Mean-shift is **local** and depends on the starting point.

## Colour histogram tracking (level B)

In an image, give priority to the object's colours and limit the influence of background near the window rim. The extracted Object Modeling, Target Candidate and Kernel slides retain only headings. Here we use the method of Comaniciu, Ramesh and Meer.

1. **Target model.** In the initial frame divide colours into bins. Each pixel contributes $k(r_i)$ to its bin, so central pixels contribute more. Divide by the total to obtain target histogram $q$.
2. **Target candidate.** Place the window at the old or predicted centre in the new frame. Compute histogram $p(y)$ the same way. Measure similarity by the **Bhattacharyya coefficient** $\rho(y)=\sum_b\sqrt{p_b(y)q_b}$. Identical histograms give 1, disjoint bins give 0.
3. **Weight.** A colour abundant on the shirt but scarce in the current window is valuable. The derivative of $\sqrt{p_bq_b}$ with respect to $p_b$ is $\frac12\sqrt{q_b/p_b}$. Dropping the common factor gives pixel weight $w_i=\sqrt{q_{b_i}/p_{b_i}(y)}$ for bin $b_i$. Evaluate only for bins contributing positive mass to the candidate.
4. **Shift.** Include colour weights in the mean-shift step, with $x_i$ the **pixel position**. Recompute the histogram at the proposed centre. If $\rho$ drops, try halving the step until it no longer drops or keep the old centre. Iterate until movement is small.

$$
y_{\rm new}=\frac{\sum_i x_i w_i g(r_i)}{\sum_i w_i g(r_i)}.
$$

![Three blue pixels and one red. The target histogram favours red. The red pixel at 3 pulls the centre right from 1.5 to about 2.14.](figures/cv17l-colour-en.svg)

> [!ex] A colour step by hand
> Use bin order red, blue. Let $q=(0.8,0.2)$. The entire row contains four pixels at $0,1,2,3$, the first three blue and the last red. At centre $1.5$, Epanechnikov $h=2.5$ gives contributions $0.64,0.96,0.96,0.64$. They sum to $3.2$, so $p=(0.2,0.8)$ and $\rho=0.4+0.4=0.8$.
> 
> Red gets $\sqrt{0.8/0.2}=2$, blue gets $0.5$. All four have $g=1$. The new centre is
> $$
> \frac{0.5(0+1+2)+2(3)}{3(0.5)+2}
> =\frac{15}{7}\approx2.143.
> $$
> Recomputing with the same four pixels gives a red fraction of about $0.301$ and $\rho\approx0.864$, so accept the step.

> [!key] Choose by what is unknown
> Mean-shift searches nearby by appearance and can lose a target that jumps outside the window or passes a similar background. A Kalman filter combines measurements with a motion model. A particle filter can keep several hypotheses, but resampling cannot recover a region missed by the entire cloud. One can centre a window on a Kalman prediction and use a reliable mean-shift centre as a measurement.

# An exam-style worked example

> [!ex] Problem
> A camera observes a flat court. A candidate map from the image to the reference view is
> $$
> H_c=\begin{bmatrix}2&0&2\\0&2&2\\0.5&0&1\end{bmatrix}.
> $$
> (a) Map the marker $(2,1)$ and write the two DLT rows for this exact correspondence.
> 
> (b) The measured reference point is $(3.6,2.8)$. Is it an inlier with strict threshold 1? With threshold 1.1?
> 
> (c) Estimate the RANSAC budget for a general homography with 40% outliers and confidence 0.99. Use the independent-draw approximation.
> 
> (d) In the reference view a player's horizontal position and velocity are estimated as $(5,1)^\top$. Use the one-frame constant-velocity model with no control, $P_0=I_2$, $Q=0$, $H=[1,0]$, $R=[2]$. The next position reading is 8. Compute the predicted state and covariance, gain, updated state and covariance.

## Solution

**(a)** Multiply $H_c(2,1,1)^\top=(6,4,2)^\top$. Divide by 2 to get $(3,2)$. Use $-3(2,1,1)$ in the first row and $-2(2,1,1)$ in the second.

$$
\begin{bmatrix}2&1&1&0&0&0&-6&-3&-3\\
0&0&0&2&1&1&-4&-2&-2\end{bmatrix}.
$$

**(b)** $d=\sqrt{0.6^2+0.8^2}=1$. Equality fails $d<1$ but passes $d<1.1$.

**(c)** Four pairs give $q=0.6^4=0.1296$. Dividing $\log(0.01)$ by $\log(0.8704)$ gives about $33.178$. Round up to **34** trials.

**(d)** $F$ adds velocity to position. With $P_0=I_2$ and $Q=0$, just multiply $FF^\top$.

$$
\hat x_1^-=\begin{bmatrix}6\\1\end{bmatrix},\qquad
P_1^-=\begin{bmatrix}2&1\\1&1\end{bmatrix}.
$$

The innovation is $8-6=2$ and $S_1=2+2=4$. Divide the first column by 4 and use both gain entries.

$$
K_1=\begin{bmatrix}0.5\\0.25\end{bmatrix},\quad
\hat x_1=\begin{bmatrix}6\\1\end{bmatrix}+2K_1
=\begin{bmatrix}7\\1.5\end{bmatrix}.
$$

$$
P_1=P_1^--K_1[2\ \ 1]
=\begin{bmatrix}1&0.5\\0.5&0.75\end{bmatrix}.
$$

> [!warn] Common mistakes
> - Measuring distance before dividing by $w'$, or reversing $H$ and $H^{-1}$.
> - Turning eight DoF into eight pairs or choosing three collinear points among the four.
> - Using $e^s$ for a clean sample when $e$ counts outliers, or rounding $N$ down.
> - Dropping $F^\top$, adding $R$ during prediction or reusing $P_0$ at frame 2.
> - Reporting the CSW index as a position or keeping the parent's weight on each copy.
> - Adding the entire new mean to the old centre. Add only the **shift vector**.

# Five self-check questions

Work on paper before opening the solutions.

1. Classify $(u,v)\mapsto(2u+v+3,v-1)$ by the least general family in this lesson. Write its matrix, give the family's DoF and test whether it preserves the right angle between the axes.
2. Write the DLT rows for $(2,-1)\to(4,3)$. Can four pairs determine a unique homography if three source points are collinear? Explain.
3. For an affine model, use $e=0.2$, $p=0.95$ and independent selections. Find $s$, the clean-sample probability and $N$. What happens if only two pairs are sampled?
4. Start from the updated frame 1 of the ball example, $\hat x_1=(11.5,2.5)^\top$ and $P_1$ as above. Keep $F,H,Q$ but take $R=[4]$ and $z_2=12$. Compute the new gain, state and covariance. Why does the position stay closer to 14?
5. Three equally weighted predicted particles at $1,3,7$ have likelihoods $0.2,0.3,0.5$. Compute the weighted mean and resample with $0.12,0.52,0.91$. Separately, use the original three positions as unweighted data for one Epanechnikov mean-shift step from $y=2.5$ with $h=2$. Give the shift and new centre.

> [!sol] Question 1
> $M=\begin{bmatrix}2&1&3\\0&1&-1\\0&0&1\end{bmatrix}$. The last row gives an affine map and the linear block has determinant 2. Unit axis vectors become $(2,0)$ and $(1,1)$, with dot product 2, losing the right angle. This rules out similarity and all narrower families. Affine has 6 DoF.

> [!sol] Question 2
> The last triples are $-4(2,-1,1)$ and $-3(2,-1,1)$.
> $$
> \begin{bmatrix}2&-1&1&0&0&0&-8&4&-4\\
> 0&0&0&2&-1&1&-6&3&-3\end{bmatrix}.
> $$
> No. If the three corresponding destinations are noncollinear there is no homography. If they are collinear and the data are consistent, the sample is degenerate and the mapping of the rest of the plane is underdetermined.

> [!sol] Question 3
> Affine has 6 unknowns and 2 equations per pair. We need $s=3$ noncollinear pairs. $q=0.8^3=0.512$, $N=\lceil\log(0.05)/\log(0.488)\rceil=\lceil4.176\rceil=5$. Two pairs give only 4 equations, insufficient for a general affine map even if both are inliers.

> [!sol] Question 4
> Prediction still gives $(14,2.5)^\top$, $P_2^-=\begin{bmatrix}4&2\\2&2.75\end{bmatrix}$. Only $R$ changes, so $S_2=4+4=8$, $K_2=(4,2)^\top/8$. Innovation $-2$ gives $\hat x_2=(13,2)^\top$.
> $$
> P_2=P_2^--\begin{bmatrix}2&1\\1&0.5\end{bmatrix}
> =\begin{bmatrix}2&1\\1&2.25\end{bmatrix}.
> $$
> The detector is less certain. Position gain drops from $0.8$ to $0.5$, moving only halfway towards 12.

> [!sol] Question 5
> Equal prior weights give normalised weights $0.2,0.3,0.5$. Mean $=0.2+0.9+3.5=4.6$. CSW $0.2,0.5,1$ gives indices $1,3,3$ and positions $1,7,7$, each with weight $1/3$.
> 
> For mean-shift, window $(0.5,4.5)$ contains 1 and 3. The mean is 2, the shift is $2-2.5=-0.5$, and the new centre is 2.

# Memory card

| Concept | Remember |
|---|---|
| Translation | 2 DoF, preserves displacement vectors |
| Rigid | 3 DoF, preserves lengths and angles |
| Similarity | 4 DoF, preserves angles and length ratios |
| Affine | 6 DoF, preserves parallelism and ratios along a line |
| Projective | 8 DoF, preserves collinearity and cross-ratio |
| Homogeneous | $x'\sim Hx$, divide by the last entry if nonzero |
| Panorama | One plane or pure rotation. Ratio test then geometric verification |
| DLT | $2n\times9$, four general-position pairs, last column of full $V$ |
| RANSAC | Sample $s$, fit, count $d<t$, repeat and refit |
| Trials | $q=(1-e)^s$, $N=\lceil\log(1-p)/\log(1-q)\rceil$ |
| Particle filter | Predict, weight by likelihood, normalise, resample by CSW |
| Adaptive template | Change on reliable matches. A fixed camera can use a background model |
| Kalman predict | $\hat x^-=F\hat x_{\rm old}+Bu$, $P^-=FP_{\rm old}F^\top+Q$ |
| Innovation | $y=z-H\hat x^-$, $S=HP^-H^\top+R$ |
| Gain | $K=P^-H^\top S^{-1}$ |
| Update | $\hat x=\hat x^-+Ky$, $P=(I-KH)P^-$ |
| Mean-shift | $g=-k'$, shift by weighted mean minus old centre |
| Colour | $w_i=\sqrt{q_{b_i}/p_{b_i}}$, check $\rho$ after shifting |

# Going further: inverse warping

This section is outside the lecturer's syllabus and is not examined.

After estimating $H$ we still need to **fill pixels**. Pushing each source pixel through $H$ and rounding can leave holes in an enlarged region. For instance $u'=2u$ sends columns $0,1,2$ to $0,2,4$. Nobody colours columns 1 and 3.

Visit each **destination** pixel $x'$ and ask which source should colour it, $x\sim H^{-1}x'$. Column 3 samples $u=1.5$. If columns 1 and 2 have intensities 60 and 100, linear interpolation gives $0.5(60)+0.5(100)=80$. In 2D, **bilinear interpolation** does this along rows then columns using four neighbours. Mark out-of-image samples separately to avoid blending them as black pixels.

# Going further: when should we resample?

This section is outside the lecturer's syllabus and is not examined.

If four particles already have equal weights, resampling may simply discard useful positions. If one carries almost all the weight, we spend predictions on many positions that contribute little. One way to measure concentration is the **effective sample size** estimated from normalised weights.

$$
N_{\rm eff}=\frac{1}{\sum_i w_i^2}.
$$

Four weights of $1/4$ give $1/(4/16)=4$. One weight of 1 gives $N_{\rm eff}=1$. Our table gives $1/(0.01+0.36+0.04+0.01)\approx2.38$. A rule to resample only when $N_{\rm eff}<N/2=2$ would skip this round. Carry the old weights into the next likelihood multiplication. After resampling, weights are uniform again but three copies at 4 still share one position. This number measures weight concentration alone.

# Further reading

- R. Hartley, A. Zisserman. *Multiple View Geometry in Computer Vision*, second edition, chapters 2 and 4 on projective geometry, DLT and robust estimation. See also their [Multiple View Geometry tutorial](https://www.robots.ox.ac.uk/~az/tutorials/tutoriala.pdf).
- D. Lowe. [Distinctive Image Features from Scale-Invariant Keypoints](https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf), 2004. Ratio test.
- M. A. Fischler, R. C. Bolles. *Random Sample Consensus: A Paradigm for Model Fitting with Applications to Image Analysis and Automated Cartography*, 1981. These [CMU slides](https://graphics.cs.cmu.edu/courses/15-463/2005_fall/www/Lectures/RANSAC.pdf) illustrate RANSAC for panoramas.
- M. S. Arulampalam et al. [A Tutorial on Particle Filters for Online Nonlinear/Non-Gaussian Bayesian Tracking](https://abbeel.berkeley.edu/cs287-fa12/optreadings/Arulampalam_etal_2002.pdf), 2002.
- G. Welch, G. Bishop. [An Introduction to the Kalman Filter](https://www.cs.unc.edu/~welch/media/pdf/kalman_intro.pdf). Predict, gain, update.
- D. Comaniciu, P. Meer. [Mean Shift: A Robust Approach Toward Feature Space Analysis](https://pages.cs.wisc.edu/~dyer/ai-qual/comaniciu-pami02.pdf), 2002.
- D. Comaniciu, V. Ramesh, P. Meer. [Kernel-Based Object Tracking](https://cecas.clemson.edu/~stb/ece847/internal/classic_vision_papers/comaniciu_tracking_pami2003.pdf), 2003.
