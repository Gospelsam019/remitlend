# Backend

## Sandbox fixtures (deterministic API integration tests)

Synthetic fixtures live under `backend/fixtures/sandbox/` and are intended for local and CI integration tests only. They contain **no production data** and load **without external services** (no network, chain, or third-party calls).

### Fixture files

| File | Contents |
| --- | --- |
| `identities.json` | Synthetic identities (stable `id`, `externalRef`, KYC/consent flags) |
| `loans.json` | Loan states with exact integer minor-unit amounts |
| `remittances.json` | Remittance evidence records linked to loans |
| `events.json` | Domain events with stable `eventId` and monotonic `sequence` |

### Stable IDs

All fixture records use fixed, human-readable IDs (e.g. `idn_sandbox_001`, `loan_sandbox_001`, `rem_sandbox_001`, `evt_sandbox_001`). IDs are stable across runs so tests can assert on them and re-load fixtures idempotently.

### Supported states

- **Identity**: `pending`, `verified`, `rejected`
- **Loan**: `draft`, `submitted`, `approved`, `disbursed`, `repaying`, `repaid`, `defaulted`
- **Remittance**: `pending`, `confirmed`, `failed`
- **Event**: `identity.verified`, `loan.submitted`, `loan.approved`, `loan.disbursed`, `remittance.confirmed`, `loan.repaid`

### Input constraints

- Financial amounts are **exact integers in minor units** (e.g. cents); no floats or strings.
- `currency` is an ISO-4217 code; amounts must be non-negative.
- Every remittance references an existing loan; every event references an existing aggregate.
- `sequence` values are unique and strictly increasing per aggregate.
- Fixture records must carry `synthetic: true`; any record without it is rejected.

### Authorization / consent

- Fixture loading is gated behind an explicit sandbox flag (e.g. `SANDBOX_FIXTURES=1`) and is **disabled in production**.
- Identities include explicit `consent` records; actions requiring consent (e.g. disbursement) fail if consent is absent.

### Failure behavior

- Loading is **all-or-nothing**: validation runs before any write. Invalid, stale (mismatched `sequence`/version), or non-synthetic records cause the entire load to be rejected with **no partial financial side effects**.
- Re-loading the same fixture set is idempotent: existing records with matching IDs and versions are skipped; conflicting versions are rejected.
- Missing dependencies (e.g. referenced loan not present) fail fast with a descriptive error.

### Source-of-truth semantics

Fixtures mirror the authoritative domain model; the database remains the source of truth at runtime. Fixtures are seed inputs only and never override live state.

### Compatibility / migration

Fixture schemas are versioned (`schemaVersion`). Adding fields is backward-compatible; renaming or removing fields requires a `schemaVersion` bump and a migration note here.

### Validation evidence

Run the sandbox fixture loader against `backend/fixtures/sandbox/` in CI to confirm: successful load, idempotent re-load, rejection of non-synthetic/invalid records, and no external service calls.
