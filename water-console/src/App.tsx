import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { OrchardHero } from "./OrchardHero";
import { StationMap } from "./StationMap";
import { civicPages } from "./civic";
import {
  escapeCsvField,
  filterStations,
  formatRelativeAge,
  freshestStation,
  hasCoordinates,
  parseHistory,
  parseInventory,
  siteFromHash,
  storyFromHistory,
  type HistoryPoint,
  type Station,
} from "./parse";

const INVENTORY =
  "https://waterservices.usgs.gov/nwis/iv/?format=json&stateCd=AR&parameterCd=00060&siteStatus=active";
const FETCH_TIMEOUT_MS = 15_000;

function historyUrl(siteId: string, period: "P7D" | "P30D") {
  return `https://waterservices.usgs.gov/nwis/iv/?format=json&sites=${siteId}&parameterCd=00060&period=${period}`;
}

function sourceUrl(siteId: string) {
  return `https://waterdata.usgs.gov/monitoring-location/${siteId}/`;
}

function clockTime(iso: string | null | undefined) {
  if (!iso) return "time not provided";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString("en-US", {
    timeZone: "America/Chicago",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

async function getJson(url: string, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener("abort", onAbort, { once: true });
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`USGS ${response.status}`);
    return await response.json();
  } catch (err) {
    if (controller.signal.aborted && !externalSignal?.aborted) {
      throw new Error("USGS request timed out");
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
    externalSignal?.removeEventListener("abort", onAbort);
  }
}

function Chart({ points, unit }: { points: HistoryPoint[]; unit: string }) {
  const values = points
    .filter((p) => p.valueCfs != null)
    .map((p) => p.valueCfs as number);
  if (values.length < 2)
    return <p className="muted">Not enough numeric points in this window.</p>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const coords = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 100;
    const y = 96 - ((v - min) / span) * 90;
    return [x, y] as const;
  });
  const d = coords
    .map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)},${y.toFixed(2)}`)
    .join(" ");
  const area = `${d} L100,100 L0,100 Z`;
  return (
    <div className="chart-wrap">
      <div className="chart-meta mono">
        <span>
          Min: {min.toLocaleString()} {unit}
        </span>
        <span>{values.length} numeric points</span>
        <span>
          Max: {max.toLocaleString()} {unit}
        </span>
      </div>
      <svg
        className="chart"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        role="img"
        aria-label={`Discharge over the requested window, from ${min} to ${max} ${unit}. The line is the numeric points only.`}
      >
        <path d={area} className="chart-area" />
        <path d={d} className="chart-line" />
      </svg>
    </div>
  );
}

export function App() {
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState("");
  const [retrievedAt, setRetrievedAt] = useState("");
  const [stations, setStations] = useState<Station[]>([]);
  const [query, setQuery] = useState("");
  const [county, setCounty] = useState("");
  const [huc, setHuc] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);
  const [mapError, setMapError] = useState("");
  const [showMap, setShowMap] = useState(false);
  const [period, setPeriod] = useState<"P7D" | "P30D">("P7D");
  const [history, setHistory] = useState<HistoryPoint[]>([]);
  const [historyKey, setHistoryKey] = useState("");
  const [historyReload, setHistoryReload] = useState(0);
  const [historyState, setHistoryState] = useState<
    "idle" | "loading" | "ready" | "error" | "stale"
  >("idle");
  const [compare, setCompare] = useState<string[]>([]);
  const [page, setPage] = useState<string | null>(null);
  const [civicBody, setCivicBody] = useState<string | null>(null);
  const [civicState, setCivicState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [scrub, setScrub] = useState(0);
  const [copied, setCopied] = useState(false);
  const inventoryAbortRef = useRef<AbortController | null>(null);
  const stationButtonsRef = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem("ns-theme");
      if (saved === "light" || saved === "dark") return saved;
    } catch {
      // ignore storage errors
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ) {
      return "dark";
    }
    return "light";
  });

  const [watch, setWatch] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("ns-watch") || "[]");
      return Array.isArray(saved)
        ? saved.filter((id) => typeof id === "string")
        : [];
    } catch {
      return [];
    }
  });

  const load = useCallback(async () => {
    inventoryAbortRef.current?.abort();
    const controller = new AbortController();
    inventoryAbortRef.current = controller;
    setStatus("loading");
    setError("");
    try {
      const payload = await getJson(INVENTORY, controller.signal);
      if (controller.signal.aborted) return;
      const rows = parseInventory(payload);
      setStations(rows);
      setRetrievedAt(new Date().toISOString());
      setStatus("ready");
      const fromUrl = siteFromHash(window.location.hash);
      if (fromUrl) {
        if (rows.some((row) => row.siteId === fromUrl)) setSelectedId(fromUrl);
        else setUnknown(fromUrl);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus("error");
      setError(err instanceof Error ? err.message : "Request failed");
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      inventoryAbortRef.current?.abort();
    };
  }, [load]);

  useEffect(() => {
    const onHash = () => {
      const id = siteFromHash(window.location.hash);
      if (!id) return;
      if (stations.some((row) => row.siteId === id)) {
        setSelectedId(id);
        setUnknown(null);
      } else if (stations.length) setUnknown(id);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [stations]);

  useEffect(() => {
    if (!page) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setPage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page]);

  const civic = civicPages.find((item) => item.id === page) ?? null;

  useEffect(() => {
    if (!civic) {
      setCivicBody(null);
      setCivicState("idle");
      return;
    }
    let cancelled = false;
    setCivicState("loading");
    setCivicBody(null);
    civic
      .load()
      .then((text) => {
        if (cancelled) return;
        setCivicBody(text);
        setCivicState("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setCivicState("error");
      });
    return () => {
      cancelled = true;
    };
  }, [civic]);

  const visible = useMemo(
    () => filterStations(stations, query, county, huc),
    [stations, query, county, huc],
  );
  const selected = stations.find((row) => row.siteId === selectedId) ?? null;
  const counties = useMemo(
    () =>
      [
        ...new Set(stations.map((s) => s.countyCd).filter(Boolean)),
      ].sort() as string[],
    [stations],
  );
  const hucs = useMemo(
    () =>
      [
        ...new Set(stations.map((s) => s.hucCd?.slice(0, 4)).filter(Boolean)),
      ].sort() as string[],
    [stations],
  );

  function choose(siteId: string, focusConsole = true) {
    setSelectedId(siteId);
    setUnknown(null);
    setCopied(false);
    const url = `${window.location.pathname}${window.location.search}#site=${siteId}`;
    window.history.replaceState(null, "", url);
    if (focusConsole) {
      document.getElementById("console")?.focus();
    }
  }

  useEffect(() => {
    if (!selected) {
      setHistory([]);
      setHistoryKey("");
      setHistoryState("idle");
      setScrub(0);
      return;
    }
    const reqKey = `${selected.siteId}:${period}`;
    const isSameRequest = historyKey === reqKey;
    const hadPointsForSameRequest = isSameRequest && history.length > 0;
    if (!isSameRequest) {
      setHistory([]);
      setScrub(0);
    }
    const controller = new AbortController();
    setHistoryState("loading");
    getJson(historyUrl(selected.siteId, period), controller.signal)
      .then((payload) => {
        if (controller.signal.aborted) return;
        setHistory(parseHistory(payload));
        setHistoryKey(reqKey);
        setHistoryState("ready");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setHistoryState(hadPointsForSameRequest ? "stale" : "error");
      });
    return () => {
      controller.abort();
    };
  }, [selected?.siteId, period, historyReload]);

  function onListKey(event: KeyboardEvent<HTMLUListElement>) {
    const ids = visible.map((row) => row.siteId);
    if (!ids.length) return;
    const activeEl = document.activeElement as HTMLElement | null;
    const focusedId = activeEl?.dataset?.siteId ?? selectedId ?? ids[0];
    const index = Math.max(0, ids.indexOf(focusedId));
    let nextIndex = -1;
    if (event.key === "ArrowDown") {
      nextIndex = Math.min(ids.length - 1, index + 1);
    } else if (event.key === "ArrowUp") {
      nextIndex = Math.max(0, index - 1);
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = ids.length - 1;
    }
    if (nextIndex >= 0) {
      event.preventDefault();
      const nextId = ids[nextIndex];
      choose(nextId, false);
      stationButtonsRef.current.get(nextId)?.focus();
    }
  }

  function csv() {
    if (!selected) return;
    const header =
      "site_id,name,value_cfs,unit,observed_at,timezone,qualifiers,retrieved_at,source";
    const line = [
      selected.siteId,
      selected.name,
      selected.valueCfs ?? "",
      selected.unit,
      selected.observedAt ?? "",
      selected.tz,
      selected.qualifiers.join("|"),
      retrievedAt,
      sourceUrl(selected.siteId),
    ]
      .map((field) => escapeCsvField(field))
      .join(",");
    const blob = new Blob([`${header}\n${line}\n`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selected.siteId}-latest.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  useEffect(() => {
    try {
      localStorage.setItem("ns-watch", JSON.stringify(watch));
    } catch {
      // ignore storage errors
    }
  }, [watch]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("ns-theme", theme);
    } catch {
      // ignore storage errors
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#0e1714" : "#152921");
    }
  }, [theme]);

  const compared = compare
    .map((id) => stations.find((row) => row.siteId === id))
    .filter(Boolean) as Station[];
  const story = storyFromHistory(history);
  const freshest = useMemo(() => freshestStation(stations), [stations]);
  const numericHistory = history.filter((point) => point.valueCfs != null);
  const scrubPoint =
    numericHistory[Math.min(scrub, Math.max(0, numericHistory.length - 1))];
  const selectedAge = selected ? formatRelativeAge(selected.observedAt) : null;

  const freshestLabel = freshest
    ? `Freshest reading: ${freshest.siteId} at ${clockTime(freshest.observedAt)} (${formatRelativeAge(freshest.observedAt).label})`
    : null;

  return (
    <div className="wrap">
      <a className="skip-link" href="#main-content">
        Skip to water console
      </a>

      <OrchardHero
        status={status}
        stationCount={stations.length}
        freshestLabel={freshestLabel}
        theme={theme}
        onToggleTheme={() =>
          setTheme((mode) => (mode === "light" ? "dark" : "light"))
        }
        onJumpConsole={() => {
          setPage(null);
          document.getElementById("main-content")?.scrollIntoView();
        }}
        onOpenDrafts={() => {
          setPage("armaws");
          document.getElementById("drafts-nav")?.scrollIntoView();
        }}
      />

      <nav className="nav-strip" id="drafts-nav" aria-label="Console and civic drafts">
        <div className="nav-header">
          <span className="mono muted">
            Front door: Water Console · Second door: Pre-filing repository drafts
          </span>
          <button
            type="button"
            className="texty"
            aria-pressed={page === "survey"}
            onClick={() => setPage(page === "survey" ? null : "survey")}
          >
            USGS notes
          </button>
        </div>
        <div className="row">
          <button
            type="button"
            className={`btn btn-sm ${page === null ? "btn-active" : ""}`}
            aria-pressed={page === null}
            onClick={() => setPage(null)}
          >
            Console
          </button>
          {civicPages.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`btn btn-sm ${page === item.id ? "btn-active" : ""}`}
              aria-pressed={page === item.id}
              onClick={() => setPage(item.id)}
            >
              {item.title}
            </button>
          ))}
        </div>
      </nav>

      {page === "survey" && (
        <article className="panel" style={{ marginTop: 14 }}>
          <div className="nav-header">
            <h2>What the repository records from USGS</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPage(null)}
            >
              Close notes
            </button>
          </div>
          <p>
            This is not a new survey and not a mine plan. The live console is
            stream discharge, parameter 00060. The notes below are the USGS
            findings already written in the repo, with the correction the longer
            notes apply to the short ONE draft.
          </p>
          <h3>Water</h3>
          <p>
            Continuous discharge from USGS Water Services for Arkansas
            monitoring locations. Values stay provisional when the source says
            so. No flood, health, or statewide-total claim.
          </p>
          <h3>Bauxite district, critical elements</h3>
          <p>
            The central Arkansas bauxite district is real and documented by
            USGS. The notes record about 76 ppm gallium in raw ore, about 662
            ppm niobium in ore, and about 1,075 ppm niobium in processed
            residues. Rare-earth concentrations are present. The same USGS work,
            as recorded here, says additional rare-earth processing looked
            uneconomic in the foreseeable future. That is not a commercial
            rare-earth deposit.
          </p>
          <h3>Quartz</h3>
          <p>
            Arkansas quartz is a feedstock and assay question. No trace-element
            assay of this deposit has been run against the archive grade table.
            Clarity of a specimen is not that assay.
          </p>
          <p>
            The ONE draft in this repo says USGS confirmed rare earths in
            residues in a stronger way than the longer notes allow. This page
            follows the longer notes.
          </p>
        </article>
      )}

      {civic && (
        <article className="panel" style={{ marginTop: 14 }}>
          <div className="nav-header">
            <h2>{civic.title}</h2>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setPage(null)}
            >
              Close draft
            </button>
          </div>
          <p className="muted">
            Text copied from the repository file. It is a draft, not enacted
            law. The infant act is AINSA. The license act is DL-ACCESS. RSF is
            the Rate Stabilization Fund. 5D-EFS is 5-dimensional encoded fused
            silica, the quartz-archive plate. RSF was assigned on 2026-10-25.
            The files still use the long names. recoveRY, refineRY, deliveRY,
            memoRY, libraRY, and factoRY open the same six-branch note. ForestRY
            and TreasuRY open the ConservatoRY note. ArboRY is not a button.
            That spelling was withdrawn.
          </p>
          {civicState === "loading" && (
            <p className="muted mono" role="status" aria-live="polite">
              ◆ Loading repository draft…
            </p>
          )}
          {civicState === "error" && (
            <p className="warn" role="alert">
              ▲ Could not load draft text.
            </p>
          )}
          {civicBody != null && <pre className="prose">{civicBody}</pre>}
        </article>
      )}

      <main id="main-content">
        <div className="toolbar">
          <div className="row">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void load()}
            >
              Refresh inventory
            </button>
            <button
              type="button"
              className={`btn btn-sm ${showMap ? "btn-active" : ""}`}
              aria-pressed={showMap}
              onClick={() => setShowMap((open) => !open)}
            >
              {showMap ? "Hide map" : "Load map"}
            </button>
          </div>
          <span className="mono muted" role="status" aria-live="polite">
            {status === "ready"
              ? `Showing ${visible.length} of ${stations.length} stations in this response`
              : `Feed: ${status}`}
          </span>
        </div>

        {status === "error" && (
          <div className="warn" role="alert">
            <span>
              ▲ Inventory request failed ({error}). No cached inventory is being
              shown as fresh.{" "}
            </span>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => void load()}
            >
              Retry
            </button>
          </div>
        )}
        {status === "loading" && (
          <p role="status" aria-live="polite" className="muted mono">
            ◆ Loading the USGS Arkansas stream-discharge inventory…
          </p>
        )}

        <div className="grid">
          <section className="panel" aria-label="Station inventory">
            <h2>Stations</h2>
            <div className="filters">
              <label>
                Search name or USGS ID
                <input
                  type="search"
                  placeholder="e.g. Ouachita or 07356000"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label>
                County code
                <select
                  value={county}
                  onChange={(e) => setCounty(e.target.value)}
                >
                  <option value="">All counties</option>
                  {counties.map((code) => (
                    <option key={code}>{code}</option>
                  ))}
                </select>
              </label>
              <label>
                HUC prefix
                <select value={huc} onChange={(e) => setHuc(e.target.value)}>
                  <option value="">All basins</option>
                  {hucs.map((code) => (
                    <option key={code}>{code}</option>
                  ))}
                </select>
              </label>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setQuery("");
                setCounty("");
                setHuc("");
              }}
            >
              Reset filters
            </button>
            <ul
              className="list"
              aria-label="Stations"
              onKeyDown={onListKey}
            >
              {visible.map((row) => {
                const isSelected = row.siteId === selectedId;
                return (
                  <li key={row.siteId}>
                    <button
                      type="button"
                      data-site-id={row.siteId}
                      aria-current={isSelected ? "true" : undefined}
                      ref={(el) => {
                        if (el) stationButtonsRef.current.set(row.siteId, el);
                        else stationButtonsRef.current.delete(row.siteId);
                      }}
                      onClick={() => choose(row.siteId)}
                    >
                      <span className="station-line">
                        <span className="mono">
                          {isSelected ? "◆ " : "● "}
                          {row.siteId}
                        </span>
                        {row.valueCfs != null && (
                          <span className="mono muted">
                            {row.valueCfs.toLocaleString()} {row.unit}
                          </span>
                        )}
                      </span>
                      <span className="station-name">{row.name}</span>
                      {(!hasCoordinates(row) || row.valueCfs == null) && (
                        <span className="badge-row">
                          {!hasCoordinates(row) && (
                            <span className="badge">◇ no coordinates</span>
                          )}
                          {row.valueCfs == null && (
                            <span className="badge badge-warn">
                              ▲ no reading
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {status === "ready" && visible.length === 0 && (
              <p className="muted" role="status" aria-live="polite">
                No stations match. Reset filters restores the inventory.
              </p>
            )}
          </section>

          <section>
            {showMap && !mapError && (
              <StationMap
                stations={visible}
                selectedId={selectedId}
                onSelect={choose}
                onFail={setMapError}
              />
            )}
            {mapError && (
              <p className="warn" role="alert">
                ▲ Map unavailable ({mapError}). The list still selects stations.
              </p>
            )}
            {!showMap && (
              <p className="muted" style={{ marginTop: 0 }}>
                The map stays unloaded until you ask for it. Pins use only
                coordinates USGS sent.
              </p>
            )}
            <article className="panel" id="console" tabIndex={-1}>
              <h2>Observation</h2>
              {unknown && (
                <p className="warn" role="alert">
                  ▲ Station {unknown} is not in this inventory. Pick one from
                  the list.
                </p>
              )}
              {!selected && (
                <p className="muted">
                  Select any station from the list (or use Up/Down arrows) to
                  inspect its latest USGS discharge reading and 7-day / 30-day
                  window.
                </p>
              )}
              {selected && (
                <>
                  <h3>{selected.name}</h3>
                  <p className="mono muted">
                    {selected.siteId} · county{" "}
                    {selected.countyCd ?? "not provided"} · HUC{" "}
                    {selected.hucCd ?? "not provided"}
                  </p>
                  <div className="reading-box">
                    <p className="reading-value">
                      {selected.valueCfs == null
                        ? "No numeric discharge in the latest value."
                        : `${selected.valueCfs.toLocaleString()} ${selected.unit}`}
                    </p>
                    {selected.valueCfs == null && (
                      <p className="muted" style={{ margin: 0 }}>
                        Missing is not zero.
                      </p>
                    )}
                    <p style={{ margin: "6px 0 0" }}>
                      Observed {clockTime(selected.observedAt)}
                      {selectedAge ? ` (${selectedAge.label})` : ""}. Qualifiers:{" "}
                      <span className="mono">
                        {selected.qualifiers.join(", ") || "none"}
                      </span>
                      .
                    </p>
                    {selectedAge?.isStale && (
                      <p style={{ margin: "6px 0 0" }}>
                        <span className="badge badge-warn">
                          ▲ stale reading (&gt;2h old)
                        </span>
                      </p>
                    )}
                    <p className="muted mono" style={{ margin: "4px 0 0" }}>
                      Retrieved {clockTime(retrievedAt)}. A pin does not mean
                      this reading is current.
                    </p>
                  </div>
                  <p>
                    <a
                      className="ext-link"
                      href={sourceUrl(selected.siteId)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open USGS monitoring location ↗
                    </a>
                  </p>
                  {!hasCoordinates(selected) && (
                    <p className="muted">
                      This station has no coordinates in the feed, so it is not
                      on the map. It stays in the list.
                    </p>
                  )}
                  <div className="row">
                    <button
                      type="button"
                      className={`btn btn-sm ${period === "P7D" ? "btn-active" : ""}`}
                      aria-pressed={period === "P7D"}
                      onClick={() => setPeriod("P7D")}
                    >
                      7-day window
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${period === "P30D" ? "btn-active" : ""}`}
                      aria-pressed={period === "P30D"}
                      onClick={() => setPeriod("P30D")}
                    >
                      30-day window
                    </button>
                    <button type="button" className="btn btn-sm" onClick={csv}>
                      Download CSV
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => {
                        void navigator.clipboard
                          ?.writeText(window.location.href)
                          .then(() => setCopied(true))
                          .catch(() => setCopied(false));
                      }}
                    >
                      {copied ? "✓ Link copied" : "Copy station link"}
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() =>
                        setCompare((ids) =>
                          ids.includes(selected.siteId)
                            ? ids
                            : [...ids, selected.siteId].slice(-3),
                        )
                      }
                    >
                      Add to comparison
                    </button>
                  </div>
                  <p
                    className="muted"
                    style={{ marginTop: 12 }}
                    role="status"
                    aria-live="polite"
                  >
                    History window <span className="mono">{period}</span>.{" "}
                    {historyState === "stale" &&
                      "The refresh failed. The line still on screen is the previous fetch for this station, not a new reading."}{" "}
                    {historyState === "error" &&
                      "History request failed. No line is shown."}{" "}
                    {historyState === "loading" && "Loading history…"}
                    {historyState === "error" && (
                      <>
                        {" "}
                        <button
                          type="button"
                          className="texty"
                          onClick={() => setHistoryReload((n) => n + 1)}
                        >
                          Retry history
                        </button>
                      </>
                    )}
                  </p>
                  {historyState !== "error" && (
                    <Chart points={history} unit={selected.unit} />
                  )}
                  {numericHistory.length > 1 && (
                    <label style={{ display: "block", marginTop: 10 }}>
                      <span className="muted">Move through this window</span>
                      <input
                        className="scrub-range"
                        type="range"
                        min={0}
                        max={numericHistory.length - 1}
                        value={Math.min(scrub, numericHistory.length - 1)}
                        onChange={(event) =>
                          setScrub(Number(event.target.value))
                        }
                      />
                    </label>
                  )}
                  {scrubPoint && (
                    <p className="mono muted">
                      At {clockTime(scrubPoint.t)}:{" "}
                      {scrubPoint.valueCfs?.toLocaleString()} {selected.unit}.
                      This is one point in the fetched window, not a forecast.
                    </p>
                  )}
                  {story && (
                    <div>
                      <h3>Three days from this station&apos;s fetched window</h3>
                      <div className="story-grid">
                        <div className="story-card">
                          <span className="mono muted">Highest daily mean</span>
                          <strong>
                            {story.high.meanCfs.toFixed(1)} {selected.unit}
                          </strong>
                          <span className="mono muted">
                            {story.high.day} ({story.high.n} pts)
                          </span>
                        </div>
                        <div className="story-card">
                          <span className="mono muted">Nearest median</span>
                          <strong>
                            {story.mid.meanCfs.toFixed(1)} {selected.unit}
                          </strong>
                          <span className="mono muted">
                            {story.mid.day} ({story.mid.n} pts)
                          </span>
                        </div>
                        <div className="story-card">
                          <span className="mono muted">Lowest daily mean</span>
                          <strong>
                            {story.low.meanCfs.toFixed(1)} {selected.unit}
                          </strong>
                          <span className="mono muted">
                            {story.low.day} ({story.low.n} pts)
                          </span>
                        </div>
                      </div>
                      <p className="muted">
                        These are ranks inside the fetched window. They are not
                        a flood warning, a drought declaration, or a trend.
                      </p>
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      setWatch((ids) =>
                        ids.includes(selected.siteId)
                          ? ids.filter((id) => id !== selected.siteId)
                          : [...ids, selected.siteId],
                      )
                    }
                  >
                    {watch.includes(selected.siteId)
                      ? "Remove from this browser's list"
                      : "Save on this browser"}
                  </button>
                </>
              )}
              {compared.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h3>Comparison, latest value only</h3>
                  <ul>
                    {compared.map((row) => (
                      <li key={row.siteId}>
                        <span className="mono">{row.siteId}</span>:{" "}
                        {row.valueCfs == null
                          ? "no reading"
                          : `${row.valueCfs.toLocaleString()} ${row.unit}`}{" "}
                        at {clockTime(row.observedAt)}
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setCompare([])}
                  >
                    Clear comparison
                  </button>
                </div>
              )}
            </article>
          </section>
        </div>

        {watch.length > 0 && (
          <section className="panel" style={{ marginTop: 16 }}>
            <h2>Saved on this browser</h2>
            <p className="muted">
              No email and no push are sent. The list stays in this browser
              only.
            </p>
            <ul>
              {watch.map((id) => {
                const row = stations.find((station) => station.siteId === id);
                return (
                  <li key={id}>
                    <button
                      type="button"
                      className="texty mono"
                      onClick={() => choose(id)}
                    >
                      {id}
                    </button>{" "}
                    {row
                      ? row.valueCfs == null
                        ? "no reading"
                        : `${row.valueCfs.toLocaleString()} ${row.unit} at ${clockTime(row.observedAt)}`
                      : "not in the current inventory"}
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>

      <footer>
        <p role="status">
          Feed status: <span className="mono">{status}</span>. Last inventory
          response: <span className="mono">{clockTime(retrievedAt)}</span>.
        </p>
        <p>
          Source: USGS Water Services, instantaneous values, parameter{" "}
          <span className="mono">00060</span>, Arkansas. Readings stay
          provisional until USGS says otherwise. This page does not claim a
          statewide total, a health score, a flood warning, or a trend.
        </p>
      </footer>
    </div>
  );
}
