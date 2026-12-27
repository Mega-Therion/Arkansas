# Contributing to Arkansas

Please read [`AGENTS.md`](AGENTS.md) and [`README.md`](README.md) before opening a pull request.

## Guardrails

1. **Drafts, not filings:** Keep all legislative drafts, dockets, and commercial plans labeled accurately. Do not promote unverified or unfiled claims.
2. **Respect dual licensing:** Do not alter license labels in [`LICENSE`](LICENSE) or [`docs/LICENSES.md`](docs/LICENSES.md).
3. **Zero secrets & zero paid APIs:** Never commit credentials, tokens, or paid third-party services.
4. **Self-hosted CI only:** All GitHub Actions workflows in `.github/workflows/` must use `runs-on: [self-hosted, Linux, X64]`.
5. **Merge policy:** Squash-only pull requests against `main`.

## Local Checks

```bash
# Water Console (Vercel production target)
cd water-console && npm ci && npm test && npm run build

# Hero SVG verifier
python3 docs/assets/verify_hero.py

# Design System
cd design-system && npm ci && npm run build && npm run check:dist
```
