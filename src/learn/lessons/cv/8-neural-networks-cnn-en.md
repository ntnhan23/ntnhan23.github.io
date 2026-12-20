---
title: "CV 8: Neural networks and CNNs"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Neural Networks"
summary: "This lesson covers perceptrons, MLPs, activation functions, backpropagation by hand, CNN layers, receptive fields, AlexNet parameter counts and transfer learning."
lang: "en"
translation: "cv/8-neural-networks-cnn"
twin: "yes"
---

To find a bicycle in a photo, we could start by looking for two wheels. But one wheel is half hidden and the other looks like an ellipse from the side. Given thousands of photos labelled for the presence of a bicycle, could a machine learn what to look for? This lesson goes from correcting one weight after a mistake to learning a whole bank of filters from such images with a **convolutional neural network (CNN)**.

> [!key] What you need
> Lessons [0.2](/learn/cv/0-2-derivative-gradient-en) (chain rule, gradient descent, one sigmoid neuron), [0.4](/learn/cv/0-4-machine-learning-basics-en) (classification, loss, softmax) and [0.5](/learn/cv/0-5-digital-images-convolution-en) (channels, kernels, convolution). Level A means compute by hand, B means understand and remember, C means read once.

> [!tip] Roadmap
> Teach a perceptron OR and see why XOR needs another layer. Trace the gradient back through each operation and work through the two-output example from the slides. Compare activation functions, slide a filter across an image and compute sizes, parameter counts and how much of the image a neuron sees in AlexNet. After the memory card come three extensions on gradients of shared filters, transfer learning and residual connections.

# Generic features

In image stitching a feature could be a corner. Here a **feature** is a number describing an image or a region that helps us make a decision. For example, split the image in half and count nearly vertical edge pixels in each half to get the vector $(12,5)$. A **classifier** takes that vector and predicts a class. If two images give the same two numbers, this classifier has no way to tell them apart.

- People design **hand-crafted features**. With HOG (Histogram of Oriented Gradients) we decide how to divide the image into cells and collect gradient orientations in histograms. The classifier can still learn from data.
- **Learned features** can change during training. When a network mistakes a fence for a bicycle, we use the loss to adjust both the classifier and the filters that produce the features. Training them together from pixels to output is called **end-to-end learning**.

**Generic** describes how widely a feature can be reused. A filter sensitive to diagonal edges might help recognise both bicycle spokes and rooftops. A learned feature can be quite specific to one task. We have to test how well it carries over to a new one.

# Perceptron

## From two numbers to one decision

Let $x_1,x_2$ indicate whether a circular mark is visible in the left and right halves of an image. We want to report a possible wheel if either side has a mark. This is OR. A **perceptron** does two things. First it multiplies each input $x_i$ by a **weight** $w_i$, sums the products and adds a **bias** $b$ shared by all images. Then it uses a **step** to turn the sum $net$ into an output $o$ of 0 or 1.

$$
net = \sum_{i=1}^n w_i x_i+b,\qquad
o=\operatorname{step}(net)=
\begin{cases}1 & net\ge 0\\0 & net<0.\end{cases}
$$

With a positive weight, increasing the input raises $net$. The bias moves the **decision boundary** $net=0$ without changing its orientation. With two inputs and $w\ne 0$ this is a line perpendicular to $w$. In higher dimensions it is a **hyperplane**. That is what the slides mean by a **linear classifier**.

> [!ex] By hand
> Take $w=(1,1)$ and $b=-1$. At $(0,0)$, $net=-1$ gives $o=0$. At $(1,0)$ or $(0,1)$, $net=0$ gives $o=1$. At $(1,1)$, $net=1$ gives $o=1$. This is OR. If the problem gives 1 only for $net>0$, a bias $b$ of $-0.5$ keeps all points off the line.

> [!warn] Bias input
> The sigmoid diagram labels the input next to $w_0$ as $x_1=1$ although $x_1$ already carries data. Write $x_0=1$, $w_0=b$. Then $net=\sum_{i=0}^n w_i x_i$. For a threshold $\theta$, comparing $\sum_{i=1}^n w_i x_i$ with $\theta$ corresponds to $b=-\theta$.

## Perceptron learning rule (level A)

Given a **target** $t$ and unknown weights, predict first and correct mistakes. When $t=1$ but $o=0$, we need to raise $net$ for this example. Adding a small multiple of $x_i$ to $w_i$ increases $w_i x_i$ by $\eta x_i^2$, even for negative $x_i$. Subtract for a mistake in the opposite direction. The difference $t-o$ handles both cases, with **learning rate** $\eta>0$.

$$
w_i\leftarrow w_i+\eta(t-o)x_i,\qquad
b\leftarrow b+\eta(t-o).
$$

> [!ex] By hand from three zeros
> Start at $(w_1,w_2,b)=(0,0,0)$ with $\eta=1$. Visit the four examples in the order below. A full pass over the data is an **epoch**. Compute $o$ before the update and use the new weights for the next example.

| Epoch | $x$ | $t$ | $net$ | $o$ | $t-o$ | New $(w_1,w_2,b)$ |
|---|---|---|---|---|---|---|
| 1 | $(0,0)$ | 0 | 0 | 1 | −1 | $(0,0,-1)$ |
| 1 | $(1,0)$ | 1 | −1 | 0 | 1 | $(1,0,0)$ |
| 1 | $(0,1)$ | 1 | 0 | 1 | 0 | $(1,0,0)$ |
| 1 | $(1,1)$ | 1 | 1 | 1 | 0 | $(1,0,0)$ |
| 2 | $(0,0)$ | 0 | 0 | 1 | −1 | $(1,0,-1)$ |
| 2 | $(1,0)$ | 1 | 0 | 1 | 0 | $(1,0,-1)$ |
| 2 | $(0,1)$ | 1 | −1 | 0 | 1 | $(1,1,0)$ |
| 2 | $(1,1)$ | 1 | 2 | 1 | 0 | $(1,1,0)$ |
| 3 | $(0,0)$ | 0 | 0 | 1 | −1 | $(1,1,-1)$ |

The first row changes only the bias because both inputs are zero. The second adds $(1,0,1)$ to $(0,0,-1)$. This fixes $(1,0)$ but makes $(0,0)$ wrong again, so we need another pass. After the fifth correction the remaining three examples give $net$ values $0,0,1$. Epoch 4 has no mistakes and we stop.

![The last three corrections. Points carry targets. Shading marks where the perceptron returns 1, including the boundary.](figures/cv18a-perceptron-en.svg)

If a hyperplane strictly separates the two classes of a finite training set (**linearly separable**), cycling through the data with this rule and a fixed positive learning rate stops after finitely many corrections. Otherwise the corrections may continue forever.

> [!warn] Step and gradient descent
> The slides move from the perceptron to updates using the gradient of the error $E$. The step has zero derivative on both sides and no derivative at zero. Differentiating squared error through a step cannot give the correction rule above. To measure how a small weight change affects $E$, we will use an activation with a useful slope, such as sigmoid.

# Backpropagation one operation at a time

A weight near the input affects the loss through many operations. Draw each operation as a **gate** and connect the gates according to which uses which result. This gives a **computational graph**. The **forward** pass saves values at each gate. The **backward** pass multiplies the gradient arriving from the output side by the **local gradient** of the gate with respect to each input. This is the chain rule from lesson 0.2.

> [!ex] The slide example by hand
> Take $x=-2$, $y=5$, $z=-4$. Forward gives $q=x+y=3$ and then $f=qz=-12$. Backward starts with $\partial f/\partial f=1$. At the product, $\partial f/\partial q=z=-4$ and $\partial f/\partial z=q=3$. At the sum, both $x$ and $y$ receive $-4\cdot 1=-4$.

![Read the top row left to right to compute f. Read the bottom row right to left for its three partial derivatives.](figures/cv18b-gates-en.svg)

Let $g$ be the gradient arriving at a gate during the backward pass. The slides give three common patterns.

| Gate | Gradients sent to $(a,b)$ | Example $a=2,b=5,g=3$ |
|---|---|---|
| $a+b$ | $(g,g)$ | $(3,3)$ |
| $ab$ | $(gb,ga)$ | $(15,6)$ |
| $\max(a,b)$ | $g$ to the larger input, 0 to the other | $(0,3)$ |

For equal inputs max has no unique derivative. For hand calculations we can choose the first entry in a tie. When **one variable feeds several branches**, add the gradients coming back. Try $f=x\cdot x$ at $x=3$. Both branches send back 3, giving 6 in total, exactly $2x$.

# Multilayer perceptron (MLP)

## XOR and the hidden layer (level B)

Change OR to XOR, returning 1 when **exactly one** input is 1. The positives $(1,0),(0,1)$ and negatives $(0,0),(1,1)$ lie on opposite diagonals. Both diagonals have midpoint $(0.5,0.5)$. A separating line would put that same midpoint on both the positive and the negative side. This is impossible.

We can connect neurons to form a **neural network**. A **layer** is a group of neurons that take their inputs from the preceding stage. In the **multilayer perceptron** below we put two neurons between input and output. They form a **hidden layer**, so called because there are no separate targets for these neurons. Set $s=x_1+x_2$. The first neuron tests for at least one 1 and the second tests for two.

$$
o_{H_1}=\operatorname{step}(s-0.5),\qquad
o_{H_2}=\operatorname{step}(s-1.5).
$$

We want the first neuron on and the second off. Take the difference and compare with $0.5$.

$$
o=\operatorname{step}(o_{H_1}-o_{H_2}-0.5).
$$

| $x$ | $s$ | $o_{H_1}$ | $o_{H_2}$ | $o$ |
|---|---|---|---|---|
| $(0,0)$ | 0 | 0 | 0 | 0 |
| $(1,0)$ | 1 | 1 | 0 | 1 |
| $(0,1)$ | 1 | 1 | 0 | 1 |
| $(1,1)$ | 2 | 1 | 1 | 0 |

![Two hidden boundaries enclose the positives. In the new coordinates both positives land at (1,0), so one line suffices.](figures/cv18c-xor-en.svg)

## Fully connected layer

In this MLP each neuron takes every output of the preceding layer. This is a **fully connected (FC)** or **dense layer**. Put each set of weights in one row of a matrix $W$ and collect the biases in a vector $b$. The operation $Wx+b$ is commonly called a **linear layer** (strictly affine with a bias). An **activation function** $f$ converts each $net_j$ to $o_j=f(net_j)$. With $n$ inputs and $m$ neurons, each neuron has $n$ weights and one bias, hence $(n+1)m$ parameters.

> [!ex] By hand
> The 2–2–1 XOR network has $(2+1)2+(2+1)1=9$ parameters including biases. Remove the intermediate step and two affine operations collapse to one. For example $u=2x+1$, $v=3u-4$ gives $v=6x-1$. The same holds in higher dimensions.

$$
W_2(W_1x+b_1)+b_2=(W_2W_1)x+(W_2b_1+b_2).
$$

> [!warn] Multilayer and nonlinear
> The slide calling a multilayer network a nonlinear classifier assumes a **nonlinearity between layers**. Stacking linear layers with a single step at the end still gives only one hyperplane.

# Backpropagation in an MLP (level A)

## Sigmoid and the error function

For XOR we picked the weights ourselves. To learn weights by gradient descent the slides replace the step with a **sigmoid**. It rises smoothly from near 0 to near 1. Its forward value is all we need to compute its derivative.

$$
o=\sigma(net)=\frac{1}{1+e^{-net}},\qquad
\sigma'(net)=\frac{e^{-net}}{(1+e^{-net})^2}=o(1-o).
$$

For one example $d$, take the **squared error** from lesson 0.2 at each output $k$ and sum. Squaring keeps opposite errors from cancelling. The factor $1/2$ cancels the 2 when differentiating.

$$
E_d=\frac12\sum_k(t_k-o_k)^2,\qquad
E(w)=\sum_{d\in D}E_d.
$$

Here $D$ is the training set. For a single-example update write $E=E_d$. For example $t=(1,0)$ and $o=(0.8,0.3)$ give $E=(0.2^2+0.3^2)/2=0.065$. The two sigmoids act independently, so their outputs need not sum to 1.

## Forward, backward, update

Read $w_{ji}$ as **destination first, source second**. It connects $i$ to $j$. The value on that connection is $x_{ji}$, equal to $x_i$ for an input and $o_i$ for a hidden source. Initialise weights randomly so hidden neurons can learn different things.

1. **Forward**. Work from inputs to outputs, saving $net_j=\sum_i w_{ji}x_{ji}$ and $o_j=\sigma(net_j)$. Include $i=0$ with $x_{j0}=1$ for a bias.
2. **Backward at the output**. The slides call $\delta_j=-\partial E/\partial net_j$ the transferred error. For output $k$, only term $k$ of $E$ depends directly on $o_k$. Thus $\partial E/\partial o_k=-(t_k-o_k)$. Multiply by the sigmoid derivative and negate.

$$
\delta_k=(t_k-o_k)\,o_k(1-o_k).
$$

3. **Backward at a hidden layer**. There is no $t_h$. A small change in $o_h$ changes each $net_k$ in the next layer at a rate $w_{kh}$. Sum over all branches and multiply by the derivative at $h$.

$$
\frac{\partial E}{\partial o_h}
=\sum_k\frac{\partial E}{\partial net_k}w_{kh}
=-\sum_k w_{kh}\delta_k,
$$

$$
\delta_h=o_h(1-o_h)\sum_k w_{kh}\delta_k.
$$

4. **Update**. Repeat step 3 back to the first hidden layer. Since $\partial net_j/\partial w_{ji}=x_{ji}$, we get $\partial E/\partial w_{ji}=-\delta_j x_{ji}$. Gradient descent from lesson 0.2 becomes the **delta rule**.

$$
\Delta w_{ji}=\eta\,\delta_j x_{ji},\qquad
w_{ji}\leftarrow w_{ji}+\Delta w_{ji}.
$$

For a bias, $\Delta b_j=\eta\delta_j$. Backpropagation computes gradients. The update uses them to change weights. Keeping those operations separate prevents accidentally using new weights while computing $\delta_h$.

> [!key] Delta with another activation
> Every time we pass through an activation we multiply by its own derivative. At a hidden layer replace $o_h(1-o_h)$ by $f'(net_h)$ and keep the same sum over downstream branches. For a squared-error output we get $\delta_k=(t_k-o_k)f'(net_k)$.

> [!warn] Delta sign and choice of loss
> Some books set $\delta_j=+\partial E/\partial net_j$ and **subtract** $\eta\delta_j x_{ji}$. This lesson and the slides put the minus sign in the definition and **add** at the update. The output formula above assumes sigmoid with squared error. For softmax with cross-entropy and a one-hot target, this sign convention gives $\delta_k=t_k-o_k$ with no extra sigmoid derivative.

## The full 3–2–2 network from the slides by hand

> [!ex] One training step
> $x=(10,30,20)$, $t=(1,0)$, $\eta=0.1$. Two hidden neurons $H_1,H_2$ and two outputs $O_1,O_2$, all sigmoid. This example has no biases. Each row below gives the weights **into** one neuron. Keep full precision in the calculator and round only when reporting results.

$$
W_{HI}=\begin{bmatrix}0.2&-0.1&0.4\\0.7&-1.2&1.2\end{bmatrix},
\qquad
W_{OH}=\begin{bmatrix}1.1&0.1\\3.1&1.17\end{bmatrix}.
$$

**Step 1.** Take the dot product of each row of $W_{HI}$ with the input and apply sigmoid. Feed the two results to $W_{OH}$.

| Neuron | $net$ | $o$ |
|---|---|---|
| $H_1$ | $10(0.2)+30(-0.1)+20(0.4)=7$ | 0.999089 |
| $H_2$ | $10(0.7)+30(-1.2)+20(1.2)=-5$ | 0.006693 |
| $O_1$ | $1.1o_{H_1}+0.1o_{H_2}\approx1.099667$ | 0.750198 |
| $O_2$ | $3.1o_{H_1}+1.17o_{H_2}\approx3.105006$ | 0.957099 |

$E=\tfrac12[(1-o_{O_1})^2+o_{O_2}^2]\approx0.489220$. Most of the error comes from $O_2$. Its target is 0 and its output is close to 1.

**Step 2.** $O_1$ needs to rise and $O_2$ needs to fall. The delta signs should agree.

$$
\begin{aligned}
\delta_{O_1}&=(1-o_{O_1})o_{O_1}(1-o_{O_1})\approx 0.04681322,\\
\delta_{O_2}&=(0-o_{O_2})o_{O_2}(1-o_{O_2})\approx-0.03929915.
\end{aligned}
$$

**Step 3.** Take the weights going **out of** $H_1$, the first column of $W_{OH}$. The path through $O_1$ favours increasing $o_{H_1}$ and the one through $O_2$ favours decreasing it. The second has more weight and the sum is negative.

$$
\begin{aligned}
1.1\delta_{O_1}+3.1\delta_{O_2}&\approx-0.07033282,\\
0.1\delta_{O_1}+1.17\delta_{O_2}&\approx-0.04129868.
\end{aligned}
$$

$$
\begin{aligned}
\delta_{H_1}&\approx o_{H_1}(1-o_{H_1})(-0.07033282)\\
&\approx-0.00006402,\\
\delta_{H_2}&\approx o_{H_2}(1-o_{H_2})(-0.04129868)\\
&\approx-0.00027456.
\end{aligned}
$$

![Forward gives four neuron outputs. Backward through both branches of H₁, add and multiply by the tiny sigmoid derivative at net = 7.](figures/cv18d-backprop-en.svg)

**Step 4.** For example $H_1\to O_1$ carries $x_{ji}=o_{H_1}$, so $\Delta w=0.1\delta_{O_1}o_{H_1}\approx0.00467706$. The connection $I_2\to H_1$ carries $x_{ji}=30$, so $\Delta w=0.1\delta_{H_1}\cdot30\approx-0.00019206$. Do the same for all ten connections.

| From | To | Old $w$ | $\Delta w$ | New $w$ |
|---|---|---|---|---|
| $H_1$ | $O_1$ | 1.1 | 0.00467706 | 1.10467706 |
| $H_2$ | $O_1$ | 0.1 | 0.00003133 | 0.10003133 |
| $H_1$ | $O_2$ | 3.1 | −0.00392633 | 3.09607367 |
| $H_2$ | $O_2$ | 1.17 | −0.00002630 | 1.16997370 |
| $I_1$ | $H_1$ | 0.2 | −0.00006402 | 0.19993598 |
| $I_2$ | $H_1$ | −0.1 | −0.00019206 | −0.10019206 |
| $I_3$ | $H_1$ | 0.4 | −0.00012804 | 0.39987196 |
| $I_1$ | $H_2$ | 0.7 | −0.00027456 | 0.69972544 |
| $I_2$ | $H_2$ | −1.2 | −0.00082367 | −1.20082367 |
| $I_3$ | $H_2$ | 1.2 | −0.00054911 | 1.19945089 |

Check by doing another forward pass. The two hidden $net$ values become $6.991037$ and $-5.038438$. The final outputs are approximately $(0.751066,0.956924)$. $E$ falls from $0.489220$ to $0.488836$.

> [!warn] Two rows in the slide update tables
> - The slides use $o_{H_1}=0.9990$ early, giving $\delta_{H_1}\approx-0.0000705$. In fact $\sigma(7)\approx0.999089$. Those last digits matter when taking $1-o$.
> - Even using the slide values, $H_1\to O_1$ has $\Delta w=0.1\cdot0.0469\cdot0.999=0.00468531$. The new weight is $1.10468531$. The slide gives $0.000469$ and $1.100469$, a decimal place off in the increment.
> - The slide row $I_2\to H_1$ gives $\Delta w=-0.0002115$. Then $-0.1-0.0002115=-0.1002115$. The slide prints $-0.1000705$. The table here uses full precision from the start for both rows.

## Momentum (level B)

When consecutive updates point the same way, keeping part of the previous step carries us farther. Opposite steps partly cancel. This is **momentum**. Let $n$ index updates and $\alpha$ be the fraction retained, with $0\le\alpha<1$.

$$
\Delta w_{ji}(n)=\eta\,\delta_j x_{ji}
+\alpha\,\Delta w_{ji}(n-1).
$$

> [!ex] By hand
> $\eta=0.1$, $\delta_j=0.03$, $x_{ji}=2$, $\alpha=0.9$. If the last step was $0.01$, the new one is $0.006+0.009=0.015$. Usually $\Delta w(0)=0$. We carry over part of the **update**, distinct from the previous weight.

# Activation functions (level A)

CNNs use neurons too. A major difference is how they connect to the image. Before looking at those connections, try changing the activation of one neuron. Forward reads the **height** of the curve. Backward multiplies the returning gradient by its **slope**. Write $u=net$ for brevity.

| Activation | $o=f(u)$ | $f'(u)$ |
|---|---|---|
| Step | $\mathbf{1}_{u\ge0}$ | $0$ for $u\ne0$ |
| Sigmoid | $1/(1+e^{-u})$ | $o(1-o)$ |
| Tanh | $(e^u-e^{-u})/(e^u+e^{-u})$ | $1-o^2$ |
| ReLU | $\max(0,u)$ | $0$ for $u<0$, $1$ for $u>0$ |

The indicator $\mathbf{1}$ is 1 when its condition holds and 0 otherwise. **ReLU** stands for Rectified Linear Unit. At $u=0$ both step and ReLU lack a derivative. For ReLU we choose 0 during backward at the kink.

![Activations above and derivatives below. Open circles mark excluded points. Sigmoid and tanh are nearly flat at both ends.](figures/cv18e-activations-en.svg)

> [!ex] By hand at the same input
> At $u=2$, step gives 1 with derivative 0. Sigmoid gives $0.8808$ with derivative $0.1050$. Tanh gives $0.9640$ with derivative $0.0707$. ReLU gives 2 with derivative 1. For incoming gradient 1 these four derivatives are exactly the four gradients passed back.

- **Saturation**. At large positive or negative $u$, sigmoid and tanh are nearly flat. For example $u=7$ at $H_1$ gives a derivative of just $0.000910$. Multiplying many small factors across layers can cause a **vanishing gradient**. Sigmoid also needs an exponential and always gives positive outputs. Tanh is symmetric about the origin and produces both signs.
- **Dying ReLU**. On the positive side ReLU simply copies the input. But if $net$ is negative for every training example, gradients through this ReLU to the neuron's weights are all zero. **Leaky ReLU** uses $\max(au,u)$ with $0<a<1$. For $a=0.01$ and $u=-2$, the output is $-0.02$ and the derivative is still $0.01$.
- **ELU and Maxout (level C)**. ELU with coefficient 1 leaves positive inputs unchanged and uses $e^u-1$ for negative inputs, giving about $-0.865$ at $-2$. Maxout takes the maximum of several learned affine functions. For example $\max(2u+1,-u)$ at $u=-2$ picks 2 over $-3$.

> [!warn] Ranges and speed on the slides
> The slides write $[0,1]$ and $[-1,1]$. Mathematically, for finite inputs the ranges are $(0,1)$ for sigmoid and $(-1,1)$ for tanh. The sixfold speedup for ReLU refers to reaching 25% training error on CIFAR-10 in one experiment in the AlexNet paper. It is specific to that comparison. Leaky ReLU has a nonzero negative-side slope, though the gradient arriving from later layers can still be zero.

# Convolutional neural network (CNN)

## Why slide a filter

A $28\times28$ RGB image already has $28\cdot28\cdot3=2352$ numbers. Laying them out in a vector (**flattening**) and connecting to 100 FC neurons takes $2353\cdot100=235300$ parameters. Also, if a neuron learns a curve in the left corner, another neuron looking for that curve on the right still has to learn separate weights.

A CNN uses convolution in at least one layer. In 1989 LeCun and colleagues used local connections with shared weights to read handwritten digits on mail. The slides mention LeNet-5 (1998), a later network in this line of work. AlexNet (2012) applied it to colour images with 1000 classes. Two ideas make it possible to handle large images.

1. **Local connectivity**. One neuron reads a small patch, say $3\times3$. Flatten the patch into $x$ and the filter into $w$, then compute $net=w^\top x+b$ as before.
2. **Weight sharing**. Slide the same filter with the same bias to every position. The grid of responses by position is a **feature map**. On grayscale input one $3\times3$ filter learns just 9 weights and 1 bias, however many positions it visits.

## Convolution by hand (level A)

> [!warn] Does the kernel flip
> The slide puts $w_7,w_8,w_9$ on top and $w_1,w_2,w_3$ below. For $w^\top x$ pair each weight with the corresponding pixel. Here the kernel is printed as applied to the image. The operation commonly called convolution in CNNs is **cross-correlation**. Mathematical convolution in lesson 0.5 rotates the kernel by 180° before multiplication. A fixed asymmetric kernel gives different results under the two conventions.

To measure how much brighter the right side of a patch is, try the following filter with $b=0$. On each row subtract the left value from the right and sum over the three rows.

$$
X=\begin{bmatrix}1&1&4&2\\1&2&5&1\\0&1&3&0\end{bmatrix},
\qquad
K=\begin{bmatrix}-1&0&1\\-1&0&1\\-1&0&1\end{bmatrix}.
$$

![Two placements of one filter. The first patch gives 10. Moving one column right gives −1. ReLU keeps 10 and sends −1 to 0.](figures/cv18f-slide-en.svg)

> [!ex] By hand
> - The first three columns give $(4-1)+(5-1)+(3-0)=10$.
> - The last three give $(2-1)+(1-2)+(0-1)=-1$.
> - ReLU applied **elementwise** gives $[10,0]$ with unchanged shape. We picked the filter entries for illustration. When training a CNN, backpropagation tells us how each entry should change.

## Stride, padding and output size (level A)

The **stride** $S$ is the number of pixels moved per step. **Zero padding** $P$ adds that many zeros on **each** side. Consider a row of width $W$ and a filter of width $F$ (also written $N,K$ in the slides). After padding there are $W+2P$ cells indexed from 0. To fit the filter, its left edge can start at most at $W+2P-F$.

Valid starts are $0,S,2S,\ldots$ up to that limit. Divide by $S$ and take the floor to count **complete moves**. Add 1 for the initial placement. For an ordinary filter with no gaps between entries and $W+2P\ge F$, this gives

$$
W_2=\left\lfloor\frac{W_1-F+2P}{S}\right\rfloor+1,
\qquad
H_2=\left\lfloor\frac{H_1-F+2P}{S}\right\rfloor+1.
$$

![A row of 6 pixels and a width 3 filter. At stride 2 and padding 1 the three starts in the padded row are 0, 2 and 4.](figures/cv18g-stride-en.svg)

> [!ex] By hand with F = 3
> - The two slide examples use $S=1,P=0$. For $W_1=6$ we get $6-3+1=4$. For $W_1=8$ we get 6.
> - To preserve 6 cells at $S=1$, set $2P=F-1$, so $P=1$. A $6\times6$ square becomes $8\times8$ after padding and returns to $6\times6$ after convolution. Equal padding on both sides here requires odd $F$.
> - Keep $P=1$ and increase $S$ to 2. We get $\lfloor5/2\rfloor+1=3$. A fourth placement would start at 6 and need cell 8, but the last cell is 7.

> [!warn] Short formula on the slides
> $(N-K)/S+1$ assumes no padding and exact division. Here we discard any incomplete window. Modes that add padding automatically at the end can give a different count.

## Channels and parameters (level A)

The slides write volumes in the order $W_1\times H_1\times D_1$. **Depth** $D_1$ here is the channel count. An RGB image has three grids stacked together. An ordinary filter has three slices, each multiplied against the corresponding channel. Sum **all three** and then add one bias to get **one** cell.

![A 1 × 1 filter reads all three entries of an RGB pixel and gives one number. Two different filters produce two channels at that position.](figures/cv18h-channels-en.svg)

Take a pixel $(2,3,4)$. A $1\times1$ filter with weights $(1,0,-1)$ and bias 1 gives $2-4+1=-1$. A second with $(0,2,0)$ and bias 0 gives 6. Even a filter just one pixel wide can learn to mix channels.

With $M$ square filters each has $F^2D_1$ weights and 1 bias. Each filter produces one feature map.

$$
D_2=M,\qquad \#\mathrm{parameters}=(F^2D_1+1)M.
$$

> [!warn] The line “Depths will be equal”
> In ordinary convolution the depth of **each filter** equals the input depth. The **output** depth equals the number of filters. Pooling separately within each channel automatically preserves the channel count.

> [!ex] The slide's 28 × 28 × 3 example by hand
> 100 filters of size $3\times3$, $S=1$. Choose $P=1$ to preserve size. The $28\times28\times100$ output has 78400 numbers, but there are only $(3\cdot3\cdot3+1)100=2800$ parameters. Each weight is reused at $28^2=784$ positions. This is why we distinguish **activations** produced for an image from **parameters** retained after training.

# Pooling and receptive field

## Pooling (level A)

Moving the bicycle one pixel can shift a response peak to the next cell. If we only need to know whether a region contains a curve, we can combine several cells into one. **Pooling** slides a window like convolution and uses a fixed rule to combine values. Max pooling takes the largest. Average pooling takes the mean.

![Four 2 × 2 regions of a feature map. Compare max and average. Backward through max sends the gradient only to the winner in each region.](figures/cv18i-pool-en.svg)

> [!ex] By hand with a 2 × 2 window and stride 2
> The upper left contains $1,3,4,2$. The max is 4 and the average is $10/4=2.5$. Over all four regions we get
> $$
> \mathrm{max}=\begin{bmatrix}4&5\\3&8\end{bmatrix},
> \qquad \mathrm{avg}=\begin{bmatrix}2.5&2\\1.5&3\end{bmatrix}.
> $$
> For an incoming gradient of 6 at the upper left, max sends all 6 to the cell containing 4. Average sends $6/4=1.5$ to each cell. For overlapping windows, add all contributions reaching the same cell.

The size formula still applies. For example $4\times4\times3$ becomes $2\times2\times3$ with **0 parameters**. A peak shifting within its window may leave the max unchanged. Crossing a window boundary can change the result. Pooling does not guarantee translation invariance for every shift.

The slides also mention **L2 pooling** (take the norm, giving $\sqrt{1+9+16+4}=\sqrt{30}$ in the first region), **random pooling** (sample an entry from a chosen distribution) and **cross-channel pooling** (combine channels, possibly changing depth). For instance the max over the three channels of $(2,3,4)$ leaves just 4.

## Receptive field (level A)

A width 3 filter in the second layer sees three cells of the first. Each of those already sees three original pixels. At stride 1 for both layers the regions are $[0,2]$, $[1,3]$, $[2,4]$. Their union has just **5** pixels.

> [!def] Receptive field
> The receptive field of an activation is the region of the original input that can affect it.

To track many layers, remember two numbers. Let $r$ be the receptive field width and $j$ the spacing between adjacent centres in original pixels, called the **jump**. Initially $r=j=1$. A width $F$ window keeps the first cell's region and extends it by $F-1$ intervals of length $j$. A step in the new layer spans $S$ old intervals.

$$
r_{\mathrm{new}}=r+(F-1)j,\qquad
j_{\mathrm{new}}=jS.
$$

![Trace one output back through three pooling cells, six convolution cells and eight original pixels. Adjacent pooling cells are two original pixels apart.](figures/cv18j-field-en.svg)

> [!ex] By hand
> 1. CONV $3,S=1$ gives $r=1+2=3$, $j=1$.
> 2. POOL $2,S=2$ gives $r=3+1=4$, $j=2$.
> 3. CONV $3,S=1$ gives $r=4+2\cdot2=8$, $j=2$.
> On a 2D image with square windows we get $8\times8$. This is the theoretical size. Near an edge some of it can fall on padding. For a particular image, max and ReLU can block gradients at many pixels inside it.

# AlexNet

## Reading the layers (level A)

AlexNet by Krizhevsky, Sutskever and Hinton (2012) has five convolutional layers and three FC layers with weights. We follow the **simplified** slide table in order. Each CONV and FC6 and FC7 include ReLU. NORM is **local response normalization**, rescaling a response using nearby channels at the same position. ReLU and this NORM preserve shape and add no learned parameters.

> [!ex] The first two slide calculations
> CONV1 gives $W_2=(227-11)/4+1=55$. Its 96 filters give $55\times55\times96$. Each filter has $11^2\cdot3=363$ weights and 1 bias, giving $364\cdot96=34944$ in total. POOL1 gives $(55-3)/2+1=27$, keeps 96 channels and adds no weights.

The $F/S/P$ column lists filter size, stride and padding. The last column includes biases and lets each filter read all input channels.

| Layer | $F/S/P$ | Output | Parameters |
|---|---|---|---|
| Input | | $227\times227\times3$ | 0 |
| CONV1 | 11/4/0 | $55\times55\times96$ | 34 944 |
| MAX POOL1 | 3/2/0 | $27\times27\times96$ | 0 |
| NORM1 | | $27\times27\times96$ | 0 |
| CONV2 | 5/1/2 | $27\times27\times256$ | 614 656 |
| MAX POOL2 | 3/2/0 | $13\times13\times256$ | 0 |
| NORM2 | | $13\times13\times256$ | 0 |
| CONV3 | 3/1/1 | $13\times13\times384$ | 885 120 |
| CONV4 | 3/1/1 | $13\times13\times384$ | 1 327 488 |
| CONV5 | 3/1/1 | $13\times13\times256$ | 884 992 |
| MAX POOL3 | 3/2/0 | $6\times6\times256$ | 0 |
| Flatten | | 9216 | 0 |
| FC6 | | 4096 | 37 752 832 |
| FC7 | | 4096 | 16 781 312 |
| FC8 | | 1000 | 4 097 000 |
| **Total** | | | **62 378 344** |

Here is how to reconstruct the table in an exam.

- CONV2 keeps 27 because padding compensates exactly for the width 5 filter. It has $(25\cdot96+1)256=614656$ parameters. POOL2 gives $(27-3)/2+1=13$.
- CONV3, 4 and 5 all keep 13. Substitute the input and output channel pairs $(256,384)$, $(384,384)$, $(384,256)$ into $(9D_1+1)M$. CONV3 and CONV5 have equal weight counts but differ by $384-256=128$ biases.
- POOL3 gives $(13-3)/2+1=6$. Flatten gives $6\cdot6\cdot256=9216$. FC6 needs $(9216+1)4096$ parameters. FC7 and FC8 each take 4096 inputs, so multiply 4097 by 4096 and 1000 respectively. The FC layers account for $58631144$ parameters, about 94% of the total.
- FC8 produces 1000 **logits**, the class scores before softmax. Softmax converts them into a distribution summing to 1. In miniature, two scores $(0,\ln 3)$ give $(1/4,3/4)$ because $e^0=1$ and $e^{\ln 3}=3$.

![Feature maps shrink as receptive fields grow. At POOL3 a cell can see 195 pixels across and neighbouring centres are 32 pixels apart.](figures/cv18k-alexnet-en.svg)

Check the figure with $(r,j)$. CONV1 gives $(11,4)$, POOL1 $(19,8)$, CONV2 $(51,8)$ and POOL2 $(67,16)$. Each following CONV adds $2\cdot16=32$ to $r$, giving 99, 131 and 163. POOL3 adds another 32 and doubles $j$.

## Why two AlexNet tables can differ

> [!warn] Input, bias and NORM order
> - The paper describes a 224 crop and shows 55 after CONV1. With our floor rule, $224,F=11,S=4,P=0$ gives only 54. One way to get 55 is $224,P=2$. We use the slide's $227,P=0$. Matching shapes can still involve different border pixels.
> - The slide's “35K” counts $11\cdot11\cdot3\cdot96=34848$ weights. Add 96 biases to get 34944. Both round to about 35 thousand.
> - The slides put NORM after POOL. Section 3.5 of the paper puts normalization before pooling in the first two blocks. Swapping them preserves shapes and counts but can change values.

> [!warn] Grouped convolution in the original
> The simplified table leaves out the two-GPU split. In the paper CONV2, CONV4 and CONV5 split inputs and filters into two **groups**. Each filter reads half the channels and still has one bias. CONV3 reads both groups. Keep the outputs and replace just these three counts to obtain **60 965 224** parameters.
> - CONV2. $(25\cdot48+1)256=307456$.
> - CONV4. $(9\cdot192+1)384=663936$.
> - CONV5. $(9\cdot192+1)256=442624$.

## Training and results (level B)

- **Data augmentation** makes variations during training, such as random crops and horizontal flips of bicycle photos when the label still applies. **Dropout** at FC6 and FC7 randomly zeros each activation with probability $0.5$ during training. At prediction time random dropping stops and scaling must match the training convention. Both techniques help limit overfitting.
- **Mini-batch SGD** uses the mean gradient over 128 images for one step. Momentum was $0.9$. The learning rate started at $0.01$ and was divided by 10 when validation performance stalled, first to $0.001$. **L2 weight decay** with coefficient $0.0005$ adds $0.0005w$ to the weight gradient, nudging the weight towards zero at the update.
- **Top-5 error** is the fraction of images whose true class is outside the five highest scores. A true class ranked fourth is a top-1 miss and a top-5 hit. The **ensemble** here averages predictions from several CNNs before ranking them.

> [!warn] Reading 15.4% and “first”
> Table 2 of the paper reports ILSVRC 2012 **validation** top-5 error of 18.2% for one CNN and 15.4% for the seven-CNN ensemble. The ensemble's **test** error was 15.3%. The slide also says “first use of ReLU”. AlexNet helped popularise ReLU in CNNs, and section 3.1 of the paper itself cites earlier use of ReLU.

# An exam-style worked example

> [!ex] Problem
> A grayscale image $X$ is processed by one filter $K$ as printed (no flip), with bias 1, stride 1 and no padding. Apply ReLU and then $3\times3$ max pooling with stride 3 and no padding. Call the pooled value $h$.
> $$
> X=\begin{bmatrix}1&2&0&1\\0&3&1&2\\2&0&7&0\\1&2&0&3\end{bmatrix},
> \qquad K=\begin{bmatrix}1&0\\0&-1\end{bmatrix}.
> $$
> (a) Give the maps before and after ReLU and find $h$.
> (b) A sigmoid neuron takes $h$ with $w=0.5$, $b=-2.5$. Count all parameters, including biases, and find the receptive field of $h$.
> (c) For $t=1$, $E=\tfrac12(t-o)^2$ and $\eta=0.2$, compute $net,o,E,\delta$ and update only the sigmoid neuron.
> (d) Using the original weights, find $\partial E/\partial h$. Which entry of the pre-ReLU map receives this gradient?

## Solution

**(a)** Each dimension has $4-2+1=3$ cells. At each position subtract the bottom right of the patch from the top left and add 1. The first cell is $1-3+1=-1$. The last is $7-3+1=5$.

$$
\begin{bmatrix}-1&2&-1\\1&-3&2\\1&1&5\end{bmatrix}
\xrightarrow{\mathrm{ReLU}}
\begin{bmatrix}0&2&0\\1&0&2\\1&1&5\end{bmatrix}
\xrightarrow{\mathrm{max}} h=5.
$$

![The lower right patch produces 5 and wins max pooling. On the way back only this pre-ReLU cell gets a nonzero gradient.](figures/cv18l-exam-en.svg)

**(b)** CONV has $2^2+1=5$ parameters, including the two weights currently equal to 0. ReLU and max pooling have 0. The last neuron has 2. Total 7. After CONV, $r=2,j=1$. After pooling, $r=2+(3-1)1=4$. The theoretical receptive field is the whole $4\times4$ image.

**(c)** $net=0.5\cdot5-2.5=0$, $o=0.5$, $E=0.125$.

$$
\begin{aligned}
\delta&=(1-0.5)0.5(1-0.5)=0.125,\\
w'&=0.5+0.2\cdot0.125\cdot5=0.625,\\
b'&=-2.5+0.2\cdot0.125=-2.475.
\end{aligned}
$$

Check with the same $h$. We have $net'=0.625\cdot5-2.475=0.65$, so $o'\approx0.657$, closer to 1.

**(d)** $\partial E/\partial net=-\delta$ and $\partial net/\partial h=w$. Thus $\partial E/\partial h=-0.125\cdot0.5=-0.0625$. Max sends all of it to row 3, column 3 (counting from 1). At 5 the ReLU derivative is 1, so this cell receives $-0.0625$. The other eight receive 0.

> [!warn] Common mistakes
> - Using the perceptron's $t-o$ directly as the sigmoid $\delta$ for squared error.
> - Reading $w_{ji}$ backwards or using an updated weight for a hidden delta.
> - Subtracting again after defining $\delta=-\partial E/\partial net$.
> - Forgetting biases or counting one per pixel instead of one per filter.
> - Dropping the floor, missing the initial placement or padding only one side.
> - Using the new $j$ to compute $r$ for the current layer.

# Five self-check questions

Work these out on paper before opening the solutions.

1. A perceptron returns 1 for $net\ge0$. Start at $(w_1,w_2,b)=(-1,0,0)$ with $\eta=0.5$. Process $(2,-1)$ with target 1 and then $(1,1)$ with target 0. Give both updates and check both predictions afterwards.
2. A hidden neuron has $net=0$ and sends its output to two neurons with weights $2,-1$ and deltas $0.0625,0.25$ respectively. Find its delta for sigmoid and for tanh. What would happen with ReLU if $net=-2$ and the downstream deltas stayed the same?
3. All neurons in a 2–2–1 network are sigmoid, with no biases. Take $x=(2,1)$, hidden weight rows $(0.5,-1)$ and $(-0.25,0.5)$, output weights $(1,-1)$, target 1, half squared error and $\eta=1$. Compute all outputs, deltas and new weights.
4. A $32\times29\times4$ input goes through 12 ordinary $5\times5$ filters with stride 2, padding 1 and biases, then $3\times3$ max pooling with stride 2 and no padding. Give both shapes, the total parameter count, final receptive field and jump. Use floor throughout.
5. AlexNet CONV5 takes 384 channels and produces 256 with $3\times3$ filters. Count parameters with biases for one group and for two equal groups. Now replace FC8 by a five-class linear layer on 4096 features. If all other parameters are frozen (held fixed), how many parameters can change?

> [!sol] Question 1
> $net=-2$, $o=0$. Add $0.5(2,-1,1)=(1,-0.5,0.5)$ to reach $(0,-0.5,0.5)$.
> The next example has $net=-0.5+0.5=0$, hence $o=1$. Subtract $0.5(1,1,1)$ to get $(-0.5,-1,0)$. The new $net$ values are $-1+1=0$ and $-0.5-1=-1.5$. The outputs are 1 and 0, both correct.

> [!sol] Question 2
> The two branches give $2(0.0625)-0.25=-0.125$. At 0 the sigmoid derivative is $0.25$, so $\delta_h=-0.03125$. Tanh gives $o_h=0$ and derivative $1-0^2=1$, so $\delta_h=-0.125$. At $-2$ the ReLU derivative is 0, hence $\delta_h=0$.

> [!sol] Question 3
> The hidden sums are $0.5(2)-1=0$ and $-0.25(2)+0.5=0$, so both outputs equal $0.5$. The final neuron has $net=0.5-0.5=0$, $o=0.5$, $E=0.125$.
> $\delta_O=0.5\cdot0.25=0.125$. With the old weights $1,-1$, the hidden deltas are $0.25(1)0.125=0.03125$ and $0.25(-1)0.125=-0.03125$.
> Each output weight increases by $0.125\cdot0.5=0.0625$, giving $(1.0625,-0.9375)$. Add $(0.0625,0.03125)$ to the first hidden row and subtract it from the second. The new rows are $(0.5625,-0.96875)$ and $(-0.3125,0.46875)$.

> [!sol] Question 4
> CONV has $W_2=\lfloor29/2\rfloor+1=15$, $H_2=26/2+1=14$, giving $15\times14\times12$. The parameter count is $(25\cdot4+1)12=1212$.
> POOL gives $12/2+1=7$ and $\lfloor11/2\rfloor+1=6$, hence $7\times6\times12$, with no added parameters. After CONV, $(r,j)=(5,2)$. After POOL, $r=5+2\cdot2=9$, $j=2\cdot2=4$. Each cell sees $9\times9$ with 4 pixels between adjacent centres.

> [!sol] Question 5
> One group gives $(9\cdot384+1)256=884992$. With two groups each filter reads just $384/2=192$ channels, so we get $(9\cdot192+1)256=442624$. Both have 256 biases.
> Only the new FC layer is trainable. Each class needs 4096 weights and one bias, so $4097\cdot5=20485$ parameters can change.

# Memory card

| Concept | Remember |
|---|---|
| Generic features | Test reuse on another task |
| Perceptron | $o=\operatorname{step}(w^\top x+b)$, correction $\eta(t-o)x_i$ |
| MLP | Hidden nonlinearity allows nonlinear decisions |
| Step | Zero derivative away from the jump, undefined there |
| Sigmoid, tanh | Derivative $o(1-o)$, $1-o^2$ |
| ReLU | $\max(0,net)$, slope 0 on the negative side, 1 on the positive |
| Backward | Multiply by local gradients, sum returning branches |
| Sigmoid, squared error | $\delta_k=(t_k-o_k)o_k(1-o_k)$ |
| Hidden sigmoid | $\delta_h=o_h(1-o_h)\sum_k w_{kh}\delta_k$ |
| Update | $\Delta w_{ji}=\eta\delta_j x_{ji}$, $\Delta b_j=\eta\delta_j$ |
| Momentum | Add $\alpha$ times the previous update |
| CONV | Local connectivity, weight sharing |
| Output width | $\lfloor(W-F+2P)/S\rfloor+1$ |
| CONV parameters | $(F^2D_1+1)M$ for $M$ ordinary filters |
| Max / average pooling | Preserve channels, 0 parameters |
| Receptive field | $(r,j)\to(r+(F-1)j,jS)$ |
| FC | $(n+1)m$ for $n$ inputs and $m$ outputs |
| AlexNet | 5 CONV, 3 FC. POOL3 gives $6\times6\times256$ |

# Going further: the gradient of a shared filter

This section is outside the lecturer's syllabus and is not examined.

In the MLP we computed a gradient for one connection. In a CNN the same weight appears at many positions. Imagine making a temporary copy at each position in the forward pass and summing the gradients back to the original in the backward pass.

Slide a filter $[a,b]$ with bias $c$ on $[1,2,3]$, stride 1 and no padding. The two pre-activation outputs are $u=a+2b+c$ and $v=2a+3b+c$. Suppose $\partial E/\partial u=2$ and $\partial E/\partial v=-1$. A small increase in $a$ raises $u$ by that amount and $v$ by twice as much. Thus

$$
\begin{aligned}
\partial E/\partial a&=2(1)-1(2)=0,\\
\partial E/\partial b&=2(2)-1(3)=1,\\
\partial E/\partial c&=2(1)-1(1)=1.
\end{aligned}
$$

The two positions disagree about $a$ and cancel exactly. Each weight was used twice and receives **one** update after summation.

# Going further: transfer learning

This section is outside the lecturer's syllabus and is not examined.

Return to the bicycle photos. Suppose we have few labelled images for three classes, bicycles, motorbikes and cars. **Transfer learning** reuses what a network has learned on a different task. Early layers may already detect edges and colours useful for many objects. Later layers tend to be more specific to the old classes.

1. Take AlexNet already trained on ImageNet (**pretrained**). Use the same image preprocessing as in pretraining. Remove FC8 and take the 4096 values after the FC7 ReLU as features.
2. **Fixed feature extractor**. Freeze the retained layers, meaning their parameters stay fixed. We can precompute the vector for each image with dropout off. Train a new classifier with $(4096+1)3=12291$ parameters.
3. **Fine-tuning**. Try updating some of the later layers too, usually with a smaller learning rate for the pretrained part. Compare on validation data to decide how many layers to unfreeze. Keep the test set separate until the end.

To find the **location** of each vehicle we also need spatial structure. We can keep a full feature map from the convolutional layers and feed it to a bounding box predictor. The shared feature extractor is often called the **backbone**. The task-specific predictor is the **head**.

# Going further: residual connections in ResNet

This section is outside the lecturer's syllabus and is not examined.

Suppose a block of layers needs to change its input $x$ only slightly. How can it preserve $x$ without learning to copy every number? In ResNet one branch computes a correction $F(x)$ and a **shortcut** carries $x$ directly to the addition. At that sum, before any subsequent activation, we have

$$
y=x+F(x).
$$

For $x=(2,3)$ and $F(x)=(-0.5,1)$ we get $y=(1.5,4)$. If $F(x)=0$ the sum is the identity. Elementwise addition requires matching shapes. If channel counts differ, a $1\times1$ convolution can project the shortcut, with a suitable stride if downsampling is needed.

For a scalar, backward gives $\frac{dE}{dx}=\frac{dE}{dy}(1+F'(x))$. The 1 comes from the shortcut. Even if $F'(x)=0$, the gradient arriving at the sum still passes through this path unchanged. The same addition appears in Transformers.

# Further reading

- Stanford CS231n, [Backpropagation](https://cs231n.github.io/optimization-2/), [Neural Networks](https://cs231n.github.io/neural-networks-1/), [Convolutional Neural Networks](https://cs231n.github.io/convolutional-networks/) and [Transfer Learning](https://cs231n.github.io/transfer-learning/).
- Y. LeCun et al. [Backpropagation Applied to Handwritten Zip Code Recognition](https://ieeexplore.ieee.org/abstract/document/6795724). Neural Computation, 1989.
- Y. LeCun, L. Bottou, Y. Bengio, P. Haffner. [Gradient-Based Learning Applied to Document Recognition](https://proceedingsoftheieee.ieee.org/gradient-based-learning-applied-to-document-recognition/). Proceedings of the IEEE, 1998. LeNet-5.
- A. Krizhevsky, I. Sutskever, G. E. Hinton. [ImageNet Classification with Deep Convolutional Neural Networks](https://papers.nips.cc/paper_files/paper/2012/file/c399862d3b9d6b76c8436e924a68c45b-Paper.pdf). 2012. See Figure 1, section 3.5 and Table 2.
- K. He, X. Zhang, S. Ren, J. Sun. [Deep Residual Learning for Image Recognition](https://arxiv.org/abs/1512.03385). CVPR 2016.
