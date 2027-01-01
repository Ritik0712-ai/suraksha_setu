# Developer onboarding and technology reference

Use the integrated release source, preserve existing work and avoid connecting tests to production. The web/API npm workspaces share the root lockfile. Android is a standalone package with its own lockfile.

## Stack

| Layer | Current manifest / design |
| --- | --- |
| Web | React 18.3, Vite 7.3, MUI 5.18, React Router 7, TanStack Query 5, Zustand 5, i18next 26, Leaflet 1.9 and Workbox PWA |
| API | Node.js 22.12+ or 24, Express 4.22, Mongoose 9.13, MongoDB driver 7, Zod 4, bcrypt, JWT, Socket.IO 4.8, Helmet, rate limiting and Pino |
| Android | Expo SDK 58, React Native 0.88, React 19.3, TypeScript 6, Expo Router, SecureStore, camera/location/image manipulation, offline-aware networking |
| AI | Python 3.11 development target, Django 5.2, DRF 3.18, Gunicorn 23, Google GenAI 1.x, LiteRT, NumPy, PyMongo, Pillow 13.0.0 with reproducible upstream backport |
| Spatial | Leaflet/OpenStreetMap on web, native map component on mobile, server metric survey and sample reflectance calculations |
| Hosting/storage | Vercel, Render, MongoDB Atlas and Cloudinary |
| QA | Vitest, Testing Library, Supertest, MongoDB Memory Server, Pytest, Playwright / axe, Jest and Android physical-device verification |
| CI/operations | GitHub Actions, dependency audits, encrypted GPG backups and health checks |

Versions above describe the manifests; lockfiles and the [AI requirements](../apps/ai/requirements.txt) define resolution. The separation of AI from Express allows Python inference and provider tooling while the API retains access control. Shared enums live in [constants.json](../shared/constants.json).

## Local setup

Prerequisites: Git, Node 22.12+ or 24 with npm, Python 3.11, local MongoDB replica set or isolated development Atlas and Android SDK/JDK 21 when working on mobile. Ledger transactions require a replica set.

```bash
git clone https://github.com/Ritik0712-ai/suraksha_setu.git
cd suraksha_setu
npm ci
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
cp apps/ai/.env.example apps/ai/.env
```

Use only isolated test configuration. Set the dev MongoDB URI, independent local JWT/refresh secrets, a shared local API-to-AI internal key, and development-only test flags. See the [API template](../apps/api/.env.example), [web template](../apps/web/.env.example), [AI template](../apps/ai/.env.example) and [Android template](../apps/mobile/.env.example). Never commit credentials.

```bash
# API and web in separate terminals
npm run dev:api
npm run dev:web

# AI in a separate terminal
cd apps/ai
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
python scripts/install_pillow_backport.py
set -a
source .env
set +a
python manage.py runserver 8000
```

API health is at localhost:5000/api/v1/health and web at localhost:5173. The AI service is internal. For local Sahayak development choose a documented fixture provider and disclose that its responses are simulated. Keep `COMPLAINT_CLASSIFICATION_ENABLED=0` for manual beta-compatible demos.

### Database initialization (development only)

```bash
cd apps/api
npm run db:migrate
npm run db:indexes
npm run db:seed
cp seed/admins.example.json seed/admins.local.json
# Fill in isolated synthetic administrator values
npm run db:seed:admins
npm run db:seed:schemes
```

Schemes are drafts until verified. Seed emergency directory entries only from appropriately verified sources; field-confirmed data and consent govern any real pilot.

### Android

```bash
cd apps/mobile
npm ci
cp .env.example .env
npm run typecheck
npm test
npm run start
```

For emulator/API addressing, SDK setup, debug builds and signed installation see [Android README](../apps/mobile/README.md). Native refresh credentials belong in OS-backed secure storage. Use the shared [contract](mobile-integration.md).

## Targeted and milestone checks

```bash
npm run lint
npm run format:check
npm run i18n:check
npm test
npm run test:coverage -w apps/api
npm run build -w apps/web
npm audit --omit=dev
npm audit
npm run e2e

cd apps/ai
ruff check .
black --check .
pytest -q
pip-audit -r requirements.txt
```

Run mobile typecheck, Jest and both mobile audit commands from `apps/mobile`; do not run automated emergency or production mutation tests. See [browser setup](../e2e/README.md), [test plan](test-plan.md), [AI training pipeline](../ml/README.md) and [cutover evidence](production-cutover/outcome.md).

## Operations

The [runbook](runbook.md) and [verified release outcome](production-cutover/outcome.md) define production configuration, migration, recovery and rollback. Keep the active checks visible and do not publish APKs, change production settings or data without owner approval. The beta.6 source is tagged at `4462b72`; its production evidence is recorded at `b1f4f9a`. Documentation-only revisions may advance the repository without changing application behavior.
