// bill.jsx
// Checkout form + order confirmation.
// Sends ONLY productId + quantity; server recalculates prices/total.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function Bill({ apiBase, cart, clearCart }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    pincode: '',
    instructions: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState(null);

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    if (!form.name.trim()) return 'Full name is required';
    if (!form.phone.trim() || !/^[0-9+\-\s]{7,15}$/.test(form.phone)) return 'Valid phone is required';
    if (!form.address.trim()) return 'Address is required';
    if (!form.city.trim()) return 'City is required';
    if (!form.pincode.trim()) return 'Pincode is required';
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (cart.length === 0) {
      setError('Your cart is empty');
      return;
    }

    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer: {
          name: form.name,
          phone: form.phone,
          address: form.address,
          city: form.city,
          pincode: form.pincode,
          instructions: form.instructions,
        },
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      };

      const res = await fetch(`${apiBase}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Order failed');

      setOrderId(data.orderId);
      clearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (orderId) {
    return (
      <section className="container center">
        <h2>Order Placed ✓</h2>
        <p className="muted">Thank you! Your order ID is:</p>
        <p className="order-id">{orderId}</p>
        <p className="muted">Payment: Cash on Delivery</p>
        <button className="btn" onClick={() => navigate('/products')}>
          Order More
        </button>
      </section>
    );
  }

  if (cart.length === 0) {
    return (
      <section className="container center">
        <h2>Checkout</h2>
        <p>Your cart is empty.</p>
        <button className="btn" onClick={() => navigate('/products')}>Browse Menu</button>
      </section>
    );
  }

  return (
    <section className="container">
      <h2>Checkout</h2>

      <div className="checkout-layout">
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Full Name*
            <input name="name" value={form.name} onChange={handleChange} required />
          </label>
          <label>
            Mobile Number*
            <input name="phone" value={form.phone} onChange={handleChange} required />
          </label>
          <label>
            Delivery Address*
            <textarea name="address" value={form.address} onChange={handleChange} required />
          </label>
          <div className="row gap">
            <label>
              City*
              <input name="city" value={form.city} onChange={handleChange} required />
            </label>
            <label>
              Pincode*
              <input name="pincode" value={form.pincode} onChange={handleChange} required />
            </label>
          </div>
          <label>
            Delivery Instructions (optional)
            <input name="instructions" value={form.instructions} onChange={handleChange} />
          </label>

          <p><strong>Payment Method:</strong> Cash on Delivery</p>

          {error && <p className="error">{error}</p>}

          <button className="btn" type="submit" disabled={submitting}>
            {submitting ? 'Placing order…' : `Place Order — $${subtotal.toFixed(2)}`}
          </button>
        </form>

        <aside className="summary-box">
          <h3>Order Summary</h3>
          {cart.map((i) => (
            <p key={i.productId} className="muted small">
              {i.name} × {i.quantity} = ${(i.price * i.quantity).toFixed(2)}
            </p>
          ))}
          <hr />
          <p><strong>Subtotal:</strong> ${subtotal.toFixed(2)}</p>
          <p className="muted small">Final total is calculated on the server.</p>
        </aside>
      </div>
    </section>
  );
}