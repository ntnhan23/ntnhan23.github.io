// A small C++ tokenizer for the code blocks in posts. Returns one array of
// { text, cls } per line; cls is one of the .c* classes in site.css.
const KEYWORDS = new Set(('alignas alignof and auto break case catch class const constexpr const_cast continue decltype default delete do '
  + 'dynamic_cast else enum explicit export extern false for friend goto if inline mutable namespace new noexcept not nullptr operator or '
  + 'private protected public register reinterpret_cast return sizeof static static_cast struct switch template this throw true try typedef '
  + 'typeid typename union using virtual volatile while').split(' '));
const TYPES = new Set(('int long short char bool void float double unsigned signed size_t string vector pair map set unordered_map unordered_set '
  + 'multiset multimap queue deque stack priority_queue array bitset tuple ll ull ld pii pll vi int64_t uint64_t int32_t uint32_t std').split(' '));

const TOKEN = new RegExp([
  '(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/)',                                   // 1 comment
  '(^[ \\t]*#[ \\t]*[a-zA-Z_]+)',                                             // 2 preprocessor
  '("(?:\\\\.|[^"\\\\\\n])*"|\'(?:\\\\.|[^\'\\\\\\n])*\')',                   // 3 string or char
  '(\\b(?:0[xX][0-9a-fA-F\']+|\\d[\\d\']*(?:\\.\\d+)?(?:[eE][+-]?\\d+)?)[uUlLfF]*\\b)', // 4 number
  '([A-Za-z_]\\w*)',                                                          // 5 identifier
  '([+\\-*/%=<>!&|^~?:]+)',                                                   // 6 operator
].join('|'), 'gm');

function classify(word, rest) {
  if (KEYWORDS.has(word)) return 'ck';
  if (TYPES.has(word)) return 'ct';
  if (/^\s*\(/.test(rest)) return 'cf';
  if (/^[A-Z][A-Z0-9_]+$/.test(word)) return 'cm';
  return 'cv';
}

export function highlight(code, lang) {
  const source = code.replace(/\t/g, '    ');
  const tokens = [];
  const push = (text, cls) => { if (text) tokens.push({ text, cls }); };

  if (!/^(cpp|c\+\+|cc|c|h|hpp)$/i.test(lang || '')) {
    push(source, '');
  } else {
    let last = 0;
    let m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(source))) {
      push(source.slice(last, m.index), '');
      last = TOKEN.lastIndex;
      if (m[1]) push(m[1], 'cc');
      else if (m[2]) {
        push(m[2], 'cp');
        // #include <header>
        const inc = /^([ \t]*)(<[^>\n]+>)/.exec(source.slice(last));
        if (/include$/.test(m[2]) && inc) { push(inc[1], ''); push(inc[2], 'cz'); last += inc[0].length; TOKEN.lastIndex = last; }
      } else if (m[3]) push(m[3], 'cz');
      else if (m[4]) push(m[4], 'cn');
      else if (m[5]) push(m[5], classify(m[5], source.slice(last, last + 8)));
      else push(m[6], 'co');
    }
    push(source.slice(last), '');
  }

  // split into lines (a block comment can span several)
  const lines = [[]];
  tokens.forEach(({ text, cls }) => {
    text.split('\n').forEach((part, i) => {
      if (i) lines.push([]);
      if (part) lines[lines.length - 1].push({ text: part, cls });
    });
  });
  return lines;
}
