---
title: "CV 2: Edges and contours"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Edges"
summary: "Noise, what an edge is, smoothing before differentiating, point and line detection, Sobel, Laplacian and LoG, Canny step by step, then contours as chain codes and polylines, with worked examples."
lang: "en"
translation: "2026-12-20-cv-2-edges-contours"
twin: "yes"
---

Look at a pencil sketch with only a few outlines and you still see at once whether it is a cat or a chair. Most shape information lives in **edges**: places where brightness changes suddenly. This lesson goes from a noisy pixel to the Canny algorithm, then to storing linked edges compactly as **contours**.

> [!key] What you need
> Lesson [0.2](/blog/2026-12-20-cv-0-2-derivative-gradient-en) (derivatives, gradient, central difference) and lesson [0.5](/blog/2026-12-20-cv-0-5-digital-images-convolution-en) (digital images, convolution, Gaussian blur). Level A means compute it by hand, B means understand and remember, C means read once.

> [!tip] Route
> Images and noise. What an edge is and where it comes from. Edges in 1D: smooth, then differentiate. Point and line detection with masks. The 2D gradient with Sobel. Second derivatives: Laplacian, LoG, zero-crossings. Canny in five steps. Finally contours: chain code, the Ψ-s plot, polylines.

# Images and noise

## Three kinds of image

| Kind | Each pixel | Example |
|---|---|---|
| Binary | 0 (black) or 1 (white) | A scanned page after thresholding |
| Grayscale | One number, usually 0 to 255 | A black and white photo |
| Color (RGB) | Three numbers R, G, B | A colour photo |

Colour to gray as in the slides (weights follow the eye's sensitivity, which is highest for green):

$$
I'(x, y) = 0.3R + 0.59G + 0.11B
$$

Example, pixel $(200, 100, 50)$: $0.3 \cdot 200 + 0.59 \cdot 100 + 0.11 \cdot 50 = 60 + 59 + 5.5 = 124.5$.

An **image histogram** counts how many pixels have each brightness. A dark image has its histogram piled on the left; a low-contrast image has it squeezed into a narrow band.

## Noise

Let $I(i, j)$ be the true value and $n(i, j)$ the noise. With **additive noise** the measured image is

$$
\hat{I}(i, j) = I(i, j) + n(i, j)
$$

| Kind | Looks like | Model |
|---|---|---|
| **Gaussian noise** (white noise) | Fine grain everywhere | $n(i, j)$ Gaussian, mean 0, standard deviation $\sigma$ |
| **Salt and pepper** | A few pixels pure white or pure black | Each pixel, with small probability, is replaced by the minimum or maximum value |

> [!tip] Which filter for which noise
> Gaussian noise: Gaussian blur. Salt and pepper: a **median filter** (the median of a $3 \times 3$ window), because one stray 255 cannot drag the median the way it drags the mean. The median filter is not in the slides, but almost every textbook covers it.

Noise matters for edges because derivatives **amplify** noise. You will see this below.

# What an edge is

> [!def] Edge, contour, boundary
> - **Edge**: a significant local change in brightness, usually on the border between two different regions.
> - **Contour**: edges **linked** into a curve. A **closed** contour surrounds a region. An **open** contour is a broken piece of boundary (high threshold, weak contrast) or a stroke of a drawing or handwriting.
> - **Boundary**: a closed contour surrounding a region.

## Where edges come from

| Cause | Example |
|---|---|
| Surface normal discontinuity | The corner of a box: two faces tilt differently and catch light differently |
| Depth discontinuity | The outline of a cup in front of a wall |
| Surface color discontinuity | Print on paper, patterns |
| Illumination discontinuity | The edge of a shadow |

> [!warn] Edges are not always object outlines
> Shadows and patterns also make strong edges. An edge detector only sees "brightness changes", not why.

## Edge shapes

![Four edge shapes along a row of pixels: a step edge jumps, a ramp edge slopes gently, a line edge is a narrow bright bar, a roof edge rises then falls.](figures/cv12-profiles-en.svg)

Perfect step edges do not exist in practice: the lens blurs them, so edges are usually ramps, plus noise.

# Edges in a 1D signal

Take one row of pixels $I(x)$. An edge is where $I$ changes fast, so where $|I'(x)|$ is **largest** (lesson 0.2).

## Noise breaks derivatives

![A noisy row of 9 pixels. Plain differences cross the threshold three times, twice falsely. Smoothing with 1 2 1 first leaves only the real peak in the middle.](figures/cv12-smooth-en.svg)

The row $f = [20, 28, 16, 26, 18, 60, 64, 58, 62]$ (positions 0 to 8). The real edge is between positions 4 and 5. Forward difference $f[x+1] - f[x]$:

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| $f[x+1] - f[x]$ | 8 | **−12** | **10** | −8 | **42** | 4 | −6 | 4 |

The threshold $|\cdot| \ge 10$ gives three edges, and $-12$ and $10$ are **false**, caused by noise.

Smooth first with the kernel $\frac{1}{4}[1, 2, 1]$, for example $s[1] = \frac{20 + 2 \cdot 28 + 16}{4} = 23$:

| $x$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| $s[x]$ | 23 | 21.5 | 21.5 | 30.5 | 50.5 | 61.5 | 60.5 |
| $s[x+1] - s[x]$ | −1.5 | 0 | 9 | **20** | **11** | −1 | |

No more false edges. But the real edge is now **spread** over two positions (20 and 11), so we need a "keep only the peak" step (Canny's non-maximum suppression).

> [!key] The 1D recipe in the slides
> 1. Convolve with a Gaussian: $s = f * g_\sigma$.
> 2. Differentiate: $s'$.
> 3. Find the maxima and minima of $s'$.
> 4. Threshold.

## Derivative theorem of convolution

Differentiation and convolution can swap places:

$$
\frac{d}{dx}(f * g) = f * \frac{dg}{dx}
$$

Instead of smoothing and then differentiating (two convolutions), differentiate the Gaussian **once** to get a kernel, then convolve the image **once** with it. That kernel is the **derivative of Gaussian**.

## Zero-crossings and the Laplacian of Gaussian

A peak of $s'$ is exactly where $s''$ **changes sign** (a zero-crossing). So we can also convolve with the second derivative of a Gaussian $g''_\sigma$ and look for zero-crossings. The 2D version of $g''$ is the **Laplacian of Gaussian** (LoG), below.

## Multi-scale

Small $\sigma$ keeps fine detail but also much noise. Large $\sigma$ smooths hard: only large, clear edges survive, and their positions shift a little. No single $\sigma$ is right for every image. That is the idea of multi-scale edge detection: look at edges at several values of $\sigma$.

# Point and line detection

This is the part of the slides called detection of discontinuities. Convolve the image with a $3 \times 3$ mask whose entries sum to 0, then keep places where $|R| \ge T$.

## Point detection

$$
\text{mask} = \begin{bmatrix} -1 & -1 & -1 \\ -1 & 8 & -1 \\ -1 & -1 & -1 \end{bmatrix}
$$

A flat region gives $R = 0$ (the mask sums to 0). A point very different from its neighbours gives a large $|R|$.

> [!ex] By hand
> Patch $\begin{bmatrix} 10 & 10 & 10 \\ 10 & 90 & 10 \\ 10 & 10 & 10 \end{bmatrix}$: $R = 8 \cdot 90 - 8 \cdot 10 = 640$. With $T = 300$ this is a point.

## Line detection

Four masks, each "likes" a thin line, one pixel wide, in one direction:

$$
R_1 = \begin{bmatrix} -1 & -1 & -1 \\ 2 & 2 & 2 \\ -1 & -1 & -1 \end{bmatrix}
\;
R_2 = \begin{bmatrix} -1 & -1 & 2 \\ -1 & 2 & -1 \\ 2 & -1 & -1 \end{bmatrix}
\;
R_3 = \begin{bmatrix} -1 & 2 & -1 \\ -1 & 2 & -1 \\ -1 & 2 & -1 \end{bmatrix}
\;
R_4 = \begin{bmatrix} 2 & -1 & -1 \\ -1 & 2 & -1 \\ -1 & -1 & 2 \end{bmatrix}
$$

$R_1$ horizontal, $R_2$ diagonal $+45°$, $R_3$ vertical, $R_4$ diagonal $-45°$. At each pixel compute all four; the mask with the largest $|R|$ gives the line direction.

> [!ex] By hand
> Patch $\begin{bmatrix} 0 & 50 & 0 \\ 0 & 50 & 0 \\ 0 & 50 & 0 \end{bmatrix}$ (a bright vertical line):
> $R_3 = 2 \cdot 150 = 300$, $R_1 = -50 + 100 - 50 = 0$, $R_2 = R_4 = -50 + 100 - 50 = 0$. $R_3$ wins: a vertical line.

# Image gradient and Sobel

A 2D image has two partial derivatives. Together they form the **gradient** (lesson 0.2):

$$
\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right) = (G_x, G_y)
$$

- **Edge strength** = gradient magnitude: $\|\nabla f\| = \sqrt{G_x^2 + G_y^2}$; the Canny slides use the approximation $|G_x| + |G_y|$.
- **Gradient direction**: $\theta = \tan^{-1}(G_y / G_x)$. The gradient points towards the **brighter** side.
- **The edge runs perpendicular** to the gradient.

## Prewitt and Sobel

The central difference $[-1, 0, 1]$ is sensitive to noise. Two popular $3 \times 3$ masks differentiate along one axis and **smooth along the other**:

$$
\text{Prewitt: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
\qquad
\text{Sobel: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},
\;
G_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

Prewitt averages three rows ("averaging provides noise suppression"). Sobel gives the middle row weight 2 ("more importance to the center point"). Sobel is the product of the smoothing $[1, 2, 1]$ and the derivative $[-1, 0, 1]$.

> [!warn] The y axis convention
> In images the $y$ axis **points down**. With the $G_y$ mask above, $G_y > 0$ means the bottom is brighter than the top. State your convention in the exam.

## Sobel by hand

![A 3 by 3 patch with a diagonal edge, bright at the bottom right. The gradient points down and right at 45 degrees, the edge runs perpendicular to it.](figures/cv12-sobel-en.svg)

Patch $P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}$. Multiply cell by cell with the mask and add (correlation, as in the slides):

$$
G_x = (60 + 2 \cdot 100 + 100) - (20 + 2 \cdot 20 + 60) = 360 - 120 = 240
$$

$$
G_y = (60 + 2 \cdot 100 + 100) - (20 + 2 \cdot 20 + 60) = 360 - 120 = 240
$$

- Magnitude: $\sqrt{240^2 + 240^2} = 240\sqrt{2} \approx 339.4$. Approximation: $|G_x| + |G_y| = 480$.
- Direction: $\theta = \tan^{-1}(240/240) = 45°$, the gradient points down and right (towards the bright corner).
- The edge runs from bottom left to top right, perpendicular to the gradient.

# Laplacian and Laplacian of Gaussian

## Laplacian

The second derivative along both axes:

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}
$$

Digital approximation (lesson 0.2: $f[x-1] - 2f[x] + f[x+1]$ along each axis):

$$
\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
\qquad \text{or, including diagonals,} \qquad
\begin{bmatrix} 1 & 1 & 1 \\ 1 & -8 & 1 \\ 1 & 1 & 1 \end{bmatrix}
$$

Edges are where $\nabla^2 f$ **changes sign** (zero-crossings). The Laplacian has **no direction** (it is isotropic): one mask for every edge direction.

> [!ex] By hand
> The middle row of an image with a step edge, rows above and below identical: $\ldots, 10, 10, 50, 50, \ldots$. With the 4-neighbour mask:
> at the 10 next to the edge: $10 + 10 + 10 + 50 - 4 \cdot 10 = 40$; at the 50 next to the edge: $50 + 50 + 50 + 10 - 4 \cdot 50 = -40$.
> The sign flips from $+40$ to $-40$: the edge lies between those two pixels.

> [!warn] The Laplacian is very sensitive to noise
> A second derivative amplifies noise even more than a first derivative. Never use a bare Laplacian on real images; always smooth first.

## Laplacian of Gaussian (LoG, Marr-Hildreth)

Smooth with a Gaussian, then take the Laplacian. By the derivative theorem these combine into one kernel $\nabla^2 g_\sigma$, an upside-down "Mexican hat". The $5 \times 5$ version in the slides:

$$
\begin{bmatrix}
0 & 0 & 1 & 0 & 0 \\
0 & 1 & 2 & 1 & 0 \\
1 & 2 & -16 & 2 & 1 \\
0 & 1 & 2 & 1 & 0 \\
0 & 0 & 1 & 0 & 0
\end{bmatrix}
$$

The entries sum to 0, so flat regions give 0.

**A simple way to find zero-crossings** (slides): paint every positive value white, every negative value black, and the edges are the black/white borders.

| | Gradient (Sobel) | Zero-crossing (LoG) |
|---|---|---|
| Derivative | First, find peaks | Second, find sign changes |
| Edge direction | Yes ($\theta$) | No |
| Edges | Thick, need thinning | **Thin** already (1 pixel) |
| Quirk | | Many **closed loops**, a "spaghetti" look |
| Noise | Moderate | More sensitive |

> [!tip] DoG
> The difference of two Gaussian blurs with different $\sigma$ (Difference of Gaussians) approximates the LoG more cheaply. The slides' "edge detection by subtraction" (smoothed image minus original) is the same idea: what the smoothing removes is the high-frequency part, which is edges and detail.

# The Canny edge detector

Canny (1986) set three criteria for a good edge detector and designed the algorithm around them:

1. **Good detection**: find the real edges, few false ones.
2. **Good localization**: detected edges sit close to the true position.
3. **Single response**: each edge gives **one** line, not a band several pixels thick.

## Five steps

| Step | What | Why |
|---|---|---|
| 1. Image smoothing | Convolve with a Gaussian | Less noise, fewer false edges |
| 2. Gradient computation | Sobel gives $G_x, G_y$, magnitude | Find strong changes |
| 3. Edge direction | $\theta = \tan^{-1}(G_y/G_x)$, rounded to 0°, 45°, 90°, 135° | To know which neighbours to compare |
| 4. Non-maximum suppression | Keep a pixel only if it beats **both** neighbours **along the gradient** | Edges 1 pixel thin (single response) |
| 5. Hysteresis | Two thresholds high and low; keep weak edges connected to strong ones | Unbroken edges, no isolated specks |

The $5 \times 5$ Gaussian in the slides ($\sigma = 1.4$):

$$
\frac{1}{159}
\begin{bmatrix}
2 & 4 & 5 & 4 & 2 \\
4 & 9 & 12 & 9 & 4 \\
5 & 12 & 15 & 12 & 5 \\
4 & 9 & 12 & 9 & 4 \\
2 & 4 & 5 & 4 & 2
\end{bmatrix}
$$

159 is the sum of the entries ($17 + 38 + 49 + 38 + 17$); dividing by it keeps the average brightness.

> [!warn] Two places the slides are easy to misread
> - The slides write $\Theta = \tan^{-1}(x / y)$. The standard formula is $\theta = \tan^{-1}(G_y / G_x)$ (or atan2), the gradient angle measured from the $x$ axis. In the exam write the standard one and say so.
> - Non-maximum suppression compares the two neighbours **along the gradient**, that is, **perpendicular to the edge**. "Perpendicular neighbors" in the slides means perpendicular to the edge, not to the gradient.

## Rounding the direction

| $\theta$ (gradient, mod 180°) | Direction | Compare with |
|---|---|---|
| $[0°, 22.5°)$ or $[157.5°, 180°)$ | 0° | Left and right |
| $[22.5°, 67.5°)$ | 45° | One diagonal pair |
| $[67.5°, 112.5°)$ | 90° | Above and below |
| $[112.5°, 157.5°)$ | 135° | The other diagonal pair |

Which diagonal pair belongs to 45° depends on whether $y$ points up or down. Just remember the rule: the two cells lie on the line through the pixel along the gradient.

## Non-maximum suppression and hysteresis by hand

![Three 5 by 6 grids: the magnitude, the grid after non-maximum suppression with only the peak of each row, and after hysteresis keeping the connected 85, 90, 55, 45 and dropping 25 and the isolated 50.](figures/cv12-canny-en.svg)

The magnitude after step 2. The gradient is horizontal everywhere (a vertical edge), so each cell is compared with its **left and right**:

| | c0 | c1 | c2 | c3 | c4 | c5 |
|---|---|---|---|---|---|---|
| r0 | 10 | 30 | **85** | 40 | 10 | 10 |
| r1 | 10 | 40 | **90** | 50 | 10 | 10 |
| r2 | 10 | **55** | 50 | 20 | 10 | 10 |
| r3 | 10 | 20 | **45** | 30 | 10 | 10 |
| r4 | 10 | 10 | **25** | 10 | **50** | 10 |

**Non-maximum suppression**: in row r0 only 85 beats both sides (30 and 40). r1 keeps 90. r2 keeps 55 (beats 10 and 50). r3 keeps 45. r4 keeps 25 and 50. Everything else becomes 0.

**Hysteresis** with high $= 70$, low $= 30$:

- Strong ($\ge 70$): 85, 90. Kept.
- Below low: 25. Dropped.
- Weak (between 30 and 70): 55, 45, 50. Kept only if **connected** (8 neighbours) to a pixel that is already an edge.
  - 55 at (r2, c1) touches 90 at (r1, c2) diagonally: **kept**.
  - 45 at (r3, c2) touches the 55 just kept: **kept**. The edge grows this way.
  - 50 at (r4, c4) touches no surviving pixel: **dropped**.

Result: one thin edge $85 \to 90 \to 55 \to 45$, unbroken, with no isolated specks.

> [!key] Why two thresholds
> One high threshold breaks edges where contrast is weak. One low threshold picks up noise. Hysteresis uses strong edges as "seeds" and lets them grow along connected weak pixels. Canny suggests high about 2 to 3 times low.

# Contours

An edge detector gives a pile of separate pixels. The next step is to link them into curves and store them compactly.

## What makes a good contour representation

- **Efficiency**: compact, few numbers.
- **Accuracy**: follows the real edges.
- **Effectiveness**: convenient for later steps (recognition, measurement).

The simplest representation is an **ordered list of edge pixels**: as accurate as the edges, but the least compact and hard to use. A stronger one is to **fit a curve** with a formula (line segments, circular arcs): edge errors average out, and it is more compact and more useful.

## Basic notions

- A contour is a sequence of **8-connected** pixels (each pixel has 8 neighbours: 4 sides and 4 diagonals).
- **Open contour**: two end pixels with one neighbour each. **Closed contour**: no ends, every pixel has exactly two neighbours.
- **Contour length**: horizontally or vertically adjacent pixels are 1 apart, diagonal ones $\sqrt{2}$ apart.
- **Interpolation**: the curve passes **through** the points. **Approximation**: it passes **near** them, not necessarily through.

## Geometry of curves (level C)

- Three forms: explicit $y = f(x)$, implicit $f(x, y) = 0$, parametric $(x(u), y(u))$.
- Arc length: $\int_{u_1}^{u_2} \sqrt{x'(u)^2 + y'(u)^2}\, du$. Unit tangent $t(u) = p'(u) / \|p'(u)\|$.
- On a digital contour: the **left k-slope** is the direction from $p_{i-k}$ to $p_i$, the **right k-slope** from $p_i$ to $p_{i+k}$, and the **k-curvature** is their difference. Using $k > 1$ reduces staircase noise.
- Length $S = \sum_{i=2}^{n} \sqrt{(x_i - x_{i-1})^2 + (y_i - y_{i-1})^2}$, end-to-end distance $D$. The ratio $S/D$ measures how winding the curve is: a straight line has $S/D = 1$.

# Chain code

Instead of every pixel's coordinates, store the **first pixel** and the **direction** to each next pixel. There are 8 directions, numbered 0 to 7 (Freeman chain code):

![The eight chain code directions: 0 right, 2 up, 4 left, 6 down, odd numbers diagonal. On the right, a six pixel contour with chain code 0 7 6 4 3 2.](figures/cv12-chain-en.svg)

| Code | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| Direction | → | ↗ | ↑ | ↖ | ← | ↙ | ↓ | ↘ |

**Algorithm**: start at a boundary pixel A, find the next boundary pixel among the 8 neighbours, record the direction code (break ties by always taking the largest, or always the smallest, code), and continue until no boundary pixels are left.

## By hand

A closed contour starting at $(0, 0)$, going clockwise: right to $(1, 0)$, diagonally down-right to $(2, 1)$, down to $(2, 2)$, left to $(1, 2)$, diagonally up-left to $(0, 1)$, up back to $(0, 0)$.

- Chain code: **0 7 6 4 3 2**.
- Length: 4 straight steps and 2 diagonal: $4 + 2\sqrt{2} \approx 6.83$.
- Open or closed: the step vectors add up to $(0, 0)$, so closed.

## Normalising (level B, after Gonzalez and Woods)

- **Depends on the start point**: rotate the sequence cyclically to get the smallest number. 0 7 6 4 3 2 rotates to 076432, 764320, ..., and the smallest is 076432.
- **Depends on rotation**: use the **first difference**, the number of counter-clockwise steps between consecutive codes, $(c_i - c_{i-1}) \bmod 8$, treating the sequence as a circle. For 0 7 6 4 3 2: $(0 - 2) \bmod 8 = 6$, then $7, 7, 6, 7, 7$. Rotating the shape by $90°$ adds 2 to every code and leaves the first difference unchanged.

> [!key] Weaknesses of chain codes (slides)
> They depend on the start point, allow only 8 directions, and are sensitive to noise (one misplaced pixel changes the codes).

# Slope representation (Ψ-s plot)

A "continuous" chain code: walk along the contour, record the **tangent angle** $\psi$ against the **arc length** $s$ walked, and plot $\psi$ against $s$.

- A straight segment is a flat stretch (constant angle). A sharp corner is a jump. A circular arc is a steady slope.
- Changing the start point **shifts the plot along $s$**. Rotating the object **shifts it along $\psi$**.
- A closed contour gives a **periodic** plot.
- Not very tolerant to noise.

**Slope density function**: the histogram of tangent angles along a contour. Correlating the histogram of a model with that of an image contour gives the object's **orientation**, which helps recognition.

# Curve fitting

Four models, from simple to complex: **line segments**, **circular arcs**, **conic sections** (ellipse, parabola, hyperbola, degree 2), **cubic splines** (degree 3, for smooth curves). The more complex the model, the fewer pieces it needs for the same contour.

## Goodness of fit

Let $d_i$ be the distance of edge point $i$ from the fitted curve and $L$ the curve length.

| Measure | Formula | Meaning |
|---|---|---|
| Maximum absolute error | $\max_i \lvert d_i \rvert$ | How far the worst point is |
| Mean squared error | $\frac{1}{n}\sum d_i^2$ | Average deviation |
| Normalized maximum error | $\max_i \lvert d_i \rvert / L$ | Independent of length, unitless |
| $S / D$ | length / end-to-end distance | Complexity of the curve |

Distance from point $(u, v)$ to the line through $(x_1, y_1)$ and $(x_2, y_2)$, where $D$ is the distance between those two points:

$$
d = \frac{\lvert (y_1 - y_2)u + (x_2 - x_1)v + x_1 y_2 - x_2 y_1 \rvert}{D}
$$

## Polyline splitting (top-down)

Also known as the Ramer-Douglas-Peucker algorithm.

1. Join the two ends of the contour with a segment (for a closed contour, the two farthest points).
2. Find the point **farthest** from that segment.
3. If its error exceeds the threshold, **split** there (a new vertex).
4. Repeat for each sub-segment until every segment is close enough.

![Polyline splitting on 6 points: P0 P5 is farthest from P2, so split; P2 P5 is 0.8 from P3, so split again; the result is the polyline P0 P2 P3 P5.](figures/cv12-split-en.svg)

> [!ex] By hand, threshold 0.5
> Points $P_0(0, 0)$, $P_1(1, 2)$, $P_2(2, 3)$, $P_3(4, 2.5)$, $P_4(5, 1)$, $P_5(6, 0)$.
>
> **Pass 1**, segment $P_0P_5$ lies on the $x$ axis, so the distances are the $y$ values: $2, 3, 2.5, 1$. The farthest is $P_2$ with $3 > 0.5$: split.
>
> **Segment $P_0P_2$**: the distance of $P_1$ is $\frac{\lvert 3 \cdot 1 - 2 \cdot 2 \rvert}{\sqrt{13}} \approx 0.28 < 0.5$: keep.
>
> **Segment $P_2P_5$**: from $(2, 3)$ to $(6, 0)$, $D = 5$, $d = \frac{\lvert 3u + 4v - 18 \rvert}{5}$. $P_3$: $\frac{\lvert 12 + 10 - 18 \rvert}{5} = 0.8$. $P_4$: $0.2$. Split at $P_3$.
>
> **Segment $P_3P_5$**: $P_4$ is $\frac{\lvert 2.5 \cdot 5 + 2 \cdot 1 - 15 \rvert}{\sqrt{10.25}} \approx 0.16$ away: keep.
>
> Result: the polyline $P_0 P_2 P_3 P_5$, 6 points down to 4 vertices.

The slides use the **normalized** maximum error (divided by segment length) as the criterion. The procedure is identical; only the number compared with the threshold changes.

## Other methods

- **Segment merging (bottom-up)**: start with the first two points, keep adding points to the current segment (updating the line by least squares) until a point deviates too far, then start a new segment.
- **Split and merge**: split as above, then allow two adjacent segments to **merge** if the merged one is still close enough. Alternate splitting and merging until nothing changes.
- **Hop-along**: a sliding window of $k$ points. Fit a segment from the first to the last point of the window. If the error is too large, shrink the window to the point of maximum error. If it fits, compare its direction with the previous segment and merge them if similar. Then slide the window on.
- **Circular arcs**: replace a few consecutive segments with an arc through the first point, the last point and one middle point. Useful for estimating curvature.
- **Conic sections and cubic splines**: represent complex contours with fewer pieces. A conic can be fitted through three vertices of the polyline.

# Exam-style worked example

> [!ex] Problem
> Given the patch $\begin{bmatrix} 100 & 100 & 100 \\ 100 & 100 & 100 \\ 20 & 20 & 20 \end{bmatrix}$.
> (a) Compute Sobel $G_x$, $G_y$ at the centre, the magnitude (both formulas), the gradient direction and the edge direction.
> (b) In Canny, which two neighbours does this pixel compare with during non-maximum suppression?
> (c) Compute the Laplacian (4-neighbour mask) at the centre.

## Solution

(a) $G_x = (100 + 200 + 20) - (100 + 200 + 20) = 0$. $G_y = (20 + 40 + 20) - (100 + 200 + 100) = 80 - 400 = -320$.

Magnitude $= 320$, approximation $|G_x| + |G_y| = 320$. $\theta = \tan^{-1}(-320 / 0) = -90°$: the gradient points **up** ($y$ points down, so $G_y < 0$ means the top is brighter). The edge is **horizontal**.

(b) Direction $90°$ (mod 180°): compare with the cells **above** and **below**.

(c) $100 + 20 + 100 + 100 - 4 \cdot 100 = -80$.

> [!warn] Common mistakes
> - Mixing up the edge direction with the gradient direction (they are perpendicular).
> - Forgetting that the image $y$ axis points down when saying whether the gradient points up or down.
> - Non-maximum suppression along the edge instead of along the gradient.
> - Hysteresis that drops every weak edge, forgetting "keep it if connected to a strong one".
> - Counting a diagonal chain code step as 1 instead of $\sqrt{2}$.
> - Using the Laplacian on a noisy image without smoothing first.

# Five self-check questions

Work them on paper before opening the solutions.

1. Apply the Sobel operator to the centre of $\begin{bmatrix} 50 & 50 & 50 \\ 50 & 50 & 10 \\ 50 & 10 & 10 \end{bmatrix}$. Give $G_x$, $G_y$, the magnitude ($\sqrt{G_x^2 + G_y^2}$ and $|G_x| + |G_y|$) and the gradient direction. Which way does the edge run?
2. For the patch $\begin{bmatrix} 10 & 10 & 10 \\ 10 & 50 & 10 \\ 10 & 10 & 10 \end{bmatrix}$, compute the 4-neighbour Laplacian and the point-detection response at the centre. Is it a point if $T = 200$?
3. Gradient magnitudes along the gradient direction are $[20, 65, 80, 75, 30, 50, 40]$. Apply non-maximum suppression (ignore the two end values), then hysteresis with high $= 70$, low $= 40$. Which positions remain?
4. A contour starts at a pixel and has chain code $0\,0\,7\,6\,4\,4\,3\,2$. Is it closed? What is its length? Give its first difference.
5. Apply polyline splitting with threshold 1 to the points $(0, 0), (1, 1), (2, 3), (3, 1), (4, 0)$. Which vertices remain? What is the normalized maximum error of the very first line?

> [!sol] Question 1
> $G_x = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50) = 80 - 200 = -120$.
> $G_y = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50) = -120$.
> Magnitude $= 120\sqrt{2} \approx 169.7$, approximation $240$.
> $\theta = \text{atan2}(-120, -120) = -135°$: the gradient points up and left, towards the bright corner. The edge runs perpendicular to it, along the diagonal from bottom left to top right.

> [!sol] Question 2
> Laplacian $= 4 \cdot 10 - 4 \cdot 50 = -160$. Point response $= 8 \cdot 50 - 8 \cdot 10 = 320 \ge 200$: a point.

> [!sol] Question 3
> NMS: 80 beats 65 and 75, kept. 50 beats 30 and 40, kept. 65 and 75 are below 80, dropped. 30 dropped.
> Hysteresis: 80 is strong, kept. 50 is weak and both its neighbours are now 0, so it is not connected to a strong edge: dropped.
> Only the position of 80 remains.

> [!sol] Question 4
> Steps: $(1,0)$, $(1,0)$, $(1,1)$, $(0,1)$, $(-1,0)$, $(-1,0)$, $(-1,-1)$, $(0,-1)$ ($y$ points down). They sum to $(0, 0)$: closed.
> Length $6 + 2\sqrt{2} \approx 8.83$.
> First difference $(c_i - c_{i-1}) \bmod 8$, circular: $6, 0, 7, 7, 6, 0, 7, 7$.

> [!sol] Question 5
> First segment $(0,0)$ to $(4,0)$: distances $1, 3, 1$. Split at $(2, 3)$.
> Segment $(0,0)$ to $(2,3)$: $(1,1)$ is $\frac{\lvert 3 - 2 \rvert}{\sqrt{13}} \approx 0.28$ away, keep.
> Segment $(2,3)$ to $(4,0)$: $(3,1)$ is $\frac{\lvert 9 + 2 - 12 \rvert}{\sqrt{13}} \approx 0.28$ away, keep.
> Vertices $(0,0), (2,3), (4,0)$. Normalized max error of the first segment $= 3/4 = 0.75$.

# Memory card

| Concept | Remember |
|---|---|
| Grayscale | $0.3R + 0.59G + 0.11B$ |
| Noise | Additive $\hat{I} = I + n$. Gaussian: blur. Salt and pepper: median |
| Edge | Strong brightness change. From normal, depth, colour, lighting |
| 1D | Gaussian, derivative, find peaks, threshold |
| Derivative theorem | $\frac{d}{dx}(f * g) = f * g'$ |
| Point mask | 8 in the middle, −1 around, $\lvert R \rvert \ge T$ |
| Line masks | $R_1$ horizontal, $R_2$ +45°, $R_3$ vertical, $R_4$ −45° |
| Sobel | $[-1, 0, 1]$ times the smoothing $[1, 2, 1]$ |
| Gradient | Magnitude $\sqrt{G_x^2 + G_y^2}$ or $\lvert G_x \rvert + \lvert G_y \rvert$, edge perpendicular to gradient |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$, zero-crossings, no direction, noise sensitive |
| LoG | Gaussian then Laplacian, thin edges, closed loops |
| Canny | Smooth, gradient, direction (4 bins), NMS, hysteresis |
| NMS | Compare the two neighbours along the gradient |
| Hysteresis | Strong kept, weak kept if connected to strong, below low dropped |
| Contour length | Straight 1, diagonal $\sqrt{2}$ |
| Chain code | 0 → counter-clockwise to 7 ↘, first difference removes rotation |
| Ψ-s plot | Tangent angle against arc length; rotation shifts $\psi$, start point shifts $s$ |
| Polyline splitting | Join the ends, split at the farthest point, repeat |

# Further reading

- Gonzalez and Woods, *Digital Image Processing* (4th ed.), chapter 10 (point, line and edge detection, Canny, LoG) and chapter 11 (chain codes, polygonal approximation). The point and line masks in the slides come from here.
- Jain, Kasturi and Schunck, *Machine Vision* (1995), chapter 5 (edge detection) and chapter 6 (contours). The contour part of the slides follows chapter 6 closely.
- Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed.), section 7.2 (edges and contour tracking).
- John Canny, *A Computational Approach to Edge Detection*, IEEE TPAMI 1986.
- Marr and Hildreth, *Theory of Edge Detection*, 1980: the origin of LoG and zero-crossings.
- CMU 16-385 lecture on image gradients and edges, Stanford CS131 lecture on edge detection.
- Rob Fergus's slides (NYU), a reference used by the lecturer.

Next is part 3: corners and blobs.
