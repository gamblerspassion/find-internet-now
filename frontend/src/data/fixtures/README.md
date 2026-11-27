# Development fixtures

All fixture files live in `frontend/public/data/` and mirror the production data-layer layout
(`markets/{prefix}.json`, `lookup/`, `providers/`, `offers/`, `research/`, `geo/`).
Every file carries `"_fixture": true` and the UI shows a **Demo data** badge when it is set.

Provider names are real; every coverage %, speed, location count and finding is demonstration data.
No prices, promotions or coverage geometry are included.

| ZIP | Scenario |
|---|---|
| 45240 | Several competing wired providers |
| 10956 | One dominant wired provider |
| 59801 | Limited fiber with wireless alternatives |
| 75201 | Extensive reported speed information |
| 04945 | Limited source data (leading-zero prefix `049`) |
| 26201 | No active commercial offer |
| 45202 | In lookup index but missing from shard → "not in release" state |

Replace by pointing `REACT_APP_MARKET_DATA_BASE_URL` at the real release and deleting `public/data/`.
