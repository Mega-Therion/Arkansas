> **Track:** `TRACK_VII` | **Author:** Ryan W. Yett (`Mega-Therion`) | **ORCID:** `0009-0001-1303-7190`
> **Epistemic Fencing:** `[P]` Proved · `[D]` Derived · `[E]` Empirical · `[O]` Open · `[X]` Falsified

# Arkansas

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/hero-light.svg">
  <img alt="Arkansas — The Arkansas Orchard: orchard canopy geometry over an Arkansas state-outline meridian lattice, civic drafts, energy infrastructure, and live USGS stream discharge." src="docs/assets/hero-light.svg" width="100%">
</picture>


> **Drafts, not filings.** The bills and dockets in this repository are pre-filing drafts. They are not enacted law and they are not a filed legislative docket. The commercial plan remains in this same tree. This change does not move it.


*The Arkansas Project — **The Arkansas Orchard: A Civic & Energy Infrastructure Blueprint***

**Principal architect:** R.W. Yett (Arkansas)
**Read first:** [`SYNTHESIS.md`](SYNTHESIS.md) shows how every initiative feeds the others as one closed loop, followed by an assessment. [`SOURCES.md`](SOURCES.md) indexes where every piece of this work lives (2026-10-07 sweep).
**Start here:** [`AUDIT_STATUTORY_RECONCILIATION_2026-10-03.md`](AUDIT_STATUTORY_RECONCILIATION_2026-10-03.md)
— the statutory audit of every civic bill and docket. Its citations were checked against primary
sources on 2026-10-03; its §6 says what is confirmed, what was corrected, and what is still unverified.
**Repository:** renamed from `arkansas-orchard` to `Arkansas` on 2026-10-03; old URLs redirect.
**Web:**  one  Vercel project,  `natural-state-arkansas`  (https://natural-state-arkansas.vercel.app).  It  builds  `water-console` from  the root `vercel.json`. `arkansas-orchard` was a second project on this same commit and the same page. It is not a second site.
**Status:** working repo — legislative pre-filing drafts for Arkansas's 2027 session; several pieces are marked draft below.
**None of the org/branch structures in this repo are canonical — RY confirmed 2026-09-11 they're
all old and likely due for a redo.** Where this repo picks one structure to organize files under
(e.g. the six branches below), that's an organizational choice for this repo, not a claim that
it's the settled version.

One integrated portfolio, two faces of one body: a commercial tree that funds itself, and a
civic fruit layer that hands the yield back to the people the tree grows among. Every branch is
tested against one governing philosophy — the **Diamond Foundation** — before it's allowed to
grow.

> Arkansas has the only public diamond mine in the world (Crater of Diamonds, Murfreesboro). The
> foundation isn't a borrowed metaphor — it's named after the thing the state is literally
> standing on. Not fragile. Not see-through. Perfect clarity, and you can inspect it from any
> side. *("Diamond Foundation" supersedes an earlier working name, "Glass Foundation" — renamed
> 2026, kept here for provenance since some source docs still use the old name.)*


## Quickstart & Architecture

| Surface | Path | Role | Verification |
|---|---|---|---|
| **Water Console (Vercel live)** | `water-console/` | React + Vite + TypeScript USGS `00060` stream-discharge console & civic draft reader | `cd water-console && npm ci && npm test && npm run build` |
| **Hero Plates** | `docs/assets/hero-{light,dark}.svg` | Zero-network light/dark Arkansas Orchard SVG hero (`<=12 KB`, `SEAL_APPROVED=false`) | `python3 docs/assets/verify_hero.py` |
| **Design System** | `design-system/` | Natural State Sovereign Design System reference showcase | `cd design-system && npm ci && npm run build && npm run check:dist` |
| **Civic Drafts (CC BY 4.0)** | `civic/` | Pre-filing legislative drafts & APSC docket analyses | Read-only markdown & PDFs |
| **Commercial Blueprint (All Rights Reserved)** | `commercial/`, `wholonomy/` | Infrastructure & governance specs | See [`LICENSE`](LICENSE) & [`docs/LICENSES.md`](docs/LICENSES.md) |

```bash
# Run the live Water Console locally (zero API keys required)
cd water-console && npm ci && npm run dev
```

## The tree

```
        ConservatoRY  — the test every branch has to pass
              |
   recoveRY refineRY deliveRY memoRY libraRY factoRY
              |
        ONE Natural Energy  — the trunk
              |
           foundRY  — the roots
              |
     civic fruit: ARMAWS, driver's-test access, AINSA, RENEW, the Entergy plan
```

The drawing is a map of this repository, not a claim that the org chart is settled. The note under the title still stands: none of these structures is canonical.

| Layer | What it is | Docs |
|---|---|---|
| 🌱 Roots — **foundRY** | Holding company, IP fortress, Gentle Authority governance | [`commercial/foundry-and-governance.md`](commercial/foundry-and-governance.md) |
| ⚡ Trunk — **ONE Natural Energy** | Fence-line nuclear/renewable baseload arbitrage funding clean AI compute | [`commercial/one-natural-energy.md`](commercial/one-natural-energy.md) |
| 🌿 Six branches | recoveRY, refineRY/ACRN, deliveRY, memoRY, libraRY, factoRY | [`commercial/the-six-branches.md`](commercial/the-six-branches.md) |
| 🍎 Fruit — civic layer | ARMAWS, Driver's-Test reform, AINSA (infant nutrition), Project RENEW, the Entergy power plan | [`civic/`](civic/) |
| 💎 ConservatoRY | The Diamond Foundation test every branch has to pass | [`wholonomy/`](wholonomy/) |
| 🛣️ ARK Lane | Powered freight road (85 kHz wireless power transfer), one test kilometer first | [`commercial/ark-lane.md`](commercial/ark-lane.md) |
| 🌲 Give-back | ConservatoRY nonprofit: ForestRY planting, TreasuRY scholarships | [`commercial/conservatory.md`](commercial/conservatory.md) |
| 📚 Research | The Wholonomy, top-down architecture, Manus blueprint and offshoots reports | [`wholonomy/the-arkansas-orchard-wholonomy.md`](wholonomy/the-arkansas-orchard-wholonomy.md), [`research/`](research/) |

**"Arkansas Orchard 2.0" is not a civic-layer item** — it's a name for the master synthesis of
this whole portfolio, found in earlier source material with content not yet folded in elsewhere
(a physical land plan for a rural Arkansas site, and an alternate branch org-chart that partly
contradicts the structure above). See
[`wholonomy/arkansas-orchard-2-0.md`](wholonomy/arkansas-orchard-2-0.md) — not reconciled with the
rest of this repo yet, flagged rather than silently merged.

## Where things actually stand

- **ARMAWS** and the **Driver's License Public Access Guarantee Act** are the furthest along.
  Correction 2026-10-07: neither had bill text before. ARMAWS had a full dossier; the license act
  had a 10-part advocacy package. Model bill text for both, plus AINSA and the Rate Stabilization
  Fund, now sits in [`civic/drafts/`](civic/drafts/) for counsel and BLR review. They are targeting pre-filing **November 2026** for the **2027 Regular
  Legislative Session** (96th General Assembly).
- **Project RENEW** and the **ONE Natural Energy Ecosystem** blueprint exist as full written
  reports but are not yet filed as statute text.
- **AINSA (Arkansas Infant Nutrition Security Act)** exists as a policy blueprint
  ([`civic/infant-nutrition-security-act.md`](civic/infant-nutrition-security-act.md)) — Part III of
  the Rural Family Stabilization Trilogy with ARMAWS and the Driver's License Act. Model bill text
  was drafted 2026-10-07 ([`civic/drafts/ainsa-model-bill.md`](civic/drafts/ainsa-model-bill.md));
  counsel and BLR have not reviewed it. Its figures are cited from named public sources (USDA ERS, GAO, AAP, 7 CFR
  246.10) but unaudited, per the standing caveat below.
- The **Entergy ratepayer / power plan** (APSC Docket No. 26-001-U, Rate Stabilization Fund) has a
  written manifesto and mechanism, and model bill text for the fund
  ([`civic/drafts/rate-stabilization-fund-model-bill.md`](civic/drafts/rate-stabilization-fund-model-bill.md)).
  No public comment has been filed. The docket's remaining dates, read in the Commission's Order
  No. 15 on 2026-10-13: public comment hearings October 20 and October 27, issues list or
  settlement October 23, evidentiary hearing November 4–5, 2026.
- Financial figures throughout (patent-claim counts, fiscal dividend estimates, recidivism-savings
  estimates, RENEW's revenue lines, ONE's job/tax/credit figures) come from early portfolio drafts
  and are **unverified** unless a doc says otherwise. Two source documents disagree on the
  patent-claim count (79 claims/5 families vs. ~112 claims) — both are carried below rather than
  silently reconciled; confirm which is current before citing either number externally.
- A Qdrant knowledge-base sweep (2026-09-11) added compliance/funding detail to RENEW and a
  financial dossier + USGS-anchored feedstock detail to ONE — same unverified caveat applies.
- **"Orchard 2.0" was misfiled in this repo's first draft as a 4th civic bill — corrected
  2026-09-11.** RY flagged it directly; a Qdrant search then found it's actually the name of the
  whole portfolio synthesis, with real physical-infrastructure content (a land plan for a rural Arkansas site)
  not represented anywhere else here. See
  [`wholonomy/arkansas-orchard-2-0.md`](wholonomy/arkansas-orchard-2-0.md) for the two source
  framings found — one of them uses a different branch org-chart than
  `commercial/the-six-branches.md`. Per the note above, neither is canonical; both are old and RY
  expects this whole structure to get redone at some point. Not a conflict to resolve right now.
- **Master Statutory Audit & Legal Reconciliation** (2026-10-03):
  [`AUDIT_STATUTORY_RECONCILIATION_2026-10-03.md`](AUDIT_STATUTORY_RECONCILIATION_2026-10-03.md).
  Statutory grounding for every civic bill:
  - Ark. Code Ann. § 8-9-401 et seq. (Used Tire Recycling and Accountability Act);
  - § 27-16-704/-705 (driver examinations and examiners);
  - 7 CFR § 246.10 (WIC maximum monthly allowances);
  - Acts 670 and 927 of 2025;
  - APSC Docket No. 26-001-U (Entergy Arkansas rate case: filed 2026-02-27; evidentiary hearing
    2026-11-04 to 11-05).

  All of these were confirmed on 2026-10-03. Seven errors in the first draft were corrected,
  including the hearing dates, the formula allowances and the six invariants. One of those seven
  was itself an error: the audit removed two October public comment hearings that are real. They
  were restored on 2026-10-13 from Order No. 15. ANO figures and some
  secondary citations are marked unverified. The Mount Ida quartz assay is still pending; none
  has been run.
- **Quartz archive (5D optical storage)** — added 2026-10-03 from the 2026-09-18/20 work: data written
  by laser into fused silica melted from Mount Ida quartz, read back optically, built for records that
  must be *preserved*, not just stored. Engineering design study only: nothing built, every number
  tiered. Five figures from the original notes did not survive checking and are corrected in the spec.
  Summary, customer focus and what's already real vs RY's own:
  [`commercial/quartz-archive.md`](commercial/quartz-archive.md); full engineering spec:
  [`commercial/quartz-5d-archival-spec.md`](commercial/quartz-5d-archival-spec.md).

## Candidate opportunities (not RY's plan yet)

[`opportunities/`](opportunities/) holds leads from a 2026-09-11 cross-domain "connections" pass —
RY's proven mechanisms (state-pays-first, liability-flip, the rule-vs-law audit, fence-line
arbitrage) pattern-matched against real Arkansas facts to find domains they haven't been applied
to yet: occupational-licensing non-compliance, and poultry-litter biogas. Externally sourced, not
from RY's own corpus — evaluate before treating as more than a lead.

## Site

The same map as a page: [`site/index.html`](site/index.html). It is a static file in this repository. Open it locally, or, once GitHub Pages has run, at <https://mega-therion.github.io/Arkansas/>. The page is a narrative of drafts. It does not make the unverified figures in those drafts verified.

## Source note

Compiled from the existing canonical/memory corpus (`ARKANCENTRIC_CIVIC_INFRASTRUCTURE_CANONICAL.md`,
`ARKANCENTRIC_CIVIC_AND_ONE_MANIFESTO.md`, and the Entergy ratepayer-defense session log) — not
newly invented. Anything a source marked as draft, unverified, or OG-draft keeps that label here.

## How this was built

R.W. Yett directs the work. Much of the prose was written with AI coding assistants; those commits carry `Co-Authored-By` trailers. A citation here is checked against the statute, regulation, or docket it names. It is not a model judgment.

---

*Part of the **Chyren · Ψ/Φ** constellation, built on the Psimodulo–Phimodus principle: one mind, invariant across substrates, operating as one integrated whole. Author: R.W. Yett · [github.com/Mega-Therion](https://github.com/Mega-Therion).*
