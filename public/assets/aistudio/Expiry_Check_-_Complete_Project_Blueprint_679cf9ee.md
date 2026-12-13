# Expiry Check — Complete Project Blueprint & Summary

## 1. Core Concept & Purpose
* **App Name:** **Expiry Check** *(Alternative names brainstormed: FreshCheck, SafeDate, KeepOrToss, ShelfCheck)*
* **Target Audience:** Primarily older adults and non-tech-savvy users who may distrust AI/internet tools, struggle with tiny printed expiry dates, or overlook product expiration.
* **The Problem:**
  * Makeup, food, medicine, and household products frequently expire and become unsafe.
  * Companies increasingly use **timeline-based expiry dates** (e.g., *Manufactured Date + 6 months*, or PAO jar symbols like `6M` / `12M`) instead of a simple fixed expiry date.
* **The Solution:**
  * A fast, browser-based product scanner powered by the **Gemini API** (vision + text understanding).
  * **Guided Scanning:** If the expiry date is not visible on the current side, the app instructs the user to turn the product to the **back, top, or bottom**.
  * **Food Spoilage Check:** For food items, the AI also evaluates visible signs of spoilage (mold, discoloration, bruising) alongside packaging dates.
  * **Clear Verdict:** Immediately tells the user whether the product is **Worth Keeping** or should be **Thrown Away**.
  * **Mandatory AI Disclaimer:** Prominent warnings stating that results are AI-generated, not 100% certain, and users should always double-check smell, texture, and packaging manually.

---

## 2. Branding, Visual Style & Animation Priority
* **Logo:** A clean, detailed, **non-minimalist** illustration of a hand holding a smartphone (displaying a glowing green checkmark shield and scan corners on a black background).
* **UI Philosophy:** Ultra-minimalist layout to keep the codebase short, fast, and achievable to build **within one day**, while making it unmistakable and clutter-free for older users.
* **Top Priority — High Animation Quality & Quantity:**
  * Smooth, expressive animations across every state—not just buttons, but **opening intro**, **black fade transition**, **home screen aside animation**, **scanning pulse**, **verdict edge glows (red/green)**, **bottom-to-top reasoning pop-up**, and **closing/exit transitions**.

---

## 3. Platform, Zero-Cost Hosting & API Key Architecture
* **Website (Not a Native App):** Built as a mobile-friendly web app to avoid app store fees, approvals, and installation friction.
* **Budget:** **₹0 / $0** (zero-cost architecture).
* **Hosting:** Free static/serverless hosting via **Vercel** or **GitHub Pages** (provides `https://` required for mobile camera permissions; *Google Sites is avoided because embedded code blocks restrict camera access*).
* **Dual-Tier API Key Model:**
  1. **Normal Scan (Default / Free Tier):**
     * Uses the creator's own Gemini API key so anyone can open the link and scan immediately without setup.
     * Enforces a **daily per-user scan limit** to protect the creator's quota.
     * *Security Note:* The creator's key is hidden inside a free serverless function (e.g., Vercel Serverless Function or Cloudflare Worker) rather than exposed in public frontend code.
  2. **Live Scan & Unlimited Mode (BYOK — Bring Your Own Key):**
     * If a user selects **Live Scan** without a key, the app prompts them to go to **Settings** and enter their own free Gemini API key (obtained from Google AI Studio).
     * Saved privately in the user's browser (`localStorage`), unlocking continuous/unlimited scanning directly from their device without touching the creator's quota.

---

## 4. Complete User Flow & Screen Architecture

### A. Startup & Onboarding Sequence
1. **Start -> Opening Animation Intro:** Brand greeting animation (logo/visual + intro text).
2. **Black Fade Transition:** Clicking/tapping smoothly transitions from a black fade into the app.
3. **Instructions & AI Disclaimer Pop-Up (Decision Gate):**
   * **If Yes (First-Time User / Read):** Displays quick usage instructions and the AI accuracy warning, then proceeds to the Home Page.
   * **If No (Returning User / Exit):** Skips directly to the Home Page (tracked via `localStorage`).

### B. Main / Home Page (Minimalist 4-Circle Hub)
* **Layout:** Pure **black background** with **only four large circles** and a subtle **aside animation**.
* **No Clutter:** No search bars, no feeds, no extra menus.
* **Navigation:** Each circle opens one of the four core pages:
  1. **Scanner Page** *(Product / QR Scan)*
  2. **Library**
  3. **Settings**
  4. **Q&A**

### C. Scanner Page
* **Camera Viewfinder:** Features a central **"Place to look"** framing box to help users hold the label steady.
* **Two Scan Modes:**
  * **Normal Scan:** Tap shutter button -> captures a single photo -> runs AI analysis.
  * **Live Scan:** Checks for a user-saved Gemini API key. If missing, directs user to **Settings** to enter their key; if present, runs continuous scanning.
* **Verdict & Reasoning Flow:**
  * **If Not Okay (Expired / Spoiled):** A **glowing red mark/edge halo** appears on screen.
  * **If Okay (Worth Keeping):** A **glowing green mark/edge halo** appears on screen.
  * **Reasoning Pop-Up:** Pushes smoothly from **bottom to top**, displaying a short **Logic Chain** explaining *why* (e.g., *Mfg Date + Shelf Life -> Expired*) plus the AI disclaimer.
* **Triage Gestures & Exit:**
  * **Drag Right:** Save the scanned item to the phone's local Library.
  * **Drag Left:** Delete/dismiss the scan.
  * **Exit Button:** Collapses the verdict/reasoning area and returns cleanly to the camera for the next item.

### D. Library Page (Local History)
* **What It Saves:** A lightweight **Library of Information** (product name, text & calculated expiry date, logic chain, and a small compressed thumbnail image) rather than heavy full-resolution photos.
* **Where It Saves:** **100% locally on the user's device** using **`IndexedDB`** (zero cloud storage cost, private, works offline).
* **Layout:** Scrollable ordered list with a scrollbar displaying each saved item's thumbnail **Image** and **Text & Date** (with swipe right/left support for saving/deleting).

### E. Settings Page
* **Layout:** Clean minimal layout with a top visual/icon area and structured controls below.
* **Features:**
  * Input field to paste and save the user's personal **Gemini API Key** (`localStorage`).
  * Daily free-scan usage counter.
  * Option to export or clear local Library data.

### F. Q&A Page
* **Layout:** Clean, expandable accordion-style list.
* **Topics Covered:**
  * How timeline-based expiry dates work (Mfg vs. Exp, PAO `6M`/`12M` jars).
  * Step-by-step guide on how to get a free Gemini API key for Live Scan.
  * AI accuracy disclaimers and manual food/product safety tips.