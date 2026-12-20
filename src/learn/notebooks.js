// Interactive notebook pages are static files under public/learn/<subject>/<id>/, not routes
// of the app: links to them load the page in full.
// PAGES lists them by the lesson they belong to; the lesson shows them as cards near its top
// (markdown: ![...](figures/notebooks.fig)). Keep in step with public/learn/kit/course.js.
export const PAGES = {
  'cv/0-1-vectors-matrices': [
    { id: 'cv/0-1-dot-product', steps: 4, title: { vi: 'Dot product', en: 'Dot product' }, what: { vi: 'Kéo hai mũi tên, xem góc, projection và cosine đổi theo.', en: 'Drag two arrows and watch the angle, projection and cosine change.' } },
    { id: 'cv/0-1-matrix', steps: 4, title: { vi: 'Matrix là phép biến đổi', en: 'A matrix is a transformation' }, what: { vi: 'Kéo hai cột của matrix, cả mặt phẳng biến dạng theo.', en: 'Drag the two columns of a matrix and the whole plane moves.' } },
    { id: 'cv/0-1-eigen', steps: 5, title: { vi: 'Eigenvector', en: 'Eigenvector' }, what: { vi: 'Tìm những hướng mà matrix chỉ kéo dài, không xoay.', en: 'Find the directions a matrix only stretches and never turns.' } },
    { id: 'cv/0-1-least-squares', steps: 4, title: { vi: 'Least squares', en: 'Least squares' }, what: { vi: 'Kéo các điểm, đường thẳng khớp nhất tự tìm lại.', en: 'Drag the points and the best line finds itself again.' } },
  ],
  'cv/0-5-digital-images-convolution': [
    { id: 'cv/0-5-conv-1d', steps: 5, title: { vi: 'Convolution trên một hàng pixel', en: 'Convolution on a row of pixels' }, what: { vi: 'Trượt cửa sổ trên một hàng số, thấy từng phép nhân rồi cộng.', en: 'Slide a window along a row and see each multiply and add.' } },
    { id: 'cv/0-5-conv-2d', steps: 5, title: { vi: 'Convolution trên ảnh', en: 'Convolution on an image' }, what: { vi: 'Trượt kernel 3×3 trên ảnh xám: làm mờ, tìm cạnh, làm nét.', en: 'Slide a 3×3 kernel over a grey image: blur, edges, sharpen.' } },
  ],
};
export const NOTEBOOKS = Object.values(PAGES).flat().map((p) => p.id);
export const isNotebook = (href) => NOTEBOOKS.some((id) => href.replace(/[?#].*$/, '').replace(/\/+$/, '') === `/learn/${id}`);
