---
title: "CV 0.2: Derivatives, gradient and the chain rule"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Derivatives on a row of pixels, image gradients with Sobel, the chain rule, gradient descent and backpropagation on one neuron, with hand-worked examples."
lang: "en"
translation: "2026-12-20-cv-0-2-derivative-gradient"
twin: "yes"
---

A derivative measures how fast a value changes when you nudge its input a little. In an image, the places where brightness changes fast are the edges. In a neural network, the derivative of the loss tells you which way to move each weight. This whole lesson is about those two ideas.

# Where this shows up in the exam

| Concept | Used in | Level |
|---|---|---|
| Derivative, finite difference | Week 2 (image gradient, Canny), Week 5 (HOG) | A |
| Gradient, magnitude, orientation | Week 2 (Canny), Week 3 (Harris uses $I_x$, $I_y$), Week 5 (SIFT, HOG) | A |
| Sobel mask | Week 2 (the Gradient Computation step of Canny) | A |
| Second derivative, Laplacian | Week 2 (Laplacian of Gaussian), Week 3 (blob detection) | B |
| Hessian matrix | Week 5 (SIFT, name only) | C |
| Chain rule | Generic Features (backpropagation) | A |
| Gradient descent, learning rate | Generic Features (perceptron, backpropagation) | A |

Level A means you must compute it by hand, B means understand it and know the formula, C means skim. A gradient is a vector, so its magnitude and angle work exactly like the vectors in lesson 0.1.

# Derivative

The derivative of $f$ at $x$ is the slope of the graph at exactly that point: when $x$ grows by a tiny amount, how many times that amount does $f$ grow. Written $f'(x)$ or $\frac{df}{dx}$.

$$
f'(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}
$$

Read it as: take two points $h$ apart, divide the change in $f$ by $h$, then let $h$ shrink.

## Try it with f(x) = x² at x = 3

| $h$ | $f(3+h)$ | $\frac{f(3+h) - f(3)}{h}$ |
|---|---|---|
| 1 | 16 | 7 |
| 0.1 | 9.61 | 6.1 |
| 0.01 | 9.0601 | 6.01 |

The smaller $h$, the closer the result gets to 6. The rule for $x^2$ is $2x$, which gives exactly 6 at $x = 3$.

## Rules to know by heart

| Function | Derivative |
|---|---|
| $c$ (constant) | $0$ |
| $x^n$ | $n x^{n-1}$ |
| $c \cdot f(x)$ | $c \cdot f'(x)$ |
| $f(x) + g(x)$ | $f'(x) + g'(x)$ |
| $f(x) \cdot g(x)$ | $f'(x) g(x) + f(x) g'(x)$ |
| $e^x$ | $e^x$ |
| $\ln x$ | $1/x$ |
| $f(g(x))$ | $f'(g(x)) \cdot g'(x)$, the chain rule |

Example: $f(x) = 3x^2 + 2x - 5$ gives $f'(x) = 6x + 2$, and $f'(1) = 8$.

## Reading the sign

- $f'(x) > 0$: $f$ is increasing at $x$.
- $f'(x) < 0$: $f$ is decreasing at $x$.
- $f'(x) = 0$: the graph is flat, a candidate for a minimum or maximum.

> [!key]
> The size $|f'(x)|$ tells you whether $f$ changes fast or slowly. Edge detection needs exactly this: a large $|\text{derivative}|$ means the brightness changes sharply.

# Finite differences on a row of pixels

An image is not a continuous function. It only has values at pixels, so $h$ cannot go to 0; the smallest step is 1 pixel. Putting $h = 1$ into the definition gives the ==finite difference==, which the Week 2 slides call the discrete derivative.

| Name | Formula | Mask |
|---|---|---|
| Forward difference | $I(x+1) - I(x)$ | `[−1, 1]` |
| Backward difference | $I(x) - I(x-1)$ | `[−1, 1]` |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$ | `[−1, 0, 1]` over 2 |

The central difference is the one used most: it is balanced on both sides and its result sits exactly on pixel $x$.

## By hand on a row of 7 pixels

The row goes from a dark region (20) to a bright one (100):

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| $I(x)$ | 20 | 20 | 20 | 60 | 100 | 100 | 100 |
| Central difference |  | 0 | 20 | 40 | 20 | 0 |  |
| Second derivative |  | 0 | 40 | 0 | −40 | 0 |  |

Taking $x = 3$ as the example:

- Central difference: $\frac{I(4) - I(2)}{2} = \frac{100 - 20}{2} = 40$.
- Second derivative: $I(4) - 2 I(3) + I(2) = 100 - 120 + 20 = 0$.

The two border cells ($x = 0$ and $x = 6$) stay empty because they are missing a neighbour.

![Figure 1. The pixel row, its first derivative and its second derivative, lined up by x. Where I(x) is steepest, the first derivative peaks and the second derivative crosses 0.](figures/cv02-hang-pixel-en.svg)

- The first derivative peaks (40) at $x = 3$. ==The peak of the first derivative is where the edge is.==
- The second derivative changes sign from +40 to −40 and passes through 0 exactly at $x = 3$. That sign change is called a **zero-crossing**, and it also marks the edge. The Laplacian of Gaussian in Week 2 finds edges this way.
- Flat regions ($x = 1$, $x = 5$) give a derivative of 0.

> [!warn] Why we smooth first
> A derivative subtracts neighbouring pixels, so even small noise is amplified into false peaks. That is why Canny always smooths the image with a Gaussian before computing the gradient. The Sobel mask does both jobs at once: a difference in one direction and a weighted average in the other.

# Partial derivatives and the gradient

An image is a function of two variables, $I(x, y)$. For a function of several variables we differentiate with respect to one variable at a time and treat the others as constants. Each of these is a **partial derivative**, written $\frac{\partial f}{\partial x}$ and $\frac{\partial f}{\partial y}$.

Example with $f(x, y) = x^2 + 3xy$:

- $\frac{\partial f}{\partial x}$: treat $y$ as a constant, giving $2x + 3y$.
- $\frac{\partial f}{\partial y}$: treat $x$ as a constant, giving $3x$.

## Gradient

> [!def] Gradient
> The vector of all partial derivatives: $\nabla f = \left( \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y} \right)$.

At the point $(1, 2)$ of the example: $\frac{\partial f}{\partial x} = 2 + 6 = 8$ and $\frac{\partial f}{\partial y} = 3$, so $\nabla f = (8, 3)$. Since the gradient is a vector, it has a magnitude and an orientation:

$$
\lVert \nabla f \rVert = \sqrt{f_x^2 + f_y^2}, \qquad \theta = \tan^{-1}\!\left( \frac{f_y}{f_x} \right)
$$

For $\nabla f = (8, 3)$: magnitude $= \sqrt{73} \approx 8.54$, $\theta = \tan^{-1}(3/8) \approx 20.6°$.

## Three things to remember

1. The gradient points in the direction where $f$ grows fastest. The Week 2 slides say: *the gradient points in the direction of most rapid change in intensity*.
2. The magnitude of the gradient is how fast $f$ grows in that direction. In an image it is the **edge strength**.
3. The gradient is perpendicular to the line along which $f$ stays constant. In an image that line is the edge, so the gradient is always perpendicular to the edge and points from the dark side to the bright side.

> [!key]
> Going against the gradient makes $f$ fall fastest. Gradient descent, later in this lesson, uses exactly this to lower the loss.

# Image gradient by hand

The image gradient at a pixel is the vector $(G_x, G_y)$: $G_x$ is the derivative along the horizontal direction, $G_y$ along the vertical. In images the $x$ axis points right and the $y$ axis points **down**.

To apply a 3×3 mask: lay it over the 3×3 patch around the pixel, multiply each cell by the matching cell, and add everything up. This is the dot product from lesson 0.1, with both vectors arranged as squares.

## Sobel masks

$$
S_x = \begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}, \qquad S_y = \begin{bmatrix} -1 & -2 & -1 \\ 0 & 0 & 0 \\ 1 & 2 & 1 \end{bmatrix}
$$

> [!tip] How to remember them
> $S_x$ is the right column minus the left column, $S_y$ is the bottom row minus the top row. The middle row or column counts double because it is closest to the pixel.

## A patch with a vertical edge

$$
P = \begin{bmatrix} 10 & 10 & 80 \\ 10 & 10 & 80 \\ 10 & 10 & 80 \end{bmatrix}
$$

1. $G_x$ row by row: row 1 gives $-10 + 80 = 70$, row 2 gives $2(-10 + 80) = 140$, row 3 gives 70. Total $G_x = 280$.
2. $G_y$: the top row gives $-(10 + 2 \cdot 10 + 80) = -110$, the bottom row gives $110$. Total $G_y = 0$.
3. Magnitude $= \sqrt{280^2 + 0^2} = 280$, orientation $\theta = 0°$.

The gradient points right, from dark to bright. The edge is perpendicular to it, so the edge runs vertically.

With a plain central difference at the centre pixel, $I_x = (80 - 10)/2 = 35$. Sobel gives a number 8 times larger because it adds three rows with weights 1, 2, 1 and does not divide by 2. The direction is identical, and since edge detection only compares the magnitude with a threshold, the absolute size does not matter.

## Two magnitude formulas

| Formula | When to use it |
|---|---|
| $\sqrt{G_x^2 + G_y^2}$ | The standard definition, use it unless told otherwise |
| $\lvert G_x \rvert + \lvert G_y \rvert$ | A quick approximation; the Canny slides write it this way |

In the exam, say which formula you use.

## Where this gradient goes next

- **Canny**: take the magnitude and $\theta$ at every pixel, keep only pixels whose magnitude is the largest along the gradient direction, then apply two thresholds.
- **Harris** (Week 3): put $I_x^2$, $I_y^2$, $I_x I_y$ over a window into a 2×2 matrix $M$ and look at its eigenvalues, the end of lesson 0.1.
- **HOG and SIFT** (Week 5): build a histogram of $\theta$, each pixel voting with a weight equal to its magnitude.

# Second derivative, Laplacian, Hessian

The second derivative is the derivative of the derivative: it measures how fast the slope itself changes. On a row of pixels it is $I(x+1) - 2I(x) + I(x-1)$, the mask `[1, −2, 1]`.

## Laplacian

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}, \qquad \text{mask } \begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
$$

| Patch | Computation | Result |
|---|---|---|
| Flat, every cell 10 | $4 \cdot 10 - 4 \cdot 10$ | 0 |
| A bright spot of 50 on a background of 10 | $4 \cdot 10 - 4 \cdot 50$ | −160 |

Flat regions give 0, a bright spot gives a large negative value. So the Laplacian is used for two things:

- Finding edges by zero-crossings (Week 2). The Laplacian is very sensitive to noise, so it is always combined with Gaussian smoothing first: the **Laplacian of Gaussian (LoG)**.
- Finding blobs (Week 3): apply LoG at many scales; a blob sits where the response is extreme.

Unlike the gradient, the Laplacian is a single number, not a vector, so it does not tell you the direction of the edge.

## Hessian matrix

$$
H = \begin{bmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{bmatrix}
$$

For $f(x, y) = x^2 + 3xy$: $f_{xx} = 2$, $f_{xy} = 3$, $f_{yy} = 0$. The trace of $H$ is the Laplacian, here 2. The Week 5 slides only name the Hessian in the SIFT part.

# Chain rule

When a function is built from several steps in a row, the derivative of the whole chain is the product of the derivatives of each step:

$$
\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}
$$

Intuition: nudge $x$ by 1 and $u$ moves by $\frac{du}{dx}$; nudge $u$ by 1 and $y$ moves by $\frac{dy}{du}$; so nudging $x$ by 1 moves $y$ by the product of the two.

> [!ex] One variable
> $y = (3x + 1)^2$. Let $u = 3x + 1$, so $y = u^2$, $\frac{dy}{du} = 2u$, $\frac{du}{dx} = 3$, and $\frac{dy}{dx} = 6(3x + 1)$. At $x = 1$ that is 24. Expanding, $y = 9x^2 + 6x + 1$ and $y' = 18x + 6$, also 24.

## The slide example: f = (x + y) · z

The Generic Features slides use $x = -2$, $y = 5$, $z = -4$. Let $q = x + y$, so $f = q z$.

| Pass | Computation | Value |
|---|---|---|
| Forward | $q = x + y$ | 3 |
| Forward | $f = q z$ | −12 |
| Backward | $\frac{\partial f}{\partial z} = q$ | 3 |
| Backward | $\frac{\partial f}{\partial q} = z$ | −4 |
| Backward | $\frac{\partial f}{\partial x} = \frac{\partial f}{\partial q} \cdot \frac{\partial q}{\partial x} = -4 \cdot 1$ | −4 |
| Backward | $\frac{\partial f}{\partial y} = \frac{\partial f}{\partial q} \cdot \frac{\partial q}{\partial y} = -4 \cdot 1$ | −4 |

The **forward** pass computes values from the inputs to the output. The **backward** pass goes the other way, multiplying by each step's own derivative. Backpropagation is just the chain rule done in this order.

- Through an addition, the gradient flows unchanged into both branches.
- Through a multiplication, the gradient of one branch is the incoming gradient times the value of the other branch.
- If a variable reaches the output along several paths, add up the contributions of each path.

## Derivatives of activation functions

$$
\sigma(net) = \frac{1}{1 + e^{-net}}, \qquad \sigma'(net) = \sigma(net)\,\bigl(1 - \sigma(net)\bigr)
$$

| $net$ | $\sigma(net)$ | $\sigma'(net)$ |
|---|---|---|
| 0 | 0.5 | 0.25 |
| 2 | 0.881 | 0.105 |
| 5 | 0.993 | 0.007 |

The sigmoid's derivative is at most 0.25 and drops towards 0 when $|net|$ is large. Multiply many such small numbers across layers and the gradient almost vanishes: *saturated neurons kill the gradients*.

ReLU is $\max(0, x)$: its derivative is 1 for $x > 0$ and 0 for $x < 0$. The positive side does not shrink the gradient, but a neuron whose input is always negative never gets updated: *ReLU units can die*.

# Gradient descent

Training a network means finding the weights that make the error $E$ as small as possible. The gradient of $E$ points where $E$ grows fastest, so to make $E$ smaller, take a small step against the gradient, and repeat:

$$
w \leftarrow w - \eta \, \frac{\partial E}{\partial w}
$$

$\eta$ is the **learning rate**: how long each step is.

## By hand with E(w) = (w − 3)²

The minimum is at $w = 3$ and the derivative is $E'(w) = 2(w - 3)$. Start at $w = 0$ with $\eta = 0.25$:

| Step | $w$ | $E(w)$ | $E'(w)$ | $w - 0.25 \, E'(w)$ |
|---|---|---|---|---|
| 1 | 0 | 9 | −6 | 1.5 |
| 2 | 1.5 | 2.25 | −3 | 2.25 |
| 3 | 2.25 | 0.5625 | −1.5 | 2.625 |

![Figure 2. Gradient descent on E(w) = (w − 3)². With η = 0.25 the steps shrink near the minimum; with η = 1 they bounce from side to side.](figures/cv02-gradient-descent-en.svg)

A negative derivative means increasing $w$ lowers $E$, so $w$ goes up. The closer to the minimum, the smaller the derivative, and the steps shrink by themselves.

## Choosing the learning rate

| $\eta$ | Sequence of $w$ | Behaviour |
|---|---|---|
| 0.01 | 0, 0.06, 0.119, ... | Right direction, very slow |
| 0.25 | 0, 1.5, 2.25, 2.625, ... | Converges fast |
| 1 | 0, 6, 0, 6, ... | Bounces forever, never arrives |
| 1.5 | 0, 9, −9, 27, ... | Moves further away each time, diverges |

Too small a learning rate wastes time; too large and it does not converge. The backpropagation example in the slides uses $\eta = 0.1$.

# Backpropagation on one neuron

Backpropagation joins the two previous parts: the chain rule computes $\frac{\partial E}{\partial w}$ for every weight, and gradient descent updates them. Notation from the Generic Features slides: $net$ is the weighted sum, $o$ the output, $t$ the target, $E$ the error.

$$
net = w_1 x_1 + w_2 x_2, \qquad o = \sigma(net), \qquad E = \tfrac{1}{2}(t - o)^2
$$

$$
\frac{\partial E}{\partial w_i} = \frac{\partial E}{\partial o} \cdot \frac{\partial o}{\partial net} \cdot \frac{\partial net}{\partial w_i} = -(t - o) \cdot o(1 - o) \cdot x_i
$$

## By hand

Let $x = (2, 1)$, $w = (0.5, -1)$, $t = 1$, $\eta = 1$.

1. Forward: $net = 0.5 \cdot 2 + (-1) \cdot 1 = 0$.
2. Forward: $o = \sigma(0) = 0.5$, $E = \frac{1}{2}(1 - 0.5)^2 = 0.125$.
3. Backward: $\frac{\partial E}{\partial o} = -(t - o) = -0.5$.
4. Backward: $\frac{\partial o}{\partial net} = o(1 - o) = 0.25$, so $\frac{\partial E}{\partial net} = -0.125$.
5. Backward: $\frac{\partial E}{\partial w_1} = -0.125 \cdot 2 = -0.25$ and $\frac{\partial E}{\partial w_2} = -0.125 \cdot 1 = -0.125$.
6. Update: $w_1 = 0.5 + 0.25 = 0.75$ and $w_2 = -1 + 0.125 = -0.875$.

![Figure 3. Computational graph of one sigmoid neuron. Read it right to left: start with 1 at E, and each time you step back through a node, multiply by that node's derivative.](figures/cv02-neuron-en.svg)

Check with one more forward pass using the new weights: $net = 0.625$, $o \approx 0.651$, $E \approx 0.061$. The error fell from 0.125 to 0.061 and the output moved towards the target 1.

## The short form in the slides

$$
\delta = (t - o)\, o\,(1 - o), \qquad \Delta w_i = \eta \, \delta \, x_i, \qquad w_i \leftarrow w_i + \Delta w_i
$$

For the example: $\delta = 0.125$, $\Delta w_1 = 0.25$, $\Delta w_2 = 0.125$, the same result. The minus sign of gradient descent is already inside $(t - o)$, which is why the update uses a plus.

For a neuron in a hidden layer, its $\delta$ comes from the $\delta$ of the neurons after it, times the weights connecting to them. That part comes in the Generic Features lesson.

# A full worked example

> [!ex] Exam-style question
> Given the 3×3 image patch $P$ below, use the Sobel masks to compute $G_x$ and $G_y$ at the centre pixel. Then compute the gradient magnitude and orientation. With threshold $T = 200$, is the centre pixel an edge pixel? In which direction does the edge run?

$$
P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}
$$

## Solution

1. $G_x$, right column minus left column, middle row doubled: $40 + 160 + 40 = 240$.
2. $G_y$, bottom row minus top row, middle column doubled: $-(20 + 40 + 60) + (60 + 200 + 100) = -120 + 360 = 240$.
3. Magnitude $= \sqrt{240^2 + 240^2} = 240\sqrt{2} \approx 339.4$.
4. Orientation $\theta = \tan^{-1}(240/240) = 45°$.
5. $339.4 > 200$, so the centre pixel is an edge pixel.
6. The gradient points right and down, towards the brightest corner. The edge is perpendicular to it, so it runs from the bottom-left corner to the top-right corner.

![Figure 4. A patch with a diagonal edge: the gradient points down and right at 45°, the edge runs diagonally up, perpendicular to it.](figures/cv02-sobel-cheo-en.svg)

- Quick visual check: the three cells on the diagonal from bottom left to top right are all 60. Brightness does not change along that line, so that is the edge direction.
- If the question asks for the approximate formula, the magnitude is $240 + 240 = 480$. The conclusion is the same, the number is not.

> [!warn] Common mistakes
> Forgetting to double the middle row or column, and mixing up the gradient direction with the edge direction. The two are always 90° apart.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5, then go on to lesson 0.3.

1. Let $f(x) = 2x^3 - 4x + 1$. Find $f'(x)$ and $f'(2)$. Is $f$ increasing or decreasing at $x = 0$?
2. A row of pixels has intensities $I = [10, 10, 50, 90, 90]$ at $x = 0, 1, 2, 3, 4$. Compute the central difference and the second derivative at $x = 1, 2, 3$. Where is the edge, and how do the two results show it?
3. Let $f(x, y) = x^2 y + y^2$. Compute the gradient at the point $(1, 2)$, then its magnitude and its orientation in degrees.
4. Apply the Sobel masks at the centre of the patch whose rows are $[10, 10, 10]$, $[10, 10, 10]$, $[90, 90, 90]$. Give $G_x$, $G_y$, the gradient magnitude, the orientation, and say whether the edge is horizontal or vertical.
5. A sigmoid neuron has inputs $x = (1, 2)$, weights $w = (2, -1)$, target $t = 0$ and learning rate $\eta = 2$, with $E = \frac{1}{2}(t - o)^2$. Compute $net$, $o$, $\frac{\partial E}{\partial w_1}$, $\frac{\partial E}{\partial w_2}$ and the two updated weights.

If you miss one, reread the matching part: question 1 Derivative, 2 Finite differences, 3 Gradient, 4 Image gradient and the worked example, 5 Backpropagation.

> [!sol] Question 1
> $f'(x) = 6x^2 - 4$, so $f'(2) = 24 - 4 = 20$. At $x = 0$: $f'(0) = -4 < 0$, so $f$ is **decreasing**.

> [!sol] Question 2
> Central difference $\frac{I(x + 1) - I(x - 1)}{2}$: at $x = 1$ it is $\frac{50 - 10}{2} = 20$, at $x = 2$ it is $\frac{90 - 10}{2} = 40$, at $x = 3$ it is $\frac{90 - 50}{2} = 20$.
>
> Second derivative $I(x + 1) - 2I(x) + I(x - 1)$: at $x = 1$ it is $50 - 20 + 10 = 40$, at $x = 2$ it is $90 - 100 + 10 = 0$, at $x = 3$ it is $90 - 180 + 50 = -40$.
>
> The edge is at $x = 2$: the first derivative peaks (40) and the second derivative changes sign from $+40$ to $-40$ (a zero-crossing).

> [!sol] Question 3
> $\frac{\partial f}{\partial x} = 2xy = 4$, $\frac{\partial f}{\partial y} = x^2 + 2y = 5$, so $\nabla f(1, 2) = (4, 5)$.
>
> Magnitude $= \sqrt{16 + 25} = \sqrt{41} \approx 6.40$, orientation $= \arctan(5/4) \approx 51.3°$.

> [!sol] Question 4
> All three columns are equal, so $G_x = 0$. $G_y$ = bottom row minus top row $= (90 + 2 \cdot 90 + 90) - (10 + 2 \cdot 10 + 10) = 360 - 40 = 320$.
>
> Magnitude $= 320$, $\theta = 90°$ (the gradient points down, from dark to bright). The edge is perpendicular to the gradient, so it is **horizontal**.

> [!sol] Question 5
> $net = 2 \cdot 1 + (-1) \cdot 2 = 0$, $o = \sigma(0) = 0.5$.
>
> $\frac{\partial E}{\partial net} = -(t - o) \cdot o(1 - o) = 0.5 \cdot 0.25 = 0.125$, so $\frac{\partial E}{\partial w_1} = 0.125 \cdot 1 = 0.125$ and $\frac{\partial E}{\partial w_2} = 0.125 \cdot 2 = 0.25$.
>
> $w_1 = 2 - 2 \cdot 0.125 = 1.75$, $w_2 = -1 - 2 \cdot 0.25 = -1.5$.

# Memory card

| Concept | Formula or key idea | Used in |
|---|---|---|
| Derivative | Slope at a point, $(x^n)' = n x^{n-1}$ | Everywhere |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$, mask `[−1, 0, 1]` | Image gradient |
| Second derivative | $I(x+1) - 2I(x) + I(x-1)$, mask `[1, −2, 1]` | Zero-crossing |
| Edge in 1D | Peak of the first derivative, zero-crossing of the second | Week 2 |
| Gradient | $\nabla f = (f_x, f_y)$, points where $f$ grows fastest | Weeks 2, 3, 5 |
| Magnitude | $\sqrt{G_x^2 + G_y^2}$, approx. $\lvert G_x \rvert + \lvert G_y \rvert$ | Edge strength |
| Orientation | $\theta = \tan^{-1}(G_y / G_x)$, edge perpendicular to the gradient | Canny, HOG, SIFT |
| Sobel | $S_x$: right column minus left; $S_y$: bottom row minus top; middle doubled | Canny |
| Laplacian | $f_{xx} + f_{yy}$, mask `[0,1,0; 1,−4,1; 0,1,0]` | LoG, blobs |
| Hessian | 2×2 matrix of second partial derivatives | SIFT |
| Chain rule | $\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$ | Backpropagation |
| Sigmoid | $\sigma' = \sigma(1 - \sigma)$, at most 0.25 at $net = 0$ | Neuron |
| ReLU | $\max(0, x)$, derivative 1 for $x > 0$, 0 for $x < 0$ | CNN |
| Gradient descent | $w \leftarrow w - \eta \frac{\partial E}{\partial w}$ | Training |
| Delta rule | $\delta = (t - o) o (1 - o)$, $\Delta w = \eta \delta x$ | Backpropagation |

# Further reading

- Stanford CS231n, the notes *Backpropagation, Intuitions*: the chain rule on a computational graph, the same style as the Backpropagation part above.
- Simon Prince, *Understanding Deep Learning* (2023, free at udlbook.github.io), chapter 6 (gradient descent) and chapter 7 (backpropagation).
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), chapter 3 (linear filtering) and chapter 7 (edge detection).

Next is lesson 0.3: probability and statistics, the base for Gaussians, histograms, RANSAC and the Kalman filter.
