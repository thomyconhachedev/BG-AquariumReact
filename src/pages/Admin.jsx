import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOrders } from '../contexts/OrdersContext';
import { OrderCard } from '../components/OrderCard';
import './Account.css';

function Admin() {
  const navigate = useNavigate();
  const { user, token, logout } = useAuth();
  const { getAllOrders } = useOrders();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [orders, setOrders] = useState([]);

  // GET /admin/orders (rol ADMIN) se carga bajo demanda al entrar:
  // se espera a que AuthProvider restaure el token (los effects de los
  // hijos corren antes que los del padre).
  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    setLoading(true);
    setError(null);
    getAllOrders().then((result) => {
      if (cancelled) return;
      if (result.success) {
        setOrders(result.orders);
      } else {
        setError(result.error);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="account-layout">
      <div className="account-main">
        <div className="account-info">
          <h2>Información General de la Cuenta</h2>
          <p>
            <strong>Nombre:</strong> <span className="username">{user?.nombre || ''}</span>
          </p>
          <p>
            <strong>Correo:</strong> <span className="correoUser">{user?.email || ''}</span>
          </p>
          <p>
            <strong>Dirección:</strong>{' '}
            <span className="direccionUser">Valparaíso, Chile</span>
          </p>
          <button className="logout-btn" type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>

        <div className="account-history">
          <h2>Historial de compras generales</h2>
          {loading && <p>Cargando pedidos…</p>}
          {!loading && error && <p>{error}</p>}
          {!loading && !error && orders.length === 0 && (
            <p>No hay pedidos registrados todavía.</p>
          )}
          {!loading &&
            !error &&
            orders.map((order) => (
              <OrderCard key={`${order.number}-${order.tracking}`} order={order} showUser />
            ))}
        </div>
      </div>
    </div>
  );
}

export default Admin;
