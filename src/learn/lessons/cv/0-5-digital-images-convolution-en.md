---
title: "CV 0.5: Digital images and convolution"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Learn how pixels, sampling, quantization, colour spaces, point operations and histogram equalization work, then compute convolution by hand with different kernels, padding and strides and compare it with the median filter."
lang: "en"
translation: "cv/0-5-digital-images-convolution"
twin: "yes"
---

In a photo of a cat, a bright pixel might lie on a white whisker or in a patch of white fur. Its brightness alone cannot tell us which. When a white whisker crosses a dark background, the pixels on either side are darker. In the middle of the white patch, the neighbours are bright too. We will see how a computer stores the photo as a grid of numbers and how **convolution** uses neighbouring pixels to blur an image, sharpen it or find changes in brightness.

> [!key] What you need
> All you need is the dot product from lesson 0.1. At **level A**, you should be able to compute pixel values and output sizes by hand. At **level B**, understand and remember what each filter does. At **level C**, read to get the general idea of how neural networks learn and share weights.

> [!tip] Roadmap
> We start with how an image records each pixel’s position, brightness and colour. We then change brightness one pixel at a time before looking at whole neighbourhoods to see how different filters treat the same bright dot. Finally, we compute two outputs by hand for an image with a bright vertical band.
>
> To try the interactive notebooks first, start with [Convolution on a row of pixels](/learn/cv/0-5-conv-1d/) and then open [Convolution on an image](/learn/cv/0-5-conv-2d/).

# What a digital image is

A real picture has brightness that varies continuously. To store it, we do two things:

1. **Sampling**: cut the picture into a grid of squares; each square is a **pixel** (picture element) holding one value.
2. **Quantization**: round that value to a finite number of levels. An 8-bit image has $2^8 = 256$ levels, from 0 (black) to 255 (white).

![Sampling and quantization](figures/cv05-sampling.svg)

Too coarse a grid loses detail (blocky images); too few levels show colour bands instead of smooth shading.

## Coordinates and channels

![Pixel coordinates and the three colour channels](figures/cv05-coords.svg)

- A grey image is an $H \times W$ matrix ($H$ rows, $W$ columns). Pixel $I[r, c]$ is at row $r$, column $c$. The origin is at the **top-left**, $x$ goes right along columns, $y$ goes **down** along rows (which is why the image $y$ axis in lesson 0.2 points down).
- A colour image has three **channels** R, G, B, so it is an $H \times W \times 3$ block. Deep learning calls it a **tensor**.
- Size: a $640 \times 480$ 8-bit colour image needs $640 \cdot 480 \cdot 3 = 921{,}600$ bytes, almost 1 MB.

> [!warn] Row first, column second
> $I[r, c]$ is row first, column second, but a point $(x, y)$ is column first, row second. Mixing the two is the most common mistake by hand and in code (OpenCV and NumPy index `[row, col]`).

## Colour spaces

| Space | Meaning | Used when |
|---|---|---|
| RGB | Amounts of red, green, blue | Storing and displaying images |
| Grayscale | One number for brightness | Finding edges, corners, features |
| HSV | **Hue** (which colour, an angle 0 to 360°), **Saturation** (vivid or pale), **Value** (bright or dark) | Colour histograms, separating colour with less effect from lighting |

Converting to grey is not a plain average, because the eye is most sensitive to green: $Y = 0.299R + 0.587G + 0.114B$.

> [!ex] One pixel by hand
> Pixel $(R, G, B) = (200, 100, 50)$.
>
> Grayscale: $0.299 \cdot 200 + 0.587 \cdot 100 + 0.114 \cdot 50 = 59.8 + 58.7 + 5.7 = 124.2 \approx 124$.
>
> HSV: $\max = 200$, $\min = 50$. $V = 200/255 \approx 0.784$. $S = \frac{\max - \min}{\max} = \frac{150}{200} = 0.75$. Since the max is R: $H = 60° \cdot \frac{G - B}{\max - \min} = 60° \cdot \frac{50}{150} = 20°$, a reddish orange.

# Point operations

A **point operation** changes each pixel using only its own value, without looking at neighbours:

| Operation | Formula | Effect |
|---|---|---|
| Negative | $I' = 255 - I$ | Swaps dark and bright |
| Brightness, contrast | $I' = aI + b$ | $b$ brightens, $a > 1$ raises contrast |
| Contrast stretching | $I' = \frac{I - I_{\min}}{I_{\max} - I_{\min}} \cdot 255$ | Stretches $[I_{\min}, I_{\max}]$ to the full $[0, 255]$ |
| Thresholding | $I' = 255$ if $I > T$, else 0 | Gives a binary image |

For contrast stretching from $[50, 150]$, a pixel of value 100 lies halfway between the two endpoints. Its new value is halfway across the new range too, at $\frac{100 - 50}{100} \cdot 255 = 127.5$.

## Histogram equalization

A **histogram** counts the pixels at each brightness level. In a dark image, many pixels have low values, so the histogram is concentrated on the left. Divide each count by the total number of pixels to get the fraction at each level (the PMF). Add those fractions up to and including level $I$ to get the **cumulative distribution function** (CDF) at $I$. **Histogram equalization** uses this cumulative fraction to choose a new brightness level for each pixel.

$$
I' = \operatorname{round}\big((L - 1) \cdot \text{CDF}(I)\big)
$$

Here $L$ is the number of grey levels. Take the 4-level image from lesson 0.3 with histogram $2, 6, 6, 2$ over 16 pixels.

| Old level | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| PMF | 0.125 | 0.375 | 0.375 | 0.125 |
| CDF | 0.125 | 0.5 | 0.875 | 1 |
| $3 \cdot \text{CDF}$ | 0.375 | 1.5 | 2.625 | 3 |
| New level | 0 | 2 | 3 | 3 |

Read down the column for level 1. The first two PMF entries add up to 0.5. Multiplying by 3 and rounding gives level 2. Both middle levels move up one step (1 becomes 2, 2 becomes 3), so they remain one step apart. The gap between the two lowest levels widens, while the original levels 2 and 3 both map to 3. With a finite set of levels, the resulting histogram need not be uniform.

# Convolution

To tell whether a pixel is brighter than its surroundings, we need to compare it with its neighbours. Blurring uses the same neighbours but averages their values. We can express both operations as a **dot product** by choosing a different set of weights for each one.

Arrange the weights in a small grid called a **kernel** (also called a **filter** or **mask**), usually $3 \times 3$. Centre the kernel on row $i$, column $j$ of image $I$. Each kernel cell has a row offset $u$ and a column offset $v$ from the centre. Multiply each weight $K(u,v)$ by the pixel value directly beneath it and add the products to get $G(i,j)$. Move the kernel to the next position and repeat across the image.

$$
G(i, j) = \sum_{u=-1}^{1}\sum_{v=-1}^{1} K(u, v)\, I(i + u, j + v)
$$

The formula above, with the kernel used as it is, is strictly called **correlation**. Mathematical **convolution** first turns the kernel by 180°:

$$
G(i, j) = \sum_{u}\sum_{v} K(u, v)\, I(i - u, j - v)
$$

![Correlation and convolution](figures/cv05-flip.svg)

> [!key] When rotating the kernel changes the result
> Rotate a box, Gaussian or Laplacian kernel by 180° and every weight stays the same. Correlation and convolution therefore agree. For $[-1, 0, 1]$, rotation swaps the two end weights. Correlation subtracts the left pixel from the right, while convolution subtracts the right from the left, reversing the sign. For other kernels, check where each weight ends up after rotation.

The interactive figure computes correlation. Choose **Edge x** and drag the gold window from the left edge of the bright square to the right. Watch the sign of the sum at each edge. Keep the window in place and switch to **Box** to see how each product changes.

![Move a kernel across an image](figures/conv.fig)

## By hand on a single bright dot

A 5 × 5 image of 10s with an 80 in the middle.

**Box filter** ($\frac{1}{9}$ in every cell) at the centre: $\frac{8 \cdot 10 + 80}{9} = \frac{160}{9} \approx 17.8$. The bright dot is spread out.

**Gaussian** $\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}$:

- At the centre: $\frac{4 \cdot 80 + 4 \cdot 2 \cdot 10 + 4 \cdot 1 \cdot 10}{16} = \frac{440}{16} = 27.5$.
- At the pixel just above the centre: the 80 falls under a weight of 2, the rest are 10: $\frac{2 \cdot 80 + 14 \cdot 10}{16} = \frac{300}{16} = 18.75$.

The Gaussian keeps the centre brighter than the box and blurs more smoothly, because near cells weigh more than far ones.

**Laplacian** $\begin{bmatrix} 0 & 1 & 0 \\ 1 & -4 & 1 \\ 0 & 1 & 0 \end{bmatrix}$:

- At the centre: $4 \cdot 10 - 4 \cdot 80 = -280$.
- At the pixel just above the centre: $10 + 80 + 10 + 10 - 4 \cdot 10 = 70$.

A large negative value surrounded by a positive ring: the Laplacian reacts strongly where brightness changes abruptly, just like the second derivative in lesson 0.2.

## The image border: padding

At pixels near the edge, the kernel sticks out of the image. Three ways to handle it:

- **Zero padding**: treat everything outside as 0. Simple and very common, but darkens the border when blurring.
- **Replicate**: repeat the edge pixel.
- **Reflect**: mirror the image across the edge.

![Padding and output size](figures/cv05-padding.svg)

Start with an image of width $W$ and add $P$ pixels of padding on each side. Place a kernel of width $F$ at the left edge. The remaining width tells us how far the kernel can move to the right. Each step covers $S$ pixels, the **stride**. Count the complete steps and add one for the starting position. When the distance is divisible by $S$, the following formula gives the output width.

$$
W_{\text{out}} = \frac{W - F + 2P}{S} + 1
$$

If the division leaves a remainder, discard it before adding 1. For an image of width 5 and a kernel of width 3 at stride 1, the output width is 3 without padding and 5 with padding 1 (preserving the size, called **same**). Keeping padding 1 and increasing the stride to 2 gives width 3.

## The usual filters

| Filter | Kernel | Effect |
|---|---|---|
| Box (mean) | $\frac{1}{9}$ in every cell | Blurs and reduces noise, but leaves square artefacts |
| Gaussian | $\frac{1}{16}[1, 2, 1]^T[1, 2, 1]$ | Smooth blur, removes noise before differentiating |
| Difference | $[-1, 0, 1]$ (lesson 0.2) | Change of brightness along $x$ |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$ | Second derivative, sensitive to edges and noise |
| Sharpen | $[0, -1, 0; -1, 5, -1; 0, -1, 0]$ | The image minus its Laplacian: sharpens |

Box, Gaussian, Laplacian and sharpen all have cells summing to 1 or 0. A sum of 1 keeps flat areas at the same brightness; a sum of 0 (difference, Laplacian) turns flat areas to 0, so only changes have a value.

## The median filter

The **median filter** also uses a window. In a $3 \times 3$ window, sort the 9 values from smallest to largest and take the middle value, the **median**. This operation is not a convolution because it does not compute a fixed weighted sum. It is particularly useful for **salt-and-pepper noise**, where isolated pixels turn completely white or black.

> [!ex] Median versus mean
> A $3 \times 3$ patch: $10, 12, 11, 255, 10, 13, 12, 0, 11$ (one white pixel 255 and one black pixel 0).
>
> Sorted: $0, 10, 10, 11, \mathbf{11}, 12, 12, 13, 255$. Median $= 11$.
>
> Mean $= 334/9 \approx 37.1$: dragged far off by the 255. The median ignores both noisy pixels and keeps edges sharp.

## Properties of convolution

- **Linear**: $K * (aI_1 + bI_2) = a(K * I_1) + b(K * I_2)$.
- **Shift-invariant**: shift the image and the result shifts with it; the kernel works the same everywhere.
- **Associative**: $K_2 * (K_1 * I) = (K_2 * K_1) * I$. Blurring twice with a Gaussian of $\sigma$ equals blurring once with a Gaussian of $\sigma\sqrt{2}$.
- **Separable**: a $K \times K$ kernel that is a column times a row (like the Gaussian) can be applied as two 1D passes, costing $2K$ multiplications per pixel instead of $K^2$. For $K = 7$: 14 instead of 49.

In a **convolutional layer**, a neural network learns the kernel weights from data. Many libraries call the operation convolution even though they compute correlation. When training from scratch, the network can learn either arrangement of weights. When reusing a learned kernel, we need to know which way to orient it.

Using the same weights at every position is called **weight sharing**. For each output channel, a filter has $F \times F$ weights per input channel and one bias shared across positions. To count the layer’s parameters, multiply the number of cells in a 2D kernel by the number of input channels $C_{\text{in}}$ and output channels $C_{\text{out}}$, then add one bias per output channel.

# A full worked problem

> [!ex] Problem
> A $4 \times 4$ image has a bright vertical band in the middle. Kernel $D$ subtracts the sum of the left column of each patch from the sum of the right column.
> $$
> I = \begin{bmatrix} 1 & 8 & 8 & 1 \\ 2 & 9 & 8 & 1 \\ 1 & 8 & 9 & 2 \\ 1 & 7 & 8 & 1 \end{bmatrix}, \qquad D = \begin{bmatrix} -1 & 0 & 1 \\ -1 & 0 & 1 \\ -1 & 0 & 1 \end{bmatrix}
> $$
> (a) Apply $D$ (correlation, stride 1, no padding). What is the output size? Compute every value and explain the signs. (b) Apply the $3 \times 3$ box filter, also without padding. (c) What padding keeps the output at $4 \times 4$?

## Solution

1. **Size**: $\frac{4 - 3 + 0}{1} + 1 = 2$, output $2 \times 2$.
2. **Position (0, 0)**, first three rows and columns: right column $8 + 8 + 9 = 25$, left column $1 + 2 + 1 = 4$, result $25 - 4 = 21$.
3. **Position (0, 1)**: right column $1 + 1 + 2 = 4$, left column $8 + 9 + 8 = 25$, result $-21$.
4. **Position (1, 0)**: $(8 + 9 + 8) - (2 + 1 + 1) = 25 - 4 = 21$.
5. **Position (1, 1)**: $(1 + 2 + 1) - (9 + 8 + 7) = 4 - 24 = -20$.
6. Output of $D$: $\begin{bmatrix} 21 & -21 \\ 21 & -20 \end{bmatrix}$. The left column is positive because it goes from dark to bright (the left border of the band), the right column negative because it goes from bright to dark (the right border).
7. **Box** (b): $(0, 0)$: $54/9 = 6$; $(0, 1)$: $54/9 = 6$; $(1, 0)$: $53/9 \approx 5.89$; $(1, 1)$: $53/9 \approx 5.89$. The band is spread out evenly and its borders vanish.
8. **Padding** (c): we need $\frac{4 - 3 + 2P}{1} + 1 = 4$, so $P = 1$.

On the same image the averaging kernel wipes out detail while the difference kernel makes detail (changes in brightness) stand out. The notebook page [Convolution on an image](/learn/cv/0-5-conv-2d/) lets you drag both kinds of kernel.

> [!warn] Common mistakes
> - Part (a) uses correlation, so keep $D$ in its original orientation. Rotating it reverses all four signs.
> - In part (b), each output cell averages the 9 pixels in its window. Even though the output has only four cells, divide each sum by 9.
> - Padding 1 adds one row at the top and one at the bottom, plus one column on each side.

# Five self-check questions

Work on paper before opening the solutions. If you got 4 out of 5 right, explain each step of the remaining solution and try that question again.

1. Convert the RGB pixel $(100, 150, 200)$ to grayscale with $Y = 0.299R + 0.587G + 0.114B$. How many bytes does an uncompressed $1920 \times 1080$ 8-bit RGB image take?
2. Apply the 3 × 3 Gaussian kernel $\frac{1}{16}[1, 2, 1; 2, 4, 2; 1, 2, 1]$ and the 3 × 3 box filter to the centre of the patch with rows $(10, 20, 30)$, $(20, 40, 20)$, $(30, 20, 10)$.
3. A 3 × 3 patch has values $5, 7, 6, 255, 6, 5, 7, 6, 0$. Compute the mean and the median. Which filter is better for salt-and-pepper noise, and why?
4. A $7 \times 7$ image is filtered with a $3 \times 3$ kernel, stride 2. What is the output size with padding 1? With padding 0?
5. Filtering with the row kernel $\frac{1}{4}[1, 2, 1]$ and then with the same kernel as a column is the same as one $3 \times 3$ kernel. Write that kernel. How many multiplications per pixel does each way cost?

> [!sol] Question 1
> $Y = 0.299 \cdot 100 + 0.587 \cdot 150 + 0.114 \cdot 200 = 29.9 + 88.05 + 22.8 = 140.75 \approx 141$.
>
> $1920 \cdot 1080 \cdot 3 = 6{,}220{,}800$ bytes, about 6.2 MB.

> [!sol] Question 2
> Gaussian: corners $(10 + 30 + 30 + 10) \cdot 1 = 80$, edges $(20 + 20 + 20 + 20) \cdot 2 = 160$, centre $40 \cdot 4 = 160$. Total $400/16 = 25$.
>
> Box: $(10 + 20 + 30 + 20 + 40 + 20 + 30 + 20 + 10)/9 = 200/9 \approx 22.2$.

> [!sol] Question 3
> Mean $= 297/9 = 33$. Sorted $0, 5, 5, 6, 6, 6, 7, 7, 255$, median $= 6$.
>
> The median is better: the noisy 0 and 255 sit at the two ends of the sorted list and do not affect the middle value, while the mean is dragged off by the 255.

> [!sol] Question 4
> Padding 1: $\frac{7 - 3 + 2}{2} + 1 = 4$, output $4 \times 4$.
>
> Padding 0: $\frac{7 - 3}{2} + 1 = 3$, output $3 \times 3$.

> [!sol] Question 5
> The kernel is the column times the row: $\frac{1}{16}\begin{bmatrix} 1 & 2 & 1 \\ 2 & 4 & 2 \\ 1 & 2 & 1 \end{bmatrix}$, the 3 × 3 Gaussian.
>
> Two 1D passes cost $3 + 3 = 6$ multiplications per pixel, one 3 × 3 kernel costs 9.

If you miss one, reread the matching part: question 1 Coordinates and Colour spaces, 2 By hand on a single bright dot, 3 The median filter, 4 The image border: padding, 5 Properties of convolution.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| Sampling, quantization | Cut into a pixel grid; round to $2^b$ levels (8-bit: 0 to 255) |
| Image coordinates | Origin top-left, $I[r, c]$ row first, $y$ goes down |
| Colour image | An $H \times W \times 3$ tensor |
| Grayscale | $0.299R + 0.587G + 0.114B$ |
| HSV | Hue (colour angle), Saturation, Value |
| Histogram equalization | $I' = \operatorname{round}((L - 1)\,\text{CDF}(I))$ |
| Correlation | Keep the kernel in its original orientation at each position, multiply corresponding entries and sum |
| Convolution | Rotate the kernel 180° before computing correlation. The results agree for kernels with this symmetry |
| Output size | $\frac{W - F + 2P}{S} + 1$, dropping any remainder before adding 1 |
| Box, Gaussian | Blur; Gaussian $\frac{1}{16}[1,2,1;2,4,2;1,2,1]$ |
| Laplacian | $[0,1,0;1,-4,1;0,1,0]$, sums to 0 |
| Median filter | Take the middle value after sorting to suppress salt-and-pepper noise |
| Separable | $K^2 \to 2K$ multiplications per pixel |
| Conv layer params | $F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}$ |
| Weight sharing | Every position uses the same kernel |

# Further reading

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), chapter 3: point operators, linear filtering, the median filter and separable kernels.
- Rafael Gonzalez and Richard Woods, *Digital Image Processing* (4th ed., 2018), chapters 2 and 3: sampling, quantization, histogram equalization, spatial filtering.
- Vincent Dumoulin and Francesco Visin, *A guide to convolution arithmetic for deep learning* (2016): every padding and stride case drawn cell by cell.
- Simon Prince, *Understanding Deep Learning* (2023), chapter 10: convolutional networks.
