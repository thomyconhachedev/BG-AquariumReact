import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Home from '../pages/Home';
import Shop from '../pages/Shop';
import Cart from '../pages/Cart';
import Account from '../pages/Account';
import Admin from '../pages/Admin';
import Login from '../pages/Login';
import { MainLayout } from '../layouts/MainLayout';
import { ProtectedRoute } from './ProtectedRoute';

const TITLES = {
  '/': 'BG Aquarium',
  '/shop': 'BG Aquarium',
  '/carrito': 'BG Aquarium - Mi Carrito',
  '/cuenta': 'BG Aquarium - Mi Cuenta',
  '/admin': 'BG Aquarium - Mi Cuenta',
  '/login': 'BG Aquarium',
};

function RouteTitle() {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = TITLES[pathname] || 'BG Aquarium';
  }, [pathname]);

  return null;
}

export function AppRouter() {
  return (
    <>
      <RouteTitle />
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/carrito" element={<Cart />} />
          <Route
            path="/cuenta"
            element={
              <ProtectedRoute role="usuario">
                <Account />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute role="admin">
                <Admin />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route path="/login" element={<Login />} />
      </Routes>
    </>
  );
}
