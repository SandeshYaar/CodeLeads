# Security Policy

## Local-First Security Model

**Leading1** is designed to run locally on your own machine:

- **No central account server** — there are no mandatory logins, passwords, or remote databases.
- **Local API keys** — optional keys entered in **Settings** are stored exclusively in browser `localStorage` (`leading1_local_api_keys`).
- **Local AI** — the optional sales assistant runs locally via **Ollama** (`http://127.0.0.1:11434`).
- **Secrets protection** — `.env` files and `server/db/*.json` are ignored in `.gitignore`.

## Reporting a Vulnerability

If you discover a security vulnerability, please **do not** open a public issue with exploit details. Instead:

1. Use **GitHub Security Advisories** ("Report a vulnerability") on the repository, **or**
2. Contact the maintainer via [Linktree](https://linktr.ee/sandesh.agrawal).

Please include steps to reproduce and the potential impact. We will respond and patch confirmed issues as quickly as possible.
