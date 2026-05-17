// src/App.jsx
import React, { useState } from 'react';
import LeadForm from './components/LeadForm';
import SuccessState from './components/SuccessState';
import HeroSection from './components/HeroSection';
import FeaturesSection from './components/FeaturesSection';
import './App.css';

const App = () => {
  const [submitted, setSubmitted] = useState(false);
  const [leadData, setLeadData] = useState(null);

  const handleSuccess = (data) => {
    setLeadData(data);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setLeadData(null);
  };

  return (
    <div className="app">
      <nav className="navbar">
        <div className="navbar-inner">
          <div className="navbar-brand">
            <span className="brand-icon">🤖</span>
            <span className="brand-text">AI<span className="brand-accent">Audit</span></span>
          </div>
          <div className="navbar-links">
            <span className="nav-badge">Powered by Gemini AI</span>
          </div>
        </div>
      </nav>

      <main className="main-content">
        {submitted ? (
          <SuccessState leadData={leadData} onReset={handleReset} />
        ) : (
          <>
            <HeroSection />
            <div className="form-section" id="audit-form">
              <LeadForm onSuccess={handleSuccess} />
            </div>
            <FeaturesSection />
          </>
        )}
      </main>

      <footer className="footer">
        <div className="footer-inner">
          <p>© {new Date().getFullYear()} AI Audit Engine. Built for the AI era.</p>
          <p className="footer-sub">Reports generated using Gemini AI + live website intelligence</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
