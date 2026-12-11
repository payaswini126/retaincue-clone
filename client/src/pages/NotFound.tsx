import { useEffect } from 'react';
import { Link } from 'react-router-dom';

export function NotFound() {
  useEffect(() => {
    document.title = 'Page not found · Tarry';
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m);
    return () => m.remove();
  }, []);
  return (
    <main id="main" className="app nf">
      <div className="wrap">
        <p className="mono">404 · This page cancelled itself</p>
        <h1 className="app__h">Nothing to keep <span className="serif">here.</span></h1>
        <p className="lede">The page you wanted does not exist.</p>
        <Link className="btn" to="/">Back to Tarry</Link>
      </div>
    </main>
  );
}
