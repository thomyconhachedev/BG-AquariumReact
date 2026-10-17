import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useOrders } from '../contexts/OrdersContext';
import { OrderCard } from '../components/OrderCard';
import './Account.css';

function Admin() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { getAllOrders } = useOrders();

  const orders = getAllOrders();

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
            <strong>Dirección:</strong> <span className="direccionUser">Valparaíso, Chile</span>
          </p>
          <button className="logout-btn" type="button" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>

        <div className="account-history">
          <h2>Historial de compras generales</h2>
          {orders.length === 0 ? (
            <p>No hay pedidos registrados todavía.</p>
          ) : (
            orders.map((order) => (
              <OrderCard key={`${order.number}-${order.tracking}`} order={order} showUser />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default Admin;
