# Cost & Crime Atlas

Live: **https://levison.github.io/cost-crime-atlas/**

Interactive choropleth map of **cost of living**, **vacation cost**, **violent crime per capita**, **state violence**, and a **3-factor composite** of cost of living, violent crime, and PTS.

- **World view:** countries colored by the selected metric. The composite is an equal-weight 0–100 score; higher means cheaper, safer, and lower state violence
- **Explore with the pointer:** hover a place for cost, vacation cost, crime, and state violence; the last place stays in the panel; click to pin sources
- **Search:** type a country, state, or province (`/` focuses search)
- **Province drill-down:** United States, Canada, Australia, Mexico, Brazil
- **Filters:** cap maximum cost and maximum crime; unmatched places stay on the map, dimmed

## Data

| Layer | Cost | Crime |
| --- | --- | --- |
| Countries | Numbeo Cost of Living Index, 2025 mid-year (NYC = 100); vacation cost from rent + restaurant indices | UNODC intentional homicide rate via Our World in Data |
| US states | MERIC-style state COL scaled to Numbeo US | FBI UCR 2023 violent crime rate |
| Canadian provinces | Scaled from Numbeo Canada | Statistics Canada violent crime rate (2025) |
| Australia / Mexico / Brazil | Scaled national COL with regional differentials | Recorded violent crime or homicide rates (see region panel) |

Country **state violence** is the [Political Terror Scale](https://www.politicalterrorscale.org/) (1–5), coded from Amnesty International, Human Rights Watch, and U.S. State Department reports. The latest available score is used, preferring Amnesty, then Human Rights Watch, then the State Department. Province views reuse the country score. PTS is CC BY-NC 4.0; cite Gibney, Haschke, Arnon, Pisanò, Barrett, Park, and Barnes.

Recorded crime misses violence that never enters a police blotter. These sources were considered:

| Source | Measures | Why not the main layer |
| --- | --- | --- |
| Political Terror Scale | State killings, torture, disappearances, political imprisonment | **Used.** Annual academic scores of bodily harm, light to keep current. |
| Travel advisories | Visitor risks: crime, terrorism, unrest, kidnapping, detention | Closer to visitor harm, but ratings change often and mix diplomacy. |
| UCDP | War deaths and organized attacks on civilians | Useful as a war flag. The 25-death cutoff misses most other harm. |
| V-Dem physical violence | Political killings and torture by the state | Narrower than PTS. A visitor is rarely the intended target. |
| Freedom House | Political rights and civil liberties | Too broad. A country can be unfree while a visitor is physically fine. |
| CPJ | Journalists killed or imprisoned | Best journalist count, too sparse for a country choropleth. |

Boundaries: [Natural Earth](https://www.naturalearthdata.com/) (public domain).

Rebuild derived files:

```bash
python3 scripts/build_data.py
python3 scripts/merge_pts.py
```

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
