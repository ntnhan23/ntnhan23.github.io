/* The course menu and the brand name in the notebook header. `article`: the reading page each chapter's pages belong to (the back button and the last step lead there). */
window.COURSE = {
  title: 'Computer Vision',
  chapters: [
    {title: {vi:'0.1 Vector và matrix', en:'0.1 Vectors and matrices'}, article:'/learn/cv/0-1-vectors-matrices', no:'0.1', lessons: [
      {id:'dot-product', title:'Dot product', path:'/learn/cv/0-1-dot-product/', ready:true},
      {id:'matrix', title:{vi:'Matrix là phép biến đổi', en:'A matrix is a transformation'}, path:'/learn/cv/0-1-matrix/', ready:true},
      {id:'eigen', title:'Eigenvector', path:'/learn/cv/0-1-eigen/', ready:true},
      {id:'least-squares', title:'Least squares', path:'/learn/cv/0-1-least-squares/', ready:true}]},
    {title: {vi:'0.5 Ảnh số và convolution', en:'0.5 Digital images and convolution'}, article:'/learn/cv/0-5-digital-images-convolution', no:'0.5', lessons: [
      {id:'conv-1d', title:{vi:'Convolution trên một hàng pixel', en:'Convolution on a row of pixels'}, path:'/learn/cv/0-5-conv-1d/', ready:true},
      {id:'conv-2d', title:{vi:'Convolution trên ảnh', en:'Convolution on an image'}, path:'/learn/cv/0-5-conv-2d/', ready:true}]}
  ]
};
