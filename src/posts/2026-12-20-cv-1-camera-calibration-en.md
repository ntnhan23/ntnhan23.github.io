---
title: "CV 1: Camera models and calibration"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Camera"
summary: "Pinhole camera, thin lens, perspective projection with homogeneous coordinates, the intrinsic matrix K, extrinsics [R | t], the projection matrix P, and calibrating a camera with DLT, with worked examples."
lang: "en"
translation: "2026-12-20-cv-1-camera-calibration"
twin: "yes"
---

Every photo is the 3D world squashed into 2D. This lesson answers one question: a point $(X, Y, Z)$ in the world lands on which pixel $(u, v)$? The answer packs into one $3 \times 4$ matrix called $P$. Once you know $P$ you can measure real sizes from images, reconstruct 3D, and place virtual objects into a photo (AR). Finding $P$ from a photo of an object of known size is called calibration.

> [!key] What you need
> Lesson [0.1](/blog/2026-12-20-cv-0-1-vectors-matrices-en) (matrix products, homogeneous coordinates, least squares, eigenvectors) is enough. Level A means you must be able to compute it by hand, B means understand it and know the formula, C means read it once.

> [!tip] Route
> The pinhole camera, then lenses, then perspective projection written as a matrix. Then one piece at a time: pixels and the principal point (intrinsics $K$), where the camera sits and where it looks (extrinsics $[R \mid t]$). Together they give $P = K[R \mid t]$. At the end we go backwards: from known 3D points and pixels, find $P$.

# Pinhole camera

Take a closed box and pierce a tiny hole in one side. Light from each point of an object can only get through the hole along one ray, and it lands on the opposite side. That side is the image plane, the hole is the camera centre (or optical centre), and the distance from the hole to the image plane is the focal length $f$.

![Pinhole camera: the ray from the top of the tree passes the pinhole and lands low on the image plane, so the image is upside down.](figures/cv11-pinhole-en.svg)

Three things the picture shows right away:

- The image is **upside down** (and mirrored left to right), because rays go straight through the hole.
- An object **twice as far** gives an image **half as big**.
- Every point on the same ray through the hole lands on the same pixel. The image **loses depth** $Z$.

> [!def] Virtual image plane
> To avoid the flip, textbooks put a virtual image plane **in front** of the hole, at distance $f$. The image there is upright, the formulas are cleaner, and the geometry is identical. From here on we use the virtual plane.

## Aperture: big hole or small hole

The aperture is the width of the hole.

| Aperture | What happens |
|---|---|
| Large | Each point of the object becomes a disc in the image, the image is **blurry** |
| Small | Sharper, but little light gets in: the image is **dark** and needs a long exposure |
| Too small | Light **diffracts**, the image gets blurry again |

No hole size is both sharp and bright. That is the problem lenses solve.

# Lens

A lens gathers **a whole bundle of rays** from one point of the object back to a single point of the image. A large (bright) aperture stays sharp, as long as the object is at the distance the lens is focused on.

> [!def] Thin lens
> - Rays parallel to the optical axis converge at the **focal point**, at distance $f$ from the lens.
> - A ray through the centre of the lens goes straight on.
> - An object at distance $z_o$ forms a sharp image at distance $z_i$, given by the **thin lens equation**:
>
> $$
> \frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}
> $$

![Thin lens: two rays from the top of the object, one parallel then through the focal point, one through the lens centre, meet at the sharp image. A sensor placed elsewhere turns the point into a disc called the circle of confusion.](figures/cv11-lens-en.svg)

## Worked example: where is the sharp image

Lens $f = 50$ mm, object at $z_o = 2000$ mm (2 m).

$$
\frac{1}{z_i} = \frac{1}{50} - \frac{1}{2000} = 0.02 - 0.0005 = 0.0195
\quad\Rightarrow\quad z_i = 51.28 \text{ mm}
$$

For a very distant object ($z_o \to \infty$), $\frac{1}{z_o} \to 0$, so $z_i = f$. That is why the pinhole model simply uses $f$ as the distance to the image plane.

## Circle of confusion and depth of field

The sensor can only sit at one distance $z_i$. Objects at other distances focus in front of or behind the sensor, so on the sensor they become a **disc** instead of a point. That disc is the **circle of confusion**. If it is smaller than a pixel, the point still looks sharp.

> [!def] Depth of field
> The range of depths over which objects still look sharp (circle of confusion small enough). A **small** aperture means a narrow bundle of rays and small discs, so a **wide** depth of field.

The f-number is $N = f / D$ ($D$ is the aperture diameter). In the slides, f/5.6 is a large hole: only the focused person is sharp, the background is blurred. f/32 is a very small hole: almost the whole scene is sharp, but it needs much more light.

> [!warn] Common mix-up
> A **large** f-number (f/32) means a **small** hole, because $N = f/D$. Small hole, wide depth of field, darker image.

# Perspective projection

Back to the pinhole with the virtual image plane. Put the camera centre at the origin, the $Z$ axis pointing straight ahead (the optical axis), and the image plane at $Z = f$. The point $(X, Y, Z)$ projects to $(x, y)$ on the image plane.

![Similar triangles: the big triangle has sides Z and Y, the small one has sides f and y, so y / f = Y / Z.](figures/cv11-similar-en.svg)

The two similar triangles give:

$$
\frac{x}{f} = \frac{X}{Z}, \quad \frac{y}{f} = \frac{Y}{Z}
\qquad\Rightarrow\qquad
x = f\frac{X}{Z}, \quad y = f\frac{Y}{Z}
$$

> [!key]
> Perspective projection **divides by the depth $Z$**. The farther the object, the larger $Z$, the smaller the image. This division makes the projection **nonlinear** in $(X, Y, Z)$.

## Try it

With $f = 2$:

| 3D point | $x = 2X/Z$ | $y = 2Y/Z$ | Image |
|---|---|---|---|
| $(4, 6, 2)$ | 4 | 6 | $(4, 6)$ |
| $(4, 6, 4)$ | 2 | 3 | $(2, 3)$ |
| $(8, 12, 4)$ | 4 | 6 | $(4, 6)$ |

The second point is twice as far as the first, so its image is half the size. The third is a different point in the world but lands on the **same pixel**, because it lies on the same ray through the camera centre: $(8, 12, 4) = 2 \cdot (4, 6, 2)$.

## What perspective keeps and what it loses

| Kept | Lost |
|---|---|
| Straight lines stay straight | Lengths and sizes (they depend on $Z$) |
| A point on a line stays on that line | Angles between lines |
| | Parallelism: parallel lines in the world meet at a **vanishing point** in the image |

Railway tracks are the classic example: the rails are parallel, but in a photo they converge to one point on the horizon.

# Homogeneous coordinates for projection

Dividing by $Z$ stops us from writing projection as a matrix product. Homogeneous coordinates fix that: add one coordinate and **leave the division until the very end**.

- The image point $(x, y)$ becomes $(x, y, 1)$. Conversely $(x, y, w)$ means $(x/w,$ $y/w)$.
- The 3D point $(X, Y, Z)$ becomes $(X, Y, Z, 1)$.
- Multiplying the whole vector by a nonzero number gives **the same point**: $(2, 3, 1)$ and $(4, 6, 2)$ are one point.

Pinhole projection is now one product:

$$
\begin{bmatrix} fX \\ fY \\ Z \end{bmatrix}
=
\begin{bmatrix} f & 0 & 0 & 0 \\ 0 & f & 0 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
\quad\Rightarrow\quad
(x, y) = \left(\frac{fX}{Z}, \frac{fY}{Z}\right)
$$

This $3 \times 4$ matrix is written $\text{diag}(f, f, 1)\,[I \mid 0]$: the $[I \mid 0]$ part keeps the camera coordinates, the $\text{diag}(f, f, 1)$ part scales by $f$.

> [!key]
> The recipe is always: **multiply** to get three numbers $(a, b, c)$, then **divide the first two by the last**: $(a/c,$ $b/c)$. Forgetting the division is the number one exam mistake.

# Orthographic projection

When the object is far away and all its points have nearly the same depth, the projecting rays are almost **parallel**. Then drop the division altogether:

$$
x = X, \quad y = Y
\qquad
\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}
=
\begin{bmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
$$

![Left, perspective: rays meet at the camera centre and the near block looks bigger than the far one. Right, orthographic: parallel rays, both blocks look the same size.](figures/cv11-ortho-en.svg)

| | Perspective | Orthographic |
|---|---|---|
| Rays | Meet at the camera centre | Parallel |
| Far objects | Smaller | Same size |
| Parallel lines | Meet at a vanishing point | Stay parallel |
| Linear | No (divide by $Z$) | Yes |
| Used for | Ordinary cameras | Distant objects, satellite images, **telecentric lenses** in industrial measurement |

> [!tip] Weak perspective
> A hybrid: the whole object shares one average depth $Z_0$, so $x = \frac{f}{Z_0}X$, $y = \frac{f}{Z_0}Y$. That is orthographic followed by a scale factor. It works when the depth range of the object is much smaller than its distance to the camera (a common rule of thumb is under about 1/10).

# Intrinsic parameters

$x = fX/Z$ gives coordinates on the image plane, in mm, with the origin at the **centre** of the image. A digital image is measured in **pixels**, with the origin at the **top left corner**. Intrinsic parameters handle that conversion. They belong to the camera itself (lens, sensor) and do not change when you carry the camera somewhere else.

![The image in pixels: origin at the top left, the principal point (x0, y0) is where the optical axis meets the image, near the centre. Pixels need not be square.](figures/cv11-pixel-en.svg)

## One piece at a time

1. **Principal point** $(x_0, y_0)$: where the optical axis meets the sensor, in pixels. Adding it moves the origin from the centre to the corner:
$$
u = f\frac{X}{Z} + x_0, \quad v = f\frac{Y}{Z} + y_0
$$
2. **Pixel magnification** $m_x, m_y$: pixels per mm along each axis. They turn $f$ from mm into pixels: $\alpha_x = f\,m_x$, $\alpha_y = f\,m_y$. Non-square pixels give $\alpha_x \ne \alpha_y$.
3. **Skew** $s$: the sensor axes are not perpendicular. Modern cameras almost always have $s = 0$.

Together they form the **intrinsic matrix** (camera calibration matrix):

$$
K =
\begin{bmatrix} \alpha_x & s & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

> [!key] 5 intrinsic parameters
> $\alpha_x, \alpha_y, s, x_0, y_0$. An ideal camera (square pixels, no skew) has only 3: $f, x_0, y_0$, with $K = \begin{bmatrix} f & 0 & x_0 \\ 0 & f & y_0 \\ 0 & 0 & 1 \end{bmatrix}$.

For camera coordinates $(X, Y, Z)$ the pixel is:

$$
\begin{bmatrix} a \\ b \\ c \end{bmatrix} = K \begin{bmatrix} X \\ Y \\ Z \end{bmatrix},
\qquad (u, v) = \left(\frac{a}{c}, \frac{b}{c}\right)
$$

With 4-vector points this is $P = K[I \mid 0]$.

## Worked example with K

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$ (a $640 \times 480$ image, principal point in the middle). The camera-frame point $(1, 0.5, 10)$:

$$
K \begin{bmatrix} 1 \\ 0.5 \\ 10 \end{bmatrix}
=
\begin{bmatrix} 800 \cdot 1 + 320 \cdot 10 \\ 800 \cdot 0.5 + 240 \cdot 10 \\ 10 \end{bmatrix}
=
\begin{bmatrix} 4000 \\ 2800 \\ 10 \end{bmatrix}
\quad\Rightarrow\quad (u, v) = (400, 280)
$$

Check with the separate formula: $u = 800 \cdot \frac{1}{10} + 320 = 400$, $v = 800 \cdot \frac{0.5}{10} + 240 = 280$. Same answer.

## Lens distortion

Real lenses do not bend rays perfectly. Straight lines in the world become **curved** in the image, more so towards the edges. The most common kind is **radial distortion**:

- **Barrel**: the image bulges like a barrel. Typical of wide-angle lenses, dashcams, GoPros.
- **Pincushion**: the middle of each side is pinched in. Typical of telephoto lenses.

![A normal square grid, a grid with barrel distortion bulging out, and a grid with pincushion distortion pinched in.](figures/cv11-distortion-en.svg)

The usual model, with $r$ the (normalised) distance to the principal point:

$$
x_d = x\,(1 + k_1 r^2 + k_2 r^4), \quad y_d = y\,(1 + k_1 r^2 + k_2 r^4)
$$

$k_1 < 0$ gives barrel, $k_1 > 0$ gives pincushion. Distortion is **nonlinear**, so it is **not part of $K$**. It is estimated separately during calibration and used to straighten (undistort) the image before applying the pinhole model.

# Extrinsic parameters

So far the point was already in camera coordinates. In practice points are given in a shared **world coordinate frame** (a room corner, the corner of a calibration checkerboard). Extrinsic parameters say **where** the camera is and **which way** it faces in the world frame.

![Two frames: the world frame at the corner of the checkerboard, the camera frame at the camera centre C. A point X has different coordinates in each frame, linked by R and t.](figures/cv11-extrinsic-en.svg)

- $\tilde{C}$: the camera centre in the world frame (3 numbers).
- $R$: the $3 \times 3$ rotation from world to camera (3 angles).

To move a world point $\tilde{X}$ into camera coordinates, shift the origin to the camera, then rotate:

$$
\tilde{X}_{cam} = R\,(\tilde{X} - \tilde{C}) = R\tilde{X} + t, \qquad t = -R\tilde{C}
$$

In homogeneous coordinates:

$$
X_{cam} = \begin{bmatrix} R & t \end{bmatrix} \begin{bmatrix} \tilde{X} \\ 1 \end{bmatrix}
$$

> [!warn] t is not the camera position
> $t = -R\tilde{C}$ is the **world origin seen from the camera**, not where the camera is. To get the camera position use $\tilde{C} = -R^{\top}t$ (since $R^{-1} = R^{\top}$).

# Projection matrix P = K[R | t]

Chain the two steps: world to camera with $[R \mid t]$, camera to pixels with $K$.

$$
x = K\,[R \mid t]\,X = P X, \qquad P = K[R \mid t] \text{ is } 3 \times 4
$$

![The chain of transforms: a 4-number world point, times [R | t] gives 3 camera coordinates, times K gives 3 homogeneous numbers, divide by the last to get the pixel (u, v).](figures/cv11-pipeline-en.svg)

## Counting degrees of freedom

| Part | Parameters | Count |
|---|---|---|
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$ | 5 |
| $R$ | 3 rotation angles | 3 |
| $t$ (or $\tilde{C}$) | 3 coordinates | 3 |
| **Total** | | **11** |

$P$ has 12 numbers but only 11 degrees of freedom, because scaling all of $P$ by a nonzero number changes no pixel (homogeneous coordinates). This 11 decides how many unknowns calibration has.

> [!key] The camera centre is the null space of P
> $P C = 0$ with $C = (\tilde{C}, 1)$. Check: $[R \mid t]\,C = R\tilde{C} + t = R\tilde{C} - R\tilde{C} = 0$. The camera centre is the one point that projects to no pixel.

## Full worked example

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$, no rotation ($R = I$), camera at $\tilde{C} = (0, 0, -5)$, that is, 5 units back. Project the world point $\tilde{X} = (1, 0.5, 5)$.

**Step 1**, compute $t$: $t = -R\tilde{C} = (0, 0, 5)$.

**Step 2**, camera coordinates: $\tilde{X}_{cam} = \tilde{X} + t = (1, 0.5, 10)$.

**Step 3**, multiply by $K$ and divide, as above: $(u, v) = (400, 280)$.

Or build $P$ once:

$$
P = K[I \mid t] =
\begin{bmatrix} 800 & 0 & 320 & 1600 \\ 0 & 800 & 240 & 1200 \\ 0 & 0 & 1 & 5 \end{bmatrix},
\qquad
P \begin{bmatrix} 1 \\ 0.5 \\ 5 \\ 1 \end{bmatrix} = \begin{bmatrix} 4000 \\ 2800 \\ 10 \end{bmatrix}
$$

The last column $1600 = 320 \cdot 5$, $1200 = 240 \cdot 5$ is $K t$. Null space check: $P\,(0, 0, -5, 1)^{\top} = (-1600 + 1600, \; -1200 + 1200, \; -5 + 5) = (0, 0, 0)$. Correct.

> [!ex] A rotated camera
> The camera is at the origin, rotated $90°$ about $Y$ so it looks along world $+X$: $R = \begin{bmatrix} 0 & 0 & -1 \\ 0 & 1 & 0 \\ 1 & 0 & 0 \end{bmatrix}$, $t = 0$. The world point $(10, 1, 2)$ has camera coordinates $R\tilde{X} = (-2, 1, 10)$: 10 units ahead, 2 to the left. With the $K$ above: $u = 800 \cdot (-0.2) + 320 = 160$, $v = 800 \cdot 0.1 + 240 = 320$.

# Camera calibration

Calibration is the inverse problem: we **know** many 3D points $X_i$ (on a target with measured dimensions) and their pixels $(u_i, v_i)$ in the image, and we **want** $P$, then $K$, $R$, $t$ from $P$.

The target is usually a checkerboard, or two checkerboards joined at a right angle to form a 3D corner. Checker corners are easy to locate precisely in the image and their real coordinates are known.

## Each point gives 2 equations

Call the rows of $P$ $p_1^{\top}, p_2^{\top}, p_3^{\top}$ (4 numbers each). The projection is:

$$
u_i = \frac{p_1^{\top} X_i}{p_3^{\top} X_i}, \qquad v_i = \frac{p_2^{\top} X_i}{p_3^{\top} X_i}
$$

Cross-multiply to clear the denominator, and we get two equations that are **linear** in the 12 entries of $P$:

$$
p_1^{\top} X_i - u_i\, p_3^{\top} X_i = 0, \qquad p_2^{\top} X_i - v_i\, p_3^{\top} X_i = 0
$$

Stack the 12 unknowns into $p = (p_1, p_2, p_3)$. Each point gives 2 rows of a matrix $A$:

$$
\begin{bmatrix}
X_i^{\top} & 0^{\top} & -u_i X_i^{\top} \\
0^{\top} & X_i^{\top} & -v_i X_i^{\top}
\end{bmatrix} p = 0
$$

> [!ex] Two rows for one point
> $X = (1, 2, 3)$, so $X_i = (1, 2, 3, 1)$, seen at pixel $(150, 200)$:
>
> Row 1: $(1, 2, 3, 1,$ $0, 0, 0, 0,$ $-150, -300, -450, -150)$
>
> Row 2: $(0, 0, 0, 0,$ $1, 2, 3, 1,$ $-200, -400, -600, -200)$

## How many points

11 degrees of freedom, 2 equations per point, so at least $\lceil 11/2 \rceil = 6$ points. In practice tens to hundreds of points are used to average out noise.

> [!warn] The points must not all lie on one plane
> For the DLT above, if all $X_i$ are coplanar then $A$ is degenerate and there are infinitely many solutions. That is why the classic target is **two** checkerboard planes at a right angle. To use **one** flat checkerboard you need several photos from different angles (Zhang's method, used by OpenCV).

## Solving Ap = 0

Two ways, both are the least squares of lesson 0.1:

1. **The slides' way**: fix $p_{34} = 1$ (allowed because $P$ is only defined up to scale). That leaves 11 unknowns. Move the last column to the right-hand side and solve $A' p' = b$ by least squares: $p' = (A'^{\top}A')^{-1}A'^{\top}b$.
2. **The textbook way**: find $p$ with $\|p\| = 1$ that makes $\|Ap\|$ smallest. The answer is the **eigenvector of $A^{\top}A$ with the smallest eigenvalue** (equivalently the last singular vector from the SVD). This does not break when the true $p_{34}$ is close to 0.

## Splitting P into K, R, t

The first three columns of $P$ are $M = KR$, the last column is $p_4 = Kt$.

- $K$ is upper triangular and $R$ is a rotation, so **RQ decomposition** of $M$ gives exactly $K$ and $R$.
- Camera centre: $\tilde{C} = -M^{-1}p_4$.
- Then $t = -R\tilde{C}$.

> [!tip] Hand formulas when there is no skew (slides, after Forsyth and Ponce)
> Write $M = \rho\begin{bmatrix} a_1^{\top} \\ a_2^{\top} \\ a_3^{\top} \end{bmatrix}$ with $\rho = \pm 1/\|a_3\|$. Then:
> $x_0 = \rho^2 (a_1 \cdot a_3)$, $y_0 = \rho^2 (a_2 \cdot a_3)$, $\alpha_x = \rho^2 \|a_1 \times a_3\|$, $\alpha_y = \rho^2 \|a_2 \times a_3\|$, $r_3 = \rho\, a_3$, $r_1 = \frac{a_2 \times a_3}{\|a_2 \times a_3\|}$, $r_2 = r_3 \times r_1$.

Check with the example above ($M = K$ because $R = I$): $a_1 = (800, 0, 320)$, $a_3 = (0, 0, 1)$, $\rho = 1$. $x_0 = a_1 \cdot a_3 = 320$. $a_1 \times a_3 = (0, -800, 0)$, length 800 $= \alpha_x$. Correct.

## Refinement

The linear solution is only a starting point. The last step is nonlinear optimisation (Levenberg-Marquardt) that reduces the **reprojection error**: the sum of squared distances between measured pixels and pixels re-projected through $P$, while also estimating the distortion coefficients $k_1, k_2$. A good calibration usually has a reprojection error under 0.5 pixel.

> [!tip] How it is done in practice
> Print a checkerboard, take 10 to 20 photos from different angles, call `cv2.findChessboardCorners` then `cv2.calibrateCamera` in OpenCV (or Bouguet's Camera Calibration Toolbox in MATLAB). You get $K$, the distortion coefficients, and $R$, $t$ for each photo.

# Exam-style worked example

> [!ex] Problem
> A camera has $K = \begin{bmatrix} 100 & 0 & 50 \\ 0 & 100 & 50 \\ 0 & 0 & 1 \end{bmatrix}$, no rotation, camera centre at $\tilde{C} = (2, 0, 0)$ in the world frame.
> (a) Find $t$ and $P$. (b) Project the point $(3, 1, 4)$. (c) Show that $P$ maps $\tilde{C}$ to the zero vector. (d) How many degrees of freedom does $P$ have?

## Solution

(a) $t = -R\tilde{C} = (-2, 0, 0)$.

$$
P = K[I \mid t] = \begin{bmatrix} 100 & 0 & 50 & -200 \\ 0 & 100 & 50 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
$$

(b) $P\,(3, 1, 4, 1)^{\top} = (300 + 200 - 200, \; 100 + 200, \; 4) = (300, 300, 4)$. Divide by 4: $(u, v) = (75, 75)$.

Step-by-step check: camera coordinates $= (3 - 2, 1, 4) = (1, 1, 4)$, $u = 100 \cdot \frac{1}{4} + 50 = 75$. Same.

(c) $P\,(2, 0, 0, 1)^{\top} = (200 - 200, \; 0, \; 0) = (0, 0, 0)$.

(d) 11: 5 intrinsic, 3 rotation, 3 translation. Here $K$ has square pixels and zero skew, so only 3 intrinsics are really free, 9 in total.

> [!warn] Common mistakes
> - Forgetting to divide by the last number and writing $(300, 300)$.
> - Taking $t = \tilde{C}$ instead of $t = -R\tilde{C}$.
> - Saying $P$ has 12 degrees of freedom.
> - Thinking a large f-number means a large hole.
> - Running DLT on points that all lie on one plane.
> - Forgetting that distortion is not part of $K$.

# Five self-check questions

Work them on paper before opening the solutions.

1. A thin lens has $f = 50$ mm. An object is $1$ m away. How far behind the lens is the sharp image? What happens to the image distance when the object moves very far away?
2. A camera has $f = 400$ pixels, square pixels, no skew, principal point $(320, 240)$. Project the camera-frame point $(2, -1, 8)$ to pixel coordinates.
3. How many degrees of freedom does a general $3 \times 4$ camera matrix have? Split them into intrinsic and extrinsic. How many remain if the camera has zero skew and square pixels?
4. A camera has $R = I$ and centre $\tilde{C} = (0, 0, -10)$. With $K = \begin{bmatrix} 500 & 0 & 250 \\ 0 & 500 & 250 \\ 0 & 0 & 1 \end{bmatrix}$, compute $t$, then the pixel of the world point $(2, 4, 10)$.
5. In DLT calibration, a world point $(1, 0, 2)$ is seen at pixel $(10, 20)$. Write its two rows of $A$. What is the minimum number of points, and why must they not all lie on one plane?

> [!sol] Question 1
> $\frac{1}{z_i} = \frac{1}{50} - \frac{1}{1000} = 0.019$, so $z_i \approx 52.63$ mm. As the object moves far away, $\frac{1}{z_o} \to 0$ and $z_i \to f = 50$ mm.

> [!sol] Question 2
> $u = 400 \cdot \frac{2}{8} + 320 = 420$, $v = 400 \cdot \frac{-1}{8} + 240 = 190$. Pixel $(420, 190)$.

> [!sol] Question 3
> 11 = 5 intrinsic ($\alpha_x, \alpha_y, s, x_0, y_0$) + 3 rotation + 3 translation. Zero skew and square pixels ($\alpha_x = \alpha_y$) remove 2, leaving 9.

> [!sol] Question 4
> $t = -R\tilde{C} = (0, 0, 10)$. Camera coordinates $(2, 4, 20)$. $u = 500 \cdot \frac{2}{20} + 250 = 300$, $v = 500 \cdot \frac{4}{20} + 250 = 350$. Pixel $(300, 350)$.

> [!sol] Question 5
> $X_i = (1, 0, 2, 1)$.
> Row 1: $(1, 0, 2, 1,$ $0, 0, 0, 0,$ $-10, 0, -20, -10)$.
> Row 2: $(0, 0, 0, 0,$ $1, 0, 2, 1,$ $-20, 0, -40, -20)$.
> At least 6 points (11 unknowns, 2 equations per point). If all points are coplanar, $A$ is degenerate and $P$ is not unique.

# Memory card

| Concept | Remember |
|---|---|
| Pinhole | Image upside down, depth lost, big hole blurry, small hole dark |
| Thin lens equation | $\frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}$ |
| Depth of field | Wider with a small aperture (large f-number) |
| Perspective | $x = fX/Z$, $y = fY/Z$, divide by depth |
| Vanishing point | Where parallel world lines meet in the image |
| Orthographic | $x = X$, $y = Y$, parallel rays, linear |
| Weak perspective | $x = (f/Z_0) X$, object depth small compared with distance |
| Homogeneous | Multiply first, then divide by the last number |
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$: 5 intrinsics |
| Extrinsics | $\tilde{X}_{cam} = R(\tilde{X} - \tilde{C})$, $t = -R\tilde{C}$ |
| $P$ | $K[R \mid t]$, $3 \times 4$, 11 degrees of freedom, $PC = 0$ |
| Radial distortion | Barrel ($k_1 < 0$), pincushion ($k_1 > 0$), not in $K$ |
| DLT | 2 equations per point, at least 6 points, not coplanar |
| Solving | $p_{34} = 1$ then least squares, or smallest eigenvector of $A^{\top}A$ |
| Splitting $P$ | RQ decomposition of $M = KR$, $\tilde{C} = -M^{-1}p_4$ |
| Reprojection error | Distance between measured and re-projected pixels, minimised at the end |

# Further reading

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), section 2.1 (geometric primitives and cameras) and chapter 11.1 (calibration). Free on the author's site.
- Hartley and Zisserman, *Multiple View Geometry in Computer Vision*, chapter 6 (camera models) and chapter 7 (computing the camera matrix, DLT). The notation $P = K[R \mid t]$ and $\tilde{C}$ comes from here.
- Forsyth and Ponce, *Computer Vision: A Modern Approach*, chapter 1, the source of the intrinsic recovery formulas in the slides.
- CMU 16-385 Computer Vision, lectures on camera models and camera calibration.
- Stanford CS231A, course notes 1: Camera models.
- Zhengyou Zhang, *A Flexible New Technique for Camera Calibration*, 2000: calibration from one flat checkerboard.
- The OpenCV tutorial *Camera Calibration*, to try it with a webcam.

Next is part 2: edges and contours.
