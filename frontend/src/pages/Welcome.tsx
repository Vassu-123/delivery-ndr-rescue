import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  Activity,
  PackageCheck,
  Search,
  Clock,
  Zap
} from "lucide-react";
import "../App.css";

function Welcome() {
  const navigate = useNavigate();

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">
          <ShieldCheck size={30} />
          <span>Dellivery<span className="highlight">NDR</span></span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <button
          className="nav-button"
          onClick={() => navigate("/dashboard")}
        >
          Get Started <ArrowRight size={17} />
        </button>
      </nav>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="tag">
              <Zap size={15} /> SMART DELIVERY INTELLIGENCE
            </div>

            <h1>
              Turn Failed Deliveries
              <br />
              Into <span>Successful Outcomes.</span>
            </h1>

            <p>
              An intelligent NDR Rescue platform that analyzes
              Non-Delivery Reports, identifies delivery issues,
              and recommends actionable solutions to improve
              delivery success.
            </p>

            <div className="hero-buttons">
              <button
                className="primary-btn"
                onClick={() => navigate("/dashboard")}
              >
                Explore Dashboard <ArrowRight size={18} />
              </button>

              <button
                className="secondary-btn"
                onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}
              >
                Discover Features
              </button>
            </div>

            <div className="trust">
              <ShieldCheck size={18} />
              Intelligent Analysis • Faster Resolution • Smarter Deliveries
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-card">
              <div className="visual-heading">
                <span>Delivery Intelligence</span>
                <Activity size={20} />
              </div>

              <div className="delivery-icon">
                <Truck size={65} />
              </div>

              <h3>NDR Monitoring</h3>
              <p>Identify • Analyze • Resolve</p>

              <div className="status">
                <span className="status-dot"></span>
                System Ready
              </div>

              <div className="mini-stats">
                <div>
                  <PackageCheck size={22} />
                  <strong>Smart</strong>
                  <small>Detection</small>
                </div>
                <div>
                  <Search size={22} />
                  <strong>AI Based</strong>
                  <small>Analysis</small>
                </div>
                <div>
                  <Clock size={22} />
                  <strong>Fast</strong>
                  <small>Resolution</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features" id="features">
          <div className="section-heading">
            <span>OUR CAPABILITIES</span>
            <h2>Smarter NDR Management</h2>
            <p>Everything you need to understand and resolve failed deliveries.</p>
          </div>

          <div className="feature-grid">
            <div className="feature-card">
              <Search />
              <h3>NDR Detection</h3>
              <p>Identify failed delivery records and their possible reasons.</p>
            </div>

            <div className="feature-card">
              <Activity />
              <h3>Intelligent Analysis</h3>
              <p>Analyze NDR patterns and classify delivery problems.</p>
            </div>

            <div className="feature-card">
              <ShieldCheck />
              <h3>Smart Recommendations</h3>
              <p>Suggest suitable actions to help improve delivery success.</p>
            </div>
          </div>
        </section>
      </main>

      <footer id="about">
        <div className="logo">
          <ShieldCheck size={24} />
          DelliveryNDR
        </div>
        <p>Smart Solutions for Better Delivery Outcomes.</p>
        <small>© 2026 Dellivery NDR Rescue. All rights reserved.</small>
      </footer>
    </div>
  );
}

export default Welcome;


