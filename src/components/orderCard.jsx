import { formatPrice } from '../utils/pricing';

const pad = (value, size) => String(value).padStart(size, '0');

export function OrderCard({ order, showUser = false }) {
  const itemsSummary = order.items.map((item) => `${item.name} x${item.qty}`).join(', ');

  return (
    <div className="account-order">
      <div className="account-order__head">
        <span className="account-order__number">
          Pedido #{pad(order.number, 3)}
          {order.tracking ? ` · ${order.tracking}` : ''}
        </span>
        <span className="account-order__date">{order.date}</span>
      </div>

      <div className="account-order__detail">
        {showUser && (
          <p className="account-order__user">
            Usuario: {order.emailUsuario || 'Desconocido'}
          </p>
        )}

        {order.direccion && (
          <p className="account-order__envio">
            Envío: {order.direccion}
            {order.telefono ? ` · Tel: ${order.telefono}` : ''}
          </p>
        )}

        <p>{itemsSummary}</p>

        <div className="account-order__meta">
          <span className="account-order__total">{formatPrice(order.total)}</span>
          {order.discount > 0 && (
            <span className="account-order__discount">
              Descuento pareja -{formatPrice(order.discount)}
            </span>
          )}
          <span className="account-order__status">{order.status}</span>
        </div>
      </div>
    </div>
  );
}
