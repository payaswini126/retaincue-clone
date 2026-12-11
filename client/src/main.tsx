import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { Dashboard } from './pages/Dashboard';
import { Rules } from './pages/Rules';
import { Setup } from './pages/Setup';
import { CancelFlow } from './pages/CancelFlow';
import { NotFound } from './pages/NotFound';
import { Nav } from './components/Nav';
import { useLenis } from './motion';
import './base.css';
import './styles.css';

function ScrollManager() {
  useLenis();
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return null;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollManager />
      <a href="#main" className="skip">Skip to content</a>
      <Nav />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/app" element={<Dashboard />} />
        <Route path="/app/rules" element={<Rules />} />
        <Route path="/app/setup" element={<Setup />} />
        <Route path="/c/:slug" element={<CancelFlow />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
