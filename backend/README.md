# Backend

## Bulk partner exports

Bulk partner exports are bounded and resumable. Each response returns at most `limit` records (default `100`, maximum `1000`) plus a `nextCursor` when more records remain.

### Ordering

Records are ordered deterministically by `(createdAt ASC, id ASC)` so that pages are stable across retries and concurrent writes. Clients must not re-sort or rely on any other ordering.

### Resume tokens

`nextCursor` is an opaque, signed token. Clients must treat it as opaque and pass it back verbatim as the `cursor` query parameter on the next request.

A cursor encodes and is bound to:

- the partner/account scope it was issued for,
- the export type,
- the active filter set,
- the last returned record position,
- an expiry timestamp.

Cursors are signed with the server's cursor signing key and expire after a bounded window (default 24 hours).

### Input constraints

- `limit`: integer, `1..1000`; values outside this range are rejected with `400`.
- `cursor`: optional; must be a valid, unexpired token issued for the same partner/account, export type, and filters.

### Authorization and consent

Export requests require an authenticated partner session with export consent granted for the requested export type. Cursors never widen access: a token issued for one partner/account cannot be replayed by another.

### Failure behavior

Invalid, tampered, expired, or cross-account/cross-filter cursors are rejected with `400` (or `403` for cross-account attempts) and return no records. Rejections are side-effect free: no partial export state is persisted and no financial amounts are emitted. Financial amounts in export payloads remain exact integer minor units.

### Compatibility and migration

Cursor tokens are opaque and versioned internally; the wire format is not a public contract. Existing clients that ignore `nextCursor` continue to receive the first bounded page. No stored schema changes are required; cursors are stateless and derived from the signing key and request scope.

### Validation

Automated coverage exercises the successful paginated path, limit boundaries, tampered/expired/cross-account cursors, retry/idempotency of repeated cursor use, and dependency failures during export assembly.

## Webhook consumer conformance kit

Partners can certify their webhook consumer against a self-contained, executable kit that never sends real financial events. The kit ships signed sample events, replay cases, retry scenarios, key-rotation overlap windows, and the expected acknowledgement for each case.

### Supported states

Each sample event carries an explicit delivery state the consumer must handle:

- `delivered`: first delivery; consumer must verify the signature and acknowledge with `2xx`.
- `replayed`: redelivery of an already-processed event id; consumer must acknowledge idempotently without re-applying side effects.
- `retry`: a delivery that previously failed; consumer must acknowledge once it succeeds and must not double-apply.
- `stale`: an event older than the consumer's accepted window; consumer must reject without partial financial side effects.

### Input constraints

- Sample events are signed with the kit's test signing key and include a `kid` header identifying the key.
- Event payloads use exact integer minor units for all financial amounts; consumers must not coerce to floating point.
- Replay and retry cases reuse the original event `id`; consumers must deduplicate on `id`.
- Key-rotation overlap cases include events signed with both the previous and current key so consumers can verify during the overlap window.

### Authorization and consent

Certification runs against the kit's sandbox endpoint only. Consumers must authenticate to the sandbox with a test credential and must never forward kit events to production endpoints. No real financial events, accounts, or consent records are created.

### Failure behavior

Invalid signatures, unknown `kid` values outside the overlap window, stale events, and duplicate deliveries must be rejected or acknowledged idempotently as specified per case, with no partial financial side effects. A consumer that applies a replayed or stale event fails certification.

### Expected acknowledgements

Each fixture declares the expected acknowledgement (`2xx` status and idempotency outcome). The kit reports a pass/fail per case so partners can reproduce certification locally before requesting production webhook access.

### Compatibility and migration

The kit is additive and versioned alongside the webhook contract. Existing consumers are unaffected until they opt into certification. No stored schema changes are required; fixtures are static and signed with test keys only.

### Validation

Automated coverage exercises the successful delivery path, replay/idempotency, retry behavior, key-rotation overlap, stale-event rejection, invalid-signature rejection, and dependency failures during consumer acknowledgement.
