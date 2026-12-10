import { formatPrice } from '../utils/pricing';

// Estados del order-service (enum en minúsculas) → etiqueta en español.
const STATUS_LABELS = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  enviado: 'Enviado',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  // Compatibilidad con pedidos antiguos del almacenamiento local.
  'en proceso': 'En proceso',
};

function statusLabel(status) {
  if (!status) return '';
  const key = String(status).toLowerCase();
  return STATUS_LABELS[key] ?? String(status);
}

export function OrderCard({ order, showUser = false }) {
  const itemsSummary = (order.items ?? [])
    .map((item) => `${item.name} x${item.qty}`)
    .join(', ');

  // number es un string del backend ('ORD-2026-00001'); los pedidos
  // heredados podían traer un número numérico.
  const numberLabel = typeof order.number === 'number' ? `#${String(order.number).padStart(3, '0')}` : order.number;

  return (
    <div className="account-order">
      <div className="account-order__head">
        <span className="account-order__number">
          Pedido {numberLabel}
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
          <span className="account-order__status">{statusLabel(order.status)}</span>
        </div>
      </div>
    </div>
  );
}
