# Contributing to Leading1

Thank you for your interest in contributing to **Leading1**! This project is 100% free and open-source to help young entrepreneurs, freelancers, and small teams find leads and start their business from home.

## How You Can Help

- **Bug Fixes** — Fix scraping edge cases, UI bugs, or cross-platform issues.
- **Features** — Improve CRM filters, export formats, command parsing, or local Ollama prompts.
- **Documentation** — Improve guides, walkthroughs, or translations.
- **Performance** — Optimize Playwright scraping speed and memory usage.

## Local Development Setup

```bash
git clone https://github.com/SandeshYaar/Leading1.git
cd Leading1
npm run setup
npm start
```

For the Electron desktop app:

```bash
npm run electron:dev
```

## Submitting a Pull Request

1. **Fork** the repository and create a new branch from `main`.
2. Make clear, focused changes following the existing TypeScript/React/Node style.
3. **Never commit API keys, `.env` files, or local database JSON files** (`server/db/*.json`).
4. Verify the production build passes before pushing:
   ```bash
   npm run build
   ```
5. Open a Pull Request describing what you changed and why.

## Reporting Issues

Please use the GitHub Issue templates for bug reports and feature requests so we can reproduce and prioritize them quickly.
