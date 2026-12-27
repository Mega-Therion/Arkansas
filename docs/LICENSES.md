# Third-Party & Content License Inventory

> **Inventory only.** This file documents existing repository grants and third-party data/package licenses without modifying any license label in [`LICENSE`](../LICENSE).

## Repository Grants (see `LICENSE`)

| Path | License / Status | Notes |
|---|---|---|
| `civic/` | Creative Commons Attribution 4.0 International (CC BY 4.0) | Legislative pre-filing drafts and civic dockets |
| `commercial/` | All rights reserved | Commercial plans and technical specifications |
| `docs/assets/hero-*.svg` | Repository grant | Original geometric SVG hero plates (`SEAL_APPROVED=false` placeholder, zero external assets) |

## Live Data & Map Tiles (`water-console/`)

| Source | License / Terms | Attribution |
|---|---|---|
| USGS Water Services (NWIS Instantaneous Values, parameter `00060`) | U.S. Government work (public domain in the United States; provisional readings labeled `P` until USGS marks approved) | In-app footer, station detail links to `waterdata.usgs.gov` |
| OpenStreetMap standard tiles (`tile.openstreetmap.org`) | Open Database License (ODbL 1.0); cartography CC BY-SA 2.0 | Loaded on demand only; in-app attribution `© OpenStreetMap contributors` |

## Runtime Software Dependencies

### `water-console/`
| Package | License |
|---|---|
| `react`, `react-dom` | MIT |
| `leaflet` | BSD-2-Clause |

### `design-system/`
| Package | License |
|---|---|
| `react`, `react-dom`, `lucide-react`, `tailwindcss`, `vite` | MIT |

## Fonts & External CDNs

- **Zero external font CDNs**: `water-console/` uses system serif and monospace stacks with zero requests to Google Fonts or third-party font CDNs.
- **Zero paid APIs**: All live data feeds and map tiles are free/open public endpoints.
