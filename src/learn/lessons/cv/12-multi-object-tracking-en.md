---
title: "CV 12: Multi-object tracking"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, Tracking"
summary: "From tracking-by-detection to SORT, DeepSORT, FairMOT and ByteTrack, with step-by-step calculations for Hungarian assignment, MOTA, MOTP, IDF1 and HOTA."
lang: "en"
translation: "cv/12-multi-object-tracking"
twin: "yes"
---

Two people walk past each other in a shop doorway. The one with a backpack starts on the left. A second later the backpack is on the right. The camera still sees two people, but if we always call the person on the left number 1, the backpack has just changed owners. This lesson goes from keeping an **ID** across frames to scoring a tracker when it misses people or mixes up their IDs.

> [!key] What you need
> Lesson [7](/learn/cv/7-homography-ransac-tracking) on the Kalman filter, [8](/learn/cv/8-neural-networks-cnn) on CNNs and [9](/learn/cv/9-object-detection) on bounding boxes, detectors and IoU. At level A you should be able to do the calculations by hand. At level B, understand and remember the method. At level C, read for the main idea.

> [!tip] Roadmap
> Follow two people across frames. SORT uses motion and IoU. DeepSORT adds appearance. FairMOT learns to locate people and tell them apart. ByteTrack gives low-score detections a second chance. After a few newer models we score a tracker on a four-frame video. The two “Going deeper” sections after the memory card show why applying a threshold before or after assignment can change the matches and how to compute HOTA over all 19 thresholds.

# Object tracking

A **frame** is one image in a video. Object detection gives us a set of bounding boxes, classes and confidence scores for that image. Two boxes labelled “person” can belong to different people. Object tracking estimates each object's **state** over time. Here we want box position, size and a consistent ID for each object.

![Two people trade places. From left to right the IDs change order from 1, 2 to 2, 1.](figures/cv22a-crossing-en.svg)

- **Single-object tracking (SOT)** typically starts with a box in the first frame, say around the person with the backpack. Follow that particular person.
- **Multi-object tracking (MOT)** follows several objects at once. A third person walking in needs a new ID. Someone walking out may disappear. The number of tracks can change.

Detection and tracking differ in the following ways.

| | Object detection | Object tracking |
|---|---|---|
| Question | What is this and where is it? | Where is this specific object going? |
| Input | One static image | A video, with temporal consistency |
| Output | A set of bounding boxes and class labels | Time-consistent bounding boxes with IDs |

A **track** stores successive estimates associated with one ID. The path through time is a **trajectory**. This lets us measure how far each player ran, tell which car is approaching in a driving video, count people crossing a doorway or collect views of the same person for action recognition.

The hard part comes when one person hides the other (**occlusion**). A detector may miss the person behind (**missed detection**) or mistake a reflection for a person (**false positive**). Similar clothing, abrupt turns, light variation and camera movement all complicate matching.

Suppose the person with the backpack disappears behind the door and comes back into view. If that person is **missing** from the tracker output, the trajectory can break into pieces. Each piece is a **fragment**. When the person reappears, the tracker may recover the original ID or assign a different one. Only a change of ID counts as an **ID switch**. The MOT metrics section shows how to count these errors separately.

The history of tracking can be summarised as follows (level C). Before 2010 the tools were optical flow, feature trackers and probabilistic models such as the Kalman filter and particle filter of lesson [7](/learn/cv/7-homography-ransac-tracking). In the 2010s deep learning entered SOT through Siamese networks, then tracking-by-detection came to dominate MOT with SORT, DeepSORT and the JDE models. From about 2020 there are end-to-end Transformer models such as TrackFormer and MOTR, followed by work that combines tracking with vision-language models such as Grounding DINO.

## Three ways to classify a tracker (level B)

| Criterion | Two options |
|---|---|
| Initialization | Detection-based tracking takes boxes from a detector. Detection-free tracking can start from a box drawn by the user. |
| Processing | Online tracking at frame 5 uses data up to frame 5. Offline tracking can look at frame 6 to revise frame 5. |
| Type of output | Deterministic tracking gives the same result every time it is run on the same video. Stochastic tracking has a random step, so results can differ between runs, for instance the random sampling of the particle filter in lesson [7](/learn/cv/7-homography-ransac-tracking). |

The three criteria are independent. SORT is detection-based, online and deterministic. The Kalman filter inside SORT does model uncertainty with a Gaussian, but none of its computations is random, so the output is still deterministic.

These criteria follow the classification in “Multiple Object Tracking: A Literature Review” by Luo et al., listed under Further reading. For the shop doorway we choose detection-based tracking so the tracker can start following people who enter after the first frame.

# Tracking-by-detection

Split the job in two. A **detector** locates objects in each image. **Data association** links new detections to existing tracks. Suppose the detector returns the left box first in both images. Once the people cross, the first detection must go to track 2.

> [!def] Detection and tracklet
> The box the detector returns for the person with the backpack in one frame is a **detection**. In the next frame the detector returns another box for that person. Linking detections of the same person over a few successive frames gives a short stretch of track called a **tracklet**.

## Four stages of the pipeline

![The four stages of tracking-by-detection. The first two read information from the image, the last two link detections to tracks.](figures/cv22n-pipeline-en.svg)

1. **Detection**. Run a detector such as YOLO or SSD (one-stage), or Faster R-CNN (two-stage, with region proposals, slower but usually better on small objects). If a person never produces a box, association has nothing to link for that person. This is called garbage in, garbage out: a tracker is only as good as its detector.
2. **Feature extraction**. Read the box centre and size, possibly also a visual feature from the image inside. On the track side a **motion model** predicts the current location from past ones.
3. **Affinity**. Compare each track with each detection. Larger **similarity** means a closer match. Smaller **cost** or distance means a better fit. An IoU of $0.8$ gives cost $1-0.8=0.2$. A similarity need not be a probability.
4. **Association**. Choose pairs using each track and detection at most once in the frame. Then correct matched states and handle the leftovers.

There are two reasons for a motion model. First, it reduces the search space: each track only needs to be compared with detections near its predicted position. Second, it smooths the noisy boxes of the detector. The most common motion model is the Kalman filter with its two phases. **Predict** estimates the new position from the velocity. **Update** (also called correction) corrects that estimate with the actual detection.

## How to choose the pairs

**Nearest neighbour** takes the closest detection for a track. If two tracks want the same box, the order of decisions can matter. The **Hungarian algorithm** considers the cost of the entire assignment in the frame. Global optimality here covers the pairs in the current problem. The tracker can still run online.

Two other approaches (level C) can handle ambiguity. Suppose two assignments have probabilities $0.6$ and $0.4$. **Joint Probabilistic Data Association (JPDA)** sums the probabilities of feasible assignments containing each pair and uses those weights for updates. **Multiple Hypothesis Tracking (MHT)** can keep both histories until a later frame gives stronger evidence for one.

# SORT

**Simple Online and Realtime Tracking** (Bewley et al., 2016) needs only boxes from the detector. The tracker itself runs no extra CNN, only a Kalman filter and the Hungarian algorithm. Each frame is processed in four steps: detection, prediction, association, correction. We walk through each step with the two people from the opening.

> [!tip] SORT update rate
> Bewley et al. measured a tracker update rate of 260 Hz. With boxes already available, SORT ran the Kalman filters and solved the assignment for 260 frames per second in that test. To estimate FPS for the whole pipeline, include the time the detector spends finding boxes in each frame.

## Kalman prediction on a box (level A)

Someone who has been moving right by 2 pixels per frame will probably move about 2 pixels right again. So compare the detection with a **prediction for the same instant**. Each track has a Kalman filter as in lesson [7](/learn/cv/7-homography-ransac-tracking). SORT uses seven numbers to predict a whole box.

$$
\mathbf x=[u,v,s,r,\dot u,\dot v,\dot s]^\top
$$

$(u,v)$ is the centre. For width $w$ and height $h$, scale $s=wh$ is area and aspect ratio $r=w/h$. Dots denote rates of change per unit time. SORT keeps $r$ constant during prediction. The detector measures only the first four entries.

With constant velocity and a one-frame step, add each rate to the corresponding value. To draw the box again, multiply $s$ by $r$ to obtain $w^2$ and divide $s$ by $r$ to obtain $h^2$.

$$
(u^-,v^-,s^-,r^-)=(u+\dot u,v+\dot v,s+\dot s,r)
$$

$$
w^-=\sqrt{s^-r^-},\qquad h^-=\sqrt{s^-/r^-}
$$

> [!ex] One prediction by hand
> Track 1 has state $(8,10,100,1,2,0,0)^\top$. Its new centre is $(10,10)$ and both sides still measure $\sqrt{100}=10$. Call this predicted box $P_1$. Track 2 stands still at $(24,10)$, giving a predicted box $P_2$ of size $10\times10$.

## IoU cost matrix and correction

The detector returns $D_1$ at $(22,10)$ and $D_2$ at $(12,10)$, also squares of side 10. Their IDs are unknown. Recall from lesson [9](/learn/cv/9-object-detection) that **Intersection over Union** divides the shared area by the union area.

$$
I_{ij}=\frac{|P_i\cap D_j|}{|P_i\cup D_j|},\qquad C_{ij}=1-I_{ij}
$$

![SORT predicts centres at 10 and 24. Detections centred at 22 and 12 give off-diagonal matches.](figures/cv22b-iou-en.svg)

> [!ex] The whole matrix by hand
> $P_1$ spans $x=5$ to $15$, $D_2$ spans $7$ to $17$. The intersection is $15-7=8$ wide and 10 high. IoU is $80/(100+100-80)=2/3$. $P_2,D_1$ are also 2 pixels apart. The other pairs do not overlap. Rows are tracks, columns are detections.
>
> $I=\begin{bmatrix}0&2/3\\2/3&0\end{bmatrix}$, $C=\begin{bmatrix}1&1/3\\1/3&1\end{bmatrix}$.
>
> Pairing $1\to D_2$, $2\to D_1$ costs $2/3$. Pairing in return order costs $2$. Both chosen pairs pass the chosen threshold $\mathrm{IoU}_{\min}=0.3$.

**Correction** uses the measurement from the assigned detection. The Kalman gain determines how much of the difference between measurement and prediction to use. If the horizontal coordinate has gain $0.75$ and the other components contribute nothing to it, the updated centre is $10+0.75(12-10)=11.5$. The filter also updates uncertainty and can correct velocity through its correlation with position.

## Hungarian assignment on a 3 × 3 matrix (level A)

With a fixed number $n$ of pairs, total cost is $n-\sum I_{ij}$ over the chosen pairs. Minimising cost maximises total IoU. Picking the cheapest cell first can leave a very expensive cell for a later track.

> [!ex] Hungarian algorithm by hand
> To see the steps clearly, use general integer costs here, independent of IoU. Three tracks A, B, C must all be paired with detections 1, 2, 3. Choose exactly one cell in each row and column.
>
> $C=\begin{bmatrix}4&1&3\\2&0&5\\3&2&2\end{bmatrix}$.
>
> Greedy picks B2 for its zero cost, then C3 and A1. The total is $0+2+4=6$. We can do better.

**Step 1.** Subtract each row minimum, respectively $1,0,2$. Every assignment uses one entry per row so every total falls by $3$. Repeat for the columns of the new matrix, subtracting $1,0,0$. The ranking of assignments stays the same.

$$
\begin{bmatrix}3&0&2\\2&0&5\\1&0&0\end{bmatrix}
\longrightarrow
\begin{bmatrix}2&0&2\\1&0&5\\0&0&0\end{bmatrix}
$$

**Step 2.** Look for three zeros in distinct rows and columns. Both A and B have only column 2 available. Cover all zeros with the fewest horizontal and vertical lines. Column 2 and row C suffice. One line cannot cover both A2 and C1.

**Step 3.** The smallest uncovered value is $1$ at B1. Subtract $1$ from every uncovered cell, add $1$ to the twice-covered cell C2 and leave singly covered cells alone. This amounts to subtracting $1$ from rows A and B and adding $1$ to column 2. Every assignment loses another $1$.

$$
\begin{bmatrix}1&0&1\\0&0&4\\0&1&0\end{bmatrix}
$$

![Hungarian algorithm from the original costs to a two-line cover and three independent zeros.](figures/cv22c-hungarian-en.svg)

**Step 4.** A has only A2 at zero. Column 2 is taken, so B takes B1 and C takes C3. The final matrix gives zero total, the lowest possible since all entries are nonnegative. Read the **original matrix** for the optimum cost $1+2+2=5$. If there are too few independent zeros, repeat the cover and adjustment steps.

There are two quick checks. The amounts subtracted in the three reductions add up to $3+1+1=5$, exactly the optimum cost. Also, a $3\times3$ matrix has only $3!=6$ assignments. Listing them all gives $6,11,5,9,7,6$ and the smallest is 5. With $n$ tracks there are $n!$ assignments, too many to list, while the Hungarian algorithm needs on the order of $n^3$ operations.

## Track birth and death (level B)

In practice three tracks may face only two detections. A rectangular assignment leaves at least one track unmatched. Even with equal counts, a proposed match may have too little overlap. In the SORT procedure, reject pairs below $\mathrm{IoU}_{\min}$ after assignment and return both ends to the unmatched sets.

- A **matched track** keeps its ID, updates from the detection and resets consecutive misses to zero.
- An **unmatched detection** starts a new track with zero initial velocity and large velocity uncertainty. One image tells us little about speed. Requiring repeated hits before reporting a track helps suppress false positives.
- An **unmatched track** only predicts. Keep it too long and its prediction can drift onto another person. Delete it too early and a brief occlusion can cost someone their ID.

The SORT paper sets $\mathrm{IoU}_{\min}=0.3$ and $T_{\mathrm{Lost}}=1$, so a track is dropped almost as soon as its detection is lost. The paper explains that the constant velocity model predicts poorly without correction, and that finding an object again after a long time is outside the aim of SORT. As a result, a person hidden for a few frames comes back with a new ID. DeepSORT targets exactly this weakness.

> [!ex] By hand with an explicit deletion rule
> Allow one miss and delete when consecutive misses **exceed** 1. An established track has hit, miss, hit, miss, miss. The counter reads $0,1,0,1,2$. The ID survives at frame 3 and is deleted at frame 5. Keeping a track in memory need not mean reporting a box during occlusion.

# DeepSORT

When two people pass closely, both new boxes may overlap both predictions. A backpack can now tell us more than a few pixels. **DeepSORT** (Wojke et al., 2017) adds appearance to association. In the paper's experiments this reduced identity switches by 45% relative to SORT. The improvement depends on the data.

## Appearance embedding and cosine distance (level A)

Crop the image at each detection. A CNN as in lesson [8](/learn/cv/8-neural-networks-cnn), trained for **re-identification (Re-ID)**, maps each crop to a vector called an **embedding**. Training aims to keep different views of one person close in this space. The original model gives 128 components and normalises the vector to unit length.

A person looks different from the front and back. Each track $i$ therefore keeps a **gallery** $\mathcal R_i$ of up to 100 recent descriptors in the paper. For unit vectors the dot product is the cosine of their angle. Find the stored view most like detection $j$ by taking the smallest cosine distance.

$$
d^{(2)}(i,j)=\min_{\mathbf r\in\mathcal R_i}
(1-\mathbf r_j^\top\mathbf r)
$$

> [!ex] By hand in two dimensions
> Store $(1,0)$ and $(0,1)$. The detection has $\mathbf r_j=(0.6,0.8)$ with length $\sqrt{0.36+0.64}=1$. The distances are $1-0.6=0.4$ and $1-0.8=0.2$. Take $0.2$. With a threshold of $0.25$, appearance admits this pair.

## Mahalanobis gating (level A)

Two people at opposite ends of the image may carry similar backpacks. Before accepting a pair, check if the person could plausibly have reached the new location in the time available. A **gate** rules out implausible pairs.

> [!warn] DeepSORT changes the SORT state
> DeepSORT keeps the workflow of SORT. However, in the DeepSORT paper the measurement is $(u,v,\gamma,h)$ with $\gamma=w/h$. The state adds velocities for **all four** quantities, giving eight dimensions. SORT uses $(u,v,s,r)$ and three velocities, giving seven.

A horizontal error of 4 pixels might be ordinary when the horizontal prediction is uncertain. A vertical error of 4 pixels might be very unusual if the vertical prediction is precise. Divide each error by the corresponding standard deviation, square and sum. For correlated errors use the full covariance matrix.

Let $\mathbf y_i$ be the prediction projected into measurement space and $\mathbf d_j$ the new measurement. The covariance of their difference is $S_i=HP_i^-H^\top+R$, where $H$ selects the four measured components, $P_i^-$ is the predicted covariance and $R$ is the measurement noise covariance. The **squared Mahalanobis distance** is

$$
d^{(1)}(i,j)=(\mathbf d_j-\mathbf y_i)^\top
S_i^{-1}(\mathbf d_j-\mathbf y_i).
$$

Under the model's Gaussian error assumption, the standardised sum of squares follows a $\chi^2$ distribution with four degrees of freedom. Its 95th percentile is $9.4877$. Compare $d^{(1)}$ directly to this value without taking a square root.

![A slice of the gate at fixed γ and h. Residual (4, 2) is inside the ellipse and (6, 1) is outside.](figures/cv22d-gate-en.svg)

> [!ex] Two pairs by hand
> Take $S_i=\operatorname{diag}(4,1,0.01,9)$. The last two residual components vanish. Residual $(4,2,0,0)$ gives $4^2/4+2^2/1=8$, passing the gate. For $(6,1,0,0)$ we get $6^2/4+1^2/1=10$, which is larger than $9.4877$. This pair is rejected before appearance is considered, even if its cosine distance is zero.

## Matching cascade and track management (level B)

In the paper, superscript 1 denotes motion and 2 denotes appearance. A pair must pass both gates to be eligible in the cascade. To rank pairs the paper allows a mix of the costs.

$$
c_{ij}=\lambda d^{(1)}(i,j)+(1-\lambda)d^{(2)}(i,j)
$$

With $\lambda=0$ as in the paper's experiments, the passing pair above costs $0.2$ if we use the gallery just computed. Motion can still veto a pair.

> [!key] Gates and the matching cascade
> The motion and appearance gates decide whether **one pair** of a track and a detection is eligible. If two tracks pass both gates for the same detection, we still have to decide which track gets the box. The **matching cascade** determines which group of tracks gets to match first.

A track unseen for a while has greater uncertainty. For a 4-pixel error, variance 1 contributes $16$ while variance 4 contributes only $4$. A stale track may pass the gate too easily. DeepSORT gives priority to recently seen tracks.

1. After prediction, group **confirmed tracks** by frames since the last successful update. Group 1 was seen in the previous frame.
2. Run Hungarian assignment for group 1 with eligible detections. Remove matched detections from the list. Repeat for groups 2, 3 and so on up to the age limit.
3. Finally try IoU matching on remaining detections for unconfirmed tracks and unmatched group 1 confirmed tracks.

![The cascade lets the recently seen track match first. The older track can only consider D2.](figures/cv22e-cascade-en.svg)

> [!ex] Two rounds by hand
> Track A in group 1 costs $(0.10,0.20)$ against $(D_1,D_2)$. Track B in group 3 costs $(0.05,0.18)$. All pairs pass. A takes $D_1$ first and B takes $D_2$, totalling $0.28$. A joint assignment would take A2 and B1 for $0.25$. The cascade accepts that difference to prioritise A.

DeepSORT uses three states to manage the life cycle of a track. A new track starts as **tentative**. It becomes **confirmed** after 3 consecutive hits, counting the frame of creation. A single miss while it is tentative moves it to **deleted**. For a confirmed track, each successful match resets the consecutive miss counter to zero. The track moves to deleted only when the number of frames since its last match exceeds $A_{\max}=30$.

![The three states of a DeepSORT track and the conditions for moving between them.](figures/cv22m-lifecycle-en.svg)

> [!ex] Reading a sequence of hits and misses
> Require three consecutive hits including creation. Hit, hit, hit makes the track confirmed at its third frame. Hit, miss deletes the track while it is still tentative. A confirmed track that is hidden for 10 frames and then matched again keeps its ID, since $10<30$. SORT with $T_{\mathrm{Lost}}=1$ would have dropped it long before.

# Joint Detection and Embedding with FairMOT (level B)

If a frame contains 20 people, a separate pipeline such as DeepSORT must run the detector and then run a Re-ID network on 20 crops. This design has several limitations. The same image is processed twice. The Re-ID network is trained separately, so its features are not optimised for the detection context. The more crowded the scene, the harder it is to stay real-time.

**Joint Detection and Embedding (JDE)** uses one network to produce bounding boxes and appearance embeddings from a shared feature map. Both branches train together end-to-end. For the 20 people above, we read the embeddings from the detection feature map and skip running a separate Re-ID network on 20 crops. Wang et al. (2020) used this design in their JDE model with an anchor-based detector. The speedup depends on the number of people and the cost of processing each crop. To check whether JDE runs 1.5 to 2 times as fast, time both pipelines on the same video and hardware. Divide the runtime of the separate pipeline by the runtime of JDE.

The two tasks are trained together but have different needs. The detector wants every person to produce the same answer, “person”. Re-ID needs a different feature for each person. According to the FairMOT paper, earlier joint models treated Re-ID as secondary, which hurt identity accuracy. The word “fair” in **FairMOT** (Zhang et al., 2021) refers to treating the two tasks fairly.

FairMOT gives two equal branches access to the same stride-4 feature map, meaning each cell of the feature map corresponds to $4\times4$ image pixels. The detection branch finds peaks on a **heatmap** (how likely each cell is to contain a centre) and predicts the fractional centre offset and box size. The Re-ID branch gives an embedding at each cell. Read it at the centre cell. This direct centre prediction is **anchor-free**. A centre cell belongs to one person only, so the embedding read there is not mixed across several overlapping anchor boxes. The paper reports a speed of about 30 FPS. The network only gives boxes and embeddings in each frame. Association across time is still needed, with a Kalman filter and the Hungarian algorithm as in the earlier sections.

![Two branches read the same feature cell for centre, offset, box size and embedding.](figures/cv22f-fairmot-en.svg)

> [!ex] Locate the feature by hand
> The object centre in the image is $(43,26)$ pixels. Dividing by 4 gives $(10.75,6.5)$. Rounding down gives zero-based cell $(10,6)$ and offset $(0.75,0.5)$. Check that $4(10+0.75,6+0.5)=(43,26)$.

> [!key] The three detection heads
> In FairMOT the heatmap locates the centre cell. The box offset tells us how far to move horizontally and vertically from the corner of that cell to reach the centre. We used both outputs to recover the centre above. To draw the box we also need the third head, box size, which gives the **width and height of the 2D box** in the image.

# ByteTrack (level A)

The person with the backpack walks behind a pillar. The detector still sees a shoulder but the score falls from $0.92$ to $0.34$. Dropping every box below $0.6$ loses that clue. Starting a track for every weak box might give even a reflection an ID.

**ByteTrack** (Zhang et al., 2022) uses a YOLOX detector and the **BYTE** association algorithm. A weak box may supply enough evidence to **continue** a known track. Starting a **new** track requires stronger evidence. BYTE is only an association method. It needs no extra trained model and can be attached to many detectors and trackers.

1. Predict tracks with a Kalman filter. Split detections by confidence score. Associate the high group first using IoU, optionally with Re-ID depending on the configuration.
2. Use IoU to match still-eligible tracks left over from the first pass with the low group. Occluded crops often give unreliable appearance features.
3. Discard unused low detections. Sufficiently confident unused high detections may start tracks. Still-unmatched tracks can stay in a lost pool for possible recovery before deletion.

![A takes H in pass one. B takes L at IoU 0.70 in pass two. The spare box X is discarded.](figures/cv22g-byte-en.svg)

> [!ex] Two BYTE passes by hand
> For this calculation take high scores from $0.6$ up, low from $0.1$ to below $0.6$, and require at least $0.5$ IoU in either pass. These are exercise thresholds.
>
> H scores $0.92$ with IoUs $0.80,0.10$ against A and B. A takes H. B now considers L (score $0.34$) and X (score $0.22$). Their IoUs are $0.70,0.05$. B takes L and X is discarded. Keeping only the high group would have missed B.

> [!warn] Different conventions
> In Algorithm 1 of Zhang et al., BYTE uses a single threshold $\tau$ to split detections into two groups. Scores above $\tau$ go into the high group and all others go into the low group. The paper uses $\tau=0.6$ by default and keeps lost tracks for 30 frames. The official code also filters out background before the second pass. Only scores above $0.1$ and strictly below the high threshold enter this pass. When calculating by hand, check how the rule treats a score exactly on a threshold.

If the tracker loses B behind the pillar and later recovers B, the gap counts as a **fragmentation**. If B returns with the original ID, the **ID switch** count stays at zero. The MOT metrics section counts both errors on the same video.

> [!key] Two ways to organise matching
> DeepSORT groups **tracks** by time since last observation. BYTE groups **detections** by score. If the person is completely hidden and the detector returns no box, even the second pass has nothing to match.

# SMILEtrack and newer directions (level C)

**SMILEtrack** (Wang et al., 2022) builds on ByteTrack and adds learned appearance features. The model learns to compare two crops. In the **Similarity Learning Module (SLM)** two Siamese branches share weights. **Patch Self-Attention (PSA)** lets image patches use information from one another, for instance a visible shoulder strap when the back is hidden. The **Similarity Matching Cascade (SMC)** uses both appearance and IoU in its high and low passes.

> [!ex] Combining IoU and appearance
> The simplest way to combine two similarities is to add them. With one track and two candidates, the sums of IoU and appearance similarity are $0.70+0.10=0.80$ and $0.45+0.80=1.25$. The second wins despite lower IoU. The sum can exceed 1, so it is not a probability.

> [!key] Matching and GATE in SMILEtrack
> In both passes of SMC, the tracker combines IoU and Re-ID to decide which detection to attach to an existing track. After the first pass a high-score detection may still be unmatched. It might be someone who has just walked into the shop. In the [SMILEtrack paper](https://arxiv.org/abs/2211.08824), **GATE** checks that detection’s own score. If the score exceeds the threshold for starting a track, the tracker creates a new tracklet. Unmatched low-score detections from the second pass cannot start tracks.

Tracking-by-detection trackers can be sorted into families (level C). The joint-detection-embedding family has JDE and FairMOT. The heuristic-based family has ByteTrack and BoT-SORT. The motion-based family has OC-SORT. The affinity learning family has SMILEtrack and StrongSORT. The offline family has SUSHI. These families can overlap. For instance, SMILEtrack learns to compare crops and also groups detections by score as ByteTrack does.

Newer Transformer-based approaches explore different ways to retain or specify the target. A **query** here is a vector a Transformer uses to retrieve relevant image information.

| Model | Main idea |
|---|---|
| [TrackFormer](https://arxiv.org/abs/2101.02702) | Object queries find new objects. Track queries carry known objects into the next frame. |
| [MOTR](https://arxiv.org/abs/2105.03247) | Learns to update track queries across frames. Person 1's query stays supervised by person 1 across the crossing. |
| [MeMOT](https://arxiv.org/abs/2203.16761) | Stores features over time in memory to reuse both recent and older evidence. |
| [Grounding DINO](https://arxiv.org/abs/2303.05499) | An open-set detector accepts prompts such as “person with a backpack”. Maintaining an ID through video still requires tracking. |

# Datasets and SOT metrics

For SOT, **GOT-10k** has more than 10,000 videos covering more than 560 classes of moving objects. **LaSOT** has long videos, about 2,500 frames on average, to test recovery after the object disappears. **VOT** is a yearly series of challenges whose datasets and protocols change with each edition. For MOT, **MOTChallenge** (MOT17, MOT20) focuses on pedestrians, **BDD100K** covers driving scenes with multiple classes and **DanceTrack** has dancers who frequently change places.

> [!ex] Two dancers trading places in DanceTrack
> [DanceTrack](https://arxiv.org/abs/2111.14690) deliberately combines **uniform appearance** with **diverse motion**. Picture two dancers in matching outfits crossing paths and then turning. Clothing colour tells us little about who is who. A constant-velocity prediction keeps each dancer moving along the old path just as they change direction.

## Precision plot and success plot (level A)

**Ground truth (GT)** is the reference supplied by annotators. For one always-visible target compare the reported box with its GT box in every frame. **Centre location error** is the Euclidean distance between centres, $\sqrt{(\Delta u)^2+(\Delta v)^2}$. Boxes with the same centre but very different sizes still give zero error, so we measure IoU too.

- A **precision plot** shows the fraction of frames with error at most $d$ pixels as $d$ varies. When a single number is reported, it is usually the value at $d=20$ pixels.
- A **success plot** shows the fraction of frames with IoU greater than $t$ as $t$ runs from 0 to 1. **AUC** is the area under that curve.

![Horizontal shifts of 0, 2 and 6 pixels give a rising precision plot and a falling success plot.](figures/cv22h-sot-en.svg)

> [!ex] Three frames by hand
> Every box is 10 wide and 10 high. The only errors are horizontal shifts of $0,2,6$ pixels, so precision at $d=3$ is $2/3$. The IoUs are $1$, $80/120=2/3$, $40/160=1/4$. Two frames succeed at $t=0.5$ and just one at $0.75$.
>
> Each frame contributes height $1/3$ from zero to its IoU. Summing three rectangle areas gives continuous AUC $(1+2/3+1/4)/3=23/36\approx0.639$. Sampling a finite grid of thresholds can give a slightly different value.
>
> The value $23/36$ is exactly the mean of the three IoUs. This always holds: the area under the success plot equals the mean IoU over the frames. This is why one can say that AUC averages over all thresholds.

# MOT metrics (level A)

While tracking we match predicted tracks to new detections. When **evaluating**, we match **GT boxes to reported tracker boxes**. A prediction kept only in memory never reaches the evaluator.

## Counting frame by frame

Use one class, no ignored regions and IoU at least $0.5$. Match one-to-one within a frame. A **TP** (true positive) is a match, an **FN** (false negative) is an unmatched GT box and an **FP** (false positive) is an unmatched prediction. If two boxes follow one person, at most one counts as a TP.

An **IDSW** (identity switch) occurs when a previously matched GT is matched to a different ID. For TrackEval's CLEAR count, compare with the last match, even after a gap. The first match establishes a baseline and costs no switch. CLEAR favours retaining valid matches from the preceding frame. In the videos below each box has at most one partner with nonzero IoU, so there are no conflicts.

![Four frames for two people. B is missed in frame 2. A changes from ID 1 to 3 in frame 3, which also contains a spurious ID 9.](figures/cv22i-sequence-en.svg)

In the table $1\ (0.90)$ means ID 1 matches the GT in that column with IoU $0.90$. Box 9 overlaps neither GT.

| Frame | A | B | Extra box | TP | FN | FP | IDSW |
|---|---|---|---|---|---|---|---|
| 1 | 1 (0.90) | 2 (0.80) | | 2 | 0 | 0 | 0 |
| 2 | 1 (0.70) | ∅ | | 1 | 1 | 0 | 0 |
| 3 | 3 (0.80) | 2 (0.90) | 9 | 2 | 0 | 1 | 1 |
| 4 | 3 (0.60) | 2 (0.90) | | 2 | 0 | 0 | 0 |
| Total | | | | 7 | 1 | 1 | 1 |

B returns with ID 2, so there is no switch for B. A receives 3 in frame 3 and keeps it in frame 4. That makes one switch in the video. Losing and recovering B gives one **fragmentation** (an interruption from matched to unmatched and back to matched), possible even without an ID change.

> [!key] Counting GT appearances
> Each GT box in one frame contributes one appearance to **gtDet**, even when the tracker misses it. Two people present in all four frames give $\mathrm{gtDet}=2\cdot4=8$. Every GT box is either matched or left over, so we can check with $TP+FN=7+1=8$. The tracker reports $TP+FP=8$ boxes too, because the extra box happens to offset the missing one in this count.

## MOTA and MOTP

To measure errors per GT appearance, add misses, extra boxes and switches and divide by gtDet. Subtract from 1 so higher scores are better. This is **Multi-Object Tracking Accuracy (MOTA)**.

$$
\mathrm{MOTA}=1-\frac{FN+FP+IDSW}{\mathrm{gtDet}}
$$

For the boxes that matched, we also want to know how tightly they fit the GT. **Multi-Object Tracking Precision (MOTP)** as written in TrackEval averages similarity $S_m$ over matches. Use IoU for boxes.

$$
\mathrm{MOTP}=\frac{\sum_{m=1}^{TP} S_m}{TP}
$$

> [!ex] Four frames by hand
> $\mathrm{MOTA}=1-(1+1+1)/8=5/8=62.5\%$. Arbitrarily many FPs can drive MOTA negative. The maximum is 1 with no errors.
>
> Summing IoUs by frame gives $1.70,0.70,1.70,1.50$. Divide by the match count for $\mathrm{MOTP}=5.60/7=0.80$. Frame 2 contributes only one pair.

> [!warn] Different conventions
> TrackEval averages similarity over matched pairs, so higher MOTP is better. In the original CLEAR MOT paper, Bernardin and Stiefelhagen average distance, so lower MOTP is better. Using distance $1-\mathrm{IoU}$ for the very same pairs gives $1-0.80=0.20$. Before comparing two MOTP scores, check which quantity each one averages. With no TPs the mean is mathematically undefined.

## IDF1, one assignment for the video

One switch can leave half the video under a different ID. MOTA charges one switch error. **Identity F1 (IDF1)** asks how many appearances are correct if we must choose **one** ID mapping for the entire video. The names are arbitrary. For instance, A can be mapped to 3.

Form a table $N_{gp}$ counting frames where GT ID $g$ and prediction ID $p$ are both present and meet the IoU requirement. Count **all eligible pairs** before choosing a mapping. When matches are ambiguous, the list of CLEAR TPs alone is insufficient to build this table.

![IDF1 keeps one column per row. A earns two matches with either 1 or 3. B earns three with 2.](figures/cv22j-identity-en.svg)

Choose a one-to-one set of ID pairs maximising the selected sum, allowing unmatched IDs (or adding dummy rows and columns with zero counts). The sum is **IDTP**. The remaining GT appearances give **IDFN** and the remaining reported appearances give **IDFP**. Apply the F1 formula to these identity counts.

$$
\mathrm{IDF1}=\frac{2\,IDTP}{2\,IDTP+IDFP+IDFN}
$$

The same formula can also be written after dividing numerator and denominator by 2.

$$
\mathrm{IDF1}=\frac{IDTP}{IDTP+0.5\,IDFN+0.5\,IDFP}
$$

IDF1 is the harmonic mean of ID precision and ID recall, with $IDP=IDTP/(IDTP+IDFP)$ and $IDR=IDTP/(IDTP+IDFN)$.

> [!ex] IDF1 by hand
> A gets two matches with 1 and two with 3. Choose A with 1 and B with 2. No assignment beats $2+3=5$ since that already sums both row maxima.
>
> $IDTP=5$. The two appearances of A under ID 3 and one missed B give $IDFN=8-5=3$. The two ID 3 boxes and box 9 give $IDFP=8-5=3$. Thus $\mathrm{IDF1}=10/(10+3+3)=0.625$. In the halved form, $5/(5+1.5+1.5)=0.625$.

IDF1 happens to equal MOTA here. If A keeps ID 1 for three frames and changes to 3 only in the last frame, leaving IoUs unchanged, MOTA stays $5/8$ but $IDTP=3+3=6$ and IDF1 rises to $12/16=0.75$.

## HOTA measures both detection and association

**Higher Order Tracking Accuracy (HOTA)** considers two questions at an IoU threshold $\alpha$. First, what fraction of all matches, extras and misses are matches? This gives **Detection Accuracy**.

$$
\mathrm{DetA}_\alpha=\frac{TP}{TP+FP+FN}
$$

Next pick one TP, say B with 2 in frame 1. Across the video, count how often **these two IDs match each other** relative to all appearances involving either one. This resembles IoU applied to trajectories.

Call the TP under consideration $c$. Suppose $c$ matches GT $g$ with tracker ID $p$. Count three kinds of appearance over the whole video.

- **TPA** (true positive associations): the TPs where $g$ is matched to this same $p$, including $c$.
- **FNA** (false negative associations): the boxes of $g$ not matched to $p$. These are the misses of $g$ and its matches to other IDs.
- **FPA** (false positive associations): the boxes of $p$ not matched to $g$. These are the extra boxes of $p$ and its matches to other people.

$$
A(c)=\frac{|TPA(c)|}{|TPA(c)|+|FNA(c)|+|FPA(c)|}
$$

All TPs of the same pair $(g,p)$ share one score, so it is computed once per pair. Let $G_g$ count boxes of GT $g$, $P_p$ count boxes of tracker ID $p$ and $m_{gp}$ count TPs between the two IDs at level $\alpha$. Then $|TPA|=m_{gp}$, $|FNA|=G_g-m_{gp}$ and $|FPA|=P_p-m_{gp}$. A matched appearance lies in both $G_g$ and $P_p$, so subtract it once.

$$
A(g,p)=\frac{m_{gp}}{G_g+P_p-m_{gp}}
$$

![A and 1 give two TPAs and two FNAs. B and 2 give three TPAs and one FNA. Each TP contributes once.](figures/cv22k-assa-en.svg)

Average $A(c)$ over **individual TPs** to get **Association Accuracy**. This is the first form in the formula below. An ID pair matched three times has three TPs and so counts three times, which is why the second form multiplies $A(g,p)$ by $m_{gp}$.

$$
\mathrm{AssA}_\alpha=\frac{1}{|TP|}\sum_{c\in TP}A(c)
=\frac{\sum_{g,p}m_{gp}\,A(g,p)}{|TP|}
$$

Finally take the geometric mean of the two scores. Unlike the arithmetic mean, the geometric mean is pulled down strongly when either side is weak. A tracker that finds everyone but keeps changing IDs, or one that keeps IDs well but misses many people, cannot reach a high HOTA.

$$
\mathrm{HOTA}_\alpha=\sqrt{\mathrm{DetA}_\alpha\cdot\mathrm{AssA}_\alpha}
$$

> [!ex] By hand at α = 0.5
> $\mathrm{DetA}=7/(7+1+1)=7/9$.
>
> A with 1 has $A(A,1)=2/(4+2-2)=1/2$. A with 3 also gets $1/2$. B with 2 gets $3/(4+3-3)=3/4$. Box 9 adds an FP and produces no TP to contribute to AssA.
>
> $\mathrm{AssA}=(2\cdot1/2+2\cdot1/2+3\cdot3/4)/7=17/28$.
>
> $\mathrm{HOTA}_{0.5}=\sqrt{(7/9)(17/28)}=\sqrt{17}/6\approx0.687$.

When DetA is multiplied by AssA, the $|TP|$ in the numerator of DetA cancels the denominator of AssA. The HOTA paper writes this combined form directly.

$$
\mathrm{HOTA}_\alpha=\sqrt{\frac{\sum_{c\in TP}A(c)}{|TP|+|FN|+|FP|}}
$$

For the four frames the $A(c)$ values sum to $1+1+2.25=4.25$ and the denominator is 9, which gives $\sqrt{4.25/9}\approx0.687$ again.

Now compare the three metrics under one change. Suppose A keeps ID 1 for the first three frames and changes to 3 only in the last frame, with everything else unchanged. Then $A(A,1)=3/(4+3-3)=3/4$ and $A(A,3)=1/(4+1-1)=1/4$. AssA is $(3\cdot3/4+1/4+3\cdot3/4)/7=19/28$. HOTA at $0.5$ is $\sqrt{(7/9)(19/28)}=\sqrt{19}/6\approx0.726$.

| Tracker output | MOTA | IDF1 | HOTA at 0.5 |
|---|---|---|---|
| A changes ID in frame 3 | 0.625 | 0.625 | 0.687 |
| A changes ID in frame 4 | 0.625 | 0.750 | 0.726 |

Both cases have the same numbers of misses, extra boxes and switches, so MOTA stays fixed. IDF1 and HOTA both rise when A keeps the same ID for longer. HOTA also tells us where the gain comes from. The number of matched boxes stays fixed, so DetA is unchanged. A and 1 match for one more frame, raising AssA. DetA measures detection quality, which also affects MOTA. AssA measures how consistently identities are linked, a concern it shares with IDF1.

> [!key] From one IoU threshold to HOTA for the video
> Each row above gives HOTA at **one** $\alpha$. To score the video, Luiten et al. average 19 scores from $0.05$ to $0.95$ in increments of $0.05$. When several boxes compete, HOTA uses the alignment of each ID pair over the whole video to guide assignment within each frame. An ID can still match different IDs in different frames, whereas IDF1 uses one fixed mapping. The “Going deeper” section computes all 19 scores for the four-frame video.

# A full worked problem

> [!ex] Problem
> Two people A and B are present in all three frames. In frame order the reported IDs on A are $(1,1,2)$ and those on B are $(2,2,1)$. Every reported box has IoU 1 with its person and 0 with the other. There are no other predictions. Use threshold $0.5$.
>
> (a) Count TP, FN, FP and IDSW. Compute MOTA and MOTP using IoU.
>
> (b) Find the best global identity mapping. Compute IDTP, IDFP, IDFN and IDF1.
>
> (c) Compute DetA, AssA and HOTA at this threshold. Would averaging over thresholds change HOTA?

## Solution

![The two people exchange IDs in the last frame. Every box still fits one person perfectly.](figures/cv22l-problem-en.svg)

**(a)** There are $2\cdot3=6$ GT appearances. All match, so $TP=6$, $FN=FP=0$. Frame 3 has **two** switches, one for A and one for B. $\mathrm{MOTA}=1-2/6=2/3$. All six IoUs equal 1 so $\mathrm{MOTP}=6/6=1$.

**(b)** With rows A, B and columns 1, 2, the count matrix is $\begin{bmatrix}2&1\\1&2\end{bmatrix}$. Pairing A with 1 and B with 2 gives $2+2=4$ against $1+1=2$. Thus $IDTP=4$, $IDFP=IDFN=6-4=2$ and $\mathrm{IDF1}=8/(8+2+2)=2/3$.

**(c)** $\mathrm{DetA}=6/6=1$. Each GT and predicted ID lasts three frames. For A and 1, two appearances match, A goes with 2 once and 1 goes with B once. So $TPA=2$, $FNA=FPA=1$. The same holds for B and 2. Each of these four TPs gets $2/(3+3-2)=1/2$. The two final TPs each get just $1/(3+3-1)=1/5$.

$$
\mathrm{AssA}=\frac{4(1/2)+2(1/5)}6=\frac25
$$

$$
\mathrm{HOTA}_{0.5}=\sqrt{1\cdot2/5}\approx0.632
$$

Every IoU is zero or one. The matches remain unchanged from $0.05$ through $0.95$, so the mean HOTA is also $\sqrt{2/5}$.

> [!warn] Common mistakes
> - Minimising raw IoU or reading the cost from the reduced matrix.
> - Using area $s$ as height or comparing a square-rooted distance to $9.4877$.
> - Starting tracks from unused low detections.
> - Counting a swap as one IDSW. Each affected GT counts separately.
> - Using the number of people as gtDet. The denominator of MOTA is the total number of GT boxes over all frames.
> - Calling a fragmentation an ID switch. A track that breaks and resumes with the same ID is not a switch.
> - Recomputing the IDF1 mapping every frame or averaging AssA uniformly over distinct ID pairs.

# Five self-check questions

Try these on paper before opening the solutions.

1. A SORT state is $(12,10,200,0.5,3,0,0)^\top$. Predict one frame ahead. Find the new centre, width and height. A detection of the same size is centred at $(17,10)$. Find the IoU and cost.
2. Minimise $C=\begin{bmatrix}0.1&0.3\\0.2&0.9\end{bmatrix}$ with two matches. What would greedy matching cost? If the second row represents a track last seen three frames ago, does SORT automatically give it lower priority?
3. In DeepSORT let $S=\operatorname{diag}(4,1,0.01,9)$ and the residual be $(2,3,0,0)$. The gallery contains only $(1,0)$ and the new unit descriptor is $(0.8,0.6)$. Compute both distances. Can this pair enter the cascade with thresholds $9.4877$ and $0.25$ and $\lambda=0$?
4. BYTE has one unmatched active track. Low detections L and X score $0.30$ and $0.40$ with respective IoUs $0.75$ and $0.15$. Require IoU at least $0.5$. What happens to each? Separately, a clip has three GT appearances, one FN, two FPs and one IDSW. Find MOTA.
5. One GT is detected perfectly in five frames with IDs $(1,1,1,1,2)$ and there are no extra boxes. Compute MOTA, IDF1 and HOTA at $\alpha=0.5$. What changes if ID 2 is used in the final two frames instead?

> [!sol] Question 1
> Centre $(12+3,10)=(15,10)$. $w=\sqrt{200\cdot0.5}=10$, $h=\sqrt{200/0.5}=20$. A horizontal shift of 2 gives intersection $8\cdot20=160$ and union $400-160=240$. IoU $=2/3$, cost $=1/3$.

> [!sol] Question 2
> Off-diagonal matching costs $0.3+0.2=0.5$. Greedy takes $0.1$ first and must then take $0.9$, totalling $1$. If the track is still in SORT's matrix it competes in the same assignment. Giving recent tracks priority in groups is DeepSORT's approach.

> [!sol] Question 3
> $d^{(1)}=2^2/4+3^2/1=10$. $d^{(2)}=1-0.8=0.2$. Appearance passes but motion fails since $10>9.4877$. The pair is excluded from the cascade. Setting $\lambda=0$ only removes the motion term in the cost.

> [!sol] Question 4
> Match L since $0.75\ge0.5$. Discard X despite its higher score since its IoU is only $0.15$ and a low box cannot start a track. For the separate clip, $\mathrm{MOTA}=1-(1+2+1)/3=-1/3$.

> [!sol] Question 5
> One switch gives $\mathrm{MOTA}=1-1/5=0.8$. Choose ID 1 for $IDTP=4$, $IDFN=IDFP=1$, $\mathrm{IDF1}=8/10=0.8$. $\mathrm{DetA}=1$. Each of the first four TPs gets $4/5$, the last gets $1/5$. $\mathrm{AssA}=(4\cdot4+1)/25=17/25$, $\mathrm{HOTA}_{0.5}=\sqrt{17}/5\approx0.825$.
>
> A split of 3 and 2 still gives one switch, so MOTA and DetA stay fixed. $IDTP=3$, $IDFN=IDFP=2$ give $\mathrm{IDF1}=6/10=0.6$. $\mathrm{AssA}=(3^2+2^2)/25=13/25$, $\mathrm{HOTA}_{0.5}=\sqrt{13}/5\approx0.721$.

# Memory card

| Concept | Remember |
|---|---|
| Tracking-by-detection | Detection, feature extraction, affinity, association |
| SORT | Predict $(u,v,s,r)$, match by IoU, then correct |
| Hungarian | Use rows and columns at most once, minimise cost for the required number of pairs |
| Birth, death | Unused detections can start tracks, prolonged misses end tracks |
| DeepSORT | Gate by squared Mahalanobis, compare minimum gallery cosine distance |
| Cascade | Recent tracks first, final IoU fallback |
| Track state | Tentative, confirmed, deleted. The paper uses the first 3 frames and $A_{\max}=30$ |
| FairMOT | Detection and Re-ID share centre features |
| BYTE | High first, low can recover remaining tracks |
| SMILEtrack | SLM learns similarity, SMC combines it with IoU |
| SOT | Precision by centre error (usually reported at 20 pixels), success by IoU, AUC equals mean IoU |
| MOTA | $1-(FN+FP+IDSW)/\mathrm{gtDet}$ |
| MOTP | Mean IoU over TPs (similarity form) |
| IDF1 | One mapping per video, $IDTP/(IDTP+0.5\,IDFN+0.5\,IDFP)$ |
| DetA | $TP/(TP+FP+FN)$ |
| AssA | Mean of $A(c)=TPA/(TPA+FNA+FPA)$ over individual TPs |
| HOTA | Compute $\sqrt{\mathrm{DetA}\cdot\mathrm{AssA}}$ at each threshold, then average |

# Going deeper: when to apply a threshold

Suppose the largest acceptable cost is $0.5$. Consider two tracks and two detections with these costs.

$$
C=\begin{bmatrix}0.1&0.4\\0.4&0.6\end{bmatrix}
$$

Solving first picks the diagonal since $0.1+0.6=0.7$ beats $0.4+0.4=0.8$. Rejecting the pair costing $0.6$ afterwards leaves **one** pair.

If the aim is to maximise the number of valid matches first and minimise cost second, forbid the $0.6$ cell at the start. Matching across the diagonal gives **two** valid pairs. If a complete assignment is impossible, allow unmatched entries, for instance via dummy assignments with a suitable penalty. Minimising nonnegative cost with no penalty for leaving things unmatched allows the empty assignment at cost zero.

# Going deeper: HOTA over all 19 thresholds

Return to the four-frame video and compute HOTA as implemented by Luiten et al. in TrackEval. At each threshold, keep only matches whose IoU reaches or exceeds that threshold. Raising $\alpha$ from $0.60$ to $0.65$ loses the match between A and 3 in frame 4. Both the GT and prediction remain in the video, adding one error on each side. $TP=6$, $FN=FP=2$. ID 3 still lasts two frames but matches only once, so $A(A,3)=1/(4+2-1)=1/5$.

$$
\mathrm{AssA}_{0.65}=\frac{2(1/2)+1(1/5)+3(3/4)}6=\frac{23}{40}
$$

Recompute only when a match drops out. Column $m$ gives counts for (A, 1), (A, 3), (B, 2). At the final threshold there are no TPs and TrackEval gives zero AssA and HOTA here.

| $\alpha$ | Levels | $m$ | DetA | AssA | HOTA per level |
|---|---|---|---|---|---|
| 0.05 … 0.60 | 12 | 2, 2, 3 | 7/9 | 17/28 | 0.6872 |
| 0.65, 0.70 | 2 | 2, 1, 3 | 3/5 | 23/40 | 0.5874 |
| 0.75, 0.80 | 2 | 1, 1, 3 | 5/11 | 53/100 | 0.4908 |
| 0.85, 0.90 | 2 | 1, 0, 2 | 3/13 | 1/3 | 0.2774 |
| 0.95 | 1 | 0, 0, 0 | 0 | 0 | 0 |

Multiply each score by its number of levels, sum and divide by 19. Using the fractions before rounding gives $\mathrm{HOTA}\approx0.5767$. Order matters because taking the square root of the product of two averages generally gives a different answer.

# Further reading

- Bewley et al. (2016), [Simple Online and Realtime Tracking](https://arxiv.org/abs/1602.00763).
- Wojke, Bewley, Paulus (2017), [Simple Online and Realtime Tracking with a Deep Association Metric](https://arxiv.org/abs/1703.07402).
- Zhang et al. (2021), [FairMOT: On the Fairness of Detection and Re-Identification in Multiple Object Tracking](https://arxiv.org/abs/2004.01888).
- Zhang et al. (2022), [ByteTrack: Multi-Object Tracking by Associating Every Detection Box](https://arxiv.org/abs/2110.06864).
- Wu, Lim, Yang (2013), [Online Object Tracking: A Benchmark](https://openaccess.thecvf.com/content_cvpr_2013/papers/Wu_Online_Object_Tracking_2013_CVPR_paper.pdf).
- Bernardin, Stiefelhagen (2008), [Evaluating Multiple Object Tracking Performance: The CLEAR MOT Metrics](https://doi.org/10.1155/2008/246309).
- Ristani et al. (2016), [Performance Measures and a Data Set for Multi-Target, Multi-Camera Tracking](https://arxiv.org/abs/1609.01775).
- Luo et al. (2021), [Multiple Object Tracking: A Literature Review](https://arxiv.org/abs/1409.7618).
- Luiten et al. (2021), [HOTA: A Higher Order Metric for Evaluating Multi-Object Tracking](https://arxiv.org/abs/2009.07736), [TrackEval](https://github.com/JonathonLuiten/TrackEval/tree/master/trackeval/metrics).
