// The Learn shelf: one notebook per university subject. A lesson is a blog-style article;
// `kind: 'notebook'` marks the ones built around a figure the reader can drag.
// `slug` is filled in when the lesson is published; until then the row shows its state.
// `href` is a lesson's first interactive page under public/learn/cv/; the row itself always opens the post at `slug`, which offers those pages as cards near its top.
// A lecture part (no `lessons`) with a `slug` links to its post from the list on the right page.
// A subject may set `spine` (a shorter title for the spine) and `art` (its own cover drawing).
// The shelf adds rows by itself as subjects are added.
export const SUBJECTS = [
  {
    id: 'computer-vision',
    code: 'CV',
    no: '01',
    title: 'Computer Vision',
    hue: '#4C7BE8',
    blurb: 'From pixels to detectors: camera models, features, matching, tracking, CNNs and transformers. One book, written in order: foundations first, then every part builds on the one before.',
    parts: [
      {
        no: '0',
        title: 'Foundations',
        lessons: [
          { no: '0.1', title: 'Vectors and matrices', kind: 'notebook', state: 'done', slug: 'cv/0-1-vectors-matrices', href: '/learn/cv/0-1-dot-product/' },
          { no: '0.2', title: 'Derivatives, gradient, chain rule', kind: 'article', state: 'done', slug: 'cv/0-2-derivative-gradient' },
          { no: '0.3', title: 'Probability and statistics', kind: 'article', state: 'done', slug: 'cv/0-3-probability-statistics' },
          { no: '0.4', title: 'Machine learning basics', kind: 'article', state: 'done', slug: 'cv/0-4-machine-learning-basics' },
          { no: '0.5', title: 'Digital images and convolution', kind: 'notebook', state: 'done', slug: 'cv/0-5-digital-images-convolution', href: '/learn/cv/0-5-conv-1d/' },
        ],
      },
      { no: '1', title: 'Camera models and calibration', slug: 'cv/1-camera-calibration' },
      { no: '2', title: 'Edges and contours', slug: 'cv/2-edges-contours' },
      { no: '3', title: 'Corners and blobs', slug: 'cv/3-corners-blobs' },
      { no: '4', title: 'SIFT and HOG', slug: 'cv/4-sift-hog' },
      { no: '5', title: 'Similarity measures', slug: 'cv/5-similarity-measures' },
      { no: '6', title: 'Global features', slug: 'cv/6-global-features' },
      { no: '7', title: 'Homography, RANSAC and tracking filters', slug: 'cv/7-homography-ransac-tracking' },
      { no: '8', title: 'Neural networks and CNNs', slug: 'cv/8-neural-networks-cnn' },
      { no: '9', title: 'Object detection', slug: 'cv/9-object-detection' },
      { no: '10', title: 'Attention and Vision Transformers', slug: 'cv/10-attention-transformers' },
      { no: '11', title: 'GANs', slug: 'cv/11-gans' },
      { no: '12', title: 'Multi-object tracking', slug: 'cv/12-multi-object-tracking' },
    ],
  },
];

// Spines that are still blank: subjects waiting for their notes. They can be picked too;
// the notebook then turns to an empty page.
export const BLANKS = [
  { id: 'blank-1', blank: true, w: 58, h: 288 },
  { id: 'blank-2', blank: true, w: 70, h: 250, lean: true },
  { id: 'blank-3', blank: true, w: 50, h: 310 },
].map((b, i) => ({ ...b, no: String(SUBJECTS.length + 1 + i).padStart(2, '0') }));
