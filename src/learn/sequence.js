import { SUBJECTS } from './subjects';
import { getLessonBySlug } from '../utils/markdownParser';

// Reading order of a subject: the Part 0 lessons, then each lecture part that has a page.
const order = (s) => s.parts.flatMap((p) => (p.lessons ? p.lessons : [p]).filter((l) => l.slug));

// Where a lesson sits: its subject, part number, and the lessons before and after it,
// in the same language as the lesson itself (an English twin ends in "-en").
export function placeOf(slug) {
  const en = slug.endsWith('-en');
  const base = en ? slug.slice(0, -3) : slug;
  const pick = (l) => {
    if (!l) return null;
    const lesson = getLessonBySlug(en ? `${l.slug}-en` : l.slug) || getLessonBySlug(l.slug);
    return lesson && { no: l.no, slug: lesson.slug, title: lesson.metadata.title.replace(/^[A-Z]+ [\d.]+:\s*/, '') };
  };
  for (const s of SUBJECTS) {
    if (s.blank || !s.parts) continue;
    const list = order(s);
    const i = list.findIndex((l) => l.slug === base);
    if (i >= 0) return { subject: s, no: list[i].no, prev: pick(list[i - 1]), next: pick(list[i + 1]) };
  }
  return null;
}
