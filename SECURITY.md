# Security Policy

## Reporting a Vulnerability

If you discover a security vulnerability in **AZMEUS** (such as path traversal, command injection, unsafe archive extraction, or local credential exposure), please report it responsibly by opening a private security advisory on GitHub (via the repository's **Security -> Advisories** tab) or contacting the repository maintainer before public disclosure.

Please include:
- A clear description of the vulnerability and affected file(s)
- Steps to reproduce or a minimal proof-of-concept
- Potential impact assessment

## Security Model & Scope

- **Local-First Architecture:** AZMEUS runs locally (`127.0.0.1:3000` auxiliary service + Tauri v2 desktop shell) with no central server.
- **Untrusted External Feeds:** User-added JSON catalog feeds and external URLs are treated as untrusted external inputs. Do not import JSON feeds from untrusted sources.
- **No Bundled Secrets:** Official builds and repository source do not bundle API keys, OAuth client secrets, or console decryption keys. Configure personal API keys (`config.json` / environment variables) locally and never commit them.
