// src/components/LeadForm.jsx
// The main lead intake form with real-time validation, loading state, and error display.

import React, { useState } from 'react';
import { submitLead } from '../services/api';
import './LeadForm.css';

const INDUSTRIES = [
  'Technology / SaaS', 'E-Commerce / Retail', 'Healthcare / MedTech',
  'Finance / FinTech', 'Real Estate', 'Education / EdTech',
  'Marketing / Advertising', 'Consulting / Professional Services',
  'Manufacturing', 'Logistics / Supply Chain', 'Legal Services',
  'Hospitality / Travel', 'Non-Profit', 'Other',
];

const INITIAL_FORM = { name: '', email: '', company: '', website: '', industry: '', message: '' };

const LeadForm = ({ onSuccess }) => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    // Clear field error on change
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
    if (submitError) setSubmitError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSubmitError('');
    setErrors({});

    try {
      const result = await submitLead(form);
      onSuccess({ ...form, leadId: result.leadId, message: result.message });
    } catch (err) {
      // Map field-level validation errors from server
      if (err.errors && err.errors.length > 0) {
        const fieldErrors = {};
        err.errors.forEach(({ field, message }) => { fieldErrors[field] = message; });
        setErrors(fieldErrors);
      } else {
        setSubmitError(err.message || 'Submission failed. Please check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-wrapper">
      <div className="form-card">
        <div className="form-header">
          <div className="form-header-icon">📋</div>
          <h2 className="form-title">Get Your Free AI Audit</h2>
          <p className="form-desc">
            Fill in your details below. We'll analyze your company and email you a personalized consulting-grade report within minutes.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            {/* Name */}
            <div className={`form-group ${errors.name ? 'has-error' : ''}`}>
              <label htmlFor="name">Full Name <span className="required">*</span></label>
              <input id="name" name="name" type="text" placeholder="Jane Smith"
                value={form.name} onChange={handleChange} disabled={loading} autoComplete="name" />
              {errors.name && <span className="field-error">⚠ {errors.name}</span>}
            </div>

            {/* Email */}
            <div className={`form-group ${errors.email ? 'has-error' : ''}`}>
              <label htmlFor="email">Business Email <span className="required">*</span></label>
              <input id="email" name="email" type="email" placeholder="jane@company.com"
                value={form.email} onChange={handleChange} disabled={loading} autoComplete="email" />
              {errors.email && <span className="field-error">⚠ {errors.email}</span>}
            </div>

            {/* Company */}
            <div className={`form-group ${errors.company ? 'has-error' : ''}`}>
              <label htmlFor="company">Company Name <span className="required">*</span></label>
              <input id="company" name="company" type="text" placeholder="Acme Corporation"
                value={form.company} onChange={handleChange} disabled={loading} autoComplete="organization" />
              {errors.company && <span className="field-error">⚠ {errors.company}</span>}
            </div>

            {/* Website */}
            <div className={`form-group ${errors.website ? 'has-error' : ''}`}>
              <label htmlFor="website">Company Website <span className="required">*</span></label>
              <input id="website" name="website" type="text" placeholder="https://yourcompany.com"
                value={form.website} onChange={handleChange} disabled={loading} autoComplete="url" />
              {errors.website && <span className="field-error">⚠ {errors.website}</span>}
            </div>

            {/* Industry */}
            <div className={`form-group form-group-full ${errors.industry ? 'has-error' : ''}`}>
              <label htmlFor="industry">Industry <span className="required">*</span></label>
              <select id="industry" name="industry" value={form.industry}
                onChange={handleChange} disabled={loading}>
                <option value="">Select your industry...</option>
                {INDUSTRIES.map((ind) => (
                  <option key={ind} value={ind}>{ind}</option>
                ))}
              </select>
              {errors.industry && <span className="field-error">⚠ {errors.industry}</span>}
            </div>

            {/* Message */}
            <div className="form-group form-group-full">
              <label htmlFor="message">
                What's your biggest challenge? <span className="optional">(Optional)</span>
              </label>
              <textarea id="message" name="message" rows={4}
                placeholder="e.g. We spend too much time on manual data entry. We need to improve our lead conversion rate..."
                value={form.message} onChange={handleChange} disabled={loading} />
            </div>
          </div>

          {/* Global error */}
          {submitError && (
            <div className="submit-error">
              <span>⚠</span> {submitError}
            </div>
          )}

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? (
              <span className="btn-loading">
                <span className="spinner" />
                Submitting...
              </span>
            ) : (
              '🚀 Generate My Free AI Report'
            )}
          </button>

          <p className="form-disclaimer">
            🔒 Your data is secure and never shared. Report delivered to your email within 2 minutes.
          </p>
        </form>
      </div>
    </div>
  );
};

export default LeadForm;
