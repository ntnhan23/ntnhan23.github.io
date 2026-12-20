---
title: "CV 9: Object detection"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Object Detection"
summary: "We follow sliding windows, Selective Search, R-CNN and SPPNet through YOLO v1 to v12 and compute IoU, NMS, precision, recall, AP, mAP and the YOLO v1 loss by hand."
lang: "en"
translation: "cv/9-object-detection"
twin: "yes"
---

A camera at the school gate catches two cars and a person. Knowing the picture contains a car gets us only part of the way to counting cars. If the machine draws three boxes around the first car and misses the second, counting boxes goes wrong too. We will find individual objects, remove duplicate boxes, score the result and see how YOLO learns to draw the boxes.

> [!key] What you need
> Lessons [8](/learn/cv/8-neural-networks-cnn-en) (CNNs, feature maps, pooling, fully connected layers) and [0.4](/learn/cv/0-4-machine-learning-basics-en) (classification, regression, loss). Level A means compute by hand, B means understand and remember, C means read once.

> [!tip] Roadmap
> Start with sliding windows and Selective Search to decide where to look. Follow a region through R-CNN and SPPNet. Use IoU to read YOLO v1 predictions, run NMS and compute AP. Then work out the loss and trace the changes through v12. Two **Going deeper** sections follow the memory card. The first continues from SPPNet to Fast R-CNN and Faster R-CNN, with the multi-task loss and how the RPN encodes boxes relative to anchors. The second recomputes the AP of the same table under VOC 2007 and under COCO.

# Object detection

Three related tasks line up in order of difficulty.

- **Classification**: what is in the image. The output is one class label, scored by accuracy.
- **Classification + localization**: the image has **one** main object. Besides the class we must give its position as a **bounding box**, a rectangle enclosing the object, with sides along the image axes in this lesson. The output has a fixed length: one class and four numbers.
- **Object detection**: the number of objects is unknown. The output is a list. Each individual object (an **instance**) gets its own entry with a class, box and **score** for ranking.

![The same kind of image at three output levels. Only in detection does the number of output entries change with the image.](figures/cv19m-tasks-en.svg)

The school gate needs two car entries and one person entry. An empty gate may give an empty list. This variable length is what makes detection harder than the other two tasks. Almost every method in this lesson is a way of turning it into questions with fixed-size outputs.

To compare two detectors we give them the same images with **ground truth** (GT), the class and box annotations supplied by people. Two common benchmarks are PASCAL VOC and COCO.

> [!warn] Three class counts that are easy to mix up
> PASCAL VOC detection has **20** object classes. Standard [COCO detection](https://docs.ultralytics.com/datasets/detect/coco/) uses **80** classes. The number **200** is the class count of the ImageNet (ILSVRC) detection task, not of COCO. Background covers what falls outside the object classes of interest and is not counted as a class in these numbers.

# Sliding windows and Selective Search (level B)

## Sliding window

Suppose we have a binary classifier that scores a crop for the class car. Slide a window over the image and take high-scoring windows as candidate boxes. Distant cars look smaller than nearby ones, so try several **scales**, for instance by shrinking the image in stages while keeping the window fixed.

> [!ex] By hand
> Take a $6\times6$ image, a $4\times4$ window, stride 2 and no padding. The top left corner can start in column 0 or 2 and row 0 or 2. There are $\lfloor(6-4)/2\rfloor+1=2$ positions per axis, four in total. Horizontally adjacent windows share $2\times4=8$ pixels.

![Four window positions. Each supplies one number in the score map on the right.](figures/cv19a-windows-en.svg)

There are two sources of waste. During training most windows are background and many are already easy for the classifier. **Hard negative mining** runs it on training images, collects negatives that scored highly, say a gate scoring 0.92 for car, and trains again with those examples. On new images (**inference**), several windows can report the same car. We will use **non-maximum suppression** (NMS) to keep a high-scoring box and discard others that overlap it heavily.

## Selective Search

A patch of clear sky in the corner is unlikely to contain a car. We can suggest regions worth checking first. A **region proposal** says there might be an object here without naming its class (**class-agnostic**). [Selective Search](https://doi.org/10.1007/s11263-013-0620-5) works bottom-up, from small regions to large ones. It has three goals: detect objects at any scale, use several grouping criteria such as colour, texture and brightness, and be fast.

1. **Oversegmentation** divides the image into many small, fairly uniform regions (superpixels). A separate door and car body can be joined later. A car fused with the road is hard to recover.
2. Compute **similarity** for **neighbouring** pairs. Merge the most similar pair, update neighbours of the new region and repeat until one region remains. This is a greedy algorithm because it takes the best pair available at each step.
3. Save a box around each region at **every** level, including before merging. Repeat with other colour spaces or criteria, combine proposals and remove exact duplicates.

![A joins B first, then C. Both AB and ABC supply proposal boxes.](figures/cv19b-search-en.svg)

We still have to say what “similar” means. We need three things: use several criteria, produce a balanced hierarchy from small to large regions, and be quick to compute for a merged region from the measurements of its two parts. We also need to choose a colour space first, because each colour space is invariant to a different kind of lighting change. The paper uses four criteria: colour, texture, size and fill.

Similar colours and textures suggest parts of the same object. Compare normalised histograms by histogram intersection, summing the smaller value in each bin. Two more criteria give small regions a chance to merge and discourage boxes full of empty space. Let $N$ be image area, $a,b$ the areas of two disjoint regions and $d$ the area of their tight enclosing box.

$$
s_{\rm size}=1-\frac{a+b}{N},\qquad
s_{\rm fill}=1-\frac{d-a-b}{N}.
$$

> [!ex] By hand
> In the figure $N=24$, A and B cover four squares each and $d=8$. Thus $s_{\rm size}=2/3$ and $s_{\rm fill}=1$. For colour histograms $(0.8,0.2)$ and $(0.7,0.3)$ we get $s_{\rm color}=0.7+0.2=0.9$. Suppose $s_{\rm texture}=0.8$. Adding all four with equal weights gives about $3.37$. If all other neighbouring pairs score below 3, join A and B. Now recompute the similarity of AB to C.

# Classification + localization (level B)

Before handling many objects, stop at an easier task: one main object per image. ImageNet has exactly this task. It has 1000 classes as in classification, each image has one class and at least one bounding box, and there are about 800 training images per class. The algorithm makes five (class, box) guesses. An image counts as correct if at least one guess has the right class and a box with IoU of at least 0.5 against the GT. IoU measures how well two boxes agree. The Intersection over Union section below defines it properly.

## Localization as regression

Start with one object. Choosing car or person is classification. Estimating four continuous numbers is regression. Use a shared CNN to compute a feature map and attach two **heads**, branches that produce outputs. The simplest recipe is to start with a trained classifier, freeze its weights and train only the regression head by stochastic gradient descent (SGD). Use both heads at test time.

> [!def] Two ways to write a box
> The origin is at the top left, $x$ increases rightwards and $y$ downwards. Corner form is $(x_1,y_1,x_2,y_2)$ from top left to bottom right. Centre form is $(x,y,w,h)$ with $x=(x_1+x_2)/2$, $y=(y_1+y_2)/2$, $w=x_2-x_1$, $h=y_2-y_1$. Some datasets use $(x,y)$ for the top left corner. Check the convention first.

> [!ex] By hand
> GT $(10,10,50,40)$ has centre $(30,25)$, width 40 and height 30. The centre-form prediction $(32,24,40,33)$ has errors $(2,-1,0,3)$. The L2 distance is $\sqrt{14}$. With **squared L2 loss** and sum reduction the loss is $4+1+0+9=14$.

For $C=20$, the classification head gives 20 scores. Class-agnostic regression gives four numbers. Class-specific regression gives $4C=80$ numbers and we read the group for the selected class. With $K=4$ known targets, say the whole cat, its head and its two ears, we can output $4K=16$ coordinates. At the school gate $K$ varies.

## OverFeat

We can run both heads on every window. But the eight shared pixels in our first example would be processed repeatedly. [OverFeat](https://arxiv.org/abs/1312.6229) exploits the fact that a fully connected layer (FC) over a small feature map is a convolution with a kernel spanning that map. Reshape each neuron's existing weights into a kernel.

> [!ex] By hand from the OverFeat diagram
> The feature map has 1024 channels of $5\times5$ each. Each FC neuron receives $1024\cdot25=25600$ numbers. Turn 4096 neurons into 4096 filters of size $5\times5$ spanning all 1024 channels. At stride 1 without padding, a $5\times5$ map gives one position and a $6\times6$ map gives $2\times2$. Later FC layers become $1\times1$ convolutions. An illustrative example uses inputs of $221\times221$ and $257\times257$ with four cat scores on the larger image, $0.5,0.75,0.6,0.8$. The bottom right wins.

At training time the input is small and the classifier output is $1\times1$. At test time a larger image gives a $2\times2$ output, and the extra computation is only in the new border strip. Repeat at several scales and greedily merge boxes and scores. OverFeat (Sermanet et al., ICLR 2014) won the ILSVRC 2013 localization challenge this way.

## Detection as regression or as classification?

Try regression again on an image with several objects. A dog and a cat need $2\cdot4=8$ numbers. Four animals need 16. A whole group of cats needs many numbers. The output length varies by image, and a fixed regression head cannot produce that.

Try classification. For each window we ask “cat? dog?” and the answer always has the same format. The price is testing a great many positions and scales, each with an expensive CNN. The way out is to look at only a tiny subset of positions, the region proposals from Selective Search.

# R-CNN (level B)

With 2000 proposals we can ask the familiar question “Does this crop contain a car?” 2000 times. The number of objects found varies by image while each question has the same input and output format. This is how **R-CNN** (Regions with CNN features) brings classification into detection.

![R-CNN crops each proposal before the CNN. SPPNet computes a shared feature map before extracting regions.](figures/cv19c-regions-en.svg)

## Inference

1. Selective Search supplies roughly 2000 proposals per image. A region we want to examine is a **region of interest** (RoI).
2. **Crop and warp** extracts each RoI and stretches it to a fixed size. Run the CNN separately on each crop. In the AlexNet version each gives a vector of 4096 features at an FC layer.
3. Each class has a linear support vector machine (SVM). Given vector $f$, it computes a score $w^\top f+b$. Box regression learns to shift the centre and adjust the size to fit the object better. Finally run NMS per class.

> [!ex] By hand with two features
> Let $f=(2,1)$, $w=(0.6,-0.4)$ and $b=-0.1$. The car score is $1.2-0.4-0.1=0.7$. An SVM score of 0.7 does not imply a 70% chance of a car. With 2000 proposals and 20 classes we get $2000\cdot20=40000$ scores before filtering.

## Training

**Pretraining** learns classification on ImageNet with 1000 classes. **Fine-tuning** replaces the last FC with 21 outputs for VOC (20 classes plus background) and updates the CNN on regions. Then extract and cache features, train individual SVMs with hard negative mining and fit linear box regressors. A bicycle is positive for bicycle and can be negative for motorbike.

> [!tip] Which layer to cache
> For AlexNet in the [R-CNN paper](https://arxiv.org/pdf/1311.2524), pool5 has $6\cdot6\cdot256=9216$ numbers. FC6 and FC7 give 4096 each. The vector fed to the SVMs is the 4096 numbers of FC7. The paper also tries features from pool5 and FC6. After fine-tuning, FC7 works best. To save the most expensive computation, one can cache pool5 on disk and compute FC6 and FC7 when needed, since these two layers are much cheaper than the convolutions before them.

R-CNN has three problems.

1. **Slow at test time**: every proposal needs a full forward pass through the CNN. Two nearly identical proposals are still computed twice.
2. **SVMs and regressors are post-hoc**: they are trained afterwards on cached features. Their losses do not update the CNN.
3. **Multistage training**: fine-tune the CNN, cache features to disk (about 200 GB), train the SVMs, then fit the box regressors.

SPPNet fixes the first problem.

# SPPNet (level A for pooling)

Convolution reuses a kernel across positions and can process images of various sizes. The FC layer expects a fixed input length. So run convolutions **once over the whole image per scale**, map each RoI onto the shared feature map and extract a fixed number of features from each region.

> [!ex] Mapping an RoI onto the feature map
> Suppose the feature map is 16 times smaller than the image along each axis. The RoI $(160,96,416,288)$ in the image corresponds to the region $(10,6,26,18)$ on the feature map, 16 cells wide and 12 high. Another RoI gives a region of another size. One step is still missing: bringing every region to the same length.

**Spatial Pyramid Pooling** (SPP) divides the same RoI at several resolutions. Each subdivision is a **bin**. Take a maximum per bin, separately for each channel. The $1\times1$ level records the strongest response anywhere in the region. The $2\times2$ level also tells us which quadrant responded. Concatenate results in a fixed order.

![SPP on one channel. The global maximum is 9 and the quadrant maxima in row order are 6, 8, 9, 7.](figures/cv19d-pooling-en.svg)

> [!ex] By hand
> The top left bin contains $1,6,3,2$ so it gives 6. The two levels yield $(9,6,8,9,7)$. Change the RoI from $4\times4$ to $8\times6$ and each quadrant changes from $2\times2$ to $4\times3$, still yielding one maximum. With 256 channels the length is always $(1+4)\cdot256=1280$. The SPPNet paper uses four levels for detection, $1\times1$, $2\times2$, $3\times3$ and $6\times6$, or 50 bins per channel.

SPPNet inherits the rest of R-CNN's problems: ad hoc training objectives (still separate SVMs and regressors), slow training (about 25 hours) and heavy disk use. It also has one new problem: parameters below the SPP layer cannot be updated during training.

> [!warn] Reading SPPNet's limitation correctly
> SPPNet shares only the convolutions. FC layers, SVMs and box regression still run per RoI. The statement “parameters below the SPP layer cannot be updated” describes the fine-tuning procedure of the original paper: He et al. updated only the FC layers and kept every convolution fixed. It is not a limit of the mathematics. Max pooling itself passes gradients back to the winning positions. The real reason is efficiency: if every RoI in a mini-batch comes from a different image, each RoI drags in nearly the whole feature map of its image, so backpropagation through the convolutions is very expensive. Fast R-CNN in the **Going deeper** section fixes exactly this by taking many RoIs from the same image.

# Intersection over Union (level A)

A prediction covering the whole image contains the entire car along with far too much background. Measuring only the fraction of the car covered would give full credit. Divide the overlap by **all the area covered by either box**. Both excess area and missed area reduce the ratio.

> [!def] Intersection over Union (IoU)
> Let $I$ denote intersection area. Adding the two areas counts $I$ twice, so the union is $U=|A|+|B|-I$. The ratio is also written $I(A,B)$. We write $\operatorname{IoU}(A,B)=I/U$. For positive-area boxes, identical boxes give 1 and disjoint or merely touching boxes give 0.

To lie in both boxes a point must pass both left edges and stay within both right edges. Take the larger left edge and the smaller right edge. A negative difference means no common interval. Repeat vertically.

$$
\begin{aligned}
w_I &= \max(0,\min(x_2^A,x_2^B)-\max(x_1^A,x_1^B)),\\
h_I &= \max(0,\min(y_2^A,y_2^B)-\max(y_1^A,y_1^B)),\\
I &= w_I h_I .
\end{aligned}
$$

![Two boxes of width 40 and height 30 overlap by 30 by 20. The union excludes the two empty corners outside both boxes.](figures/cv19e-iou-en.svg)

> [!ex] By hand
> $A=(10,10,50,40)$ and $B=(20,20,60,50)$. Each area is $40\cdot30=1200$. The intersection runs from $(20,20)$ to $(50,40)$, so $I=(50-20)(40-20)=600$. Thus $U=1200+1200-600=1800$ and IoU $=600/1800=1/3$.

> [!warn] Different conventions
> - **Coordinates.** This lesson uses continuous edges without adding 1. If a problem gives integer pixel indices with both endpoints included, width is $x_2-x_1+1$. The [VOC evaluation code](https://github.com/rbgirshick/py-faster-rcnn/blob/master/lib/datasets/voc_eval.py) adds 1 in this way when computing areas. For small boxes the two conventions give visibly different IoUs.
> - **The threshold sign.** Here we evaluate detections with $\mathrm{IoU}\ge0.50$ unless a problem says otherwise. Everingham et al. (PASCAL VOC) require the overlap to **exceed** 50%, and the VOC code compares with $>$. The COCO evaluation code accepts an IoU exactly equal to the threshold. With $>0.50$ an exact 0.50 fails. Whichever sign is used, we still have to check class and duplicate matches.

# YOLO v1 (level A)

R-CNN is **two-stage**. First find proposals, then classify and refine each one. **One-stage** detectors such as YOLO and SSD predict directly at many positions without passing proposals through a second classifier. There is also [DETR](https://arxiv.org/abs/2005.12872), which uses a Transformer to predict a set of objects and matches predictions to GT one-to-one during training. This table compares the three families (level B).

| Aspect | Two-stage | One-stage (YOLO) | Transformer |
|---|---|---|---|
| Speed | Slow to medium | Fastest, designed for real time | Medium |
| Accuracy | Almost highest | High | High |
| Complexity | More complex | Simple, lightweight | Heavy |
| Training | Hard | Easy | Heavy |

These are general tendencies of each family, worth remembering when comparing them. Actual speed depends on image size, model and hardware. YOLO is popular for four reasons: real-time performance, a single unified network, many ready-to-use pretrained weights and tools, and a good trade-off between speed and accuracy.

The key idea of YOLO v1 is to treat detection as **a single regression problem**, straight from pixels to box coordinates, confidence and class probabilities. One network, one forward pass, end-to-end training.

> [!def] Name and date
> YOLO stands for **You Only Look Once**: the whole image passes through the network once. The authors are Redmon, Divvala, Girshick and Farhadi. The [preprint](https://arxiv.org/abs/1506.02640) appeared in 2015 and the paper at CVPR 2016.

## The grid and cell responsibility

The number of cars varies but we want a fixed number of CNN outputs. YOLO v1 reserves prediction slots across the image. One forward pass sees the whole image. An $S\times S$ grid **assigns outputs**. There are no $S^2$ separate crops to run through the CNN. During training the cell containing the **centre of the GT box** takes responsibility for that object. The box can extend well beyond the cell.

![In a 448 by 448 image the centre lies in column 3, row 2, offset 16 pixels right and 48 down from the cell corner.](figures/cv19f-grid-en.svg)

Each cell has $B$ **box predictors**. Each produces five numbers. The whole cell shares another $C$ numbers.

| Output | Meaning after decoding |
|---|---|
| $x,y$ | Centre offsets from the top left of the cell, in units of **cell** width and height |
| $w,h$ | Box width and height divided by **image** width and height |
| $C_{ij}$ | Confidence of predictor $j$ in cell $i$, reflecting object presence and box fit |
| $p_i(c)$ | One value per class $c$, estimating $\Pr(c\mid\mathrm{Object})$ |

A bare $C$ counts classes. With indices, $C_{ij}$ is a score. Counting $5B+C$ values per cell gives the output tensor shape

$$
S\times S\times(5B+C).
$$

![The thirty numbers of one cell on VOC. Each of the two box predictors has 5 numbers and the cell shares 20 class probabilities.](figures/cv19n-tensor-en.svg)

> [!ex] By hand on VOC
> $S=7$, $B=2$, $C=20$. Each cell has $5+5+20=30$ values, giving a $7\times7\times30$ tensor. There are $49\cdot30=1470$ numbers, $49\cdot2=98$ boxes and just 49 sets of class scores. If two cars have centres in the same cell, both predictors still share one class vector and the original assignment has room for one object target there. This hurts on clusters of small objects.

## Decoding a box

Count from zero, column $u$, row $v$. The image has width $W$ and height $H$. Move across $u$ full cells and a fraction $x$ of the next cell to reach the horizontal centre. Do the same vertically. Write the centre in pixels as $(X,Y)$ and the pixel dimensions as $(W_b,H_b)$.

$$
X=(u+x)\frac{W}{S},\quad Y=(v+y)\frac{H}{S},
\qquad W_b=wW,\quad H_b=hH.
$$

> [!ex] By hand with the figure
> Each cell measures $448/7=64$ on each side. For $(u,v)=(3,2)$ the corner is $(192,128)$. Take $(x,y)=(0.25,0.75)$ and $(w,h)=(0.25,0.125)$. The centre is $(192+16,128+48)=(208,176)$. Width is 112 and height 56. Subtract and add half the size $(56,28)$ to get corners $(152,148)$ and $(264,204)$.

> [!tip] Raw output and decoded size
> The examples give $w,h$ as normalised sizes. When the square-root option in [Darknet](https://github.com/pjreddie/darknet/blob/master/src/detection_layer.c) is enabled, square the two raw size outputs first. For instance a raw width of $0.5$ gives $w=0.5^2=0.25$, or 112 pixels on a 448-pixel image. If a problem already gives $w$ as a fraction of the image width, skip this step.

## Confidence and class score

A cell may be sure it sees a car while one box is badly misplaced. YOLO v1 therefore defines confidence using two factors. To rank boxes for car, multiply by the cell's car prediction.

$$
\begin{aligned}
C_{ij}&\approx \Pr(\mathrm{Object})\cdot\mathrm{IoU}_{\rm pred}^{\rm truth},\\
s_{ij}(c)&=p_i(c)\,C_{ij}.
\end{aligned}
$$

> [!ex] By hand
> $p_i(\mathrm{car})=0.8$. The two predicted confidences are 0.9 and 0.4. Car scores are $0.72$ and $0.32$. Only the first passes a score threshold of 0.5. At test time there is no GT for computing IoU with the actual object. The CNN has learned to **estimate** confidence. Do not multiply by IoU again.

> [!warn] The tensor is the output before NMS
> The fixed-size tensor is what the network outputs, **before** NMS. It is not the final result yet. The correct order is: the forward pass gives the tensor, decode each box, multiply out the class scores, filter by score threshold, run NMS. Only after the last step do we have a variable-length list of detections.

# Non-maximum suppression (level A)

Neighbouring cells can both report one car. Without GT we can compare **prediction with prediction**. Apply greedy NMS separately to each image and class.

1. Remove scores below the cutoff and sort the rest by decreasing score. Break ties alphabetically here.
2. Take the first box off the list and **keep** it. Compare it with every remaining box.
3. Discard boxes whose IoU with the box just kept is **greater than** $t_{\rm NMS}$. Repeat from step 2 until the list is empty.

> [!ex] By hand with five boxes
> One image, all car. Keep scores $\ge0.50$ and set $t_{\rm NMS}=0.50$. All boxes are 10 wide and 10 high.

| Box | Score | $(x_1,y_1,x_2,y_2)$ |
|---|---|---|
| A | 0.95 | $(0,0,10,10)$ |
| B | 0.90 | $(2,0,12,10)$ |
| C | 0.85 | $(4,0,14,10)$ |
| D | 0.80 | $(20,0,30,10)$ |
| E | 0.70 | $(21,0,31,10)$ |

![NMS in rounds. A suppresses B, C survives and D suppresses E. The rows share a horizontal scale.](figures/cv19g-nms-en.svg)

- **A** leads. It overlaps B by width 8 so IoU $=80/(200-80)=2/3$, removing B. With C, IoU $=60/140=3/7$, so C stays on the list. D and E both have zero IoU with A.
- **C** now leads. It touches neither D nor E. Keep C.
- **D** has IoU $90/110=9/11$ with E. Keep D and remove E. The result is **A, C, D**.

> [!key] Why C survives
> B and C also have IoU $2/3$, but B was removed and cannot suppress C. NMS is a heuristic. It can leave duplicates or remove a second car close to the first. The highest score need not give the tightest fit.

# Precision, recall, AP and mAP (level A)

## Matching

The evaluator now has GT. Use the following rule for our examples, leaving aside special cases such as crowd or difficult annotations. Fix class car and evaluation threshold $t_{\rm eval}=0.50$. Pool post-processed detections for this class across **all images** and rank by decreasing score. Compare each detection only with GT of the **same image and class**.

- A **true positive** (TP) occurs when the highest-IoU GT meets the threshold and is still unused. Mark it used.
- A **false positive** (FP) occurs if there is no eligible GT, overlap is too low or the best GT was already used. One car cannot yield two TPs.
- A **false negative** (FN) is a GT left unmatched when we stop. Calling a car a person can add a person FP and leave a missed car.

This is VOC-style best-match selection with our stated $\ge$ convention. Some evaluators look for the best **available** GT first. The rules can differ when one box overlaps two objects.

## Precision and recall

What fraction of reported boxes are correct? That is **precision**. What fraction of the actual cars have we found? That is **recall**. They share a numerator but have different denominators.

$$
P=\frac{TP}{TP+FP},\qquad R=\frac{TP}{TP+FN}.
$$

> [!ex] By hand in rank order
> The test set has four cars $G_1,G_2,G_3,G_4$. Each row lowers the score cutoff to include one more detection. The GT column gives the best GT in the corresponding image. Only row 2 repeats a previously matched GT.

| Rank | Score | GT, IoU | TP/FP | $\sum TP$ | $\sum FP$ | $P$ | $R$ |
|---|---|---|---|---|---|---|---|
| 1 | 0.96 | $G_1$, 0.85 | TP | 1 | 0 | 1 | 1/4 |
| 2 | 0.91 | $G_1$, 0.60 | FP | 1 | 1 | 1/2 | 1/4 |
| 3 | 0.80 | $G_4$, 0.30 | FP | 1 | 2 | 1/3 | 1/4 |
| 4 | 0.65 | $G_2$, 0.78 | TP | 2 | 2 | 1/2 | 2/4 |
| 5 | 0.55 | $G_3$, 0.70 | TP | 3 | 2 | 3/5 | 3/4 |

At rank 3 all three detections together have found just one car. Rank 4 adds a TP, so precision **rises** from $1/3$ to $1/2$. Recall can only stay put or rise as we read further. At the end $FN=1$ because $G_4$ is still missing.

## Average Precision

Choosing one score cutoff hides the rest of the table. **Average Precision** (AP) summarises the ranking by the area under a precision-recall curve using a specified interpolation rule. Here we use **all-points interpolation** as in VOC from 2010 onwards.

For each required recall $r$, find the best precision among rows reaching **at least** $r$. Use zero if none qualify. This gives the **precision envelope**. Scan backwards through the table, keeping the largest precision seen.

$$
P_{\rm int}(r)=\max\big(\{P_k:R_k\ge r\}\cup\{0\}\big).
$$

Each recall increase gives a rectangle. Its width is the gain in recall and its height is the envelope at the **right** endpoint. Starting at $R_0=0$, sum their areas to get

$$
AP=\sum_{k:R_k>R_{k-1}}(R_k-R_{k-1})P_{\rm int}(R_k).
$$

![Five observations and their precision envelope. Two FPs lower precision at recall 1/4. The area beyond 3/4 is zero.](figures/cv19h-ap-en.svg)

> [!ex] By hand
> Read backwards. The last row gives $3/5$. Row 4 gives only $1/2$ but row 5 has both higher recall and better precision, so use $3/5$ for both. Row 1 gives 1. Only ranks 1, 4 and 5 increase recall, each by $1/4$.

$$
AP_{\rm car}=\tfrac14\cdot1+\tfrac14\cdot\tfrac35
+\tfrac14\cdot\tfrac35+\tfrac14\cdot0=0.55.
$$

## Mean Average Precision

Start again for each class. **Mean Average Precision** (mAP) averages those APs, counting each class once. Suppose the only classes are car and person, both have GT and $AP_{\rm person}=0.85$ under the same protocol. Then

$$
\mathrm{mAP}@0.50=\frac{0.55+0.85}{2}=0.70.
$$

> [!warn] Three thresholds
> The **score threshold** controls which boxes get reported. The **NMS threshold** compares two predictions to reduce duplicates. The **evaluation threshold** compares a prediction with GT. The 0.50 in mAP@0.50 is the third threshold. Filtering low scores before building the table can cut off the high-recall end.

# YOLO v1 training and loss (level A)

## Architecture

Full YOLO v1 uses 24 convolutional layers followed by two FC layers, a design inspired by GoogLeNet. For VOC detection the input is $448\times448$ and the final FC gives the 1470 values counted above. Many later versions split the network into the **backbone** extracting features, the **neck** fusing scales and the **head** predicting outputs. For instance a neck can double each dimension of a $13\times13$ map to combine it with a more detailed $26\times26$ map.

## Which predictor learns what

The loss is a sum of three parts, localization, confidence and classification. This section fills in those parts following the original paper. First we need to know which box is compared with the GT.

If both predictors are always pulled towards the same GT, it is hard for them to specialise in different box shapes. For a GT assigned to a cell, evaluate each current box against that GT. Only the predictor with the highest IoU is the **responsible predictor**. Choose by IoU even if the other predictor has greater confidence.

Following the [paper](https://arxiv.org/pdf/1506.02640), let $i$ run over $S^2$ cells, $j$ over $B$ predictors and $c$ over $C$ classes. Hats denote **targets** below. Three binary indicators switch on the appropriate parts of the loss.

- $\mathbf1_i^{\rm obj}=1$ when the cell is assigned a GT.
- $\mathbf1_{ij}^{\rm obj}=1$ for the responsible predictor. Its confidence target $\hat C_{ij}$ is the current IoU with that GT.
- $\mathbf1_{ij}^{\rm noobj}=1-\mathbf1_{ij}^{\rm obj}$. Remaining predictors learn zero confidence, including the losing predictor inside an occupied cell, as in [Darknet](https://github.com/pjreddie/darknet/blob/master/src/detection_layer.c).

## Localization loss

Adding 0.03 to a small width of 0.01 quadruples it. The same error on a width of 0.49 adds only about 6%. Squaring the raw errors would penalise both equally. YOLO v1 compares square roots of sizes so the same absolute error matters more for a small object. Centres are compared directly.

Write $e_{xy}$ and $e_{wh}$ for the two errors of box $(i,j)$, dropping indices on the right for readability.

$$
\begin{aligned}
e_{xy}^{ij}&=(x-\hat x)^2+(y-\hat y)^2,\\
e_{wh}^{ij}&=(\sqrt w-\sqrt{\hat w})^2
+(\sqrt h-\sqrt{\hat h})^2.
\end{aligned}
$$

Check with the two objects above. The small one gives $(\sqrt{0.04}-\sqrt{0.01})^2=0.01$. The large one gives $(\sqrt{0.52}-\sqrt{0.49})^2\approx0.0004$. The error is 0.03 in both cases but the small object is penalised more than 20 times as much.

Count only responsible boxes. Give coordinates extra weight with $\lambda_{\rm coord}=5$.

$$
L_{\rm loc}=\lambda_{\rm coord}\sum_{i,j}
\mathbf1_{ij}^{\rm obj}(e_{xy}^{ij}+e_{wh}^{ij}).
$$

## Confidence loss

With just one GT, 97 of the 98 predictors have zero as their no-object confidence target. Reduce their influence with $\lambda_{\rm noobj}=0.5$.

$$
\begin{aligned}
L_{\rm conf}={}&\sum_{i,j}\mathbf1_{ij}^{\rm obj}
(C_{ij}-\hat C_{ij})^2\\
&+\lambda_{\rm noobj}\sum_{i,j}
\mathbf1_{ij}^{\rm noobj} C_{ij}^2.
\end{aligned}
$$

## Classification loss

Empty cells have no class to learn. Count classification once per occupied cell because the whole cell shares $p_i$. The target is one-hot, with 1 for the true class and 0 elsewhere. Version 1 uses squared error here too.

$$
\begin{aligned}
L_{\rm cls}&=\sum_i\mathbf1_i^{\rm obj}
\sum_c(p_i(c)-\hat p_i(c))^2,\\
L_{\rm total}&=L_{\rm loc}+L_{\rm conf}+L_{\rm cls}.
\end{aligned}
$$

![Box 1 encloses the GT and wins with IoU 0.64, so it learns coordinates. Smaller box 2 learns only zero confidence. Count classification once.](figures/cv19i-loss-en.svg)

> [!ex] By hand for one whole cell
> Use two classes, car and person. The GT is a car. Both boxes and the GT share a centre and $h=0.25$. The GT width is $0.16$, box 1 width $0.25$ and box 2 width $0.04$. Confidences are 0.7 and 0.2. The cell gives $p=(0.8,0.2)$.

1. The boxes are nested and height cancels in the area ratios. The IoUs are $0.16/0.25=0.64$ and $0.04/0.16=0.25$. Box 1 wins.
2. Only box 1's width contributes. $L_{\rm loc}=5(0.5-0.4)^2=0.05$.
3. $L_{\rm conf}=(0.7-0.64)^2+0.5(0.2)^2$ $=0.0036+0.02=0.0236$.
4. $L_{\rm cls}=(0.8-1)^2+(0.2-0)^2=0.08$.
5. The cell contributes $0.05+0.0236+0.08=0.1536$. For the image loss add the other cells, including confidence loss from empty cells.

# YOLO v2 through v12 (level C)

For this part, remember what each version changed. There is nothing to compute. Different groups have used the YOLO name. For each version, look at how it represents boxes, where it gets features and which steps it needs at inference. The v1 formula $5B+C$ does not carry over to every version.

| Version | Year | Authors | Main points |
|---|---|---|---|
| v1 | 2015 | Redmon, Divvala, Girshick, Farhadi | $S\times S$ grid, one forward pass |
| v2 | 2016 | Redmon, Farhadi | Anchor boxes, Darknet-19, YOLO9000 |
| v3 | 2018 | Redmon, Farhadi | Darknet-53, three scales, logistic classifiers |
| v4 | 2020 | Bochkovskiy, Wang, Liao | CSPDarknet53, SPP, PANet, bag of freebies, bag of specials |
| v5 | 2020 | Ultralytics, no paper | Easy training and export, five model sizes |
| v6 | 2022 | Li et al. (Meituan) | EfficientRep, Rep-PAN, decoupled head |
| v7 | 2022 | Wang, Bochkovskiy, Liao | E-ELAN, re-parameterization, auxiliary head |
| v8 | 2023 | Ultralytics, no paper | Anchor-free, decoupled head, multi-task |
| v9 | 2024 | Wang, Yeh, Liao | PGI, GELAN |
| v10 | 2024 | Wang et al. (Tsinghua University) | Consistent dual assignments, NMS-free |
| YOLO11 | 2024 | Ultralytics | C3k2, C2PSA |
| v12 | 2025 | Tian, Ye, Doermann | Area attention, R-ELAN |

The year is that of first release (preprint or code). The v1 paper appeared at CVPR 2016 and the v2 paper at CVPR 2017.

## YOLOv2 and YOLO9000

[YOLOv2](https://arxiv.org/abs/1612.08242) uses a Darknet-19 backbone and removes FC layers from the detection head. Darknet-19 has 19 convolutional layers and 5 max-pooling layers, with batch normalization on every convolution. The reason for the change: v1 struggled with small objects and unusual aspect ratios, because its $7\times7$ grid is coarse and it predicts boxes directly, without anchors. An **anchor box** is a template of a predetermined size. Cars tend to be wide and standing people tall and narrow. Use k-means to find representative GT shapes with distance $1-\mathrm{IoU}$ after centring boxes together. Each predictor learns adjustments to a template.

> [!ex] By hand
> A $40\times20$ GT and a centred $50\times20$ anchor have IoU $800/1000=0.8$. With a $20\times40$ anchor the overlap is $20\times20$ and IoU $400/1200=1/3$. Distances are $0.2$ and $2/3$. The first anchor is closer even though its area differs from the GT.

The classifier is pretrained at $224\times224$ and fine-tuned at $448\times448$ before detection training. **Multi-scale training** picks a new random input size every few iterations, between 320 and 608 pixels per side. The same paper presents **YOLO9000**, combining COCO boxes and ImageNet classification images via WordTree, a class hierarchy. This lets the model recognise about 9000 classes. A picture labelled only dog provides class supervision while images with boxes teach localization.

## YOLOv3 and YOLOv4

[YOLOv3](https://arxiv.org/abs/1804.02767) uses Darknet-53 with residual connections that add back signals from earlier layers. **Multi-scale detection** makes predictions at three resolutions in one pass. With input size 416 and strides 32, 16 and 8 the maps have sides 13, 26 and 52. The fine map offers more positions for small objects. Independent logistic classifiers allow two labels to score highly together.

> [!ex] By hand
> Three anchors per location give $3(13^2+26^2+52^2)=10647$ boxes before filtering. Each anchor has its own class scores. With 80 classes this means $3(5+80)=255$ values per location.

[YOLOv4](https://arxiv.org/abs/2004.10934) combines features using SPP and a variant of PANet so information travels from coarse maps to fine ones and back. **Mosaic augmentation** assembles four training images into one and transforms the boxes with them. It belongs to the “bag of freebies”, techniques that change only training and cost nothing extra at inference. Self-Adversarial Training (SAT), CmBN, DropBlock and CIoU loss belong to the same bag. The “bag of specials” holds small modules added to the architecture. Examples are Mish activation and SAM. The v4 head still uses anchors at three scales, as in v3.

> [!warn] Darknet-53 or CSPDarknet53
> The YOLOv3 backbone is Darknet-53. The YOLOv4 backbone is **CSPDarknet53**, that is Darknet-53 with Cross Stage Partial (CSP) connections. CSP sends part of the features along a separate branch and merges them later, so gradients do not flow repeatedly through the same chain of layers. The two names are so similar that they are easily swapped.

## YOLOv5 through YOLOv9

- **[YOLOv5](https://github.com/ultralytics/yolov5)** from Ultralytics has no official paper. It offers five model sizes (n, s, m, l, x) and tools for training and for export to ONNX, TFLite and TensorRT. Its architecture is close to v4: a CSP-style backbone, a PANet neck, an anchor-based head, and anchors computed from the dataset (auto-anchor). Switching from cars to long objects such as pens is a reason to check anchor fit.
- **[YOLOv6](https://arxiv.org/abs/2209.02976)** from Meituan targets industrial deployment. It has an EfficientRep backbone, a Rep-PAN neck and a decoupled head with separate classification and box regression branches. Some blocks train with several branches that merge into one convolution for inference. [YOLOv6 v3.0](https://arxiv.org/abs/2301.05586) adds anchor-aided training, using anchor-based supervision during training and keeping an anchor-free head at inference. Other components are VariFocal loss, SIoU and GIoU losses, Task-Aligned Learning (TAL), self-distillation and the BiC module in the neck.
- **[YOLOv7](https://arxiv.org/abs/2207.02696)** proposes E-ELAN for aggregating features from multiple branches and a training scheme with an auxiliary head. For example a GT can supply more positive locations to the auxiliary head than to the main one. The auxiliary head is needed only during training. YOLOv7 also uses model scaling, adjusting depth and width to get several model sizes.
- **[YOLOv8](https://docs.ultralytics.com/models/yolov8/)** from Ultralytics also has no official paper. It uses an anchor-free, decoupled head and supports tasks beyond detection, such as segmentation. Reference points still exist on the map but we need no preset width-50 height-20 template. Four distances from a point to the edges can describe a box.
- **[YOLOv9](https://arxiv.org/abs/2402.13616)** proposes GELAN for feature aggregation and Programmable Gradient Information (PGI) to aid gradient flow in training. PGI includes an auxiliary reversible branch designed to recover input information. Inference uses the main branch.

> [!warn] Two kinds of re-parameterization
> The YOLOv7 paper distinguishes two kinds. The model-level kind averages the weights of several models, for instance several copies of one architecture trained on different data, or several checkpoints at different iterations. What YOLOv7 plans (planned re-parameterized convolution) is the module-level kind: a block has several branches during training, and at inference they are fused into one algebraically equivalent convolution. For example two linear branches on the same input give $2x$ and $3x$, whose sum is $5x$, so the fused weight must be the sum. Averaging would give $2.5x$, a different function.

## YOLOv10, YOLO11 and YOLOv12

**[YOLOv10](https://arxiv.org/abs/2405.14458)** addresses duplicates through target assignment. During training the **one-to-many** branch can teach several predictions about the same object. The **one-to-one** branch selects a single prediction for it. Consistent matching metrics encourage the two branches to favour similar candidates. Inference uses only the one-to-one branch and can omit NMS. Further architecture changes are a lightweight classification head, spatial-channel decoupled downsampling, rank-guided block design, large-kernel convolution and partial self-attention (PSA).

**[YOLO11](https://github.com/ultralytics/ultralytics/blob/main/ultralytics/cfg/models/11/yolo11.yaml)** is Ultralytics' name for the version often called YOLOv11. In its detection configuration the C3k2 block replaces the C2f block of v8, and C2PSA adds attention. **Attention** lets a position mix information from other positions with content-dependent weights.

> [!warn] Two easy misreadings in v10 and YOLO11
> - In YOLOv10 the consistent matching metric only makes the two branches agree more often. It does not guarantee that both branches always pick the same best point or rank identically, nor that every duplicate disappears.
> - In YOLO11 the linked configuration places C2PSA right after SPPF, at the end of the backbone. The neck starts after that.

**[YOLOv12](https://arxiv.org/abs/2502.12524)** uses area attention, dividing a feature map into strips and applying attention inside each. R-ELAN combines features with a block-level residual connection to aid training. YOLOv12 also uses FlashAttention, removing positional encoding and adding a $7\times7$ separable convolution (the “position perceiver”) to keep positional information.

![A point on an 8 by 8 map can compare with all 64 positions or just 16 in its strip.](figures/cv19j-attention-en.svg)

> [!ex] By hand
> An $8\times8$ map has 64 positions. Comparing each with every position including itself gives $64^2=4096$ ordered pairs. Four $2\times8$ strips give $4\cdot16^2=1024$ pairs. The fourfold reduction applies to the pair count. Other operations also contribute to total runtime.

When choosing a detector for a camera, measure on the target hardware at the same resolution and with the same AP protocol. At 25 frames per second a sequential pipeline has an average budget of $1000/25=40$ ms per frame for reading the image, running the model and post-processing together. A detector gives boxes on each frame separately. Lesson [12](/learn/cv/12-multi-object-tracking-en) links those boxes into a track for each object.

To sum up the YOLO part: YOLO treats detection as single-pass regression, which makes real-time speed possible. The architecture is backbone, neck and head, with variations across versions. Newer versions add stronger backbones, better feature fusion and training tricks. Choosing a model is a trade-off between accuracy, speed and hardware.

# A worked problem with full solution

> [!ex] Problem
> A YOLO v1 style detector uses $S=4$, $B=2$, $C=3$ on a $200\times200$ image. In column 2, row 1 (zero-based), predictor A gives $(x,y,w,h)=(0.2,0.6,0.2,0.1)$ and confidence 0.90. Predictor B has the same size and vertical centre but its centre is 4 pixels farther right. Its confidence is 0.675. The cell gives car probability 0.80 conditional on an object. A third car detection D elsewhere scores 0.80 and overlaps nothing.
> (a) Give the output shape and total number of candidate boxes. Decode A and B into corners and compute their car scores.
> (b) These are the only car candidates. Apply greedy NMS with a strict threshold of 0.50.
> (c) There are two GT cars in the test set. One has corners $(100,70,140,90)$. The other overlaps no prediction. Match at IoU $\ge0.50$. Give the ranked precision and recall, then all-points interpolated AP.

![Close-up of A and B. B is closer to the GT but scores lower than A.](figures/cv19k-exam-en.svg)

## Solution

**(a)** Each cell gives $2\cdot5+3=13$ values. Shape $4\times4\times13$, with $16\cdot13=208$ values and $16\cdot2=32$ boxes. Cell side $200/4=50$.

- A has centre $(2.2\cdot50,1.6\cdot50)=(110,80)$ and size $40\times20$. Its corners give $A=(90,70,130,90)$. Score $0.90\cdot0.80=0.72$.
- Add 4 to both horizontal coordinates to get $B=(94,70,134,90)$. Score $0.675\cdot0.80=0.54$.

**(b)** Order D, A, B. Keep D first. It suppresses nothing. Keep A. A and B overlap over width $130-94=36$ and height 20. IoU $=720/(1600-720)=9/11>0.50$. Remove B.

**(c)** D is an FP so $(P,R)=(0,0)$. A overlaps the GT over $30\cdot20=600$. IoU $=600/(1600-600)=0.6$ so A is a TP. Now $(P,R)=(1/2,1/2)$. No box finds the second GT, so it is an FN and recall stops at $1/2$. Recall increases just once, from 0 to $1/2$, with envelope $1/2$. So $AP=(1/2)(1/2)=0.25$.

As a check, B would have had IoU $680/920=17/23\approx0.739$ with the GT, higher than A. NMS has no access to GT and cannot use this number to choose.

> [!warn] Common mistakes
> - Multiplying $C$ by $B$ in v1 or reading 1470 numbers as 1470 boxes.
> - Multiplying $w,h$ by cell dimensions or swapping column and row.
> - Letting discarded boxes suppress other boxes or using GT in NMS.
> - Dividing recall by prediction count, averaging precision rows for AP or forgetting unreached recall.
> - Taking the square root of a difference instead of the difference of the roots, or charging class loss twice per cell.

# Five self-check questions

Try these on paper before opening the solutions.

1. A single-scale SPPNet detector has 100 proposals and 64 channels. It pools at $1\times1$, $2\times2$ and $4\times4$. How many values does each RoI produce before the FC layers? How many full convolutional feature extractions are needed for SPPNet and for original R-CNN?
2. Three same-class boxes in score order are $A=(0,0,12,6)$, $B=(4,0,16,6)$ and $C=(5,0,17,6)$. Compute all pairwise IoUs. Which survive greedy NMS suppressing IoU $>0.50$? What changes with $\ge0.50$?
3. A class has three GT objects. The ranked results are FP, TP, TP, FP. List all precision-recall pairs and compute all-points interpolated AP. A second class has AP $2/3$. What is the two-class mAP?
4. A YOLO v1 style model has $S=5$, $B=3$, $C=4$. On a $500\times300$ image, column 1, row 3 gives $(x,y,w,h)=(0.5,0.25,0.2,0.2)$. Find the tensor shape, number of boxes and pixel corners. What is the dog score if confidence is 0.6 and conditional dog probability is 0.7?
5. In one occupied two-class YOLO v1 cell, both predictors have the correct centre and height. GT width is 0.09. Predicted widths are 0.04 and 0.16, with confidences 0.7 and 0.5 respectively. The class prediction is $(0.9,0.1)$ and the target is $(1,0)$. Which predictor wins? Compute this cell's loss with the original weights.

> [!sol] Question 1
> Each channel gives $1+4+16=21$ maxima. Each RoI gives $21\cdot64=1344$ numbers. SPPNet computes convolutions once and pools 100 RoIs. R-CNN extracts features separately on 100 crops even if several crops are batched together.

> [!sol] Question 2
> Heights cancel, so divide horizontal intersection length by union length. AB gives $8/16=1/2$, AC gives $7/17$ and BC gives $11/13$. With $>$, A removes nothing and B removes C. Keep **A, B**. With $\ge$, A immediately removes B. Keep **A, C**.

> [!sol] Question 3
> The $(P,R)$ pairs are $(0,0)$, $(1/2,1/3)$, $(2/3,2/3)$ and $(1/2,2/3)$. Both recall increases use envelope height $2/3$. The last interval contributes zero. $AP=2(1/3)(2/3)=4/9$. Hence $\mathrm{mAP}=(4/9+2/3)/2=5/9$.

> [!sol] Question 4
> $5B+C=19$, shape $5\times5\times19$, with $25\cdot3=75$ boxes. Cells are 100 wide and 60 high. Centre $(1.5\cdot100,3.25\cdot60)=(150,195)$, box width 100 and height 60. Corners $(100,165)$ and $(200,225)$. Dog score $0.6\cdot0.7=0.42$.

> [!sol] Question 5
> The IoUs are $4/9$ and $9/16=0.5625$. Predictor 2 wins despite its lower confidence.
> $L_{\rm loc}=5(0.4-0.3)^2=0.05$.
> $L_{\rm conf}=(0.5-0.5625)^2+0.5(0.7)^2$ $=0.00390625+0.245=0.24890625$.
> $L_{\rm cls}=0.1^2+0.1^2=0.02$. Total $0.31890625$.

# Memory card

| Concept | Remember |
|---|---|
| Detection | A class, box and score per instance |
| Sliding window | Scan positions and scales. OverFeat converts FC layers to convolutions |
| Selective Search | Merge neighbours by colour, texture, size and fill. Keep intermediate regions |
| R-CNN | Proposals, crops, per-region CNN, SVMs, box regression, NMS |
| SPPNet | Shared feature map, fixed bin count at each level |
| IoU | Intersection over union. Subtract overlap once in the union |
| YOLO v1 | Centre selects cell, $B$ boxes share $C$ class scores |
| Tensor | $S\times S\times(5B+C)$, VOC $7\times7\times30$ |
| Decode | $x,y$ relative to cell. $w,h$ relative to image |
| Score | Confidence times conditional class probability |
| NMS | Keep highest remaining score, remove heavy overlaps, repeat |
| Matching | Same image and class, sufficient IoU, each GT used once |
| Precision | $TP/(TP+FP)$ |
| Recall | $TP/(TP+FN)$ |
| AP | All-points uses $\sum\Delta R\,P_{\rm int}$ |
| mAP | Average class APs, specify protocol |
| v1 loss | Centre, square roots of sizes, confidence, class. $\lambda_{\rm coord}=5$, $\lambda_{\rm noobj}=0.5$ |
| Two-stage, one-stage | R-CNN finds proposals, then classifies. YOLO and SSD predict directly. DETR uses a Transformer |
| YOLO | v2 anchors, v3 three scales, v4 CSPDarknet53, v8 anchor-free, v10 NMS-free, v12 area attention |

# Going deeper: Fast R-CNN and Faster R-CNN

The R-CNN section left three problems. SPPNet fixed only the first: the convolutions run once per image. The other two, multi-stage training and post-hoc SVMs that cannot update the CNN, were solved by Fast R-CNN (Girshick, 2015). Proposal search then became the slowest step, and Faster R-CNN (Ren et al., 2015) replaced Selective Search with a network. These three papers form a chain: each step fixes exactly one weakness of the one before. Faster R-CNN is still the standard template of a two-stage detector.

## Fast R-CNN

SPPNet already shared convolutions but trained SVMs separately. [Fast R-CNN](https://arxiv.org/abs/1504.08083) uses **RoI pooling**, much like one level of SPP. For $2\times2$ output in the pooling diagram above, keep just $6,8,9,7$ and omit the $1\times1$ level. Two branches after the FC layers train together with a multi-task loss. One predicts softmax classes including background, the other adjusts foreground boxes. Gradients pass through RoI pooling to the CNN. With VGG16 each RoI is pooled to a $7\times7$ grid in every channel.

**Image-centric sampling.** The SPPNet section explained why backpropagation through the convolutions is expensive when every RoI comes from a different image. Fast R-CNN takes few images and many RoIs per image. The paper uses mini-batches of 2 images with 64 RoIs each, 128 RoIs in total. RoIs from the same image share one feature map, so the convolutions run forward and backward only twice for the whole mini-batch. About 25% of the RoIs are foreground, meaning IoU with some GT of at least 0.5. The rest are background, with maximum IoU in the interval $[0.1,0.5)$.

**Multi-task loss.** Each RoI has a true class $u$, with $u=0$ for background, and a box target $v$. The class branch gives a probability distribution $p$ through softmax. The box branch gives four numbers $t^u$ for class $u$. Both branches train together with one loss:

$$
L=-\log p_u+\lambda\,[u\ge1]\sum_{k\in\{x,y,w,h\}}\operatorname{smooth}_{L_1}(t^u_k-v_k).
$$

The bracket $[u\ge1]$ is 1 for a foreground RoI and 0 for background. Background has no box, so it has no localization loss. The paper uses $\lambda=1$. The smooth L1 function is

$$
\operatorname{smooth}_{L_1}(d)=\begin{cases}0.5d^2, & |d|<1,\\ |d|-0.5, & \text{otherwise.}\end{cases}
$$

Near 0 it behaves like a squared loss and is smooth. Far from 0 it grows linearly and its derivative never exceeds 1, so a badly offset target does not blow up the gradient. R-CNN and SPPNet used an L2 loss for box regression, which is more sensitive to such far-off targets.

> [!ex] By hand
> A car RoI has $p_{\rm car}=0.8$ and offsets $t^u-v=(0.2,-0.4,0,3)$. The class part is $-\ln0.8\approx0.223$. The box part is $0.02+0.08+0+2.5=2.6$. In total $L\approx2.823$. Using $0.5d^2$ for all four numbers would give a box part of $4.6$, and the derivative with respect to the last number would be 3 instead of 1.

No SVMs, no features cached on disk, and the whole network trains in one stage. According to the paper, with VGG16 Fast R-CNN trains 9 times faster than R-CNN and runs 213 times faster at test time. Compared with SPPNet it trains 3 times faster and tests 10 times faster. Proposals still come from an external algorithm such as Selective Search.

## Faster R-CNN

Once scoring a proposal becomes cheap, finding proposals takes a noticeable share of the work. [Faster R-CNN](https://arxiv.org/abs/1506.01497) runs a **Region Proposal Network** (RPN) on the shared feature map. Each location has multiple anchors. The RPN predicts **objectness** (object or background) and four adjustments per anchor. Decode, filter and run NMS to obtain proposals. A second head assigns specific classes and further refines boxes.

![The RPN tests anchors with a common centre. After refinement and filtering, each proposal draws features from the shared map for classification.](figures/cv19l-rpn-en.svg)

> [!ex] By hand
> Three scales and three aspect ratios give nine anchors per location. A $20\times30$ map has $20\cdot30\cdot9=5400$ anchors before filtering. The original RPN uses two logits (scores before softmax) for object and background, giving 18 logits and $9\cdot4=36$ box adjustments per location.

**Encoding a box relative to an anchor.** The four box adjustments are not pixel coordinates. For an anchor with centre $(x_a,y_a)$ and size $w_a\times h_a$, the target for a GT with centre $(x,y)$ and size $w\times h$ is

$$
t_x=\frac{x-x_a}{w_a},\quad t_y=\frac{y-y_a}{h_a},\quad
t_w=\log\frac{w}{w_a},\quad t_h=\log\frac{h}{h_a}.
$$

Dividing the centre offset by the anchor size lets large and small anchors learn the same relative offset. Taking the log of the size ratio puts a box twice the anchor and a box half the anchor at equal distances from 0, one at $+0.693$ and one at $-0.693$. This encoding comes from the box regression of R-CNN, and Fast R-CNN uses it too.

> [!ex] By hand
> An anchor has centre $(100,100)$ and size $128\times64$. The GT has centre $(116,92)$ and size $160\times64$. The targets are $t_x=16/128=0.125$, $t_y=-8/64=-0.125$, $t_w=\ln1.25\approx0.223$, $t_h=\ln1=0$. Decoding back: $x=x_a+t_xw_a=116$ and $w=w_ae^{t_w}=160$.

**Labelling anchors for training.** An anchor is positive if its IoU with some GT exceeds 0.7, or if it is the anchor with the highest IoU for some GT. The second condition guarantees that every GT gets at least one anchor. An anchor is negative if its IoU is below 0.3 for every GT. The remaining anchors do not enter the loss. Each image contributes 256 anchors, positives and negatives in a ratio of up to 1:1. At run time the decoded proposals go through NMS with threshold 0.7 before reaching the second head. With VGG16 the whole system runs at about 5 frames per second on a GPU.

# Going deeper: same table, different AP

The AP section above used all-points interpolation. It is not the only way. The same ranked table can give different AP values under different protocols, so an AP number means something only together with how it was computed. We recompute the five-detection table above under the two most common protocols, VOC 2007 and COCO.

**VOC 2007** averages the precision envelope at 11 recall levels $0,0.1,\ldots,1$. In the five-detection table, levels 0 through 0.2 give three ones, 0.3 through 0.7 give five values of 0.6, and the last three give zeros.

$$
AP_{11}=\frac{3\cdot1+5\cdot0.6+3\cdot0}{11}
=\frac6{11}\approx0.5455.
$$

All-points gives 0.55 because it uses the actual width of each recall step. Both differ from simply averaging precision at the TPs, $(1+1/2+3/5)/3=0.70$, which also fails to account for all four GT objects.

Standard **COCO bounding box AP** uses 101 recall levels from 0 to 1 in steps of 0.01. Repeat matching for ten IoU thresholds from 0.50 to 0.95 in steps of 0.05. For example IoU 0.78 passes 0.75 but fails 0.80. The main AP averages over recall levels, IoUs and valid classes, for all object sizes and a default cap of 100 detections per image. AP50 uses only IoU 0.50. Always specify the protocol when comparing results.

# Further reading

- Uijlings et al., [Selective Search for Object Recognition](https://doi.org/10.1007/s11263-013-0620-5), IJCV 2013.
- Sermanet et al., [OverFeat: Integrated Recognition, Localization and Detection using Convolutional Networks](https://arxiv.org/abs/1312.6229), ICLR 2014.
- Girshick et al., [Rich Feature Hierarchies for Accurate Object Detection and Semantic Segmentation](https://arxiv.org/abs/1311.2524), CVPR 2014.
- He et al., [Spatial Pyramid Pooling in Deep Convolutional Networks for Visual Recognition](https://arxiv.org/abs/1406.4729), ECCV 2014.
- Redmon et al., [You Only Look Once: Unified, Real-Time Object Detection](https://arxiv.org/pdf/1506.02640), CVPR 2016, section 2.2 on training.
- Girshick, [Fast R-CNN](https://arxiv.org/abs/1504.08083), ICCV 2015. Ren et al., [Faster R-CNN](https://arxiv.org/abs/1506.01497), NeurIPS 2015.
- Also worth reading are the YOLO9000, YOLOv3, YOLOv4, YOLOv7 and YOLOv9 papers (linked above) and the survey by Jegham et al., YOLO Evolution: A Comprehensive Benchmark and Architectural Review of YOLOv12, YOLO11, and Their Previous Versions, 2025.
- [PASCAL VOC 2010 Development Kit](https://www.robots.ox.ac.uk/~vgg/projects/pascal/VOC/voc2010/htmldoc/), [VOC evaluation code](https://github.com/rbgirshick/py-faster-rcnn/blob/master/lib/datasets/voc_eval.py), [COCO evaluation code](https://github.com/cocodataset/cocoapi/blob/master/PythonAPI/pycocotools/cocoeval.py).
