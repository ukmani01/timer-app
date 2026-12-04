// OwnerDes.jsx
// Owner dashboard: shows all orders, totals, and allows status updates.
// Protected by the backend — if the auth cookie is missing/invalid,
// API calls return 401 and we redirect to the login page.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const STATUSES = ['Pending', 'Preparing', 'Out for Delivery', 'Delivered'];

export default function OwnerDashboard({ apiBase }) {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchOrders() {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${apiBase}/api/orders`, {
        credentials: 'include', // send the ownerToken cookie
      });
      if (res.status === 401) {
        navigate('/owner/login');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Failed to load orders');
      setOrders(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function updateStatus(orderId, status) {
    try {
      const res = await fetch(`${apiBase}/api/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        navigate('/owner/login');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Update failed');
      // Update local state
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, status: data.order.status } : o))
      );
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleLogout() {
    await fetch(`${apiBase}/api/owner/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    navigate('/owner/login');
  }

  const totalOrders = orders.length;
  const totalValue = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <section className="container">
      <div className="dash-header">
        <div>
          <h2>Owner Dashboard</h2>
          <p className="muted small">
            Development-only, unauthenticated demo — add real auth & HTTPS before deploying.
          </p>
        </div>
        <div className="row gap">
          <button className="btn btn-secondary" onClick={fetchOrders}>Refresh</button>
          <button className="btn btn-link" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat-card">
          <p className="muted small">Total Orders</p>
          <p className="stat-value">{totalOrders}</p>
        </div>
        <div className="stat-card">
          <p className="muted small">Total Value</p>
          <p className="stat-value">${totalValue.toFixed(2)}</p>
        </div>
      </div>

      {loading && <p>Loading orders…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && orders.length === 0 && <p>No orders yet.</p>}

      <div className="orders-list">
        {orders.map((o) => (
          <article key={o._id} className="order-card">
            <div className="order-head">
              <div>
                <h3>{o.customer.name}</h3>
                <p className="muted small">Order ID: {o._id}</p>
                <p className="muted small">{new Date(o.createdAt).toLocaleString()}</p>
              </div>
              <span className={`status status-${o.status.replace(/\s/g, '')}`}>{o.status}</span>
            </div>

            <div className="order-grid">
              <div>
                <p className="label">Contact</p>
                <p>{o.customer.phone}</p>
                <p className="muted small">
                  {o.customer.address}, {o.customer.city} - {o.customer.pincode}
                </p>
                {o.customer.instructions && (
                  <p className="muted small">Note: {o.customer.instructions}</p>
                )}
              </div>
              <div>
                <p className="label">Items</p>
                <ul className="items-list">
                  {o.items.map((it) => (
                    <li key={it.productId}>
                      {it.name} × {it.quantity} — ${(it.price * it.quantity).toFixed(2)}
                    </li>
                  ))}
                </ul>
                <p><strong>Total: ${o.totalAmount.toFixed(2)}</strong></p>
              </div>
            </div>

            <div className="order-actions">
              <label>Status:</label>
              <select
                value={o.status}
                onChange={(e) => updateStatus(o._id, e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}