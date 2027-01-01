<div align="center">
  <img src="docs/assets/branding/banner.svg" width="100%" alt="Suraksha Setu banner with project logo and EPICS context">
  <h1>सुरक्षा सेतु · Suraksha Setu</h1>
  <p><strong>Safety, civic services and informed community participation</strong><br>VIT Bhopal · DSN3099 Engineering Projects in Community Service (EPICS)</p>
  <p>
    <a href="https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6"><img alt="Release v1.0.0-beta.6" src="https://img.shields.io/badge/release-v1.0.0--beta.6-13795b"></a>
    <img alt="Web PWA and Android" src="https://img.shields.io/badge/platform-Web%20PWA%20%7C%20Android-175b79">
    <img alt="React 18 and Expo 58" src="https://img.shields.io/badge/React%2018%20%7C%20Expo%2058-003366">
    <img alt="API contract 1.1.0-expansion" src="https://img.shields.io/badge/contract-1.1.0--expansion-175b79">
    <a href="https://github.com/Ritik0712-ai/suraksha_setu/actions/runs/52906969587"><img alt="716 verified functional tests; see audit results" src="https://img.shields.io/badge/functional%20tests-716%20passed-13795b"></a>
  </p>
  <p><a href="https://suraksha-setu-zeta.vercel.app"><strong>Open website</strong></a> · <a href="https://github.com/Ritik0712-ai/suraksha_setu/releases/download/v1.0.0-beta.6/suraksha-setu-v1.0.0-beta.6-android-signed.apk"><strong>Download Android APK</strong></a> · <a href="https://github.com/Ritik0712-ai/suraksha_setu/releases/tag/v1.0.0-beta.6">Release notes & checksum</a> · <a href="https://suraksha-setu-api-jrcl.onrender.com/api/v1/health">API health</a></p>
</div>

Suraksha Setu is a bilingual Hindi/English platform for rural citizens, local authorities and administrators. Its documented pilot is Mahodiya, Sehore district, Madhya Pradesh. The project brings civic complaint tracking, safety assistance, scheme guidance, community resources and engineering monitoring into a shared web and native Android experience.

Suraksha Setu is an independent student project and is unaffiliated with government agencies. Emergency workflows complement existing helplines and human responders. Village data, routing and directory entries depend on field verification.

## Contents

- [Problem and approach](#problem-and-approach)
- [Product capabilities](#product-capabilities)
- [Visual tour](#visual-tour)
- [Architecture](#architecture)
- [Multidisciplinary engineering](#multidisciplinary-engineering)
- [Technology and repository](#technology-and-repository)
- [Getting started](#getting-started)
- [Release, verification and roadmap](#release-verification-and-roadmap)
- [Documentation](#documentation)

## Problem and approach

Rural residents need understandable channels for reporting road damage, waste collection, streetlights, water supply and other issues, following up on their resolution, discovering verified services, and communicating with trusted contacts and local officials. Language barriers, fragmented reporting and intermittently available networks can make these tasks difficult.

Suraksha Setu connects residents with a common complaint record, role-scoped authority dashboard, status timeline and notifications. Hindi/English interfaces, accessible text sizes and supported offline experiences reduce friction. Safety tools provide SOS, helpline and user-controlled communication options; administrators and authorities can review issues, evidence and engineering observations.

## Product capabilities

| Module                          | Beta.6 capabilities and status                                                                                                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Civic complaints                | Photo or text report, manual selection of seven categories, jurisdiction routing, priority/duplicate hints, tracking, evidence, staff notes, resolution and reopening. Automatic CNN classification deferred.                        |
| Water and infrastructure        | Water supply and waterlogging categories in the same reporting and resolution workflow. Aerial and remote-sensing engineering tools support authorized review.                                                                       |
| Safety and emergency            | SOS countdown/cancellation, uncertainty-aware location, limited tracking links, staff acknowledgment and closure, fake-call/practice options, emergency contacts and user-initiated call/SMS intents.                                |
| Community resources             | Verified scheme catalogue, eligibility and saved schemes, emergency directory, blood donor search and consent-based contact access.                                                                                                  |
| Sahayak                         | Gemini-backed bilingual assistant, grounded published scheme guidance, emergency interception and printable letter drafting. Provider availability depends on network and free-tier capacity.                                        |
| Citizen Cyber Centre            | Link/message/QR analysis, observable risk indicators, fraud-awareness guidance and reporting resources. QR decoding does not automatically navigate.                                                                                 |
| Staff dashboards                | Complaint queue and assignment, scoped authority portal, analytics, live SOS status, scheme and user administration.                                                                                                                 |
| Security Operations             | Redacted event grouping, incident review and audit-integrity verification. Staff MFA enrollment and recovery available; mandatory enforcement awaits staff onboarding.                                                               |
| Aerial and satellite monitoring | Survey geometry, GSD, coverage waypoints, route/time and wind assumptions, exports and attributed aligned sample/authorized reflectance analysis. Engineering simulation, with human review.                                         |
| Evidence and privacy            | Scoped access, original/stored photo hashes, Cloudinary transformation and retrieval verification, versioned protection for selected fields and append-only audit chain. Hashes attest to bytes rather than real-world authenticity. |
| Native Android and web          | Shared identity, API, records, bilingual navigation, notifications and synchronized complaint status. Android supports native device sessions, secure storage, camera and offline-aware workflows.                                   |

## Visual tour

Screenshots are captured from the running beta.6 web source in an isolated synthetic environment. They illustrate the application without exposing production user data.

<table>
  <tr><td width="50%"><img src="docs/assets/screenshots/web/landing.png" alt="English citizen landing page"><br>Citizen home</td><td width="50%"><img src="docs/assets/screenshots/web/manual-categories.png" alt="Seven manual complaint categories and AI availability notice"><br>Complaint reporting</td></tr>
  <tr><td><img src="docs/assets/screenshots/web/security-operations.png" alt="Synthetic security operations dashboard"><br>Security Operations</td><td><img src="docs/assets/screenshots/web/aerial-monitoring.png" alt="Aerial survey planning interface"><br>Aerial monitoring</td></tr>
</table>

### Native Android on Galaxy S25

<table>
  <tr>
    <td width="25%"><img src="docs/assets/screenshots/android/citizen-home.png" alt="Native citizen home with synthetic account"><br>Citizen home</td>
    <td width="25%"><img src="docs/assets/screenshots/android/manual-categories.png" alt="Native manual water-supply category selection"><br>Manual complaints</td>
    <td width="25%"><img src="docs/assets/screenshots/android/cyber-centre.png" alt="Native Cyber Centre"><br>Cyber Centre</td>
    <td width="25%"><img src="docs/assets/screenshots/android/staff-dashboard.png" alt="Native staff dashboard with synthetic counts"><br>Staff portal</td>
  </tr>
</table>

Captured on a physical Galaxy S25 from a separate beta.6-source demonstration build using isolated synthetic data. The production APK installed on the phone matched the published checksum.

[Full web and Android screenshot gallery and acceptance evidence](docs/visual-tour.md)

## Architecture

```mermaid
flowchart LR
    W["Web PWA · Vercel"] -->|HTTPS / Socket.IO| API["Express API · Render"]
    M["Native Android"] -->|HTTPS / Socket.IO| API
    API --> DB[("MongoDB Atlas")]
    API --> CL["Cloudinary evidence"]
    API --> AI["Django AI · Render"]
    AI -->|Read-only scheme grounding| DB
    AI --> GEM["Gemini"]
    DB --> B["Encrypted backups"]
```

Both clients use a single identity and shared backend. Role and jurisdiction checks live in the API. Android uses rotating native refresh credentials in OS-backed storage and the web uses rotated HTTP-only refresh cookies; neither client directly accesses the AI internal routes or database. See [architecture diagrams](docs/architecture.md) and [OpenAPI contract](docs/api-contract.openapi.yaml).

## Multidisciplinary engineering

The six-member EPICS team consists of two CS Core students, three CS Cybersecurity students and one Aerospace Engineering student. The approved work packages identify discipline-level engineering contributions.

| Discipline                | Work packages and implemented engineering                                                                                                                              |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CS Core (2)               | Shared web/API/Android architecture, native sessions, offline idempotency, routing, duplicate and priority algorithms, Sahayak and classifier training pipeline.       |
| CS Cybersecurity (3)      | Safe cyber analysis and education; security event detection and incident review; encrypted selected fields, MFA, evidence provenance, access controls and audit chain. |
| Aerospace Engineering (1) | Metric survey geometry, camera footprint/GSD, overlap, route and endurance assumptions, wind sensitivity, satellite sample analysis and GNSS uncertainty.              |

[Approved multidisciplinary specification](docs/07_Multidisciplinary_Expansion.md) · [Feature tracker](docs/feature-status.md)

## Technology and repository

| Layer            | Implementation                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------- |
| Web              | React 18, Vite 7, MUI 5, React Router 7, TanStack Query 5, Zustand, i18next, Leaflet, Workbox/PWA |
| API              | Node.js, Express 4, Mongoose 9, Zod 4, Socket.IO 4                                                |
| Android          | Expo SDK 58, React Native 0.88, React 19, TypeScript, Expo Router, SecureStore                    |
| AI               | Python, Django 5.2, Django REST Framework 3.18, Google Gemini, LiteRT/TFLite pipeline             |
| Data and hosting | MongoDB Atlas, Cloudinary, Render, Vercel, GitHub Actions                                         |

```text
apps/
  web/       Responsive bilingual PWA and staff portal
  api/       API, authentication, models, migrations, seeds and tests
  ai/        Internal classifier pipeline and Sahayak service
  mobile/    Native Android client, separate dependency lockfile and docs
shared/      Shared enums and reference constants
ml/          Dataset qualification and model training pipeline
docs/        Requirements, API contract, architecture, release evidence and visuals
e2e/         Isolated browser and integration harness
scripts/     Encrypted backup tooling and recovery checks
.github/     CI, scheduled health monitor and backup workflows
render.yaml  Hosting blueprint
```

## Getting started

For local development, use an isolated MongoDB replica set or dedicated development Atlas database, Node.js 22.12+ (or 24), npm and Python 3.11. Use the environment templates and test accounts. Android requires JDK 21 and the Android SDK.

```bash
git clone https://github.com/Ritik0712-ai/suraksha_setu.git
cd suraksha_setu
npm ci
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/ai/.env.example apps/ai/.env

npm run dev:api
# In another terminal
npm run dev:web
```

[Full developer setup, environment and test commands](docs/developer-guide.md) · [Android installation and development](apps/mobile/README.md)

## Release, verification and roadmap

Beta.6 is published as a signed standalone Android APK (version code 10006, 61.49 MB). The release target is `4462b72`; production verification and final synchronization are recorded in `b1f4f9a`. The approved release preserves manual complaint category selection and disables automatic CNN classification.

| Release gate        | Verified outcome                                                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Functional CI       | 716 passed (158 web, 408 API, 72 AI, 53 Android, 25 browser); isolated migration and recovery checks passed                                                                                          |
| Mobile acceptance   | Physical Galaxy S25 citizen/staff MFA, signed upgrade, photo evidence and cross-client status verified                                                                                               |
| Production services | Website, API, genuine Gemini inference, Cloudinary and enabled expansion modules verified                                                                                                            |
| Data protection     | Scoped database identities, restricted network, encrypted backup/restore and audit checkpoint verified                                                                                               |
| Dependency audits   | Production npm and Android audit zero findings at release recheck; Pillow scanner still reported CVE-2026-137940 despite verified pinned upstream fix; four root development-only advisories tracked |

[CI evidence](https://github.com/Ritik0712-ai/suraksha_setu/actions/runs/52906969587) · [Production cutover and rollback](docs/production-cutover/outcome.md) · [Security review](docs/security-review.md)

Upcoming milestones are genuine licensed CNN data acquisition, held-out evaluation and TFLite qualification; onboarding existing staff for mandatory MFA; replacing the verified Pillow source patch with an official fixed release when available; compatible fixes for the tracked development dependency advisories; continued field validation of emergency and scheme information. No CNN accuracy or real-flight result has been claimed.

## Documentation

| Reference                                                                                                                                                       | Purpose                                       |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| [Product requirements](docs/01_PRD.md) · [Technical requirements](docs/02_Technical_Requirements.md)                                                            | Original project scope and design rationale   |
| [App flow](docs/03_App_Flow.md) · [UI design brief](docs/04_UI_UX_Design_Brief.md) · [Data schema](docs/05_Backend_Schema.md)                                   | Workflow, interface and data design           |
| [Implementation plan](docs/06_Implementation_Plan.md) · [Expansion](docs/07_Multidisciplinary_Expansion.md)                                                     | Milestones and multidisciplinary scope        |
| [Architecture guide](docs/architecture.md) · [Developer guide](docs/developer-guide.md) · [Visual tour](docs/visual-tour.md)                                    | Current implementation and onboarding         |
| [API contract](docs/api-contract.openapi.yaml) · [Android integration](docs/mobile-integration.md) · [Android release notes](apps/mobile/docs/RELEASE_NOTES.md) | Shared web/mobile compatibility               |
| [Operations runbook](docs/runbook.md) · [Feature tracker](docs/feature-status.md) · [Test plan](docs/test-plan.md)                                              | Deployment, acceptance and maintenance        |
| [Release outcome](docs/production-cutover/outcome.md) · [Security review](docs/security-review.md)                                                              | Verified release evidence and remaining risks |

[Shared engineering handoff for Codex and AntiGravity](docs/shared-context.md).

Developed for EPICS at VIT Bhopal. The project acknowledges the community stakeholders, academic guidance and open-source technologies that support its implementation.
