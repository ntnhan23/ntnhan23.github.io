// Markdown extras for posts:
//
//   > [!def] Định nghĩa         a labelled box. Kinds: def, note, idea, tip, warn, ex, key.
//   > Merge conflict: ...       The text after [!kind] is the label; without it a default
//                               label in the post's language is used. Any other word in the
//                               brackets becomes the label itself: > [!Nhận xét]
//   > a plain quote             also drawn as a box, labelled "Ghi chú" / "Note".
//
//   ==highlighted text==        a highlighter mark (one run of plain text, no nested styling).
const KINDS = {
  def: 'def', definition: 'def', 'định nghĩa': 'def',
  note: 'note', 'ghi chú': 'note', 'lưu ý': 'note',
  idea: 'idea', 'ý tưởng': 'idea',
  tip: 'tip', 'mẹo': 'tip',
  warn: 'warn', warning: 'warn', caution: 'warn', 'cẩn thận': 'warn',
  ex: 'ex', example: 'ex', 'ví dụ': 'ex',
  key: 'key', important: 'key', 'ý chính': 'key',
};
const LABELS = {
  vi: { def: 'Định nghĩa', note: 'Ghi chú', idea: 'Ý tưởng', tip: 'Mẹo', warn: 'Cẩn thận', ex: 'Ví dụ', key: 'Ý chính' },
  en: { def: 'Definition', note: 'Note', idea: 'Idea', tip: 'Tip', warn: 'Careful', ex: 'Example', key: 'Key idea' },
};
const MARKER = /^\[!([^\]\n]+)\][ \t]*([^\n]*)\n?/;
const MARK = /==(?=\S)([^\n]*?\S)==/g;

function callout(node, labels) {
  let kind = 'note';
  let label = '';
  const first = node.children[0];
  const text = first && first.type === 'paragraph' && first.children[0];
  const m = text && text.type === 'text' && MARKER.exec(text.value);
  if (m) {
    const word = m[1].trim();
    kind = KINDS[word.toLowerCase()] || 'note';
    label = m[2].trim() || (KINDS[word.toLowerCase()] ? labels[kind] : word);
    text.value = text.value.slice(m[0].length);
    if (!text.value) first.children.shift();
    if (first.children[0] && first.children[0].type === 'break') first.children.shift();
    if (!first.children.length) node.children.shift();
  }
  node.data = { ...node.data, hProperties: { className: ['callout', `callout-${kind}`], dataLabel: label || labels[kind] } };
}

function marks(value) {
  const out = [];
  let last = 0;
  for (const m of value.matchAll(MARK)) {
    if (m.index > last) out.push({ type: 'text', value: value.slice(last, m.index) });
    out.push({ type: 'mark', data: { hName: 'mark' }, children: [{ type: 'text', value: m[1] }] });
    last = m.index + m[0].length;
  }
  if (!out.length) return null;
  if (last < value.length) out.push({ type: 'text', value: value.slice(last) });
  return out;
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
      walk(child);
    }
  };
  return (tree) => walk(tree);
}
