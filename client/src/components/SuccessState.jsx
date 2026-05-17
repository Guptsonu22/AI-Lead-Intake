// src/components/SuccessState.jsx
// Shown after successful form submission with animated checkmark and workflow steps.

import React, { useEffect, useState } from 'react';
import { getLeadStatus } from '../services/api';
import './SuccessState.css';

const WORKFLOW_STEPS = [
  { key: 'scraped', icon: '🔍', label: 'Website Analyzed', desc: 'Extracting company intelligence' },
  { key: 'aiGenerated', icon: '🤖', label: 'AI Report Generated', desc: 'Creating personalized insights' },
  { key: 'pdfGenerated', icon: '📄', label: 'PDF Created', desc: 'Rendering consulting-grade report' },
  { key: 'emailSent', icon: '📧', label: 'Email Delivered', desc: 'Sent to your inbox' },
];

const SuccessState = ({ leadData, onReset }) => {
  const [status, setStatus] = useState(null);
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    if (!leadData?.leadId) return;

    let interval;
    const poll = async () => {
      try {
        const res = await getLeadStatus(leadData.leadId);
        setStatus(res.data);
        if (['completed', 'partial', 'failed'].includes(res.data?.status)) {
          setPolling(false);
          clearInterval(interval);
        }
      } catch (err) {
        // Silently fail polling
      }
    };

    poll(); // immediate first call
    interval = setInterval(poll, 4000); // then every 4s
    return () => clearInterval(interval);
  }, [leadData?.leadId]);

  const steps = status?.steps || {};
  const errors = status?.errors || {};
  const isComplete = status?.status === 'completed' || status?.status === 'partial' || status?.status === 'failed';
  const hasErrors = Object.values(errors).some(err => err !== null);

  return (
    <div className="success-wrapper">
      <div className="success-card">
        {/* Animated icon based on status */}
        <div className={`success-icon-ring ${hasErrors ? 'has-errors' : ''}`}>
          <div className="success-icon">{hasErrors ? '!' : '✓'}</div>
        </div>

        <h2 className="success-title">Request Received!</h2>
        <p className="success-subtitle">
          We're generating a personalized AI audit report for{' '}
          <strong>{leadData?.company}</strong>. Check{' '}
          <strong>{leadData?.email}</strong> in the next 2 minutes.
        </p>

        {/* Live workflow progress */}
        <div className="workflow-card">
          <div className="workflow-header">
            <span>Live Processing Status</span>
            {polling && <span className="live-badge">● LIVE</span>}
            {isComplete && !hasErrors && <span className="done-badge">✓ Complete</span>}
            {isComplete && hasErrors && <span className="error-badge">⚠ Finished with Errors</span>}
          </div>

          <div className="workflow-steps">
            {WORKFLOW_STEPS.map((step) => {
              const done = steps[step.key];
              const error = errors[step.key];
              const isFailed = !!error;
              
              return (
                <div key={step.key} className={`workflow-step ${done ? 'step-done' : isFailed ? 'step-failed' : polling ? 'step-processing' : 'step-pending'}`}>
                  <div className="step-icon-wrap">
                    {done ? '✓' : isFailed ? '✗' : polling ? <span className="step-spinner" /> : '○'}
                  </div>
                  <div className="step-content">
                    <div className="step-label">{step.icon} {isFailed && step.key === 'emailSent' ? 'Email Failed' : step.label}</div>
                    <div className="step-desc">
                      {isFailed ? <span className="step-error-text">{error}</span> : step.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* What's inside teaser */}
        {!hasErrors && (
          <div className="report-preview">
            <div className="preview-title">Your report will include:</div>
            <div className="preview-grid">
              {['Executive Summary', 'Pain Point Analysis', 'AI Automation Opportunities', 'Website Intelligence', 'Growth Strategy', 'Outreach Playbook', 'Consulting-Style PDF'].map((item) => (
                <div key={item} className="preview-item">✦ {item}</div>
              ))}
            </div>
          </div>
        )}

        <button className="reset-btn" onClick={onReset}>
          ← Submit Another Company
        </button>
      </div>
    </div>
  );
};

export default SuccessState;
