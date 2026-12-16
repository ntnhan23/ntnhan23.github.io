import { createElement, memo, useMemo } from 'react';

// Renders one of the HTML partials in src/partials (hand-drawn SVG scenes and static copy).
//
// The object handed to dangerouslySetInnerHTML has to stay the same one between renders:
// React 19 writes innerHTML again whenever it gets a new object, even with the same
// string inside, and that rebuilds the whole drawing and starts its animations over.
function Raw({ tag = 'div', html, ...rest }) {
  const inner = useMemo(() => ({ __html: html }), [html]);
  return createElement(tag, { ...rest, dangerouslySetInnerHTML: inner });
}

export default memo(Raw);
