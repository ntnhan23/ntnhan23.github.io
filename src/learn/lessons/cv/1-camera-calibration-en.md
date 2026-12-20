---
title: "CV 1: Camera models and calibration"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Camera"
summary: "Pinhole camera, thin lens, perspective projection with homogeneous coordinates, the intrinsic matrix K, extrinsics [R | t], the projection matrix P, and calibrating a camera with DLT, with worked examples."
lang: "en"
translation: "cv/1-camera-calibration"
twin: "yes"
---

Every photo is the 3D world squashed into 2D. This lesson answers one question: a point $(X, Y, Z)$ in the world lands on which pixel $(u, v)$? The answer packs into one $3 \times 4$ matrix called $P$. Once you know $P$ you can measure real sizes from images, reconstruct 3D, and place virtual objects into a photo (AR). Finding $P$ from a photo of an object of known size is called calibration.

> [!key] What you need
> Lesson [0.1](/learn/cv/0-1-vectors-matrices-en) (matrix products, homogeneous coordinates, least squares, eigenvectors) is enough. At level A, you should be able to work through the calculation by hand. At level B, understand and remember the formula. At level C, read for the main idea.

> [!tip] Roadmap
> We start with the pinhole camera and the lens, then write perspective projection as a matrix. The intrinsic matrix $K$ converts to pixels, and the extrinsic parameters $[R \mid t]$ describe where the camera sits and which way it looks. Together they give $P = K[R \mid t]$. We then work backwards from known 3D points and their pixels to find $P$. After the memory card, two sections go deeper. First we use $K$ to compute the field of view and locate the vanishing point of two rails. Then we recover $K$ from several views of one flat checkerboard.

# Pinhole camera

Try the simplest way to take a picture: stand a bare sheet of film in front of a tree. Do you get an image? No. Every point of the film receives light from **every** point of the tree at once, so the whole sheet is one blur.

The fix: put a barrier between the tree and the film and leave only a tiny hole. That hole is the **aperture**. Now light from each point of the tree gets through along exactly one ray and lands on exactly one spot of the film. No more blur, and an image appears. This is the pinhole camera, the first camera, already known to Aristotle.

The surface that catches the image is the image plane, the hole is the camera centre (also called the optical centre or the centre of projection, COP), and the distance from the hole to the image plane is the focal length $f$.

![Pinhole camera: the ray from the top of the tree passes the pinhole and lands low on the image plane, so the image is upside down.](figures/cv11-pinhole-en.svg)

Three things the picture shows right away:

- The image is **upside down** (and mirrored left to right), because rays go straight through the hole.
- An object **twice as far** gives an image **half as big**.
- Every point on the same ray through the hole lands on the same pixel. The image **loses depth** $Z$.

> [!def] Virtual image plane
> To avoid the flip, textbooks put a virtual image plane **in front** of the hole, at distance $f$. The image there is upright, the formulas are cleaner, and the geometry is identical. From here on we use the virtual plane. This virtual plane is also called the projection plane (PP), in front of the COP.

> [!tip] The eye is a camera too
> The pupil is the aperture, the eye's lens is the lens, and the **retina** plays the film. The retina has two kinds of cells: **rods** are light sensitive (they work in the dark), **cones** are responsible for colour perception. Chemical film records the image through the reaction of silver-halide crystals to light.

## Aperture: big hole or small hole

The aperture is the width of the hole. How small should it be? Try three sizes:

| Aperture | What happens |
|---|---|
| Large | Each point of the object becomes a disc in the image, the image is **blurry** |
| Small | Sharper, but little light gets in: the image is **dark** and needs a long exposure |
| Too small | Light **diffracts**, the image gets blurry again |

No hole size is both sharp and bright. That is the problem lenses solve.

# Lens

The pinhole forces a choice: sharp or bright. To get both, open the hole wide to let plenty of light in, then put a curved piece of glass in it that bends the stray rays back to the right spot. That piece of glass is the lens.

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

A few more points worth knowing about lenses:

- $f$ depends on the **shape** of the lens and the **index of refraction** of its material. Changing the shape of the lens changes the focal length.
- An aperture of diameter $D$ restricts the bundle of rays that gets through. It may sit on either side of the lens.
- Lenses are usually spherical because that is easier to produce.
- **Shutter speed** is how long the shutter stays open. Longer means a brighter image, but moving objects smear.

## Worked example: where is the sharp image

A 50 mm lens must take a sharp picture of a person standing 2 m away. How far from the lens must the sensor be? Put $f = 50$ mm, $z_o = 2000$ mm into the thin lens equation:

$$
\frac{1}{z_i} = \frac{1}{50} - \frac{1}{2000} = 0.02 - 0.0005 = 0.0195
\quad\Rightarrow\quad z_i = 51.28 \text{ mm}
$$

For a very distant object ($z_o \to \infty$), $\frac{1}{z_o} \to 0$, so $z_i = f$. That is why the pinhole model simply uses $f$ as the distance to the image plane.

## Circle of confusion and depth of field

The example shows that each object distance $z_o$ asks for its own $z_i$. But the sensor can only sit at one distance $z_i$. Objects at other distances focus in front of or behind the sensor, so on the sensor they become a **disc** instead of a point. That disc is the **circle of confusion**. If it is smaller than a pixel, the point still looks sharp.

> [!def] Depth of field
> The range of depths over which objects still look sharp (circle of confusion small enough). A **small** aperture means a narrow bundle of rays and small discs, so a **wide** depth of field.

The f-number is $N = f / D$ ($D$ is the aperture diameter). For example, f/5.6 is a large hole: only the focused person is sharp, the background is blurred. f/32 is a very small hole: almost the whole scene is sharp, but it needs much more light.

Try it with a 50 mm lens. At f/5.6 the hole is $50 / 5.6 \approx 8.9$ mm wide. At f/32 it is only $50 / 32 \approx 1.6$ mm. The light that gets in is proportional to the area of the hole, that is to $D^2$, so f/32 receives about $(32 / 5.6)^2 \approx 33$ times less than f/5.6. To keep the image as bright, the shutter must stay open 33 times longer.

> [!warn] Common mix-up
> A **large** f-number (f/32) means a **small** hole, because $N = f/D$. Small hole, wide depth of field, darker image.

# Perspective projection

A tree 3 m tall stands 10 m from a camera with $f = 50$ mm. How tall is it on the image plane? Answering this gives us the projection formula.

Back to the pinhole with the virtual image plane. Put the camera centre at the origin, the $Z$ axis pointing straight ahead (the optical axis), and the image plane at $Z = f$. The point $(X, Y, Z)$ projects to $(x, y)$ on the image plane.

![Similar triangles: the big triangle has sides Z and Y, the small one has sides f and y, so y / f = Y / Z.](figures/cv11-similar-en.svg)

The two similar triangles give:

$$
\frac{x}{f} = \frac{X}{Z}, \quad \frac{y}{f} = \frac{Y}{Z}
\qquad\Rightarrow\qquad
x = f\frac{X}{Z}, \quad y = f\frac{Y}{Z}
$$

For the tree: $f = 0.05$ m, $Y = 3$ m, $Z = 10$ m, so $y = 0.05 \cdot 3 / 10 = 0.015$ m, that is 15 mm. Step back to 20 m and it shrinks to 7.5 mm.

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

Stand in the middle of a straight road and take a photo. In the image the road edges are still straight. But they close in on each other, and a distant lamp post is shorter than a near one although both are the same height in the world. So what does dividing by $Z$ keep, and what does it destroy?

| Kept | Lost |
|---|---|
| Straight lines stay straight | Lengths and sizes (they depend on $Z$) |
| A point on a line stays on that line | Angles between lines |
| | Parallelism: parallel lines in the world meet at a **vanishing point** in the image |

The rails of a railway track are parallel, yet in a photo they converge to a point on the horizon. Given the direction of the track relative to the camera and the matrix $K$, we can predict the pixel where they meet. The section on vanishing points after the memory card works it out two ways.

# Homogeneous coordinates for projection

The obvious question: is the projection $x = fX/Z$ a linear transformation? No, because of the division by $Z$. And what is not linear cannot be written as a matrix product, so several steps in a row cannot be merged into one matrix. Homogeneous coordinates fix that: add one coordinate and **leave the division until the very end**.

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

Check against the table above: $f = 2$, point $(4, 6, 4)$. The matrix product gives $(2 \cdot 4,\; 2 \cdot 6,\; 4) = (8, 12, 4)$. Divide the first two by the last to get $(2, 3)$. It matches the table.

> [!key]
> **Multiply by the matrix** to get three numbers $(a, b, c)$. When $c$ is nonzero, **divide the first two by the last** to get $(a/c,$ $b/c)$. Stopping at $(a, b)$ would give $(8, 12)$ as the image coordinates in the example above. Dividing by 4 gives the correct point $(2, 3)$.

# Orthographic projection

Photograph a building from a satellite 500 km away. The ground floor and the roof differ by 50 m of depth, nothing next to 500 km. Dividing by $Z$ is now almost dividing every point by the same number.

When the object is far away and all its points have nearly the same depth, the projecting rays are almost **parallel**. Then drop the division altogether and simply throw $Z$ away:

$$
x = X, \quad y = Y
\qquad
\begin{bmatrix} x \\ y \\ 1 \end{bmatrix}
=
\begin{bmatrix} 1 & 0 & 0 & 0 \\ 0 & 1 & 0 & 0 \\ 0 & 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}
$$

![Left, perspective: rays meet at the camera centre and the near block looks bigger than the far one. Right, orthographic: parallel rays, both blocks look the same size.](figures/cv11-ortho-en.svg)

Orthographic projection can be seen as the special case of perspective where the distance from the COP to the PP is infinite. Another name is **parallel projection**: $(x, y, z) \to (x, y)$. It is a good approximation for **telephoto optics** (a long lens looking at something far away). A **telecentric** lens is built to give a true orthographic projection.

| | Perspective | Orthographic |
|---|---|---|
| Rays | Meet at the camera centre | Parallel |
| Far objects | Smaller | Same size |
| Parallel lines | Meet at a vanishing point | Stay parallel |
| Linear | No (divide by $Z$) | Yes |
| Used for | Ordinary cameras | Distant objects, telephoto, satellite images, **telecentric lenses** in industrial measurement |

> [!tip] Weak perspective
> A hybrid: the whole object shares one average depth $Z_0$, so $x = \frac{f}{Z_0}X$, $y = \frac{f}{Z_0}Y$. That is orthographic followed by a scale factor. It works when the depth range of the object is much smaller than its distance to the camera (textbooks use a rule of thumb of about 1/10 to 1/20). For example a face about 20 cm deep photographed from 4 m, a ratio of 1/20.

# Intrinsic parameters

$x = fX/Z$ gives coordinates on the image plane, in mm, with the origin at the **centre** of the image. A digital image is measured in **pixels**, with the origin at the **top left corner**. Intrinsic parameters handle that conversion. They belong to the camera itself (lens, sensor) and do not change when you carry the camera somewhere else.

![The image in pixels: origin at the top left, the principal point (x0, y0) is where the optical axis meets the image, near the centre. Pixels need not be square.](figures/cv11-pixel-en.svg)

## One piece at a time

Go step by step; each step fixes one mismatch between the ideal image plane and the digital image. Take a concrete camera: $f = 4$ mm, each pixel $0.005$ mm wide, a $640 \times 480$ image.

1. **Principal point offset**. The principal point is where the optical axis (also called the principal axis) meets the image plane. The frame with its origin at the camera centre and the principal axis as its $Z$ axis is called the normalized (camera) coordinate system. The coordinate $x = fX/Z$ uses it as the origin, while the image uses its **corner**. Call the position of the principal point measured from the image corner $(p_x, p_y)$, in mm like $f$. Moving the origin means adding it:
$$
x = f\frac{X}{Z} + p_x, \quad y = f\frac{Y}{Z} + p_y
$$
Our camera: the sensor is $640 \cdot 0.005 = 3.2$ mm wide and $2.4$ mm high, with the principal point in the middle, so $(p_x, p_y) = (1.6, 1.2)$ mm.
2. **Pixel magnification** $m_x, m_y$: pixels per mm along each axis (it can also be given in pixels per metre, only the unit differs). One pixel measures $\frac{1}{m_x} \times \frac{1}{m_y}$. Multiply to go from mm to pixels: $u = m_x x$, $v = m_y y$. Collecting terms gives $\alpha_x = f\,m_x$, $\alpha_y = f\,m_y$ (the focal length in pixels) and $x_0 = m_x p_x$, $y_0 = m_y p_y$ (the principal point in pixels). Our camera: $m_x = m_y = 1/0.005 = 200$ pixels/mm, so $\alpha_x = 4 \cdot 200 = 800$, $x_0 = 200 \cdot 1.6 = 320$, $y_0 = 200 \cdot 1.2 = 240$. Non-square pixels mean $m_x \ne m_y$, hence $\alpha_x \ne \alpha_y$.
3. **Skew** $s$: because of a manufacturing error the two sensor axes are not perpendicular and pixels become parallelograms. Modern cameras almost always have $s = 0$.

The first two steps can be written as a product of two matrices:

$$
K =
\begin{bmatrix} m_x & 0 & 0 \\ 0 & m_y & 0 \\ 0 & 0 & 1 \end{bmatrix}
\begin{bmatrix} f & 0 & p_x \\ 0 & f & p_y \\ 0 & 0 & 1 \end{bmatrix}
=
\begin{bmatrix} \alpha_x & 0 & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

Read the product one row at a time to see which offset goes with each axis. Before conversion from mm to pixels, the first row gives $fX + Zp_x$ and the second gives $fY + Zp_y$. Dividing both by $Z$ adds the correct offset to each coordinate. Since $m_x, m_y$ are in pixels/mm and $f, p_x, p_y$ are in mm, the four entries $\alpha_x, \alpha_y, x_0, y_0$ are in pixels. The last row preserves $Z$ for the final division. Adding the skew $s$ in the first row, second column gives the full **intrinsic matrix** (camera calibration matrix).

$$
K =
\begin{bmatrix} \alpha_x & s & x_0 \\ 0 & \alpha_y & y_0 \\ 0 & 0 & 1 \end{bmatrix}
$$

> [!key] 5 intrinsic parameters
> $\alpha_x, \alpha_y, s, x_0, y_0$. An ideal camera (square pixels, no skew) has only 3: $f, x_0, y_0$, with $K = \begin{bmatrix} f & 0 & x_0 \\ 0 & f & y_0 \\ 0 & 0 & 1 \end{bmatrix}$.

> [!warn] Different conventions
> - In *Multiple View Geometry in Computer Vision*, Hartley and Zisserman use $s$ for the entry in the first row and second column of $K$, as we do here. When the pixel axes are perpendicular, $s = 0$.
> - In *Computer Vision: A Modern Approach*, Forsyth and Ponce use the **angle** $\theta$ between the pixel axes. The five parameters are $\alpha, \beta, \theta, u_0, v_0$. The first row of $K$ is $(\alpha,\; -\alpha\cot\theta,\; u_0)$ and the second is $(0,\; \beta / \sin\theta,\; v_0)$.
> - Matching entries gives $s = -\alpha\cot\theta$, and $(u_0, v_0)$ is the same principal point as $(x_0, y_0)$. Perpendicular axes give $\theta = 90°$, so $\cot\theta = 0$ and $\sin\theta = 1$. Both conventions give the same $K$ with zero skew.

For camera coordinates $(X, Y, Z)$ the pixel is:

$$
\begin{bmatrix} a \\ b \\ c \end{bmatrix} = K \begin{bmatrix} X \\ Y \\ Z \end{bmatrix},
\qquad (u, v) = \left(\frac{a}{c}, \frac{b}{c}\right)
$$

The last row of $K$ is $(0, 0, 1)$, so $c$ is precisely the depth $Z$. For a 3D point written as $(X, Y, Z, 1)$ in the camera frame, the projection matrix is $P = K[I \mid 0]$. The block $[I \mid 0]$ keeps the first three coordinates, so we still divide by $Z$ at the end.

## Worked example with K

$K = \begin{bmatrix} 800 & 0 & 320 \\ 0 & 800 & 240 \\ 0 & 0 & 1 \end{bmatrix}$ (the concrete camera above: a $640 \times 480$ image, principal point in the middle). The camera-frame point $(1, 0.5, 10)$, that is 1 to the right, 0.5 down, 10 units ahead:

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

$K$ assumes straight lines in the world stay straight in the image. Photograph a door with a dashcam and the frame is visibly curved. Real lenses do not bend rays perfectly. Straight lines in the world become **curved** in the image, more so towards the edges. The most common kind is **radial distortion**:

- **Barrel**: the image bulges like a barrel. Typical of wide-angle lenses, dashcams, GoPros.
- **Pincushion**: the middle of each side is pinched in. Typical of telephoto lenses.

![A normal square grid, a grid with barrel distortion bulging out, and a grid with pincushion distortion pinched in.](figures/cv11-distortion-en.svg)

The usual model, with $r$ the (normalised) distance to the principal point:

$$
x_d = x\,(1 + k_1 r^2 + k_2 r^4), \quad y_d = y\,(1 + k_1 r^2 + k_2 r^4)
$$

$k_1 < 0$ gives barrel, $k_1 > 0$ gives pincushion. Distortion is **nonlinear**, so it is **not part of $K$**. It is estimated separately during calibration and used to straighten (undistort) the image before applying the pinhole model.

> [!warn] Radial distortion and the 5 parameters of K
> Move the camera while keeping the same lens, zoom and focus. The radial distortion coefficients stay the same, so they count as intrinsic properties of the camera. When counting the **5 parameters of $K$**, we count only $\alpha_x, \alpha_y, s, x_0, y_0$. The coefficients $k_1, k_2$ belong in the separate formula involving $r$ because the distortion varies with distance from the principal point.

# Extrinsic parameters

So far the point was already in camera coordinates. In practice points are given in a shared **world coordinate frame** (a room corner, the corner of a calibration checkerboard). Extrinsic parameters say **where** the camera is and **which way** it faces in the world frame.

![Two frames: the world frame at the corner of the checkerboard, the camera frame at the camera centre C. A point X has different coordinates in each frame, linked by R and t.](figures/cv11-extrinsic-en.svg)

Try the easy case first. The camera stands at $(2, 0, 0)$ in the world frame, not rotated. The camera sees the world point $(3, 1, 4)$ at $(3 - 2, 1, 4) = (1, 1, 4)$: just **subtract** the camera position. If the camera is also rotated, multiply by a rotation matrix as well. In general:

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

There is also a $4 \times 4$ version, with the extra row $(0, 0, 0, 1)$ so the output is homogeneous too:

$$
X_{cam} = \begin{bmatrix} R & -R\tilde{C} \\ 0 & 1 \end{bmatrix} \begin{bmatrix} \tilde{X} \\ 1 \end{bmatrix}
$$

> [!warn] t is not the camera position
> $t = -R\tilde{C}$ is the **world origin seen from the camera**, not where the camera is. To get the camera position use $\tilde{C} = -R^{\top}t$ (since $R^{-1} = R^{\top}$).

# Projection matrix P = K[R | t]

Both pieces are now on the table. $[R \mid t]$ takes a point from the world to camera coordinates, and $K$ takes camera coordinates to pixels. Doing two steps for every point is tedious. Both are matrix products, so multiply them together once and reuse the result:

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

The last column $1600 = 320 \cdot 5$, $1200 = 240 \cdot 5$ is $K t$. Null space check: $P\,(0, 0, -5, 1)^{\top}$ $= (-1600 + 1600,$ $-1200 + 1200,$ $-5 + 5)$ $= (0, 0, 0)$. Correct.

> [!ex] A rotated camera
> The camera is at the origin, rotated $90°$ about $Y$ so it looks along world $+X$: $R = \begin{bmatrix} 0 & 0 & -1 \\ 0 & 1 & 0 \\ 1 & 0 & 0 \end{bmatrix}$, $t = 0$. The world point $(10, 1, 2)$ has camera coordinates $R\tilde{X} = (-2, 1, 10)$: 10 units ahead, 2 to the left. With the $K$ above: $u = 800 \cdot (-0.2) + 320 = 160$, $v = 800 \cdot 0.1 + 240 = 320$.

# Camera calibration

Every example above handed us $K$, $R$, $t$. For a real camera, where do those numbers come from? Nobody opens the camera to measure $f$ with a ruler. We let the camera tell us: it photographs an object whose dimensions we know exactly.

Calibration is the inverse problem: we **know** many 3D points $X_i$ (on a target with measured dimensions) and their pixels $(u_i, v_i)$ in the image, and we **want** $P$, then $K$, $R$, $t$ from $P$.

The target is usually a checkerboard, or two checkerboards joined at a right angle to form a 3D corner. Checker corners are easy to locate precisely in the image and their real coordinates are known. The world frame is placed at a corner of the target.

![Calibration rig: two checkerboards at a right angle. Each checker corner has a known 3D position (X, Y, Z) and a measured pixel (u, v), giving 2 equations.](figures/cv11-rig-en.svg)

We use Hartley and Zisserman's notation. The projection matrix $P$ has size $3 \times 4$, with entry $p_{ij}$ in row $i$, column $j$. Its first three columns form a $3 \times 3$ block called $M$. We need all four columns to project a point. Later we will use $M$ on its own to recover $K$ and $R$.

## Each point gives 2 equations

We know $X_i$ and its pixel $(u_i, v_i)$, and we do not know the 12 numbers of $P$. How much does each point and pixel pair tell us about $P$? Write the projection out and it shows.

Call the rows of $P$ $p_1^{\top}, p_2^{\top}, p_3^{\top}$ (4 numbers each). The projection is:

$$
u_i = \frac{p_1^{\top} X_i}{p_3^{\top} X_i}, \qquad v_i = \frac{p_2^{\top} X_i}{p_3^{\top} X_i}
$$

Both fractions have the same denominator, the product of the third row and $X_i$. Cross-multiply and bring the terms to one side. From the first row's result subtract $u_i$ times the third row's result. From the second row's result subtract $v_i$ times the third row's result. Since $X_i$, $u_i$ and $v_i$ are known, both equations are **linear** in the 12 entries of $P$.

$$
p_1^{\top} X_i - u_i\, p_3^{\top} X_i = 0, \qquad p_2^{\top} X_i - v_i\, p_3^{\top} X_i = 0
$$

A quick check with the full worked example above, where we already know $P$. There the three rows times the point gave $4000$, $2800$, $10$ and the pixel was $(400, 280)$. Substitute: $4000 - 400 \cdot 10 = 0$ and $2800 - 280 \cdot 10 = 0$. Correct.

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

11 degrees of freedom, 2 equations per point, so at least $\lceil 11/2 \rceil = 6$ points. Count it: 5 points give 10 equations, one short. 6 points give 12, one to spare. In practice tens to hundreds of points are used to average out noise.

> [!warn] The points must not all lie on one plane
> For the DLT above, if all $X_i$ are coplanar then $A$ is degenerate and there are infinitely many solutions. That is why the classic target is **two** checkerboard planes at a right angle. To use **one** flat checkerboard you need several photos from different angles (Zhang's method, used by OpenCV).

## Solving Ap = 0

Stacking $n$ points gives $2n$ equations with zeros on the right. One solution always works and is useless: $p = 0$. Also, if $p$ is a solution then so is $2p$, because $P$ is only defined up to scale. So the scale must be pinned down before solving. There are two ways to pin it, and both lead to the least squares of lesson 0.1:

1. **Fix the last entry**. If $p_{34}$ is nonzero, divide all of $P$ by that entry to get $p_{34} = 1$. This preserves every pixel and leaves 11 unknowns. The last column of $A$ now multiplies 1. Moving that column to the right changes the sign of each entry. This gives $A' p' = b$ with $A'$ of size $2n \times 11$. The first row ends in $-150$, so $(1, 2, 3, 1,$ $0, 0, 0, 0,$ $-150, -300, -450)$ times $p'$ equals $150$. The second row ends in $-200$, so its right-hand side is $200$. When the columns of $A'$ are independent, the least squares solution is $p' = (A'^{\top}A')^{-1}A'^{\top}b$.
2. **Fix the length of the vector**. Find $p$ with $\|p\| = 1$ that makes $\|Ap\|$ smallest. The answer is the **eigenvector of $A^{\top}A$ with the smallest eigenvalue** (equivalently the last right singular vector in the SVD of $A$). This avoids dividing by $p_{34}$, so it also works when $p_{34}$ is zero or close to 0.

## Splitting P into K, R, t

Solving gives 12 numbers. But what we want to know is the focal length, where the camera stands and which way it faces. Those answers are mixed together inside $P$ and have to be pulled apart.

The first three columns of $P$ are $M = KR$, the last column is $p_4 = Kt$.

- $K$ is upper triangular and $R$ is a rotation, so **RQ decomposition** of $M$ gives exactly $K$ and $R$.
- Camera centre: $\tilde{C} = -M^{-1}p_4$.
- Then $t = -R\tilde{C}$.

> [!tip] Hand formulas when there is no skew (after Forsyth and Ponce)
> Assume the pixel axes are perpendicular. Then $\theta = 90°$ and $s = 0$. Let $a_1, a_2, a_3$ be the rows of the left $3 \times 3$ block of the matrix **you just solved for** (with $p_{34} = 1$) and $b$ its last column. This matrix differs from the true $K[R \mid t]$ by a factor $\rho$: row $i$ of $KR$ is $\rho\,a_i$, and $Kt = \rho b$. The last row of $KR$ is $r_3$, of length exactly 1, so $\rho = \pm 1/\|a_3\|$. Then:
>
> $x_0 = \rho^2 (a_1 \cdot a_3)$, $y_0 = \rho^2 (a_2 \cdot a_3)$
>
> $\alpha_x = \rho^2 \|a_1 \times a_3\|$, $\alpha_y = \rho^2 \|a_2 \times a_3\|$
>
> $r_3 = \rho\, a_3$, $r_1 = \frac{a_2 \times a_3}{\|a_2 \times a_3\|}$, $r_2 = r_3 \times r_1$
>
> $t = \rho K^{-1} b$. Pick the sign of $\rho$ so that $t_z > 0$, that is, the target is in front of the camera.

Why this works: when $s = 0$ the three rows of $KR$ are $\alpha_x r_1 + x_0 r_3$, $\alpha_y r_2 + y_0 r_3$ and $r_3$. The rows $r_i$ of a rotation matrix are perpendicular to each other and have length 1. So the dot product of row 1 with row 3 leaves only $x_0$, and their cross product has length $\alpha_x$. Repeating the calculation with rows 2 and 3 gives $y_0$ and $\alpha_y$. Each recovered row carries a factor of $\rho$, so both the dot product and the cross product of two rows carry a factor of $\rho^2$.

Check with the $P$ of the full worked example above. Divide all of $P$ by $p_{34} = 5$ to get what the first way above returns: $a_1 = (160, 0, 64)$, $a_2 = (0, 160, 48)$, $a_3 = (0, 0, 0.2)$. So $\rho = 1/0.2 = 5$, $\rho^2 = 25$. $x_0 = 25 \cdot (64 \cdot 0.2) = 320$, $y_0 = 25 \cdot (48 \cdot 0.2) = 240$. $a_1 \times a_3 = (0, -32, 0)$, so $\alpha_x = 25 \cdot 32 = 800$. Likewise $a_2 \times a_3 = (32, 0, 0)$, so $\alpha_y = 800$. We recover the original $K$. The last column is $b = (320, 240, 1)$, so $K^{-1}b = (0, 0, 1)$ and $t = 5 \cdot (0, 0, 1) = (0, 0, 5)$, the original $t$ as well. Without the factor $\rho$ we would read $(0, 0, 1)$ as $t$. Dividing all of $P$ by 5 leaves the pixels unchanged because projection ends with a division by the last coordinate. Recovering $t$ has no such final division.

## Refinement

The linear solution is only a starting point. The last step is nonlinear optimisation (Levenberg-Marquardt) that reduces the **reprojection error**: the sum of squared distances between measured pixels and pixels re-projected through $P$, while also estimating the distortion coefficients $k_1, k_2$. A good calibration usually has a reprojection error under 0.5 pixel.

> [!tip] How it is done in practice
> Print a checkerboard, take 10 to 20 photos from different angles, call `cv2.findChessboardCorners` then `cv2.calibrateCamera` in OpenCV (or Bouguet's Camera Calibration Toolbox in MATLAB). You get $K$, the distortion coefficients, and $R$, $t$ for each photo.

# A full worked problem

> [!ex] Problem
> A camera has $K = \begin{bmatrix} 100 & 0 & 50 \\ 0 & 100 & 50 \\ 0 & 0 & 1 \end{bmatrix}$, no rotation, camera centre at $\tilde{C} = (2, 0, 0)$ in the world frame.
> (a) Find $t$ and $P$. (b) Project the point $(3, 1, 4)$. (c) Show that $P$ maps $\tilde{C}$ to the zero vector. (d) How many degrees of freedom does $P$ have?

## Solution

(a) $t = -R\tilde{C} = (-2, 0, 0)$.

$$
P = K[I \mid t] = \begin{bmatrix} 100 & 0 & 50 & -200 \\ 0 & 100 & 50 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
$$

(b) $P\,(3, 1, 4, 1)^{\top}$ $= (300 + 200 - 200,$ $100 + 200,\; 4)$ $= (300, 300, 4)$. Divide by 4: $(u, v) = (75, 75)$.

Step-by-step check: camera coordinates $= (3 - 2, 1, 4) = (1, 1, 4)$, $u = 100 \cdot \frac{1}{4} + 50 = 75$. Same.

(c) $P\,(2, 0, 0, 1)^{\top} = (200 - 200, \; 0, \; 0) = (0, 0, 0)$.

(d) 11: 5 intrinsic, 3 rotation, 3 translation. With square pixels and zero skew as in this problem, $K$ has only 3 independent intrinsic parameters. That leaves 9 degrees of freedom in total.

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
| The eye | The retina is the film. Rods sense light, cones sense colour |
| Thin lens equation | $\frac{1}{f} = \frac{1}{z_o} + \frac{1}{z_i}$ |
| Depth of field | Wider with a small aperture (large f-number) |
| Perspective | $x = fX/Z$, $y = fY/Z$, divide by depth |
| Vanishing point | Where parallel world lines meet in the image |
| Orthographic | $x = X$, $y = Y$, parallel rays (parallel projection), linear |
| Weak perspective | $x = (f/Z_0) X$, object depth small compared with distance |
| Homogeneous | Multiply first, then divide by the last number |
| $K$ | $\alpha_x, \alpha_y, s, x_0, y_0$: 5 intrinsics. $\alpha_x = f m_x$, $x_0 = m_x p_x$ |
| Extrinsics | $\tilde{X}_{cam} = R(\tilde{X} - \tilde{C})$, $t = -R\tilde{C}$ |
| $P$ | $K[R \mid t]$, $3 \times 4$, 11 degrees of freedom, $PC = 0$ |
| Radial distortion | Barrel ($k_1 < 0$), pincushion ($k_1 > 0$), not in $K$ |
| DLT | 2 equations per point, at least 6 points, not coplanar |
| Solving | $p_{34} = 1$ then least squares, or smallest eigenvector of $A^{\top}A$ |
| Splitting $P$ | RQ decomposition of $M = KR$, $\tilde{C} = -M^{-1}p_4$ |
| Reprojection error | Distance between measured and re-projected pixels, minimised at the end |

# Going deeper: field of view and vanishing points

The matrix $K$ of our camera gives us the focal length and the position of the principal point. Together with the image width, these tell us how wide a view fits in the frame. If we also know the direction of a pair of parallel lines, we can predict where they meet in the image.

## Focal length and field of view

Stand still and switch your phone to its wide camera: you see the whole room. Switch to the telephoto camera and only the window is left. The two sensors are about the same size. What differs is $f$.

Look at the similar triangles figure again. Let $W$ be the image width. The right edge of the image is $W/2$ from the principal point, and the image plane is $f$ from the camera centre. The ray to the image edge leaves the optical axis at an angle whose $\tan$ is $\frac{W/2}{f}$. The horizontal **field of view** (FOV) is twice that angle:

$$
\text{FOV} = 2\tan^{-1}\frac{W}{2f}
$$

$W$ and $f$ only need the same unit, both mm or both pixels.

![Same image width W = 640: the larger the focal length f, the narrower the field of view, like zooming in.](figures/cv11-fov-en.svg)

Our camera has $W = 640$ pixels. Try three values of $f$. The table shows both the half-angle and the full FOV to one decimal place. To compute the FOV, double the half-angle before rounding.

| $f$ (pixels) | $W / 2f$ | FOV | Kind of lens |
|---|---|---|---|
| 400 | 0.8 | $2 \cdot 38.7° = 77.3°$ | Wide angle |
| 800 | 0.4 | $2 \cdot 21.8° = 43.6°$ | Normal |
| 1600 | 0.2 | $2 \cdot 11.3° = 22.6°$ | Telephoto |

A small $f$ sees wide and makes everything small. A large $f$ sees narrow and makes things big, which is what zoom is. It agrees with $x = fX/Z$: double $f$ and every object's image doubles.

The formula also runs backwards. Without calibration but knowing the FOV (manufacturers often state it) you can guess $K$. For example an image 1920 pixels wide with a $60°$ FOV: $f = \frac{960}{\tan 30°} \approx 1663$ pixels, and take the principal point at the image centre for now.

## Vanishing points: computed, not just seen

In the perspective section we said the two rails converge at the horizon. To exactly which pixel?

Take the familiar camera ($\alpha = 800$, principal point $(320, 240)$) looking straight along the track. The rails are at $X = -1$ and $X = +1$, 1 unit below the camera ($Y = 1$, the $Y$ axis points down), and run on along $Z$. Project a few points of each rail with $u = 800X/Z + 320$, $v = 800Y/Z + 240$:

| $Z$ | Left rail | Right rail |
|---|---|---|
| 4 | $(120, 440)$ | $(520, 440)$ |
| 10 | $(240, 320)$ | $(400, 320)$ |
| 100 | $(312, 248)$ | $(328, 248)$ |
| 1000 | $(319.2, 240.8)$ | $(320.8, 240.8)$ |

Both rails head for $(320, 240)$. The reason is in the formula: as $Z$ grows, $800X/Z$ and $800Y/Z$ go to 0 and only the principal point is left. The rail position $X = \pm 1$ no longer matters.

![Two parallel rails going into the distance meet at the vanishing point (320, 240) on the horizon line.](figures/cv11-vanish-en.svg)

In general, take a line through the point $A$ with direction $d = (d_x, d_y, d_z)$. Points on the line are $A + \lambda d$. Project and let $\lambda$ grow:

$$
u = \alpha\,\frac{A_x + \lambda d_x}{A_z + \lambda d_z} + x_0
\;\longrightarrow\;
\alpha\,\frac{d_x}{d_z} + x_0
$$

$A$ disappears and only the direction $d$ is left. In homogeneous coordinates it is very short:

$$
v = K d
$$

> [!key] Vanishing point
> The vanishing point of the direction $d$ is $Kd$ (remember to divide by the last number). It depends only on the **direction**, not on where the line is. So all lines that are parallel in the world share one vanishing point.

Check: the rails have $d = (0, 0, 1)$, so $Kd = (320, 240, 1)$, which is $(320, 240)$. A road branching off $45°$ to the right has $d = (1, 0, 1)$: $Kd = (1120, 240, 1)$, the pixel $(1120, 240)$, outside the 640-wide frame (which is normal). Both directions lie in the ground plane and both vanishing points have $v = 240$. Every horizontal direction does. That line $v = 240$ is the **horizon**. A direction with $d_z = 0$, parallel to the image plane, makes the last number of $Kd$ zero: the vanishing point is at infinity and those lines stay parallel in the image.

**Finding a vanishing point in a real photo.** Pick two lines that are parallel in the world, click two pixels on each, and intersect them. In homogeneous coordinates both jobs are a cross product:

- The line through two points: $l = p_1 \times p_2$.
- The intersection of two lines: $v = l_1 \times l_2$.

A reminder of the cross product formula:

$$
a \times b = (a_2b_3 - a_3b_2,\; a_3b_1 - a_1b_3,\; a_1b_2 - a_2b_1)
$$

Take the four pixels in the first two rows of the table.

- Left rail: $(120, 440, 1) \times (240, 320, 1) = (120, 120, -67200)$. Divide by 120 to get $(1, 1, -560)$, the line $u + v - 560 = 0$.
- Right rail: $(520, 440, 1) \times (400, 320, 1) = (120, -120, -9600)$. Divide by 120 to get $(1, -1, -80)$, the line $u - v - 80 = 0$.
- Intersection: $(1, 1, -560) \times (1, -1, -80) = (-640, -480, -2)$. Divide by $-2$ to get $(320, 240)$.

That is the point the table is heading for, from just four pixels.

**What it is good for.** A vanishing point carries information about $K$, so a camera can be calibrated from a single photo of a building or a corridor. Take two directions that are **perpendicular** in the world, with vanishing points $v_1$, $v_2$. With square pixels, no skew and the principal point $c$ assumed at the image centre:

$$
(v_1 - c) \cdot (v_2 - c) = -f^2
$$

Try the directions $(1, 0, 1)$ and $(-1, 0, 1)$, perpendicular because their dot product is 0. Their vanishing points are $(1120, 240)$ and $(-480, 240)$. Subtracting $c = (320, 240)$ gives $(800, 0)$ and $(-800, 0)$. The dot product is $-640000$, so $f = 800$. That is the camera's focal length. This is an application of **single view metrology**. From a single image, we used a known right angle in the scene to recover the focal length in pixels.

# Going deeper: calibration from one flat checkerboard (Zhang)

Print a checkerboard on paper and photograph it several times, tilting the sheet in a different direction each time. In every photo all the corners still lie on one plane. We know that DLT cannot recover a unique $P$ from one such image. What can each image tell us?

In Zhang's method (2000), we keep the lens, zoom and focus fixed so all the images share one $K$. Each tilt can change $R$ and $t$. The corners in each image give us conditions that $K$ must satisfy. Combining those conditions across images lets us solve for $K$. This is how OpenCV's `cv2.calibrateCamera` can work with a single flat checkerboard.

**Step 1: a plane turns $P$ into a smaller matrix.** Put the world frame on the board so that every checker corner has $Z = 0$. Then the third column of $[R \mid t]$ always multiplies 0 and drops out. Let $r_1, r_2, r_3$ be the three **columns** of $R$:

$$
x = K \begin{bmatrix} r_1 & r_2 & r_3 & t \end{bmatrix}
\begin{bmatrix} X \\ Y \\ 0 \\ 1 \end{bmatrix}
= K \begin{bmatrix} r_1 & r_2 & t \end{bmatrix}
\begin{bmatrix} X \\ Y \\ 1 \end{bmatrix}
$$

This $3 \times 3$ matrix is the **homography** $H = K[r_1 \;\; r_2 \;\; t]$. It has 9 numbers, minus 1 for scale, so 8 degrees of freedom. Find $H$ with the same DLT trick as in the lesson: each corner gives 2 equations, and at least 4 corners are needed.

**Step 2: count.** One photo gives 8 numbers. The unknowns are 5 for $K$ plus 6 for $R$, $t$, 11 in total. Not enough. This is exactly why one flat photo fails. But in another photo $K$ is still the same $K$, and only $R$, $t$ are new:

| Photos | Known ($8n$) | Unknown ($5 + 6n$) | Enough? |
|---|---|---|---|
| 1 | 8 | 11 | No |
| 2 | 16 | 17 | One short |
| 3 | 24 | 23 | Yes |

Each photo costs 6 new unknowns for 8 numbers, a profit of 2. $K$ needs 5, so at least 3 photos are required (2 if the skew is taken as 0). The photos must show the board at different tilts. Only sliding the board sideways adds nothing about $K$.

**Step 3: what those two conditions are.** Let $h_1, h_2$ be the first two columns of $H$. Since $h_1 = Kr_1$ and $h_2 = Kr_2$ (up to a scale), $r_1$ is proportional to $K^{-1}h_1$ and $r_2$ to $K^{-1}h_2$. And $r_1, r_2$ are two columns of a rotation matrix: perpendicular and of equal length. Written out:

$$
h_1^{\top}\,\omega\,h_2 = 0, \qquad h_1^{\top}\,\omega\,h_1 = h_2^{\top}\,\omega\,h_2,
\qquad \omega = K^{-\top}K^{-1}
$$

Both equations are **linear** in the entries of $\omega$. Collect them from 3 or more photos, solve for $\omega$ by least squares like $Ap = 0$ in the lesson, then split $\omega$ into $K$ (Cholesky decomposition). With $K$ known, each photo gives back $r_1$, $r_2$, $t$ from $K^{-1}H$, and $r_3 = r_1 \times r_2$.

**Step 4: refine.** As in the Refinement section: nonlinear optimisation of the reprojection error over all photos at once, together with the distortion coefficients.

Look back at the vanishing point formula for two perpendicular directions. Written in full it is $v_1^{\top}\,\omega\,v_2 = 0$, the same form as Zhang's first condition. That is no coincidence: $h_1$ and $h_2$ are the vanishing points of the two board edges, which are perpendicular.

# Further reading

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), section 2.1 (geometric primitives and cameras) and chapter 11.1 (calibration). Free on the author's site.
- Hartley and Zisserman, *Multiple View Geometry in Computer Vision*, chapter 6 (camera models) and chapter 7 (computing the camera matrix, DLT). The notation $P = K[R \mid t]$ and $\tilde{C}$ comes from here.
- Forsyth and Ponce, *Computer Vision: A Modern Approach*, chapter 1, the source of the intrinsic recovery formulas above.
- CMU 16-385 Computer Vision, *Camera models* and *Camera calibration*.
- Stanford CS231A, *Camera models* (1) and *Single view metrology* (2) on vanishing points and calibration from a single image.
- Torralba, Isola and Freeman, *Foundations of Computer Vision* (MIT Press, 2024), the textbook of MIT 6.8300, the chapters on imaging and camera models.
- Zhengyou Zhang, *A Flexible New Technique for Camera Calibration*, 2000: calibration from one flat checkerboard.
- The OpenCV tutorial *Camera Calibration*, to try it with a webcam.
