<div align="center">

<img src="public/arete-192.png" alt="ARETE app icon" width="84">

# ARETE

**A personal health and training dashboard**

Sleep · Recovery · Activity · Wellbeing · Training


</div>

ARETE brings wearable-style metrics and daily check-ins into a single dashboard. It was designed around a practical question: **which habits are associated with better sleep, energy, recovery, and training?** The interface emphasizes longitudinal trends rather than interpreting any single day's reading in isolation.

This repository is a standalone, AI-assisted portfolio adaptation of the private ARETE application. It uses entirely fictional records and does not contain personal health data, account credentials, production URLs, or live Fitbit connections.

The screenshots below show the original application in its fictional sample-data mode; the standalone demo uses its own synthetic dataset.

![ARETE dashboard displaying fictional sample readings](docs/sample-overview.png)

## Features

- **Daily snapshot:** sleep, resting heart rate, HRV, calorie burn, steps, weight, and energy, with comparisons to a rolling 30-day baseline.
- **Health panels:** interactive trend charts, sleep-stage timelines, hourly heart rate, bodyweight trends, and training summaries.
- **Correlation explorer:** select two metrics and compare same-day or lagged outcomes; review Pearson's correlation and paired-day counts.
- **Automatic discoveries:** surface associations that satisfy minimum sample and effect-size thresholds.
- **Daily check-in:** edit mood, energy, habits, workouts, manual readings, and notes; changes are saved locally in your browser.
- **Simulated wearable import:** load 7, 30, or 90 days of fictional Fitbit-style data without an account.
- **CSV export**, historical date navigation, and customizable panel order.

![ARETE correlation explorer using fictional readings](docs/sample-correlations.png)

## Run locally

Requires **Node.js 22.13 or later** and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. The app starts with 95 days of deterministic synthetic readings, so no setup or credentials are necessary.

```bash
npm test        # Analytics regression tests
npm run build   # Production bundle in dist/
npm run preview # Preview the production bundle
```

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/App.jsx` | Dashboard, chart rendering, navigation, check-ins and correlation explorer |
| `src/model.js` | Metric normalization, rolling baselines, Pearson correlation, recovery scoring and calorie forecasts |
| `src/SleepTimeline.jsx` | Interactive sleep-stage timeline |
| `src/TrainingPanel.jsx` | Training/rest calendar and workout summaries |
| `src/demoData.js` | Deterministic generator for illustrative wearable and manual records |
| `src/demoStore.js` | Isolated browser-local storage for the demo |
| `tests/model.test.js` | Regression tests for analytics and synthetic data consistency |

**Data flow:** synthetic records → normalized metrics → derived analytics → React dashboard. The demo runs entirely client-side.

### Design decisions

- The sleep date is the wake-up date, allowing coffee consumption on the prior day to be compared to the coming night's sleep.
- Recorded and manually entered workout calories are combined without double-counting a workout after a wearable sync.
- Projected energy expenditure is a display-only estimate based on completed days; predictions are not stored as observations.
- Missing readings remain missing, and correlation requires matched dates instead of assuming missing values are zero.
- Recovery is an exploratory personal-baseline score, not a medical or Fitbit score.

### Tests

The suite covers late-sync calorie deduplication, partial calorie readings, forecast baselines, date alignment, correlation edge cases, missing-value chart geometry, workout classification and synthetic sleep-stage consistency.

## Privacy and scope

The private production application uses authenticated Google Health/Fitbit integration and a server-backed journal. Those production-specific components, credentials, identity configuration, live records, and sharing endpoints are intentionally excluded from this repository. The demo does not make external API calls. Its synthetic records and any check-ins you enter are stored only on the current browser; **do not enter sensitive health information into a public deployment**.

ARETE highlights associations, not causation, diagnosis or medical recommendations.

## Project status

The standalone demo is a working, reproducible representation of the private dashboard's client-side experience. Possible future portfolio extensions include CSV import, additional regression tests, and a configurable synthetic-data generator.

---

*An AI-assisted personal project. Memento mori.*
