import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Lightweight instant-feedback top progress bar.
 * Fires synchronously on internal navigation clicks (`a[href]` or `oll:nav-start`)
 * so clicking any route provides immediate visual feedback even on slow mobile links,
 * and completes as soon as the destination route paints.
 */
export const RouteProgressBar = () => {
  const location = useLocation();
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const start = () => {
      setVisible(true);
      setProgress(35);
      setTimeout(() => setProgress((p) => (p > 0 && p < 80 ? 72 : p)), 160);
    };

    const handleClick = (e) => {
      const anchor = e.target?.closest?.('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('/') && !href.startsWith('//') && anchor.target !== '_blank') {
        if (href !== location.pathname) start();
      }
    };

    window.addEventListener('oll:nav-start', start);
    document.addEventListener('click', handleClick, true);
    return () => {
      window.removeEventListener('oll:nav-start', start);
      document.removeEventListener('click', handleClick, true);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (!visible) return;
    setProgress(100);
    const t = setTimeout(() => {
      setVisible(false);
      setProgress(0);
    }, 220);
    return () => clearTimeout(t);
  }, [location.pathname, location.search]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[9999] h-[3px] pointer-events-none"
      style={{ background: 'transparent' }}
    >
      <div
        className="h-full transition-all duration-200 ease-out"
        style={{
          width: `${progress}%`,
          background: 'linear-gradient(90deg, #D63031, #F59E0B, #0284C7)',
          boxShadow: '0 0 10px rgba(214,48,49,0.55)',
        }}
      />
    </div>
  );
};

export default RouteProgressBar;
