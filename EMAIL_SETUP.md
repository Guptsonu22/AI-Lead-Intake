# 📧 Complete Email Setup & Debugging Guide

I have successfully rewritten your `emailService.js` to use **Nodemailer** with robust production-grade verification, error tracking, and UI status updates. Your React frontend will now display a red `✗` and the *exact failure reason* (e.g., Timeout or Auth failed) if the email doesn't go through, completely eliminating "fake successes".

To make this work flawlessly, you need to configure a **Gmail App Password**.

---

## 🛠️ Step 1: Generate a Gmail App Password
Because standard passwords won't work with Nodemailer due to Google's security updates, you must use an App Password.

1. Go to your Google Account -> **Security** (https://myaccount.google.com/security)
2. Ensure **2-Step Verification** is turned ON.
3. Once 2FA is on, search for **App passwords** in your Google Account search bar.
4. Create a new App Password:
   - Select App: **Other (Custom name)**
   - Name it: `AI Lead Intake System`
5. Click **Generate**.
6. Google will give you a 16-character code (e.g., `abcd efgh ijkl mnop`).

---

## ⚙️ Step 2: Update your `.env` File
Update the `server/.env` file with the exact settings below. *Remove the spaces* from the App Password if you copy/pasted them.

```env
# --- Email Settings (Nodemailer) ---
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=abcdefghijklmnop     <-- Paste your 16-character App Password here (no spaces)
EMAIL_FROM="AI Audit System" <your_email@gmail.com>
```

---

## 🔍 Step 3: Understanding the New System
I've updated the architecture exactly as requested:

1. **`emailService.js`**: Now runs `await transporter.verify()` *before* attempting delivery. If verification fails, it catches the exact reason (`EAUTH`, `ETIMEDOUT`).
2. **`leadController.js`**: Exposes the actual error reason to the frontend via a new `errors: { emailSent: "reason" }` object in the API response.
3. **`SuccessState.jsx`**: Now dynamically reads the error object.
   - If success: ✅ Checkmark.
   - If failure: ❌ Red X + "Gmail Authentication Failed" or "SMTP Timeout".

---

## 🐛 Common SMTP Issues & Fixes

### 1. Error: `EAUTH` (Authentication Failed)
**Cause:** Invalid username or password.
**Fix:** Ensure you are using an **App Password** and not your main Gmail password. Ensure there are no spaces in the password in your `.env` file.

### 2. Error: `ETIMEDOUT` (Connection Timed Out)
**Cause:** Your local ISP or firewall is blocking outbound SMTP ports (465/587). This is very common on residential Wi-Fi networks (like Xfinity, AT&T).
**Fix:** 
- Try switching `EMAIL_PORT` to `587`.
- If both 465 and 587 timeout, you are actively being blocked by your ISP. You will need to use an API-based service like **Resend** or **SendGrid** instead of direct SMTP, or deploy the backend to a cloud provider like Render/Heroku where ports are open.

### 3. Error: `EENVELOPE` (Invalid Recipient)
**Cause:** The user entered an invalid email address format.
**Fix:** The frontend validation should catch this, but the backend will now gracefully catch it and show an invalid address error to the user.

### 4. Attachment Missing
**Cause:** The PDF was never generated or was deleted before the email was sent.
**Fix:** The new email service verifies `fs.existsSync(pdfPath)` before sending. If it's missing, it halts and reports "Attachment missing" to the frontend.

---

> **Ready to test?** Ensure your `.env` is updated, wait for `nodemon` to pick up the `.env` changes (or restart the server manually), and submit a new form!
