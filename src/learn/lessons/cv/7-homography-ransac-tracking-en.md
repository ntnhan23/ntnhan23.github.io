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
> See [0.1](/learn/cv/0-1-vectors-matrices) for matrices, vectors and least squares, [0.3](/learn/cv/0-3-probability-statistics) for probability, Gaussians and covariance, [1](/learn/cv/1-camera-calibration) for cameras and DLT, and [3](/learn/cv/3-corners-blobs) for keypoints. At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember the method. At **level C**, read for the main idea.

> [!tip] Roadmap
> Follow a square through five transformations. Use four corner pairs to recover a homography, then use RANSAC to find reliable pairs. For tracking, keep several hypotheses with a particle filter, work through two frames with a Kalman filter, then move a colour window with mean-shift. After the memory card, four sections go deeper. We fill gaps in the panorama with inverse warping, adjust the trial budget with adaptive RANSAC, derive the Kalman update by multiplying two Gaussians and decide when to resample particles.

# 2D transformations

## From the whole street to one window

In the overlap, a corner has coordinates $(u,v)$ in the first image and $(u',v')$ in the second. This pair is a **correspondence**. We want one rule that takes *every* point of the window from the first image to the second, even pixels with no descriptor.

Put a sheet of squared paper on a desk. Move it across the desk without turning it and the edges keep their directions. Turn it and the directions change but the lengths stay the same. View it at an angle and opposite edges can converge. Each extra change we allow costs us parameters to estimate. The number of independent continuous parameters is the number of **degrees of freedom** (DoF).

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

**Affine** frees all four entries of the top left block, subject to $ad-bc\ne0$. Add two translations for **6 DoF**. We can stretch each axis separately or shift lower rows sideways more than upper rows (**shear**).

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

## The four steps of panorama stitching

1. **Detect and describe.** Find keypoints. With SIFT from lesson [4](/learn/cv/4-sift-hog), each neighbourhood gets a vector describing local gradient directions, called a descriptor.
2. **Match.** Measure Euclidean distances between descriptors. Call the two smallest distances $d_1\le d_2$. Reject a match if $d_1/d_2>0.8$. With $3,5$ the ratio is $0.6$, so keep it. With $9,10$ it is $0.9$, so reject it because two windows look almost equally good. If both vanish, discard the ambiguous tie.
3. **Estimate.** Run DLT on groups of four matches selected by RANSAC. Score by position error in the image.
4. **Project.** Choose a common surface. For example, use image two as the reference, map image one onto it by $H$, then blend colours in the overlap. To map points of a region from image two back to image one, use $H^{-1}$.

> [!key] Two different tests
> The ratio test asks which patch looks closest and how ambiguous the choice is. RANSAC asks whether the proposed position agrees with the common motion. A close descriptor match can still pick the wrong floor.

# Direct Linear Transformation (DLT)

## From one pair to two rows (level A)

We know the pixels and want the nine entries of $H$. Multiply symbolically to see which numbers multiply each unknown. Stack by rows, $h=(h_1,\ldots,h_9)^\top$. For $(u,v)\to(u',v')$ we need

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

> [!warn] Different conventions
> We wrote the equation for $u'$ first and the one for $v'$ second. In section 4.1 of *Multiple View Geometry in Computer Vision*, Hartley and Zisserman start from the cross product $x'\times Hx=0$. For $x'=(u',v',1)^\top$, their first row is our second row with its sign reversed. Their second row is our first row.
>
> Try multiplying both of our rows by $-1$. This gives $[-u,-v,-1,0,0,0,uu',vu',u']$ and $[0,0,0,-u,-v,-1,uv',vv',v']$. Since the right side is zero, reversing the sign of an **entire row** or swapping the rows preserves the solutions of $Ah=0$. Reversing only the last three signs changes the equation.
>
> The destination point also has two useful representations. Writing $x'=Hx$ keeps the scale in $x'=(w'u',w'v',w')^\top$. Once we divide by $w'\ne0$ to write $x'=(u',v',1)^\top$, the relation is $x'\sim Hx$.

Stacking $n$ pairs gives a $2n\times9$ matrix $A$ and $Ah=0$. Each pair supplies two equations and $H$ has 8 DoF, so we need at least $8/2=4$ pairs. Each pair must identify the same scene point in both images. For four pairs to determine a unique homography, each view needs four distinct points with no three collinear. Four points along a roof edge cannot tell us where a point below the roof will go. Near collinearity also makes the fit sensitive to noise.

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
> If $d_i<t$, the pair is an **inlier** of this $H$, otherwise it is an **outlier**. The inliers form the **consensus set**.

Predict $(20,15)$ and measure $(22,17)$ to get $d=\sqrt8\approx2.83$. With $t=3$ pixels this counts. Measuring $(23,15)$ gives $d=3$, excluded by strict $<$. Choose $t$ for the expected localisation error at the working resolution. Too small loses good matches, too large lets the wrong floor vote.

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

## Example: steering a laser with a homography (level C)

Homographies are not only for panoramas. A photo of a corridor can be warped into a view straight from above, where the floor tiles are square again. This works because the floor is **one plane**, the first condition in the earlier section.

The same idea can steer a laser range finder. Six cones stand on the floor. For each cone we know its pixel $(x_1,x_2)$ in the image, measured from the image centre $O$ and therefore possibly negative. We also know its true floor coordinates $(z_3,z_1)$ measured by the laser in mm. Six pairs give 12 equations, more than the 8 unknowns, so we solve for $H$ by DLT with SVD. After that any floor pixel converts to true coordinates, and then to the angle the laser beam must turn to hit that point. First take the positive $z_3$ axis as the zero direction and assume the point lies ahead of the laser, with $z_3>0$.

$$
\begin{bmatrix}z_3\\z_1\\1\end{bmatrix}\sim
H\begin{bmatrix}x_1\\x_2\\1\end{bmatrix},
\qquad \theta=\arctan\frac{z_1}{z_3}.
$$

![Left, the image with pixels measured from the centre O. Right, the floor seen from above with the laser at the origin. The point (1200, 900) mm needs the beam turned by about 0.644 rad from the z3 axis.](figures/cv17m-laser-en.svg)

> [!ex] By hand
> Suppose $H$ times a pixel gives $(2400,1800,2)^\top$. Dividing by 2 gives $(z_3,z_1)=(1200,900)$ mm. The angle is $\arctan(900/1200)=\arctan0.75\approx0.644$ rad, about $36.9°$. If the point lies on the other side of the axis, $z_1=-900$, the angle is $-0.644$ rad.

> [!warn] From floor coordinates to the steering angle
> - The symbol $\sim$ reminds us to divide by the third coordinate before reading $z_3,z_1$. Skipping the division here gives the right ratio but doubles both distances.
> - The vector order is $(z_3,z_1)$ and the horizontal axis of the plot is $z_3$. Do not swap the numerator and denominator of the arctangent.
> - Suppose the device starts at the negative $z_3$ axis and counts turns towards positive $z_1$ as positive. The same ray now has angle $\arctan(-z_1/z_3)+\pi=\pi-\theta$. Here that gives $\pi-0.644\approx2.498$ rad. Check both the zero direction and the positive sense of rotation.
> - $\arctan$ only returns angles between $-\pi/2$ and $\pi/2$. If $z_3$ can be negative, use $\operatorname{atan2}(z_1,z_3)$ to keep the quadrant.
> - The height $z_2$ of the device above the floor affects the tilt of the beam. Its angle in the horizontal plane depends only on $z_3$ and $z_1$.

# Tracking and the particle filter

## From one face to several hypotheses

In a panorama we ask where the whole wall goes. Now take a video in which the wall stays still while a person turns and walks. Given the position $(x,y)$ and size $(m,n)$ of the face in frame 1, find **that same face** in frame 2 and then frame 3. This is single-object tracking.

The **state** $x_t$ contains what we want to know, for example face centre and width $(X,Y,b)$. A **measurement** $z_t$ is evidence in frame $t$, such as image colours. The **motion model** tells us where the object might go from its previous state. The **likelihood** $p(z_t\mid x_t)$ says how well a proposed state explains the observed image.

A person hidden behind a post could emerge on either side. The average of the two positions could land right on the post. We want to keep both possibilities alive until another image arrives.

> [!def] Particle filter
> A **particle** is a proposed state $x_t^{(i)}$ with weight $w_t^{(i)}\ge0$. Weights sum to 1. The cloud approximates the **posterior** $p(x_t\mid z_{1:t})$, the state distribution after seeing frames through $t$. Sum weights in a region to estimate the probability of finding the object there.

This is a Monte Carlo method, using random samples to approximate a distribution. It works with nonlinear motion models and non-Gaussian distributions with several peaks. This one idea goes by several names: Monte Carlo filter, survival of the fittest, Condensation (Isard and Blake, in vision), bootstrap filter, particle filter. We will compute the **bootstrap filter**, which also uses the motion model to draw new states.

## Why multiply by the likelihood?

Suppose prediction is complete. Before seeing the new frame, left and right have probabilities $0.8$ and $0.2$. The new image favours the right, with likelihoods $0.1$ and $0.6$ respectively. Bayes' rule from lesson 0.3 multiplies each prior probability by the corresponding likelihood, then divides by the total to get the posterior probability.

$$
P(\mathrm{right}\mid z_t)
=\frac{0.2(0.6)}{0.8(0.1)+0.2(0.6)}
=\frac{0.12}{0.20}=0.6.
$$

The right side started less likely and has now taken the lead. The weight and normalise steps below do the same calculation for a whole particle cloud.

## Initialisation and one cycle (level A)

Initialise $N=500$ particles around a known centre $(x_1,y_1)$. For each, draw independent $a,b$ uniformly on $[-1,1]$ and set $(X,Y)=(x_1+da,y_1+db)$. With centre $(40,30)$, $d=10$ and draw $(0.6,-0.2)$ we get $(46,28)$. Each weight is $1/500=0.002$. We can add width to the state and let it change as the person approaches.

1. **Predict.** Draw a new state from $p(x_t\mid x_{t-1}^{(i)},u_{t-1})$ for each old state. Here $u_{t-1}$ is a known control if available. For instance add the expected displacement and a random perturbation.
2. **Weight.** Compare each patch to a **template**, a reference crop of the face. A simple choice is the distance between mean intensities. Small distances should give high likelihoods, for instance $L_i=\exp(-d_i^2/(2\sigma^2))$. At $d_i=0$ we get $L_i=1$, at $d_i=2\sigma$ only $e^{-2}\approx0.135$. Set $\tilde w_i=w_{t-1}^{(i)}L_i$.
3. **Normalise.** Divide by the total, $w_i=\tilde w_i/\sum_j\tilde w_j$. Read out the result now. For the posterior mean use $\sum_i w_ix_t^{(i)}$. If the sum is zero, check numerical issues or reacquire the object over a wider area before dividing.
4. **Resample.** Draw $N$ times with replacement according to the weights. One state may get several copies while another disappears. Each copy starts with $1/N$. New process noise can send copies in different directions at the next prediction.

The usual pseudocode packs these four jobs into one loop over particles $i$. First pick a parent particle by the old weights (resample). Next draw a new state from the motion model (predict). Then set the weight to the likelihood and accumulate the weights into $\eta$. After the loop, divide every weight by $\eta$ (normalise). $S_t$ is the set of state and weight pairs at frame $t$.

> [!warn] When do we multiply by the old weight?
> Follow a particle across two frames. If we **resample before prediction**, a particle with a larger weight is more likely to become a parent. Each copy starts with weight $1/N$. Multiplying by its likelihood gives $L_i/N$. The common factor $1/N$ cancels during normalisation, so we can use $\tilde w_i=L_i$ directly. Multiplying by the parent's weight again would count the same information twice.
>
> If we skip resampling, each particle keeps its own weight. In **Sequential Importance Sampling** (SIS), drawing from the motion model then gives $\tilde w_i=w_{t-1}^{(i)}L_i$. Using $k$ as the frame index, we draw from $p(x_k\mid x_{k-1},u_{k-1})$. The control is just one input to the model. In both cases the tilde in $\tilde w_i$ marks a weight before normalisation. Resampling at the end of this frame or at the start of the next is the same draw.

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

**CSW** means cumulative sum of weights, $C_k=\sum_{i=1}^k w_i$. Divide a unit ruler into four intervals of lengths equal to the weights. Draw $u$ uniformly in $[0,1)$ and take the first index with $C_k>u$. For instance $u=0.66$ passes $0.1$ but falls short of $0.7$, selecting $k=2$ at position 4. This rule is also written as $t=\arg\min_k\{CSW(k)>u_i\}$. That $t$ is the index of the chosen particle, not time.

For $0.14,0.40,0.66,0.84$ the indices are $2,2,2,3$. The new cloud is $4,4,4,6$, each weight $0.25$. Its mean is $4.5$. Random sampling caused the change from $4.6$, which is why we usually read the mean before resampling.

## Adaptive templates and background detection (level B)

As the head turns from $23°$ to $45°$, one cheek can disappear. If every particle is compared with one frontal view, adding particles cannot fix a poor template.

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

Let $x_t$ be the true state and $z_t$ the measurement. Two things can go wrong between frames. The ball may depart from steady motion. Even for perfectly steady motion, finite resolution or an ambiguous background can mislead the detector. The motion **model** carries forward the uncertainty in the previous state and adds process noise $w_{t-1}$. A separate noise term $v_t$ describes errors in the **measurement**. Keeping these sources separate lets us tell the filter how uncertain each one is. Write one equation for the motion and one for the detector.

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

> [!warn] Different conventions
> In *An Introduction to the Kalman Filter*, Welch and Bishop also use $x$ for the state, $z$ for the measurement and $H$ for the measurement matrix. They call the state transition matrix $A$ where we use $F$. Unlike the homography earlier in this lesson, the Kalman measurement matrix $H$ can be rectangular. Each row specifies one quantity the detector measures.
>
> To prepare for the ball tracker, rewrite the two equations with state $a_i$ and measurement $x_i$. They become $a_i=Aa_{i-1}+Bu_{i-1}+w_{i-1}$ and $x_i=Ha_i+v_i$. Match the variables by their roles. Here $a_i$ corresponds to $x_t$, **$x_i$ corresponds to $z_t$** and $A=F$. If the control has the same effect in every frame, write $C=Bu_{i-1}$.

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
> With $n$ state components and $m$ measurements, $F,P,Q$ are $n\times n$, $H$ is $m\times n$, $S,R$ are $m\times m$ and $K$ is $n\times m$. Every $P$ on the right side of the gain and update formulas is the **prior** $P_t^-$.

Now write the loop for state $a_i$. Use a bar for the prior, so $\bar a_i=\hat x_t^-$ and $\bar P_i=P_t^-$. After observing $x_i$ we have a posterior with mean $\hat a_i$ and covariance $P_i$. Substituting the expressions for $S_t$ and $y_t$ into the gain and update leaves five lines. The first two give the prediction and the last three give the correction.

$$
\begin{aligned}
\bar a_i&=A\hat a_{i-1}+C,\\
\bar P_i&=AP_{i-1}A^\top+Q,\\
K_i&=\bar P_iH^\top(H\bar P_iH^\top+R)^{-1},\\
\hat a_i&=\bar a_i+K_i(x_i-H\bar a_i),\\
P_i&=\bar P_i-K_iH\bar P_i.
\end{aligned}
$$

![The Kalman filter loop. Predict uses the model and Q to produce the prior. Update uses the measurement z and R to produce the posterior. The posterior returns as the starting point for the next frame.](figures/cv17o-loop-en.svg)

To start, choose $A,H,C$ to describe how the object moves and what the detector measures. Set $\hat a_0,P_0$ and choose $Q,R$. In frame 1 predict both the mean and the covariance. Once we have $\bar P_1=AP_0A^\top+Q$, we can compute $K_1$ even before the detector returns $x_1$. When $x_1$ arrives, update and carry the result into frame 2.

> [!warn] Three checks on the recursion
> - If the detector always measures the same quantities in the same way, one fixed $H$ suffices. If the measurement model changes with time, use $H_i$ and $H_i^\top$ from the **same frame** throughout the gain and update.
> - Initialise the pair $\hat a_0,P_0$. A bar marks the result of applying the motion model. Starting from $\hat a_0$, predict $\bar a_1$, then use the first measurement to obtain $\hat a_1$.
> - For an unbiased estimate, $P_i=E[(a_i-\hat a_i)(a_i-\hat a_i)^\top]$. Each diagonal entry is the error variance for one state component. Their sum is the mean squared error of the whole vector. Choose $K_i$ to minimise this sum. For a single state component, we can find the gain with one derivative.

## Why this gain? (level B)

Estimate only position with $H=1$. If we use fraction $1-k$ of the prediction and fraction $k$ of the measurement, independent errors give updated variance

$$
P(k)=(1-k)^2P^-+k^2R.
$$

Setting the derivative $-2(1-k)P^-+2kR=0$ gives $k=P^-/(P^-+R)$, exactly the scalar version of the matrix formula. With $P^-=3$, $R=1$, take $3/4$ of the difference, moving from 10 to $11.5$. If $R=9$, take only $1/4$, reaching $10.5$. This zero-to-one rule is for a direct scalar measurement. Entries of a general gain matrix need not obey it.

![Same prediction at 10 and observation at 12. Raising R from 1 to 9 shifts the posterior from 11.5 to 10.5 and broadens it.](figures/cv17i-gain-en.svg)

> [!warn] What does the Kalman filter minimise?
> The filter needs the motion and measurement models ($F$, $H$), their noise covariances ($Q$, $R$) and the initial conditions ($\hat x_0$, $P_0$). Under the linear Gaussian assumptions above with correct statistics, the update gives the **conditional mean** of the state given all measurements through the current frame. This estimate minimises mean squared error.
>
> With only first and second moments and the appropriate uncorrelated errors, the guarantee holds within the class of affine estimators. For instance, if the detector locks onto a different ball, its errors may be large and point the same way for several frames. Increasing $R$ reduces the influence of a reading in the scalar calculation, but we still need to check which ball the detector found.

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

## The 2D Ball Tracking example (level B)

We end the Kalman part with a concrete problem: given a time-ordered image sequence and the ball's position in one image, track the ball. The image is 2D but we assume the ball is always visible and moves horizontally in one direction, so one coordinate is enough. To use a Kalman filter we must answer two questions: what goes into the state, and where the measurement comes from. Choose the state $a=(x,r,\dot x,\ddot x)^\top$ for horizontal centre, radius, velocity and acceleration. The measurement comes from matching the ball near its predicted position.

Read the one-frame matrix row by row. Row one is $x'=x+\dot x$. Row two keeps the radius. Row three is $\dot x'=\dot x+\ddot x$. Row four keeps the acceleration.

$$
A=\begin{bmatrix}
1&0&1&0\\0&1&0&0\\0&0&1&1\\0&0&0&1
\end{bmatrix},\qquad \bar a_i=A\hat a_{i-1}+C.
$$

For example $\hat a=(10,3,2,1)^\top$ gives $(12,3,3,1)^\top$ before adding $C$. The example uses $C=(0,0,0,6)^\top$. Adding that column makes the new acceleration $1+6=7$, and it grows by 6 at every frame.

> [!warn] Check the state, time step and measurement
> - **State.** The $4\times4$ matrix $A$ needs all four components in the right order. Without velocity, the first row could no longer tell us how far the centre moves. Read the last row after adding $C$ to get $\ddot x'=\ddot x+6$. The 6 is an increment per frame. If it were an upper bound on acceleration, the very first result of 7 would violate it.
> - **Time step.** Row one uses $x'=x+\dot x$, a unit Euler step with the velocity at the start of the frame. If acceleration stays constant throughout the interval, the average velocity is $\dot x+\ddot x/2$. Exact kinematics then give $x'=x+\dot x+\ddot x/2$, with first row $[1,0,1,1/2]$. The centre would reach $12.5$ instead of 12.
> - **Measurement.** Set $P_0=100I_4$ and $Q=0.01I_4$ for the four state components. The number of rows of $H$ depends on how many quantities we measure. A $4\times4$ matrix $H$ would give a $4\times4$ product $HP^-H^\top$, which cannot be added to a $2\times2$ matrix $R$. When the detector measures horizontal centre and radius, the two rows of $H$ pick out the first two state components. One possible choice is
> $$
> H=\begin{bmatrix}1&0&0&0\\0&1&0&0\end{bmatrix},
> \quad R=\begin{bmatrix}0.28&0.0045\\0.0045&0.0045\end{bmatrix}.
> $$
> If only horizontal position is observed, use $H=[1,0,0,0]$ and $R=[0.28]$.

$P_0=100I_4$ is far larger than $R$, meaning we start out knowing almost nothing about the state and will trust the first reading almost completely. Try it with $H=[1,0,0,0]$. Row one of $A$ is $[1,0,1,0]$, so the top left entry of $\bar P_1$ is $100(1^2+1^2)+0.01=200.01$. The position gain is $200.01/(200.01+0.28)\approx0.9986$, almost a jump straight to the measurement. After a few frames $P$ shrinks and the gain falls.

In lesson [12](/learn/cv/12-multi-object-tracking), SORT keeps a Kalman filter per bounding box. Our $(p,\dot p)$ becomes several such pairs for centre coordinates and area. Frame 1 above gives exactly that lesson's correction $10+0.75(12-10)=11.5$. With several people one also has to decide which detection belongs to which track before updating.

# Mean-shift

## Moving towards the crowd (level A)

A Kalman filter needs a measurement. Suppose we are tracking a red shirt. In the new frame we see many red pixels but have no centre yet. Place a window around the old position. If red pixels cluster on the right, move the centre right, then **recompute in the new window**. Repeat until the window stops moving. That is mean-shift. In general, mean-shift is an iterative algorithm that shifts a point to the average of the data points in its neighbourhood, useful for clustering, mode seeking, density estimation and tracking.

First ignore colour and keep only positions. We have $n$ data points $x_i$ in $d$ dimensions. We stand at $x$ and want the average of the nearby points. We need a function that says how much each point counts depending on how far it is from $x$. That function is the **kernel** $K$.

> [!def] Sample mean and mean shift
> $$
> m(x)=\frac{\sum_{i=1}^n K(x-x_i)\,x_i}{\sum_{i=1}^n K(x-x_i)}.
> $$
> $m(x)$ is the **sample mean** at $x$ with kernel $K$. The difference $m(x)-x$ is the **mean shift**. The algorithm iterates $x\leftarrow m(x)$ and stops when $m(x)=x$. The sequence $x,m(x),m(m(x)),\ldots$ is the **trajectory** of $x$.

The simplest kernel is the **flat kernel**: $K=1$ if the data point lies within $h$ of $x$, and 0 otherwise. Then $m(x)$ is the ordinary mean of the points inside the window. The radius $h$ is the **bandwidth**. An empty window makes the denominator zero and leaves no direction to follow, so widen the window or search again.

One more idea: if sample means are computed at several points, each iteration updates all of them simultaneously. That is how mean-shift does clustering. Let every point move, and the points that stop at the same place belong to the same cluster.

## Mean-shift in 1D (level A)

> [!ex] By hand
> Take the data $1,2,3,4,4,9$, with two observations at 4. Use the flat kernel with $h=2.4$, starting at $x=0.5$. At each step list the points within $2.4$ of $x$, average them, and move $x$ there.

| $x$ | Inside window | $m(x)$ | $m(x)-x$ |
|---|---|---|---|
| 0.5 | 1, 2 | 1.5 | +1 |
| 1.5 | 1, 2, 3 | 2 | +0.5 |
| 2 | 1, 2, 3, 4, 4 | 2.8 | +0.8 |
| 2.8 | 1, 2, 3, 4, 4 | 2.8 | 0 |

![The curve on top is the point density, explained in the next section. The window moves from 0.5 to 1.5, 2 and 2.8. Both observations at 4 contribute while 9 stays outside.](figures/cv17k-modes-en.svg)

At $x=2$ the right endpoint is $4.4$, so both 4s have just entered. The sum $14$ divided by $5$ gives $2.8$. Another shift keeps the same group, so $m(x)=x$ and we stop. The trajectory is $0.5,1.5,2,2.8$. Start at 9 and only 9 is visible, so we stay there. Mean-shift is **local** and the result depends on the starting point.

## Kernels and profiles (level B)

The flat kernel treats every point in the window alike. We may want points near the centre to count more than points at the rim. The usual kernels depend only on the distance to the centre, so we write

$$
K(x)=k(\|x\|^2).
$$

The one-variable function $k$ is the **profile** of $K$. We require $k$ to be nonnegative, nonincreasing (a farther point must not count more), piecewise continuous and of finite integral. With a bandwidth $h$, replace $x$ by $(x-x_i)/h$. Let $r$ be the squared distance divided by $h^2$. The three common kernels are

| Kernel | $K(x)$ | Profile $k(r)$ |
|---|---|---|
| Flat | 1 if $\lVert x\rVert\le1$, otherwise 0 | 1 if $r\le1$ |
| Epanechnikov | $\frac{d+2}{2C_d}(1-\lVert x\rVert^2)$ if $\lVert x\rVert\le1$ | $\frac{d+2}{2C_d}(1-r)$ if $r\le1$ |
| Gaussian | $(2\pi)^{-d/2}e^{-\lVert x\rVert^2/2}$ | $(2\pi)^{-d/2}e^{-r/2}$ |

$C_d$ is the volume of the unit sphere in $d$ dimensions. In 1D that is the length of $[-1,1]$, so $C_1=2$ and $K_E(x)=\frac34(1-x^2)$. In 2D, $C_2=\pi$ and $K_E(x)=\frac2\pi(1-\|x\|^2)$. These constants give the kernel unit mass.

Finally, define a second kernel $G(x)=g(\|x\|^2)$ with

$$
g(r)=-\frac{dk(r)}{dr}.
$$

The minus sign makes $g\ge0$, because $k$ is nonincreasing. The Epanechnikov profile is a straight descending line, so $g$ is constant inside the radius and 0 outside. In other words, **the $g$ of Epanechnikov is the flat kernel**. For the Gaussian, $g(r)=\frac12k(r)$, again a Gaussian.

![The profile k is solid, g equal to minus the derivative of k is dashed, constants dropped. The Epanechnikov profile has a constant slope, so g is flat. The Gaussian profile gives a Gaussian g.](figures/cv17n-kernels-en.svg)

## Why does averaging climb to a peak? (level B)

Why do we need $g$? Because it tells us what mean-shift is climbing. To see where points crowd together, put a small bump shaped like the kernel $K$ on each data point and add them up. This is the **kernel density estimate** (KDE)

$$
\hat f(x)=\frac{1}{nh^d}\sum_{i=1}^n
k\left(\left\|\frac{x-x_i}{h}\right\|^2\right).
$$

Dividing by $h^d$ keeps each bump at unit mass when it is stretched. A local peak of $\hat f$ is a **mode**. A small $h$ can give each point its own peak, a large $h$ can merge two clusters into one.

To climb to a peak, follow the gradient. Set $r_i=\|x-x_i\|^2/h^2$. The derivative of $r_i$ with respect to $x$ is $2(x-x_i)/h^2$ and the derivative of $k$ is $-g$, so

$$
\nabla\hat f(x)=\frac{2}{nh^{d+2}}\sum_i g(r_i)\,(x_i-x).
$$

Split the sum into two factors.

$$
\sum_i g(r_i)\,(x_i-x)=\Big(\sum_i g(r_i)\Big)\big(m_g(x)-x\big).
$$

Here $m_g(x)$ is the sample mean computed with the kernel $G$. The first factor is positive. So **the mean shift computed with $g$ points along the gradient of the KDE built with $k$**. Each step $x\leftarrow m_g(x)$ is a step uphill. The step is automatically long where points are sparse and shortens near the peak, with no learning rate to choose.

Check this on the 1D example. The flat kernel is the $g$ of Epanechnikov, so the four steps in the table climb the Epanechnikov KDE with $h=2.4$. At $x=0.5$ only 1 and 2 contribute.

$$
\hat f(0.5)=\frac{3}{4(6)(2.4)}
\left(2-\frac{0.5^2+1.5^2}{2.4^2}\right)\approx0.0816.
$$

The same calculation at $1.5$, $2$ and $2.8$ gives $0.1314$, $0.1700$ and $0.1989$. The density rises at every step, and $2.8$ is indeed the peak of the curve in the figure. Starting at 9 we stay on the lower peak, $\hat f(9)\approx0.0521$.

> [!warn] Which kernel goes into the average?
> In the definition of $m(x)$, $K(x-x_i)$ stands for the weight used in the average. When we start from a KDE, there are two jobs to distinguish. The kernel $K$ with profile $k$ determines how much each point contributes to the **density**. To find the **direction of motion** we differentiate, so the weights in the average come from the kernel $G$ with profile $g=-k'$.
>
> With Epanechnikov, a point near the centre contributes more to the density than one near the rim. Yet the slope of $k$ is the same at both locations inside the window. The two points therefore get equal weights in $m_g(x)$, just as if we had used a flat kernel directly in $m(x)$. For a Gaussian, $g$ is proportional to $k$, so the nearer point carries more weight in both calculations.
>
> The Gaussian is a popular choice for KDE. Epanechnikov has an optimality property in one dimension. For a sufficiently smooth density and a bandwidth optimised for each kernel, it minimises asymptotic mean integrated squared error among nonnegative second-order kernels. This criterion integrates the expected squared error over the whole domain in the large-sample limit.

## Mean-shift tracking with colour histograms (level A)

Back to the red shirt. The method of Comaniciu, Ramesh and Meer has three ideas: model the object by its colour distribution, find the object in a new frame by matching colour distributions, and use mean-shift to move the window to the best match. So we need three things: the histogram of the model, the histogram at the position being tested, and a similarity measure between two histograms.

**Object model.** In the first frame take the object's pixels, put the origin at the object centre and rescale so the radius is 1 (that is, $h=1$). Call the pixel locations $x_i$ for $i=1,\ldots,n$. Divide colours into $m$ bins, with $b(x_i)$ the bin of the colour at pixel $x_i$. Pixels at the rim are likely to be background, so each pixel contributes $k(\|x_i\|^2)$ instead of a full vote, more near the centre. The probability of colour $u$ in the model is

$$
q_u=C\sum_{i=1}^n k(\|x_i\|^2)\,\delta(b(x_i)-u),
\qquad C=\Big[\sum_{i=1}^n k(\|x_i\|^2)\Big]^{-1}.
$$

$\delta$ is the Kronecker delta, $\delta(a)=1$ if $a=0$ and 0 otherwise. It does one job: it selects the pixels that fall in bin $u$. The constant $C$ makes the $q_u$ sum to 1.

**Target candidate.** In the new frame place a window of radius $h$ at position $y$. Call the pixels in the window $y_i$ for $i=1,\ldots,n_h$. Do exactly the same, except that distances are measured to $y$ and divided by $h$.

$$
p_u(y)=C_h\sum_{i=1}^{n_h}
k\left(\left\|\frac{y-y_i}{h}\right\|^2\right)\delta(b(y_i)-u).
$$

$C_h$ is the reciprocal of the sum of those $k$ values.

**Similarity.** Use the **Bhattacharyya coefficient**

$$
\rho(p(y),q)=\sum_{u=1}^m\sqrt{p_u(y)\,q_u}.
$$

Since the $p_u$ sum to 1, the vector $(\sqrt{p_1},\ldots,\sqrt{p_m})$ has length 1, and so does the vector for $q$. So $\rho$ is the dot product of two unit vectors, the **cosine** of the angle between them. Identical histograms give $\rho=1$, histograms with no common bin give $\rho=0$. Tracking means finding the $y$ that maximises $\rho$ in each frame, and that $y$ is the location of the target.

**How hard does each pixel pull?** A colour that is abundant on the shirt ($q_u$ large) but still scarce in the current window ($p_u(y)$ small) says the window should move towards pixels of that colour. The derivative of $\sqrt{p_uq_u}$ with respect to $p_u$ is $\frac12\sqrt{q_u/p_u}$. Dropping the common factor, pixel $y_i$ in bin $u=b(y_i)$ gets the weight

$$
w_i=\sqrt{\frac{q_u}{p_u(y)}}.
$$

Near the current centre, use the derivative above to approximate the change in $\rho$ as the histogram changes. The part that depends on the new position looks like a KDE over pixel locations, each pixel carrying weight $w_i$. We climb this KDE by mean-shift with $g$. Since this step uses an approximation, we will check the actual value of $\rho$ at the new centre.

**Tracking algorithm.** Given the model $\{q_u\}$ and the target location $y$ in the previous frame, the algorithm has six steps.

1. Use $y$ as the initial location in the current frame.
2. Compute $\{p_u(y)\}$ and $\rho(p(y),q)$.
3. Compute the weights $w_i$ and apply mean shift to get the new location $z$ by the formula below.
4. Compute $\{p_u(z)\}$ and $\rho(p(z),q)$.
5. While $\rho(p(z),q)<\rho(p(y),q)$, back off half a step, $z\leftarrow\frac12(y+z)$.
6. If $\|z-y\|$ is small enough, stop. Otherwise set $y\leftarrow z$ and go to step 1.

$$
z=\frac{\sum_{i=1}^{n_h} w_i\,g(r_i)\,y_i}
{\sum_{i=1}^{n_h} w_i\,g(r_i)},
\qquad r_i=\left\|\frac{y-y_i}{h}\right\|^2.
$$

> [!warn] Why does step 3 need both weights?
> Imagine changing the pixel colours while keeping their positions fixed. The distances to the centre stay the same, so $g(r_i)$ stays the same. If we computed only $z=\sum_i g(r_i)\,y_i\big/\sum_i g(r_i)$, even changing the shirt colour would leave $z$ unchanged. With a flat $g$ and pixels arranged symmetrically around $y$, each pixel on the left has a partner equally far to the right. Their mean position is still $y$.
>
> In *Kernel-Based Object Tracking*, Comaniciu, Ramesh and Meer also use the colour weight $w_i=\sqrt{q_u/p_u(y)}$. Two pixels equally far from the centre can now pull with different strengths. The numerator multiplies each position by $w_i g(r_i)$ and the denominator sums those same weights to give a weighted mean.

Step 3 only considers the pixels in a window whose size follows $h$. Step 5 checks whether the match improved. In the authors’ tests, the coefficient failed to increase in only about 0.1% of the cases. Steps 5 and 6 can stop when $y$ and $z$ round to the same pixel. To track an object that changes size, vary the radius $h$. The original paper reruns with $h$ larger and smaller by 10% and keeps the value with the largest $\rho$.

![Three blue pixels and one red. The target histogram favours red, so the red pixel has weight 2 and the blue ones 0.5. The red pixel at 3 pulls the centre from y equal to 1.5 to z near 2.143.](figures/cv17l-colour-en.svg)

> [!ex] One round of the algorithm by hand
> Use bin order red, blue. The model has $q=(0.8,0.2)$. One row holds four pixels at $y_i=0,1,2,3$, the first three blue and the last red. The old centre is $y=1.5$, $h=2.5$, with the Epanechnikov profile $k(r)=1-r$ (the constant cancels in $C_h$).
> 
> **Step 2.** $r_i=(y-y_i)^2/h^2$ is $0.36,0.04,0.04,0.36$ in turn, so $k(r_i)$ is $0.64,0.96,0.96,0.64$, summing to $3.2$. Only the last pixel is in the red bin, so $p=(0.64/3.2,\,2.56/3.2)=(0.2,0.8)$. Then $\rho=\sqrt{0.2(0.8)}+\sqrt{0.8(0.2)}=0.8$.
> 
> **Step 3.** The red pixel has $w=\sqrt{0.8/0.2}=2$ and each blue pixel has $w=\sqrt{0.2/0.8}=0.5$. All four are inside the window, so $g=1$.
> $$
> z=\frac{0.5(0+1+2)+2(3)}{3(0.5)+2}
> =\frac{7.5}{3.5}=\frac{15}{7}\approx2.143.
> $$
> **Steps 4 and 5.** Recomputing the histogram at $z$ with the same four pixels, the red fraction rises to about $0.301$ and $\rho\approx0.864>0.8$. No backing off.
> 
> **Step 6.** $\|z-y\|\approx0.64$ pixels, not small enough yet. Set $y\leftarrow2.143$ and iterate. Giving all four pixels equal colour weights would give $z=(0+1+2+3)/4=1.5$, and the window would not move at all.

> [!key] Choose by what is unknown
> Mean-shift searches nearby by appearance and can lose a target that jumps outside the window or passes a similar background. A Kalman filter combines measurements with a motion model. A particle filter can keep several hypotheses, but resampling cannot recover a region missed by the entire cloud. One can centre a window on a Kalman prediction and use a reliable mean-shift centre as a measurement.

# A full worked problem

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
> - Adding all of $m(x)$ to $x$. The new position is $m(x)$ itself, and the mean shift is the difference $m(x)-x$.
> - Dropping the weight $w_i$ in the colour shift, or inverting it to $\sqrt{p_u/q_u}$.
> - Swapping $z_1$ and $z_3$ in the arctangent of the laser example, or forgetting to divide by the third coordinate.

# Five self-check questions

Work on paper before opening the solutions.

1. Classify $(u,v)\mapsto(2u+v+3,v-1)$ by the least general family in this lesson. Write its matrix, give the family's DoF and test whether it preserves the right angle between the axes.
2. Write the DLT rows for $(2,-1)\to(4,3)$. Can four pairs determine a unique homography if three source points are collinear? Explain.
3. For an affine model, use $e=0.2$, $p=0.95$ and independent selections. Find $s$, the clean-sample probability and $N$. What happens if only two pairs are sampled?
4. Start from the updated frame 1 of the ball example, $\hat x_1=(11.5,2.5)^\top$ and $P_1$ as above. Keep $F,H,Q$ but take $R=[4]$ and $z_2=12$. Compute the new gain, state and covariance. Why does the position stay closer to 14?
5. Three equally weighted predicted particles at $1,3,7$ have likelihoods $0.2,0.3,0.5$. Compute the weighted mean and resample with $0.12,0.52,0.91$. Separately, use the original three positions as data for one mean-shift step from $x=2.5$ with a flat kernel of radius $h=2$. Give the sample mean $m(x)$ and the mean shift.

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
> For mean-shift, the window from $0.5$ to $4.5$ contains 1 and 3. The sample mean is $m(x)=(1+3)/2=2$, the mean shift is $m(x)-x=2-2.5=-0.5$, and the new position is 2.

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
| Kalman filter with state $a_i$ | $\bar a,\bar P$ are the prior, $\hat a,P$ the posterior, $x_i$ the measurement |
| Mean-shift | $m(x)$ is the mean weighted by $K(x-x_i)$. Iterate $x\leftarrow m(x)$ until $m(x)=x$ |
| Kernel | $K(x)=k(\lVert x\rVert^2)$, $g=-k'$. Epanechnikov gives a flat $g$ |
| Colour model | $q_u$ and $p_u(y)$ are histograms weighted by $k$. $\rho=\sum_u\sqrt{p_uq_u}$ |
| Colour shift | $w_i=\sqrt{q_u/p_u(y)}$, $z$ is the weighted mean. If $\rho$ drops, $z\leftarrow(y+z)/2$ |
| Laser | $(z_3,z_1,1)^\top\sim H(x_1,x_2,1)^\top$, $\theta=\arctan(z_1/z_3)$ |

# Going deeper: inverse warping

After estimating $H$ we still need to **fill pixels**. Pushing each source pixel through $H$ and rounding can leave holes in an enlarged region. For instance $u'=2u$ sends columns $0,1,2$ to $0,2,4$. Nobody colours columns 1 and 3.

Visit each **destination** pixel $x'$ and ask which source should colour it, $x\sim H^{-1}x'$. Column 3 samples $u=1.5$. If columns 1 and 2 have intensities 60 and 100, linear interpolation gives $0.5(60)+0.5(100)=80$. In 2D, **bilinear interpolation** does this along rows then columns using four neighbours. Mark out-of-image samples separately to avoid blending them as black pixels.

# Going deeper: adaptive RANSAC

The formula for $N$ needs the outlier fraction $e$, but we rarely know $e$ before running. Hartley and Zisserman's book lets RANSAC estimate it. Start pessimistically with $N=\infty$. Whenever a model beats the inlier record, set $e$ to 1 minus the inlier fraction just reached and recompute $N$. Stop when the number of trials done reaches the current $N$.

Take 100 matches, $s=4$, $p=0.99$. Trial 3 finds 40 inliers, so $e=0.6$, $q=0.4^4=0.0256$ and $N=\lceil177.6\rceil=178$. Trial 12 finds 70 inliers, so $e=0.3$, $q=0.7^4=0.2401$ and $N=\lceil16.8\rceil=17$. We stop at trial 17. The inlier record can only rise, so $N$ can only fall, and we never had to guess $e$ in advance.

Another improvement changes the scoring. Plain RANSAC only counts votes, so a match off by 0.1 pixel and one off by 2.9 pixels count the same. MSAC by Torr and Zisserman (2000) sums $\min(d_i^2,t^2)$ over all matches and keeps the model with the smallest total. Tighter inliers are rewarded, while each outlier pays a fixed penalty $t^2$.

# Going deeper: the Kalman filter is a Bayes filter with Gaussians

The particle filter and the Kalman filter look different but both do the two jobs of a **Bayes filter** (Thrun, Burgard and Fox, *Probabilistic Robotics*). Predict pushes the old distribution through the motion model. Update multiplies by the likelihood and normalises, the same computation as $0.12/0.20$ in the particle section. A particle filter stores the distribution as samples. A Kalman filter stores it as one Gaussian, and with linear models both jobs return a new Gaussian.

Return to the scalar example. The prior is a Gaussian with mean 10 and variance 3. The likelihood of the reading 12 is a Gaussian around 12 with variance $R=1$. The product of two Gaussians is a Gaussian. The easiest way to remember it uses **precision**, the reciprocal of variance. Precisions add, and the new mean is the average of the two means weighted by precision.

$$
\frac1P=\frac13+\frac11=\frac43,\qquad
\hat x=\frac{\frac13(10)+\frac11(12)}{\frac43}=11.5.
$$

So $P=0.75$ and $\hat x=11.5$, matching $K=3/4$ above: $10+0.75(2)=11.5$ and $(1-0.75)3=0.75$. The Kalman gain is another way of writing the product of two Gaussians. The figure with two bell curves in the gain section draws exactly this product. Because precisions only add, the updated variance is always smaller than both the prior variance and the measurement variance.

Prediction does the opposite. Adding independent noise makes variances **add**, $P^-=P+Q$ when $F=1$. The whole filter is like breathing: predict lets the distribution swell, update makes it shrink.

With nonlinear models the predicted distribution is no longer Gaussian. The extended Kalman filter (EKF) approximates by replacing $F$ and $H$ with Jacobians at the current estimate. When the distribution has several peaks we go back to the particle filter.

# Going deeper: when should we resample?

If four particles already have equal weights, resampling may simply discard useful positions. If one carries almost all the weight, we spend predictions on many positions that contribute little. One way to measure concentration is the **effective sample size** estimated from normalised weights.

$$
N_{\rm eff}=\frac{1}{\sum_i w_i^2}.
$$

Four weights of $1/4$ give $1/(4/16)=4$. One weight of 1 gives $N_{\rm eff}=1$. Our table gives $1/(0.01+0.36+0.04+0.01)\approx2.38$. A rule to resample only when $N_{\rm eff}<N/2=2$ would skip this round. Carry the old weights into the next likelihood multiplication. After resampling, weights are uniform again but three copies at 4 still share one position. This number measures weight concentration alone.

Two failures sit at the two extremes. Without resampling, after a few frames almost all the weight sits on one particle, called **degeneracy**. Resampling too often leaves only a few distinct positions in the cloud, called **sample impoverishment**. One way to remove needless randomness is **systematic resampling**, the low-variance sampler in Thrun's book. Draw a single $u_0$ uniformly in $[0,1/N)$ and use the $N$ evenly spaced pointers $u_0+j/N$. With the table above and $u_0=0.1$, the four pointers are $0.1,0.35,0.6,0.85$, giving indices $2,2,2,3$. The particle with weight $0.6$ is guaranteed 2 or 3 copies out of 4 and cannot vanish by bad luck.

# Further reading

- R. Hartley, A. Zisserman. *Multiple View Geometry in Computer Vision*, second edition, chapters 2 and 4 on projective geometry, DLT and robust estimation. See also their [Multiple View Geometry tutorial](https://www.robots.ox.ac.uk/~az/tutorials/tutoriala.pdf).
- D. Lowe. [Distinctive Image Features from Scale-Invariant Keypoints](https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf), 2004. Ratio test.
- M. A. Fischler, R. C. Bolles. *Random Sample Consensus: A Paradigm for Model Fitting with Applications to Image Analysis and Automated Cartography*, 1981. [CMU](https://graphics.cs.cmu.edu/courses/15-463/2005_fall/www/Lectures/RANSAC.pdf) illustrates how to use RANSAC for panoramas.
- M. S. Arulampalam et al. [A Tutorial on Particle Filters for Online Nonlinear/Non-Gaussian Bayesian Tracking](https://abbeel.berkeley.edu/cs287-fa12/optreadings/Arulampalam_etal_2002.pdf), 2002.
- M. Isard, A. Blake. *CONDENSATION: Conditional Density Propagation for Visual Tracking*, 1998.
- S. Thrun, W. Burgard, D. Fox. *Probabilistic Robotics*, 2005. The chapters on Bayes filters, Gaussian filters and particle filters.
- R. E. Kalman. *A New Approach to Linear Filtering and Prediction Problems*, 1960.
- G. Welch, G. Bishop. [An Introduction to the Kalman Filter](https://www.cs.unc.edu/~welch/media/pdf/kalman_intro.pdf). Predict, gain, update.
- Y. Cheng. *Mean Shift, Mode Seeking, and Clustering*, 1995.
- D. Comaniciu, P. Meer. [Mean Shift: A Robust Approach Toward Feature Space Analysis](https://pages.cs.wisc.edu/~dyer/ai-qual/comaniciu-pami02.pdf), 2002.
- D. Comaniciu, V. Ramesh, P. Meer. [Kernel-Based Object Tracking](https://cecas.clemson.edu/~stb/ece847/internal/classic_vision_papers/comaniciu_tracking_pami2003.pdf), 2003.
- R. Szeliski. *Computer Vision: Algorithms and Applications*. The chapters on feature-based alignment and image stitching.
