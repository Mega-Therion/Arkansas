import { useState } from "react";

export interface OrchardHeroProps {
  status: "loading" | "ready" | "error";
  stationCount: number;
  freshestLabel: string | null;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onJumpConsole: () => void;
  onOpenDrafts: () => void;
}

const CANOPY_NODES = [
  { id: "armaws", label: "ARMAWS · Rural water", cx: 114, cy: 172, kind: "circle" as const },
  { id: "rsf", label: "RSF · Rate stabilization", cx: 326, cy: 172, kind: "circle" as const },
  { id: "ainsa", label: "AINSA · Infant nutrition", cx: 124, cy: 108, kind: "circle" as const },
  { id: "one", label: "ONE · Baseload compute", cx: 316, cy: 108, kind: "circle" as const },
  { id: "dl-access", label: "DL-ACCESS · Public access", cx: 164, cy: 62, kind: "circle" as const },
  { id: "renew", label: "RENEW · Civic restoration", cx: 276, cy: 62, kind: "circle" as const },
];

export function OrchardHero({
  status,
  stationCount,
  freshestLabel,
  theme,
  onToggleTheme,
  onJumpConsole,
  onOpenDrafts,
}: OrchardHeroProps) {
  const [activeNode, setActiveNode] = useState<string | null>(null);
  const activeMeta = CANOPY_NODES.find((n) => n.id === activeNode) ?? null;

  const statusSymbol =
    status === "ready" ? "●" : status === "loading" ? "◆" : "▲";
  const statusText =
    status === "ready"
      ? `USGS 00060 live · ${stationCount} stations`
      : status === "loading"
        ? "Loading USGS 00060 inventory…"
        : "USGS feed unavailable";

  return (
    <header className="hero" aria-label="Arkansas Orchard and Water Console">
      <div className="hero-inner">
        <div className="hero-copy">
          <div className="hero-eyebrow-row">
            {/* SEAL_APPROVED=false geometric Diamond Foundation placeholder */}
            <svg
              className="hero-mark"
              viewBox="0 0 20 20"
              width="20"
              height="20"
              aria-hidden="true"
            >
              <polygon
                points="10,1 19,10 10,19 1,10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <polygon points="10,5 15,10 10,15 5,10" fill="var(--hero-canopy)" />
            </svg>
            <span className="mono hero-eyebrow">
              NATURAL STATE · ARKANSAS ORCHARD
            </span>
          </div>

          <h1 className="hero-title">Arkansas, measured where water moves.</h1>

          <p className="hero-lead">
            Live USGS stream-discharge observations (parameter{" "}
            <span className="mono">00060</span>) for Arkansas stations, paired
            with the repository&apos;s pre-filing civic drafts. Readings stay
            provisional until USGS says otherwise; this page does not claim a
            statewide total, health score, flood warning, or trend.
          </p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={onJumpConsole}
            >
              Inspect stations
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onOpenDrafts}
            >
              Civic drafts (pre-filing)
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onToggleTheme}
              aria-pressed={theme === "dark"}
            >
              {theme === "dark" ? "☀ Light ledger" : "☾ Dark ledger"}
            </button>
          </div>

          <div className="hero-telemetry" role="status" aria-live="polite">
            <span className={`status-pill status-${status}`}>
              <span aria-hidden="true">{statusSymbol}</span> {statusText}
            </span>
            {freshestLabel && (
              <span className="mono hero-freshest">{freshestLabel}</span>
            )}
          </div>
        </div>

        <div className="hero-plate-wrap">
          <svg
            className="hero-plate"
            viewBox="0 0 440 330"
            role="img"
            aria-label="Arkansas state-outline meridian lattice with orchard canopy geometry and hydrological curves"
          >
            {/* Meridian grid */}
            <g className="plate-grid">
              <line x1="40" y1="20" x2="40" y2="310" />
              <line x1="130" y1="20" x2="130" y2="310" />
              <line x1="220" y1="20" x2="220" y2="310" />
              <line x1="310" y1="20" x2="310" y2="310" />
              <line x1="400" y1="20" x2="400" y2="310" />
              <line x1="20" y1="45" x2="420" y2="45" />
              <line x1="20" y1="120" x2="420" y2="120" />
              <line x1="20" y1="195" x2="420" y2="195" />
              <line x1="20" y1="270" x2="420" y2="270" />
            </g>

            {/* Meridian labels */}
            <g className="plate-coord">
              <text x="44" y="34">94°W</text>
              <text x="224" y="34">92°W</text>
              <text x="314" y="34">90°W</text>
              <text x="386" y="59">36°N</text>
              <text x="386" y="284">33°N</text>
            </g>

            {/* Arkansas state-outline polygon */}
            <polygon
              className="plate-state"
              points="46,46 392,46 382,76 398,100 370,136 348,176 328,220 308,254 292,290 264,304 78,304 78,270 52,252 44,178 46,46"
            />

            {/* Hydrological curves: Arkansas River & Ouachita basin */}
            <path
              className="plate-river plate-river-main"
              d="M 44,126 C 106,134 166,158 224,186 S 306,236 336,260"
            />
            <path
              className="plate-river plate-river-ouachita"
              d="M 60,198 C 102,202 134,224 162,256 S 188,288 206,304"
            />

            {/* Orchard canopy geometry */}
            <g className="plate-canopy">
              <line x1="220" y1="268" x2="220" y2="74" strokeWidth="2.25" />
              <path d="M 220,214 C 178,208 144,192 114,172" />
              <path d="M 220,214 C 262,208 296,192 326,172" />
              <path d="M 220,160 C 180,152 148,132 124,108" />
              <path d="M 220,160 C 260,152 292,132 316,108" />
              <path d="M 220,108 C 194,96 176,80 164,62" />
              <path d="M 220,108 C 246,96 264,80 276,62" />
              <path
                className="plate-arc"
                d="M 94,176 A 136,118 0 0 1 346,176"
              />
            </g>

            {/* Interactive canopy nodes */}
            {CANOPY_NODES.map((node) => {
              const isSelected = activeNode === node.id;
              return (
                <g
                  key={node.id}
                  className={`plate-node ${isSelected ? "is-active" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={node.label}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setActiveNode(node.id)}
                  onMouseLeave={() => setActiveNode(null)}
                  onFocus={() => setActiveNode(node.id)}
                  onBlur={() => setActiveNode(null)}
                  onClick={() => setActiveNode(node.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveNode((cur) => (cur === node.id ? null : node.id));
                    } else if (e.key === "Escape") {
                      setActiveNode(null);
                    }
                  }}
                >
                  <circle cx={node.cx} cy={node.cy} r={isSelected ? 8 : 5.5} />
                </g>
              );
            })}

            {/* Diamond Foundation crown & Crater meridian root */}
            <polygon
              className="plate-diamond"
              points="220,64 227,71 220,78 213,71"
            />
            <polygon
              className="plate-diamond"
              points="220,259 229,268 220,277 211,268"
            />
            <circle
              className="plate-halo"
              cx="220"
              cy="268"
              r="16"
            />
          </svg>
          <div className="plate-caption mono" aria-live="polite">
            {activeMeta ? (
              <span>● {activeMeta.label}</span>
            ) : (
              <span>◆ 92°W meridian · ● 6 orchard branches · ▬ hydrological corridor</span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
