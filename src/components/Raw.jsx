import { createElement } from 'react';

// Renders one of the HTML partials in src/partials (hand-drawn SVG scenes and static copy).
export default function Raw({ tag = 'div', html, ...rest }) {
  return createElement(tag, { ...rest, dangerouslySetInnerHTML: { __html: html } });
}
