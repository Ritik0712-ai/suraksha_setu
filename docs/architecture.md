# Architecture | beta.6

This guide describes the deployed release and its engineering boundaries. The diagrams are editable Mermaid source rendered by GitHub. For detailed fields, permissions and invariants see the [backend schema](05_Backend_Schema.md), [API contract](api-contract.openapi.yaml), [source](../apps) and [cutover evidence](production-cutover/outcome.md).

## 1. System architecture

```mermaid
flowchart LR
    C["Citizen / staff"] --> W["Web PWA"]
    C --> M["Native Android"]
    W --> A["Express API"]
    M --> A
    A --> D[("MongoDB")]
    A --> F["Cloudinary"]
    A --> I["Internal Django AI"]
    A --> E["Configured mail relay"]
    I --> G["Gemini"]
    I -->|Read schemes| D
```

## 2. Shared web and Android backend

```mermaid
flowchart LR
    W["React web"] -->|JWT in memory| API["HTTP /api/v1"]
    M["Expo / React Native"] -->|JWT in memory| API
    W -->|HTTP-only cookie rotation| AUTH["Auth service"]
    M -->|SecureStore opaque refresh rotation| AUTH
    AUTH --> U[("Users and session families")]
    API --> S["Role / jurisdiction scoped modules"]
    S --> D[("Shared complaint and notification records")]
    S --> IO["Socket.IO events"]
    IO --> W
    IO --> M
```

## 3. Production deployment

```mermaid
flowchart TB
    WEB["Vercel production domain"] -->|"API proxy"| API["Render API"]
    APK["GitHub Releases signed APK"] -->|"HTTPS"| API
    API -->|Scoped runtime identity| ATLAS[("Atlas production DB")]
    API -->|"Signed uploads"| CLOUD["Cloudinary"]
    API -->|Internal key| AI["Render AI"]
    AI -->|Read-only schemes| ATLAS
    AI --> GEM["Gemini"]
    GH["GitHub Actions"] -->|Temporary IP lease and read-only identity| ATLAS
```

Shared Render production egress is allowlisted. CI and backups use the documented scoped controls; no application client receives database or provider credentials. See [current production cutover](production-cutover/outcome.md).

## 4. API request and authentication lifecycle

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant DB
    Client->>API: Login with credentials and MFA when applicable
    API->>DB: Validate user, password, role, MFA
    API-->>Client: Access token + rotated refresh credential
    Client->>API: Authenticated request
    API->>API: Validate JWT, schema, role and scope
    API->>DB: Scoped operation
    DB-->>API: Result
    API-->>Client: Data or structured error
    Client->>API: Refresh on expiry
    API->>DB: Rotate session / detect reuse
    API-->>Client: New access and refresh credentials
```

## 5. Database relationships

```mermaid
erDiagram
    USER ||--o{ SESSION : owns
    USER ||--o{ COMPLAINT : submits
    USER ||--o{ UPLOAD : owns
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ SOS_ALERT : initiates
    USER ||--o{ CHAT_SESSION : owns
    CHAT_SESSION ||--o{ CHAT_MESSAGE : contains
    JURISDICTION ||--o{ COMPLAINT : routes
    DEPARTMENT ||--o{ COMPLAINT : handles
    COMPLAINT o|--o{ UPLOAD : associates
    USER ||--o{ AUDIT_LOG : acts
    AUDIT_LOG ||--o| INTEGRITY_ENTRY : links
    USER ||--o{ SAVED_SCHEME : saves
    SCHEME ||--o{ SAVED_SCHEME : references
```

Conceptual references only. Other collections include counters, blood donors, donor contact requests, emergency services, feedback, password resets, security incidents, cyber feedback, surveys and usage events. MongoDB embeds selected timelines, contact and role information. Use model definitions in [apps/api/src/models](../apps/api/src/models/) when making schema changes.

## 6. Complaint lifecycle

```mermaid
flowchart TD
    Draft["Report photo or text"] --> Manual["Choose one of seven categories"]
    Manual --> Location["Optional location / village routing"]
    Location --> Submit["Submit with client request ID"]
    Submit --> Submitted["Submitted"]
    Submitted --> Verified["Verified"]
    Verified --> Assigned["Assigned"]
    Assigned --> Progress["In progress"]
    Progress --> Resolved["Resolved"]
    Submitted --> Rejected["Rejected with reason"]
    Progress --> Rejected
    Resolved --> Reopen["Eligible citizen reopening"]
    Reopen --> Assigned
    Submit --> Status["Timeline and notifications"]
    Progress --> Status
    Resolved --> Status
    Rejected --> Status
```

Actual state transitions are server-authorized; consult the contract and constants for permitted status values and transitions. Automatic CNN suggestion is disabled for beta.6.

## 7. Cybersecurity and Security Operations

```mermaid
flowchart LR
    Input["Typed URL / message / decoded QR"] --> Rules["Bounded heuristic analysis"]
    Rules --> Result["Risk indicators and safety guidance"]
    Auth["Auth, policy and scope events"] --> Redact["Redact and group"]
    Redact --> Incident["Security incident records"]
    Incident --> Staff["Admin-only SOC review"]
    Staff --> Audit["Audit log and integrity chain"]
    Audit --> Verify["Checkpoint verification"]
```

No arbitrary suspect URL fetch or automatic reporting occurs. Incident signals are explanatory and do not block an SOS solely on risk scores.

## 8. Aerial and satellite monitoring

```mermaid
flowchart TD
    AOI["Authorized area / sample polygon"] --> Geometry["Local metric geometry"]
    Camera["Altitude, sensor, overlap and wind assumptions"] --> Geometry
    Geometry --> Plan["Footprint, GSD, lines and waypoints"]
    Plan --> Estimate["Route, time, endurance and reserve estimates"]
    Estimate --> Export["Map and GeoJSON / CSV"]
    Samples["Aligned attributed reflectance samples"] --> Quality["Quality / cloud checks"]
    Quality --> Indices["Vegetation / water index comparison"]
    Export --> Review["Staff engineering review"]
    Indices --> Review
```

The implemented workflow is engineering analysis and simulation. It neither executes flights nor independently verifies real-time environmental or terrain conditions.

## 9. AI and Sahayak

```mermaid
flowchart LR
    UI["Web / mobile Sahayak"] --> API["API chat and safety precheck"]
    API -->|Emergency phrase detected| Help["Safety guidance"]
    API -->|Allowed chat| AI["Internal Django service"]
    AI --> Ground["Grounding from published schemes"]
    Ground --> Gemini["Configured Gemini provider"]
    Gemini --> AI
    AI --> API
    API --> UI
    Data["Licensed labeled imagery"] --> Train["Future model training and held-out evaluation"]
    Train --> TFLite["Qualified TFLite model"]
    TFLite -. deferred .-> Classifier["Classifier service"]
```

## 10. Photo evidence and integrity

```mermaid
flowchart LR
    Capture["Camera or gallery"] --> API["Validate image and ownership"]
    API --> H1["Hash received bytes"]
    H1 --> Store["Cloudinary transformation"]
    Store --> H2["Hash stored delivery bytes"]
    H1 --> Rec["Upload record and complaint link"]
    H2 --> Rec
    Rec --> View["Authorized staff evidence retrieval"]
    View --> Verify["Compare stored bytes / digest"]
    Staff["Audited status changes"] --> Ledger["HMAC-linked audit ledger"]
    Ledger --> Check["Trusted external checkpoint"]
```

Evidence hashes validate recorded bytes; human review remains necessary for origin, scene truth and interpretation.

## 11. CI/CD

```mermaid
flowchart LR
    Branch["Reviewed feature branch"] --> GH["GitHub Actions"]
    GH --> Web["Web / API / browser checks"]
    GH --> AI["Python tests and raw audit"]
    GH --> Mob["Android tests and audits"]
    GH --> Data["Isolated role, migration and restore rehearsal"]
    Web --> Gate["Release gate"]
    AI --> Gate
    Mob --> Gate
    Data --> Gate
    Gate --> Main["Approved main"]
    Main --> Render["Render services"]
    Main --> Vercel["Vercel web"]
    Gate --> Signed["Verified signed APK"]
    Signed --> Release["GitHub Release"]
```

The version scanner remains active even when the owner-approved Pillow exception is documented. See [release verification](production-cutover/outcome.md).

## 12. Encrypted backup and recovery

```mermaid
flowchart TD
    Schedule["Scheduled GitHub Actions / cutover"] --> Lease["Time-limited runner IP lease"]
    Lease --> Dump["Read-only MongoDB logical dump"]
    Dump --> Encrypt["Streaming GPG AES-256 encryption"]
    Encrypt --> Archive["Encrypted artifact and checksum"]
    Dump --> Cleanup["Remove own temporary access entry"]
    Archive --> Check["Verify checksum / authorized decrypt"]
    Check --> Restore["Network-isolated restore target"]
    Restore --> Compare["Compare collection, document and index counts"]
    Compare --> Runbook["Record evidence and follow rollback procedure"]
```

Follow the [operations runbook](runbook.md) and [production outcome](production-cutover/outcome.md). Production restoration requires a justified incident and explicit authorization.
