---
title: "CV 2: Edges and contours"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Edges"
summary: "Noise, what an edge is, smoothing before differentiating, point and line detection, Sobel, Laplacian and LoG, Canny step by step, then contours as chain codes and polylines, with worked examples."
lang: "en"
translation: "cv/2-edges-contours"
twin: "yes"
---

Look at a pencil sketch with only a few outlines and you still see at once whether it is a cat or a chair. Most shape information lives in **edges**: places where brightness changes suddenly. This lesson goes from a noisy pixel to the Canny algorithm, then to storing linked edges compactly as **contours**.

> [!key] What you need
> Lesson [0.2](/learn/cv/0-2-derivative-gradient-en) (derivatives, gradient, central difference) and lesson [0.5](/learn/cv/0-5-digital-images-convolution-en) (digital images, convolution, Gaussian blur). At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember the material. At **level C**, read for the main idea.

> [!tip] Roadmap
> We start with a row of pixels to see why we smooth before taking derivatives. In 2D we use masks to detect points and lines, then look for edges with Sobel, the Laplacian and the LoG. Canny uses the gradient to thin edges and then links them. We represent the resulting contours with chain codes, Ψ-s plots and polylines. After the memory card, three sections go deeper into why we use a Gaussian, how the Hough transform finds lines among scattered edge pixels and how edge detectors learn from data.

# Images and noise

Before looking for edges we should know what we are holding. To a computer an image is just a grid of numbers, and those numbers are never clean.

## Three kinds of image

| Kind | Each pixel | Example |
|---|---|---|
| Binary | 0 (black) or 1 (white) | A scanned page after thresholding |
| Grayscale | One number, usually 0 to 255 | A black and white photo |
| Color (RGB) | Three numbers R, G, B | A colour photo |

Colour to gray with the formula below (weights follow the eye's sensitivity, which is highest for green):

$$
I'(x, y) = 0.3R + 0.59G + 0.11B
$$

Example, pixel $(200, 100, 50)$: $0.3 \cdot 200 + 0.59 \cdot 100 + 0.11 \cdot 50$ $= 60 + 59 + 5.5 = 124.5$.

An **image histogram** counts how many pixels have each brightness. For example a 4-pixel image with values $10, 10, 200, 10$ has a bar of height 3 at level 10 and a bar of height 1 at level 200. A dark image has its histogram piled on the left; a low-contrast image has it squeezed into a narrow band.

## Noise

Photograph the same white wall twice in a row. The two images never agree pixel for pixel: one pixel reads 200 the first time and 203 the second. That deviation from the true value is noise.

Let $I(i, j)$ be the true value and $n(i, j)$ the noise. With **additive noise** the measured image is

$$
\hat{I}(i, j) = I(i, j) + n(i, j)
$$

| Kind | Looks like | Model |
|---|---|---|
| **Gaussian noise** (white noise) | Fine grain everywhere | $n(i, j)$ Gaussian, mean 0, standard deviation $\sigma$ |
| **Salt and pepper** | A few pixels pure white or pure black | Each pixel, with small probability, is replaced outright by another value, most often pure black or pure white |

Both models can be written as formulas. Gaussian noise: each $n(i, j)$ is drawn at random from a distribution whose density is proportional to $e^{-x^2 / 2\sigma^2}$, so small noise is common and large noise is rare. Salt and pepper: for each pixel draw two random numbers $t$ and $r$, uniform in $[0, 1]$, and compare $t$ with a threshold $l$:

$$
\hat{I}(i, j) =
\begin{cases}
I(i, j) & t < l \\
s_{min} + r\,(s_{max} - s_{min}) & t \ge l
\end{cases}
$$

For example $l = 0.95$: about 95% of the pixels are untouched and the other 5% are replaced by a random value between $s_{min}$ and $s_{max}$. Some texts call the two random variables $p, q$ instead of $t, r$. They are the same thing.

![Gaussian noise moves every pixel a little. Salt and pepper noise makes a few pixels completely wrong, black or white.](figures/cv12-noise-en.svg)

> [!tip] Which filter for which noise
> For Gaussian noise, a Gaussian blur helps small fluctuations in nearby pixels cancel out. For salt and pepper noise, try a **median filter**. Take a $3 \times 3$ window containing $10, 12, 11, 255, 10, 13, 12, 11, 10$. A single pixel with value 255 pulls the mean up to $344 / 9 \approx 38$. Sort the values in increasing order and 255 comes last, leaving $11$ in the middle. The median filter replaces the central pixel with this middle value.

Noise matters for edges because derivatives **amplify** noise. You will see this below.

# What an edge is

Hand a machine a grid of numbers and ask where the outline of the cup is. The machine does not know what a cup is. The only thing it can measure is how much the number changes from one pixel to the next. Where it changes a lot is an edge. Three words are often mixed up and are worth keeping apart:

> [!def] Edge, contour, boundary
> - **Edge**: a significant local change in brightness, usually on the border between two different regions.
> - **Contour**: edges **linked** into a curve. A **closed** contour surrounds a region, and filling its inside (a filling algorithm) gives the pixels of the region. An **open** contour is a broken piece of boundary (high threshold, weak contrast) or a stroke of a drawing or handwriting.
> - **Boundary**: a closed contour surrounding a region.

## Where edges come from

The brightness of a pixel depends on how the surface is tilted, how far it is from the camera, what colour it is and how it is lit. A sudden change in any one of the four makes an edge.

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

Start with the easiest case. Take one row of pixels $I(x)$. An edge is where $I$ changes fast, so where $|I'(x)|$ is **largest** (lesson 0.2).

## Noise breaks derivatives

![A noisy row of 9 pixels. Plain differences cross the threshold three times, twice falsely. Smoothing with 1 2 1 first leaves only the real peak in the middle.](figures/cv12-smooth-en.svg)

The row $f = [20, 28, 16, 26, 18, 60, 64, 58, 62]$ (positions 0 to 8). The real edge is between positions 4 and 5. Forward difference $f[x+1] - f[x]$:

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|---|
| $f[x+1] - f[x]$ | 8 | **−12** | **10** | −8 | **42** | 4 | −6 | 4 |

The threshold $|\cdot| \ge 10$ gives three edges, and $-12$ and $10$ are **false**, caused by noise.

The cure: before taking differences, replace each pixel by a weighted average of itself and its two neighbours, so that the noise of three pixels partly cancels. This is the 1-D discrete convolution, $y[t] = \sum_k x[k]\,h[t - k]$. Move the kernel $h$ along the signal $x$, and at each position multiply pair by pair and add (lesson 0.5). Use the kernel $\frac{1}{4}[1, 2, 1]$, for example $s[1] = \frac{20 + 2 \cdot 28 + 16}{4} = 23$:

| $x$ | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| $s[x]$ | 23 | 21.5 | 21.5 | 30.5 | 50.5 | 61.5 | 60.5 |
| $s[x+1] - s[x]$ | −1.5 | 0 | 9 | **20** | **11** | −1 | |

No more false edges. But the real edge is now **spread** over two positions (20 and 11), so we need a "keep only the peak" step (Canny's non-maximum suppression).

> [!key] The 1D recipe
> 1. Convolve with a Gaussian: $s = f * g_\sigma$.
> 2. Differentiate: $s'$.
> 3. Find the maxima and minima of $s'$.
> 4. Threshold.

## Derivative theorem of convolution

The 1D recipe above passes over the signal twice: once to smooth, once to differentiate. On a large image each pass is expensive. Can they be merged into one? Yes, because differentiation and convolution can swap places:

$$
\frac{d}{dx}(f * g) = f * \frac{dg}{dx}
$$

We can differentiate the Gaussian before processing the image. The resulting kernel is the **derivative of Gaussian**. We compute it **once** and reuse it at every position. Convolving the image with this kernel gives the derivative of the smoothed image in a single pass, saving one convolution over the entire image.

Try it on the example above. Merging the smoothing $\frac{1}{4}[1, 2, 1]$ with the difference gives a single set of weights $\frac{1}{4}[-1, -1, 1, 1]$. Apply it to the four pixels around the edge, $26, 18, 60, 64$: $\frac{-26 - 18 + 60 + 64}{4} = 20$. That is the 20 in the table, from one pass.

## Zero-crossings and the Laplacian of Gaussian

Finding a peak of $s'$ means comparing every value with both sides. There is another way to see it: up to the peak $s'$ is rising, past the peak it is falling. So the derivative of $s'$ goes from positive to negative.

In the table above $s'$ is $-1.5, 0, 9, 20, 11, -1$. Take differences once more to get $s''$: $1.5, 9, 11, -9, -12$. The sign flips from $+11$ to $-9$, right at the peak 20.

![The peak of s′ sits exactly where s″ changes sign from positive to negative: the zero crossing.](figures/cv12-zero-en.svg)

A peak of $s'$ is exactly where $s''$ **changes sign** (a zero-crossing). So we can also convolve with the second derivative of a Gaussian $g''_\sigma$ and look for zero-crossings. The 2D version of $g''$ is the **Laplacian of Gaussian** (LoG), below.

## Multi-scale

The Gaussian has one knob, $\sigma$. How far should it be turned? Small $\sigma$ keeps fine detail but also much noise. Large $\sigma$ smooths hard: only large, clear edges survive, and their positions shift a little. No single $\sigma$ is right for every image. That is the idea of multi-scale edge detection: look at edges at several values of $\sigma$.

# Point and line detection

Edges are not the only kind of sudden change. A speck of dust on the sensor is a stray **point**. A scratch or a power cable is a thin **line**. Points, lines and edges form one group called detection of discontinuities.

All three work the same way. Move a $3 \times 3$ mask whose entries sum to 0 over the image, compute the response $R$ at each pixel (multiply each mask cell by the pixel under it and add), then keep places where $|R| \ge T$. Such a mask is a high-pass filter: flat regions give 0 and fast changes give large numbers.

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

To identify the direction of a diagonal mask, look at the three cells with weight 2. In $R_2$ they run from bottom left to top right. In $R_4$ they run from top left to bottom right. Reversing the $y$ axis changes the sign of the angle while the three cells still mark the same line.

Of the three, edge detection is by far the most common, because isolated points and thin lines are rare in practical applications. The idea behind most edge detectors is to compute a local derivative operator. That comes next.

# Image gradient and Sobel

Along one row of pixels an edge comes in one kind: brighter or darker as you move right. In a 2D image an edge also has a **direction**: vertical, horizontal or diagonal. One derivative number cannot give both strength and direction. Two are needed: how much brightness changes moving right, and how much moving down. Those are the two partial derivatives. Together they form the **gradient** (lesson 0.2):

$$
\nabla f = \left(\frac{\partial f}{\partial x}, \frac{\partial f}{\partial y}\right) = (G_x, G_y)
$$

- **Edge strength** = gradient magnitude: $\|\nabla f\| = \sqrt{G_x^2 + G_y^2}$; Canny is often run with the approximation $|G_x| + |G_y|$.
- **Gradient direction**: $\theta = \tan^{-1}(G_y / G_x)$. The gradient points towards the **brighter** side.
- **The edge runs perpendicular** to the gradient.

## Prewitt and Sobel

A digital image is a discrete grid of numbers, so it cannot be differentiated the calculus way. There are two routes: reconstruct a continuous image and take its gradient, or take differences of neighbouring pixels (finite differences). In practice everyone uses the second. The simplest difference is the central difference $[-1, 0, 1]$, but it looks at one row only and so is sensitive to noise. Two popular $3 \times 3$ masks differentiate along one axis and **smooth along the other**:

$$
\text{Prewitt: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
\qquad
\text{Sobel: } G_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix},
\;
G_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

To compute $G_x$, subtract the left pixel from the right pixel in each row. Prewitt combines the three differences with equal weights to reduce the effect of noise. Sobel gives the middle difference weight 2 because that row passes through the pixel of interest. This explains why the Sobel mask factors into vertical smoothing with $[1, 2, 1]$ and horizontal differentiation with $[-1, 0, 1]$.

> [!warn] The y axis convention
> Here the image $y$ axis **points down**. The $G_y$ mask subtracts the weighted sum of the top row from that of the bottom row. So $G_y > 0$ means the bottom is brighter. When $G_y < 0$, the vertical component of the gradient points up.

## Sobel by hand

![A 3 by 3 patch with a diagonal edge, bright at the bottom right. The gradient points down and right at 45 degrees, the edge runs perpendicular to it.](figures/cv12-sobel-en.svg)

Patch $P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}$. Multiply cell by cell with the mask and add (correlation, the usual hand method):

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

Sobel needs two masks, and the edges it gives are several pixels thick (remember the 1D example: both 20 and 11 passed the threshold). The 1D section showed another route: the second derivative changes sign exactly at the edge. This section takes that route to 2D.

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

> [!warn] Different conventions
> Gonzalez and Woods show both sign conventions for the Laplacian in chapter 3 of *Digital Image Processing*. We use the masks above with a negative centre. Reversing every sign gives $4$ at the centre and $-1$ at the four neighbours. The 8-neighbour version then has $8$ at the centre and $-1$ at all eight neighbours, exactly the point detection mask. Every response changes sign at once, so adjacent pixels with opposite signs still have opposite signs. The zero-crossings stay in the same places.

> [!ex] By hand
> The middle row of an image with a step edge, rows above and below identical: $\ldots, 10, 10, 50, 50, \ldots$. With the 4-neighbour mask:
> at the 10 next to the edge: $10 + 10 + 10 + 50 - 4 \cdot 10 = 40$; at the 50 next to the edge: $50 + 50 + 50 + 10 - 4 \cdot 50 = -40$.
> The sign flips from $+40$ to $-40$: the edge lies between those two pixels.

> [!warn] The Laplacian is very sensitive to noise
> A second derivative amplifies noise even more than a first derivative. Never use a bare Laplacian on real images; always smooth first.

## Laplacian of Gaussian (LoG, Marr-Hildreth)

A bare Laplacian fears noise. A Gaussian cures noise. Putting the two together is the idea of Marr and Hildreth (1980): smooth with a Gaussian, then take the Laplacian. By the derivative theorem the two steps combine into one kernel $\nabla^2 g_\sigma$:

$$
g_\sigma(x, y) = \frac{1}{2\pi\sigma^2}\, e^{-\frac{x^2 + y^2}{2\sigma^2}},
\qquad
\nabla^2 g_\sigma = \frac{x^2 + y^2 - 2\sigma^2}{\sigma^4}\, g_\sigma
$$

At the centre ($x = y = 0$) the kernel is negative. Beyond the radius $\sqrt{2}\,\sigma$ it is positive, then fades to 0. That shape is the upside-down "Mexican hat". Three 2D filters are worth comparing side by side: the Gaussian (smoothing), the derivative of Gaussian (edges in one direction) and the Laplacian of Gaussian (edges in every direction). A common $5 \times 5$ version:

$$
\begin{bmatrix}
0 & 0 & 1 & 0 & 0 \\
0 & 1 & 2 & 1 & 0 \\
1 & 2 & -16 & 2 & 1 \\
0 & 1 & 2 & 1 & 0 \\
0 & 0 & 1 & 0 & 0
\end{bmatrix}
$$

The entries sum to 0, so flat regions give 0. The centre is negative ($-16$) and the ring around it positive, the shape just described.

**A simple way to find zero-crossings**: paint every positive value white, every negative value black, and the edges are the black/white borders.

| | Gradient (Sobel) | Zero-crossing (LoG) |
|---|---|---|
| Derivative | First, find peaks | Second, find sign changes |
| Edge direction | Yes ($\theta$) | No |
| Edges | Thick, need thinning | **Thin** already (1 pixel) |
| Quirk | | Many **closed loops**, a "spaghetti" look |
| Noise | Moderate | More sensitive |

> [!tip] DoG
> The difference of two Gaussian blurs with different $\sigma$ (Difference of Gaussians) approximates the LoG more cheaply. The "edge detection by subtraction" trick (smoothed image minus original) is the same idea: what the smoothing removes is the high-frequency part, which is edges and detail. As a filter: smoothed minus original is the image convolved with the kernel "Gaussian minus delta function" (the Gaussian kernel with 1 subtracted at its centre cell). That kernel is strongly negative in the middle and slightly positive around it, much like the LoG.

# The Canny edge detector

All the tools are now in hand: the Gaussian against noise, Sobel for strength and direction. But thresholding the gradient magnitude directly still gives poor results in two ways. Edges are several pixels thick. And a high threshold breaks edges where contrast is weak, while a low one lets in specks of noise.

Canny (1986) fixes both. He set three criteria for a good edge detector and designed the algorithm around them:

1. **Good detection**: find the real edges, few false ones.
2. **Good localization**: detected edges sit close to the true position.
3. **Single response**: each edge gives **one** line, not a band several pixels thick.

## Five steps

| Step | What | Why |
|---|---|---|
| 1. Image smoothing | Convolve with a Gaussian | Less noise, fewer false edges |
| 2. Gradient computation | Sobel gives $G_x, G_y$, magnitude | Find strong changes |
| 3. Gradient direction | $\theta = \tan^{-1}(G_y/G_x)$, rounded to 0°, 45°, 90°, 135° | To know which neighbours to compare |
| 4. Non-maximum suppression | Keep a pixel only if it beats **both** neighbours **along the gradient** | Edges 1 pixel thin (single response) |
| 5. Hysteresis | Two thresholds high and low; keep weak edges connected to strong ones | Unbroken edges, no isolated specks |

The familiar $5 \times 5$ Gaussian ($\sigma = 1.4$):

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

We measure the **gradient** angle $\theta$ from the $x$ axis. For nonzero $G_x$, the angle $\theta = \tan^{-1}(G_y / G_x)$ gives the orientation of the gradient line modulo 180°. To tell which way the gradient points along that line, use $\text{atan2}(G_y, G_x)$. It uses the signs of both components and handles vertical gradients too. If both components are zero, the gradient has no defined direction.

To thin an edge, we look for a peak in gradient magnitude **across the width of the edge**. Non-maximum suppression therefore compares the current pixel with two neighbours **along the gradient**, one on each side. For a vertical edge, we cross it horizontally and compare with the pixels on the left and right.

## Rounding the direction

A pixel has only 8 neighbours, so only 4 lines pass through it: horizontal, vertical and the two diagonals. The gradient can point at any angle, say $31°$. To compare with neighbours the angle must be rounded to one of those 4 lines.

| $\theta$ (gradient, mod 180°) | Direction | Compare with |
|---|---|---|
| $[0°, 22.5°)$ or $[157.5°, 180°)$ | 0° | Left and right |
| $[22.5°, 67.5°)$ | 45° | One diagonal pair |
| $[67.5°, 112.5°)$ | 90° | Above and below |
| $[112.5°, 157.5°)$ | 135° | The other diagonal pair |

Which diagonal pair belongs to 45° depends on whether $y$ points up or down. Just remember the rule: the two cells lie on the line through the pixel along the gradient.

For example $G_x = 100$, $G_y = 60$: $\theta = \tan^{-1}(0.6) \approx 31°$, in the 45° group. Add 180° to a negative angle first: $-135°$ becomes $45°$, because opposite directions lie on the same line.

![Non-maximum suppression: depending on the gradient angle group (red arrow), the gold pixel is compared with the two blue neighbours along the gradient line.](figures/cv12-nms-dir-en.svg)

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

In detail: whenever a pixel is added to the edge, scan its neighbours, add those that fall between low and high, and scan again from each newly added pixel (recursively).

> [!key] Why two thresholds
> One high threshold breaks edges where contrast is weak. One low threshold picks up noise. Hysteresis uses strong edges as "seeds" and lets them grow along connected weak pixels. Canny suggests high about 2 to 3 times low.

# Contours

An edge detector gives a pile of separate pixels. The next step is to link them into curves and store them compactly.

## What makes a good contour representation

- **Efficiency**: compact, few numbers.
- **Accuracy**: follows the real edges. Three things decide accuracy: the form of the curve used as a model, the performance of the fitting algorithm, and the accuracy of the edge locations that go in.
- **Effectiveness**: convenient for later steps (recognition, measurement).

The simplest representation is an **ordered list of edge pixels**: as accurate as the edges, but the least compact and hard to use. A stronger one is to **fit a curve** with a formula (line segments, circular arcs): edge errors average out, and it is more compact and more useful.

## Basic notions

- **Edge list**: an ordered set of edge points (or edge fragments). A contour is an edge list, or the curve used to represent that edge list.
- A contour is a sequence of **8-connected** pixels (each pixel has 8 neighbours: 4 sides and 4 diagonals) in which every pixel can be reached from every other.
- **Open contour**: two end pixels with one neighbour each. **Closed contour**: no ends, every pixel has exactly two neighbours.
- **Contour length** is the sum of the lengths of consecutive steps. A horizontal or vertical step covers 1 unit. A diagonal step crosses a unit square from corner to corner, so by the Pythagorean theorem its length is $\sqrt{2}$.
- **Interpolation**: the curve passes **through** the points. **Approximation**: it passes **near** them, not necessarily through.

## Geometry of curves (level C)

To say how long a contour is, how much it bends and how winding it is, we need a few measures. Reading through the list once is enough.

- Three forms: explicit $y = f(x)$, implicit $f(x, y) = 0$, parametric $(x(u), y(u))$.
- Arc length: $\int_{u_1}^{u_2} \sqrt{x'(u)^2 + y'(u)^2}\, du$. Unit tangent $t(u) = p'(u) / \|p'(u)\|$. The normal is given as the derivative of the tangent, $n(u) = p''(u)$. That holds when the parameter $u$ is arc length.
- On a digital contour: the **left k-slope** is the direction from $p_{i-k}$ to $p_i$, the **right k-slope** from $p_i$ to $p_{i+k}$, and the **k-curvature** is their difference. Using $k > 1$ reduces staircase noise. For example $k = 2$ with $p_{i-2} = (0, 0)$, $p_i = (2, 0)$, $p_{i+2} = (4, 2)$: the left slope is $0°$, the right slope is $45°$, the k-curvature is $45°$.
- Length $S = \sum_{i=2}^{n} \sqrt{(x_i - x_{i-1})^2 + (y_i - y_{i-1})^2}$, end-to-end distance $D$. The ratio $S/D$ measures how winding the curve is: a straight line has $S/D = 1$. For example the path $(0, 0)$, $(3, 0)$, $(3, 4)$: $S = 3 + 4 = 7$, $D = 5$, $S/D = 1.4$.

# Chain code

A contour of 1000 pixels stored as coordinates costs 2000 numbers. But consecutive pixels are always adjacent: given one pixel, the next has only 8 possibilities, and 3 bits are enough. So instead of every pixel's coordinates, store the **first pixel** and the **direction** to each next pixel. There are 8 directions, numbered 0 to 7 (Freeman chain code):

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
- **Depends on rotation**: use the **first difference**, the number of counter-clockwise steps between consecutive codes, $(c_i - c_{i-1}) \bmod 8$, treating the sequence as a circle. For 0 7 6 4 3 2: $(0 - 2) \bmod 8 = 6$, then $7, 7, 6, 7, 7$. Rotating the shape by $90°$ adds 2 to every code and leaves the first difference unchanged. Check: adding 2 (mod 8) to 0 7 6 4 3 2 gives 2 1 0 6 5 4, whose first difference is still $6, 7, 7, 6, 7, 7$.
- Both at once: rotate the first difference cyclically to its smallest number to get the **shape number**. Here it is 677677.

> [!key] Weaknesses of chain codes
> They depend on the start point, allow only 8 directions, and are sensitive to noise (one misplaced pixel changes the codes).

# Slope representation (Ψ-s plot)

A chain code knows only 8 directions. A circle forced into 8 directions becomes a staircase. What if any angle were allowed?

A "continuous" chain code: walk along the contour, record the **tangent angle** $\psi$ against the **arc length** $s$ walked, and plot $\psi$ against $s$.

- A straight segment is a flat stretch (constant angle). A sharp corner is a jump. A circular arc is a steady slope.
- Changing the start point **shifts the plot along $s$**. Rotating the object **shifts it along $\psi$**.
- A closed contour gives a **periodic** plot.
- Not very tolerant to noise.

> [!ex] The Ψ-s plot of a square
> A square of side 10, starting at the top left corner and going clockwise. Right: $\psi = 0°$ for $s$ from 0 to 10. Down: $\psi = -90°$ for $s$ from 10 to 20. Left: $-180°$ from 20 to 30. Up: $-270°$ from 30 to 40.
>
> The plot is four stair steps, each 10 long, each dropping $90°$. Rotate the square by $30°$ and all four steps shift $30°$ along $\psi$. Start in the middle of the top side and the plot shifts 5 along $s$. After one full lap $\psi$ has changed by exactly $360°$ and repeats: the plot is periodic.
>
> For a circle of radius $r$ the plot is a steady slope: every $r$ walked changes the angle by 1 radian. The slope of the Ψ-s plot is the curvature.

![Ψ-s plot of a square of side 10 traced clockwise: four steps, each dropping 90°. Rotating the square by 30° shifts the whole plot along ψ.](figures/cv12-psi-s-en.svg)

**Slope density function**: the histogram of tangent angles along a contour. Correlating the histogram of a model with that of an image contour gives the object's **orientation**, which helps recognition.

# Curve fitting

Chain codes and the Ψ-s plot still keep information about every pixel. But a straight table edge 300 pixels long is fully described by its two end points. Curve fitting replaces the whole run of edge points by a few curves with formulas.

Four models, from simple to complex: **line segments**, **circular arcs**, **conic sections** (ellipse, parabola, hyperbola, degree 2), **cubic splines** (degree 3, for smooth curves). The more complex the model, the fewer pieces it needs for the same contour. When to use which: line segments suit images made of straight lines and are the starting point for fitting the other models, circular arcs are handy for estimating curvature, cubic splines suit smooth curves.

## Goodness of fit

After fitting we need a number that says whether the fit is good or bad. Every method relies on the error between the fitted curve and the edge points. Let $d_i$ be the distance of edge point $i$ from the fitted curve and $L$ the curve length.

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

> [!ex] Computing the four measures
> The segment from $(2, 3)$ to $(6, 0)$ has length $L = D = 5$. The two edge points in between are $(4, 2.5)$ and $(5, 1)$, at distances $0.8$ and $0.2$ from the segment (computed in the polyline splitting example below).
>
> Maximum absolute error $= 0.8$. Mean squared error $= \frac{0.64 + 0.04}{2} = 0.34$. Normalized maximum error $= 0.8 / 5 = 0.16$.
>
> The three segments through the four points have lengths of about $2.06$, $1.80$ and $1.41$. Adding the lengths before rounding gives $S \approx 5.28$, so $S / D \approx 1.06$. Close to 1, so this piece of contour is nearly straight.

## Polyline splitting (top-down)

A **polyline** is a sequence of line segments joined end to end. The ends of each segment are edge points from the original edge list, and the points where segments join are **vertices**. A polyline is far more economical than storing every edge point, and splitting into smaller segments makes the error as small as you like. The question is where to put the vertices. There are four ways: splitting, merging, split and merge, hop-along.

The first works top-down: start with one very coarse segment and keep cutting where it is worst. It is also known as the Ramer-Douglas-Peucker algorithm.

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

Enlarging a contour also increases the distance from each point to its fitted segment. To base the split on relative error, use the **normalized maximum error**. Divide the largest distance by the length of the segment under consideration and compare that ratio with the threshold. The farthest point stays the same because all distances for that segment have the same divisor. With the example above and a normalized threshold of $0.1$: $P_0P_5$ has $3 / 6 = 0.5$, split. $P_0P_2$ has $0.28 / 3.61 \approx 0.08$, keep. $P_2P_5$ has $0.8 / 5 = 0.16$, split. $P_3P_5$ has $0.16 / 3.20 \approx 0.05$, keep. The result is still $P_0 P_2 P_3 P_5$.

An **open contour** already has two endpoints to join. On a **closed contour**, a full circuit brings us back to the starting point. Joining the first and last points would give a segment of length zero, so we could not divide by its length to compute the normalized maximum error.

Choose two points on the closed contour that are farthest apart. They divide the contour into two paths, each with distinct endpoints. Apply splitting to each path as for an open contour, then join the two polylines to close the loop.

## Other methods

Splitting looks at the whole contour before cutting. The other three walk along the contour and decide as they go, or mix both styles.

- **Segment merging (bottom-up)**: start with the first two points, keep adding points to the current segment (updating the line by least squares) until a point deviates too far, then start a new segment.
- **Split and merge**: split as above, then allow two adjacent segments to **merge** if the merged one is still close enough. Alternate splitting and merging until nothing changes.
- **Hop-along**: a sliding window of $k$ points. Fit a segment from the first to the last point of the window. If the error is too large, shrink the window to the point of maximum error. If it fits, compare its direction with the previous segment and merge them if similar. Then move the window forward.
- **Circular arcs**: replace a few consecutive segments with an arc through the first point, the last point and one middle point. Useful for estimating curvature.
- **Conic sections and cubic splines**: represent complex contours with fewer pieces. A conic can be fitted through three vertices of the polyline.

# A full worked problem

> [!ex] Problem
> Given the patch $\begin{bmatrix} 100 & 100 & 100 \\ 100 & 100 & 100 \\ 20 & 20 & 20 \end{bmatrix}$.
> (a) Compute Sobel $G_x$, $G_y$ at the centre, the magnitude (both formulas), the gradient direction and the edge direction.
> (b) In Canny, which two neighbours does this pixel compare with during non-maximum suppression?
> (c) Compute the Laplacian (4-neighbour mask) at the centre.

## Solution

(a) $G_x = (100 + 200 + 20) - (100 + 200 + 20) = 0$. $G_y = (20 + 40 + 20) - (100 + 200 + 100)$ $= 80 - 400 = -320$.

Magnitude $= 320$, approximation $|G_x| + |G_y| = 320$. With $G_x = 0$, the gradient is vertical. Since $y$ points down, $G_y < 0$ means the top is brighter. The gradient points **up** and the edge is **horizontal**. Use $\text{atan2}(-320, 0)$ to get the angle $-90°$. Avoid writing $\theta = \tan^{-1}(-320 / 0) = -90°$ because the division by zero is undefined.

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
3. One row of gradient magnitudes is $[20, 65, 80, 75, 30, 50, 40]$ and the gradient is horizontal at every pixel. Apply non-maximum suppression along the row (ignore the two end values), then hysteresis with high $= 70$, low $= 40$, assuming every pixel in the other rows is 0. Which positions remain?
4. A contour starts at a pixel and has chain code $0\,0\,7\,6\,4\,4\,3\,2$. Is it closed? What is its length? Give its first difference.
5. Apply polyline splitting with threshold 1 to the points $(0, 0), (1, 1), (2, 3), (3, 1), (4, 0)$. Which vertices remain? What is the normalized maximum error of the very first line?

> [!sol] Question 1
> $G_x = (50 + 2 \cdot 10 + 10) - (50 + 2 \cdot 50 + 50)$ $= 80 - 200 = -120$.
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

# Going deeper: why the Gaussian

In the 1D signal we gave the middle pixel more weight than either neighbour. What if all three pixels had equal weight? The box filter $\frac{1}{3}[1, 1, 1]$ also reduces noise. To see why we often choose a Gaussian, we will compare the two sets of weights on the same row of pixels, then look at computational cost and what happens as we change scale.

**1. A box filter lets fast noise through.** Take the nastiest noise, jumping up and down at every pixel: $0, 10, 0, 10, 0, 10$. The true value is 5 everywhere.

| Filter | At a 10 | At a 0 | Result |
|---|---|---|---|
| Box $\frac{1}{3}[1, 1, 1]$ | $\frac{0 + 10 + 0}{3} \approx 3.3$ | $\frac{10 + 0 + 10}{3} \approx 6.7$ | Still jumping, and upside down |
| $\frac{1}{4}[1, 2, 1]$ | $\frac{0 + 20 + 0}{4} = 5$ | $\frac{10 + 0 + 10}{4} = 5$ | Flat, exactly 5 |

A box filter cuts off sharply at the window edge, and that hard cut lets part of the fast oscillation through. A Gaussian lowers its weights gradually, so it does not. The kernel $\frac{1}{4}[1, 2, 1]$ is the smallest Gaussian.

**2. It splits into two 1D passes (separable).** A 2D Gaussian is a column times a row:

$$
\frac{1}{4}\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix}
\cdot
\frac{1}{4}\begin{bmatrix} 1 & 2 & 1 \end{bmatrix}
=
\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}
$$

So instead of sliding a 2D mask, smooth along the rows and then along the columns. The result is identical and cheaper: a $5 \times 5$ mask costs 25 multiplications per pixel, two 1D passes cost 10. For $31 \times 31$ it is 961 against 62.

Sobel splits too, and splitting it shows what it does:

$$
\begin{bmatrix} 1 \\ 2 \\ 1 \end{bmatrix}
\begin{bmatrix} -1 & 0 & 1 \end{bmatrix}
=
\begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}
$$

The column $[1, 2, 1]$ smooths vertically and the row $[-1, 0, 1]$ differentiates horizontally. Sobel is a miniature derivative of Gaussian.

**3. A Gaussian after a Gaussian is a Gaussian.** Smoothing with $[1, 2, 1]$ twice in a row equals smoothing once with $[1, 4, 6, 4, 1]$ (divided by 16), again a bell-shaped kernel, only wider. In general, a blur with $\sigma_1$ followed by a blur with $\sigma_2$ equals one blur with $\sqrt{\sigma_1^2 + \sigma_2^2}$. Apply the $\sigma = 1.4$ mask above twice and you get $\sigma \approx 1.98$. So to view an image at several scales you only blur a little more each time instead of starting over. Image pyramids and SIFT rely on this.

**4. Raising $\sigma$ creates no new edges.** The multi-scale section said: the larger $\sigma$, the fewer edges survive. That quietly needs one thing: stronger smoothing may only **remove** edges, never produce edges that were not there. For 1D signals it has been proved that the Gaussian is the only kernel that guarantees this (scale-space theory, Witkin 1983 and Babaud and colleagues 1986).

One more point from Canny himself: for a step edge in Gaussian noise, the filter that is optimal under his three criteria is very close to the derivative of Gaussian. So steps 1 and 2 of Canny are not arbitrary choices.

# Going deeper: the Hough transform, from edge pixels to lines

The contour part of this lesson links edge pixels in order and then fits a polyline. That needs unbroken edges. A lane marking partly hidden by a car, or a dashed one, breaks into separate pieces with no order left to follow. How can we tell that the pieces belong to one straight line?

The Hough transform needs no order. Every edge pixel **votes** for every line that could pass through it. The line that collects the most votes is a real one.

**Writing a line with two numbers.** The form $y = mx + b$ fails for vertical lines because $m$ is infinite. Use this form instead:

$$
\rho = x\cos\theta + y\sin\theta
$$

$\rho$ is the distance from the origin to the line and $\theta$ is the angle of its normal. Each pair $(\theta, \rho)$ is one line.

**The algorithm.**

1. Divide the values of $(\theta, \rho)$ into a grid of cells. Each cell is a counter starting at 0. The grid is called the accumulator.
2. For each edge pixel $(x, y)$ and each $\theta$ of the grid: compute $\rho$ and add 1 to the cell $(\theta, \rho)$.
3. The cell with the most votes (or every cell above a threshold) is a detected line.

**Voting by hand.**

Four edge pixels: $(1, 1)$, $(2, 2)$, $(3, 3)$ and one noise pixel $(3, 1)$. Try only four angles. Each table cell is the computed $\rho$:

| Pixel | $0°$ | $45°$ | $90°$ | $135°$ |
|---|---|---|---|---|
| $(1, 1)$ | 1 | 1.41 | 1 | **0** |
| $(2, 2)$ | 2 | 2.83 | 2 | **0** |
| $(3, 3)$ | 3 | 4.24 | 3 | **0** |
| $(3, 1)$ | 3 | 2.83 | 1 | −1.41 |

For example the pixel $(3, 1)$ at $45°$: $(3 + 1) \cdot 0.707 = 2.83$.

The cell $(135°, 0)$ gets 3 votes. No other cell has more than 2. So the detected line is $x\cos 135° + y\sin 135° = 0$, that is $y = x$, the line through the first three pixels. The noise pixel does not spoil the result.

![Hough transform: each pixel votes for every line (θ, ρ) through it. Cell (135°, 0) gets 3 votes: the line y = x.](figures/cv12-hough-en.svg)

Three things to remember:

- In $(\theta, \rho)$ space each pixel draws a sinusoid. Collinear pixels give sinusoids that cross at one point. Finding a line becomes finding the highest peak in the accumulator.
- A broken or partly hidden edge only loses a few votes, and the line still wins. This is the strength compared with polyline fitting.
- Sobel already gives the gradient direction at each pixel, and the gradient is perpendicular to the edge, so it points along the normal. Each pixel then needs to vote only for the $\theta$ near its gradient direction: faster, with fewer junk votes.

The same idea works for circles (three parameters: centre and radius, a 3D accumulator). In OpenCV these are `cv2.HoughLines` and `cv2.HoughCircles`, usually run right after `cv2.Canny`.

# Going deeper: learned edge detectors

Canny only looks at brightness changes in a small window. A lawn or a zebra's coat produces thousands of edges that nobody would call an object outline. On the other hand, a white shoulder in front of a white wall barely changes brightness, yet a person still sees the outline. The outlines people see depend on understanding objects, not only on the gradient.

The way out is to let the machine learn from images whose outlines people have already drawn. The standard dataset is Berkeley's BSDS500: 500 images, each with boundaries drawn by hand by several people. The best-known example is **HED** (Holistically-Nested Edge Detection, Xie and Tu, 2015). It passes the whole image through a CNN (VGG-16) and outputs an edge map directly. HED takes outputs at five depths: shallow layers see fine detail, deep layers understand objects. Every layer is scored during training, and the five results are fused. This is the multi-scale idea of this lesson, except that the filters and the fusion are learned. On BSDS500 the F-score of Canny is about 0.60, HED reaches 0.78, and people agree with each other at about 0.80. Later models have passed the human level on this dataset.

Canny has not been retired: it needs no training, runs very fast, behaves predictably, and is still the first step of many pipelines such as the Hough transform above.

# Further reading

- Gonzalez and Woods, *Digital Image Processing* (4th ed.), chapter 10 (point, line and edge detection, Canny, LoG) and chapter 11 (chain codes, polygonal approximation). The point and line masks in this lesson come from here.
- Jain, Kasturi and Schunck, *Machine Vision* (1995), chapter 5 (edge detection) and chapter 6 (contours). The contour part of this lesson follows chapter 6 closely.
- Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed.), section 7.2 (edges and contour tracking).
- John Canny, *A Computational Approach to Edge Detection*, IEEE TPAMI 1986.
- Marr and Hildreth, *Theory of Edge Detection*, 1980: the origin of LoG and zero-crossings.
- CMU 16-385, *Image gradients and edges* and *Hough transform*. Stanford CS131, *Edge detection* and *Lines* (Hough, RANSAC).
- Torralba, Isola and Freeman, *Foundations of Computer Vision* (MIT Press, 2024), the chapters on linear filters and image derivatives.
- Forsyth and Ponce, *Computer Vision: A Modern Approach*, the chapters on linear filters and edge detection.
- Duda and Hart, *Use of the Hough Transformation to Detect Lines and Curves in Pictures*, 1972.
- Xie and Tu, *Holistically-Nested Edge Detection*, ICCV 2015.
