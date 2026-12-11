import { Link, NavLink, useLocation } from 'react-router-dom';
import { useScrolled } from '../motion';
import { Logo } from './Logo';
import { SLUG } from '../api';

export function Nav() {
  const scrolled = useScrolled(50);
  const { pathname } = useLocation();
  if (pathname.startsWith('/c/')) return null; // the hosted cancel page has the merchant's own header
  const inApp = pathname.startsWith('/app');
  return (
    <header className={`nav ${scrolled ? 'nav--small' : ''}`}>
      <Link to="/" className="nav__brand" aria-label="Tarry home"><Logo size={28} /><span>Tarry</span></Link>
      <nav aria-label="Main" className="nav__links">
        {inApp ? (
          <>
            <NavLink end to="/app">Overview</NavLink>
            <NavLink to="/app/rules">Offer rules</NavLink>
            <NavLink to="/app/setup">Setup</NavLink>
          </>
        ) : (
          <>
            <a href="/#how">How it works</a>
            <a href="/#reasons">Reasons</a>
            <a href="/#pricing">Pricing</a>
            <a href="/#faq">FAQ</a>
          </>
        )}
      </nav>
      <div className="nav__cta">
        <Link className="nav__ghost" to={`/c/${SLUG}`}>Try cancel page</Link>
        <Link className="btn btn--ink nav__btn" to="/app">{inApp ? 'Dashboard' : 'Open dashboard'}</Link>
      </div>
    </header>
  );
}
