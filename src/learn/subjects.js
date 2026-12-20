// The Learn shelf: one notebook per university subject. A lesson is a blog-style article;
// `kind: 'notebook'` marks the ones built around a figure the reader can drag.
// `slug` is filled in when the lesson is published; until then the row shows its state.
// A subject may set `spine` (a shorter title for the spine) and `art` (its own cover drawing).
// The shelf adds rows by itself as subjects are added.
export const SUBJECTS = [
  {
    id: 'computer-vision',
    code: 'CV',
    no: '01',
    title: 'Computer Vision',
    hue: '#4C7BE8',
    blurb: 'From pixels to detectors: camera models, features, matching, tracking, CNNs and transformers. Written while revising for the final, foundations first.',
    parts: [
      {
        no: '0',
        title: 'Foundations',
        lessons: [
          { no: '0.1', title: 'Vectors and matrices', kind: 'notebook', state: 'done', slug: '2026-12-20-cv-0-1-vectors-matrices' },
          { no: '0.2', title: 'Derivatives, gradient, chain rule', kind: 'article', state: 'done', slug: '2026-12-20-cv-0-2-derivative-gradient' },
          { no: '0.3', title: 'Probability and statistics', kind: 'notebook', state: 'done', slug: '2026-12-20-cv-0-3-probability-statistics' },
          { no: '0.4', title: 'Machine learning basics', kind: 'notebook', state: 'done', slug: '2026-12-20-cv-0-4-machine-learning-basics' },
          { no: '0.5', title: 'Digital images and convolution', kind: 'notebook', state: 'done', slug: '2026-12-20-cv-0-5-digital-images-convolution' },
        ],
      },
      { no: '1', title: 'Camera models and calibration' },
      { no: '2', title: 'Edges and contours' },
      { no: '3', title: 'Corners and blobs' },
      { no: '4', title: 'SIFT and HOG' },
      { no: '5', title: 'Similarity measures' },
      { no: '6', title: 'Global features' },
      { no: '7', title: 'Homography, RANSAC and tracking filters' },
      { no: '8', title: 'Neural networks and CNNs' },
      { no: '9', title: 'Object detection' },
      { no: '10', title: 'Attention and Vision Transformers' },
      { no: '11', title: 'GANs' },
      { no: '12', title: 'Multi-object tracking' },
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
