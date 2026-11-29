# Legal Notice, Safe Harbor & DMCA Compliance Policy

**Last Updated:** 2026-11-29  
**Project:** AZMEUS — Dark Gaming Vault & Multi-Source Desktop Launcher

---

## 1. Neutral Client Architecture & Non-Hosting Policy

**AZMEUS** is a free, open-source, local-first desktop library manager and neutral JSON catalog reader (following the architectural model of open media clients such as Kodi and Stremio).

- **No Hosted or Bundled Content:** AZMEUS does **not** host, store, mirror, upload, index, scrape, cache, or distribute copyrighted video game binaries, ROMs, ISOs, disk images, cracks, serial keys, or unauthorized intellectual property.
- **Clean Distribution by Default:** Official source code and binary distributions ship clean (`sources.json` empty `[]`) with zero pre-loaded third-party download repositories or copyrighted game assets.
- **Client-Side Tool Only:** Any HTTP/HTTPS or P2P (WebTorrent) transfer capability included in the software functions strictly as a general-purpose user-initiated transport tool, equivalent to a web browser or standard download manager.

---

## 2. User Responsibility for External Catalogs & Local Media

AZMEUS allows advanced users to optionally load external JSON metadata feeds, connect local game folders, or configure emulators and cloud storage backups on their own devices.

- **Sole User Responsibility:** Users are **solely and exclusively responsible** for verifying that any external JSON catalog, third-party URL, local file, ROM, disc image, or backup they add, access, download, or launch using AZMEUS is legally owned, properly licensed, public domain, homebrew, or otherwise permitted under the laws of their jurisdiction.
- **No Endorsement or Control:** External community directories or user-added JSON repositories operate independently on third-party infrastructure outside the control, verification, or endorsement of the AZMEUS maintainers.

---

## 3. Open-Source Native PC Recompilations (`RecompLauncher Hub`)

AZMEUS includes optional setup workflows for community **open-source static recompilation projects** (clean-room engine/runtime re-implementations hosted on public developer platforms such as GitHub).

- **Original Assets Required:** Static recompilations do not contain proprietary game assets. Users must supply original game assets extracted directly from their own **legally purchased and owned** cartridges, optical discs, or authorized personal backups in accordance with applicable archival/interoperability exemptions.

---

## 4. Anti-Circumvention & DMCA § 1201 Compliance

AZMEUS is designed to respect copyright and anti-circumvention laws, including **17 U.S.C. § 1201 (DMCA)** and **EU Directive 2001/29/EC**:

- **No DRM / TPM Circumvention:** AZMEUS does not crack, patch, decrypt, reverse-engineer, or bypass Digital Rights Management (DRM) or Technological Protection Measures (TPMs).
- **No Proprietary Cryptographic Keys:** The AZMEUS source repository does **not** contain or distribute proprietary console decryption keys, console certificates, license tickets, or circumvention payloads. Any file-container inspection utilities parse unencrypted metadata headers or operate solely on user-supplied open/homebrew packages or user-provided configuration outside the repository.

---

## 5. Third-Party Services, APIs & Trademarks (Nominative Fair Use)

AZMEUS may communicate directly from the user's machine with public or user-authorized third-party services when enabled by the user:

- **SteamGridDB** (poster, hero, and logo artwork via user-provided API key)
- **Valve / Steam Store Public Endpoints** (public store metadata and achievement schemas)
- **HowLongToBeat** (completion-time statistics)
- **Google Drive API (OAuth 2.0 PKCE)** (user-authorized personal save backups)
- **Discord Local IPC** (local Rich Presence status)
- **GitHub Releases** (open-source recompilation releases)

All game titles, logos, artwork, company names, and platform names displayed by the software or referenced in compatibility metadata remain the **property of their respective trademark and copyright holders**. Any reference within AZMEUS is strictly for **nominative identification, interoperability, and library organization** under Fair Use / Fair Dealing principles, and implies no affiliation, sponsorship, or endorsement.

---

## 6. Privacy & Local-First Data Handling

- **Zero Telemetry:** AZMEUS contains no analytics, tracking beacons, advertising SDKs, or telemetry collection.
- **No Central Server:** There is no central AZMEUS backend server; all network requests originate directly from the user's local device to user-configured or public metadata endpoints.
- **Local Credential Protection:** User-authorized OAuth tokens (e.g., Google Drive cloud-save sync) are stored strictly locally on the user's device and encrypted at rest using machine-bound AES-256-GCM.

---

## 7. DMCA / Copyright Notice & Takedown Procedure

Because AZMEUS is a decentralized, client-side software project that hosts no game files or third-party media servers:

1. **External Third-Party Links or Feeds:** If copyrighted material is being hosted or linked by an external third-party website or JSON feed that a user independently loaded into AZMEUS, takedown requests must be directed to the **operator or hosting provider of that third-party website/feed**. The AZMEUS maintainers have no ability to alter or remove third-party servers.
2. **Content Within This GitHub Repository:** If you are a copyright or trademark owner (or an authorized agent) and believe that any file, string, or documentation hosted directly within the **AZMEUS GitHub repository** infringes your rights or violates applicable law, please submit a notice via:
   - **GitHub DMCA Takedown Policy:** <https://docs.github.com/en/site-policy/content-removal-policies/dmca-takedown-policy>
   - **Repository Issue Tracker:** Open an issue in this repository tagged `legal` / `dmca` identifying the exact file path, commit, and basis of the claim so the maintainers can review and remediate promptly.

---

## 8. Disclaimer of Warranties & Limitation of Liability

AZMEUS is provided **"AS IS"**, without warranty of any kind, express or implied, including but not limited to warranties of merchantability, fitness for a particular purpose, or non-infringement, as set forth in the project's [MIT License](LICENSE). In no event shall the authors or copyright holders be liable for any claim, damages, or other liability arising from the software or the use of user-supplied content.
