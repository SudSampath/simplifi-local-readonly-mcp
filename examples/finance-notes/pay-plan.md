# Example pay plan

Synthetic amounts for testing. The planned deposit has not been confirmed.

```json
{
  "version": 1,
  "kind": "pay-plan",
  "currency": "USD",
  "asOf": "2025-03-12",
  "statement": {
    "payDate": "2025-03-14",
    "depositConfirmed": false,
    "salaryCents": 9000,
    "holidayCents": 0,
    "bonusCents": 1000,
    "grossCents": 10000,
    "employee401kCents": 500,
    "taxesCents": 1500,
    "netCents": 8000
  },
  "observed": [
    {"destination": "repairs", "label": "Repairs", "amountCents": 300,
     "cadence": "monthly", "first": "2025-01-03", "last": "2025-02-03", "count": 2}
  ],
  "proposal": {
    "status": "draft",
    "oneTime": [
      {"destination": "repairs", "label": "Repairs", "amountCents": 2000},
      {"destination": "reserve", "label": "Reserve", "amountCents": 6000}
    ],
    "perPaycheck": [
      {"destination": "reserve", "label": "Reserve", "amountCents": 250}
    ],
    "paychecksPerMonth": 2
  },
  "monthlyTargets": [
    {"destination": "repairs", "label": "Repairs", "amountCents": 400, "startMonth": "2025-04"}
  ],
  "fundPurposes": ["maintenance", "replacement"],
  "openQuestions": []
}
```
