---
title: "CV 0.2: Derivatives, gradient and the chain rule"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Derivatives on a row of pixels, image gradients, the chain rule, gradient descent and backpropagation on one neuron, with calculations worked out by hand."
lang: "en"
translation: "cv/0-2-derivative-gradient"
twin: "yes"
---

A derivative measures how fast a value changes when you nudge its input a little. In an image, the places where brightness changes fast are the edges. In a neural network, the derivative of the loss tells you which way to move each weight. This whole lesson is about those two ideas.

> [!key] What you need
> You only need the vectors, norms and angles from lesson 0.1. A gradient is a vector, so you can find its magnitude and angle in the same way. At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember the material. At **level C**, read for the main idea.

> [!tip] Roadmap
> Start with a row of pixels and find where brightness changes fastest. In a 2D image, measure the change both across and down, then use the gradient to find the direction of the edge. After seeing what second derivatives tell us, we turn to a neural network. The chain rule tells us how each weight affects the loss, and gradient descent uses that information to update the weights.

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

For $f(x) = 3x^2 + 2x - 5$, differentiating each term gives $f'(x) = 6x + 2$, so $f'(1) = 8$.

## Reading the sign

- $f'(x) > 0$: $f$ is increasing at $x$.
- $f'(x) < 0$: $f$ is decreasing at $x$.
- $f'(x) = 0$: the graph is flat, a candidate for a minimum or maximum.

> [!key]
> The size $|f'(x)|$ tells you whether $f$ changes fast or slowly. Edge detection needs exactly this: a large $|\text{derivative}|$ means the brightness changes sharply.

# Finite differences on a row of pixels

An image is not a continuous function. It only has values at pixels, so $h$ cannot go to 0; the smallest step is 1 pixel. Putting $h = 1$ into the definition gives the ==finite difference==.

| Name | Formula | Mask |
|---|---|---|
| Forward difference | $I(x+1) - I(x)$ | `[−1, 1]` |
| Backward difference | $I(x) - I(x-1)$ | `[−1, 1]` |
| Central difference | $\frac{I(x+1) - I(x-1)}{2}$ | `[−1, 0, 1]` over 2 |

The central difference is the one used most: it is balanced on both sides and its result sits exactly on pixel $x$.

## By hand on a row of 7 pixels

The row goes from a dark region (20) to a bright one (100). We track two quantities. The central difference estimates the slope at each pixel. To see how the slope changes, take the increase from the centre pixel to its right neighbour and subtract the increase from the left neighbour to the centre. This gives the **second derivative** in the last row of the table.

| $x$ | 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|
| $I(x)$ | 20 | 20 | 20 | 60 | 100 | 100 | 100 |
| Central difference |  | 0 | 20 | 40 | 20 | 0 |  |
| Second derivative |  | 0 | 40 | 0 | −40 | 0 |  |

At $x = 3$, both calculations use the same three pixels.

- Central difference: $\frac{I(4) - I(2)}{2} = \frac{100 - 20}{2} = 40$.
- Second derivative: $I(4) - 2 I(3) + I(2) = 100 - 120 + 20 = 0$.

The two border cells ($x = 0$ and $x = 6$) stay empty because they are missing a neighbour.

![Figure 1. The pixel row, its first derivative and its second derivative, lined up by x. Where I(x) is steepest, the first derivative peaks and the second derivative crosses 0.](figures/cv02-hang-pixel-en.svg)

- The first derivative peaks (40) at $x = 3$. ==The peak of the first derivative is where the edge is.==
- The second derivative changes sign from +40 to −40 and passes through 0 exactly at $x = 3$. That sign change is called a **zero-crossing**, and it also marks the edge.
- Flat regions ($x = 1$, $x = 5$) give a derivative of 0.

> [!warn] Why we smooth first
> A derivative subtracts neighbouring pixels, so even small noise is amplified into false peaks. That is why in practice the image is always smoothed first (lesson 0.5 has smoothing kernels) and only then differentiated.

# Partial derivatives and the gradient

An image is a function of two variables, $I(x, y)$. For a function of several variables we differentiate with respect to one variable at a time and treat the others as constants. Each of these is a **partial derivative**, written $\frac{\partial f}{\partial x}$ and $\frac{\partial f}{\partial y}$.

Take the function $f(x, y) = x^2 + 3xy$.

- $\frac{\partial f}{\partial x}$: treat $y$ as a constant, giving $2x + 3y$.
- $\frac{\partial f}{\partial y}$: treat $x$ as a constant, giving $3x$.

## Gradient

> [!def] Gradient
> The vector of all partial derivatives: $\nabla f = \left( \frac{\partial f}{\partial x}, \frac{\partial f}{\partial y} \right)$.

At $(1, 2)$ we have $\frac{\partial f}{\partial x} = 2 + 6 = 8$ and $\frac{\partial f}{\partial y} = 3$, so $\nabla f = (8, 3)$. Write the two partial derivatives as $f_x$ and $f_y$ for short. We use these components to find the magnitude and orientation of the gradient. The angle formula below applies when $f_x > 0$.

$$
\lVert \nabla f \rVert = \sqrt{f_x^2 + f_y^2}, \qquad \theta = \tan^{-1}\!\left( \frac{f_y}{f_x} \right)
$$

For $\nabla f = (8, 3)$: magnitude $= \sqrt{73} \approx 8.54$, $\theta = \tan^{-1}(3/8) \approx 20.6°$.

For any nonzero gradient, use **atan2** with $f_y$ first and $f_x$ second. It uses the signs of both components, so it also works when the gradient points left or straight up or down. If both components are zero, the gradient has no defined direction.

## Three things to remember

1. A nonzero gradient points in the direction where $f$ increases fastest. In an image, a tiny step in that direction gives the greatest increase in brightness among steps of the same length.
2. The magnitude of the gradient is how fast $f$ grows in that direction. In an image it is the **edge strength**.
3. The gradient is perpendicular to the line along which $f$ stays constant. In an image that line is the edge, so the gradient is always perpendicular to the edge and points from the dark side to the bright side.

> [!key]
> Going against the gradient makes $f$ fall fastest. Gradient descent, later in this lesson, uses exactly this to lower the loss.

# Image gradient by hand

The image gradient at a pixel is the vector $(I_x, I_y)$. The $x$ axis points right and the $y$ axis points **down**. For $I_x$, subtract the brightness on the left from that on the right. For $I_y$, subtract the brightness above from that below. Both are central differences, so divide each difference by 2.

$$
I_x = \frac{\text{right pixel} - \text{left pixel}}{2}, \qquad I_y = \frac{\text{pixel below} - \text{pixel above}}{2}
$$

## A patch with a vertical edge

$$
P = \begin{bmatrix} 10 & 10 & 80 \\ 10 & 10 & 80 \\ 10 & 10 & 80 \end{bmatrix}
$$

1. At the centre pixel: $I_x = (80 - 10)/2 = 35$.
2. $I_y = (10 - 10)/2 = 0$, since above and below are equal.
3. Magnitude $= \sqrt{35^2 + 0^2} = 35$, orientation $\theta = 0°$.

The gradient points right, from the dark side to the bright side. The edge is perpendicular to the gradient, so it runs vertically.

> [!tip] As a kernel
> Place the kernel $[-\tfrac12, \; 0, \; \tfrac12]$ across the middle row of the patch. Multiply each pair of entries and add the products, just as for the dot product in lesson 0.1. The centre coefficient is zero, so only the left and right pixels contribute to $I_x$. Using the coefficients in this order is **correlation**. In **convolution** (lesson 0.5), we first flip the kernel, which reverses the sign for this particular kernel. The 3×3 Sobel kernel in lesson 2 also takes right minus left, then combines the differences across three rows, giving more weight to the middle row.

## Two magnitude formulas

| Formula | When to use it |
|---|---|
| $\sqrt{I_x^2 + I_y^2}$ | The Euclidean length of the gradient vector, the standard definition of magnitude |
| $\lvert I_x \rvert + \lvert I_y \rvert$ | A quick approximation without the square root |

In the patch above the two formulas agree because one component is zero. When both components are nonzero, the approximation gives a larger value. When comparing the magnitude with a threshold, check which formula was used to set that threshold.

# Second derivative, Laplacian, Hessian

The second derivative is the derivative of the derivative: it measures how fast the slope itself changes. On a row of pixels it is $I(x+1) - 2I(x) + I(x-1)$, the mask `[1, −2, 1]`.

## Laplacian

In an image we can take the second derivative along a row and along a column, then add the results. This sum is the **Laplacian**. The centre pixel has a coefficient of −2 in each direction, so its coefficient in the combined mask is −4.

$$
\nabla^2 f = \frac{\partial^2 f}{\partial x^2} + \frac{\partial^2 f}{\partial y^2}, \qquad \text{mask } \begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}
$$

| Patch | Computation | Result |
|---|---|---|
| Flat, every cell 10 | $4 \cdot 10 - 4 \cdot 10$ | 0 |
| A bright spot of 50 on a background of 10 | $4 \cdot 10 - 4 \cdot 50$ | −160 |

A flat region gives 0 because all four neighbours are as bright as the centre. At the bright spot the centre is much brighter than its neighbours, so the Laplacian has a large negative value.

- To find an edge, look for a change in the sign of the Laplacian across it, just as we looked for a zero-crossing on a row of pixels. The Laplacian is very sensitive to noise, so we smooth the image first.

Unlike the gradient, the Laplacian is a single number, not a vector, so it does not tell you the direction of the edge.

## Hessian matrix

The Laplacian keeps only the sum of two second derivatives. To see how each component of the gradient changes along each axis, collect the second partial derivatives in the **Hessian matrix**. When the second partial derivatives are continuous, the two off-diagonal entries are equal.

$$
H = \begin{bmatrix} f_{xx} & f_{xy} \\ f_{xy} & f_{yy} \end{bmatrix}
$$

For $f(x, y) = x^2 + 3xy$: $f_{xx} = 2$, $f_{xy} = 3$, $f_{yy} = 0$. The trace of $H$ is the Laplacian, here 2.

# Chain rule

When a function is built from several steps in a row, the derivative of the whole chain is the product of the derivatives of each step:

$$
\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}
$$

For a tiny change in $x$, multiply that change by $\frac{du}{dx}$ to estimate the change in $u$. Multiply the result by $\frac{dy}{du}$ to estimate the change in $y$. This is why the two derivatives multiply.

> [!ex] One variable
> $y = (3x + 1)^2$. Let $u = 3x + 1$, so $y = u^2$, $\frac{dy}{du} = 2u$, $\frac{du}{dx} = 3$, and $\frac{dy}{dx} = 6(3x + 1)$. At $x = 1$ that is 24. Expanding, $y = 9x^2 + 6x + 1$ and $y' = 18x + 6$, also 24.

## The chain rule for f = (x + y) × z

Take $x = -2$, $y = 5$, $z = -4$. Let $q = x + y$, so $f = q z$.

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

A neuron computes a weighted sum $net$ of its inputs and passes it through an **activation function** to produce an output. On the backward pass we need to know how sensitive the output is to $net$. For the **sigmoid**, we can compute the derivative directly from the output.

$$
\sigma(net) = \frac{1}{1 + e^{-net}}, \qquad \sigma'(net) = \sigma(net)\,\bigl(1 - \sigma(net)\bigr)
$$

| $net$ | $\sigma(net)$ | $\sigma'(net)$ |
|---|---|---|
| 0 | 0.5 | 0.25 |
| 2 | 0.881 | 0.105 |
| 5 | 0.993 | 0.007 |

The sigmoid derivative is at most 0.25. When $|net|$ is large, the output is close to 0 or 1 and the derivative is close to 0. We say the neuron is **saturated**. On the backward pass, multiplying by small derivatives like these across many layers can make the gradient almost vanish.

ReLU is $\max(0, x)$. Its derivative is 1 for $x > 0$ and 0 for $x < 0$. On the positive side, ReLU passes the gradient through unchanged. If its input is negative for every sample, the gradient it passes back to its incoming weights is always zero. This is called a **dead ReLU**.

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

A very small learning rate takes many steps to get close to the minimum. Too large a step can overshoot the minimum and take us further away each time. With $\eta = 0.1$, for instance, we subtract one tenth of the derivative from the current weight. The step size also depends on the magnitude of the derivative.

# Backpropagation on one neuron

Backpropagation uses the chain rule to compute $\frac{\partial E}{\partial w}$ for each weight. Gradient descent then uses those derivatives to update the weights. Consider a neuron with two inputs. Let $net$ be the weighted sum, $o$ the sigmoid output, $t$ the target and $E$ the error.

$$
net = w_1 x_1 + w_2 x_2, \qquad o = \sigma(net), \qquad E = \tfrac{1}{2}(t - o)^2
$$

Changing a weight changes the weighted sum, which in turn affects the output and finally the error. Working backwards from the error to the weight, we multiply the derivatives of these three steps.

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

## The short form with δ

$$
\delta = (t - o)\, o\,(1 - o), \qquad \Delta w_i = \eta \, \delta \, x_i, \qquad w_i \leftarrow w_i + \Delta w_i
$$

For this neuron, $\delta = 0.125$, $\Delta w_1 = 0.25$ and $\Delta w_2 = 0.125$. These are the same updates as before. The minus sign from gradient descent is already in $(t - o)$, which is why the update uses a plus sign.

For a hidden neuron, add the contributions from all its outgoing branches. Multiply each $\delta$ in the next layer by the weight connecting the hidden neuron to that neuron, then sum the products. Multiply this sum by the derivative of the hidden neuron's activation function to obtain its $\delta$. Lesson 8 applies this calculation to neural networks and CNNs.

# A full worked problem

> [!ex] Problem
> Given the 3×3 image patch $P$ below, use central differences to compute $I_x$ and $I_y$ at the centre pixel. Then compute the gradient magnitude and orientation. With threshold $T = 30$, is the centre pixel an edge pixel? In which direction does the edge run?

$$
P = \begin{bmatrix} 20 & 20 & 60 \\ 20 & 60 & 100 \\ 60 & 100 & 100 \end{bmatrix}
$$

## Solution

1. $I_x$, right pixel minus left pixel in the middle row, halved: $(100 - 20)/2 = 40$.
2. $I_y$, pixel below minus pixel above in the middle column, halved: $(100 - 20)/2 = 40$.
3. Magnitude $= \sqrt{40^2 + 40^2} = 40\sqrt{2} \approx 56.6$.
4. Orientation $\theta = \tan^{-1}(40/40) = 45°$.
5. $56.6 > 30$, so the centre pixel is an edge pixel.
6. The gradient points right and down, towards the brightest corner. The edge is perpendicular to it, so it runs from the bottom-left corner to the top-right corner.

![Figure 4. A patch with a diagonal edge: the gradient points down and right at 45°, the edge runs diagonally up, perpendicular to it.](figures/cv02-cheo-en.svg)

- Quick visual check: the three cells on the diagonal from bottom left to top right are all 60. Brightness does not change along that line, so that is the edge direction.
- The approximate formula gives a magnitude of $40 + 40 = 80$. Both 80 and 56.6 exceed the threshold of 30, so both methods identify the centre pixel as an edge pixel.

> [!warn] Common mistakes
> Forgetting to halve, taking above minus below (the image $y$ axis points down), and mixing up the gradient direction with the edge direction. The two are always 90° apart.

# Five self-check questions

Work through the questions on paper before opening the solutions. If you can solve 4 out of 5 on your own, review the remaining question before moving on to lesson 0.3.

1. Let $f(x) = 2x^3 - 4x + 1$. Find $f'(x)$ and $f'(2)$. Is $f$ increasing or decreasing at $x = 0$?
2. A row of pixels has intensities $I = [10, 10, 50, 90, 90]$ at $x = 0, 1, 2, 3, 4$. Compute the central difference and the second derivative at $x = 1, 2, 3$. Where is the edge, and how do the two results show it?
3. Let $f(x, y) = x^2 y + y^2$. Compute the gradient at the point $(1, 2)$, then its magnitude and its orientation in degrees.
4. Use central differences at the centre of the patch whose rows are $[10, 10, 10]$, $[10, 10, 10]$, $[90, 90, 90]$. Give $I_x$, $I_y$, the gradient magnitude, the orientation, and say whether the edge is horizontal or vertical.
5. A sigmoid neuron has inputs $x = (1, 2)$, weights $w = (2, -1)$, target $t = 0$ and learning rate $\eta = 2$, with $E = \frac{1}{2}(t - o)^2$. Compute $net$, $o$, $\frac{\partial E}{\partial w_1}$, $\frac{\partial E}{\partial w_2}$ and the two updated weights.

If you get stuck, revisit Derivative for question 1, Finite differences for question 2 and Gradient for question 3. For question 4, review Image gradient and the full worked problem. For question 5, return to Backpropagation.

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
> Left and right of the centre are equal, so $I_x = 0$. $I_y$ = (below − above)/2 $= (90 - 10)/2 = 40$.
>
> Magnitude $= 40$, $\theta = 90°$ (the gradient points down, from dark to bright). The edge is perpendicular to the gradient, so it is **horizontal**.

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
| Edge in 1D | Peak of the first derivative, zero-crossing of the second | Edges |
| Gradient | $\nabla f = (f_x, f_y)$, points where $f$ grows fastest | Edges, training |
| Magnitude | $\sqrt{I_x^2 + I_y^2}$, approx. $\lvert I_x \rvert + \lvert I_y \rvert$ | Edge strength |
| Orientation | $\theta = \tan^{-1}(I_y / I_x)$, edge perpendicular to the gradient | Edge direction |
| Image gradient | $I_x$ = (right − left)/2, $I_y$ = (below − above)/2 | Edges |
| Laplacian | $f_{xx} + f_{yy}$, mask `[0,1,0; 1,−4,1; 0,1,0]` | Zero-crossings |
| Hessian | 2×2 matrix of second partial derivatives | Curvature |
| Chain rule | $\frac{dy}{dx} = \frac{dy}{du} \cdot \frac{du}{dx}$ | Backpropagation |
| Sigmoid | $\sigma' = \sigma(1 - \sigma)$, at most 0.25 at $net = 0$ | Neuron |
| ReLU | $\max(0, x)$, derivative 1 for $x > 0$, 0 for $x < 0$ | CNN |
| Gradient descent | $w \leftarrow w - \eta \frac{\partial E}{\partial w}$ | Training |
| Delta rule | $\delta = (t - o) o (1 - o)$, $\Delta w = \eta \delta x$ | Backpropagation |

# Further reading

- Stanford CS231n, the notes *Backpropagation, Intuitions*: the chain rule on a computational graph, the same style as the Backpropagation part above.
- Simon Prince, *Understanding Deep Learning* (2023, free at udlbook.github.io), chapter 6 (gradient descent) and chapter 7 (backpropagation).
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), chapter 3 (linear filtering) and chapter 7 (edge detection).
