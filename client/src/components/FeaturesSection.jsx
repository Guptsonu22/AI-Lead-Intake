// src/components/FeaturesSection.jsx
import React from 'react';
import './FeaturesSection.css';

const FEATURES = [
  { icon: '🔍', title: 'Live Website Intelligence', desc: 'We scrape your website in real-time to extract content, services, and positioning — making every report truly unique.' },
  { icon: '🤖', title: 'Gemini AI Analysis', desc: "Powered by Google's Gemini AI, our analysis thinks like a senior consultant — specific, contextual, and actionable." },
  { icon: '📄', title: 'McKinsey-Style PDF', desc: 'Your report is rendered as a professional multi-page consulting document with executive sections, metrics, and insights.' },
  { icon: '📧', title: 'Instant Email Delivery', desc: 'The full report is emailed directly to you with a PDF attachment, ready to share with your team.' },
  { icon: '⚡', title: 'Fully Automated', desc: 'Zero human intervention. From form submission to email delivery — the entire workflow runs in under 2 minutes.' },
  { icon: '🔒', title: 'Secure & Private', desc: 'Your data is stored securely in MongoDB Atlas. Reports are confidential and never shared with third parties.' },
];

const FeaturesSection = () => (
  <section className="features-section">
    <div className="features-inner">
      <div className="features-header">
        <div className="features-tag">How It Works</div>
        <h2 className="features-title">End-to-end AI automation in one workflow</h2>
      </div>
      <div className="features-grid">
        {FEATURES.map(({ icon, title, desc }) => (
          <div key={title} className="feature-card">
            <div className="feature-icon">{icon}</div>
            <h3 className="feature-title">{title}</h3>
            <p className="feature-desc">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export default FeaturesSection;
