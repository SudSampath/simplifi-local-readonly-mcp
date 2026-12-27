# Example cash flow

Synthetic data for a partial month. Review amounts are included in outflows.

```json
{
  "version": 1,
  "kind": "cash-flow",
  "currency": "USD",
  "asOf": "2025-03-12",
  "syncedAt": "2025-03-12T15:00:00.000Z",
  "latestTransaction": "2025-03-11",
  "months": [{
    "month": "2025-03",
    "complete": false,
    "inflowCents": 8000,
    "outflowCents": 3500,
    "netCents": 4500,
    "possibleTransferCents": 400,
    "uncategorizedCents": 100
  }]
}
```
