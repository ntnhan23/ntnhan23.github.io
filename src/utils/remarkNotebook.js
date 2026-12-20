// Markdown extras for posts:
//
//   > [!def] Định nghĩa         a labelled box. Kinds and their colours: def (purple), note (blue),
//   > Merge conflict: ...       idea (green), tip (teal), warn (red), ex (orange), key (yellow).
//                               Text after [!kind] is the label; without it a default label in the
//                               post's language is used. Any other word becomes the label: > [!Nhận xét]
//   > [!def|pink] ...           pick the colour yourself: yellow, green, blue, purple, pink,
//                               orange, red, teal, gray
//   > [!try] ...               a list of links (- [Title](url): what it shows) drawn as cards
//   > a plain quote             also a box, labelled "Ghi chú" / "Note" (blue)
//
//   ==text==  =={green}text==   highlighter, yellow unless a colour is given
//   - Tag: BFS, DP              (or a paragraph "Tag: ...") becomes a row of coloured tag pills
export const COLORS = ['yellow', 'green', 'blue', 'purple', 'pink', 'orange', 'red', 'teal', 'gray'];
const KINDS = {
  def: 'def', definition: 'def', 'định nghĩa': 'def',
  note: 'note', 'ghi chú': 'note', 'lưu ý': 'note',
  idea: 'idea', 'ý tưởng': 'idea',
  tip: 'tip', 'mẹo': 'tip',
  warn: 'warn', warning: 'warn', caution: 'warn', 'cẩn thận': 'warn',
  ex: 'ex', example: 'ex', 'ví dụ': 'ex',
  key: 'key', important: 'key', 'ý chính': 'key',
  sol: 'sol', solution: 'sol', 'lời giải': 'sol',
  try: 'try', 'thử': 'try',
};
const KIND_COLOR = { def: 'purple', note: 'blue', idea: 'green', tip: 'teal', warn: 'red', ex: 'orange', key: 'yellow', sol: 'green', try: 'teal' };
const LABELS = {
  vi: { def: 'Định nghĩa', note: 'Ghi chú', idea: 'Ý tưởng', tip: 'Mẹo', warn: 'Cẩn thận', ex: 'Ví dụ', key: 'Ý chính', sol: 'Lời giải', try: 'Thử tay trước', open: 'Bấm để xem lời giải' },
  en: { def: 'Definition', note: 'Note', idea: 'Idea', tip: 'Tip', warn: 'Careful', ex: 'Example', key: 'Key idea', sol: 'Solution', try: 'Try it first', open: 'Click to show the solution' },
};
const MARKER = /^\[!([^\]\n|]+)(?:\|\s*([a-z]+)\s*)?\][ \t]*([^\n]*)\n?/;
const MARK = /==(?:\{([a-z]+)\})?(?=\S)([^\n]*?\S)==/g;
const TAG_LINE = /^(tags?|thẻ)\s*:\s*/i;
const TAG_COLORS = ['blue', 'green', 'purple', 'pink', 'orange', 'teal'];

// The same tag always gets the same colour, in the post header and in the text.
export function tagColor(name) {
  let h = 0;
  for (const ch of name.trim().toLowerCase()) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return TAG_COLORS[h % TAG_COLORS.length];
}
const color = (c, fallback) => (COLORS.includes(c) ? c : fallback);

function callout(node, labels) {
  let kind = 'note';
  let label = '';
  let tint = '';
  const first = node.children[0];
  const text = first && first.type === 'paragraph' && first.children[0];
  const m = text && text.type === 'text' && MARKER.exec(text.value);
  if (m) {
    const word = m[1].trim();
    const known = KINDS[word.toLowerCase()];
    kind = known || 'note';
    tint = m[2] || '';
    label = m[3].trim() || (known ? labels[kind] : word);
    text.value = text.value.slice(m[0].length);
    if (!text.value) first.children.shift();
    if (first.children[0] && first.children[0].type === 'break') first.children.shift();
    if (!first.children.length) node.children.shift();
  }
  if (kind === 'sol') {
    // A folded answer: the tab says "Lời giải", the summary line names the question.
    const summary = m && m[3].trim() ? label : labels.open;
    node.children.unshift({ type: 'solSummary', data: { hName: 'summary' }, children: [{ type: 'text', value: summary }] });
    node.data = { ...node.data, hName: 'details', hProperties: { className: ['callout', 'sol', `c-${color(tint, 'green')}`], dataLabel: labels.sol } };
    return;
  }
  // try: a list of links to the drag pages, drawn as cards
  node.data = { ...node.data, hProperties: { className: ['callout', ...(kind === 'try' ? ['try'] : []), `c-${color(tint, KIND_COLOR[kind])}`], dataLabel: label || labels[kind] } };
}

function marks(value) {
  const out = [];
  let last = 0;
  for (const m of value.matchAll(MARK)) {
    if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
    out.push({ type: 'mark', data: { hName: 'mark', hProperties: { className: [`c-${color(m[1], 'yellow')}`] } }, children: [{ type: 'text', value: m[2] }] });
    last = m.index + m[0].length;
  }
  if (!out.length) return null;
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
}

// "Tag: BFS, Segment Tree" as the only text of a paragraph or of a one-item list.
function tagRow(node) {
  let para = node;
  if (node.type === 'list' && node.children.length === 1 && node.children[0].children.length === 1) [para] = node.children[0].children;
  if (!para || para.type !== 'paragraph' || para.children.length !== 1 || para.children[0].type !== 'text') return null;
  const m = TAG_LINE.exec(para.children[0].value);
  if (!m) return null;
  const names = para.children[0].value.slice(m[0].length).split(/[,;]/).map((t) => t.trim()).filter(Boolean);
  if (!names.length) return null;
  return {
    type: 'tagRow',
    data: { hName: 'div', hProperties: { className: ['ptags'] } },
    children: [
      { type: 'tagLabel', data: { hName: 'span', hProperties: { className: ['ptags-l'] } }, children: [{ type: 'text', value: m[1] }] },
      ...names.map((name) => ({ type: 'tag', data: { hName: 'span', hProperties: { className: ['ptag', `c-${tagColor(name)}`] } }, children: [{ type: 'text', value: name }] })),
    ],
  };
}

export default function remarkNotebook({ lang = 'vi' } = {}) {
  const labels = LABELS[lang] || LABELS.en;
  const walk = (node) => {
    if (node.type === 'blockquote') callout(node, labels);
    const kids = node.children;
    if (!kids) return;
    for (let i = 0; i < kids.length; i++) {
      const child = kids[i];
      if (child.type === 'text' && child.value.includes('==')) {
        const parts = marks(child.value);
        if (parts) { kids.splice(i, 1, ...parts); i += parts.length - 1; continue; }
      }
      if (child.type === 'list' || child.type === 'paragraph') {
        const row = tagRow(child);
        if (row) { kids[i] = row; continue; }
      }
      walk(child);
    }
  };
  return (tree) => walk(tree);
}
