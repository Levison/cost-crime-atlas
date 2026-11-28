# Cost & Crime Atlas

Live: **https://levison.github.io/cost-crime-atlas/**

Interactive choropleth map of **cost of living**, **vacation cost**, and **violent crime per capita**.

- **World view:** countries colored by the selected metric
- **Province drill-down:** United States, Canada, Australia, Mexico, Brazil
- **Filters:** cap maximum cost and maximum crime to find cheaper, safer places

## Data

| Layer | Cost | Crime |
| --- | --- | --- |
| Countries | Numbeo Cost of Living Index, 2025 mid-year (NYC = 100); vacation cost from rent + restaurant indices | UNODC intentional homicide rate via Our World in Data |
| US states | MERIC-style state COL scaled to Numbeo US | FBI UCR 2023 violent crime rate |
| Canadian provinces | Scaled from Numbeo Canada | Statistics Canada violent crime rate (2025) |
| Australia / Mexico / Brazil | Scaled national COL with regional differentials | Recorded violent crime or homicide rates (see region panel) |

Boundaries: [Natural Earth](https://www.naturalearthdata.com/) (public domain).

Rebuild derived files:

```bash
python3 scripts/build_data.py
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
