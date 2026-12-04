// landingpage.jsx
// Mealzy இன் முதன்மை லேண்டிங் பக்கம்
// ஹீரோ பகுதி முழுத்திரை மற்றும் மினிமலாக வடிவமைக்கப்பட்டுள்ளது

import { Link } from 'react-router-dom';

// ஹீரோ பகுதிக்கான பின்னணிப் படம் (Unsplash - இலவச பயன்பாடு)
const HERO_IMAGE = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1920&q=80';

export default function LandingPage() {
  return (
    <div className="landing-page">
      {/* 1. ஹீரோ பகுதி - முழுத்திரை பின்னணிப் படம் */}
      <section
        className="hero-fullscreen"
        style={{ backgroundImage: `url(${HERO_IMAGE})` }}
      >
        <div className="hero-overlay">
          <div className="hero-content">
            <h1>Taste or Health</h1>
            <h2>We’d say why not both</h2>
            <p>
              Nutritionists & data scientists offering best of food science for YOU.
              All you need to care is that it’s super tasty!
            </p>
            <Link to="/products" className="btn btn-hero">
              Let's Go
            </Link>

            {/* ஊட்டச்சத்து தகவல் */}
            <div className="nutrition-stats">
              <div><span>54 g</span><small>Protein</small></div>
              <div><span>46 g</span><small>Carbs</small></div>
              <div><span>27 g</span><small>Fats</small></div>
              <div><span>9 g</span><small>Fiber</small></div>
              <div><span>700 kcal</span><small>Calories</small></div>
              <div><span>A,C,K & More..</span><small>Vitamins</small></div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Mealzy ஹீரோ அறிமுகம் */}
      <section className="section-intro container">
        <h2>Mealzy Hero</h2>
        <p className="section-subtitle">Food that works for you!</p>
        <p className="muted">
          Unique nutrition counted MeBoxes with your favorite dishes at your doorsteps everyday
        </p>
        <div className="intro-tags">
          <span>1000+ boxes every month, no two alike</span>
          <span>200+ happy Me Boxers achieving goals</span>
          <span>Farm to Fork No freezers in between</span>
        </div>
      </section>

      {/* 3. 5 படிகள் */}
      <section className="section-steps container">
        <h2>AS SIMPLE AS IT GETS</h2>
        <p className="section-subtitle">5 steps to a Healthy You!</p>

        <div className="steps-grid">
          {[
            { num: '1', title: 'Tell us your goals', desc: 'Your goals matter to us! A few quick things we want to know about you <3', action: 'Take a quiz' },
            { num: '2', title: 'View your plan instantly', desc: "Again, it's your plan, based on what you need. See what we recommend and when you'll reach your goals." },
            { num: '3', title: 'Subscribe & Get meals', desc: "It takes a few clicks to pick a plan and you'll have the best healthy eating experience from the very next day, delivered fresh every meal." },
            { num: '4', title: 'We optimise continuously', desc: 'Keep us posted on how you progress! Our algorithms are constantly working to optimise your plan more.' },
            { num: '5', title: 'Reach your goals!', desc: "Can't wait for your success story. And trust us, it will be shorter than you think ;)" },
          ].map((step) => (
            <div key={step.num} className="step-card">
              <span className="step-number">{step.num}</span>
              <h3>{step.title}</h3>
              <p className="muted small">{step.desc}</p>
              {step.action && <button className="btn btn-small">{step.action}</button>}
            </div>
          ))}
        </div>
        <div className="steps-footer">
          <p>Let's start?</p>
          <Link to="/products" className="btn">Food that works for you!</Link>
        </div>
      </section>

      {/* 4. அம்சங்கள் */}
      <section className="section-features container">
        <h2>An experience like never before</h2>
        <div className="features-grid">
          <div className="feature-card">
            <h3>Fresh Ingredients</h3>
            <p className="muted small">
              We source only the highest quality, seasonal ingredients to ensure every meal is as nutritious as it is flavorful.
            </p>
          </div>
          <div className="feature-card">
            <h3>Expert Chefs</h3>
            <p className="muted small">
              Our chefs bring world-class expertise to your meals by crafting it in a way that is both health-conscious and restaurant-quality.
            </p>
          </div>
          <div className="feature-card">
            <h3>Delicious Recipes</h3>
            <p className="muted small">
              Discover exciting recipes that balance taste and nutrition, tailored to your dietary needs and preferences.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}