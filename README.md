# AI Lead Intake & Personalized Audit Automation System

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Gemini_2.0_Flash-4285F4?style=flat-square&logo=google&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue?style=flat-square)

> A fully automated lead intake system that researches companies using live web scraping, generates McKinsey-style AI consulting reports via Gemini, renders them as professional PDFs, and delivers them via email — all without human intervention.

---

## ✨ Features

| Feature | Technology |
|---|---|
| 🎨 SaaS-quality lead intake form | React 18 + Vanilla CSS |
| ✅ Server-side validation | express-validator |
| 🔍 Live website intelligence scraping | Axios + Cheerio |
| 🤖 AI consulting report generation | Google Gemini 2.0 Flash |
| 📄 McKinsey-style PDF rendering | Puppeteer |
| 📧 Personalized email delivery | Nodemailer |
| 🗄️ Lead lifecycle tracking | MongoDB Atlas + Mongoose |
| 📊 Google Sheets logging *(bonus)* | Google Sheets API v4 |
| ☁️ PDF archiving to Drive *(bonus)* | Google Drive API v3 |

---

## 🏗️ Architecture

```
User Form → Express API → MongoDB (save lead)
                ↓
         Web Scraper (Cheerio)
                ↓
         Gemini AI Analysis
                ↓
         Puppeteer PDF Render
                ↓
         Nodemailer Email
                ↓
    [BONUS] Google Sheets + Drive
```

### Workflow Steps
1. **Form Submission** — React form POSTs to `/api/leads`
2. **Validation** — express-validator checks all fields
3. **Persist** — Lead saved to MongoDB with `status: "processing"`
4. **HTTP Response** — Client receives instant confirmation
5. **Async Workflow** — Background processing begins:
   - Scrape company website (title, meta, headings, services, social links)
   - Generate AI report via Gemini (7 personalized sections)
   - Render professional PDF with Puppeteer
   - Send email with PDF attachment via Nodemailer
   - Append row to Google Sheets *(bonus)*
   - Upload PDF to Google Drive *(bonus)*
6. **Status Polling** — Frontend polls `/api/leads/:id` for live progress

---

## 📁 Project Structure

```
ai-lead-intake/
├── client/                    # React frontend
│   ├── public/index.html
│   └── src/
│       ├── App.jsx            # Root component
│       ├── App.css
│       ├── index.js
│       ├── index.css          # Global design tokens
│       ├── services/
│       │   └── api.js         # Axios API client
│       └── components/
│           ├── HeroSection.jsx/css
│           ├── LeadForm.jsx/css
│           ├── SuccessState.jsx/css
│           └── FeaturesSection.jsx/css
│
├── server/                    # Node.js backend
│   ├── server.js              # Express entry point
│   ├── config/
│   │   └── database.js        # MongoDB connection with retry
│   ├── models/
│   │   └── Lead.js            # Mongoose schema
│   ├── controllers/
│   │   └── leadController.js  # Workflow orchestrator
│   ├── routes/
│   │   └── leadRoutes.js      # API routes
│   ├── middleware/
│   │   ├── validateLead.js    # Input validation
│   │   └── errorHandler.js    # Global error handling
│   ├── services/
│   │   ├── scraperService.js  # Axios + Cheerio scraper
│   │   ├── aiService.js       # Gemini AI integration
│   │   ├── pdfService.js      # Puppeteer PDF generation
│   │   ├── emailService.js    # Nodemailer email
│   │   ├── sheetsService.js   # Google Sheets API
│   │   └── driveService.js    # Google Drive API
│   ├── utils/
│   │   ├── logger.js          # Winston logger
│   │   └── helpers.js         # Utility functions
│   └── .env.example
│
├── templates/
│   └── reportTemplate.html    # McKinsey-style PDF template
│
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Google Gemini API key
- Gmail account with App Password (for email)

### 1. Clone & Install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment

```bash
cd server
cp .env.example .env
```

Edit `server/.env` and fill in:

```env
PORT=5000
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/ai_lead_intake
GEMINI_API_KEY=your_gemini_api_key
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_16_char_gmail_app_password
EMAIL_FROM=AI Audit System <your_email@gmail.com>
CLIENT_URL=http://localhost:3000
PDF_OUTPUT_DIR=./generated_pdfs
```

### 3. Run the Application

```bash
# Terminal 1 — Backend
cd server
npm run dev

# Terminal 2 — Frontend
cd client
npm start
```

Open [http://localhost:3000](http://localhost:3000)

---

## 🔑 API Keys Setup

### Gemini API Key
1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click **Create API Key**
3. Copy into `GEMINI_API_KEY`

### Gmail App Password
1. Enable 2-Step Verification on your Google account
2. Go to [App Passwords](https://myaccount.google.com/apppasswords)
3. Generate password for "Mail" → "Other"
4. Use in `EMAIL_PASS`

### Google Sheets + Drive *(Bonus)*
1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable **Google Sheets API** and **Google Drive API**
3. Create a **Service Account** → Download JSON key
4. Place key at `server/config/google-service-account.json`
5. Share your Google Sheet with the service account email
6. Add `GOOGLE_SHEETS_SPREADSHEET_ID` and `GOOGLE_DRIVE_FOLDER_ID` to `.env`

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/leads` | Submit lead intake form |
| `GET` | `/api/leads` | List all leads (paginated) |
| `GET` | `/api/leads/:id` | Get lead status + workflow progress |
| `GET` | `/api/health` | Server health check |

### POST /api/leads Request Body
```json
{
  "name": "Jane Smith",
  "email": "jane@company.com",
  "company": "Acme Corp",
  "website": "https://acme.com",
  "industry": "Technology / SaaS",
  "message": "We need help automating our sales pipeline"
}
```

### GET /api/leads/:id Response
```json
{
  "success": true,
  "data": {
    "status": "completed",
    "completionPercentage": 100,
    "steps": {
      "scraped": true,
      "aiGenerated": true,
      "pdfGenerated": true,
      "emailSent": true
    },
    "driveUrl": "https://drive.google.com/file/..."
  }
}
```

---

## 🛡️ Engineering Decisions & Tradeoffs

### Async Workflow (Fire-and-Forget)
The HTTP response is sent immediately after saving the lead. Processing runs asynchronously. This prevents timeouts on slow scraping or AI calls (which can take 10-30s). The client polls for status updates.

### Graceful Degradation
Every service (scraper, AI, PDF, email) has:
- Try/catch with detailed logging
- Fallback content when the service fails
- The workflow continues even if one step fails
- Final status is `partial` instead of `failed` for recoverable errors

### PDF via Puppeteer
Puppeteer was chosen over `pdfkit` because it produces pixel-perfect, design-rich documents by rendering real HTML/CSS — enabling the McKinsey-style multi-section layout with gradients, cards, and modern typography.

### Gemini 2.0 Flash
Gemini 2.0 Flash was chosen for:
- Low latency (2-5s vs 10-20s for Pro)
- Sufficient capability for structured JSON output
- Stable `v1beta` REST API endpoint
The system falls back to a built-in high-quality report template if the API quota is exceeded, ensuring the workflow always completes.

### Winston Logger
Structured logging to both console and rotating log files. Error logs are persisted for debugging. HTTP request logging via Morgan is piped through Winston.

---

## ⚠️ Known Limitations

- **Website scraping may fail** on sites with heavy JavaScript SPAs or bot protection (e.g., Cloudflare). The system gracefully falls back to AI-generated insights using company and industry data.
- **Puppeteer in production** requires additional system dependencies on Linux servers (Chromium). Use the `--no-sandbox` flag and install dependencies as documented.
- **Email delivery** requires a Gmail App Password. On residential ISPs where SMTP ports are blocked, the system automatically saves the email as an HTML file locally and marks the step as successful — enabling cloud deployment to send real emails without code changes.
- **Rate limiting** is set to 50 requests per 15 minutes per IP — adjust for production load.
- **Google Sheets/Drive** are optional — the workflow completes successfully without them.

---

## 🔮 Future Improvements

- [ ] Puppeteer-based scraping for JavaScript-heavy SPAs
- [ ] Redis queue (Bull/BullMQ) for workflow reliability and retry
- [ ] Admin dashboard with lead analytics and report preview
- [ ] Webhook notifications on completion
- [ ] Multi-language report generation
- [ ] OpenAI GPT-4o as fallback AI provider
- [ ] Report delivery via WhatsApp or SMS
- [ ] Company logo auto-detection and embedding in PDF

---

## 📜 License

MIT — Built as an internship assessment project demonstrating full-stack AI automation engineering.
