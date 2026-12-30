<div align="center">

<img src="./public/logo.png" alt="Leading1 Logo — Free Open-Source Google Maps Lead Scraper & CRM" width="80" />

# Leading1

### Free Open-Source Google Maps Lead Scraper, Local-First CRM & AI Sales Closer

**No Accounts • No API Keys Required • No Subscriptions • 100% Local-First**  
Built by **[SandeshYaar](https://linktr.ee/sandesh.agrawal)** to help young entrepreneurs start their business from home for free.

[![License: MIT](https://img.shields.io/badge/License-MIT-2563eb.svg)](./LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-100%25%20Free-22c55e.svg)](https://github.com/SandeshYaar/Leading1)
[![Ollama AI](https://img.shields.io/badge/Local%20AI-Ollama%20%7C%20qwen2.5%3A0.5b-111827.svg)](https://ollama.com/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://react.dev/)
[![Electron](https://img.shields.io/badge/Desktop-Electron-47848f.svg)](https://www.electronjs.org/)
[![Playwright](https://img.shields.io/badge/Scraper-Playwright-2ead33.svg)](https://playwright.dev/)

<br />

<img src="./docs/screenshots/demo.gif" alt="Leading1 Google Maps Lead Scraper and CRM Demo" width="820" />

[Quick Install](#-single-command-installation) • [Walkthrough](#-step-by-step-walkthrough) • [Features](#-features) • [Screenshots](#-screenshots) • [Local AI](#-local-ai-sales-closer-ollama) • [Contributing](./CONTRIBUTING.md) • [YouTube](https://www.youtube.com/@SandeshYaar)

</div>

---

## What is Leading1?

**Leading1** is a free, open-source **Google Maps lead scraper**, **B2B lead generation tool**, and **local-first CRM** designed for freelancers, agencies, and young entrepreneurs.

Search any city and business category worldwide, collect phone numbers, websites, ratings, and review counts, organize leads in the built-in CRM, generate unique **WhatsApp outreach messages** and **cold call scripts** using a lightweight local **Ollama AI** model, and export to **CSV, PDF, vCard, or Excel TSV**—with **zero paid APIs and zero login walls**.

---

## ⚡ Single-Command Installation

> **Prerequisites:** [Node.js 18+](https://nodejs.org/) and [Git](https://git-scm.com/).

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/SandeshYaar/Leading1/main/install.ps1 | iex
```

### macOS / Linux (Bash)
```bash
curl -fsSL https://raw.githubusercontent.com/SandeshYaar/Leading1/main/install.sh | bash
```

### Manual Clone + One-Command Setup
```bash
git clone https://github.com/SandeshYaar/Leading1.git && cd Leading1 && npm run setup
```

`npm run setup` automatically installs:
1. All Node.js dependencies
2. **Playwright Chromium** (for live Google Maps scraping — no Google Maps API key needed)
3. **Ollama + `qwen2.5:0.5b`** (lightweight local AI model) and builds the sales-tuned **`leading1-sales`** assistant

---

## 🚀 Running Leading1

### Web App (Frontend + Local Scraper API)
```bash
npm start
```
- **Web App:** `http://localhost:4000`
- **Local API & Ollama Bridge:** `http://localhost:4001`

### Electron Desktop App
```bash
npm run electron:dev
```

### Build Windows Installer (`.exe`)
```bash
npm run electron:build
```

---

## 🧭 Step-by-Step Walkthrough

### Step 1: Launch & Start Page
Open **Leading1**. After the short wave loading screen, you land on the clean start page—no account creation, no sign-in, no paywall. Click **Start Finding your Leads**.

### Step 2: Pick Location, Industry & Filters
On the **Map & Lead Finder** page:
1. Select a **Country**, **State / Region**, and **City / Town** (toggle **Multi-Select** to sweep multiple cities in one run).
2. Choose an **Industry** (e.g., *Restaurants & Cafes*, *Gyms*, *Salons*, *Clinics*, etc.).
3. Apply **Lead Filters** — filter by **Website** (Yes/No), **Phone**, **Email**, **Minimum Rating**, and **Number of Reviews**.
4. Choose **Results Depth**:
   - **Fast (~25)** for quick tests
   - **Deep (~60)** for medium searches
   - **Whole Area (~120+)** for full metropolitan coverage

### Step 3: Or Use the Command Chatbox + Mic
Below the **Find Leads** button, type or speak a natural-language command using the **Mic** button:
- `Cafes in Indore without website`
- `Gyms in Pune 4+ deep`
- `Open CRM`

### Step 4: Find Leads
Click **Find Leads**. The button turns into a clean white & blue loading button showing live progress as leads are extracted directly from Google Maps via Playwright.

### Step 5: Manage Leads in the Built-In CRM
Click **CRM** in the top-right bar to open your pipeline:
- Use smart tabs: **All**, **Missing Website**, **Low Reviews**, **Authority**, **Emails**, and **WhatsApp Ready**.
- Update statuses (**New**, **Contacted**, etc.), search, filter, and inspect full business details.
- Click **WhatsApp Script** or **Call Script** on any row to generate a unique, business-specific outreach pitch.

### Step 6: Close Deals with SandeshYaar AI (Local Ollama)
In the **bottom-right corner** of the CRM page, click the **SandeshYaar AI** avatar:
- Pick any lead from your CRM dropdown.
- Use quick prompts: **WhatsApp Pitch**, **Call Script**, or **Close Objection**.
- Runs **100% locally** via Ollama (`leading1-sales`), so your prompts and leads never leave your computer.

### Step 7: Export Your Leads
From the CRM toolbar, export your leads instantly to **CSV**, **PDF**, **vCard (.vcf)**, or **Excel TSV**.

### Step 8: Settings & Free-Use Info
Click **Settings** in the top-right bar to view free-use terms, optional local-only API keys (`localStorage`), contribution links, and YouTube tutorials.

---

## ✨ Features

| Feature | Details |
| :--- | :--- |
| **Free & Open Source** | MIT Licensed, no accounts, no passes, no subscriptions |
| **Google Maps Scraper** | Live extraction via Playwright Chromium with multi-city sweep |
| **Smart Lead Filters** | Website, Phone, Email, Rating, Reviews & Scan Depth |
| **Voice Command Chatbox** | Type or speak search commands right below Find Leads |
| **Built-in Local CRM** | Lead scoring, opportunity tags, status tracking, inspector drawer |
| **Local AI Sales Agent** | Offline Ollama (`qwen2.5:0.5b` tuned as `leading1-sales`) with avatar chatbot |
| **WhatsApp & Call Scripts** | Unique tailored outreach per business + 1-click WhatsApp launch |
| **Multi-Format Export** | CSV, PDF, vCard (`.vcf`), and Excel TSV |
| **Desktop & Web Ready** | Run in browser or as an Electron desktop app |

---

## 🤖 Local AI Sales Closer (Ollama)

Leading1 includes a custom Modelfile (`scripts/Modelfile.leading1-sales`) based on **`qwen2.5:0.5b`** (lightweight & fast on standard laptops).

To set up or repair only the local AI at any time:
```bash
npm run setup:ai
```

> **Note:** If Ollama is not installed yet, Leading1 still works seamlessly using smart built-in WhatsApp & Call Script templates as a fallback.

---

## 📸 Screenshots

| Start Page | Map & Lead Finder |
| :---: | :---: |
| <img src="./docs/screenshots/01-start-page.jpg" alt="Leading1 Start Page" width="420" /> | <img src="./docs/screenshots/02-map-finder.jpg" alt="Leading1 Map & Lead Finder" width="420" /> |

| Scan Results | CRM Pipeline |
| :---: | :---: |
| <img src="./docs/screenshots/03-scan-results.jpg" alt="Leading1 Scan Results" width="420" /> | <img src="./docs/screenshots/04-crm-pipeline.jpg" alt="Leading1 CRM Pipeline" width="420" /> |

---

## 🔒 Privacy & Security

- **Zero hardcoded API keys or credentials** in the source code or git history.
- Optional API keys entered in **Settings** stay strictly in `localStorage` (`leading1_local_api_keys`).
- Local database files (`server/db/*.json`) and `.env` files are excluded via `.gitignore`.
- Read our full [Security Policy](./SECURITY.md).

---

## ❓ FAQ

**Do I need a Google Maps API key or Gemini/OpenAI key?**  
No. Lead scraping runs via local Playwright Chromium, locations are bundled offline, and the optional AI sales agent runs locally via Ollama.

**Is Leading1 really free for commercial use?**  
Yes. Leading1 is released under the **MIT License**—you can use, modify, and self-host it for personal or client work for free.

**Does it work without installing Ollama?**  
Yes. Scraping, CRM, exports, and outreach templates all work even if Ollama is not running.

---

## 🤝 Contributing

If you find anything worth improving in **Leading1**, please feel free to contribute!

- Read [CONTRIBUTING.md](./CONTRIBUTING.md)
- Review our [Code of Conduct](./CODE_OF_CONDUCT.md)
- Open a [Bug Report](https://github.com/SandeshYaar/Leading1/issues/new?template=bug_report.md) or [Feature Request](https://github.com/SandeshYaar/Leading1/issues/new?template=feature_request.md)

---

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Vite, TailwindCSS, Lucide Icons
- **Desktop:** Electron
- **Backend & Scraping:** Node.js, Express, Playwright (Chromium)
- **Local AI:** Ollama (`qwen2.5:0.5b` → `leading1-sales`)
- **Export:** jsPDF, CSV, vCard (`.vcf`), Excel TSV

---

## 📄 License

Distributed under the **[MIT License](./LICENSE)**.  
Copyright © 2026 **Sandesh Agrawal (SandeshYaar)**.

<div align="center">

**For more free tools, tutorials & easy money-earning tricks:**  
[![YouTube](https://img.shields.io/badge/YouTube-Follow%20SandeshYaar-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@SandeshYaar)
[![Linktree](https://img.shields.io/badge/Links-SandeshYaar-43e55e?style=for-the-badge&logo=linktree&logoColor=white)](https://linktr.ee/sandesh.agrawal)

*If Leading1 helped you get your first clients, please give the repo a ⭐ on GitHub!*

</div>
