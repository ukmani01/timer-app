// Product-details.jsx
// Shows one product's full info, allows quantity selection, add to cart.

import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

const FALLBACK_IMG = 'https://via.placeholder.com/800x600?text=Food+Image';

export default function ProductDetails({ apiBase, addToCart }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(`${apiBase}/api/products/${id}`);
        if (!res.ok) throw new Error('Product not found');
        const data = await res.json();
        if (!cancelled) setProduct(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [apiBase, id]);

  if (loading) return <p className="container">Loading product…</p>;
  if (error) return <p className="container error">{error}</p>;
  if (!product) return null;

  function handleAdd() {
    addToCart(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  return (
    <section className="container detail-layout">
      <img
        src={product.image}
        alt={product.name}
        className="detail-img"
        onError={(e) => {
          e.currentTarget.src = FALLBACK_IMG;
        }}
      />
      <div className="detail-info">
        <span className="badge">{product.category}</span>
        <h1>{product.name}</h1>
        <p className="muted">{product.description}</p>
        <p className="price big">${product.price.toFixed(2)}</p>

        <div className="qty-row">
          <label htmlFor="qty">Quantity</label>
          <input
            id="qty"
            type="number"
            min="1"
            max="50"
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
          />
        </div>

        <div className="row gap">
          <button className="btn" onClick={handleAdd}>
            {added ? 'Added ✓' : 'Add to Cart'}
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/cart')}>
            Go to Cart
          </button>
        </div>
      </div>
    </section>
  );
}