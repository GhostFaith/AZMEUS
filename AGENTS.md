# AZMEUS — AI Context Pointer

Internal technical context, detailed architecture, change history, and session notes for this project are stored in a private repository:

- **Context Repository:** `GhostFaith/AZMEUS-context` (`https://github.com/GhostFaith/AZMEUS-context.git`)

## How to Access Context
1. **Online reading (preferred):** Use the GitHub Personal Access Token (PAT) already configured in the user's global rules / local environment (never write it into this repository) to read files directly via the GitHub API (`https://api.github.com/repos/GhostFaith/AZMEUS-context/contents/...`).
2. **Local clone (fallback):** If API reading is not available, clone the private repository alongside this project using the configured token:
   ```bash
   git clone https://x-access-token:<TOKEN>@github.com/GhostFaith/AZMEUS-context.git
   ```

## Public Documentation Guideline
- **Avoid sensitive terms or names** in public files (`.md`, comments, or logs).
- This project is a **neutral client** for testing and development purposes; the end user decides what and how to use the application.
- **Language:** All GitHub documentation, commits, and public files must be written in **English**, unless the user explicitly requests Portuguese.
