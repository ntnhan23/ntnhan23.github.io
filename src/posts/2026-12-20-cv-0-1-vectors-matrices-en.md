---
title: "CV 0.1: Vectors and matrices"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Vectors, the dot product, matrices, determinants, eigenvalues, homogeneous coordinates and least squares, each with a small example to work by hand."
lang: "en"
translation: "2026-12-20-cv-0-1-vectors-matrices"
twin: "yes"
---

An image is a table of numbers, so almost every algorithm in Computer Vision is arithmetic on vectors and matrices. This lesson covers the six tools the rest of the course keeps reusing, each with a small numeric example you can redo by hand.

# Where this shows up

| Tool | Exam keywords | Used in |
|---|---|---|
| Vector, norm | vector, norm, L1/L2 distance | Image gradient, HOG and SIFT, similarity measures |
| Dot product | dot product, cosine similarity | Filtering, perceptron, attention |
| Matrix multiplication | matrix multiplication, transpose | Camera model, one layer of a neural network |
| Determinant, trace, eigenvalue | determinant, trace, eigenvalue, eigenvector | Harris corner detector |
| Homogeneous coordinates | homogeneous coordinates | Camera, homography |
| Least squares | least squares, residual | Camera calibration, homography and RANSAC, Kalman filter |

# Vectors

A vector is an ordered list of numbers. A pixel at column 3, row 4 is the 2D vector $(3, 4)$. The colour of a pixel $(R, G, B) = (200, 120, 40)$ is a 3D vector. A SIFT descriptor is a 128-dimensional vector, but every operation works exactly as in 2D. Picture a 2D vector as an arrow from the origin $(0, 0)$ to that point.

The whole lesson uses two sample vectors, $a = (3, 1)$ and $b = (1, 2)$.

| Operation | Keyword | How | Example |
|---|---|---|---|
| Add | vector addition | Add position by position | $a + b = (4, 3)$ |
| Subtract | subtraction | Subtract position by position | $a - b = (2, -1)$ |
| Multiply by a number | scalar multiplication | Multiply every position | $2a = (6, 2)$ |
| Length | norm, L2 norm, magnitude | Square root of the sum of squares | $\lVert (3, 4) \rVert = 5$ |
| Normalise | normalization, unit vector | Divide by the norm | $(3, 4)/5 = (0.6, 0.8)$ |

$$
\lVert v \rVert = \sqrt{v_1^2 + v_2^2 + \dots + v_n^2}
$$

## L1 and L2 distance

The simplest way to see how alike two vectors are is to measure the distance between them:

- **L2 distance** (Euclidean): the norm of $a - b$. With $a - b = (2, -1)$, L2 $= \sqrt{5} \approx 2.236$.
- **L1 distance** (Manhattan): add the absolute values, $|2| + |-1| = 3$.

The smaller the distance, the more alike the vectors. The similarity measures part uses exactly these two formulas to compare colour histograms.

# Dot product

The dot product turns two vectors into one number that says how much they point the same way. Multiply position by position, then add.

$$
a \cdot b = a_1 b_1 + a_2 b_2 + \dots + a_n b_n = \lVert a \rVert \, \lVert b \rVert \cos\theta
$$

The left side is how you compute it; the right side is what it means: $\theta$ is the angle between the two arrows.

## By hand with a = (3, 1) and b = (1, 2)

1. $a \cdot b = 3 \cdot 1 + 1 \cdot 2 = 5$.
2. $\lVert a \rVert = \sqrt{10} \approx 3.162$ and $\lVert b \rVert = \sqrt{5} \approx 2.236$.
3. $\cos\theta = 5 / 7.071 \approx 0.707$, so $\theta = 45°$.

![Figure 1. Adding two vectors puts the tail of b on the head of a; the black arrow is the sum. The angle between a and b is 45°, as computed.](figures/cv01-vector-en.svg)

![Drag the head of a or b: the dot product, norms and angle update at once. Try to make a · b = 0.](figures/dot-product.fig)

## Reading the sign

| $a \cdot b$ | Angle | Meaning |
|---|---|---|
| Positive | Less than 90° | Same side |
| Zero | Exactly 90° | **Orthogonal** (perpendicular) |
| Negative | More than 90° | Opposite sides |

Orthogonal example: $(1, 1) \cdot (1, -1) = 0$. This pair comes back in the eigenvector part.

## Cosine similarity

> [!def] Cosine similarity
> $\frac{a \cdot b}{\lVert a \rVert \, \lVert b \rVert}$: only the direction matters, not the length.

Example: two histograms $h_1 = (2, 4)$ and $h_2 = (1, 2)$. The first image has twice as many pixels but exactly the same colour ratios. Cosine similarity $= 10 / (\sqrt{20} \cdot \sqrt{5}) = 1$, identical in direction, while the L2 distance is $\sqrt{5} \approx 2.236$. That is why cosine is chosen when size does not matter.

## Where the dot product appears

- **Filtering / convolution**: the output at a pixel is the dot product of the kernel and the image patch under it.
- **Perceptron**: a neuron computes $w \cdot x + b$.
- **Attention**: the score between a query $q$ and a key $k$ is $q \cdot k$.

# Matrices

A matrix is a table of numbers with rows and columns; an $m \times n$ matrix has $m$ rows and $n$ columns. A 3×3 grayscale patch is a 3×3 matrix, and so is a kernel.

## Matrix times vector

Each output number is the dot product of one row with the vector:

$$
A = \begin{bmatrix} 2 & 1 \\ 1 & 3 \end{bmatrix}, \quad x = \begin{bmatrix} 1 \\ 2 \end{bmatrix}, \quad Ax = \begin{bmatrix} 2 \cdot 1 + 1 \cdot 2 \\ 1 \cdot 1 + 3 \cdot 2 \end{bmatrix} = \begin{bmatrix} 4 \\ 7 \end{bmatrix}
$$

## Matrix multiplication

The entry at row $i$, column $j$ of the result is the dot product of **row $i$ of the left matrix** with **column $j$ of the right matrix**.

$$
P = \begin{bmatrix} 1 & 2 \\ 3 & 4 \end{bmatrix}, \quad Q = \begin{bmatrix} 0 & 1 \\ 1 & 0 \end{bmatrix}, \quad PQ = \begin{bmatrix} 2 & 1 \\ 4 & 3 \end{bmatrix}, \quad QP = \begin{bmatrix} 3 & 4 \\ 1 & 2 \end{bmatrix}
$$

- **Not commutative**: in general $PQ \neq QP$.
- **Sizes**: $(m \times n)$ times $(n \times p)$ gives $(m \times p)$. The left matrix's columns must match the right matrix's rows.
- **Identity matrix** $I$: 1 on the diagonal, 0 elsewhere. Multiplying by $I$ changes nothing.

## Transpose

The transpose turns rows into columns: $P^T = \begin{bmatrix} 1 & 3 \\ 2 & 4 \end{bmatrix}$.

- A matrix equal to its transpose is a **symmetric matrix**. $A$ above is symmetric, and so is Harris's matrix $M$.
- The dot product in matrix form is $a^T b$.
- $(PQ)^T = Q^T P^T$.

# A matrix is a transformation

Multiplying a point by a 2×2 matrix moves it somewhere else, so every matrix is a transformation of the whole plane.

| Transformation | Matrix | Example |
|---|---|---|
| Scaling by 2 along x | $\begin{bmatrix} 2 & 0 \\ 0 & 1 \end{bmatrix}$ | $(1, 1) \to (2, 1)$ |
| Rotation by 90° counter-clockwise | $\begin{bmatrix} 0 & -1 \\ 1 & 0 \end{bmatrix}$ | $(1, 0) \to (0, 1)$ |

$$
R(\theta) = \begin{bmatrix} \cos\theta & -\sin\theta \\ \sin\theta & \cos\theta \end{bmatrix}
$$

> [!key]
> Multiplying two matrices chains two transformations. In $PQ$, $Q$ happens first, then $P$: read right to left.

## Determinant

$$
\det \begin{bmatrix} a & b \\ c & d \end{bmatrix} = ad - bc
$$

Meaning: how many times the transformation scales areas.

- The scaling above: $\det = 2$, every shape doubles in area.
- The rotation: $\det = 1$, area unchanged.
- $A$ above: $\det = 2 \cdot 3 - 1 \cdot 1 = 5$.
- $\det = 0$: the whole plane is squashed onto a line. Such a matrix is **singular** and has no inverse.

## Trace

The trace is the sum of the main diagonal, $a + d$. For $A$ it is 5. Trace and determinant are the two numbers Harris uses directly.

## Inverse

The inverse $A^{-1}$ undoes the transformation: $A^{-1}A = I$.

$$
\begin{bmatrix} a & b \\ c & d \end{bmatrix}^{-1} = \frac{1}{ad - bc} \begin{bmatrix} d & -b \\ -c & a \end{bmatrix}, \qquad A^{-1} = \frac{1}{5} \begin{bmatrix} 3 & -1 \\ -1 & 2 \end{bmatrix} = \begin{bmatrix} 0.6 & -0.2 \\ -0.2 & 0.4 \end{bmatrix}
$$

> [!tip] How to remember it
> Swap the two numbers on the main diagonal, flip the sign of the other two, divide by the determinant.

The inverse solves $Ax = y$: $x = A^{-1}y$. Going back from $y = (4, 7)$: $x_1 = 0.6 \cdot 4 - 0.2 \cdot 7 = 1$, $x_2 = -0.2 \cdot 4 + 0.4 \cdot 7 = 2$. Exactly $(1, 2)$ again.

The inverse of a rotation matrix is its transpose: $R^{-1} = R^T$. Such a matrix is an **orthogonal matrix**, used to switch between world and camera coordinates.

# Eigenvalues and eigenvectors

A matrix usually both turns and stretches vectors. But a few special directions only get stretched, never turned. A vector along such a direction is an **eigenvector**, and the stretch factor is its **eigenvalue** $\lambda$.

$$
Mv = \lambda v, \quad v \neq 0
$$

For a 2×2 matrix the two eigenvalues solve the **characteristic equation**:

$$
\lambda^2 - \operatorname{trace}(M)\,\lambda + \det(M) = 0, \qquad \lambda_1 + \lambda_2 = \operatorname{trace}(M), \quad \lambda_1 \lambda_2 = \det(M)
$$

## By hand with M = [[2, 1], [1, 2]]

1. trace $= 4$, $\det = 3$.
2. $\lambda^2 - 4\lambda + 3 = 0$, i.e. $(\lambda - 3)(\lambda - 1) = 0$: $\lambda_1 = 3$, $\lambda_2 = 1$.
3. Eigenvector for $\lambda_1 = 3$: $M - 3I$ has rows $(-1, 1)$ and $(1, -1)$, so $v_2 = v_1$. Take $v = (1, 1)$.
4. Eigenvector for $\lambda_2 = 1$: $M - I$ has rows $(1, 1)$, so $v_1 + v_2 = 0$. Take $v = (1, -1)$.
5. Check: $M(1, 1) = (3, 3)$ and $M(1, -1) = (1, -1)$.

![Figure 2. The unit square before and after multiplying by M. The direction (1, 1) becomes 3 times longer, the direction (1, −1) is unchanged. The area goes from 1 to 3, which is det M.](figures/cv01-eigen-en.svg)

![The two columns of M are where (1, 0) and (0, 1) land. Dashed lines are the eigenvector directions; the note shows trace, det, both λ and the Harris score R.](figures/eigen.fig)

- An eigenvector has no fixed length: $(1, 1)$ and $(2, 2)$ both work. If asked for a **unit eigenvector**, divide by the norm.
- A symmetric matrix always has real eigenvalues and orthogonal eigenvectors: $(1, 1) \cdot (1, -1) = 0$.

## Why Harris needs eigenvalues

Each small window of the image gives a 2×2 symmetric matrix $M$. Its two eigenvalues say in how many directions the image changes strongly:

| $\lambda_1$ and $\lambda_2$ | Region |
|---|---|
| Both small | Flat region |
| One large, one small | Edge |
| Both large | Corner |

To avoid solving the equation at every pixel, Harris uses a score that needs only det and trace (the slides take $\alpha$ between 0.04 and 0.06):

$$
R = \det(M) - \alpha \, \operatorname{trace}(M)^2 = \lambda_1 \lambda_2 - \alpha (\lambda_1 + \lambda_2)^2
$$

For $M$ above with $\alpha = 0.04$: $R = 3 - 0.64 = 2.36$. Large positive $R$ means corner, negative $R$ means edge, small $|R|$ means flat.

# Homogeneous coordinates

Homogeneous coordinates write a 2D point with 3 numbers by appending a 1. Translation and the camera projection then both become a single matrix multiplication.

| Direction | Rule | Example |
|---|---|---|
| Ordinary to homogeneous | $(x, y) \to (x, y, 1)$ | $(2, 3) \to (2, 3, 1)$ |
| Homogeneous to ordinary | $(x, y, w) \to (x/w, y/w)$ | $(4, 6, 2) \to (2, 3)$ |

> [!key]
> $(2, 3, 1)$, $(4, 6, 2)$ and $(20, 30, 10)$ are the same point. Multiplying all three numbers by the same non-zero constant leaves the point unchanged. Exams love this question.

## Why the extra number

A 2×2 matrix can rotate and scale but cannot **translate**, because every 2×2 matrix keeps $(0, 0)$ fixed. One more dimension fixes that:

$$
\begin{bmatrix} 1 & 0 & t_x \\ 0 & 1 & t_y \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} x \\ y \\ 1 \end{bmatrix} = \begin{bmatrix} x + t_x \\ y + t_y \\ 1 \end{bmatrix}
$$

Move $(2, 3)$ by $(5, -1)$: row 1 gives $2 + 5 = 7$, row 2 gives $3 - 1 = 2$, row 3 gives 1. The result is $(7, 2)$.

Rotation, scaling and translation are now all 3×3 matrices, so chaining several of them is just multiplying the matrices. A homography is a 3×3 matrix of this kind.

## Dividing by w is perspective

A pinhole camera with focal length $f$ maps a 3D point $(X, Y, Z)$ to $(fX, fY, Z)$; dividing by the last number gives the image point:

$$
(X, Y, Z) \;\longrightarrow\; (fX, \; fY, \; Z) \;\longrightarrow\; \left( \frac{fX}{Z}, \; \frac{fY}{Z} \right)
$$

| 3D point ($f = 2$) | Homogeneous | Image point |
|---|---|---|
| $(4, 6, 2)$, near | $(8, 12, 2)$ | $(4, 6)$ |
| $(4, 6, 4)$, twice as far | $(8, 12, 4)$ | $(2, 3)$ |

![Figure 3. Same X and Y but twice as far gives an image half the size. Distant things look small because of this division by Z.](figures/cv01-pinhole-en.svg)

# Least squares

Least squares finds the best answer when there is more data than unknowns and the data is noisy, so no answer fits everything. "Best" means the smallest sum of squared errors.

$$
\min_x \; \lVert Ax - b \rVert^2, \qquad x = (A^{T} A)^{-1} A^{T} b
$$

The formula on the right is the **normal equation**. What is left over at each point (true value minus predicted value) is the **residual**.

## By hand: a line through 3 points

Given $(0, 1)$, $(1, 2)$, $(2, 4)$, find the best $y = mx + c$. The points are not collinear, so no line passes through all three.

1. Each point gives one equation $mx + c = y$, unknowns $(m, c)$:
$$
A = \begin{bmatrix} 0 & 1 \\ 1 & 1 \\ 2 & 1 \end{bmatrix}, \quad b = \begin{bmatrix} 1 \\ 2 \\ 4 \end{bmatrix}
$$
2. $A^TA = \begin{bmatrix} 5 & 3 \\ 3 & 3 \end{bmatrix}$ and $A^Tb = \begin{bmatrix} 10 \\ 7 \end{bmatrix}$.
3. $\det(A^TA) = 6$, so $(A^TA)^{-1} = \frac{1}{6}\begin{bmatrix} 3 & -3 \\ -3 & 5 \end{bmatrix}$.
4. $m = (30 - 21)/6 = 1.5$ and $c = (-30 + 35)/6 \approx 0.833$.
5. Best line: $y = 1.5x + 0.833$.

| $x$ | True $y$ | Predicted $y$ | Residual | Squared |
|---|---|---|---|---|
| 0 | 1 | 0.833 | 0.167 | 0.028 |
| 1 | 2 | 2.333 | −0.333 | 0.111 |
| 2 | 4 | 3.833 | 0.167 | 0.028 |

![Figure 4. The best line through three points; red segments are the residuals. No other line gives a sum of squares below 0.167.](figures/cv01-least-squares-en.svg)

## Least squares in this course

- **Camera calibration**: from many pairs of 3D points and image points, find the best camera matrix.
- **Homography**: from many matching point pairs between two images, find the best 3×3 matrix.
- **Outliers**: least squares is very sensitive to points that are completely wrong, because errors are squared. RANSAC removes outliers before fitting.
- When the problem has the form $Ax = 0$, the answer is the eigenvector of $A^TA$ with the smallest eigenvalue.

# A full worked example

> [!ex] Exam-style question
> A point $P = (2, 1)$ is first rotated by 90° counter-clockwise about the origin, then translated by $(3, 2)$. (a) Write a single 3 × 3 matrix $H$ that performs both steps in homogeneous coordinates. (b) Find the new point $P'$. (c) Show that applying the two steps in the opposite order gives a different point.

## Solution

1. Rotation by 90° and translation in homogeneous form:
$$
R = \begin{bmatrix} 0 & -1 & 0 \\ 1 & 0 & 0 \\ 0 & 0 & 1 \end{bmatrix}, \quad T = \begin{bmatrix} 1 & 0 & 3 \\ 0 & 1 & 2 \\ 0 & 0 & 1 \end{bmatrix}
$$
2. The rotation happens first, so it goes on the right: $H = TR = \begin{bmatrix} 0 & -1 & 3 \\ 1 & 0 & 2 \\ 0 & 0 & 1 \end{bmatrix}$.
3. $H(2, 1, 1)$: row 1 gives $-1 + 3 = 2$, row 2 gives $2 + 2 = 4$, row 3 gives 1. So $P' = (2, 4)$.
4. Step-by-step check: rotating $(2, 1)$ gives $(-1, 2)$; moving by $(3, 2)$ gives $(2, 4)$. It matches.
5. Opposite order: translate first to $(5, 3)$, then rotate to $(-3, 5)$. Not $(2, 4)$, just as $TR \neq RT$.

![Figure 5. The same two steps in a different order land on two different points.](figures/cv01-thu-tu-en.svg)

> [!warn] Common mistakes
> Writing the matrices in the wrong order. The step done first sits next to the vector, on the right. When the last number of the result is not 1 (camera, homography), divide by it before answering.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5, then go on to lesson 0.2.

1. Given $a = (1, 2, 2)$ and $b = (2, 0, 1)$. Compute $a \cdot b$, the norms $\lVert a \rVert$ and $\lVert b \rVert$, and the cosine similarity between $a$ and $b$.
2. Let $A$ have rows $(1, 2)$ and $(0, 1)$, and $B$ have rows $(3, 0)$ and $(1, 2)$. Compute $AB$ and $BA$. Are they equal?
3. Let $M$ have rows $(4, 2)$ and $(2, 1)$. Compute $\det(M)$, $\operatorname{trace}(M)$ and both eigenvalues. Is $M$ invertible? Using the Harris response $R$ with $\alpha = 0.04$, is this window a flat region, an edge or a corner?
4. Which 2D point does the homogeneous vector $(6, 9, 3)$ represent? Translate that point by $(-1, 4)$ using a 3 × 3 matrix and give the result as a 2D point.
5. In one or two sentences, explain when we need least squares instead of solving $Ax = b$ exactly. Then fit the line $y = mx$ (no intercept) to the two points $(1, 2)$ and $(2, 3)$ and give $m$.

If you miss one, reread the matching part: question 1 Vectors and Dot product, 2 Matrices, 3 Determinant and Eigenvalues, 4 Homogeneous coordinates, 5 Least squares.

> [!sol] Question 1
> $a \cdot b = 1 \cdot 2 + 2 \cdot 0 + 2 \cdot 1 = 4$. $\lVert a \rVert = \sqrt{1 + 4 + 4} = 3$, $\lVert b \rVert = \sqrt{4 + 0 + 1} = \sqrt{5} \approx 2.236$.
>
> Cosine similarity $= \frac{4}{3 \cdot 2.236} \approx 0.596$, an angle of about $53.4°$.

> [!sol] Question 2
> $AB = \begin{bmatrix} 1 \cdot 3 + 2 \cdot 1 & 1 \cdot 0 + 2 \cdot 2 \\ 0 \cdot 3 + 1 \cdot 1 & 0 \cdot 0 + 1 \cdot 2 \end{bmatrix} = \begin{bmatrix} 5 & 4 \\ 1 & 2 \end{bmatrix}$, $BA = \begin{bmatrix} 3 & 6 \\ 1 & 4 \end{bmatrix}$.
>
> They differ: matrix multiplication is not commutative.

> [!sol] Question 3
> $\det(M) = 4 \cdot 1 - 2 \cdot 2 = 0$, $\operatorname{trace}(M) = 5$. The equation $\lambda^2 - 5\lambda + 0 = 0$ gives $\lambda_1 = 5$, $\lambda_2 = 0$.
>
> $\det = 0$, so $M$ is singular and has no inverse. $R = 0 - 0.04 \cdot 5^2 = -1 < 0$: one large eigenvalue and one zero, so the window is an **edge**.

> [!sol] Question 4
> $(6, 9, 3) \to (6/3, 9/3) = (2, 3)$.
>
> $\begin{bmatrix} 1 & 0 & -1 \\ 0 & 1 & 4 \\ 0 & 0 & 1 \end{bmatrix} \begin{bmatrix} 2 \\ 3 \\ 1 \end{bmatrix} = \begin{bmatrix} 1 \\ 7 \\ 1 \end{bmatrix}$, the point $(1, 7)$.

> [!sol] Question 5
> We need least squares when there are more equations than unknowns and the data is noisy, so no $x$ satisfies every equation at once. We pick the $x$ with the smallest sum of squared residuals.
>
> For $y = mx$: $A = \begin{bmatrix} 1 \\ 2 \end{bmatrix}$, $b = \begin{bmatrix} 2 \\ 3 \end{bmatrix}$, $m = \frac{A^Tb}{A^TA} = \frac{1 \cdot 2 + 2 \cdot 3}{1 + 4} = \frac{8}{5} = 1.6$.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| Norm (L2) | $\lVert v \rVert = \sqrt{\sum v_i^2}$ |
| Unit vector | $v / \lVert v \rVert$, length 1 |
| L1 / L2 distance | L1: sum of absolute differences. L2: norm of the difference |
| Dot product | $\sum a_i b_i = \lVert a \rVert \lVert b \rVert \cos\theta$ |
| Orthogonal | $a \cdot b = 0$ |
| Cosine similarity | $\frac{a \cdot b}{\lVert a \rVert \lVert b \rVert}$, direction only |
| Matrix multiplication | Left row times right column, $AB \neq BA$ |
| Transpose | Rows become columns, $(AB)^T = B^TA^T$ |
| Symmetric matrix | $A = A^T$ |
| Determinant | $ad - bc$, zero means singular |
| Trace | $a + d$ |
| Inverse | Swap $a$ and $d$, negate $b$ and $c$, divide by det |
| Rotation matrix | $\det = 1$, $R^{-1} = R^T$ |
| Eigenvalue, eigenvector | $Mv = \lambda v$, $\lambda^2 - \text{trace}\,\lambda + \det = 0$ |
| Harris response | $R = \det - \alpha\,\text{trace}^2$: corner, edge, flat |
| Homogeneous coordinates | $(x, y) \to (x, y, 1)$, $(x, y, w) \to (x/w, y/w)$ |
| Translation | 3×3 matrix with $(t_x, t_y)$ in the last column |
| Least squares | $x = (A^TA)^{-1}A^Tb$, smallest sum of squared residuals |
| Outlier | A completely wrong point that ruins least squares |

# Further reading

- Zico Kolter et al., *Linear Algebra Review and Reference*, the Stanford CS229 review notes: short and covers everything used here.
- Gilbert Strang, MIT 18.06 Linear Algebra (MIT OpenCourseWare): the full course if you want eigenvalues and least squares in depth.
- 3Blue1Brown, *Essence of linear algebra*: visual videos on matrices as transformations and the determinant as area.
- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), chapter 2 (homogeneous coordinates, cameras) and Appendix A (linear algebra, least squares).

Next is lesson 0.2: derivatives, gradient and the chain rule.
