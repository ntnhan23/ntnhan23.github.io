---
title: "CV 0.4: Machine learning basics"
date: "2026-12-20"
author: "Thanh Nhan"
tags: "Computer Vision, Foundations"
summary: "This lesson covers the perceptron, activation functions, multilayer networks, backpropagation, losses, overfitting and how to calculate accuracy, precision, recall and F1 by hand."
lang: "en"
translation: "cv/0-4-machine-learning-basics"
twin: "yes"
---

In a photo of a face in profile, you may see only one eye. A machine that looks for two eyes and a nose will miss that face. We can choose which **features** to measure by hand, such as the distance between the eyes, or let the machine learn to recognise faces from photos taken at many angles. This lesson explains how a model learns from its mistakes and how we measure its performance on new images.

> [!key] What you need
> You need the dot product from lesson 0.1 and the chain rule and gradient descent from lesson 0.2. At **level A**, you should be able to do the calculations by hand. At **level B**, understand and remember how to use each formula. At **level C**, read for the main idea.

> [!tip] Roadmap
> We start by teaching a perceptron the AND gate. XOR shows why a straight line cannot always separate two classes. We then add a hidden layer and an activation function and use backpropagation to find how each weight affects the loss. After learning how to train a model and spot overfitting, we use a confusion matrix to count false alarms and missed objects. The worked problem takes us through one update of every weight in a 2-2-1 network.

# What machine learning is

To teach a machine to recognise faces, we collect images with and without faces. Each image carries a **label** that gives the correct answer. The machine makes a prediction for each image, compares it with the label and adjusts how it predicts. Learning from labelled data is called **supervised learning**. It has four main ingredients.

1. **Data** consists of pairs (input $x$, answer $t$). In computer vision, $x$ is an image or a list of numbers describing it (a feature vector). The answer $t$ might be a class label or a bounding box around an object.
2. A **model** is a function $f(x; w)$ that uses weights $w$ to make a prediction from $x$. It can be as simple as $w \cdot x + b$, where $b$ is a bias, or as complex as a whole convolutional neural network (CNN).
3. **Loss**: a number saying how wrong $f(x; w)$ is compared with $t$.
4. **Optimization**: change $w$ so the loss goes down, usually by gradient descent (lesson 0.2).

Words that come up often:

- In **supervised learning**, choosing a class (cat or dog) is a **classification** problem. Predicting a real number, such as one coordinate of a bounding box, is a **regression** problem.
- In **unsupervised learning**, the machine finds structure in unlabelled data. One such method, **clustering**, groups similar images together.
- **Train, validation, test** are three parts of the data with different jobs. The model learns its weights on the **training set**. We use the **validation set** to choose hyperparameters such as the learning rate and the number of layers. We reserve the **test set** for the final evaluation.

> [!warn] Do not touch the test set
> If you use test results to choose a model, the images you use to judge it have already influenced your choice. Test accuracy may then overstate how well it will perform on new images. Use the validation set to choose the model and save the test set for one final evaluation.

# The perceptron and linear classifiers

The **perceptron** is the simplest neuron. It computes a weighted sum and compares it with 0:

$$
net = w \cdot x + b = w_1 x_1 + w_2 x_2 + \dots + b, \qquad o = \begin{cases} 1 & net > 0 \\ 0 & net \leq 0 \end{cases}
$$

The points where $w \cdot x + b = 0$ form a line (in 2D) or a **hyperplane** (in more dimensions), the **decision boundary**. $w$ is perpendicular to it and points towards class 1; $b$ shifts the line closer to or further from the origin. Since the boundary is always straight, the perceptron is a **linear classifier**.

## The update rule

For each input $x$, compare the output $o$ with the target $t$. The difference $t - o$ tells us whether to raise or lower $net$ for that input. We use it to update both $w$ and $b$.

$$
w \leftarrow w + \eta\,(t - o)\,x, \qquad b \leftarrow b + \eta\,(t - o)
$$

$\eta$ is the **learning rate**. It sets the size of each update. A correct guess gives $t - o = 0$, leaving the weights and bias unchanged. If we predict 0 when the answer is 1, we add $\eta x$ to $w$ and $\eta$ to $b$. Computing $net$ again for the same input now gives a larger value. If we predict 1 when the answer is 0, both changes reverse sign and $net$ decreases.

> [!key] Perceptron convergence
> If the two classes can be split by a straight line (**linearly separable**), the rule is guaranteed to stop after finitely many steps with a correct boundary. If they cannot, it loops forever.

The interactive figure uses the labels $t = +1$ and $t = -1$. Whenever a point is on the wrong side of the decision boundary or exactly on it, we update $w \leftarrow w + \eta\,t\,x$ and add $\eta t$ to the bias. Leave the initial settings unchanged and keep pressing "Fix one mistake". After 9 updates the boundary separates all 8 points.

![A perceptron on 8 points](figures/perceptron.fig)

## By hand: a perceptron learns AND

Return to labels 0 and 1. For inputs $(x_1, x_2) \in \{0, 1\}^2$, the answer is $x_1$ AND $x_2$. Start with $w = (0, 0)$, $b = 0$, $\eta = 0.5$. One pass through all the inputs is an **epoch**. The table shows the first epoch. Each row uses the weights and bias from the previous row.

| $x$ | $t$ | $net$ | $o$ | Update | $w$, $b$ afterwards |
|---|---|---|---|---|---|
| (0, 0) | 0 | 0 | 0 | none | (0, 0), 0 |
| (0, 1) | 0 | 0 | 0 | none | (0, 0), 0 |
| (1, 0) | 0 | 0 | 0 | none | (0, 0), 0 |
| (1, 1) | 1 | 0 | 0 | $+0.5 \cdot (1, 1)$, $b + 0.5$ | (0.5, 0.5), 0.5 |

After 4 more epochs no point is wrong and the perceptron stops at $w = (1, 0.5)$, $b = -1$. Check: $(1, 1)$ gives $net = 0.5 > 0$, output 1. $(1, 0)$ gives $0$, $(0, 1)$ gives $-0.5$, $(0, 0)$ gives $-1$: all output 0. All correct.

![AND can be split, XOR cannot](figures/cv04-xor.svg)

For AND, a straight line separates the single point with output 1 from the rest. For XOR, the two blue points sit at opposite corners. The segment joining them crosses the segment joining the red points, so no straight line can put the two groups on opposite sides. A perceptron can only draw a straight decision boundary. To make the boundary bend, we can combine neurons in a **multilayer network** and give each neuron a nonlinear transformation.

# Activation functions

Each neuron computes $net = w \cdot x + b$ and applies an **activation function** to produce $o = \varphi(net)$. With the perceptron's step function, a small change in $net$ usually leaves the output unchanged. The derivative is zero on both sides of the threshold and undefined at the threshold itself. That leaves the gradient unable to guide a weight update. Look at the slopes of the four functions below, especially for negative inputs.

![Four activation functions](figures/cv04-activation.svg)

| Function | Formula | Derivative | Pros and cons |
|---|---|---|---|
| Sigmoid | $\sigma(x) = \frac{1}{1 + e^{-x}}$ | $\sigma(x)(1 - \sigma(x))$ | Outputs 0 to 1, reads like a probability. Saturates at both ends so the gradient is near 0 (**vanishing gradient**); output not centred at 0 |
| Tanh | $\tanh(x)$ | $1 - \tanh^2(x)$ | Outputs −1 to 1, centred at 0. Still saturates |
| ReLU | $\max(0, x)$ | 1 if $x > 0$, 0 if $x < 0$ | Cheap to compute, with no saturation on the positive side. A neuron can "die" if its input always satisfies $x < 0$ because both the output and the derivative are zero |
| Leaky ReLU | $\max(0.1x, x)$ | 1 or 0.1 | Like ReLU but keeps a small gradient for negative inputs, so it does not die |

> [!tip] Why an activation is needed
> Without activations, two stacked linear layers $W_2(W_1 x)$ are still one linear map $(W_2 W_1)x$. However deep, the network could only draw straight lines. The nonlinear activation is what lets it bend the boundary.

In backpropagation with sigmoid, we can compute the derivative directly from the output we already have. At $\sigma = 0.5$ the derivative is $0.25$, its largest value. Each time the gradient passes back through a sigmoid, it picks up a factor of at most 0.25. Unless the weights offset this reduction, the gradient reaching the first few layers can be very small.

# Multilayer networks and backpropagation

A **multilayer perceptron** (MLP) has an input layer, one or more **hidden layers** and an output layer. The hidden layers sit between the input and the output. Each neuron in a hidden or output layer takes the outputs of all the neurons in the preceding layer. This arrangement is called **fully connected**.

The **forward pass** computes outputs one layer at a time from input to output. To adjust a weight, we need to know how changing it affects the loss. **Backpropagation** applies the chain rule (lesson 0.2) to trace that effect backwards from the loss to each weight. With sigmoid and the loss $E = \frac{1}{2}\sum (t - o)^2$, we use $\delta$ to track the effect of each neuron's $net$ on the loss. At an output neuron we multiply the sigmoid derivative by the difference between target and output.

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
> A hidden neuron has no target of its own. Follow each connection from neuron $h$ to an output neuron $k$. Each connection sends back $\delta_k$ multiplied by its weight $w_{kh}$. Add these contributions and multiply the sum by the sigmoid derivative at $h$.

In **A full worked problem**, we will trace these steps through a 2-2-1 network, from its first prediction to a second prediction with the updated weights.

# Loss functions

A loss turns "how wrong" into a number to optimise.

## Mean squared error

For regression (box coordinates, pixel values):

$$
\text{MSE} = \frac{1}{N}\sum_{i=1}^{N} (y_i - t_i)^2
$$

Suppose the model predicts $2, 4, 5$ for targets $3, 4, 7$. Subtracting each target from its prediction gives $-1, 0, -2$. Squaring gives $1, 0, 4$, and taking the mean gives MSE $= 5/3 \approx 1.667$. This is a form of **L2 loss**.

## Softmax and cross-entropy

For classification with many classes. The model gives a **score** $s_k$ for each class. **Softmax** turns scores into probabilities:

$$
p_k = \frac{e^{s_k}}{\sum_j e^{s_j}}
$$

For the correct class $y$, we want a small loss when $p_y$ is close to 1 and a steep penalty when $p_y$ approaches 0. The **cross-entropy loss** has exactly this property.

$$
L = -\ln p_y
$$

By hand with scores $s = (2, 1, 0)$:

1. $e^2 \approx 7.389$, $e^1 \approx 2.718$, $e^0 = 1$, total $11.107$.
2. $p = (0.665, 0.245, 0.090)$.
3. If the first class is correct: $L = -\ln 0.665 \approx 0.408$. If the last class is correct: $L = -\ln 0.090 \approx 2.408$.

A confident correct guess has a loss near 0; a confident wrong guess has a large loss. With two classes softmax reduces to the sigmoid and the loss is the **binary cross-entropy** $-[t\ln o + (1 - t)\ln(1 - o)]$: with $o = 0.8$, answer 1 gives $0.223$ and answer 0 gives $1.609$. The "softmax loss" of R-CNN (Part 9) is softmax plus cross-entropy.

> [!warn] Scores are not probabilities
> Scores can be negative or arbitrarily large. Only after softmax (or sigmoid) do they read as probabilities. Adding the same constant to every score leaves the softmax unchanged.

# Training: SGD, batches, epochs

- **Gradient descent** uses the gradient of the loss over the whole train set: exact but slow with millions of images.
- **Stochastic gradient descent** (SGD) can estimate the gradient from a small group of images called a **mini-batch**, say 128 images. We update the weights after each mini-batch. The estimate is noisier, but each update takes less computation.
- An **epoch** is one pass over the train set. With 50,000 images and batches of 128, one epoch is $\lceil 50000 / 128 \rceil = 391$ updates.
- A **learning rate** that is too large can make the loss oscillate or shoot up. If it is too small, learning is slow. One strategy is to start at $10^{-2}$ and divide by 10 whenever validation accuracy stops improving.

# Overfitting and how to fight it

![Underfit, good fit and overfit](figures/cv04-fit.svg)

- **Underfitting**: the model is too simple and makes many mistakes on both train and test.
- **Overfitting**: the model memorises even the noise of the train set. Train accuracy is very high and validation accuracy clearly lower. The clearest sign: train loss keeps falling while validation loss starts to rise.

Ways to fight overfitting:

| Method | What it does |
|---|---|
| More data, **data augmentation** | Create more training images by flipping, cropping, rotating or recolouring images in ways that preserve the label |
| **Weight decay** (L2 regularization) | Add $\lambda\lVert w \rVert^2$ to the loss so weights do not grow large |
| **Dropout** | During training, switch off each neuron at random with probability $p$ (often 0.5), so the network cannot lean on a few neurons |
| **Early stopping** | Stop at the epoch with the lowest validation loss |
| A smaller model | Fewer parameters are harder to memorise with |

# Scoring a classifier

Return to the task of deciding whether an image contains a face. The classifier might report a face in an empty scene or miss a face in profile. Both mistakes count equally towards **accuracy**, the fraction of images classified correctly. To distinguish the two kinds of error, we use a **confusion matrix**. Each row gives the prediction and each column gives the true label.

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

Suppose a classifier processes 100 images and gives $TP = 40$, $FP = 10$, $FN = 20$, $TN = 30$. This gives accuracy $= 70/100 = 0.7$, precision $= 40/50 = 0.8$, recall $= 40/60 \approx 0.667$, $F_1 = \frac{2 \cdot 0.8 \cdot 0.667}{1.467} \approx 0.727$.

> [!warn] Accuracy can mislead
> If 99% of images have no cat, a model that always answers "no" gets 99% accuracy with a recall of 0. With skewed data (as in detection, where most positions are background), always look at precision and recall.

# A full worked problem

> [!ex] Problem
> A 2-2-1 network uses sigmoid in every neuron and has no biases. The input is $x = (1, 1)$, the target is $t = 1$ and the learning rate is $\eta = 0.5$. The incoming weights are $(0.5, -0.5)$ for H1 and $(1, 1)$ for H2. The weights from H1 and H2 to the output neuron O are $(1, -1)$, respectively. Run a forward pass and compute the loss $E = \frac{1}{2}(t - o)^2$. Then use backpropagation to update every weight.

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

Work through all five questions on paper before opening the solutions. Compare your steps with the solutions to find where any mistake first occurred. If you get at least 4 out of 5 right, you can move on to lesson 0.5.

1. A perceptron has $w = (1, -1)$, $b = 0.5$, step activation ($o = 1$ if $net > 0$, else 0) and learning rate $\eta = 0.5$. It sees $x = (1, 2)$ with target $t = 1$. Compute $net$ and $o$, then the updated $w$ and $b$.
2. A classifier outputs scores $(1, 3, 0)$ for three classes and the correct class is the second one. Compute the softmax probabilities and the cross-entropy loss.
3. On 200 test images a classifier gives $TP = 60$, $FP = 20$, $FN = 40$, $TN = 80$. Compute accuracy, precision, recall and F1.
4. A model predicts $o = (0.5, 0.2, 0.9)$ for the targets $t = (1, 0, 1)$. Compute the mean squared error. Which prediction adds the most to it?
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
> Reversing a subtraction changes the sign of the difference but leaves its square unchanged. Try subtracting the prediction from the target for the first two pairs and reversing the order for the last pair. The differences are $0.5, -0.2, -0.1$. Their squares are $0.25, 0.04, 0.01$, totalling $0.30$. MSE $= 0.30 / 3 = 0.1$.
>
> The first prediction ($0.5$ for target 1) adds $0.25$ of the $0.30$, the most by far.

> [!sol] Question 5
> **Overfitting**: the model memorised the train set and does poorly on new data.
>
> Ways to reduce it (any three): more data or data augmentation, weight decay (L2), dropout, early stopping, a smaller model.

If you miss one, reread the matching part: question 1 Perceptron, 2 Softmax and cross-entropy, 3 Scoring a classifier, 4 Mean squared error, 5 Overfitting.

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

# Further reading

- Stanford CS231n, the notes *Linear classification*, *Neural Networks Part 1* and *Optimization*: perceptrons, activations, softmax and SGD with very clear pictures.
- Simon Prince, *Understanding Deep Learning* (2023, free at udlbook.github.io), chapters 2 to 5 (supervised learning, shallow and deep networks, loss functions), chapter 8 (measuring performance) and chapter 9 (regularization).
- Ian Goodfellow, Yoshua Bengio and Aaron Courville, *Deep Learning* (2016), chapter 5: machine learning basics, overfitting, train and test.
- David Rumelhart, Geoffrey Hinton and Ronald Williams, *Learning representations by back-propagating errors* (Nature, 1986): the paper that made backpropagation popular.
