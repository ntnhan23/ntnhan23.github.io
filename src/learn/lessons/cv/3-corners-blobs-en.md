---
title: "CV 3: Corners and blobs"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Features"
summary: "Why we need features, Harris's shifting-window idea, from E(u, v) to the matrix M, reading eigenvalues and the ellipse, the corner response R, the Harris algorithm step by step, invariance, then blob detection with the scale-normalized LoG and DoG, with worked examples."
lang: "en"
translation: "cv/3-corners-blobs"
twin: "yes"
---

Take two photos of a row of houses, turning the camera a little between the shots, and try to join them into one panorama. The computer has no idea which photo goes where. Every stitching program does the same thing: find a few dozen special points in each photo, find pairs of points that look alike across the two, then compute the transformation that lays one photo over the other. This lesson handles the first step: **which points are worth picking**. The answer is **corners** and **blobs**, and we will go from a 3 by 3 window to the Harris algorithm and a scale-aware blob detector.

> [!key] What you need
> Lesson [0.1](/learn/cv/0-1-vectors-matrices) (eigenvalues and eigenvectors of a 2 by 2 matrix), lesson [0.2](/learn/cv/0-2-derivative-gradient) (gradient, approximating it with differences), lesson [0.5](/learn/cv/0-5-digital-images-convolution) (convolution, Gaussian blur) and Part [2](/learn/cv/2-edges-contours) (Sobel, Laplacian, LoG). At level A, you should be able to work through the calculation by hand. At level B, understand and remember the result. At level C, read for the main idea.

> [!tip] Roadmap
> We start by choosing features to stitch two photos together. Shifting a small window across the image shows why Harris looks for corners. A Taylor approximation lets us describe the change in the window with a matrix $M$. Its eigenvalues and an ellipse reveal the directions of fastest and slowest change. We then derive the corner response $R$ and work through the five steps of Harris. We test what happens when we rotate the image, change the lighting or zoom in. Zooming in reveals why we need to choose a scale. We see how two nearby edges form a blob and use the scale-normalized LoG and DoG to find its location and characteristic scale. After the memory card, we go deeper into how Shi-Tomasi selects points to track, how Harris-Laplace and affine adaptation handle changes in size and viewpoint, and how detectors learn from data.

# What a feature is

## The stitching problem

A good opening example is panorama stitching, in three steps:

1. **Extract features**: in each image, find a set of special points.
2. **Match features**: pair up points that look alike across the two images. To compare two points we describe the patch around each by a vector, a **descriptor** (Part 4: SIFT, HOG), then measure the distance between the vectors (Part 5: similarity measures).
3. **Align images**: from the point pairs, compute the transformation between the images (Part 7: homography, RANSAC).

This lesson only does step 1. A **feature** here is a point (with a small patch around it) that we can find again in another image.

## What makes a good feature (level B)

> [!def] Four properties of a good feature
> - **Repeatability**: the same point can be found again in several images, despite rotation, zoom or lighting changes.
> - **Saliency**: each feature looks distinctive, different enough not to be confused with others.
> - **Compactness and efficiency**: far fewer features than pixels.
> - **Locality**: each feature covers a small area, so occlusion of part of the image or a cluttered background does little harm.

Try each kind of point. A pixel in the middle of a blue sky: its surroundings look like everywhere else, no saliency. A pixel on the edge of a roof: sliding along the edge, every spot looks the same, so we only know it lies on that line, not where. A pixel at the **corner** of a window: moving in any direction it looks different. That is why we look for corners.

> [!key] The key property of a corner
> Around a corner, the image gradient has **two or more dominant directions**. Around an edge there is only one. In a flat region the gradient is close to 0.

# Harris's idea: a shifting window

## Look through a small window

Harris and Stephens (1988) turned this intuition into a test: put a small window on the image, shift it a little in the direction $(u, v)$, and see how much the brightness inside changes.

![Three gold windows on three image regions. Flat: no shift changes anything. Horizontal edge: left or right changes nothing, up or down changes a lot. Corner: every shift changes a lot.](figures/cv13-windows-en.svg)

- **Flat**: no change in any direction.
- **Edge**: no change along the edge, a big change across it.
- **Corner**: a big change in every direction.

## The function E(u, v) (level A)

The change caused by shifting the window by $(u, v)$ is measured by the sum of squared differences (SSD):

$$
E(u, v) = \sum_{x, y} w(x, y)\,\big[I(x + u, y + v) - I(x, y)\big]^2
$$

- $I(x, y)$ is the brightness at pixel $(x, y)$, $I(x+u, y+v)$ the brightness after the shift.
- $w(x, y)$ is the **window function**: either 1 inside the window and 0 outside (a box), or a Gaussian (pixels near the centre count more). Harris uses a Gaussian.
- Squaring makes negative and positive differences both add up instead of cancelling.

> [!ex] E(u, v) by hand on a small image
> The 12 by 12 image below has background 0 and a bright block of 10 in the lower right. Take three 3 by 3 windows with $w = 1$: one on the flat part, one on the horizontal edge along the top of the block, one right at the block's corner.

![A 12 by 12 image: background 0, a bright block of 10 in the lower right. Three 3 by 3 windows: blue on the flat part, gold on the horizontal edge, red at the corner of the block. The table gives E(u, v) for each window and three shifts.](figures/cv13-grid-en.svg)

Reading the table:

- Edge window, shift right $(1, 0)$: the window moves along the edge, so all 9 pixels retain their values, $E = 0$. Shift down $(0, 1)$: the window's top row (now 0) takes the value 10 from the row below, 3 pixels change by 10, $E = 3 \cdot 10^2 = 300$.
- Corner window, shift right: 2 pixels of the left column change from 0 to 10, $E = 2 \cdot 100 = 200$. Down is also 200. Diagonal $(1, 1)$ gives 500.
- Flat window: always 0.

Just as expected: the edge has one direction with $E = 0$, the corner has a large $E$ in every direction.

The trouble is that to decide whether a point is a corner we would have to try **every** direction $(u, v)$. The next step turns the whole function $E(u, v)$ into a 2 by 2 matrix.

# From E(u, v) to the matrix M

## Taylor approximation (level B)

In the formula for $E$, the numbers $u, v$ are stuck inside $I(x+u, y+v)$. Every new shift means computing the whole sum again. To pull $u, v$ out, we replace $I(x+u, y+v)$ by a simpler expression in which $u, v$ only appear as multipliers.

For small $(u, v)$, the first-order approximation (lesson 0.2) gives

$$
I(x + u, y + v) \approx I(x, y) + I_x(x, y)\,u + I_y(x, y)\,v
$$

where $I_x = \partial I / \partial x$ and $I_y = \partial I / \partial y$ are the two components of the gradient. Substituting into $E$, the $I(x, y)$ terms cancel:

$$
E(u, v) \approx \sum_{x, y} w(x, y)\,\big(I_x u + I_y v\big)^2
$$

Expand the square: $(I_x u + I_y v)^2 = I_x^2 u^2 + 2 I_x I_y\,uv + I_y^2 v^2$. Written compactly as a matrix:

$$
E(u, v) \approx \begin{bmatrix} u & v \end{bmatrix} M \begin{bmatrix} u \\ v \end{bmatrix},
\qquad
M = \sum_{x, y} w(x, y) \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}
$$

$M$ is the **second moment matrix**, also called the **structure tensor**. Once we have chosen a window and its weights $w$, we compute $M$ just once from the gradients in the window. To estimate $E$ for a shift in any other direction, we simply substitute new values of $u, v$ into the expression above.

Taylor gives us a first-order approximation to the brightness difference between two pixels. In the SSD we **square** that difference. Every term in the expansion therefore contains $u^2$, $uv$ or $v^2$. We call the expression $[u\ v]\,M\,[u\ v]^T$ a **quadratic form** in the shift $(u, v)$.

We can also build $M$ one pixel at a time. Write the gradient as a column vector $\nabla I = [I_x\ \ I_y]^T$. Multiplying this column by the row $(\nabla I)^T$ gives the **outer product**. Its first row contains $I_x^2$, $I_x I_y$ and its second row contains $I_x I_y$, $I_y^2$. Multiply each matrix by the weight of its pixel and add them up to get $M$ above. When $w = 1$ inside the window, we can write $M = \sum \nabla I\,(\nabla I)^T$, summing over the pixels in the window.

> [!tip] Check it on the example above
> Use forward differences: $I_x(x, y) = I(x+1, y) - I(x, y)$, $I_y(x, y) = I(x, y+1) - I(x, y)$.
> - Corner window: $I_x = 10$ at 2 pixels of the left column, $I_y = 10$ at 2 pixels of the top row, no pixel has both. So $M = \begin{bmatrix} 200 & 0 \\ 0 & 200 \end{bmatrix}$.
> - Edge window: $I_x = 0$ everywhere, $I_y = 10$ at 3 pixels of the top row. $M = \begin{bmatrix} 0 & 0 \\ 0 & 300 \end{bmatrix}$.
> - Flat window: $M = 0$.
>
> From $M$, the corner window has $E(1, 0) \approx 200$, $E(0, 1) \approx 200$, $E(1, 1) \approx 200 + 0 + 200 = 400$. The first two match the table exactly. The true $E(1,1)$ is 500: Taylor is only an approximation, and this step image is not smooth. But the conclusion about which directions change and which do not still holds.

## Which filter gives the gradient

> [!warn] Different conventions
> For the forward difference $\partial f / \partial x \approx f(x+1, y) - f(x, y)$, we subtract the current pixel from the pixel on its right. The order of the two mask coefficients depends on the filtering operation. Gonzalez and Woods explain the distinction between **correlation** and **convolution** in Chapter 3 of *Digital Image Processing*.
> - For correlation, place $[-1\ \ 1]$ over the two pixels from left to right, multiply corresponding entries and add. Where the brightness rises from 0 to 10, we get $10 - 0 = 10$.
> - For convolution, use $[1\ \ {-1}]$ because the operation flips the kernel before multiplying. The result is still 10. For $\partial f / \partial y$, use a column mask, $[1;\ -1]$ for convolution and $[-1;\ 1]$ for correlation.

In practice the image is smoothed with a Gaussian and Sobel (Part 2) gives $I_x$, $I_y$, because plain differences are very sensitive to noise. Three more things will be used in the blob part:

- The second-order filter $[1\ \ {-2}\ \ 1]$, that is $\partial^2 f / \partial x^2 \approx f(x+1, y) - 2f(x, y) + f(x-1, y)$, and its column version for $y$.
- The Laplacian mask $\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}$, the sum of the two filters above.
- A 5 by 5 Gaussian filter with $\sigma = 1$.

> [!warn] Different conventions
> Gonzalez and Woods present both sign conventions for the Laplacian in Chapter 3 of *Digital Image Processing*. Here we add the two second derivatives, so the mask for $\nabla^2 f$ has $-4$ at the centre and $1$ at each of its four neighbours. If the centre is brighter than all four neighbours, their sum minus four times the centre value is negative. Reversing every sign gives $4$ at the centre and $-1$ at each neighbour. The same pixel now gives a positive response. The zero crossings stay in place, while a minimum at the centre of a bright blob becomes a maximum.

# Reading the matrix M

## Axis-aligned gradients (level A)

Suppose every gradient in the window is either horizontal or vertical, none slanted. Then $I_x I_y = 0$ at every pixel and

$$
M = \begin{bmatrix} \sum I_x^2 & 0 \\ 0 & \sum I_y^2 \end{bmatrix} = \begin{bmatrix} \lambda_1 & 0 \\ 0 & \lambda_2 \end{bmatrix}
$$

The two eigenvalues are just the diagonal entries. (In a small region we can omit $w$: take $w = 1$ inside the window, as in every hand example of this lesson.)

- Both small: little gradient, a **flat** region.
- One large, one small: gradient in one direction only, an **edge**. The edge window above: $\lambda_1 = 0$, $\lambda_2 = 300$.
- Both large: gradient in both directions, a **corner**. The corner window: $\lambda_1 = \lambda_2 = 200$.

The two image axes are already eigenvector directions of $M$, so we can keep the axes as they are. In the edge window above, a horizontal shift gives $E = 0$, while a vertical shift of one pixel gives $E \approx 300$. If the edge tilts, the direction along it tilts too. Rotating the axes will let us read off the two directions just as easily.

## General case: rotate to axis-aligned (level B)

For a $45°$ edge, $I_x I_y \ne 0$ and $M$ is not diagonal. But $M$ is symmetric, so (lesson 0.1) we can always write

$$
M = R^{-1} \begin{bmatrix} \lambda_1 & 0 \\ 0 & \lambda_2 \end{bmatrix} R
$$

where $R$ is a rotation (the columns of $R^{-1}$ are the two eigenvectors, perpendicular to each other). Meaning: there is always a rotated pair of axes in which $M$ is diagonal. So everything above still holds, with "horizontal, vertical" replaced by "along the two eigenvectors".

> [!ex] A 45° edge
> A window has 3 pixels with the same gradient $(I_x, I_y) = (10, 10)$, and 0 elsewhere. Then $M = \begin{bmatrix} 300 & 300 \\ 300 & 300 \end{bmatrix}$.
> All four entries are large, so at a glance it looks like a corner. But $\text{tr} = 600$, $\det = 90000 - 90000 = 0$, so $\lambda_1 = 600$ and $\lambda_2 = 0$: one large, one zero, this is an **edge**.
> The eigenvector of 600 is $(1, 1)/\sqrt{2}$, the direction across the edge. The eigenvector of 0 is $(1, -1)/\sqrt{2}$, the direction along the edge. Check: $E(1, -1) \approx 300 - 600 + 300 = 0$.
> The lesson: do not classify by looking at the entries of $M$. Look at the eigenvalues.

There is another way to read the eigenvalues, with no rotation of axes. For a shift of length 1 in any direction $d$, $E \approx d^T M d$ always lies between $\lambda_{min}$ and $\lambda_{max}$, and reaches the two ends when $d$ is the matching eigenvector. So $\lambda_{min}$ is the change in the **worst** direction. A corner is a point where even the worst direction changes a lot, that is, $\lambda_{min}$ is large. The question "must we try every direction" from the end of the previous section is now a matter of two numbers.

The eigenvalues of $\begin{bmatrix} a & b \\ b & c \end{bmatrix}$ are

$$
\lambda_{1,2} = \frac{(a + c) \pm \sqrt{(a + c)^2 - 4(ac - b^2)}}{2}
$$

that is $\lambda = \frac{\text{tr} \pm \sqrt{\text{tr}^2 - 4 \det}}{2}$, with $\text{tr} = a + c$ and $\det = ac - b^2$.

## The ellipse of E(u, v) (level B)

The eigenvalues are two numbers. To see them as a picture, draw one level curve of $E$: the set of $(u, v)$ with $[u\ v]\,M\,[u\ v]^T = \text{const}$. Take the constant to be 1. The set of $(u, v)$ with $E(u, v) = 1$ is an **ellipse**. Along the eigenvector of $\lambda$, a shift of length $t$ gives $E = \lambda t^2$, so $E = 1$ at $t = \lambda^{-1/2}$.

- Along $\lambda_{max}$: the short axis, of length $\lambda_{max}^{-1/2}$. This is the **direction of fastest change**.
- Along $\lambda_{min}$: the long axis, of length $\lambda_{min}^{-1/2}$. This is the **direction of slowest change**.

![The level curve E(u, v) = 1 for three matrices M. Flat: both eigenvalues small, a big ellipse. Horizontal edge: a long thin ellipse along the edge. Corner: a small, almost round ellipse.](figures/cv13-ellipse-en.svg)

For an edge the ellipse is very long along the edge: you must shift far along it to see any change. For a corner the ellipse is small on every side. The two numbers $(\lambda_{max})^{-1/2}$ and $(\lambda_{min})^{-1/2}$ are often called "axis lengths"; strictly they are the two **semi-axes** (from the centre out to the ellipse).

> [!ex] Eigenvalues by hand
> $M = \begin{bmatrix} 8 & 4 \\ 4 & 8 \end{bmatrix}$: $\text{tr} = 16$, $\det = 64 - 16 = 48$.
> $\lambda = \frac{16 \pm \sqrt{256 - 192}}{2} = \frac{16 \pm 8}{2}$, so $\lambda_1 = 12$, $\lambda_2 = 4$.
> Eigenvector of 12: $(1, 1)/\sqrt{2}$, the $45°$ diagonal, fastest change. Of 4: $(1, -1)/\sqrt{2}$.
> Both eigenvalues are of the same size and large: a corner.

# The corner response R

## Why not use the eigenvalues directly

Classifying by $\lambda_1, \lambda_2$ is clear, but eigenvalues need a square root at every pixel, and we want **one number** to compare with a threshold. Harris uses two quantities that come straight from $M$:

- $\det M = \lambda_1 \lambda_2 = ac - b^2$: large only when **both** eigenvalues are large.
- $\text{tr}\,M = \lambda_1 + \lambda_2 = a + c$: large when **at least one** eigenvalue is large.

> [!def] Harris corner response
> $$
> R = \det(M) - \alpha\,\text{trace}(M)^2 = \lambda_1 \lambda_2 - \alpha(\lambda_1 + \lambda_2)^2
> $$
> where $\alpha$ is a constant between $0.04$ and $0.06$. Many texts call this constant $k$: the same thing.

## Reading the sign of R (level A)

- **Corner**, $\lambda_1 \approx \lambda_2 = \lambda$ large: $R = \lambda^2 - 4\alpha\lambda^2 = \lambda^2(1 - 4\alpha) > 0$ and large.
- **Edge**, $\lambda_1 \gg \lambda_2 \approx 0$: $R \approx 0 - \alpha\lambda_1^2 < 0$.
- **Flat**, both small: $|R|$ small.

The subtracted term $\alpha\,\text{trace}^2$ is what punishes edges: when one eigenvalue dominates, the squared trace outgrows the product and $R$ goes negative. The constant $\alpha$ is chosen by experience, not derived from theory: the larger $\alpha$, the more windows are labelled edges.

![The plane of the two eigenvalues on log axes. The red band around the diagonal is corner, R positive. The two gold regions near the axes are edges, R negative. The lower left is flat.](figures/cv13-lambda-en.svg)

> [!tip] Where R changes sign
> The two edge regions in the figure are symmetric because swapping the eigenvalues leaves $R$ unchanged. Consider the half where $\lambda_1 \ge \lambda_2$ and $\lambda_1 > 0$. Set $r = \lambda_2 / \lambda_1$. On the boundary $R = 0$, we have $\lambda_1 \lambda_2 = \alpha(\lambda_1 + \lambda_2)^2$. Dividing both sides by $\lambda_1^2$ and collecting terms gives $\alpha r^2 + (2\alpha - 1) r + \alpha = 0$.
> With $\alpha = 0.05$, the root between 0 and 1 is about $0.056$. Below this ratio, $R < 0$. Right at the boundary, the larger eigenvalue is nearly 18 times the smaller one. To distinguish an edge from a flat region, we also need to check the magnitude of $R$.

> [!ex] R by hand
> With $\alpha = 0.04$ and the three windows from the first example:
> - Corner: $\det = 200 \cdot 200 = 40000$, $\text{tr} = 400$. $R = 40000 - 0.04 \cdot 160000 = 33600$. Corner.
> - Edge: $\det = 0$, $\text{tr} = 300$. $R = -0.04 \cdot 90000 = -3600$. Edge.
> - Flat: $R = 0$.

# The Harris algorithm

## Five steps (level A)

The algorithm has five steps:

1. Smooth the image with a Gaussian to reduce noise.
2. Compute the gradients $I_x$, $I_y$ at each pixel (for example with Sobel).
3. Compute the three images $I_x^2$, $I_y^2$, $I_x I_y$, and sum them with weights in a window around each pixel (Harris uses a Gaussian window). This gives $M$ at each pixel.
4. Compute $R = \det M - \alpha (\text{trace}\,M)^2$ at each pixel.
5. Keep the pixels with $R > T$ (a threshold), then keep only those that are **local maxima** of $R$ (greater than or equal to their 8 neighbours in a 3 by 3 block). This is non-maximum suppression, the same idea as in Canny.

As you work through the steps, keep track of the information each step needs from the previous one.

- In step 2, keep $I_x$ and $I_y$ as separate images, including the sign of each value. The gradient magnitude $\sqrt{I_x^2 + I_y^2}$ used in Canny gives only the strength. The gradients $(10, 0)$ and $(0, 10)$ both have magnitude 10, yet one contributes to the top left entry of $M$ and the other to the bottom right. Step 3 also needs the signed products $I_x I_y$ to sum the off-diagonal entries correctly.
- In step 4, computing $\det M$ and $\text{tr}\,M$ directly from the entries of $M$ gives everything we need for $R$. If you also find the eigenvalues by hand, you can cross-check them with $\det = \lambda_1 \lambda_2$ and $\text{tr} = \lambda_1 + \lambda_2$.

The algorithm has two different Gaussians, do not mix them up: one smooths the image before the gradient (step 1), the other is the window $w$ that sums $I_x^2$, $I_y^2$, $I_x I_y$ (step 3).

![The five Harris steps on a bright square: the image, Ix squared bright on the two vertical sides, Iy squared bright on the two horizontal sides, the R map red at the four corners and blue along the sides, and finally only four points at the four corners.](figures/cv13-steps-en.svg)

The figure runs the real algorithm on a 14 by 14 image. $I_x^2$ is bright only on the two vertical sides, because that is where brightness changes with $x$. $R$ is negative (blue) along the sides and positive (red) at the four corners. After the threshold and non-maximum suppression exactly four points remain.

> [!tip] Why sum over a window
> Without the sum, $M$ at a single pixel is $\begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}$, whose $\det = I_x^2 I_y^2 - (I_x I_y)^2 = 0$ always. A single pixel has one gradient, so one direction. Only by pooling many pixels can "two dominant directions" appear.

# What Harris is invariant to

## Kinds of image change (level B)

We want to photograph the same scene twice, from another angle or under other light, and still have the detector find corresponding points. There are two groups of transformations:

- **Geometric**: rotation, scale, affine (valid when the camera is close to orthographic and the object is locally planar).
- **Photometric**: an affine intensity change $I \to aI + b$ ($a$ changes contrast, $b$ the overall brightness).

## Rotation: invariant

Rotating the image rotates the ellipse of $M$, but its shape (the two eigenvalues) stays the same. $R$ depends only on the eigenvalues, so it **does not change under rotation**.

Imagine marking a window corner in the photo of the houses and rotating the whole photo. We want the detector to find that same corner at its new coordinates. The **value** of $R$ at the corner is invariant, meaning it stays the same. The **location** is covariant (or equivariant), meaning it rotates with the image. On a pixel grid, rotation usually requires interpolating intensities. A square window may also cover a different set of pixels. In practice $R$ therefore stays only approximately constant. A circularly symmetric Gaussian window helps keep $R$ more stable under rotation.

## Lighting: partly invariant (level A)

- $I \to I + b$: the gradient is unchanged (adding a constant does not change derivatives), so $M$ and $R$ are unchanged. **Invariant**.
- $I \to aI$: the gradient is multiplied by $a$, $M$ by $a^2$, both $\det M$ and $(\text{trace}\,M)^2$ by $a^4$, so $R$ by $a^4$. The maxima stay where they are, but with a **fixed threshold** the number of points above it changes. **Only partly invariant**.

> [!warn] A peak can stay in place while a corner disappears
> Suppose a local maximum of $R$ just clears the threshold. Adding the same constant $b$ to every pixel leaves it above the threshold. If we reduce contrast by multiplying the image by $a$, where $0 < a < 1$, all values of $R$ scale by the same factor $a^4$. The peak still stands above its neighbours, but it may now fall below the fixed threshold. Step 5 then discards it before comparing it with its neighbours.

## Scale: not invariant

![The same rounded corner at two scales. Zoomed in: each window sees an almost straight piece, Harris calls it an edge. Zoomed out: the whole bend fits in one window, Harris calls it a corner.](figures/cv13-scale-en.svg)

Harris uses a window of fixed size. Zoom in far enough and a rounded corner becomes a gentle curve; every window sees an almost straight piece, and Harris labels them all edges. So Harris is **not invariant to scale**. To be invariant, the window size must adapt to the size of the structure. That is the job of the next section.

# Blob detection and scale selection

## A blob is two nearby edges (level B)

A **blob** is a roughly round region brighter or darker than its surroundings: a spot, a leaf, a distant window. A short definition: "blob = superposition of nearby edges". Cut across a bright spot along a line and you get a 1D box signal: an edge going up, and right next to it an edge going down.

In Part 2, filtering one edge with the second derivative of a Gaussian (the 1D version of the LoG) gave a ripple: a positive lobe on the dark side, a negative lobe on the bright side, and the zero crossing exactly at the edge. The box has two edges, so it gives two ripples. The negative lobes of both ripples lie inside the box.

- When $\sigma$ is small compared with the width of the box, the two ripples stand apart, and the response in the middle of the box is about 0.
- As $\sigma$ grows, the two inner negative lobes move together and **add up** at the centre of the box, giving one deep extremum.

![A bright box from −8 to 8 filtered by the second derivative of a Gaussian. σ = 2: two separate ripples at the edges. σ = 8: the two inner negative lobes add up into one deep minimum at the centre.](figures/cv13-ripple-en.svg)

So the same filter is read in two ways. Part 2 used the **zero crossings** of the LoG to find edges. Here we use the **extrema** of the LoG to find blobs, and the extremum is strongest when the size of the filter matches the size of the blob.

## The idea: try many sizes, pick the best fit

From this observation the idea is: convolve the image with the LoG at **many** values of $\sigma$, and for each blob pick the $\sigma$ with the greatest response magnitude at its centre. That $\sigma$ tells us the blob's size.

Try the 1D box from $-8$ to $8$ again. Its half-width is 8. We filter it at $\sigma = 1, 2, 4, 8, 16$ and expect the response magnitude at the centre to peak at $\sigma = 8$. Two effects compete. As $\sigma$ grows, the two negative lobes move closer to the centre. At the same time, the amplitude of each lobe **decreases as $\sigma$ grows**. Comparing raw responses can therefore favour a scale that is too small. To isolate the second effect, we can filter a single edge.

## Why the response shrinks with σ (level B)

To see it clearly, take the simplest possible signal: a 1D step edge, $H(x) = 0$ for $x < 0$ and $1$ for $x \ge 0$, and filter it with the derivative of a Gaussian $g'_\sigma$. By the derivative theorem of convolution (Part 2):

$$
H * g'_\sigma = H' * g_\sigma = \delta * g_\sigma = g_\sigma
$$

because the derivative of a step is an impulse $\delta$. The result is exactly a Gaussian, with its peak at $x = 0$ of height

$$
g_\sigma(0) = \frac{1}{\sigma\sqrt{2\pi}}
$$

Double $\sigma$ and the peak halves, though the edge is exactly the same.

![A step edge filtered by a derivative of Gaussian gives a Gaussian with peak 1 over σ root 2π: 0.399, 0.199, 0.100 for σ = 1, 2, 4. Multiplying by σ makes all three equal.](figures/cv13-norm-en.svg)

## Scale normalization (level A)

The fix is to compensate: multiply the first derivative of the Gaussian by $\sigma$, and the peak becomes $1/\sqrt{2\pi}$ for every $\sigma$. The general reason: a Gaussian twice as wide has slopes half as steep, so each derivative costs one factor $1/\sigma$ in amplitude. The Laplacian is a **second** derivative and loses $1/\sigma^2$, so we compensate by multiplying by $\sigma^2$:

$$
\nabla^2_{norm}\,g = \sigma^2 \left( \frac{\partial^2 g}{\partial x^2} + \frac{\partial^2 g}{\partial y^2} \right)
$$

This is the **scale-normalized LoG**. It is circularly symmetric, which suits round blobs in 2D. Rerun the 1D experiment above: after multiplying by $\sigma^2$, the largest response falls exactly at $\sigma = 8$.

## Characteristic scale (level A)

> [!def] Characteristic scale
> The characteristic scale of a point is the $\sigma$ at which the magnitude of the scale-normalized LoG response at that point peaks (Lindeberg, 1998).

For a **disk** of radius $r$, the magnitude of the response at the centre peaks at

$$
\sigma = \frac{r}{\sqrt{2}}
$$

For a disk of radius 8 pixels: $\sigma = 8 / \sqrt{2} \approx 5.66$.

> [!warn] A 1D box and a 2D disk have different characteristic scales
> The same $r$ has two geometric meanings. On a line, $r$ is the half-width of the box. In an image, $r$ is the radius of the disk. To find the scale that maximizes the magnitude of the normalized response at the centre, look at where the filter changes sign relative to the boundary.
> - In **1D**, the second derivative of a Gaussian changes sign at $x = \pm\sigma$. These two points coincide with the ends of the box when $\sigma = r$. For the box from $-8$ to $8$, we get $\sigma = 8$.
> - In **2D**, the LoG changes sign on a circle of radius $\sigma\sqrt{2}$. This circle coincides with the rim of the disk when $\sigma\sqrt{2} = r$, so $\sigma = r/\sqrt{2}$. For a radius of 8 pixels, we get $\sigma \approx 5.66$.

![Size of the LoG response at the centre of a disk of radius 6 against σ. The plain LoG peaks at σ = 3, too small. The LoG times σ squared peaks at σ ≈ 4.24. The two curves use different vertical scales.](figures/cv13-curve-en.svg)

> [!tip] Why r / √2 (level C)
> The 2D LoG changes sign on a circle of radius $\sigma\sqrt{2}$: negative inside, positive outside. The response is largest when this sign-change circle matches the disk's rim, so $\sigma\sqrt{2} = r$. In full: the integral of $\sigma^2 \nabla^2 g$ over the disk equals $-t\,e^{-t/2}$ with $t = r^2 / \sigma^2$. The function $t\,e^{-t/2}$ is largest at $t = 2$, exactly $\sigma = r / \sqrt{2}$. Without the $\sigma^2$ the peak falls at $\sigma = r/2$, pulled towards small scales like the gold curve.

Sign: for a **bright** blob on a dark background the response at the centre is **negative** (the two negative lobes adding up, as at the start of this part); for a dark blob it is positive. With the sign-flipped Laplacian mask ($4$ in the centre) it is the other way round. So we look for maxima of the **squared** (or absolute) response.

## The scale-space blob detector (level A)

1. Convolve the image with the scale-normalized LoG at several scales $\sigma_1 < \sigma_2 < \dots$. Stacking the results gives a 3D block $(x, y, \sigma)$ called **scale space**.
2. Find the maxima of the squared response in scale space: a point must beat all its neighbours, both in the image and along $\sigma$.
3. Each maximum says **there is a blob** at $(x, y)$,
4. and gives its **size** (also called the intrinsic scale): the $\sigma$ at the maximum, a blob radius of about $\sigma\sqrt{2}$.

The count of 26 neighbours in the figure below is Lowe's standard practice: compare with 8 pixels on the same level and 9 on each neighbouring level.

![Three scale-space levels stacked. The red pixel in the middle level is a blob if it beats all 26 neighbours: 8 on its level, 9 above, 9 below.](figures/cv13-space-en.svg)

## Difference of Gaussians (DoG) (level A)

Computing the LoG at many scales is costly. Lowe (SIFT, conference paper 1999 and journal paper 2004) uses a cheaper approximation:

$$
DoG = G(x, y, k\sigma) - G(x, y, \sigma) \approx (k - 1)\,\sigma^2 \nabla^2 G
$$

Take two images blurred with Gaussians at neighbouring scales, $k\sigma$ and $\sigma$, and **subtract** them. The result approximates the scale-normalized LoG up to the constant $(k - 1)$, and since that constant is the same at every scale it does not move the maxima. The right-hand side is often written as $L = \sigma^2 (G_{xx} + G_{yy})$, the same thing as $\sigma^2 \nabla^2 G$.

> [!tip] Where the factor (k − 1) comes from (level C)
> The Gaussian satisfies an identity: $\partial G / \partial \sigma = \sigma \nabla^2 G$ (its derivative in $\sigma$ equals $\sigma$ times its Laplacian). Approximate the derivative in $\sigma$ by a difference of two nearby scales:
> $$
> \frac{\partial G}{\partial \sigma} \approx \frac{G(x, y, k\sigma) - G(x, y, \sigma)}{k\sigma - \sigma}
> $$
> Cross-multiply: $G(k\sigma) - G(\sigma) \approx (k - 1)\sigma \cdot \sigma \nabla^2 G$, the formula above. The factor $\sigma^2$ appears by itself, so the DoG is already scale-normalized and needs no extra factor.

![A slice through the centre of the normalized LoG (solid) and the DoG divided by k minus 1 (dashed): the two nearly coincide.](figures/cv13-dog-en.svg)

It is cheap because the blurred images at many scales have to be computed anyway to build the pyramid, and the subtraction is nearly free. Lowe's detector outputs the **location, scale** and (Part 4) **orientation** of each keypoint.

## Comparison table

| Detector | Illumination | Rotation | Scale | Viewpoint |
|---|---|---|---|---|
| Harris corner | Partly | Yes | No | No |
| Lowe 1999 (DoG) | Yes | Yes | Yes | No |

Harris is only partly invariant to illumination. Adding $b$ to every pixel preserves $R$, while multiplying the image by $a$ scales $R$ by $a^4$ and can change which points clear the threshold. Lowe 1999 (DoG) is the SIFT detector. When we subtract the two blurred images to form the DoG, any constant added to both cancels out. Multiplying both images by the same positive factor preserves the ordering of the DoG values, so the extrema stay in place. A subsequent fixed contrast threshold can still change which points survive. Both detectors are sensitive to viewpoint because a slanted view turns a circle into an ellipse, and neither the Harris window nor the circular LoG adapts to that deformation.

# A full worked problem

> [!ex] Problem
> In a $3 \times 3$ window with $w = 1$, the gradients are
> $I_x = \begin{bmatrix} 0 & 0 & 0 \\ 0 & 2 & 2 \\ 0 & 0 & 0 \end{bmatrix}$, $I_y = \begin{bmatrix} 0 & 0 & 0 \\ 0 & 2 & 0 \\ 0 & 2 & 0 \end{bmatrix}$.
> (a) Compute $M$, its eigenvalues and the Harris response $R$ with $\alpha = 0.04$. Classify the window.
> (b) In which direction does $E(u, v)$ grow fastest?
> (c) The image is changed to $2I + 5$. What are the new $M$ and $R$?
> (d) Another window has $I_x = \begin{bmatrix} 0 & 0 & 0 \\ 2 & 2 & 2 \\ 0 & 0 & 0 \end{bmatrix}$, $I_y = \begin{bmatrix} 0 & 0 & 0 \\ 1 & 1 & 1 \\ 0 & 0 & 0 \end{bmatrix}$. Classify it.
> (e) A bright disk has radius 6 pixels. At which σ does the scale-normalized LoG peak? If the DoG levels are $\sigma = 2, 2.83, 4, 5.66$, which level picks it up?

## Solution

(a) Only three pixels are non-zero: $(I_x, I_y) = (2, 2)$, $(2, 0)$, $(0, 2)$.
$\sum I_x^2 = 4 + 4 = 8$, $\sum I_y^2 = 4 + 4 = 8$, $\sum I_x I_y = 4$.
$M = \begin{bmatrix} 8 & 4 \\ 4 & 8 \end{bmatrix}$, $\det = 48$, $\text{tr} = 16$, $\lambda = 12$ and $4$.
$R = 48 - 0.04 \cdot 256 = 48 - 10.24 = 37.76 > 0$. Eigenvalues of similar size: a corner.

(b) Along the eigenvector of $\lambda_{max} = 12$, that is $(1, 1)/\sqrt{2}$: the $45°$ diagonal.

(c) $+5$ leaves the gradient alone, $\times 2$ doubles it. $M' = 4M = \begin{bmatrix} 32 & 16 \\ 16 & 32 \end{bmatrix}$, $R' = 2^4 R = 16 \cdot 37.76 = 604.16$. The maxima stay put, but with a fixed threshold the result can change.

(d) All three pixels have $(I_x, I_y) = (2, 1)$. $M = \begin{bmatrix} 12 & 6 \\ 6 & 3 \end{bmatrix}$, $\det = 36 - 36 = 0$, $\text{tr} = 15$, $\lambda = 15$ and $0$. $R = -0.04 \cdot 225 = -9 < 0$: an edge. All gradients point along $(2, 1)$; the edge runs perpendicular to it.

(e) A disk is a 2D shape, so $\sigma = r/\sqrt{2} = 6/\sqrt{2} \approx 4.24$. The nearest level is $\sigma = 4$ (0.24 away, while $5.66$ is 1.42 away). The detector would report a radius of about $4\sqrt{2} \approx 5.66$, a little under 6 because the scale levels are sparse.

> [!warn] Common mistakes
> - Forgetting the window sum and computing $M$ from one pixel (then $\det = 0$ always).
> - Computing $\sum I_x I_y$ as $\sum I_x \cdot \sum I_y$. Multiply pixel by pixel, then add.
> - Getting the sign wrong: $R < 0$ means edge, not "nothing".
> - Saying the direction of $\lambda_{min}$ changes fastest. It is the reverse: $\lambda_{max}$.
> - Saying Harris is fully invariant to lighting.
> - Forgetting the $\sigma^2$ when comparing LoG responses across scales.
> - Writing $\sigma = r\sqrt{2}$ instead of $r/\sqrt{2}$.
> - Seeing four large entries in $M$ and concluding corner. A slanted edge also gives four large entries; compute $\det$ or the eigenvalues.
> - Taking $\sigma = 8$ from the 1D experiment as the answer for a circle of radius 8. A 2D circle: $8/\sqrt{2} \approx 5.66$.

# Five self-check questions

Work them on paper before opening the solutions.

1. With $\alpha = 0.05$ and the rule "flat if $|R| < 100$", classify the windows with $M_1 = \begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix}$, $M_2 = \begin{bmatrix} 200 & 0 \\ 0 & 5 \end{bmatrix}$, $M_3 = \begin{bmatrix} 150 & 30 \\ 30 & 150 \end{bmatrix}$. For $M_2$, which way does the edge run?
2. A $3 \times 3$ window ($w = 1$) has $I_x = \begin{bmatrix} 0 & 1 & 2 \\ 0 & 1 & 0 \\ 0 & 0 & 0 \end{bmatrix}$ and $I_y = \begin{bmatrix} 0 & 1 & 0 \\ 0 & 1 & 1 \\ 0 & 0 & 0 \end{bmatrix}$. Compute $M$, its eigenvalues and $R$ with $\alpha = 0.04$.
3. For $M = \begin{bmatrix} 4 & 1 \\ 1 & 2 \end{bmatrix}$, use the quadratic approximation to compute $E(1, 0)$, $E(0, 1)$, $E(1, 1)$ and $E(1, -1)$. Find the eigenvalues, the direction of fastest change, and the two semi-axes of the ellipse $E(u, v) = 1$.
4. A pixel has $R = 50$ and the threshold is $T = 1000$. What is $R$ after the image is multiplied by 3? After 20 is added to every pixel instead? What does this say about Harris and illumination?
5. The plain (unnormalized) $|\text{LoG}|$ responses at the centre of a bright disk, times $10^4$, are $250, 601, 457, 280, 168$ for $\sigma = 2, 3, 4, 5, 6$. Normalize them. Which σ wins with and without normalization? What radius does the winner suggest, and what is the exact peak for that radius?

> [!sol] Question 1
> $M_1$: $\det = 2$, $\text{tr} = 3$, $R = 2 - 0.05 \cdot 9 = 1.55$. Flat.
> $M_2$: $\det = 1000$, $\text{tr} = 205$, $R = 1000 - 0.05 \cdot 42025$ $= 1000 - 2101.25 = -1101.25$. Edge. $\lambda_1 = 200$ belongs to $I_x$: the gradient is horizontal, so the edge runs **vertically**.
> $M_3$: $\det = 22500 - 900 = 21600$, $\text{tr} = 300$, $R = 21600 - 0.05 \cdot 90000 = 17100$. Corner ($\lambda = 180$ and $120$).

> [!sol] Question 2
> Non-zero pixels: $(1, 1)$, $(2, 0)$, $(1, 1)$, $(0, 1)$.
> $\sum I_x^2 = 1 + 4 + 1 = 6$, $\sum I_y^2 = 1 + 1 + 1 = 3$, $\sum I_x I_y = 1 + 0 + 1 + 0 = 2$.
> $M = \begin{bmatrix} 6 & 2 \\ 2 & 3 \end{bmatrix}$, $\det = 14$, $\text{tr} = 9$.
> $\lambda = \frac{9 \pm \sqrt{81 - 56}}{2} = \frac{9 \pm 5}{2}$: $7$ and $2$.
> $R = 14 - 0.04 \cdot 81 = 14 - 3.24 = 10.76$.
> Cross-check: $7 \cdot 2 = 14 = \det$ and $7 + 2 = 9 = \text{tr}$. $R > 0$ with eigenvalues of similar size: it leans towards a corner (subject to the threshold).

> [!sol] Question 3
> $E(u, v) \approx 4u^2 + 2uv + 2v^2$.
> $E(1, 0) = 4$, $E(0, 1) = 2$, $E(1, 1) = 4 + 2 + 2 = 8$, $E(1, -1) = 4 - 2 + 2 = 4$.
> $\text{tr} = 6$, $\det = 7$, $\lambda = 3 \pm \sqrt{2}$: $4.414$ and $1.586$.
> Eigenvector of $4.414$: $(4 - 4.414)v_1 + v_2 = 0$, so $v_2 = 0.414\,v_1$, direction $(0.924, 0.383)$, angle $22.5°$. Fastest change along it.
> Semi-axes: $4.414^{-1/2} \approx 0.476$ (fast direction), $1.586^{-1/2} \approx 0.794$ (slow direction).

> [!sol] Question 4
> Times 3: gradients times 3, $M$ times 9, $R$ times $81$: $R = 4050 > 1000$, now a corner.
> Plus 20: gradients unchanged, $R = 50$, still not a corner.
> Harris is invariant to adding a constant and only partly invariant to multiplying by one (with a fixed threshold).

> [!sol] Question 5
> Times $\sigma^2$: $250 \cdot 4 = 1000$, $601 \cdot 9 = 5409$, $457 \cdot 16 = 7312$, $280 \cdot 25 = 7000$, $168 \cdot 36 = 6048$.
> Normalized: $\sigma = 4$ wins. Plain: $\sigma = 3$ wins (biased towards small scales).
> Estimated radius $r \approx 4\sqrt{2} \approx 5.7$. Using the estimated radius before rounding it to $5.7$ gives a peak at exactly $\sigma = 4$. The given LoG values were generated from a disk of radius 6, whose exact peak is $6/\sqrt{2} \approx 4.24$, between 4 and 5. The coarse $\sigma$ grid explains the small error in the estimated radius.

# Memory card

| Concept | Remember |
|---|---|
| Good feature | Repeatability, saliency, compactness, locality |
| Corner | Gradient with two or more dominant directions |
| SSD | $E(u, v) = \sum w\,[I(x+u, y+v) - I(x, y)]^2$ |
| Window | Box (1 inside, 0 outside) or Gaussian |
| Taylor | $E \approx [u\ v]\,M\,[u\ v]^T$ |
| Second moment matrix | $M = \sum w \begin{bmatrix} I_x^2 & I_x I_y \\ I_x I_y & I_y^2 \end{bmatrix}$ |
| Eigenvalues | Flat: both small. Edge: one large, one small. Corner: both large |
| Ellipse $E = 1$ | Semi-axis $\lambda^{-1/2}$, $\lambda_{max}$ is the fastest direction |
| Harris R | $\det M - \alpha\,\text{tr}(M)^2$, $\alpha = 0.04$ to $0.06$ |
| Sign of R | Corner $R > 0$ large, edge $R < 0$, flat $\lvert R \rvert$ small |
| Algorithm | Gaussian, gradients, window sum, R, threshold and 3 × 3 maximum |
| Invariance | Rotation: yes. $I + b$: yes. $aI$: partly ($R \times a^4$). Scale: no |
| Scale normalization | First derivative times $\sigma$, second (LoG) times $\sigma^2$ |
| Blob | Two nearby edges. LoG: zero crossings for edges, extrema for blobs. Bright blob: negative response at the centre |
| Characteristic scale | The $\sigma$ with the largest normalized LoG response magnitude. 2D disk of radius $r$: $\sigma = r/\sqrt{2}$. 1D box: $\sigma = r$ |
| Blob detector | Normalized LoG at many scales, maxima of the square in $(x, y, \sigma)$, 26 neighbours |
| DoG | $G(k\sigma) - G(\sigma) \approx (k - 1)\sigma^2 \nabla^2 G$, cheap, used in SIFT |

# Going deeper: Shi-Tomasi, using the smaller eigenvalue

Shi and Tomasi (1994, "Good Features to Track") drop the formula for $R$ and use

$$
R_{ST} = \min(\lambda_1, \lambda_2)
$$

The reasoning: a point is good only when the **smaller eigenvalue** is large enough, meaning even the slowest direction changes fast enough. They argue this is exactly what makes the Lucas-Kanade (KLT) tracker well conditioned at that point. That is why OpenCV's `goodFeaturesToTrack` uses Shi-Tomasi, and why it is the usual detector for tracking points through video. In the $(\lambda_1, \lambda_2)$ plane, the Shi-Tomasi corner region is a square corner $\lambda_1 > T$, $\lambda_2 > T$, instead of Harris's curved band.

Another variant uses half the harmonic mean of the two eigenvalues, $\det M / \text{tr}\,M = \frac{\lambda_1 \lambda_2}{\lambda_1 + \lambda_2}$ (Brown, Szeliski, Winder 2005), which needs no $\alpha$.

# Going deeper: Harris-Laplace and affine regions

Harris locates corners very precisely but knows nothing of scale. The LoG knows scale but prefers blobs to corners. **Harris-Laplace** (Mikolajczyk and Schmid, 2004) combines them: find Harris points at many scales, then keep a point only if the scale-normalized LoG peaks over $\sigma$ at that same scale. The result is corners that carry their own size.

Further still: a circle on a plane seen at a slant becomes an ellipse. **Affine adaptation** uses the matrix $M$ itself: stretch the region around the point until the two eigenvalues of $M$ are equal, that is, until the ellipse is "made round". The region found is an ellipse that follows the plane's perspective, so it is nearly invariant to viewpoint, the last empty cell of the comparison table. Another well-known affine region detector is MSER (Matas et al., 2002): regions that keep their shape while the threshold used to binarize the image is raised step by step.

# Going deeper: learned detectors

Harris and DoG are hand-written formulas. From around 2016, CNNs have been trained to find keypoints themselves. A prominent example is **SuperPoint** (DeTone, Malisiewicz, Rabinovich, 2018): the network first learns on synthetic images with known corners (triangles, cubes), then labels real images itself by warping each image with many random homographies, detecting points in each version, mapping the results back to the original image and pooling them. Points found again many times become labels. That is the **repeatability** criterion from the start of this lesson, used as a training signal. The network outputs keypoint locations and descriptors together. Part 8 (CNNs) comes first if you want to follow this.

# Further reading

- C. Harris, M. Stephens. *A Combined Corner and Edge Detector*. Alvey Vision Conference, 1988. The original paper, 5 readable pages.
- J. Shi, C. Tomasi. *Good Features to Track*. CVPR 1994.
- T. Lindeberg. *Feature Detection with Automatic Scale Selection*. IJCV 30(2), 1998. The source of scale normalization and the characteristic scale.
- D. Lowe. *Distinctive Image Features from Scale-Invariant Keypoints*. IJCV 60(2), 2004. DoG is in section 3.
- K. Mikolajczyk, C. Schmid. *Scale and Affine Invariant Interest Point Detectors*. IJCV 60(1), 2004.
- R. Szeliski. *Computer Vision: Algorithms and Applications*, 2nd edition (2022), chapter 7, section 7.1 on points and patches.
- CMU 16-385 (Harris corners) and Cornell CS5670 (feature detection) include animations showing how to locate features in an image.
