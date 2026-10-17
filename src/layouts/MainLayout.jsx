import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NavBarComponent } from '../components/navBar';
import { FooterComponent } from '../components/footer';
import CartDrawer from '../components/cartDrawer';

function ScrollToHash() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      window.scrollTo({ top: 0 });
    }
  }, [pathname, hash]);

  return null;
}

export function MainLayout() {
  return (
    <>
      <ScrollToHash />
      <NavBarComponent />
      <Outlet />
      <div className="baja_footer" />
      <FooterComponent />
      <CartDrawer />
    </>
  );
}
