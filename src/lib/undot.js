import { createElement, Fragment } from 'react';

// nhan (12-16): no middle dots as separators anywhere on the site ("A · B · C" reads as
// machine-written). Lists of short items are set apart by space alone.

const GAP = '<i class="gap" aria-hidden="true"></i><span class="vh">, </span>';

// For the generated partials: every " · " between two words becomes a plain gap. The
// three-dot loading mark of the live numbers ("···") is left alone.
export const undot = (html) => html.replace(/ · /g, GAP);

// For JSX: the same gap between the given parts.
export function Spaced({ parts }) {
  return parts.filter(Boolean).map((p, i) => createElement(Fragment, { key: i },
    i > 0 && createElement('i', { className: 'gap', 'aria-hidden': 'true' }),
    i > 0 && createElement('span', { className: 'vh' }, ', '),
    p));
}
