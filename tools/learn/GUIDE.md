# How a Learn lesson is written

Lessons in `src/learn/lessons/<subject>/` are the public course on the Learn page. Junior students use them as a trusted source, so the bar is high: correct, careful, complete, easy to follow, and led into step by step. The site is the author's own textbook: the author has read how the best universities teach each topic and rewrites it in their own way. The page is the source. Never mention slides, a lecturer, a course syllabus, an exam, "the lecture", "thầy", or what is "in" or "outside" any programme. A reader who has never seen any course material must find every page complete on its own. Nothing should "fall from the sky": every formula is motivated before it appears, every new term is defined the first time it is used, and every idea gets a concrete example with real numbers.

Read `src/learn/lessons/cv/2-edges-contours.md` and `cv/1-camera-calibration.md` before writing. They are the reference for tone, depth and layout.

## Files

- Vietnamese: `src/learn/lessons/cv/<N>-<slug>.md`. English twin: `<N>-<slug>-en.md`. Both are full lessons with the same content, not a summary.
- Front matter (VI):

```
---
title: "CV 5: Similarity measures"
date: "2026-12-21"
author: "Thanh Nhan"
tags: "Computer Vision, <topic>"
summary: "<one plain sentence listing what the lesson covers>"
lang: "vi"
translation: "cv/<N>-<slug>-en"
---
```

  The EN file has `lang: "en"`, `translation: "cv/<N>-<slug>"` and `twin: "yes"`.
- Do not write "next lesson is ..." at the end. The page adds previous / next cards itself.

## Language

- Vietnamese text keeps every technical term in English and never translates it: write eigenvector, histogram intersection, bounding box, anchor box, attention, loss. Vietnamese is only for the explaining sentences. Headings are English-first where they name a concept.
- Short, plain sentences. No marketing tone, no taglines, no rhetorical questions in a row. Do not use the middle dot "·" as a separator. Avoid em dashes; use a comma, a colon or a new sentence.
- Never put Vietnamese words inside math. `$\text{...}$` with Vietnamese breaks the page.
- Long inline math overflows on phones. Split it into several `$..$` pieces or use a display block `$$..$$`.
- KaTeX is available: `$..$` inline, `$$..$$` display.

## Structure of a lesson

1. A hook paragraph: a concrete situation that shows why the topic exists (what problem it solves), then one sentence on what the lesson covers.
2. `> [!key] Bài này cần gì` (EN: `What you need`): earlier lessons it builds on, with links like `[0.3](/learn/cv/0-3-probability-statistics)`, and the A / B / C levels: A = must be able to compute by hand, B = understand and remember, C = read once.
3. `> [!tip] Lộ trình` (EN: `Roadmap`): the path through the lesson in a few sentences, and which deeper sections ("Đi sâu hơn") come after the memory card.
4. The body, in the most natural teaching order, one `#` section per big idea, `##` for steps. For each idea: why we need it, the intuition (often a picture), the definition / formula, then a small hand-worked example with numbers (`> [!ex] Tính tay`). Mark the level in the heading when it matters, for example `(mức C)`.
5. Where sources genuinely use different conventions (sign, normalisation, indexing, a factor 1/2), teach one clearly and add a `> [!warn] Ký hiệu khác nhau` (EN: `Different conventions`) giving the other form, attributed to the books or papers that use it. Never attribute anything to slides or a lecturer.
6. `# Bài tập tổng hợp có lời giải` (EN: `A full worked problem`): one full multi-part problem in English with a full solution, then `> [!warn] Hay sai` (common mistakes).
7. `# Năm câu tự kiểm tra` (EN: `Five self-check questions`): five questions in English, mostly hand-computable. Then one folded solution per question:

```
> [!sol] Câu 1
> ...
```

   (EN: `> [!sol] Question 1`). Check every number twice.
8. `# Thẻ ghi nhớ` (EN: `Memory card`): a two-column table, one line per concept.
9. `# Đi sâu hơn: ...` (EN: `# Going deeper: ...`): 1 to 3 sections on related material that good courses teach (Stanford CS131 / CS231A / CS231n, CMU 16-385 / 16-720, Cornell CS5670, MIT 6.8300, Szeliski "Computer Vision: Algorithms and Applications", Gonzalez and Woods, Prince "Computer Vision: Models, Learning, and Inference", Bishop, the original papers). Teach them with the same care as the body; no disclaimer line.
10. `# Đọc thêm` (EN: `Further reading`): a short list of real, checkable sources (course pages, book chapters, original papers with year). Do not invent titles or links.

## Callouts

`> [!key]`, `> [!tip] Label`, `> [!def] Term`, `> [!ex] Label`, `> [!warn] Label`, `> [!sol] Câu N`. Every line of a callout starts with `> `.

## Figures

Lessons need many pictures: a picture for each idea that is spatial, a step-by-step picture for each algorithm, a picture for each worked example where it helps.

- A figure line is `![caption](figures/<name>.svg)` in the VI file and `![caption](figures/<name>-en.svg)` in the EN file. The caption is plain text: no `$`, write Greek letters and primes as Unicode (θ, σ, s′).
- Figures are SVGs drawn by Python scripts in `tools/figs/` with the shared helpers in `tools/figs/hdr.py` (T for text, arrow, Plane for axes, save, colours BLUE / RED / GOLD / OK). `tools/figs/cv1x_example.py` shows the style: hand-drawn look (rough.py), font class `hd`, muted text `hd mu`, boxes with class `s`. Pixel boxes use class `s` with an inline fill, and text inside them sets its own fill and `stroke:none`, otherwise night mode hides it.
- Name figures `cv<N><k>-<what>` (for part 5: `cv15-...`; part 12: `cv22-...`, i.e. 10 + N). One script per part: `tools/figs/cv<10+N>.py`. Run it twice: `python cvNN.py` (VI) and `LANG_FIG=en python cvNN.py` (EN). SVGs are written to `src/posts/figures/`.
- Every label inside a figure uses `L('vi text', 'en text')`. Keep text off lines and other text; leave 10 px margins; the viewBox is usually 720 wide.
- If a figure is too hard to draw well, leave a placeholder line `<!-- FIG: cvNNk-name: what to draw, with the exact numbers -->` and keep going.

## Accuracy

- Use the standard notation of the main textbooks, consistent across lessons. Which parts matter for the author's own exam is reported to the author privately, never written on the page.
- Every number in an example must be recomputed. Every claim about a method (year, authors, what it does) must be something you are sure of; when unsure, leave it out.
- Course slides may be read privately as one input among many, but nothing from them is copied (text or images) and no slide files go into this repository.
