---
title: "CV 0.5: Digital images and convolution"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "Pixels, sampling, quantization, colour spaces, point operations, histogram equalization, then convolution: kernels, padding, stride, the usual filters, the median filter, and the convolution layer of a CNN, with hand-worked examples."
lang: "en"
translation: "2026-12-20-cv-0-5-digital-images-convolution"
twin: "yes"
---

A machine does not see "a cat", only a table of numbers. This lesson explains where that table comes from and the most important computation done on it: convolution. From Gaussian blur, Sobel and Canny to every layer of a CNN, it is all "put a small kernel on the image, multiply, add".

# Where this shows up in the exam

| Concept | Where the slides use it | Level |
|---|---|---|
| Pixels, coordinates, grey and colour images | Every lecture; Week 6 (colour histogram, colour moments per channel) | A |
| Colour spaces RGB, HSV, grayscale | Week 6 global features | B |
| Convolution, correlation, kernels | Week 2 (Gaussian, Sobel, LoG), Week 3 (Harris), Week 5 (HOG, SIFT) | A |
| Padding, stride, output size | Generic Features (CNN, AlexNet), Object Detection | A |
| Box, Gaussian, Laplacian, sharpen, median | Week 2 (smoothing before edge detection) | A |
| Convolution layers, parameter count, pooling | Generic Features (CNN, AlexNet), Object Detection (feature maps) | A |
| Separable kernels, receptive field | Week 2, Generic Features | B |

Level A means you must compute it by hand, B means understand it and remember the formula, C means skim.

# What a digital image is

A real picture has brightness that varies continuously. To store it, we do two things:

1. **Sampling**: cut the picture into a grid of squares; each square is a **pixel** (picture element) holding one value.
2. **Quantization**: round that value to a finite number of levels. An 8-bit image has $2^8 = 256$ levels, from 0 (black) to 255 (white).

![Sampling and quantization](figures/cv05-sampling.svg)

Too coarse a grid loses detail (blocky images); too few levels show colour bands instead of smooth shading.

## Coordinates and channels

![Pixel coordinates and the three colour channels](figures/cv05-coords.svg)

- A grey image is an $H \times W$ matrix ($H$ rows, $W$ columns). Pixel $I[r, c]$ is at row $r$, column $c$. The origin is at the **top-left**, $x$ goes right along columns, $y$ goes **down** along rows (which is why the $y$ axis of Sobel in lesson 0.2 points down).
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

Example of contrast stretching from $[50, 150]$: pixel 100 becomes $\frac{100 - 50}{100} \cdot 255 = 127.5$.

## Histogram equalization

A dark image has its histogram piled on the left. **Histogram equalization** spreads the histogram out by using the **cumulative distribution** (CDF) itself as the mapping:

$$
I' = \operatorname{round}\big((L - 1) \cdot \text{CDF}(I)\big)
$$

where $L$ is the number of grey levels. Take the 4-level image from lesson 0.3 again (histogram $2, 6, 6, 2$ over 16 pixels):

| Old level | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| PMF | 0.125 | 0.375 | 0.375 | 0.125 |
| CDF | 0.125 | 0.5 | 0.875 | 1 |
| $3 \cdot \text{CDF}$ | 0.375 | 1.5 | 2.625 | 3 |
| New level | 0 | 2 | 3 | 3 |

The two middle levels move apart (1 becomes 2, 2 becomes 3), so the contrast rises where most pixels are.

# Convolution

This is the most important operation of the whole course. Put a small **kernel** (also **filter** or **mask**), usually $3 \times 3$, on a patch of the image, multiply each cell with the cell under it, add everything up, and write the result at the centre pixel. Slide the kernel over every position.

$$
G(i, j) = \sum_{u=-1}^{1}\sum_{v=-1}^{1} K(u, v)\, I(i + u, j + v)
$$

The formula above, with the kernel used as it is, is strictly called **correlation**. Mathematical **convolution** first turns the kernel by 180°:

$$
G(i, j) = \sum_{u}\sum_{v} K(u, v)\, I(i - u, j - v)
$$

![Correlation and convolution](figures/cv05-flip.svg)

> [!key] When the flip matters
> For symmetric kernels (box, Gaussian, Laplacian) flipping changes nothing. For an asymmetric kernel like Sobel, convolution gives the opposite sign to correlation. CNN libraries actually compute correlation but still call it convolution; since the kernel is learned, the flip makes no difference.

Drag the gold window below and change the kernel to see each computation:

![Slide a kernel over an image](figures/conv.fig)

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

- **Zero padding**: treat everything outside as 0. Simple and common in CNNs, but darkens the border when blurring.
- **Replicate**: repeat the edge pixel.
- **Reflect**: mirror the image across the edge.

![Padding and output size](figures/cv05-padding.svg)

For an image of width $W$, kernel $F$, padding $P$ and **stride** $S$ (jumping $S$ pixels each step):

$$
W_{\text{out}} = \frac{W - F + 2P}{S} + 1
$$

Image 5, kernel 3: no padding gives 3, padding 1 gives 5 (same size, called **same**), padding 1 with stride 2 gives 3.

## The usual filters

| Filter | Kernel | Effect |
|---|---|---|
| Box (mean) | $\frac{1}{9}$ in every cell | Blurs and reduces noise, but leaves square artefacts |
| Gaussian | $\frac{1}{16}[1, 2, 1]^T[1, 2, 1]$ | Smooth blur; first step of Canny, LoG, SIFT |
| Sobel | Lesson 0.2 | Gradient along $x$, $y$ |
| Laplacian | $[0, 1, 0; 1, -4, 1; 0, 1, 0]$ | Second derivative, sensitive to edges and noise |
| Sharpen | $[0, -1, 0; -1, 5, -1; 0, -1, 0]$ | The image minus its Laplacian: sharpens |

Box, Gaussian, Laplacian and sharpen all have cells summing to 1 or 0. A sum of 1 keeps flat areas at the same brightness; a sum of 0 (Sobel, Laplacian) turns flat areas to 0, so only changes have a value.

## The median filter

The **median filter** is not a convolution: it takes the **median** of the 9 pixels instead of a weighted sum. It is ideal for **salt-and-pepper** noise (isolated white or black pixels).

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
- **Separable**: a $K \times K$ kernel that is a column times a row (like Gaussian, Sobel) can be applied as two 1D passes, costing $2K$ multiplications per pixel instead of $K^2$. For $K = 7$: 14 instead of 49.

# Convolution in a CNN

A **convolutional layer** is a set of learned kernels, each covering **all channels** of the input:

- Input $H \times W \times C_{\text{in}}$; each filter has size $F \times F \times C_{\text{in}}$ plus a bias.
- Each filter slides over the input and produces one 2D **feature map** (activation map).
- $C_{\text{out}}$ filters give an output of $H_{\text{out}} \times W_{\text{out}} \times C_{\text{out}}$.

$$
\text{Parameters} = F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}
$$

![The CONV1 layer of AlexNet](figures/cv05-layer.svg)

> [!ex] AlexNet CONV1
> Input $227 \times 227 \times 3$, 96 filters of $11 \times 11$, stride 4, padding 0.
>
> Output: $\frac{227 - 11}{4} + 1 = 55$, so $55 \times 55 \times 96$.
>
> Parameters: $11 \cdot 11 \cdot 3 \cdot 96 + 96 = 34{,}848 + 96 = 34{,}944$.
>
> A fully connected layer joining every input to every output would need $154{,}587 \cdot 290{,}400 \approx 4.5 \times 10^{10}$ weights. Convolution is millions of times cheaper thanks to two ideas: each output looks only at a small region (**local connectivity**) and every position uses the same kernel (**weight sharing**).

## Pooling

**Pooling** shrinks a feature map and has no parameters to learn. **Max pooling** $2 \times 2$ with stride 2 keeps the largest number in each $2 \times 2$ block:

![Max pooling](figures/cv05-pool.svg)

The result is $\begin{bmatrix} 6 & 5 \\ 3 & 7 \end{bmatrix}$. **Average pooling** takes the mean: $\begin{bmatrix} 3.5 & 2 \\ 1.5 & 3.5 \end{bmatrix}$. Pooling cuts the number of values by 4 and makes the network less sensitive to small shifts.

## Receptive field

The **receptive field** of a neuron is the region of the original image that affects it. Two stacked $3 \times 3$ layers see $5 \times 5$; three see $7 \times 7$. With $C$ channels in and out, three $3 \times 3$ layers cost $3 \cdot 9C^2 = 27C^2$ parameters, fewer than one $7 \times 7$ layer ($49C^2$), and add two extra ReLUs. That is why VGG and later networks use only $3 \times 3$ kernels.

# A full worked example

> [!ex] Problem
> A $4 \times 4$ input:
> $$
> I = \begin{bmatrix} 1 & 8 & 8 & 1 \\ 2 & 9 & 8 & 1 \\ 1 & 8 & 9 & 2 \\ 1 & 7 & 8 & 1 \end{bmatrix}
> $$
> A convolution layer has one filter, Sobel $x$ $\begin{bmatrix} -1 & 0 & 1 \\ -2 & 0 & 2 \\ -1 & 0 & 1 \end{bmatrix}$ (correlation, as in a CNN), bias $b = -2$, stride 1, no padding. It is followed by ReLU and $2 \times 2$ max pooling. Give the size and the values at each step, and the number of parameters of the layer.

## Solution

1. **Size**: $\frac{4 - 3 + 0}{1} + 1 = 2$, a $2 \times 2$ output.
2. **Position (0, 0)**, the first 3 rows and 3 columns. In each row take right column minus left column: $8 - 1 = 7$, $8 - 2 = 6$, $9 - 1 = 8$. The middle row counts twice: $7 + 2 \cdot 6 + 8 = 27$.
3. **Position (0, 1)**: $1 - 8 = -7$, $1 - 9 = -8$, $2 - 8 = -6$. Total $-7 - 16 - 6 = -29$.
4. **Position (1, 0)**: $8 - 2 = 6$, $9 - 1 = 8$, $8 - 1 = 7$. Total $6 + 16 + 7 = 29$.
5. **Position (1, 1)**: $1 - 9 = -8$, $2 - 8 = -6$, $1 - 7 = -6$. Total $-8 - 12 - 6 = -26$.
6. **Add the bias** $-2$: $\begin{bmatrix} 25 & -31 \\ 27 & -28 \end{bmatrix}$.
7. **ReLU**: $\begin{bmatrix} 25 & 0 \\ 27 & 0 \end{bmatrix}$.
8. **Max pooling** $2 \times 2$: $\max(25, 0, 27, 0) = 27$.
9. **Parameters**: $3 \cdot 3 \cdot 1 \cdot 1 + 1 = 10$.

The left column of the output is positive (dark to bright, the left edge of the bright band), the right column is negative (bright to dark) and ReLU removes it. One filter "sees" only one kind of edge; catching both directions takes another filter.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5 and the foundations are done.

1. Convert the RGB pixel $(100, 150, 200)$ to grayscale with $Y = 0.299R + 0.587G + 0.114B$. How many bytes does an uncompressed $1920 \times 1080$ 8-bit RGB image take?
2. Apply the 3 × 3 Gaussian kernel $\frac{1}{16}[1, 2, 1; 2, 4, 2; 1, 2, 1]$ and the 3 × 3 box filter to the centre of the patch with rows $(10, 20, 30)$, $(20, 40, 20)$, $(30, 20, 10)$.
3. A 3 × 3 patch has values $5, 7, 6, 255, 6, 5, 7, 6, 0$. Compute the mean and the median. Which filter is better for salt-and-pepper noise, and why?
4. A convolution layer takes a $32 \times 32 \times 3$ input and has 10 filters of size $5 \times 5$, stride 1, padding 2. Give the output size and the number of parameters (with biases).
5. Apply $2 \times 2$ max pooling with stride 2 to the $4 \times 4$ map with rows $(1, 0, 2, 3)$, $(4, 6, 6, 8)$, $(3, 1, 1, 0)$, $(1, 2, 2, 4)$. How many parameters does a pooling layer learn?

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
> $\frac{32 - 5 + 2 \cdot 2}{1} + 1 = 32$, output $32 \times 32 \times 10$.
>
> Parameters: $5 \cdot 5 \cdot 3 \cdot 10 + 10 = 760$.

> [!sol] Question 5
> The four $2 \times 2$ blocks: $\max(1, 0, 4, 6) = 6$, $\max(2, 3, 6, 8) = 8$, $\max(3, 1, 1, 2) = 3$, $\max(1, 0, 2, 4) = 4$. Result $\begin{bmatrix} 6 & 8 \\ 3 & 4 \end{bmatrix}$.
>
> Pooling has no parameters to learn.

If you miss one, reread the matching part: question 1 Coordinates and Colour spaces, 2 By hand on a single bright dot, 3 The median filter, 4 Convolution in a CNN, 5 Pooling.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| Sampling, quantization | Cut into a pixel grid; round to $2^b$ levels (8-bit: 0 to 255) |
| Image coordinates | Origin top-left, $I[r, c]$ row first, $y$ goes down |
| Colour image | An $H \times W \times 3$ tensor |
| Grayscale | $0.299R + 0.587G + 0.114B$ |
| HSV | Hue (colour angle), Saturation, Value |
| Histogram equalization | $I' = \operatorname{round}((L - 1)\,\text{CDF}(I))$ |
| Correlation | Slide the kernel as it is, multiply and add |
| Convolution | Turn the kernel 180°, then slide; equals correlation for a symmetric kernel |
| Output size | $\frac{W - F + 2P}{S} + 1$ |
| Box, Gaussian | Blur; Gaussian $\frac{1}{16}[1,2,1;2,4,2;1,2,1]$ |
| Laplacian | $[0,1,0;1,-4,1;0,1,0]$, sums to 0 |
| Median filter | The median, not a convolution; cures salt-and-pepper |
| Separable | $K^2 \to 2K$ multiplications per pixel |
| Conv layer parameters | $F \cdot F \cdot C_{\text{in}} \cdot C_{\text{out}} + C_{\text{out}}$ |
| Weight sharing | Every position uses the same kernel |
| Max pooling | Keep the largest number per block, no parameters |
| Receptive field | Two $3 \times 3$ layers see $5 \times 5$, three see $7 \times 7$ |

# Further reading

- Richard Szeliski, *Computer Vision: Algorithms and Applications* (2nd ed., 2022), chapter 3: point operators, linear filtering, the median filter and separable kernels.
- Rafael Gonzalez and Richard Woods, *Digital Image Processing* (4th ed., 2018), chapters 2 and 3: sampling, quantization, histogram equalization, spatial filtering.
- Stanford CS231n, the notes *Convolutional Neural Networks*: conv layers, pooling, the size and parameter formulas, with animations.
- Vincent Dumoulin and Francesco Visin, *A guide to convolution arithmetic for deep learning* (2016): every padding and stride case drawn cell by cell.
- Simon Prince, *Understanding Deep Learning* (2023), chapter 10: convolutional networks.
- Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton, *ImageNet Classification with Deep Convolutional Neural Networks* (NeurIPS 2012): the AlexNet paper.

That completes the foundations. From here on come the parts of the course, starting with cameras and calibration.
