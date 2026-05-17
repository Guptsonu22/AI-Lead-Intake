// src/components/HeroSection.jsx
// Animated hero with gradient text, stats, and animated background grid

import React from 'react';
import './HeroSection.css';

const STATS = [
  { value: '< 2 min', label: 'Report Generation' },
  { value: '7', label: 'Analysis Sections' },
  { value: '100%', label: 'Personalized' },
  { value: 'Free', label: 'No Credit Card' },
];

const HeroSection = () => {
  const scrollToForm = () => {
    document.getElementById('audit-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero">
      <div className="hero-bg">
        <div className="hero-grid" />
        <div className="hero-glow hero-glow-1" />
        <div className="hero-glow hero-glow-2" />
      </div>

      <div className="hero-content">
        <div className="hero-eyebrow">
          <span className="eyebrow-dot" />
          AI-Powered Business Intelligence
        </div>

        <h1 className="hero-title">
          Your Free <span className="gradient-text">AI Business Audit</span>
          <br />is One Click Away
        </h1>

        <p className="hero-subtitle">
          Submit your company details. Our AI scrapes your website, analyzes your industry,
          identifies automation opportunities, and delivers a McKinsey-style consulting report
          directly to your inbox — in under 2 minutes.
        </p>

        <div className="hero-actions">
          <button className="btn-primary" onClick={scrollToForm}>
            Get My Free Audit Report →
          </button>
          <span className="hero-note">No signup required · Instant delivery</span>
        </div>

        <div className="hero-stats">
          {STATS.map(({ value, label }) => (
            <div key={label} className="stat-card">
              <div className="stat-value">{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
