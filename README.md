# The Copilot Monitor

> **v1.0.0** — Multi-account GitHub Copilot quota tracker with encrypted local storage.

A browser-based dashboard for monitoring GitHub Copilot quota usage across multiple accounts. Tokens are encrypted in-browser with AES-GCM-256 and never leave your device.

---

## Features

- **Multi-account dashboard** — Add and track multiple GitHub accounts simultaneously
- **Quota utilization** — Real-time view of premium interactions, completions, and chat usage
- **Fleet overview** — Aggregate summary across all accounts with burn rate analysis
- **Usage history** — Historical billing data per account per month
- **Projections** — Forecast quota exhaustion based on current usage trend
- **Compare** — Side-by-side account comparison
- **Local encryption** — GitHub tokens encrypted with AES-GCM-256 via WebCrypto API, stored in IndexedDB, never sent to any server
- **Master password gate** — All data unlocked on the client side only

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | React 19 + TypeScript + Vite |
| Styling | Tailwind CSS v4 |
| UI Primitives | Radix UI + shadcn-style components |
| Charts | Recharts |
| Data Fetching | TanStack Query v5 |
| State | Zustand v5 |
| Storage | IndexedDB (`idb`) |
| Crypto | WebCrypto API (AES-GCM-256) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- A GitHub Personal Access Token with `copilot` scope

### Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

### Build

```bash
npm run build
npm run preview
```

---

## Usage

1. **First launch** — Set a master password (min. 4 characters). This is used to derive the encryption key for your tokens.
2. **Add account** — Click **Add Account**, enter a label and your GitHub token.
3. **View dashboard** — Quota status per account is fetched and displayed automatically.
4. Navigate between **History**, **Fleet**, **Projections**, and **Compare** pages from the top nav.

> **Note:** The master password is never stored. If you clear browser storage or forget the password, you will need to re-add your accounts.

---

## Security

- Tokens are encrypted with **AES-GCM-256** using a key derived from your master password via WebCrypto.
- Encrypted tokens are stored in **IndexedDB** (local to your browser).
- All GitHub API calls are made directly from your browser — no backend server is involved.
- The `/proxy/github` route in `github.ts` should be pointed to a local reverse proxy (e.g. Vite dev proxy or nginx) to avoid CORS issues with Copilot internal endpoints.

---

## Project Structure

```
src/
├── components/
│   ├── ui/               # Base UI primitives (button, dialog, input, label)
│   ├── AccountCard.tsx
│   ├── AddAccountDialog.tsx
│   ├── BurnRatePanel.tsx
│   ├── ComparePage.tsx
│   ├── Dashboard.tsx
│   ├── FleetPage.tsx
│   ├── FleetSummaryPanel.tsx
│   ├── HistoryPage.tsx
│   ├── MasterPasswordGate.tsx
│   ├── ModelUsagePanel.tsx
│   └── ProjectionsPage.tsx
├── hooks/
│   ├── useCopilotQuota.ts
│   ├── useFleetSummary.ts
│   ├── useHistory.ts
│   ├── useMeteredUsage.ts
│   └── useProjections.ts
├── lib/
│   ├── crypto.ts         # AES-GCM encrypt/decrypt
│   ├── db.ts             # IndexedDB schema
│   ├── github.ts         # GitHub API client
│   └── utils.ts
├── store/
│   └── accounts.ts       # Zustand store
└── types/
    └── index.ts
```

---

## Changelog

### v1.0.0
- Initial release
- Multi-account quota dashboard
- Fleet monitoring with burn rate and model usage panels
- Historical usage view (monthly)
- Quota projections and account comparison pages
- AES-GCM-256 local token encryption
- Newspaper-style UI design

---

## License

Private. All rights reserved.
