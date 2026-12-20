---
title: "CV 4: SIFT and HOG"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Features"
summary: "Why comparing raw pixels is not enough, the five steps of SIFT (scale space, DoG, keypoint refinement with Taylor and edge rejection with the Hessian, orientation assignment, the 128-number descriptor), matching with the ratio test, then the HOG of Dalal and Triggs from gradients to a 3780-number vector, with step-by-step calculations."
lang: "en"
translation: "cv/4-sift-hog"
twin: "yes"
---

Part 3 found the points worth picking in an image: corners, blobs, and even their size $\sigma$. But knowing "there is a point here" does not yet match two images. We still have to answer: **which point in image B is this point of image A?** This is the **correspondence** problem. Solving it lets us find the same object in several images, or follow an object through the frames of a video and infer its motion. To do that, every point needs an "identity card": a vector describing the region around it, such that the same spot on the object gives nearly the same vector even when the image is rotated, zoomed or lit differently. That vector is called a **descriptor**. This lesson covers the two most famous descriptors from before deep learning: **SIFT** (Lowe, full version in 2004) for matching points, and **HOG** (Dalal and Triggs, 2005) for describing a whole window when detecting people.

> [!key] What you need
> Part [3](/learn/cv/3-corners-blobs) introduces scale space, LoG, DoG and the Harris matrix $M$. We will use gradients and Taylor expansions from [0.2](/learn/cv/0-2-derivative-gradient), Gaussian blur from [0.5](/learn/cv/0-5-digital-images-convolution) and distances between vectors ($L_1$, $L_2$) from Part [5](/learn/cv/5-similarity-measures). At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember the material. At **level C**, read for the main idea.

> [!tip] Roadmap
> We start by comparing two patches pixel by pixel to see why we need descriptors. Then we work through the five steps of SIFT. We build a scale space, find DoG extrema, refine and filter the keypoints, assign orientations and build a 128-number descriptor. We match keypoints between images using nearest neighbour search and the ratio test. For HOG we collect gradients into cell histograms, normalize them in blocks and pass the whole window vector to a linear SVM. After the memory card, three sections go deeper into how RootSIFT compares histograms, how SURF and ORB save time and how HOG can help detect individual parts of an object.

# Why we need descriptors

## What about raw pixels

The most naive approach: take a 16 by 16 pixel patch around each point, flatten it into a vector of 256 numbers, and compare two patches with SSD (the sum of squared differences). This breaks as soon as:

- **Brightness changes**: image B is brighter than image A by exactly 20 units. Every pixel differs by 20, so SSD $= 256 \cdot 20^2 = 102400$, although it is the same spot.
- **Rotation**: image B is rotated by $90°$. The pixel in the top-left corner of patch A now sits in the top-right corner of patch B. Comparing cell by cell, everything mismatches.
- **A shift of a few pixels**: the point detected in image B is 1 to 2 pixels off the true spot. Comparing cell by cell, sharp edges no longer line up and SSD shoots up.
- **Size changes**: the object in image B is twice as large, so a 16 by 16 patch covers only a quarter of the corresponding region.

The idea shared by SIFT and HOG is: **do not store brightness, store the direction of the gradient, and count directions into histograms over small cells**. Gradients do not change when a constant is added to the brightness. A histogram does not care which pixel of the cell a gradient sits at, so a shift of a few pixels does no harm. As for rotation and scale, SIFT handles them by measuring the orientation and size of each point and normalizing by them.

## What SIFT promises (level B)

SIFT (Scale Invariant Feature Transform) chooses features that are:

- **invariant** to image scaling and rotation,
- **partially invariant** to changes in illumination and 3D camera viewpoint,
- well localized in both the spatial and the frequency domain, hence resistant to noise, clutter and occlusion,
- **highly distinctive**: one feature matched against a large database of features still finds its correct partner with high probability.

Compare this with earlier methods. Harris (Part 3) finds locations with large gradients in all directions, but it is sensitive to scale: enlarge the image and a corner becomes a gentle curve that Harris no longer recognizes. No method was fully affine invariant. SIFT is not either, but it tolerates considerable affine change and changes in 3D viewpoint.

SIFT has five steps, and this lesson follows exactly that order:

1. Constructing the scale space: build the image at many levels of blur.
2. Laplacian of Gaussian approximation: use DoG in place of LoG, then find extrema.
3. Keypoint localization: refine the position and filter out unstable points.
4. Orientation assignment: give each keypoint an orientation.
5. SIFT construction: build the 128-number descriptor.

The first two steps answer "where is the point and how big is it". Step 3 cleans up. The last two steps answer "what does the neighbourhood of the point look like".

![The five steps of SIFT: scale space, DoG and extrema against 26 neighbours, Taylor refinement and filtering, orientation assignment with a 36-bin histogram, the 128-number descriptor.](figures/cv14-steps-en.svg)

# Step 1: Scale space

## The image at many levels of blur (level A)

We want points that are stable across **all** scales, so we need to look at the image at many levels of detail. The kernel used to create those levels is the Gaussian (Part 3 explained why Gaussian blur corresponds to "looking from further away"). Each image of the scale space is

$$
L(x, y, \sigma) = G(x, y, \sigma) * I(x, y)
$$

where $G(x, y, \sigma)$ is a Gaussian of width $\sigma$ and $I$ is the input image.

## Octaves (level A)

Blurring more and more at the same image size is expensive: a large $\sigma$ needs a very large kernel. SIFT divides the scale space into **octaves**. Within one octave, $\sigma$ grows from $\sigma_0$ to twice that. At the end of an octave we take the image with $\sigma = 2\sigma_0$, **drop every second pixel** (the image is half as large in each dimension), and start a new octave. With the image at half size, a Gaussian of $\sigma$ on the small image is equivalent to $2\sigma$ on the large one, so the kernel does not have to grow.

- To divide each octave into $s$ equal steps (equal as ratios), multiply $\sigma$ by $k = 2^{1/s}$ at each step.
- Each octave needs $s + 3$ Gaussian images, which give $s + 2$ DoG images. Extrema are searched only in the $s$ middle DoG levels, because each level needs one level above and one below to compare with.
- Lowe uses $s = 3$ and $\sigma_0 = 1.6$ and **doubles both dimensions of the original image** before building the first octave. This step is called **supersampling**. A fine detail in the original image now spans more pixels, so we can centre a Gaussian at more positions around it.

> [!ex] The σ values of one octave by hand
> $s = 3$: $k = 2^{1/3} \approx 1.26$. The six Gaussian images have
> $\sigma = 1.6,\ 2.02,\ 2.54,\ 3.20,\ 4.03,\ 5.08$.
> Subtracting adjacent pairs gives 5 DoG images. The image with $\sigma = 3.20 = 2 \cdot 1.6$ is sampled at every second pixel to become the first image of octave 2, where $\sigma$ again runs from 3.2 up to about 10.2 when measured in the pixels of octave 1.

![Scale space with s = 3 and σ₀ = 1.6: octave 1 has 6 Gaussian images, subtracted into 5 DoG images. The image with σ = 3.2 is sampled at every second pixel to seed octave 2, at half the size.](figures/cv14-octaves-en.svg)

We now have the Gaussian images. To find keypoints we need to see where the image changes most between consecutive levels of blur. The first two steps of SIFT work together in the following **keypoint selection** procedure.

1. Supersample the original image (double its size).
2. Compute the smoothed images with different $\sigma$ for the entire octave.
3. Subtract adjacent images to get the DoG images of the octave.
4. Select the image with $\sigma = 2\sigma_0$ in the current octave. Keep every other row and every other column to start the next octave, then repeat steps 2 and 3.
5. In each octave, find the extrema of DoG compared with neighbouring pixels.

> [!tip] Scale and sampling interval
> Within an octave we keep the pixel grid fixed and multiply $\sigma$ by $k$ at each step. Substituting $k\sigma$ for $\sigma$ in the definition of $L$ gives the next image, $L(x, y, k\sigma) = G(x, y, k\sigma) * I(x, y)$. Both images use the same grid, so we can subtract the pixels at each position.
> The grid changes when we move to the next octave. In the calculation above, $3.20$ tells us **which image to sample**. The sampling interval is **2 pixels** along each axis. Each new pixel spans two old pixels, so the same blur measured on the new grid has $\sigma = 1.6$ again.

> [!ex] Two intervals per octave
> Try reducing Lowe's choice of $s = 3$ to $s = 2$. From $k = 2^{1/s}$ we get $k = \sqrt{2}$. Starting at $\sigma$ and multiplying repeatedly by $\sqrt{2}$ gives the levels $\sigma,\ \sqrt{2}\sigma,\ 2\sigma,\ 2\sqrt{2}\sigma,\ 4\sigma$. We count $s + 3 = 5$ Gaussian images and $s + 2 = 4$ DoG images. After just two steps we have already reached $2\sigma$, the scale that starts the next octave. The last two Gaussian images give us the DoG levels needed to compare neighbours at the upper end of the current octave. The first self-check question uses this case.

# Step 2: DoG and extrema

## Difference of Gaussians (level A)

With the scale space built, we need a measurement of "is there a blob here, at this scale". Part 3 used the scale-normalized LoG for that and introduced DoG as a cheap approximation of it. SIFT uses DoG itself:

$$
D(x, y, \sigma) = \big(G(x, y, k\sigma) - G(x, y, \sigma)\big) * I(x, y)
$$

$$
D(x, y, \sigma) = L(x, y, k\sigma) - L(x, y, \sigma)
$$

The second line holds because convolution distributes over subtraction: blurring with a difference of two Gaussians is the difference of the two blurred images.

There are two reasons for using DoG:

1. **Cheap**: the images $L$ are needed for the later steps anyway, so $D$ is just one image subtraction.
2. **A close approximation of the scale-normalized LoG** $\sigma^2 \nabla^2 G$, which is what true scale invariance requires (Part 3).

## Why DoG is close to σ²∇²G (level B)

The Gaussian satisfies the **heat diffusion equation**:

$$
\frac{\partial G}{\partial \sigma} = \sigma \nabla^2 G
$$

The intuition: increase $\sigma$ a little and the image blurs a little more, like heat spreading out to its surroundings. The left side is "how much the image changes when $\sigma$ grows", the right side is the Laplacian, exactly the thing we need. Approximate the derivative with respect to $\sigma$ by the difference between two adjacent scales:

$$
\sigma \nabla^2 G = \frac{\partial G}{\partial \sigma} \approx \frac{G(x, y, k\sigma) - G(x, y, \sigma)}{k\sigma - \sigma}
$$

Multiply both sides by $(k\sigma - \sigma) = (k-1)\sigma$:

$$
G(x, y, k\sigma) - G(x, y, \sigma) \approx (k - 1)\,\sigma^2 \nabla^2 G
$$

The constant $(k - 1)$ is the same at every scale, so it does not move the extrema. The approximation error goes to 0 as $k \to 1$. Lowe found that in practice this error has almost no effect on the stability of keypoints, even for a fairly large $k$ such as $\sqrt{2}$.

## Finding the extrema (level A)

A sample $X$ in a DoG image is a **candidate keypoint** if it is the **greatest or the least** of all its **26 neighbours**: the 8 pixels around it in the same level, 9 pixels in the level with the smaller $\sigma$ and 9 pixels in the level with the larger $\sigma$ (see the 26-neighbour figure in Part 3). Both maxima and minima are taken, because a bright blob gives a negative DoG and a dark blob gives a positive one. The comparison happens only between DoG levels of the same octave, because another octave has a different image size.

This check is cheap: most samples are eliminated after the first few comparisons.

# Step 3: Keypoint localization

## The problem

An extremum found on the grid is located only to within one pixel and one scale level, and in the higher octaves one pixel corresponds to 2, 4, 8 pixels of the original image. Moreover, if these extrema were used directly, the number of keypoints in one image would be very large, and many of them are weak (low contrast) or lie on edges. This step does two things: **refine the position** and **filter out unstable points**.

## Refinement with a Taylor expansion (level A)

Expand $D$ around the sample up to the quadratic terms, with $\mathbf{x} = (x, y, \sigma)^T$ the offset from the sample:

$$
D(\mathbf{x}) = D + \frac{\partial D}{\partial \mathbf{x}}^T \mathbf{x} + \frac{1}{2}\,\mathbf{x}^T \frac{\partial^2 D}{\partial \mathbf{x}^2}\,\mathbf{x}
$$

This is a parabola (in 3 dimensions) that approximates $D$ around the sample. Take the derivative with respect to $\mathbf{x}$ and set it to 0 to find the peak:

$$
\hat{\mathbf{x}} = -\left(\frac{\partial^2 D}{\partial \mathbf{x}^2}\right)^{-1} \frac{\partial D}{\partial \mathbf{x}}
$$

The first and second derivatives are computed with differences of neighbouring samples. In 1D the formula reduces to $\hat{x} = -D' / D''$. This is the familiar Newton step: approximate the function by a parabola and jump to the peak of the parabola.

> [!tip] Use the sample as the origin
> Evaluate $D$ and its derivatives **at the current sample**. In these local coordinates, $\hat{\mathbf{x}}$ is the offset from the sample to the estimated extremum. To locate the refined point in the image, add the first two components of this vector to the sample's pixel coordinates. The last component tells us how much to adjust the scale.

> [!ex] By hand in 1D
> Three neighbouring DoG samples along $x$: $D(-1) = 0.20$, $D(0) = 0.30$, $D(+1) = 0.26$.
> $D' \approx \frac{0.26 - 0.20}{2} = 0.03$ (central difference).
> $D'' \approx 0.26 - 2(0.30) + 0.20 = -0.14$.
> $\hat{x} = -\frac{0.03}{-0.14} \approx 0.214$: the true peak is 0.214 pixel to the right.

![Three samples 0.20, 0.30, 0.26 and the parabola through them. The true peak is at x̂ = 0.214, with value 0.3032.](figures/cv14-taylor-en.svg)

If the magnitude of any component of $\hat{\mathbf{x}}$ exceeds 0.5, the estimated extremum is closer to another sample. Move the origin to that sample, recompute the derivatives and estimate the offset again.

## Rejecting low-contrast points (level A)

In step 2 an extremum only has to be larger than its neighbours, even by a tiny amount. A ripple of noise on a flat region passes too. We remove such points using the size of $D$ at the peak. Substituting $\hat{\mathbf{x}}$ into the expansion, the quadratic term equals minus one half of the linear term, so the value at the peak is

$$
D(\hat{\mathbf{x}}) = D + \frac{1}{2} \frac{\partial D}{\partial \mathbf{x}}^T \hat{\mathbf{x}}
$$

If $|D(\hat{\mathbf{x}})| < 0.03$ the point is too faint and easily corrupted by noise: **reject** it. Lowe's threshold 0.03 assumes that image brightness has been scaled to the range 0 to 1. For an image in 0 to 255 the equivalent threshold is $0.03 \times 255 \approx 7.65$. So whenever you meet the threshold 0.03, check which scale the image is on.

For the three samples above we get $D(\hat{x}) = 0.30 + \frac{1}{2}(0.03)(0.214) \approx 0.3032 > 0.03$, so we keep the point.

## Rejecting points on edges (level A)

DoG responds strongly along edges, even though the position along an edge is poorly determined: sliding along the edge barely changes $D$, so a small amount of noise moves the keypoint somewhere else. We recognize these points by their **principal curvatures**: across the edge $D$ curves strongly, along the edge it is nearly flat. A real blob curves strongly in both directions.

> [!ex] A vertical edge
> Picture the vertical edge of a door frame. Move **across the edge** along $x$ and $D$ changes rapidly around the extremum. Move **along the edge** in the $y$ direction and you can pass through several pixels with almost no change in $D$. We can tell which column the door frame occupies, but we have little evidence for which row to match in a second image. If the frame tilts, these two directions tilt with it.

The curvature of $D$ at a point is measured by the 2 by 2 **Hessian** (the second derivatives, computed with differences of neighbours):

$$
H = \begin{bmatrix} D_{xx} & D_{xy} \\ D_{xy} & D_{yy} \end{bmatrix}
$$

The two eigenvalues of $H$ are proportional to the two principal curvatures. Let $\alpha$ be the eigenvalue with the larger magnitude and $\beta$ the other one. When they have the same sign, we are interested in their **ratio** $r = \alpha / \beta$ (so $\alpha = r\beta$). As with Harris, we can use the trace and determinant to test this ratio without computing either eigenvalue separately.

$$
\text{Tr}(H) = D_{xx} + D_{yy} = \alpha + \beta
$$

$$
\text{Det}(H) = D_{xx} D_{yy} - D_{xy}^2 = \alpha\beta
$$

Dividing the squared trace by the determinant cancels $\beta$ and leaves only $r$:

$$
\frac{\text{Tr}(H)^2}{\text{Det}(H)} = \frac{(\alpha + \beta)^2}{\alpha\beta} = \frac{(r\beta + \beta)^2}{r\beta^2} = \frac{(r + 1)^2}{r}
$$

The expression $(r+1)^2 / r$ has its minimum 4 at $r = 1$ (the two curvatures are equal) and grows as $r$ grows. Lowe chooses $r = 10$: **keep** the keypoint if

$$
\frac{\text{Tr}(H)^2}{\text{Det}(H)} < \frac{(10 + 1)^2}{10} = 12.1
$$

and reject it if the ratio reaches or exceeds the threshold. Check the determinant before dividing. If $\text{Det}(H) < 0$, the principal curvatures have opposite signs, indicating a saddle point. A zero determinant means at least one direction has zero curvature. Reject the point in either case.

![Tr(H) squared over Det(H) as a function of the ratio r: minimum 4 at r = 1, threshold 12.1 at r = 10. Above the threshold the point is edge-like and rejected.](figures/cv14-edge-en.svg)

> [!tip] Which side of the threshold to keep
> Picture a round blob. A cut through the centre gives the same profile of $D$ in every direction. The principal curvatures are equal, so $r = 1$ and the squared trace divided by the determinant is 4, the lowest point on the graph. We want to **keep** this point. As the region looks more like the edge of the door frame, the curvatures differ more and the ratio rises. With a positive determinant and Lowe's threshold, we therefore keep points with a ratio **below 12.1**.

> [!ex] The edge test by hand
> $H = \begin{bmatrix} 1 & 0.1 \\ 0.1 & 0.8 \end{bmatrix}$: $\text{Tr} = 1.8$, $\text{Det} = 0.8 - 0.01 = 0.79$, ratio $= 3.24 / 0.79 \approx 4.10 < 12.1$. Kept.
> $H = \begin{bmatrix} 1.2 & 0.1 \\ 0.1 & 0.05 \end{bmatrix}$: $\text{Tr} = 1.25$, $\text{Det} = 0.06 - 0.01 = 0.05$, ratio $= 1.5625 / 0.05 = 31.25 > 12.1$. Rejected, this is an edge.

Try marking the keypoints on a portrait, such as the photograph of Einstein. Start with all the DoG extrema. After the contrast test, many points on patches of evenly lit skin disappear. After the edge test, fewer points remain along smooth contours. On Lowe's $233 \times 189$ pixel image, the count fell from 832 initial extrema to 729 points after the contrast test and 536 after the edge test.

> [!tip] Same as Harris, and different
> The same idea of "both directions must change strongly", and the same trick of using trace and determinant instead of eigenvalues. The matrix differs: Harris uses $M$, made of **products of first derivatives** summed over a window; SIFT uses the Hessian, made of **second derivatives** of $D$ at one point.

# Step 4: Orientation assignment

## Why an orientation is needed (level A)

At this stage each keypoint has a position $(x, y)$ and a scale $\sigma$. If we also give it an **orientation** $\theta$, and then measure everything in the next step **relative to that orientation**, then rotating the image rotates both the orientation and the measured region with it, and the descriptor stays the same. That is how SIFT gets rotation invariance. The orientation has two uses: making the matching invariant to rotation, and helping to decide whether a training image is actually present in a test image.

The orientation must be something **measured from the image itself**, so that it rotates with the image. The natural choice is the dominant gradient direction around the keypoint.

## The gradient at each pixel (level A)

Use the Gaussian image $L$ whose scale is closest to the scale of the keypoint (so that every measurement is made at the keypoint's own size). For each pixel in the region around the keypoint:

$$
m(x, y) = \sqrt{\big(L(x{+}1, y) - L(x{-}1, y)\big)^2 + \big(L(x, y{+}1) - L(x, y{-}1)\big)^2}
$$

$$
\theta(x, y) = \tan^{-1}\frac{L(x, y{+}1) - L(x, y{-}1)}{L(x{+}1, y) - L(x{-}1, y)}
$$

> [!warn] Use atan2
> The plain $\tan^{-1}$ only returns angles between $-90°$ and $90°$, and cannot tell a gradient pointing left from one pointing right. The SIFT orientation histogram covers the full $360°$, so use $\text{atan2}(\Delta y, \Delta x)$, which looks at the signs of both numerator and denominator.

> [!ex] By hand
> Around a pixel: $L(x{+}1, y) = 0.6$, $L(x{-}1, y) = 0.2$, $L(x, y{+}1) = 0.5$, $L(x, y{-}1) = 0.2$.
> $\Delta x = 0.4$, $\Delta y = 0.3$, $m = \sqrt{0.16 + 0.09} = 0.5$.
> $\theta = \text{atan2}(0.3, 0.4) \approx 36.87°$: it falls into the bin $30°$ to $40°$ of the 36-bin histogram.

## The orientation histogram (level A)

1. Divide $360°$ into **36 bins** of $10°$ each.
2. Each pixel in the region around the keypoint votes into the bin containing its $\theta$, with weight = magnitude $m$ times a **Gaussian-weighted circular window** whose $\sigma$ is **1.5 times the scale** of the keypoint (pixels far from the centre contribute less).
3. The **highest peak** gives the orientation of the keypoint.
4. Every other peak that reaches **at least 80% of the highest peak** creates one more keypoint at the same position and scale but with that orientation. Lowe reports that only about 15% of points get multiple orientations, but they contribute a lot to the stability of matching.

Before applying the 80% threshold, check that the bin is a **local peak**. It must be higher than both neighbours. The bin immediately beside the main peak may exceed 80%, but its taller neighbour makes it part of the same peak. In the figure below, the peak between $220°$ and $230°$ is separate from the main peak and high enough to qualify. We will build a separate descriptor for each orientation.

Lowe also fits a parabola through the peak and the two bins beside it to get an orientation more precise than $10°$, the same idea as the Taylor refinement of step 3.

![A 36-bin histogram: the main peak at 80° to 90° is the keypoint orientation; the peak at 220° to 230° reaches 80% of the main peak, so it creates one more keypoint.](figures/cv14-orient-en.svg)

At this stage each keypoint has 4 numbers: $x$, $y$, scale and orientation.

# Step 5: Keypoint descriptor

## Building the 128-number vector (level A)

Those four numbers say where the keypoint is, how big it is and which way it faces. Now comes the main job: describing the region around it with a vector that can be compared between two images. The opening section already gave the general recipe: histograms of gradient directions over small cells. In detail:

1. Take a window of **16 by 16** samples around the keypoint, on the image $L$ at the keypoint's scale.
2. **Rotate** the coordinates of the window and every gradient orientation **relative to the keypoint orientation** (subtract the keypoint's $\theta$ from the direction of each gradient). This is where rotation invariance is actually carried out.
3. Multiply the magnitude of each sample by a Gaussian whose $\sigma$ is **one half the width of the window**. There are two reasons: a small shift of the window does not cause a sudden change in the descriptor, and gradients far from the keypoint (which may belong to another object) get less weight.
4. Divide the window into **4 by 4 subregions**, each of 4 by 4 samples.
5. Each subregion counts a histogram of **8 orientations** (each bin $45°$), weighted by magnitude.
6. Concatenate: $4 \times 4 \times 8 = 128$ numbers.

![Left: 16 × 16 gradients around the keypoint, divided into 4 × 4 cells. Right: each cell is collected into an 8-direction histogram, drawn as a star with 8 rays. Joining the 16 histograms gives 128 numbers.](figures/cv14-desc-en.svg)

Why histograms over small cells: a gradient that moves by 1 to 2 pixels still falls into the same cell and the same bin, so the descriptor tolerates imprecise positions and small deformations. Yet the 16 cells still keep the information "what lies where" around the keypoint, so the descriptor remains very distinctive. Lowe also splits each vote between neighbouring bins and cells (trilinear interpolation, level C), so that a gradient near a boundary does not make the descriptor jump.

## Normalization against illumination change (level A)

- **Added brightness** $I + b$: gradients do not change, the descriptor does not change.
- **Contrast change** $aI$: every gradient is multiplied by $a$, so the vector is multiplied by $a$. Normalizing the vector to **unit length** cancels $a$.
- **Non-linear illumination change** (camera saturation, shading on 3D surfaces): a few gradients become unusually large. Lowe **clips every component larger than 0.2** down to 0.2, then normalizes to unit length again. This makes the directions of the gradients matter more than the size of a few strong ones.

> [!ex] Normalization by hand (a shortened 4-number vector)
> $v = (3, 4, 0, 0)$, length 5. Normalize: $(0.6, 0.8, 0, 0)$. Clip at 0.2: $(0.2, 0.2, 0, 0)$. Normalize again: $(0.707, 0.707, 0, 0)$.
> If the image has twice the contrast, $v = (6, 8, 0, 0)$ gives exactly the same result.
> In a real 128-number vector the components are usually much smaller, so the clipping only touches a few exceptionally large components.

> [!tip] Changes in lighting and viewpoint
> Photograph a line of text on a book cover twice. If the contrast doubles, the gradients double in strength and normalization brings the vector back to its original unit length. If you tilt the book a little, the strokes of each letter may shift inside a cell while its histogram stays almost the same. A larger tilt can move strokes into another cell or hide them altogether. The descriptor can then change substantially. SIFT tolerates only a limited change in 3D viewpoint.

To sum up, at this point we have: found rough locations of features with DoG, localized the keypoints more accurately, thresholded poor keypoints, determined the orientation, and computed a 128-number vector for each keypoint. What remains is to use those vectors.

# Matching keypoints between two images

## Nearest neighbour (level A)

One image is the sample containing the object we look for (the training sample). The other is a scene that might contain that object (the world picture). Both images already have keypoints and descriptors across many octaves. For each keypoint of the sample image, find the keypoint of the scene image whose descriptor is **nearest** in Euclidean distance ($L_2$, Part 5) between the two 128-number vectors. Keypoints from **all octaves** are compared with each other, because the same spot may land in a different octave in the two images.

The problem: many keypoints of the sample image have **no correct match** in the scene image (they belong to the background, or are occluded). Nearest neighbour still returns some point, and it is completely wrong. An absolute threshold on the distance does not work well either, because some descriptors are more distinctive than others.

## Ratio test (level A)

Lowe compares the distance to the **closest** neighbour $d_1$ with the distance to the **second closest** $d_2$. If

$$
\frac{d_1}{d_2} < 0.8
$$

the match is accepted, otherwise it is rejected. The key idea is the ratio of the distance of the closest neighbour to that of the second closest; the threshold 0.8 is Lowe's choice.

The idea: a correct match stands out clearly from every other candidate. If the second candidate is almost as close as the first, the match is ambiguous and likely wrong. In the paper, the threshold 0.8 removes about 90% of the false matches while losing less than 5% of the correct ones.

![Top: d₁ = 0.30, d₂ = 0.45, ratio 0.67 below 0.8, accepted. Bottom: 0.40 and 0.44, ratio 0.91, rejected.](figures/cv14-ratio-en.svg)

The result is usually drawn as lines joining keypoints of the sample image to the corresponding keypoints in the scene: the matches stay correct although the object is rotated, resized and partly occluded.

With thousands of keypoints, comparing every pair is slow. Lowe uses an approximate variant of the k-d tree called Best-Bin-First (level C). After matching, the remaining pairs are verified geometrically. Part 7 shows how to do this with RANSAC and a homography.

## What SIFT is invariant to

| Change | How SIFT handles it |
|---|---|
| Scale | Extrema in scale space, descriptor measured at the keypoint's scale |
| Rotation | Orientation assignment, descriptor measured relative to that orientation |
| Added brightness | Only gradients are used |
| Contrast | Normalization to unit length |
| Non-linear illumination | Clip at 0.2 and renormalize (partial) |
| 3D viewpoint | Histograms over small cells absorb small deformations (partial) |

# HOG: Histogram of Oriented Gradients

## A different problem

SIFT describes a small region around **each keypoint** in order to match points. Dalal and Triggs (2005) wanted to answer a different question: **does this window contain a person?** They detect no keypoints. Instead they lay a **dense grid** over the whole window, count a histogram of gradient orientations in every cell, and join everything into one long vector that goes into a classifier. People are usually upright, so HOG does **not** need rotation invariance. The shape of a person shows in the distribution of edge directions: shoulders, head, the two legs.

We start by handling gamma and colour, then compute gradients. Each pixel casts a vote according to its position and gradient orientation. We normalize contrast over overlapping groups of cells called blocks. We then join the block vectors from the entire region being tested (the detection window) and pass the result to a linear SVM to decide whether the window contains a person.

![The HOG chain: gamma and colour normalization, gradients with [−1, 0, 1], votes into 8 × 8 pixel cells with 9 bins, normalization over blocks of 2 × 2 cells, the whole 64 × 128 window collected into 3780 numbers, linear SVM.](figures/cv14-hogpipe-en.svg)

> [!tip] Follow one pixel through HOG
> We will use the pedestrian detector settings of Dalal and Triggs. Pick a pixel on the shoulder of a shirt in the $64 \times 128$ pixel window. Its gradient contributes to the 9-bin histogram of an $8 \times 8$ pixel cell. That cell can belong to several blocks of $2 \times 2$ cells. Each time we group it with different neighbours, we normalize the same histogram using the contrast of that group. This is why we need to count blocks to find the length of the final vector.

## Step 1: Gamma and colour normalization (level B)

The input image may be gamma-compressed (taking the square root of the brightness) to reduce the effect of illumination. Dalal and Triggs found that this step helps only a little, because the block normalization that follows does the job better. For colour images, the gradient is computed separately in each channel and the channel with the largest magnitude at each pixel is kept.

## Step 2: Gradients (level A)

The Dalal and Triggs paper tried the following masks:

| Name | Mask |
|---|---|
| centered | $[-1,\ 0,\ 1]$ |
| uncentered | $[-1,\ 1]$ |
| cubic-corrected | $[1,\ -8,\ 0,\ 8,\ -1]$ |
| diagonal | $\begin{bmatrix} 0 & 1 \\ -1 & 0 \end{bmatrix}$ and the other diagonal mask |
| Sobel | $3 \times 3$ as in Part 2 |

The surprising result of the paper: the **simplest** mask $[-1, 0, 1]$, with **no smoothing beforehand**, works best. Smoothing or larger masks blur exactly the thin edges we need. The mask is applied horizontally to get $G_x$ and vertically to get $G_y$.

Imagine lining up the training images of people so that their heads and shoulders roughly coincide. At each pixel, average the gradient magnitudes across the images. Details on individual shirts occur in different places and fade into the background. The contours of the head, shoulders and sides of the body tend to line up, so they remain visible in the **average gradient magnitude image**.

> [!ex] The gradient for HOG by hand
> A pixel has left neighbour 50, right 80, top 60, bottom 20 (the $y$ axis points down).
> $G_x = 80 - 50 = 30$, $G_y = 20 - 60 = -40$, magnitude $= \sqrt{900 + 1600} = 50$.
> $\text{atan2}(-40, 30) \approx -53.13°$. HOG for people uses **unsigned** orientation (from $0°$ to $180°$): add $180°$ to get $126.87°$.

## Step 3: Votes into cells (level A)

- Divide the window into **cells** of $8 \times 8$ pixels.
- Each cell has a histogram of **9 bins** covering $0°$ to $180°$ (each bin $20°$). "Unsigned" means a gradient pointing up and one pointing down count as the same: a bright edge on a dark background and a dark edge on a bright background are the same edge. For people, clothes and background can have any colour, so the sign carries no meaning.
- Each pixel votes with a weight equal to its **magnitude**.
- The vote is split between the **two nearest bins** according to distance (bilinear interpolation), so that an angle near a bin boundary does not make the histogram jump.
- The paper also splits the vote by **position** between neighbouring cells (level C), the same idea as the trilinear interpolation of SIFT. In the calculations below we keep the cell fixed to isolate the effect of orientation on the vote.

For the calculations below we centre the 9 bins at $0°, 20°, \dots, 160°$. For an angle $\theta$ between centres $b$ and $b + 20$, bin $b$ receives $m \cdot \frac{(b + 20) - \theta}{20}$ and bin $b + 20$ receives the rest. Bins $160°$ and $0°$ are neighbours because $180° \equiv 0°$. An angle of $170°$ falls halfway between these centres, so each bin receives half the magnitude.

![A gradient at 77° with magnitude 10 lies between bin 60 and bin 80: bin 80 gets 8.5, bin 60 gets 1.5.](figures/cv14-vote-en.svg)

> [!ex] Splitting the gradient vote by hand
> $\theta = 126.87°$, $m = 50$, between the bins $120°$ and $140°$, at 6.87 from bin 120.
> Bin 120 gets $50 \cdot \frac{140 - 126.87}{20} \approx 32.83$, bin 140 gets $50 - 32.83 = 17.17$.

> [!warn] Different conventions
> Figure IA5 in the appendix to *(Re-)Imag(in)ing Price Trends* by Jiang, Kelly and Xiu uses $0°, 20°, \dots, 160°$ as **bin centres**, as we did above. M.-E. Ilas and C. Ilas (2018) use these angles as **bin boundaries** when describing standard HOG in *A New Method of Histogram Computation for Efficient Implementation of the HOG Algorithm*. The first bin then runs from $0°$ to $20°$, so the centres lie at $10°, 30°, \dots, 170°$. With the same distance-based voting rule, a gradient at $170°$ now gives its entire magnitude to the last bin. Before computing votes, check whether the angles on a histogram mark centres or boundaries.

A separate choice is whether to keep the sign of the gradient. With **signed orientations**, 8 directions spaced $45°$ apart can cover a full circle, with centres from $0°$ to $315°$. Opposite gradients then vote in different bins. Dalal and Triggs tested both options. For people they chose 9 **unsigned** bins spanning $0°$ to $180°$. For some other objects, such as cars, the sign of the gradient can help with recognition.

## Step 4: Block normalization (level A)

A cell histogram is proportional to gradient magnitude, and magnitude is proportional to contrast. Brightness and contrast vary a lot between regions of an image (half of a person in the shade). Normalizing the whole window once, as SIFT does, is not enough. So HOG normalizes **locally**:

- Group $2 \times 2$ cells into a **block** ($16 \times 16$ pixels). The vector of a block has $4 \times 9 = 36$ numbers.
- The block moves by **one cell** (8 pixels) at a time, so blocks **overlap** by 50%. Each cell appears in up to 4 blocks, each time normalized with a different neighbourhood. It sounds redundant, but the paper shows that this overlap clearly improves the results.
- Each block vector $v$ is normalized in one of the following ways ($\epsilon$ is a small number that avoids division by 0):

| Name | Formula |
|---|---|
| L1-norm | $v \to v / (\lVert v \rVert_1 + \epsilon)$ |
| L1-sqrt | $v \to \sqrt{v / (\lVert v \rVert_1 + \epsilon)}$ |
| L2-norm | $v \to v / \sqrt{\lVert v \rVert_2^2 + \epsilon^2}$ |
| L2-Hys | L2-norm, clip values larger than 0.2, then renormalize |

L2-Hys is exactly how SIFT normalizes its descriptor. In the paper, L2-Hys, L2-norm and L1-sqrt perform about equally well, L1-norm is a little worse, and no normalization at all is much worse.

> [!ex] Block normalization by hand (shortened to 4 numbers)
> $v = (4, 2, 1, 2)$, ignoring $\epsilon$.
> L2: $\lVert v \rVert_2 = \sqrt{16 + 4 + 1 + 4} = 5$, giving $(0.8, 0.4, 0.2, 0.4)$.
> L1: $\lVert v \rVert_1 = 9$, giving $(0.444, 0.222, 0.111, 0.222)$.
> L1-sqrt: take the square root of each L1 value, giving $(0.667, 0.471, 0.333, 0.471)$.
> An image with twice the contrast gives $v = (8, 4, 2, 4)$ and all three results stay the same.

There are two block shapes: **R-HOG** (square blocks made of square cells, the main scheme above) and **C-HOG** (circular blocks divided by radius and angle, like shape context). The two give similar results. R-HOG is more common because it is simpler (level B). For R-HOG the paper also multiplies each pixel's vote by a Gaussian centred on the block, to give less weight to pixels near the block's border (level C), like the Gaussian window of SIFT.

## Step 5: The window vector and the SVM (level A)

The standard window for people is $64 \times 128$ pixels:

- $8 \times 16 = 128$ cells,
- the block moves one cell at a time, so there are $(8 - 1) \times (16 - 1) = 7 \times 15 = 105$ blocks,
- each block has 36 numbers, so the final vector has length $105 \times 36 = 3780$.

![A 64 × 128 window divided into 8 × 16 cells; a block of 2 × 2 cells moves one cell at a time. The first three blocks overlap. 105 blocks × 36 = 3780 numbers.](figures/cv14-hogwin-en.svg)

This vector goes into a **linear SVM** trained on images of people and of non-people: the score is $\mathbf{w}^T \mathbf{x} + b$, and a positive score means "person". To detect people in a large image, scan the window across the image at several scales. Part 9 covers this sliding window method in more detail.

HOG is usually illustrated by a black picture with short white strokes. It is the HOG descriptor of one window drawn out: each cell holds a bundle of strokes in the different directions, and a direction with a larger histogram value is drawn brighter. The outline of a person is visible in it: head, shoulders, the sides of the body and the legs. The paper shows that the SVM puts its largest positive weights on exactly those contour regions: the classifier has learned "the shape of a person" from the directions of edges.

## How SIFT and HOG differ

| | SIFT | HOG |
|---|---|---|
| Purpose | Match points between images | Describe a whole window for classification |
| Location | Sparse keypoints, detected | Dense fixed grid |
| Scale, rotation | Invariant (measured at the keypoint's scale and orientation) | No. Scale is handled by scanning many scales |
| Gradient orientation | 8 bins over $360°$ | 9 bins over $180°$ (unsigned) |
| Normalization | The whole 128-number vector | Per block, with overlapping blocks |
| Size | 128 | 3780 for a $64 \times 128$ window |

# A full worked problem

> [!ex] Problem
> (a) SIFT uses $\sigma_0 = 1.6$ and $s = 3$ intervals per octave. Give $k$, the σ of every Gaussian image in the first octave, the number of DoG images, and the σ of the image that seeds the second octave.
> (b) Along $x$, three neighbouring DoG samples are $0.20, 0.30, 0.26$. Find the sub-pixel offset of the extremum and its value. Is it kept by the contrast test?
> (c) At a candidate keypoint, $D_{xx} = 1.2$, $D_{yy} = 0.05$, $D_{xy} = 0.1$. Is it kept with $r = 10$?
> (d) Around a pixel, $L(x{+}1, y) = 0.6$, $L(x{-}1, y) = 0.2$, $L(x, y{+}1) = 0.5$, $L(x, y{-}1) = 0.2$. Give $m$, $\theta$, and the bin in a 36-bin histogram.
> (e) A keypoint's three nearest descriptors are at distances $0.25, 0.40, 0.42$. Another keypoint's are at $0.35, 0.38, 0.60$. Which matches are accepted by the ratio test with threshold 0.8?
> (f) A HOG detector uses a $48 \times 96$ window, $8 \times 8$ cells, $2 \times 2$-cell blocks with a stride of one cell, and 9 bins. How long is the descriptor?

## Solution

(a) $k = 2^{1/3} \approx 1.26$. Six images: $\sigma = 1.6, 2.02, 2.54, 3.20, 4.03, 5.08$. There are $s + 2 = 5$ DoG images (extrema are searched in the 3 middle levels). Octave 2 starts from the image with $\sigma = 3.2$, sampled at every second pixel.

(b) $D' = 0.03$, $D'' = -0.14$, $\hat{x} = 0.214$. $D(\hat{x}) = 0.30 + \frac{1}{2}(0.03)(0.214) \approx 0.3032$. Since $|D(\hat{x})| > 0.03$: kept.

(c) $\text{Tr} = 1.25$, $\text{Det} = 0.06 - 0.01 = 0.05 > 0$. Ratio $= 1.5625 / 0.05 = 31.25 > 12.1$: rejected, the point lies on an edge.

(d) $\Delta x = 0.4$, $\Delta y = 0.3$, $m = 0.5$, $\theta = \text{atan2}(0.3, 0.4) \approx 36.87°$, bin $30°$ to $40°$ (bin number 3 when counting from 0).

(e) Keypoint 1: $0.25 / 0.40 = 0.625 < 0.8$, the match with the descriptor at distance 0.25 is accepted. Keypoint 2: $0.35 / 0.38 \approx 0.92 > 0.8$, rejected.

(f) $48 / 8 = 6$ cells across, $96 / 8 = 12$ cells down. Blocks: $(6 - 1) \times (12 - 1) = 55$. Length $= 55 \times 4 \times 9 = 1980$.

> [!warn] Common mistakes
> - Forgetting the doubling of the image for the first octave, or saying that the next octave is twice as large (it is half the size).
> - Comparing with only the 8 neighbours in the same level instead of 26.
> - Forgetting that minima of DoG are keypoints too.
> - Writing the edge condition the wrong way round: **keep** when $\text{Tr}^2 / \text{Det} < (r+1)^2 / r$.
> - Using $\tan^{-1}$ instead of atan2 for a $360°$ orientation.
> - Mixing up the 36 bins (orientation assignment) with the 8 bins (descriptor) of SIFT, and with the 9 bins of HOG.
> - Counting HOG blocks as the number of cells divided by 2 (forgetting that the block moves one cell at a time).
> - Saying that HOG is rotation invariant.

# Five self-check questions

Work through the questions on paper before opening the solutions.

1. SIFT is run with $s = 2$ and $\sigma_0 = 1.6$. Give $k$, the σ values of the Gaussian images in one octave, how many DoG images there are, and in how many DoG levels extrema are searched. What σ seeds the next octave?
2. Three neighbouring DoG samples along $x$ are $0.10$, $0.16$, $0.14$. Find the refined offset $\hat{x}$ and $D(\hat{x})$. Should the sample be moved? Does the point pass the contrast test?
3. Apply the edge test with $r = 10$ to $H_1 = \begin{bmatrix} 0.5 & 0.1 \\ 0.1 & 0.4 \end{bmatrix}$, $H_2 = \begin{bmatrix} 0.9 & 0 \\ 0 & 0.05 \end{bmatrix}$, $H_3 = \begin{bmatrix} 0.3 & 0 \\ 0 & -0.2 \end{bmatrix}$. For $H_2$, what is the ratio of the principal curvatures?
4. A HOG cell uses 9 unsigned bins centred at $0°, 20°, \dots, 160°$ with bilinear voting. Three pixels have gradients $(G_x, G_y) = (8, 6)$, $(5, -5)$ and $(0, 4)$. Give the non-zero bins of the cell histogram.
5. (a) How long is a SIFT descriptor, and a HOG descriptor for a $64 \times 128$ window with the standard settings? (b) Normalize the block vector $v = (4, 2, 1, 2)$ with L2-norm, L1-norm and L1-sqrt ($\epsilon = 0$). What happens to each result if the image contrast is tripled?

> [!sol] Question 1
> $k = 2^{1/2} \approx 1.414$. There are $s + 3 = 5$ images: $\sigma = 1.6,\ 2.26,\ 3.2,\ 4.53,\ 6.4$.
> $s + 2 = 4$ DoG images, with extrema searched in the $s = 2$ middle levels.
> The next octave starts from the image with $\sigma = 3.2 = 2\sigma_0$, sampled at every second pixel.

> [!sol] Question 2
> $D' = (0.14 - 0.10)/2 = 0.02$, $D'' = 0.14 - 0.32 + 0.10 = -0.08$.
> $\hat{x} = -0.02 / (-0.08) = 0.25$. It is below 0.5, so the sample does not need to be moved.
> $D(\hat{x}) = 0.16 + \frac{1}{2}(0.02)(0.25) = 0.1625 > 0.03$: it passes the contrast test.

> [!sol] Question 3
> $H_1$: $\text{Tr} = 0.9$, $\text{Det} = 0.2 - 0.01 = 0.19$, ratio $= 0.81 / 0.19 \approx 4.26 < 12.1$: kept.
> $H_2$: $\text{Tr} = 0.95$, $\text{Det} = 0.045$, ratio $= 0.9025 / 0.045 \approx 20.06 > 12.1$: rejected. The principal curvatures are in the ratio $0.9 / 0.05 = 18$.
> $H_3$: $\text{Det} = -0.06 < 0$, the two curvatures have opposite signs (a saddle point): rejected.

> [!sol] Question 4
> $(8, 6)$: $m = 10$, $\theta = 36.87°$, between bins 20 and 40. Bin 20 gets $10 \cdot \frac{40 - 36.87}{20} \approx 1.57$, bin 40 gets $8.43$.
> $(5, -5)$: $m = \sqrt{50} \approx 7.07$, $\theta = -45°$, unsigned $135°$, between bins 120 and 140. Bin 120 gets $7.07 \cdot \frac{5}{20} \approx 1.77$, bin 140 gets $5.30$.
> $(0, 4)$: $m = 4$, $\theta = 90°$, exactly halfway between bins 80 and 100: each gets 2.
> Histogram: bin 20: 1.57, bin 40: 8.43, bin 80: 2, bin 100: 2, bin 120: 1.77, bin 140: 5.30.

> [!sol] Question 5
> (a) SIFT: $4 \times 4 \times 8 = 128$. HOG: $105$ blocks $\times 36 = 3780$.
> (b) L2: $(0.8, 0.4, 0.2, 0.4)$. L1: $(0.444, 0.222, 0.111, 0.222)$. L1-sqrt: $(0.667, 0.471, 0.333, 0.471)$.
> Tripling the contrast multiplies $v$ by 3, so numerator and denominator are both multiplied by 3 (with $\epsilon = 0$): all three results stay the same.

# Memory card

| Concept | What to remember |
|---|---|
| Descriptor | A vector describing the region around a point, comparable between two images |
| SIFT in 5 steps | Scale space, DoG, localization, orientation, descriptor |
| Scale space | $L = G(\sigma) * I$, an octave doubles $\sigma$, the next octave's image is half the size |
| Lowe's parameters | $\sigma_0 = 1.6$, $s = 3$, $k = 2^{1/s}$, $s + 3$ images, $s + 2$ DoG, first image doubled |
| DoG | $L(k\sigma) - L(\sigma) \approx (k - 1)\sigma^2 \nabla^2 G$, from $\partial G / \partial \sigma = \sigma \nabla^2 G$ |
| Extrema | Greatest or least among 26 neighbours |
| Taylor | $\hat{\mathbf{x}} = -(\partial^2 D / \partial \mathbf{x}^2)^{-1} \partial D / \partial \mathbf{x}$, 1D: $-D'/D''$ |
| Contrast | Reject if $\lvert D(\hat{\mathbf{x}}) \rvert < 0.03$ |
| Edge | Keep if $\text{Tr}(H)^2 / \text{Det}(H) < (r+1)^2/r = 12.1$, reject if $\text{Det} < 0$ |
| Orientation | 36 bins, weight $m$ times a Gaussian of $1.5\sigma$, peaks from 80% create new keypoints |
| Descriptor | $16 \times 16$, rotated to the orientation, $4 \times 4$ cells, 8 bins, 128 numbers, normalize, clip at 0.2, renormalize |
| Ratio test | $d_1 / d_2 < 0.8$ |
| HOG | Gamma, gradient $[-1, 0, 1]$, $8 \times 8$ cells with 9 unsigned bins, $2 \times 2$ blocks with a stride of 1 cell |
| HOG voting | By magnitude, split between the two nearest bins |
| Block normalization | L1, L1-sqrt, L2, L2-Hys (clip at 0.2) |
| Window | $64 \times 128$: 105 blocks, 3780 numbers, linear SVM |

# Going deeper: RootSIFT

Arandjelović and Zisserman (2012) noticed that a SIFT descriptor is a histogram, and that when two histograms are compared with Euclidean distance the large bins dominate the small ones. They proposed **RootSIFT**: normalize the descriptor with $L_1$, then take the square root of each component. This is exactly the **L1-sqrt** operation in the HOG normalization table above. Comparing two RootSIFT vectors with Euclidean distance is equivalent to comparing the two original SIFT vectors with the Hellinger kernel, a more sensible way to compare histograms. The reason: for two $L_1$-normalized vectors $x$ and $y$, the dot product of $\sqrt{x}$ and $\sqrt{y}$ is $\sum_i \sqrt{x_i y_i}$, which is the Hellinger kernel. The change takes a few lines of code and no extra storage, yet image retrieval results improve clearly, so RootSIFT is very widely used.

# Going deeper: fast descriptors, SURF and ORB

SIFT is accurate but slow for real-time video. Two ways to speed it up:

- **SURF** (Bay et al., 2006): replaces Gaussians with box filters computed from an integral image (each sum over a rectangle needs only 4 lookups, whatever the size of the rectangle), detects points with the determinant of the Hessian, and uses a 64-number descriptor made of sums of Haar wavelet responses.
- **ORB** (Rublee et al., 2011): detects points with FAST (comparing a ring of 16 pixels around the centre), assigns the orientation from the intensity centroid, and uses a **bit string** descriptor, BRIEF rotated to that orientation: each bit answers "is pixel $p$ brighter than pixel $q$" for 256 fixed pairs of points. Two descriptors are compared with the **Hamming distance** (the number of differing bits): the computer XORs the two strings and counts the 1 bits, which is very fast. ORB is the default choice in many SLAM systems such as ORB-SLAM.

# Going deeper: where HOG led

HOG dominated object detection from about 2005 to 2012. The next big step was **Deformable Part Models** (Felzenszwalb et al., 2010): an object is one HOG filter for the whole object plus a few HOG filters for its parts (head, arms, legs), and the parts may move around their standard positions at a cost. From 2012 on, features learned by CNNs (Part 8, Part 9) replaced HOG. Interestingly, the first layer of a trained CNN again looks like edge filters at many orientations, and the way a CNN pools information over cells and then normalizes recalls the very idea of HOG cells and blocks.

# Further reading

- D. Lowe. *Distinctive Image Features from Scale-Invariant Keypoints*. IJCV 60(2), 2004. The original paper, very clearly written. Sections 3 to 6 correspond to the steps in this lesson, section 7 covers matching.
- N. Dalal, B. Triggs. *Histograms of Oriented Gradients for Human Detection*. CVPR 2005. The experiments explain why each parameter was chosen.
- R. Arandjelović, A. Zisserman. *Three Things Everyone Should Know to Improve Object Retrieval*. CVPR 2012 (RootSIFT).
- H. Bay, T. Tuytelaars, L. Van Gool. *SURF: Speeded Up Robust Features*. ECCV 2006.
- E. Rublee, V. Rabaud, K. Konolige, G. Bradski. *ORB: An Efficient Alternative to SIFT or SURF*. ICCV 2011.
- R. Szeliski. *Computer Vision: Algorithms and Applications*, 2nd edition (2022), chapter 7 on feature detection and matching.
- Stanford CS131 on SIFT and CMU 16-385 on feature descriptors.
