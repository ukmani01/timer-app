// footer.jsx
// தளத்தின் அடிப்பகுதி (Footer) கூறு

import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        {/* பிராண்ட் & விளக்கம் */}
        <div className="footer-brand">
          <h3 className="footer-logo">Mealzy</h3>
          <p className="muted small">
            Mealzy is a nutrition and wellness service that offers personalized meals delivered at doorsteps.
          </p>
        </div>

        {/* மெனு */}
        <div className="footer-col">
          <h4>Menu</h4>
          <Link to="/">Home</Link>
          <Link to="/products">Menu</Link>
          <Link to="/owner/login">Plan</Link>
        </div>

        {/* கொள்கைகள் */}
        <div className="footer-col">
          <h4>Policies</h4>
          <a href="#">Shipping</a>
          <a href="#">Privacy</a>
          <a href="#">Terms of Use</a>
          <a href="#">Refund Policy</a>
        </div>

        {/* தொடர்பு */}
        <div className="footer-col">
          <h4>Contact</h4>
          <a href="mailto:hello@mealzy.com">hello@mealzy.com</a>
        </div>
      </div>

      <div className="footer-bottom container">
        <p className="muted small">Copyright © Mealzy 2024</p>
      </div>
    </footer>
  );
}