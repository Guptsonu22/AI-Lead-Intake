/**
 * services/aiService.js
 * AI analysis using Google Gemini REST API (direct fetch — no SDK version issues).
 */

const { withRetry } = require('../utils/helpers');
const logger = require('../utils/logger');

// ─────────────────────────────────────────────────────────────
// Prompt Builder
// ─────────────────────────────────────────────────────────────
const buildAnalysisPrompt = (lead, scrapedData) => {
  const { name, company, industry, website, message } = lead;
  const {
    title = '', description = '', headings = [], paragraphs = [],
    services = [], socialLinks = {}, scrapingFailed = false,
  } = scrapedData;

  const socialPresence = Object.keys(socialLinks).length > 0
    ? Object.entries(socialLinks).map(([k, v]) => `${k}: ${v}`).join(', ')
    : 'No social links detected';

  const websiteContent = scrapingFailed
    ? `Website scraping was unsuccessful for ${website}. Use industry knowledge to generate insights.`
    : `
Website Title: ${title || 'N/A'}
Meta Description: ${description || 'N/A'}
Key Headings: ${headings.length > 0 ? headings.map((h, i) => `${i + 1}. "${h}"`).join('\n') : 'None'}
Services Detected: ${services.length > 0 ? services.join(', ') : 'Not listed'}
Content Excerpts: ${paragraphs.slice(0, 5).join(' | ')}
Social Media: ${socialPresence}`.trim();

  const contactContext = message ? `\nMessage from ${name}: "${message}"\n` : '';

  return `You are a world-class AI business consultant. Analyze ${company} and return ONLY a valid JSON object (no markdown, no extra text).

CLIENT: ${name} | Company: ${company} | Industry: ${industry} | Website: ${website}${contactContext}

WEBSITE INTELLIGENCE:
${websiteContent}

Return this exact JSON structure:
{
  "executiveSummary": "3-4 sentence compelling summary specific to ${company}",
  "companyUnderstanding": "2-3 paragraphs showing deep understanding of ${company}'s business model and market",
  "painPoints": ["pain point 1 specific to ${company}", "pain point 2", "pain point 3", "pain point 4", "pain point 5"],
  "automationOpportunities": ["AI opportunity 1 with ROI estimate", "opportunity 2", "opportunity 3", "opportunity 4", "opportunity 5"],
  "websiteImprovements": ["improvement 1 for ${website}", "improvement 2", "improvement 3", "improvement 4"],
  "growthRecommendations": ["strategic move 1 for ${company}", "recommendation 2", "recommendation 3", "recommendation 4"],
  "outreachInsights": "2-3 paragraphs on how to engage ${company} specifically"
}`;
};

// ─────────────────────────────────────────────────────────────
// Fallback Report
// ─────────────────────────────────────────────────────────────
const generateFallbackReport = (lead) => ({
  executiveSummary: `${lead.company} represents a compelling opportunity in the ${lead.industry} sector. Our preliminary analysis suggests significant untapped potential for AI-driven automation and operational efficiency improvements. This report outlines key areas where strategic technology investment could yield measurable business outcomes.`,
  companyUnderstanding: `${lead.company} operates in the ${lead.industry} industry, serving clients who demand reliability, quality, and innovation. Based on available information, the company appears to be at a growth stage where process optimization and digital transformation could provide significant competitive advantages.`,
  painPoints: [
    `Manual workflow bottlenecks costing ${lead.company} significant time and resources that could be automated`,
    `Lead qualification delays causing high-value prospects to fall through the cracks`,
    `Data silos preventing real-time business intelligence and informed decision-making`,
    `Reactive rather than proactive customer communication missing retention opportunities`,
    `Scaling operational capacity without proportional headcount — a critical inflection point`,
  ],
  automationOpportunities: [
    `AI-powered CRM automation: auto-enrich leads and trigger nurture sequences — reducing sales cycle 30-40%`,
    `Intelligent document processing: eliminate manual data entry with AI classification — hours to minutes`,
    `Predictive customer analytics: identify at-risk customers before churn with ML models`,
    `Automated executive reporting: real-time dashboards replacing manual reports — saving 10+ hrs/week`,
    `AI support chatbot: handle 60-70% of routine inquiries 24/7 without additional headcount`,
  ],
  websiteImprovements: [
    `Add compelling CTAs above the fold — current visitor-to-lead conversion likely below industry average`,
    `Develop industry-specific long-tail content targeting decision-maker search queries`,
    `Add case studies, client logos, and quantifiable results — critical trust builders for ${lead.industry}`,
    `Mobile performance optimization — ensure sub-3 second load times for SEO and conversion`,
  ],
  growthRecommendations: [
    `Build an AI-first operational foundation now — early movers in ${lead.industry} achieving 2-3x productivity gains`,
    `Position ${lead.company} as thought leader through expert content — highest ROI long-term growth channel`,
    `Formalize referral and integration partnerships for zero-cost lead generation at scale`,
    `Launch a customer success program driving expansion revenue — 3-5x ROI vs new customer acquisition`,
  ],
  outreachInsights: `${lead.company} is likely reaching out because they're experiencing growth pains that manual processes can no longer support. Lead with business outcomes, not technology features — speak to operational challenges in the ${lead.industry} space.\n\nKey messaging: Speed of implementation, measurable ROI within 90 days, and dedicated support. Primary objection: "we don't have time" — address with a 30-day quick-win framework.\n\nRecommended next step: 30-minute discovery call focused on their top 3 operational bottlenecks, with a ${lead.industry}-specific case study ready.`,
});

// ─────────────────────────────────────────────────────────────
// Main AI Function — Direct Gemini REST API
// ─────────────────────────────────────────────────────────────
const generateAIReport = async (lead, scrapedData) => {
  logger.info(`🤖 Generating AI report for: ${lead.company}`);
  const startTime = Date.now();

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

    const prompt = buildAnalysisPrompt(lead, scrapedData);

    // Use Gemini v1beta REST API directly to ensure gemini-2.0-flash is supported
    const result = await withRetry(
      async () => {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.8, maxOutputTokens: 4096 },
            }),
          }
        );

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(`Gemini API ${res.status}: ${err?.error?.message || res.statusText}`);
        }

        const data = await res.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      },
      3, 2000, 'Gemini AI Analysis'
    );

    // Parse JSON — handle markdown-wrapped responses
    let reportData;
    try {
      reportData = JSON.parse(result);
    } catch {
      const match = result.match(/\{[\s\S]*\}/);
      if (match) reportData = JSON.parse(match[0]);
      else throw new Error('AI response was not valid JSON');
    }

    logger.info(`✅ AI report generated in ${Date.now() - startTime}ms for: ${lead.company}`);
    return { ...reportData, generatedAt: new Date(), aiFailed: false };

  } catch (error) {
    logger.error(`❌ AI generation failed for ${lead.company} after ${Date.now() - startTime}ms: ${error.message}`);
    logger.info(`Using fallback report for: ${lead.company}`);
    return { ...generateFallbackReport(lead), generatedAt: new Date(), aiFailed: true, aiError: error.message };
  }
};


module.exports = { generateAIReport };


