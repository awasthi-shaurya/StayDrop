# Service Level Objectives

- **Scheduled Monitoring Cadence**: Product surfaces and UI disclosures specify up to **four scheduled checks per day** (`Asia/Kolkata` schedule display).
- **Frontend Performance Baseline (Prompt 18 Build)**: `next build` reports `103 kB` shared first-load JS (`/` at `225 kB`, `/searches/[searchId]` at `231 kB`, `/dashboard` at `316 kB`).
- **Live Latency & Worker SLOs**: Lighthouse runtime performance checks, API latency benchmarks (`tests/performance/*.test.ts`), and worker throughput SLOs remain **Not testable** until backend `/api/v1` endpoints, worker queues, and Lighthouse/Playwright dependencies are implemented.
