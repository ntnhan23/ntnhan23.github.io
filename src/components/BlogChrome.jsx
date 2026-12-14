import Raw from './Raw';
import nav from '../partials/nav.html?raw';
import sky from '../partials/sky.html?raw';

// Top of the blog pages: a strip of night sky and the same navigation as the home page.
export function BlogTop() {
  return (
    <>
      <Raw html={sky} />
      <Raw tag="header" className="wrap navbar" html={nav} />
    </>
  );
}

export function BlogFoot() {
  return (
    <footer className="wrap footbar mono">
      <span>© {new Date().getFullYear()} Nguyen Thanh Nhan</span>
      <span className="hand">drawn line by line in Saigon, mostly after midnight</span>
      <a href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0 }); }}>Back to top ↑</a>
    </footer>
  );
}
