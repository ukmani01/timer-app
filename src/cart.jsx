// cart.jsx
// Shows cart items, allows qty change / remove, shows total, links to checkout.

import { Link, useNavigate } from 'react-router-dom';

export default function Cart({ cart, changeQty, removeFromCart }) {
  const navigate = useNavigate();
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  if (cart.length === 0) {
    return (
      <section className="container">
        <h2>Your Cart</h2>
        <p>Your cart is empty.</p>
        <Link to="/products" className="btn">Browse Menu</Link>
      </section>
    );
  }

  return (
    <section className="container">
      <h2>Your Cart</h2>
      <div className="cart-list">
        {cart.map((item) => (
          <div key={item.productId} className="cart-item">
            <img
              src={item.image}
              alt={item.name}
              className="cart-thumb"
              onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/100')}
            />
            <div className="cart-item-info">
              <h3>{item.name}</h3>
              <p className="muted">${item.price.toFixed(2)} each</p>
            </div>
            <div className="qty-controls">
              <button className="btn btn-small" onClick={() => changeQty(item.productId, -1)}>−</button>
              <span>{item.quantity}</span>
              <button className="btn btn-small" onClick={() => changeQty(item.productId, 1)}>+</button>
            </div>
            <p className="line-total">${(item.price * item.quantity).toFixed(2)}</p>
            <button className="btn btn-link" onClick={() => removeFromCart(item.productId)}>
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <p>Subtotal: <strong>${subtotal.toFixed(2)}</strong></p>
        <p className="muted small">Final total is recalculated on the server at checkout.</p>
        <button className="btn" onClick={() => navigate('/checkout')}>
          Proceed to Checkout
        </button>
      </div>
    </section>
  );
}