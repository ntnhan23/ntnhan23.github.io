---
title: "CV 11: GANs"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, GANs"
summary: "This lesson covers the generator, discriminator, minimax game, JS divergence, training, mode collapse, GAN variants, applications and evaluation."
lang: "en"
translation: "cv/11-gans"
twin: "yes"
---

Give a CNN a handwritten digit and it reads out a 7. Now ask the machine to **write** a page of sevens. Some should slant, some should stand upright and some should have a crossbar. We have pages of examples but no single correct answer for any blank square. This lesson shows how a GAN learns from those examples, how to train its two networks and how to check whether it keeps writing the same seven.

> [!key] What you need
> **The lecturer will not examine GANs.** The levels are for self-study. At level A you should be able to compute by hand, B means understand and remember, C means read once. Review [0.3](/learn/cv/0-3-probability-statistics) for probability, expectation and Bayes rule, [0.4](/learn/cv/0-4-machine-learning-basics) for losses, sigmoid, cross-entropy and gradient descent, and [8](/learn/cv/8-neural-networks-cnn) for CNNs and backpropagation. The Wasserstein section reuses the Earth Mover's Distance from [5](/learn/cv/5-similarity-measures).

> [!tip] Roadmap
> Start with sampling. Follow an image through both networks, work out the best possible score and trace the gradient back. Training failures lead us to the variants (each repairs one failure), applications and ways to measure quality and diversity. The core to read carefully runs from the start to the end of the non-saturating loss. Read the level C parts once for the overall picture. After the memory card we look at what changes when we mix real and fake images in unequal proportions.

# Generative models (level B)

Call the image $x$ and its class label $y$. A **discriminative model** such as a CNN classifier estimates $p(y\mid x)$. For one image it might give $p(y=7\mid x)=0.98$. That still leaves us wondering which pixels to ink in a new image.

A **generative model** learns to describe or sample from a distribution close to the real distribution $p_{\rm data}$. For an arbitrary digit, sample from $p_{\rm model}(x)$. To request a seven we need **conditional generation**, sampling from $p_{\rm model}(x\mid y=7)$. We start with the simplest case, a dataset containing only sevens.

Even a $28\times28$ grayscale image has $784$ interdependent values. Picking each pixel independently can break a stroke. We only see examples. We have no table of how often every combination of 784 values occurs across all handwriting.

- **Explicit density**. The model defines $p_{\rm model}(x)$. An autoregressive model multiplies conditional probabilities, such as the probability of the second pixel given the first. A normalizing flow uses an invertible change of variables. In a variational autoencoder (VAE) we train an encoder and decoder with a lower bound on log likelihood called the ELBO.
- **Implicit model**. A GAN gives us a direct way to sample. We can generate 100 images and count the crossed sevens even though the network supplies no likelihood for a given image.
- **Diffusion**. The model learns to reverse a gradual noising process. To generate an image we usually start with noise and denoise in several steps. If we split models into explicit and implicit, this family sits on the explicit density branch, next to the VAE.

We want three things at once: **fidelity** (each image looks real), **coverage** (the full range of handwriting styles) and fast sampling. Xiao et al. (2022) compare three model families on exactly these criteria and call this the *generative learning trilemma*: no family wins on all three so far.

| Criterion | VAE | GAN | Diffusion |
|---|---|---|---|
| Core idea | Encoder and decoder trained with the ELBO | Generator trained against a discriminator | Learn to reverse a noising process |
| Sample quality | Often blurry | Sharp | Sharp |
| Coverage | Good | Weaker, risk of mode collapse | Good |
| Sampling speed | Fast, one forward pass | Fast, one forward pass | Slow, many denoising steps |
| Training | Stable | Unstable, needs tricks | Stable |

The table describes tendencies of typical configurations, not a law. It also says why this lesson is worth studying although diffusion leads on quality: GANs are still used where an image must come out of one forward pass, and the adversarial loss appears inside many other models. The rest of the lesson follows the GAN line: the two networks, the objective, the training procedure, the usual failures, then the variants that repair each failure.

# Generator and discriminator (level B)

How can we sample from a distribution that we cannot write down? A computer draws simple random numbers easily, for example standard normal ones. The idea of an implicit model is to draw such a random vector $z$ and pass it through a network $G$. A network is a fixed function, so all the randomness of the image comes from $z$. Two different $z$ give two different images.

What remains is to teach $G$ so that its images follow the same distribution as real ones. The difficulty is that no target image exists for a given $z$, so we cannot compare pixels with a target as the losses in lesson 0.4 do. We can only ask a more general question: looking at an image, can one tell whether it is real or fake? That question is a classification problem, and we already know how to train a classifier.

In their 2014 paper, Goodfellow and colleagues compare the two players to counterfeiters and police. Each time the police discover a new tell, the counterfeiters have to adapt. A **Generative Adversarial Network** (GAN) gives those roles to two neural networks.

> [!def] The two networks
> - The **generator** $G$ takes a latent vector $z$, a list of random numbers from a prior $p_z$, for example $z\sim\mathcal N(0,I)$ with independent standard normal entries. It outputs a fake image $\tilde x=G(z)$. Repeated draws of $z$ give images with distribution $p_g$.
> - The **discriminator** $D$ takes one image and estimates the probability that it came from the real source. When training $D$, real images have label 1 and fakes have label 0. The output $D(x)$ lies in $[0,1]$.

![Both images are sevens. The same D scores the source of each image. The gradient travels back through D to G.](figures/cv21a-game-en.svg)

In the basic GAN, $G$ never sees a real target image for a particular $z$. If $D$ detects an unnaturally uniform crossbar, its gradient can tell $G$ how to change the stroke. Once training is over, draw $z$ and run $G$ alone.

# Minimax objective (level A)

## From a pair of images to a distribution

First we need a number that says how well $D$ is judging. On a real image the probability $D$ gives the correct label is $D(x)$. On a fake it is $1-D(G(z))$. If the two judgements are treated as independent, the probability of getting both right is the product of those two numbers. Take the log to turn the product into a sum, as with the log likelihood in lesson 0.4. The sum of the two logs is the score of $D$. It is never positive, and closer to 0 is better. Negating the score gives the sum of the two binary cross-entropy losses. We use natural logs throughout.

> [!ex] By hand
> If $D(x)=0.8$ and $D(G(z))=0.1$, the score is $\log 0.8+\log 0.9\approx-0.329$. Guessing $0.5$ twice gives $2\log 0.5\approx-1.386$. The first score is higher. Flip the sign and the first loss is smaller.

Take a separate expectation over each source and add them, giving the sources equal weight. $D$ wants a high score. With $D$ fixed, $G$ can only change the second term. Lowering that term requires raising $D(G(z))$. This gives the following **minimax game**.

$$
\begin{aligned}
&\min_G\max_D V(D,G),\\
V(D,G)={}&\mathbb E_{x\sim p_{\rm data}}\log D(x)\\
&+\mathbb E_{z\sim p_z}\log(1-D(G(z))).
\end{aligned}
$$

Read the formula from the inside out. For a given $G$, $D$ picks the scoring rule that makes $V$ as large as possible. $G$ wants that largest value to be as small as possible. The next two parts solve exactly these two steps: find the best $D$ for one $G$, then see which quantity $G$ is really reducing.

## Optimal discriminator for a fixed G

Mix four real images with four fakes. Among the crossed sevens, three are real and one is fake. Seeing only the crossbar, we would guess a probability of $3/4$ for real. We can prove that this choice also maximizes $V$.

![A is a crossed seven and B is a plain seven. At A, three real parts and one fake give a peak at d = 0.75.](figures/cv21b-optimum-en.svg)

Consider a world with just two images $A,B$. Write $p=p_{\rm data}$ and $q=p_g$. Drawing $z$ and taking $G(z)$ is exactly sampling an image from $q$. We can group both terms by the same $x$.

$$
V=\sum_x [p(x)\log D(x)+q(x)\log(1-D(x))].
$$

For continuous densities replace the sum by an integral. Suppose $D$ can choose a value independently at each $x$. Set $a=p(x)$, $b=q(x)$ and $d=D(x)$. We have a function of just one variable to maximize.

$$
\begin{aligned}
h(d)&=a\log d+b\log(1-d),\\
h'(d)&=\frac{a}{d}-\frac{b}{1-d},\\
h''(d)&=-\frac{a}{d^2}-\frac{b}{(1-d)^2}.
\end{aligned}
$$

When $a,b>0$, the second derivative is negative on $(0,1)$, so the point with $h'=0$ is the unique maximum. Cross multiplication gives $a(1-d)=bd$, hence $a=(a+b)d$.

$$
\boxed{D^*(x)=\frac{p_{\rm data}(x)}{p_{\rm data}(x)+p_g(x)}}
$$

This formula is Bayes rule from lesson 0.3. The two sources have equal priors, and $D^*(x)$ is the posterior of the real source after seeing $x$. If only real images occur at $x$, choose $1$. If only fakes occur, choose $0$. In these two boundary cases we use the convention $0\log 0=0$. In the example, $p=(0.75,0.25)$ and $q=(0.25,0.75)$, so $D^*(A)=0.75$ and $D^*(B)=0.25$. $G$ produces too many plain sevens.

> [!warn] Course lecture: “everywhere”
> At $p_g=p_{\rm data}$ the part of the lecture that finds $D^*$ says $D^*=1/2$ everywhere. More precisely the formula forces $D^*=1/2$ wherever $p+q>0$. When both vanish the ratio is $0/0$. We may choose $1/2$ there, but another value leaves $V$ unchanged for this fixed $G$.

## Jensen-Shannon divergence (level B)

Now let $D$ always give its best response, and substitute $D^*$ into $V$ to see which quantity is left for $G$ to reduce. Let $m=(p+q)/2$, the distribution obtained by choosing the two sources with equal probability. Then $D^*=p/(2m)$ and $1-D^*=q/(2m)$. Split each log: $\log\frac{p}{2m}=\log\frac pm-\log 2$, and likewise for $q$. Since $\sum_x p(x)=1$ and $\sum_x q(x)=1$, the two $-\log 2$ parts add up to $-2\log 2$.

$$
\begin{aligned}
V(D^*,G)={}&-2\log 2\\
&+\sum_x p(x)\log\frac{p(x)}{m(x)}\\
&+\sum_x q(x)\log\frac{q(x)}{m(x)}.
\end{aligned}
$$

The first sum is the **Kullback-Leibler divergence** $\mathrm{KL}(p\|m)$, the average log ratio under draws from $p$. KL is nonnegative and vanishes exactly when the two distributions agree. Averaging the two KL divergences to the same $m$ gives the **Jensen-Shannon divergence** (JS).

$$
\begin{aligned}
\mathrm{JS}(p,q)&=\tfrac12[\mathrm{KL}(p\|m)+\mathrm{KL}(q\|m)],\\
V(D^*,G)&=-\log 4+2\,\mathrm{JS}(p,q).
\end{aligned}
$$

This quantity is also written as $\mathrm{JSD}(p_{\rm data}\,\|\,p_g)$. JS is symmetric in the two distributions, nonnegative, zero exactly when $p=q$, and never larger than $\log 2$. So $V(D^*,G)$ lies between $-\log 4$ and $0$. Lowering $V(D^*,G)$ is the same as lowering JS, which pulls $p_g$ towards $p_{\rm data}$.

> [!ex] By hand with two kinds of seven
> $m=(0.5,0.5)$. Swapping the two bins leaves the KL values equal. Each is $0.75\log 1.5+0.25\log 0.5\approx0.1308$. Thus $\mathrm{JS}\approx0.1308$ and $V(D^*,G)\approx-1.1247$.
> If $G$ matches the real ratio of $3:1$, JS falls to zero and $V$ falls to $-\log 4\approx-1.3863$. Seeing the crossbar no longer helps identify the source.

The value $-\log 4$ is the global minimum of $\max_D V$, reached exactly when $p_g=p_{\rm data}$, if $G$ can represent $p$. The result of [Goodfellow et al.](https://arxiv.org/pdf/1406.2661) assumes an optimal $D$. A training step with an imperfect $D$ need not reduce JS.

# Training loop (level B)

We do not have tables of $p_g$ and $p_{\rm data}$ to plug into $D^*$. We can sample from both. Replace each expectation by an average over a **minibatch**, a small group of examples. From here on $m$ counts samples per source.

![Step 1 draws two batches. Step 2 updates only D. Step 3 draws fresh noise. Step 4 holds the weights of D fixed but passes gradients through D to G.](figures/cv21c-training-en.svg)

1. Draw $m$ real images $x_i$ and $m$ vectors $z_i$. Make $\tilde x_i=G(z_i)$.
2. **Update D**. Detach the fake images from the computation graph of $G$, treating them as fixed inputs. Use gradient ascent to increase the following average score. With a gradient descent optimizer minimize $L_D=-\hat V$.

$$
\hat V=\frac1m\sum_{i=1}^m
[\log D(x_i)+\log(1-D(\tilde x_i))].
$$

3. Draw $m$ fresh vectors $z'_i$. Run them through $G$ and the updated $D$.
4. **Update G**. Hold the weights of $D$ fixed. We still need the derivative of $D$ with respect to its input image to backpropagate into $G$. The minimax rule applies gradient descent to the part that depends on $G$.

$$
L_G^{\rm MM}=\frac1m\sum_i\log(1-D(G(z'_i))).
$$

Repeat. Steps 1 and 2 can run $k$ times per update of $G$. For $k=1$, $m=2$, suppose $D$ gives real images $0.8,0.9$ and fakes $0.2,0.1$. The four logs then sum to $2(\log 0.8+\log 0.9)$. Dividing by $m=2$ gives $\hat V=\log 0.8+\log 0.9\approx-0.329$. Divide by $m$ and not by $2m$, because $V$ is the sum of two averages, one per source.

## Non-saturating generator loss (level A)

Step 4 above has a weakness that shows up exactly when $G$ most needs to learn. At first $G$ may draw only smudges. $D$ spots a fake at once, so $D(G(z))$ is close to 0. We want to know how much a small change in the output of $G$ can still affect the loss. Let $s$ be the **logit**, the number just before the sigmoid of $D$, and $t=\sigma(s)=D(G(z))$. The chain rule multiplies the derivative with respect to $t$ by $dt/ds=t(1-t)$.

$$
\frac{d\log(1-t)}{ds}
=\frac{-1}{1-t}t(1-t)=-t.
$$

For $t$ near zero the gradient almost disappears at this step. This is **saturation**. Goodfellow and colleagues proposed having $G$ maximize $\log t$, or equivalently minimize the **non-saturating loss**. We score a fake with target 1 on the turn of $G$.

$$
\begin{aligned}
L_G^{\rm NS}&=-\mathbb E_z\log D(G(z)),\\
\frac{d(-\log t)}{ds}&=-\frac1t t(1-t)=t-1.
\end{aligned}
$$

![Magnitude of the logit derivative when D gives a fake score t. Near t = 0 the minimax signal is weakest and the non-saturating signal is strongest.](figures/cv21d-gradient-en.svg)

> [!ex] By hand
> At $t=0.01$ the two derivatives are $-0.01$ and $-0.99$. Both push $s$ up under gradient descent, but their magnitudes at the logit differ by a factor of $99$. To reach the weights of $G$ we still multiply by the derivatives along the path through $D$ and $G$.

> [!warn] Course lecture: loss signs in the training algorithm
> In the GAN training algorithm of the lecture, step 4 shows the minimax formula, as in Algorithm 1 of the paper. The side note next to it is what is used in practice. “Maximize $\log D(G(z))$” and “minimize $-\log D(G(z))$” describe the same update. Both minimax and non-saturating training share the ideal equilibrium $p_g=p_{\rm data}$, $D=1/2$. The JS identity above applies to minimax with $D^*$. It does not compute $L_G^{\rm NS}$.

# Training dynamics and mode collapse (level B)

At a **Nash equilibrium** neither player can improve on its own with the other held fixed. If $p_g=p_{\rm data}$, choosing $D=1/2$ everywhere is optimal. With that $D$, every output of $G$ gets the same score. Conversely, an untrained $D$ might also return $1/2$. Two more points are worth remembering. Gradient descent on a minimax game can oscillate around the equilibrium instead of converging. And the losses are not a progress bar: a falling $G$ loss can mean better samples or simply a weaker $D$. So inspect samples and metrics such as FID, covered at the end of the lesson.

## Mode collapse

A **mode** is a peak of a distribution. A standard example uses eight Gaussian clusters arranged in a ring. During one update of $G$ with $D$ held still, $G$ is rewarded only for fooling the current $D$. Nothing in that update asks the images to differ from each other. If $D$ temporarily gives high scores near one cluster, many different $z$ can be drawn to it. Each point looks plausible but the set misses seven clusters. This is **mode collapse**. With faces, we would see the same face again and again.

![Each panel has 64 points. Real data have eight clusters and G produces only one. Individual points fit but coverage is poor.](figures/cv21e-modes-en.svg)

**Minibatch discrimination** lets $D$ compare examples in a batch to detect repetition. An **unrolled GAN** simulates a few updates of $D$ so $G$ can anticipate its response. Another approach changes the objective, as in WGAN-GP below. None guarantees freedom from collapse.

## Instability and vanishing gradients

As $D$ catches up, $G$ may jump to another cluster and later return to the first. Each player is chasing a moving target. This is **oscillation**. With a weak $D$, the loss of $G$ may drop simply because $D$ has become easier to fool.

If the sources have disjoint supports, $D^*$ separates them perfectly. Each correct-label log is $\log 1=0$. The identity above gives $V=0$ and hence $\mathrm{JS}=\log 2$. Moving the fake cluster closer without overlap leaves JS unchanged. Also, if $D$ is nearly flat around fakes, even the non-saturating loss may give $G$ little indication of where to move.

| Technique | What changes |
|---|---|
| Adam | DCGAN uses learning rate $0.0002$ and $\beta_1=0.5$ for the running gradient average |
| TTUR | The two time-scale update rule gives $D$ and $G$ distinct learning rates. A larger one for $D$ is a common choice |
| Spectral normalization | Divide a weight matrix by its largest singular value to limit amplification |
| One-sided label smoothing | Change the real target from $1$ to $0.9$ and leave the fake target at $0$ when training $D$ |

# Map of GAN variants (level C)

Each variant in the rest of the lesson was made to repair one specific problem met above. The following table is a map to keep us oriented. Read the first column first, then the model name.

| Problem | Variant | Key idea |
|---|---|---|
| Unstable training of CNN GANs | DCGAN (2016) | Architecture guidelines for convolutional GANs |
| No control over the output | cGAN (2014) | Give a label or input $y$ to both $G$ and $D$ |
| Vanishing gradients, mode collapse | WGAN, WGAN-GP (2017) | Wasserstein distance with a 1-Lipschitz critic |
| Paired image translation | Pix2Pix (2017) | cGAN plus an L1 loss, PatchGAN |
| Unpaired image translation | CycleGAN (2017) | Two GANs plus a cycle-consistency loss |
| High resolution, style control | ProGAN (2018), StyleGAN (2019 to 2021) | Progressive growing, style-based generator |
| Scale and diversity on ImageNet | BigGAN (2019) | Large batches, class conditioning, truncation trick |

Years follow the publication venue. That is why DCGAN is listed as 2016 although its arXiv version dates from 2015.

# DCGAN and conditional GAN (level B)

## DCGAN

Neighbouring pixels in an image often lie on the same stroke. A **Deep Convolutional GAN** (DCGAN) exploits this with convolutions in both networks. In the standard DCGAN architecture, $G$ turns 100 numbers into a small feature block and grows it to $64\times64\times3$, or 12,288 values.

![DCGAN doubles each side four times. In a cGAN both G and D know the requested digit is seven.](figures/cv21f-control-en.svg)

- $G$ upsamples by transposed convolution, uses ReLU in hidden layers and tanh at the output. Scale real images to the same range $[-1,1]$.
- $D$ downsamples by strided convolution and uses LeakyReLU to retain a gradient on the negative side. Both avoid fully connected hidden layers. Use batch normalization in many layers, omitting it at the output of $G$ and input of $D$.

In the DCGAN experiments the difference between average latent vectors for smiling and neutral faces could add a smile to another face. This direction emerges empirically in latent space. No coordinate is reserved for smiles in advance.

## Conditional GAN (cGAN)

Now train on all ten MNIST digits. To request a seven, supply the condition $y=7$ to **both** networks. $G(z,y)$ draws the digit. $D(x,y)$ sees the image and the request. If only $G$ sees $y$, a beautiful three could fool $D$ when we asked for seven.

Draw a real pair $(x,y)$ from the dataset. For a fake pair draw $y$ from the same label distribution and $z$ independently. Keep the minimax rule.

$$
\begin{aligned}
V_{\rm cGAN}={}&\mathbb E_{x,y}\log D(x,y)\\
&+\mathbb E_{z,y}\log(1-D(G(z,y),y)).
\end{aligned}
$$

One can also write $G(z\mid y)$ to emphasize conditioning. Change $z$ while keeping $y=7$ to check whether the generator can produce different handwriting styles.

# WGAN and WGAN-GP (level B)

## Wasserstein distance

In the vanishing gradients part, JS was stuck at $\log 2$ whenever the two sources were disjoint, whether near or far. $G$ could move its images closer and the measure would not notice. We need a measure that knows how far apart the two clusters are. [Lesson 5](/learn/cv/5-similarity-measures) already had one for comparing histograms: the Earth Mover's Distance.

Imagine all real probability at 0 and all fake probability at 2. To turn the fake distribution into the real one we must move one unit of mass two units of distance. The **Wasserstein-1 distance**, or **Earth-Mover distance**, is the minimum transport cost, with each portion charged its mass times the distance moved. Moving the fake point from 2 to 1 cuts the cost from 2 to 1 while JS stays at $\log 2$.

![On the same axis W₁ measures the distance to move. WGAN-GP checks the gradient at a point on the real-to-fake segment.](figures/cv21g-transport-en.svg)

WGAN uses an equivalent calculation. A **critic** $f$ gives a real-valued score with no sigmoid. To put score differences on a distance scale, restrict $f$ to be **1-Lipschitz**, meaning $\lvert f(u)-f(v)\rvert\le\|u-v\|_2$. The difference in mean scores then cannot exceed the transport cost. The dual formulation of Wasserstein-1 says that the tightest such bound equals the distance.

$$
W_1(p,q)=\sup_{\|f\|_{\rm Lip}\le1}
\left(\mathbb E_p f(x)-\mathbb E_q f(\tilde x)\right).
$$

In our example $f(u)=-u$ attains exactly $0-(-2)=2$. The critic tries to widen the gap. $G$ tries to raise fake scores by minimizing $-\mathbb E_z f(G(z))$. To keep the critic close to the Lipschitz condition, the original WGAN used weight clipping, forcing every critic weight into $[-0.01,0.01]$ after each update. This is simple but can limit the critic's flexibility and slow training. The WGAN paper also reports a benefit: the critic loss tracks sample quality, so it can be used to monitor training.

## Gradient penalty

WGAN-GP drops clipping. Draw $\epsilon$ uniformly from $[0,1]$ and set $\hat x=\epsilon x+(1-\epsilon)\tilde x$. To write a critic loss for minimization, negate the gap and add a penalty on the slope at $\hat x$. Many texts write the critic as $D$ instead of $f$. The formula is the same.

$$
\begin{aligned}
L_f={}&\mathbb E_q f(\tilde x)-\mathbb E_p f(x)\\
&+\lambda\mathbb E_{\hat x}(\|\nabla_{\hat x} f(\hat x)\|_2-1)^2.
\end{aligned}
$$

> [!ex] By hand
> With $x=0$, $\tilde x=2$ and $\epsilon=0.25$ we get $\hat x=1.5$. For gradient norm $1.4$ and $\lambda=10$, the penalty contribution is $10(1.4-1)^2=1.6$. WGAN-GP uses Adam, five critic steps per $G$ step and avoid batch normalization in the critic because we need a gradient for each individual sample.

> [!warn] Course lecture: two shortcuts about WGAN
> The WGAN and WGAN-GP part of the lecture takes two shortcuts. Read “smooth” as the possibility of a useful signal even without overlap. In the point example $W_1=\lvert u\rvert$ has a corner at zero. Clipping only bounds weights. For a differentiable function, 1-Lipschitz requires gradient norm **at most** one everywhere. The penalty pushes the norm **towards** one at sampled points, also penalizing norms below one, and gives no global guarantee. Gulrajani et al. chose the target of one because the optimal critic has gradient norm one along the segments joining a real point to the fake point matched with it by the optimal transport plan. The critic gap estimates $W_1$ only to the extent that the critic is well optimized and satisfies the constraint.

# Image-to-image translation (level B)

> [!warn] Course lecture: scope of “G never sees real data directly”
> That statement, in the lecture's introduction to GANs, describes a basic GAN driven by noise and trained through $D$. When the condition is an image, $G$ receives a real image directly. With a paired target we can also compute a loss directly against that target.

## Pix2Pix with paired data

From a photo $y$ we can compute its edge map $x$. Each input now has a corresponding target in the dataset. To learn the reverse mapping, Pix2Pix uses $x$ as the condition. The notation **switches roles** here, so $y$ now denotes the target image. $D$ compares real pairs $(x,y)$ with fake pairs $(x,G(x))$.

- A **U-Net** downsamples and then upsamples. Skip connections carry features from encoder to decoder at matching scales to retain stroke positions. Pix2Pix uses dropout as a source of noise.
- **PatchGAN** produces a grid of scores. Each score sees a $70\times70$ patch of the pair. Patches can overlap. We average across the grid to judge local detail. This needs fewer parameters and works on images of any size.

A sharp photo with a misplaced window still disagrees with the target. We therefore add an L1 loss between $G(x)$ and the target to the cGAN objective to penalize pixel errors. The full objective is as follows, with $\lambda=100$.

$$
\begin{aligned}
G^*&=\arg\min_G\max_D\;L_{\rm cGAN}(G,D)+\lambda L_{L1}(G),\\
L_{L1}(G)&=\mathbb E\|y-G(x)\|_1.
\end{aligned}
$$

The two terms share the work. L1 keeps the structure and layout close to the target, but alone it gives blurry images, like the MSE in the super-resolution part below. The cGAN loss adds sharp detail. Using **mean absolute error** for the L1 term in these examples, errors of $0.2$ and $0.1$ in a two-pixel image contribute $100(0.2+0.1)/2=15$.

![Pix2Pix compares a generated window with its paired target. CycleGAN has two round trips. The summer and winter inputs can come from different places.](figures/cv21h-translation-en.svg)

## CycleGAN with unpaired data

Suppose we have a folder of horses $X$ and a folder of zebras $Y$. Comparing pixels of a random pair could penalize a horse for standing in exactly the right place in its original photo. CycleGAN uses two generators and two discriminators.

1. $G:X\to Y$ adds stripes. $D_Y$ compares $G(x)$ with real zebras. $F:Y\to X$ removes stripes. $D_X$ compares $F(y)$ with real horses.
2. To retain information about the actual input, translate back and compare with the starting image. Do this in both directions. This is **cycle consistency**.

$$
\begin{aligned}
L_{\rm cyc}={}&\mathbb E_x\|F(G(x))-x\|_1\\
&+\mathbb E_y\|G(F(y))-y\|_1,\\
L={}&L_{\rm GAN}(G,D_Y)+L_{\rm GAN}(F,D_X)\\
&+10L_{\rm cyc}.
\end{aligned}
$$

If the two cycles have mean L1 errors $0.1$ and $0.2$, the added term is $10(0.1+0.2)=3$. CycleGAN uses ResNet-style generators and two $70\times70$ PatchGANs as in Pix2Pix. The original paper also replaces the log in $L_{\rm GAN}$ with a least-squares loss for more stable training. Changes in colour, texture or season usually work. Large changes in shape, such as dog to cat, often fail.

> [!warn] Cycle consistency does not identify a unique pairing
> We often say that cycle consistency makes $G$ preserve pose and background. This is the intended effect. Suppose each domain contains two equally likely images. Swap the pairings and let $F$ undo the swap. The cycle loss is still zero even if the poses change.

# ProGAN, StyleGAN and BigGAN (level C)

A $1024\times1024$ face needs both correctly placed eyes and individual strands of hair. We can separate two problems: learning large structures first and controlling detail at each scale.

- **ProGAN** starts training at $4\times4$. Add layers to both $G$ and $D$ and fade in the new branch to avoid an abrupt change. After eight doublings of the side length, $4\times2^8=1024$.
- **StyleGAN** uses an eight-layer fully connected mapping network to turn a 512-element $z$ into a 512-element $w$. The synthesis network starts from a learned $4\times4\times512$ constant. At each layer a separate affine map converts $w$ to a scale and bias for **adaptive instance normalization** (AdaIN). AdaIN normalizes each channel within one image, then scales and shifts it. A normalized value of $0.5$, scale $2$ and bias $-0.3$ give $0.7$.

![In the first StyleGAN the same w passes through different affine maps. Each layer also gets separate noise for random details.](figures/cv21i-style-en.svg)

Coarse styles tend to affect pose and shape. Fine styles can change colours and textures. Per-pixel noise adds details such as freckles. **StyleGAN2** replaces AdaIN with weight modulation and demodulation to reduce droplet artifacts, adds path length regularization for more uniform image changes as $w$ moves and drops progressive growing. **StyleGAN3** limits aliasing so details such as hair move with the head instead of showing *texture sticking* to the pixel grid.

**BigGAN** scales up ImageNet training to batches of 2,048. The label controls batch normalization in $G$. A projection discriminator scores compatibility with a dot product between image features and a class embedding. Both networks use spectral normalization. At sampling time the **truncation trick** resamples individual entries of $z$ whose absolute values exceed a threshold. With threshold $1$, keep $0.4$ and redraw $-1.3$. A smaller threshold often raises fidelity at the expense of diversity.

The following table condenses the variants into advice on where to start.

| If you need | Start with | Why |
|---|---|---|
| A simple baseline to learn GANs | DCGAN | Small, fast, easy to debug |
| Stable training on a new dataset | WGAN-GP or a $D$ with spectral normalization | Smoother loss, fewer collapses |
| Control by a label | cGAN, BigGAN-style conditioning | Label goes to both $G$ and $D$ |
| Translation with paired data | Pix2Pix | L1 plus adversarial loss |
| Translation without pairs | CycleGAN | Cycle consistency |
| High-quality faces, latent editing | StyleGAN2, StyleGAN3 | A $w$ space that is easy to steer, pretrained models available |

# Applications (level C)

When the data type changes, check two things. What structure must $G$ produce, and can a gradient from $D$ pass back through it?

## 1D signals

**WaveGAN** uses 1D transposed convolutions with length-25 kernels and stride 4 to generate a waveform. At 16 kHz, 16,384 samples last $16384/16000=1.024$ seconds. Phase shuffle randomly shifts features of $D$ by a few samples to make repetitive upsampling artifacts a less reliable cue. **SpecGAN** generates a spectrogram, an image of energy across time and frequency, then converts it back to sound.

For time series, two sequences with the same histogram can have different rhythms. **TimeGAN** learns to encode and recover sequences, adding a supervised loss for the next step in latent space. For evaluation one can use **TSTR** (Train on Synthetic, Test on Real): train a predictor on synthetic sequences and test it on held-out real ones. It was proposed by RCGAN (Esteban et al., 2017) for medical signals. Synthetic sequences such as ECG are used to augment small, imbalanced medical datasets.

A **vocoder** takes a mel-spectrogram, whose frequency axis follows the mel scale, and generates a waveform. Autoregressive vocoders such as WaveNet produce one sample at a time and are slow. **MelGAN** generates all samples in parallel and uses discriminators at several scales. **HiFi-GAN** also checks several periods to capture repetition in voiced speech.

## 2D images

**Super-resolution**. Enlarging $32\times32$ to $128\times128$ by $4\times$ gives 16 times as many pixels. Many sharp images can shrink to the same input. If a pixel has two equally likely targets, 0 and 1, mean squared error (MSE) is smallest at $0.5$. Doing this all along an edge can blur it.

![Two different 2 by 2 patches average to the same grey pixel. That pixel alone cannot tell us which way the edge ran.](figures/cv21j-detail-en.svg)

**SRGAN** compares image features from a pretrained CNN (VGG) and adds an adversarial loss to encourage natural textures. **ESRGAN** changes the generator blocks, compares features before activation and has the discriminator judge relative realism. Realistic detail can still be a guess.

**Image translation**. Given a label map marking sky and ground, SPADE in GauGAN predicts spatially varying scales and biases from the map itself. This keeps information about the sky region available across many layers.

**Face editing**. GAN inversion finds a $w$ whose generated image resembles a photo. InterFaceGAN finds a linear boundary between two groups such as faces with and without glasses. Move along its normal vector $n$ using $w'=w+\alpha n$. For $w=(1,2)$, $n=(0,1)$ and $\alpha=0.5$ we get $(1,2.5)$. Other attributes may change too. Get consent from the person pictured and disclose the edit to avoid impersonation.

**Data augmentation**. We can add images of a rare class such as a manufacturing defect. Split training and test data before training the GAN. It may memorize images or miss rare cases. Compare classifiers with and without augmentation on the same real test set.

One example is [an experiment by Frid-Adar et al.](https://arxiv.org/abs/1803.01229) with CT images of 182 liver lesions. Adding GAN samples to conventional augmentation raised sensitivity (the fraction of positives correctly identified) from 78.6% to 85.7%, a gain of 7.1 percentage points. Specificity (the fraction of negatives correctly identified) went from 88.4% to 92.4%, a gain of 4.0 percentage points. These results are specific to that study's dataset.

## 3D data

| Output | Method and difficulty |
|---|---|
| Voxel grid | 3D-GAN maps 200 numbers to an occupancy grid marking filled cells. $64^3=262144$ cells, and doubling each side takes eight times as many |
| Point cloud | r-GAN directly generates 2,048 points. Reordering them must preserve the score of $D$, so apply a shared network per point and then max pooling. l-GAN generates a code for an autoencoder's decoder |
| Multiple views | HoloGAN rotates a 3D feature volume. pi-GAN uses a radiance field describing colour and density. EG3D stores features on three planes, renders from a camera and upsamples. $D$ sees both resolutions |
| Textured mesh | GET3D generates a surface and texture. A differentiable renderer turns them into colour images and silhouettes so gradients from 2D discriminators reach the 3D model |

## Text and text-to-image

During image GAN training we keep pixel values continuous. With text we sample a discrete token after softmax. If a word's probability rises from $0.30$ to $0.31$ but the sampled word stays the same, $D$ sees exactly the same sentence. Ordinary backpropagation cannot pass through that draw.

**SeqGAN** treats $G$ as a policy choosing the next word. The score from $D$ on a completed sentence serves as a reward. For a partial sentence, let $G$ complete it several times (Monte Carlo rollouts). Scores of $0.3,0.6,0.9$ give an estimated reward of $0.6$. REINFORCE uses this reward to adjust the log probability of the action. The estimate has high variance. MaliGAN targets variance reduction, LeakGAN feeds features of $D$ to $G$, and RelGAN uses Gumbel-Softmax to approximate a discrete choice with a continuous vector. Repetitive sentences remain a concern.

Text GANs have many limitations. $D$ scores only complete sentences and policy-gradient estimates are noisy, so training is slow, unstable and usually needs $G$ to be pre-trained by maximum likelihood (MLE). Measured on quality and diversity together, MLE-trained models match or beat text GANs (Caccia et al., 2020). Text generation today uses Transformers trained by MLE. GANs suit continuous data such as images, audio and 3D.

Reverse the task and use “a small red bird” as **input**. A text encoder produces an embedding $e$, then $G(z,e)$ generates an image. Gradients pass through pixels as usual. GAN-INT-CLS also shows $D$ real images paired with mismatched descriptions. StackGAN goes from $64\times64$ to $256\times256$. AttnGAN lets image regions attend to individual words. GigaGAN uses a CLIP text encoder.

## GANs today

Diffusion models have taken the lead in image quality and diversity on ImageNet (Dhariwal and Nichol, 2021) and in large-scale text-to-image generation. GANs keep a place where speed matters, because they need a single forward pass: vocoders, super-resolution, face editing, 3D-aware generation.

The adversarial loss has also become a building block in models that are not called GANs. VQGAN and the autoencoder of Stable Diffusion use it to make reconstructions sharper. In **distillation** a model with fewer steps learns to imitate one with many steps. SDXL Turbo and SDXL-Lightning use an adversarial loss to bring diffusion down to a few steps. VideoGigaGAN applies super-resolution to video, where textures also need to stay consistent across frames. R3GAN (2024), a pure GAN with a carefully regularized loss, is competitive again.

# Practice and evaluation

Start with MNIST (70,000 images including the test split) and try CelebA for faces. Other common datasets are CIFAR-10 for small colour images, FFHQ for high-resolution faces, LSUN for scenes and ImageNet for class conditioning. Beyond images, Speech Commands includes spoken digits, ShapeNet has 3D objects and COCO Captions has image descriptions. Choose measures suited to the data.

## Inception Score (IS)

Pass fakes through Inception-v3, a classifier pretrained on ImageNet. Write $p(y\mid x)$ for its output and $p(y)$ for the average of these outputs on fakes. We want two things. The classifier is confident on each image, so $p(y\mid x)$ piles onto one class (low entropy). The set covers many classes, so $p(y)$ is spread out (high entropy). Both hold when the individual predictions differ substantially from the average. Measure that difference with the KL from earlier, average it over the fakes and exponentiate.

$$
\mathrm{IS}=\exp\!\left(\mathbb E_{x\sim p_g}
\mathrm{KL}(p(y\mid x)\|p(y))\right).
$$

> [!ex] By hand with two classes
> Two images give $(1,0)$ and $(0,1)$. Their mean is $(0.5,0.5)$. Each KL is $\log 2$, so IS is 2. If both give $(1,0)$, each KL is zero and IS is 1.

IS ranges from 1 to the number of classes (1,000 for ImageNet), with higher values preferred by this criterion. But IS never looks at real data. It also misses mode collapse inside a class: repeating a single image per class can still score highly. An ImageNet classifier is also poorly suited to judging handwriting.

## Fréchet Inception Distance (FID)

To compare with real images, extract 2,048-dimensional Inception-v3 features for both sets. Fit a Gaussian to each using its mean $\mu$ and covariance $\Sigma$. Use $r$ for real and $g$ for generated. FID adds a discrepancy in centre to a discrepancy in spread. With just one feature and standard deviation $\sigma$, the formula is short.

$$
\mathrm{FID}_{1D}=(\mu_r-\mu_g)^2+(\sigma_r-\sigma_g)^2.
$$

For example the two pairs $(\mu,\sigma)$ given by $(1,2)$ and $(3,1)$ yield $4+1=5$. In several dimensions the trace (sum of diagonal entries) and matrix square root account for directions along which features vary together.

$$
\begin{aligned}
C&=\Sigma_r^{1/2}\Sigma_g\Sigma_r^{1/2},\\
\mathrm{FID}&=\|\mu_r-\mu_g\|_2^2\\
&\quad+\operatorname{Tr}(\Sigma_r+\Sigma_g-2C^{1/2}).
\end{aligned}
$$

Lower FID is better. Zero means matching means and covariances in feature space. The image sets may still differ. Compare models using the same reference set, sample count, preprocessing and implementation. Use 50,000 samples where possible because small-sample estimates are biased. Other data types have metrics built on the same idea: FPD for point clouds, FAD for audio, FVD for video.

> [!warn] Course lecture: the matrix square root in FID
> The FID formula in the lecture writes the square root as $(\Sigma_r\Sigma_g)^{1/2}$ where this lesson writes $C^{1/2}$, as in the paper by Heusel et al. The product $\Sigma_r\Sigma_g$ is not symmetric in general. This lesson uses the symmetric $C$ so that the square root is well defined. The matrices $\Sigma_r\Sigma_g$ and $C$ have the same eigenvalues, so the traces of their square roots agree and FID is unchanged. In 1D, $C=\sigma_r^2\sigma_g^2$ and we recover $(\sigma_r-\sigma_g)^2$.

> [!warn] Course lecture: the BigGAN numbers
> The lecture reports IS 166.5 and FID 7.4 for BigGAN on ImageNet at $128\times128$, against IS 52.5 and FID 18.7 for the previous best. The abstract of the [BigGAN paper](https://arxiv.org/abs/1809.11096) gives the latter two as 52.52 and 18.65, which the lecture rounds. BigGAN's IS and FID change with the threshold of the truncation trick. Identify the source when quoting scores and compare like sampling settings.

## Precision and recall

FID blends two kinds of error. To separate them, draw a ball around each real feature with radius equal to the distance to its $k$th nearest neighbour in the same set, excluding itself. The union approximates the real region. Do the same independently for fakes.

- **Precision** is the fraction of fakes inside the real region.
- **Recall** is the fraction of real images inside the generated region.

![A 1D example with k = 1. Both fakes lie in the real region but the generated region covers only two of four real points.](figures/cv21k-coverage-en.svg)

> [!ex] By hand
> Real points are $0,1,5,6$ and fake points are $0,1$. For $k=1$ every radius is 1. The real region is $[-1,2]\cup[4,7]$ and the fake region is just $[-1,2]$. Precision $=2/2=1$, recall $=2/4=0.5$. This is the pattern of mode collapse: high precision, low recall. Blurry or noisy samples do the opposite. They fall outside the real region and lower precision.

For text, BLEU measures phrase overlap with references. Self-BLEU uses the other generated sentences as references for each sentence. High Self-BLEU warns of repetition, while a low score alone cannot establish that sentences make sense.

## Try training a DCGAN (level C)

1. Follow the [PyTorch DCGAN Tutorial](https://docs.pytorch.org/tutorials/beginner/dcgan_faces_tutorial.html). To try MNIST first, resize to $64\times64$, switch the input of $D$ and output of $G$ to one channel and normalize to $[-1,1]$. For CelebA keep the tutorial's three channels.
2. After each epoch save both losses and a grid from **the same noise vectors** to see changes over time. Also try fresh noise to check diversity. Compare FID at several CelebA checkpoints and report the sample count.
3. Run ablations, changing one thing at a time. Try removing batch normalization, switching $G$ to minimax loss or changing the learning rate of $D$. Put the grids alongside the loss curves and FID. If adding MNIST labels, hold a label fixed and change noise to check for repeated strokes.

# An exam-style worked example

This is practice only. The lecturer will not examine this topic.

> [!ex] Problem
> A toy GAN can produce only two images, A and B. In that order, $p_{\rm data}=(0.6,0.4)$ and $p_g=(0.2,0.8)$. Give both sources equal weight and use natural logs.
> (a) Find $D^*(A)$ and $D^*(B)$. Which image does $G$ overproduce?
> (b) Compute $V(D^*,G)$ and infer the JS divergence.
> (c) A fake A is passed to the current optimal discriminator. What is its non-saturating generator loss? What would the optimal scores be after the distributions match?

![Ten images from each source. Grouping by A gives 6 real and 2 fake. Grouping by B gives 4 real and 8 fake.](figures/cv21l-example-en.svg)

## Solution

(a) Scale to ten images per source as in the figure. $D^*(A)=6/(6+2)=3/4$ and $D^*(B)=4/(4+8)=1/3$. $G$ overproduces B, with $0.8$ against $0.4$.

(b) The first line averages over real images. The second uses the probability of correctly predicting the fake label.

$$
\begin{aligned}
V={}&0.6\log(3/4)+0.4\log(1/3)\\
&+0.2\log(1/4)+0.8\log(2/3)\\
\approx{}&-1.2137,\\
\mathrm{JS}&=(V+\log 4)/2\approx0.0863.
\end{aligned}
$$

(c) On its turn $G$ wants a high real score from $D$. For this single A the loss is $-\log(3/4)\approx0.2877$. When the distributions match, both optimal scores are $1/2$.

> [!warn] Common mistakes
> - Dividing 6 by 10 in part (a). Given A, only the eight images of A from both sources count.
> - Using $\log D$ on both lines in (b), or dividing by two again. $V$ is the sum of two expectations.
> - Detaching fakes on the turn of $G$. That blocks the gradient to $G$.

# Five self-check questions

Try these on paper before opening the solutions.

1. At a point with $p_{\rm data}(x)=0.2$ and $p_g(x)=0.6$, find $D^*(x)$ for equal source weights.
2. A real image scores $0.8$ and a fake scores $0.2$. Compute the one-pair value and the discriminator loss $L_D=-\hat V$.
3. For a fake with $t=0.2$, find both generator loss derivatives with respect to the logit. Which has larger magnitude?
4. If the distributions match, what are JS and the optimal game value? Does a constant output of $0.5$ from an untrained discriminator prove a match?
5. You have separate folders of summer and winter photos with no pairs. Which translation model fits? If the two mean cycle errors are $0.1$ and $0.2$, what does the cycle term add for $\lambda=10$?

> [!sol] Question 1
> $D^*(x)=0.2/(0.2+0.6)=0.25$. Fakes are three times as frequent here as real images.

> [!sol] Question 2
> $\hat V=\log 0.8+\log(1-0.2)$ $=2\log 0.8\approx-0.4463$. Hence $L_D\approx0.4463$.

> [!sol] Question 3
> Minimax gives $-t=-0.2$. Non-saturating gives $t-1=-0.8$, four times the magnitude.

> [!sol] Question 4
> $\mathrm{JS}=0$, $V(D^*,G)=-\log 4\approx-1.3863$. No. A $D$ that ignores its input can return $0.5$ even for completely different sets.

> [!sol] Question 5
> CycleGAN compares each round trip with its starting photo. The added term is $10(0.1+0.2)=3$.

# Memory card

| Concept | Remember |
|---|---|
| Generator | $z\sim p_z$, images $G(z)$ follow $p_g$ |
| Discriminator | High real scores for real images, low for fakes |
| Minimax | $D$ raises $V$, $G$ lowers it |
| Optimal D | $p_{\rm data}/(p_{\rm data}+p_g)$ for positive denominator and equal source weights |
| JS | $\max_D V=-\log4+2\,\mathrm{JS}$, minimized at matching distributions |
| Backpropagation | Detach fakes for $D$, backpropagate through $D$ for $G$ |
| Non-saturating | Minimize $-\mathbb E_z\log D(G(z))$ |
| Mode collapse | Many $z$ map to a few outputs, low recall |
| DCGAN | Strided convolution in $D$, transposed convolution in $G$ |
| cGAN | Condition both networks |
| WGAN-GP | Real-valued critic, penalty on input gradients |
| Pix2Pix | Paired, PatchGAN and L1 against the target |
| CycleGAN | Unpaired, two directions, compare round trips to inputs |
| ProGAN | Increase resolution during training |
| StyleGAN | $z\to w$, control style at each layer |
| BigGAN | Class conditioning, truncation trades diversity for fidelity |
| IS | Higher is better, uses fakes alone |
| FID | Lower is better, compares feature means and covariances |
| Precision, recall | Fraction of plausible fakes, fraction of real examples covered |

# Going further: source priors and the score 0.5

> [!tip] Beyond the lecturer's syllabus
> This is outside the course and is not examined. We change one assumption in the derivation of $D^*$.

Mix three real images with one fake and average the loss across all four images, one vote per image. Before seeing the image the probability of a real draw is already $\pi=3/4$. This is the **source prior**. Even if the two image distributions agree, guessing $0.5$ would underestimate the chance of a real image.

Repeat the calculation of $h(d)$ with $a=\pi p(x)$ and $b=(1-\pi)q(x)$. Bayes' rule from lesson 0.3 gives the same result.

$$
D_\pi^*(x)=\frac{\pi p(x)}{\pi p(x)+(1-\pi)q(x)}.
$$

For $p(x)=q(x)=0.5$ the result is $0.375/(0.375+0.125)=0.75$. Average the three real losses separately and add the mean over the one fake as in $V$, and the sources regain equal weight. The result returns to $0.5$. How we aggregate the losses determines the effective prior.

# Further reading

- Goodfellow et al., [Generative Adversarial Nets](https://arxiv.org/abs/1406.2661) (2014), Algorithm 1, Proposition 1, Theorem 1.
- Goodfellow, [NIPS 2016 Tutorial: Generative Adversarial Networks](https://arxiv.org/abs/1701.00160) (2016). Mirza and Osindero, [Conditional Generative Adversarial Nets](https://arxiv.org/abs/1411.1784) (2014).
- Radford, Metz and Chintala, [Unsupervised Representation Learning with Deep Convolutional Generative Adversarial Networks](https://arxiv.org/abs/1511.06434) (ICLR 2016).
- Arjovsky, Chintala and Bottou, [Wasserstein GAN](https://arxiv.org/abs/1701.07875) (2017). Gulrajani et al., [Improved Training of Wasserstein GANs](https://arxiv.org/abs/1704.00028) (2017).
- Isola et al., [Image-to-Image Translation with Conditional Adversarial Networks](https://arxiv.org/abs/1611.07004) (2017). Zhu et al., [Unpaired Image-to-Image Translation using Cycle-Consistent Adversarial Networks](https://arxiv.org/abs/1703.10593) (2017).
- Karras, Laine and Aila, [A Style-Based Generator Architecture for Generative Adversarial Networks](https://arxiv.org/abs/1812.04948) (2019). Brock, Donahue and Simonyan, [Large Scale GAN Training for High Fidelity Natural Image Synthesis](https://arxiv.org/abs/1809.11096) (2019).
- Salimans et al., [Improved Techniques for Training GANs](https://arxiv.org/abs/1606.03498) (2016, IS). Heusel et al., [GANs Trained by a Two Time-Scale Update Rule Converge to a Local Nash Equilibrium](https://arxiv.org/abs/1706.08500) (2017, FID).
- Kynkäänniemi et al., [Improved Precision and Recall Metric for Assessing Generative Models](https://arxiv.org/abs/1904.06991) (2019).
- Xiao, Kreis and Vahdat, Tackling the Generative Learning Trilemma with Denoising Diffusion GANs (ICLR 2022).
