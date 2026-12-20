// Interactive notebook pages are static files under public/learn/<subject>/<id>/, not routes
// of the app: links to them load the page in full.
export const NOTEBOOKS = ['cv/0-1-dot-product', 'cv/0-1-matrix', 'cv/0-1-eigen', 'cv/0-1-least-squares', 'cv/0-5-conv-1d', 'cv/0-5-conv-2d'];
export const isNotebook = (href) => NOTEBOOKS.some((id) => href.replace(/[?#].*$/, '').replace(/\/+$/, '') === `/learn/${id}`);
