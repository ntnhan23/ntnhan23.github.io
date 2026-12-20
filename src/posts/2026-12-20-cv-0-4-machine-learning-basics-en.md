---
title: "CV 0.4: Machine learning basics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "The perceptron, activation functions, multilayer networks and backpropagation, losses, overfitting, then how to score a classifier and a detector: precision, recall, IoU, NMS and AP, with hand-worked examples."
lang: "en"
translation: "2026-12-20-cv-0-4-machine-learning-basics"
twin: "yes"
---

The first half of a Computer Vision course uses features designed by people: Sobel, Harris, SIFT, HOG. The second half lets the machine learn features from data: CNNs, detectors, Transformers, GANs. This lesson is the bridge between the two: how a model learns, how it goes wrong, and how we score it.

# Where this shows up in the exam

| Concept | Where the slides use it | Level |
|---|---|---|
| Perceptron, linear classifier, weight update | Generic Features | A |
| Activation functions: sigmoid, tanh, ReLU | Generic Features | A |
| Multilayer networks, backpropagation with deltas | Generic Features (the 3-2-2 network example) | A |
| Losses: MSE, softmax, cross-entropy | Object Detection (softmax loss, L2 loss), Transformer | A |
| SGD, epoch, batch, learning rate | Generic Features (AlexNet), Object Detection | B |
| Overfitting, dropout, data augmentation | Generic Features (AlexNet uses dropout 0.5) | B |
| Precision, recall, F1 | Object Detection, Object Tracking | A |
| IoU, NMS | Object Detection (YOLO) | A |
| AP, mAP | Object Detection | B |

Level A means you must compute it by hand, B means understand it and remember the formula, C means skim.

# What machine learning is

Instead of writing rules ourselves ("two eyes and a nose make a face"), we show the machine many examples with answers and let it tune its parameters to match. Four parts are always there:

1. **Data**: pairs (input $x$, answer $t$). In vision, $x$ is an image or a feature vector, $t$ a class label or a box.
2. **Model**: a function $f(x; w)$ with parameters $w$ (weights). For example $w \cdot x + b$, or a whole CNN.
3. **Loss**: a number saying how wrong $f(x; w)$ is compared with $t$.
4. **Optimization**: change $w$ so the loss goes down, usually by gradient descent (lesson 0.2).

Words that come up often:

- **Supervised learning**: every example has an answer. **Classification** when the answer is a class (cat, dog), **regression** when it is a real number (a box coordinate).
- **Unsupervised learning**: no answers; the machine finds structure itself, such as clusters.
- **Train, validation, test**: split the data in three. Learn on the **train set**, choose hyperparameters (learning rate, number of layers) on the **validation set**, and report the final score only on the **test set**, never used before.

> [!warn] Do not touch the test set
> Tuning the model on test results and then reporting those results fools yourself: the number looks better than reality. The test set is used once, at the end.

# The perceptron and linear classifiers

The **perceptron** is the simplest neuron. It computes a weighted sum and compares it with 0:

$$
net = w \cdot x + b = w_1 x_1 + w_2 x_2 + \dots + b, \qquad o = \begin{cases} 1 & net > 0 \\ 0 & net \leq 0 \end{cases}
$$

The points where $w \cdot x + b = 0$ form a line (in 2D) or a **hyperplane** (in more dimensions), the **decision boundary**. $w$ is perpendicular to it and points towards class 1; $b$ shifts the line closer to or further from the origin. Since the boundary is always straight, the perceptron is a **linear classifier**.

## The update rule

For each example, if the guess is wrong, pull $w$ towards the right answer:

$$
w \leftarrow w + \eta\,(t - o)\,x, \qquad b \leftarrow b + \eta\,(t - o)
$$

$\eta$ is the **learning rate**. A correct guess gives $t - o = 0$ and changes nothing. Guessing 0 when the answer is 1 adds $x$ to $w$, so next time $w \cdot x$ is larger.

> [!key] Perceptron convergence
> If the two classes can be split by a straight line (**linearly separable**), the rule is guaranteed to stop after finitely many steps with a correct boundary. If they cannot, it loops forever.

Try it below. The classes use the labels $t = +1$ and $t = -1$, so the rule reads $w \leftarrow w + \eta\,t\,x$ for each misclassified point (the same rule, only the labels differ). Keep pressing "Fix one mistake": after 9 fixes the boundary separates all 8 points.

![A perceptron on 8 points](figures/perceptron.fig)

## By hand: a perceptron learns AND

Inputs $(x_1, x_2) \in \{0, 1\}^2$, the answer is $x_1$ AND $x_2$. Start from $w = (0, 0)$, $b = 0$, $\eta = 0.5$. First epoch:

| $x$ | $t$ | $net$ | $o$ | Update | $w$, $b$ afterwards |
|---|---|---|---|---|---|
| (0, 0) | 0 | 0 | 0 | none | (0, 0), 0 |
| (0, 1) | 0 | 0 | 0 | none | (0, 0), 0 |
| (1, 0) | 0 | 0 | 0 | none | (0, 0), 0 |
| (1, 1) | 1 | 0 | 0 | $+0.5 \cdot (1, 1)$, $b + 0.5$ | (0.5, 0.5), 0.5 |

After 4 more epochs no point is wrong and the perceptron stops at $w = (1, 0.5)$, $b = -1$. Check: $(1, 1)$ gives $net = 0.5 > 0$, output 1. $(1, 0)$ gives $0$, $(0, 1)$ gives $-0.5$, $(0, 0)$ gives $-1$: all output 0. All correct.

![AND can be split, XOR cannot](figures/cv04-xor.svg)

For XOR no straight line separates the two blue points on the diagonal. This is the limit of a single-layer perceptron and the reason we need a **multilayer network**: the slides call the perceptron a linear classifier and the multilayer network a nonlinear classifier.

# Activation functions

A neuron in a multilayer network computes $net = w \cdot x + b$ and passes it through an **activation function** $o = \varphi(net)$. The perceptron's step has no useful derivative, so real networks use smooth functions.

![Four activation functions](figures/cv04-activation.svg)

| Function | Formula | Derivative | Pros and cons |
|---|---|---|---|
| Sigmoid | $\sigma(x) = \frac{1}{1 + e^{-x}}$ | $\sigma(x)(1 - \sigma(x))$ | Outputs 0 to 1, reads like a probability. Saturates at both ends so the gradient is near 0 (**vanishing gradient**); output not centred at 0 |
| Tanh | $\tanh(x)$ | $1 - \tanh^2(x)$ | Outputs −1 to 1, centred at 0. Still saturates |
| ReLU | $\max(0, x)$ | 1 if $x > 0$, 0 if $x < 0$ | Very cheap, no saturation on the positive side, converges several times faster than sigmoid (AlexNet). A neuron can "die" if its input is always negative |
| Leaky ReLU | $\max(0.1x, x)$ | 1 or 0.1 | Like ReLU but keeps a small gradient for negative inputs, so it does not die |

> [!tip] Why an activation is needed
> Without activations, two stacked linear layers $W_2(W_1 x)$ are still one linear map $(W_2 W_1)x$. However deep, the network could only draw straight lines. The nonlinear activation is what lets it bend the boundary.

The sigmoid derivative is worth remembering because it appears in every hand-computed backprop: at $\sigma = 0.5$ it is $0.25$, its largest value. Each sigmoid layer multiplies the gradient by at most 0.25, so after many layers the gradient fades away.

# Multilayer networks and backpropagation

A **multilayer network** (MLP) stacks layers of neurons: input, one or more **hidden layers**, then output. Each neuron takes the outputs of every neuron in the previous layer (**fully connected**).

The **forward pass** computes left to right. **Backpropagation** computes gradients right to left with the chain rule (lesson 0.2). With sigmoid and the loss $E = \frac{1}{2}\sum (t - o)^2$, the slides write it compactly with a quantity $\delta$:

$$
\delta_k = o_k(1 - o_k)(t_k - o_k) \quad \text{(output neuron } k\text{)}
$$

$$
\delta_h = o_h(1 - o_h)\sum_k w_{kh}\,\delta_k \quad \text{(hidden neuron } h\text{)}
$$

$$
\Delta w_{ji} = \eta\,\delta_j\,x_{ji}
$$

where $x_{ji}$ is input $i$ into neuron $j$. $\delta_j$ is exactly $-\frac{\partial E}{\partial net_j}$, so $w \leftarrow w + \eta\,\delta\,x$ is the same as $w \leftarrow w - \eta\,\frac{\partial E}{\partial w}$ from lesson 0.2.

> [!key] The delta of a hidden neuron
> A hidden neuron has no answer of its own. It receives the "error" sent back from the output neurons, each share weighted by the connecting weight. That is the whole idea of backpropagation.

The full worked example at the end of this lesson does one complete round on a 2-2-1 network.

# Loss functions

A loss turns "how wrong" into a number to optimise.

## Mean squared error

For regression (box coordinates, pixel values):

$$
\text{MSE} = \frac{1}{N}\sum_{i=1}^{N} (y_i - t_i)^2
$$

Example: predictions $2, 4, 5$, answers $3, 4, 7$. Errors $-1, 0, -2$, squares $1, 0, 4$, MSE $= 5/3 \approx 1.667$. The detection slides call this the **L2 loss** when used for boxes.

## Softmax and cross-entropy

For classification with many classes. The model gives a **score** $s_k$ for each class. **Softmax** turns scores into probabilities:

$$
p_k = \frac{e^{s_k}}{\sum_j e^{s_j}}
$$

and the **cross-entropy loss** punishes the probability of the correct class $y$:

$$
L = -\ln p_y
$$

By hand with scores $s = (2, 1, 0)$:

1. $e^2 \approx 7.389$, $e^1 \approx 2.718$, $e^0 = 1$, total $11.107$.
2. $p = (0.665, 0.245, 0.090)$.
3. If the first class is correct: $L = -\ln 0.665 \approx 0.408$. If the last class is correct: $L = -\ln 0.090 \approx 2.408$.

A confident correct guess has a loss near 0; a confident wrong guess has a large loss. With two classes softmax reduces to the sigmoid and the loss is the **binary cross-entropy** $-[t\ln o + (1 - t)\ln(1 - o)]$: with $o = 0.8$, answer 1 gives $0.223$ and answer 0 gives $1.609$. The "softmax loss" in the R-CNN slides is softmax plus cross-entropy.

> [!warn] Scores are not probabilities
> Scores can be negative or arbitrarily large. Only after softmax (or sigmoid) do they read as probabilities. Adding the same constant to every score leaves the softmax unchanged.

# Training: SGD, batches, epochs

- **Gradient descent** uses the gradient of the loss over the whole train set: exact but slow with millions of images.
- **Stochastic gradient descent** (SGD) estimates the gradient on a small **mini-batch** (for example 128 images, as in AlexNet), updates, then takes the next batch. Noisier but far faster.
- An **epoch** is one pass over the train set. With 50,000 images and batches of 128, one epoch is $\lceil 50000 / 128 \rceil = 391$ updates.
- A **learning rate** that is too large makes the loss jump around or explode; too small and learning is very slow. It usually starts large and decays (AlexNet: start at $10^{-2}$, divide by 10 whenever validation accuracy stops improving).

# Overfitting and how to fight it

![Underfit, good fit and overfit](figures/cv04-fit.svg)

- **Underfitting**: the model is too simple and makes many mistakes on both train and test.
- **Overfitting**: the model memorises even the noise of the train set. Train accuracy is very high and validation accuracy clearly lower. The clearest sign: train loss keeps falling while validation loss starts to rise.

Ways to fight overfitting:

| Method | What it does |
|---|---|
| More data, **data augmentation** | Flip, crop, rotate, recolour images to get "new" examples for free |
| **Weight decay** (L2 regularization) | Add $\lambda\lVert w \rVert^2$ to the loss so weights do not grow large |
| **Dropout** | During training, switch off each neuron at random with probability $p$ (AlexNet uses 0.5), so the network cannot lean on a few neurons |
| **Early stopping** | Stop at the epoch with the lowest validation loss |
| A smaller model | Fewer parameters are harder to memorise with |

# Scoring a classifier

For a two-class problem (object present or not), every prediction falls into one of the four cells of the **confusion matrix**:

| | Actually present | Actually absent |
|---|---|---|
| Predicted present | **TP** (true positive) | **FP** (false positive) |
| Predicted absent | **FN** (false negative) | **TN** (true negative) |

$$
\text{Precision} = \frac{TP}{TP + FP}, \qquad \text{Recall} = \frac{TP}{TP + FN}, \qquad F_1 = \frac{2 \cdot P \cdot R}{P + R}
$$

- **Precision**: of all the "present" calls, what fraction is right.
- **Recall**: of all real objects, what fraction we caught.
- **F1**: the harmonic mean of the two, low if either is low.

Example with 100 images, $TP = 40$, $FP = 10$, $FN = 20$, $TN = 30$: accuracy $= 70/100 = 0.7$, precision $= 40/50 = 0.8$, recall $= 40/60 \approx 0.667$, $F_1 = \frac{2 \cdot 0.8 \cdot 0.667}{1.467} \approx 0.727$.

> [!warn] Accuracy can mislead
> If 99% of images have no cat, a model that always answers "no" gets 99% accuracy with a recall of 0. With skewed data (as in detection, where most positions are background), always look at precision and recall.

# Scoring a detector

A detector returns boxes with scores. To decide which boxes are right, we need to measure how much two boxes overlap.

## IoU

The **Intersection over Union** of two boxes $A$, $B$:

$$
\text{IoU}(A, B) = \frac{\text{area}(A \cap B)}{\text{area}(A \cup B)} = \frac{|A \cap B|}{|A| + |B| - |A \cap B|}
$$

![The IoU of two boxes](figures/cv04-iou.svg)

With boxes written as $(x_1, y_1, x_2, y_2)$, the intersection is $(\max x_1, \max y_1, \min x_2, \min y_2)$; if either side comes out negative, the intersection is 0. Ground truth $(1, 1, 5, 4)$ and prediction $(2, 2, 6, 5)$:

1. Intersection: $(2, 2, 5, 4)$, width 3, height 2, area 6.
2. Each box has area $4 \times 3 = 12$, union $= 12 + 12 - 6 = 18$.
3. IoU $= 6/18 \approx 0.33$.

The usual rule (PASCAL VOC): a prediction of the right class with IoU $\geq 0.5$ to a ground truth not yet matched is a TP, otherwise an FP. Here $0.33 < 0.5$, so it is an FP.

## Non-maximum suppression

Detectors often return several boxes on the same object. **NMS** keeps the best box and removes the boxes overlapping it:

1. Sort the boxes by score, highest first.
2. Take the highest-scoring box and put it in the result.
3. Remove every remaining box whose IoU with it exceeds a threshold (for example 0.5).
4. Repeat step 2 with what is left, until nothing remains.

> [!ex] NMS by hand
> Four boxes: A (score 0.9), B (0.8), C (0.7), D (0.6). IoU: A with B is 0.7, A with C is 0.1, A with D is 0.2, C with D is 0.6. Threshold 0.5.
>
> Keep A, remove B (0.7 > 0.5); C and D stay. The highest box left is C: keep C, remove D (0.6 > 0.5). Result: A and C.

## AP and mAP

Sort all detections of one class by score, mark each as TP or FP, then compute the cumulative precision and recall after each detection. **Average precision** (AP) is the area under the precision-recall curve.

Example: there are 3 real objects and the detector returns 5 boxes, in score order TP, TP, FP, TP, FP.

| After box | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| TP or FP | TP | TP | FP | TP | FP |
| Precision | 1/1 | 2/2 | 2/3 | 3/4 | 3/5 |
| Recall | 1/3 | 2/3 | 2/3 | 3/3 | 3/3 |

Before taking the area we **interpolate**: the precision at recall $r$ is the largest precision at any point with recall $\geq r$. The curve becomes a staircase: 1 up to recall $2/3$, then 0.75 up to recall 1.

![The precision-recall curve](figures/cv04-pr.svg)

$$
\text{AP} = \tfrac{1}{3} \cdot 1 + \tfrac{1}{3} \cdot 1 + \tfrac{1}{3} \cdot 0.75 \approx 0.917
$$

**mAP** is the mean AP over all classes. COCO also averages over several IoU thresholds from 0.5 to 0.95, so "mAP@0.5" and "mAP@[.5:.95]" are different numbers.

# A full worked example

> [!ex] Problem
> A 2-2-1 network uses sigmoid in every neuron and no biases. Input $x = (1, 1)$, target $t = 1$, learning rate $\eta = 0.5$. Weights: into H1 $(0.5, -0.5)$, into H2 $(1, 1)$, from H1 and H2 into the output O $(1, -1)$. Do one forward pass, compute the loss $E = \frac{1}{2}(t - o)^2$, then backpropagate and update every weight.

![The 2-2-1 network](figures/cv04-mlp.svg)

## Solution

**Forward pass**

1. H1: $net = 0.5 \cdot 1 + (-0.5) \cdot 1 = 0$, $o_{H1} = \sigma(0) = 0.5$.
2. H2: $net = 1 + 1 = 2$, $o_{H2} = \sigma(2) \approx 0.8808$.
3. O: $net = 1 \cdot 0.5 + (-1) \cdot 0.8808 = -0.3808$, $o = \sigma(-0.3808) \approx 0.4059$.
4. Loss: $E = \frac{1}{2}(1 - 0.4059)^2 \approx 0.1765$.

**Backward pass**

5. Output: $\delta_O = o(1 - o)(t - o) = 0.4059 \cdot 0.5941 \cdot 0.5941 \approx 0.1433$.
6. H1: $\delta_{H1} = 0.5 \cdot 0.5 \cdot (1 \cdot 0.1433) \approx 0.0358$.
7. H2: $\delta_{H2} = 0.8808 \cdot 0.1192 \cdot (-1 \cdot 0.1433) \approx -0.0150$.

Steps 6 and 7 use the **old** output-layer weights. Compute every $\delta$ first, then update.

**Updates** ($\Delta w = \eta\,\delta\,\text{input}$)

| Weight | Old | $\Delta w$ | New |
|---|---|---|---|
| H1 → O | 1 | $0.5 \cdot 0.1433 \cdot 0.5 = 0.0358$ | 1.0358 |
| H2 → O | −1 | $0.5 \cdot 0.1433 \cdot 0.8808 = 0.0631$ | −0.9369 |
| x1 → H1, x2 → H1 | 0.5, −0.5 | $0.5 \cdot 0.0358 \cdot 1 = 0.0179$ | 0.5179, −0.4821 |
| x1 → H2, x2 → H2 | 1, 1 | $0.5 \cdot (-0.0150) \cdot 1 = -0.0075$ | 0.9925, 0.9925 |

**Check**: running forward again with the new weights, H1 gives $\sigma(0.0358) \approx 0.509$, H2 gives $\sigma(1.985) \approx 0.879$, and the output gives $\sigma(-0.2965) \approx 0.426$. The output moved from 0.406 to 0.426 towards the target 1, and the loss fell from 0.1765 to about 0.1645. The right direction.

# Five self-check questions

Work on paper without looking back at the lesson. Pass with 4 out of 5, then go on to lesson 0.5.

1. A perceptron has $w = (1, -1)$, $b = 0.5$, step activation ($o = 1$ if $net > 0$, else 0) and learning rate $\eta = 0.5$. It sees $x = (1, 2)$ with target $t = 1$. Compute $net$ and $o$, then the updated $w$ and $b$.
2. A classifier outputs scores $(1, 3, 0)$ for three classes and the correct class is the second one. Compute the softmax probabilities and the cross-entropy loss.
3. On 200 test images a detector gives $TP = 60$, $FP = 20$, $FN = 40$, $TN = 80$. Compute accuracy, precision, recall and F1.
4. A ground-truth box is $(0, 0, 4, 4)$ and a predicted box is $(1, 1, 5, 5)$, written as $(x_1, y_1, x_2, y_2)$. Compute the IoU. With the threshold 0.5, is the prediction a true positive?
5. A network reaches 99% accuracy on the training set but only 70% on the validation set. Name the problem and give three ways to reduce it.

> [!sol] Question 1
> $net = 1 \cdot 1 + (-1) \cdot 2 + 0.5 = -0.5 \leq 0$, so $o = 0$. Wrong, $t - o = 1$.
>
> $w = (1, -1) + 0.5 \cdot 1 \cdot (1, 2) = (1.5, 0)$, $b = 0.5 + 0.5 = 1$.

> [!sol] Question 2
> $e^1 \approx 2.718$, $e^3 \approx 20.086$, $e^0 = 1$, total $23.804$. $p \approx (0.114, 0.844, 0.042)$.
>
> $L = -\ln 0.844 \approx 0.170$.

> [!sol] Question 3
> Accuracy $= (60 + 80)/200 = 0.7$. Precision $= 60/80 = 0.75$. Recall $= 60/100 = 0.6$.
>
> $F_1 = \frac{2 \cdot 0.75 \cdot 0.6}{1.35} \approx 0.667$.

> [!sol] Question 4
> Intersection $(1, 1, 4, 4)$: $3 \times 3 = 9$. Union $= 16 + 16 - 9 = 23$. IoU $= 9/23 \approx 0.391$.
>
> $0.391 < 0.5$, so it is not a TP but an FP.

> [!sol] Question 5
> **Overfitting**: the model memorised the train set and does poorly on new data.
>
> Ways to reduce it (any three): more data or data augmentation, weight decay (L2), dropout, early stopping, a smaller model.

If you miss one, reread the matching part: question 1 Perceptron, 2 Softmax and cross-entropy, 3 Scoring a classifier, 4 IoU, 5 Overfitting.

# Memory card

| Keyword | Formula or key idea |
|---|---|
| Train, validation, test | Learn, choose hyperparameters, final score (once only) |
| Perceptron | $o = 1$ if $w \cdot x + b > 0$; a linear classifier |
| Perceptron rule | $w \leftarrow w + \eta(t - o)x$, $b \leftarrow b + \eta(t - o)$ |
| XOR | Not linearly separable, needs a hidden layer |
| Sigmoid | $\frac{1}{1 + e^{-x}}$, derivative $\sigma(1 - \sigma) \leq 0.25$ |
| ReLU | $\max(0, x)$, fast, can die; Leaky ReLU fixes that |
| Output delta | $\delta_k = o_k(1 - o_k)(t_k - o_k)$ |
| Hidden delta | $\delta_h = o_h(1 - o_h)\sum_k w_{kh}\delta_k$ |
| Weight update | $\Delta w_{ji} = \eta\,\delta_j\,x_{ji}$ |
| MSE (L2 loss) | $\frac{1}{N}\sum (y - t)^2$ |
| Softmax | $p_k = e^{s_k} / \sum_j e^{s_j}$ |
| Cross-entropy | $-\ln p_y$ |
| Epoch, mini-batch | One pass over the train set; a small group of images per update |
| Overfitting | Good on train, bad on validation; augmentation, weight decay, dropout, early stopping |
| Precision, recall | $\frac{TP}{TP + FP}$, $\frac{TP}{TP + FN}$ |
| F1 | $\frac{2PR}{P + R}$ |
| IoU | Intersection over union; TP when $\geq 0.5$ |
| NMS | Keep the top box, remove boxes overlapping it above the threshold, repeat |
| AP, mAP | Area under the interpolated precision-recall curve; mean over classes |

# Further reading

- Stanford CS231n, the notes *Linear classification*, *Neural Networks Part 1* and *Optimization*: perceptrons, activations, softmax and SGD with very clear pictures.
- Simon Prince, *Understanding Deep Learning* (2023, free at udlbook.github.io), chapters 2 to 5 (supervised learning, shallow and deep networks, loss functions), chapter 8 (measuring performance) and chapter 9 (regularization).
- Ian Goodfellow, Yoshua Bengio and Aaron Courville, *Deep Learning* (2016), chapter 5: machine learning basics, overfitting, train and test.
- David Rumelhart, Geoffrey Hinton and Ronald Williams, *Learning representations by back-propagating errors* (Nature, 1986): the paper that made backpropagation popular.
- Mark Everingham et al., *The PASCAL Visual Object Classes (VOC) Challenge* (IJCV 2010): defines the IoU 0.5 rule and AP used in detection.

Next is lesson 0.5: digital images and convolution, the base of every filter and every CNN that follows.
