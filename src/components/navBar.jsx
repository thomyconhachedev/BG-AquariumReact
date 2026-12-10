import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import './navBar.css';

export function NavBarComponent() {
  const { user } = useAuth();
  const { getCartCount, setIsOpen } = useCart();
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  // El auth-service devuelve el rol en mayúsculas (ADMIN/USUARIO): se
  // normaliza para que la UI no dependa de la capitalización.
  const isAdmin = String(user?.rol ?? '').toLowerCase() === 'admin';

  const handleSearch = (event) => {
    event.preventDefault();
    const query = term.trim();
    if (!query) return;
    navigate(`/shop?q=${encodeURIComponent(query)}`);
  };

  return (
    <nav className="nav-list">
      <Link to="/" className="nav-logo">BG Aquarium</Link>
      <ul>
        <li><Link to="/">Home</Link></li>
        <li><Link to="/shop">Shop</Link></li>
        <li><Link to="/#nosotros">Nosotros</Link></li>
        <li><a href="#contacto">Contacto</a></li>
        {isAdmin ? (
          <li><Link to="/admin">Admin</Link></li>
        ) : (
          <li><Link to="/cuenta">Cuenta</Link></li>
        )}
      </ul>
      {/* Busqueda */}
      <form className="search-box" role="search" onSubmit={handleSearch}>
        <input
          className="busqueda"
          type="search"
          placeholder="Buscar..."
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <button className="btn_busqueda" type="submit">Buscar</button>
      </form>
      {/* Carrito con badge (abre el drawer) */}
      <button type="button" className="cart-icon" aria-label="Abrir carrito" onClick={() => setIsOpen(true)}>
        🛒
        <span className="cart-badge">{getCartCount()}</span>
      </button>
    </nav>
  );
}
