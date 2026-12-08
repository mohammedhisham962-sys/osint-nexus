# ZYVERA OSINT NEXUS

A comprehensive, verified, database-backed Open Source Intelligence (OSINT) tool directory and research workspace built for cybersecurity students, SOC analysts, threat intelligence researchers, digital forensic investigators, and authorised security professionals.

## Core Capabilities

- **44 Intelligence Disciplines**: Covers Search Engines, Identity, Username, SOCMINT, Email, Phone, Domain/DNS, IP/ASN, Network, Web App, Cloud, Image, Reverse Image, Video, Audio, GEOINT, Satellite, Corporate, Financial, CTI, Malware, Vulnerability, Public Breach, Dark Web, Blockchain, Aviation, Maritime, Transportation, Government/Public Records, Legal, Geopolitical, Academic, GitHub/Dev, APK/App, Document/Metadata, Digital Forensics, Disinformation, IoT/Sensors, Environmental, AI-Powered OSINT, Automation/Agents, MCP Integrations, India-Specific Resources, and OSINT Learning Resources.
- **243 Deduplicated Canonical Tools**: Including all 177 starter tools + Indian public-information portals + vetted supplemental tools so every single one of the 44 categories is populated.
- **Database-Backed SQLite Catalogue (`node:sqlite`)**: Full relational schema with multi-category tagging (`tool_categories`), verification audit trail (`verification_logs`), persistent analyst bookmarks (`bookmarks`), JSON/CSV import batches (`import_batches`), and future execution blueprints (`execution_integrations`).
- **Instant Search, Multi-Faceted Filtering & Sorting**: Filter by Category, Subcategory, Operating System, Execution Type, Pricing, Open-Source Licence, and Maintenance Status (`Active`, `Limited`, `Discontinued`, `Unverified`). Sort alphabetically, by popularity, recently added, or recently verified.
- **Admin Management & Bulk Importer (`/admin`)**: Add/edit tools, assign multiple categories, update statuses, scan for duplicates, run live server-side URL verification, and import/export via JSON or CSV with validation & duplicate preview.
- **Future Execution Architecture (`/architecture`)**: Clearly separates external website launches, API-based lookups (free vs keyed), authorised local CLI runners, self-hosted instances, and Model Context Protocol (MCP) integrations. Never runs active scans against third-party systems without explicit authorisation.

## Quick Start

```bash
# 1. Install backend and frontend dependencies
npm install
npm --prefix web install

# 2. Initialize SQLite database and seed categories & tools
npm run migrate
npm run seed

# 3. Build React frontend
npm run build:web

# 4. Run automated API and importer tests
npm test

# 5. Start the unified server (default http://127.0.0.1:4310)
npm run server
```

## Verification & Honesty Standards

- **Zero fabricated links or licences**: Every entry points to an official website or repository.
- **Live HTTP verification**: Run `npm run verify:catalog` to re-check all official URLs and GitHub repository archival states and regenerate `VERIFICATION_REPORT.md`.
- **WAF / Bot-Protection Handling**: Sites returning HTTP 401/403/429/503 to automated HTTP checks are explicitly flagged `challenge_blocked` and never bypassed.
- **Runtime Scan Testing**: Tools are marked `tested_in_runtime: false` unless actively executed.
