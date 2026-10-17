import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOrders } from '../contexts/OrdersContext';
import { OrderCard } from '../components/OrderCard';
import './Account.css';

function Account() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { getOrdersByEmail } = useOrders();

  const orders = user?.email ? getOrdersByEmail(user.email) : [];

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
          <h2>Historial de compras</h2>
          {orders.length === 0 ? (
            <p>No tienes compras registradas todavía.</p>
          ) : (
            orders.map((order) => <OrderCard key={order.number} order={order} />)
          )}
        </div>
      </div>
    </div>
  );
}

export default Account;
