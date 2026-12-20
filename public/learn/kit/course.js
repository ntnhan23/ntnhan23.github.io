/* The course menu and the brand name in the notebook header. */
window.COURSE = {
  title: 'Computer Vision',
  chapters: [
    {no:'0.1', article:'/learn/cv/0-1-vectors-matrices', title: {vi:'0.1 Vector và matrix', en:'0.1 Vectors and matrices'}, lessons: [
      {id:'dot-product', title:'Dot product', path:'/learn/cv/0-1-dot-product/', ready:true},
      {id:'matrix', title:{vi:'Matrix là phép biến đổi', en:'A matrix is a transformation'}, path:'/learn/cv/0-1-matrix/', ready:true, short:'Matrix'},
      {id:'eigen', title:'Eigenvector', path:'/learn/cv/0-1-eigen/', ready:true},
      {id:'least-squares', title:'Least squares', path:'/learn/cv/0-1-least-squares/', ready:true}]},
    {no:'0.5', article:'/learn/cv/0-5-digital-images-convolution', title: {vi:'0.5 Ảnh số và convolution', en:'0.5 Digital images and convolution'}, lessons: [
      {id:'conv-1d', title:{vi:'Convolution trên một hàng pixel', en:'Convolution on a row of pixels'}, path:'/learn/cv/0-5-conv-1d/', ready:true},
      {id:'conv-2d', title:{vi:'Convolution trên ảnh', en:'Convolution on an image'}, path:'/learn/cv/0-5-conv-2d/', ready:true, short:'2D convolution'}]}
  ]
};
