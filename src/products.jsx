// products.jsx
// Fetches and displays all products in a responsive grid.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const FALLBACK_IMG =
  'https://via.placeholder.com/600x400?text=Food+Image';

export default function Products({ apiBase, addToCart }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        // GET /api/products
        const res = await fetch(`${apiBase}/api/products`);
        if (!res.ok) throw new Error('Failed to load products');
        const data = await res.json();
        if (!cancelled) setProducts(data);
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
  }, [apiBase]);

  if (loading) return <p className="container">Loading menu…</p>;
  if (error) return <p className="container error">{error}</p>;
  if (products.length === 0)
    return (
      <p className="container">
        No products yet. Run the seed endpoint: <code>POST /api/seed</code>
      </p>
    );

  return (
    <section className="container">
      <h2>Our Menu</h2>
      <div className="product-grid">
        {products.map((p) => (
          <article key={p._id} className="product-card">
            <img
              src={p.image}
              alt={p.name}
              className="product-img"
              onError={(e) => {
                e.currentTarget.src = FALLBACK_IMG;
              }}
            />
            <div className="product-body">
              <span className="badge">{p.category}</span>
              <h3>{p.name}</h3>
              <p className="price">${p.price.toFixed(2)}</p>
              <div className="row gap">
                <Link to={`/products/${p._id}`} className="btn btn-secondary">
                  View Details
                </Link>
                <button className="btn" onClick={() => addToCart(p, 1)}>
                  Add to Cart
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}