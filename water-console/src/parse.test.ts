import test from "node:test";
import assert from "node:assert/strict";
import {
  dailyMeans,
  escapeCsvField,
  filterStations,
  formatRelativeAge,
  freshestStation,
  hasCoordinates,
  numericOrMissing,
  parseHistory,
  parseInventory,
  siteFromHash,
  storyFromHistory,
  type Station,
} from "./parse.ts";

test("missing sentinel is not a discharge", () => {
  assert.equal(numericOrMissing("-999999"), null);
  assert.equal(numericOrMissing(""), null);
  assert.equal(numericOrMissing("   "), null);
  assert.equal(numericOrMissing("NaN"), null);
  assert.equal(numericOrMissing("0"), 0);
  assert.equal(numericOrMissing("1420.5"), 1420.5);
});

test("inventory keeps a station that has no coordinates", () => {
  const rows = parseInventory({
    value: {
      timeSeries: [
        {
          sourceInfo: {
            siteName: "Example Creek AR",
            siteCode: [{ value: "07000001" }],
          },
          values: [{ value: [{ value: "-999999", dateTime: "2026-10-01T00:00:00Z" }] }],
        },
      ],
    },
  });
  assert.equal(rows.length, 1);
  assert.equal(hasCoordinates(rows[0]), false);
  assert.equal(rows[0].valueCfs, null);
});

test("hash and filters", () => {
  assert.equal(siteFromHash("#site=07055646"), "07055646");
  assert.equal(siteFromHash("#site=bad"), null);
  const rows = [
    {
      siteId: "07055646",
      name: "Buffalo River near Boxley",
      lat: 35.9,
      lon: -93.4,
      valueCfs: 12,
      unit: "ft3/s",
      observedAt: null,
      qualifiers: [],
      tz: "CST",
      countyCd: "05101",
      hucCd: "11010005",
    },
  ];
  assert.equal(filterStations(rows, "boxley", "05101", "1101").length, 1);
  assert.equal(filterStations(rows, "boxley", "05001", "").length, 0);
});

test("story days are the high, low, and median daily means", () => {
  const points = [
    { t: "2026-10-01T01:00:00Z", valueCfs: 10 },
    { t: "2026-10-01T02:00:00Z", valueCfs: 20 },
    { t: "2026-10-02T01:00:00Z", valueCfs: 100 },
    { t: "2026-10-03T01:00:00Z", valueCfs: 40 },
    { t: "2026-10-03T02:00:00Z", valueCfs: null },
  ];
  const story = storyFromHistory(points);
  assert.ok(story);
  assert.equal(story.low.day, "2026-10-01");
  assert.equal(story.low.meanCfs, 15);
  assert.equal(story.mid.day, "2026-10-03");
  assert.equal(story.high.day, "2026-10-02");
});

test("history drops the sentinel", () => {
  const points = parseHistory({
    value: {
      timeSeries: [
        {
          values: [
            {
              value: [
                { value: "3", dateTime: "a" },
                { value: "-999999", dateTime: "b" },
              ],
            },
          ],
        },
      ],
    },
  });
  assert.deepEqual(
    points.map((p) => p.valueCfs),
    [3, null],
  );
});

test("siteFromHash rejects empty or non-numeric station ids", () => {
  assert.equal(siteFromHash(""), null);
  assert.equal(siteFromHash("#other=12345678"), null);
  assert.equal(siteFromHash("#site=123"), null);
  assert.equal(siteFromHash("#site=07356000"), "07356000");
  assert.equal(siteFromHash("site=073560001234567"), "073560001234567");
  assert.equal(siteFromHash("#site=0735600012345678"), null);
});

test("filterStations combines query, county, and HUC prefix cleanly", () => {
  const rows: Station[] = [
    {
      siteId: "07356000",
      name: "Ouachita River near Mount Ida, AR",
      lat: 34.61,
      lon: -93.7,
      valueCfs: 420,
      unit: "ft3/s",
      observedAt: "2026-12-27T12:00:00-06:00",
      qualifiers: ["P"],
      tz: "CST",
      countyCd: "05097",
      hucCd: "08040101",
    },
    {
      siteId: "07055646",
      name: "Buffalo River near Boxley, AR",
      lat: 35.93,
      lon: -93.4,
      valueCfs: 85,
      unit: "ft3/s",
      observedAt: "2026-12-27T12:00:00-06:00",
      qualifiers: ["P"],
      tz: "CST",
      countyCd: "05101",
      hucCd: "11010005",
    },
  ];
  assert.equal(filterStations(rows, "ouachita", "05097", "0804").length, 1);
  assert.equal(filterStations(rows, "ouachita", "05101", "").length, 0);
  assert.equal(filterStations(rows, "", "", "1101")[0]?.siteId, "07055646");
  assert.equal(filterStations(rows, "07356", "", "")[0]?.siteId, "07356000");
});

test("storyFromHistory returns null when fewer than three numeric days exist", () => {
  assert.equal(storyFromHistory([]), null);
  assert.equal(storyFromHistory([{ t: "2026-12-27T00:00:00Z", valueCfs: null }]), null);
  assert.equal(
    storyFromHistory([
      { t: "2026-12-26T00:00:00Z", valueCfs: 10 },
      { t: "2026-12-27T00:00:00Z", valueCfs: 20 },
    ]),
    null,
  );
});

test("dailyMeans ignores short timestamps and null readings", () => {
  const means = dailyMeans([
    { t: "bad", valueCfs: 50 },
    { t: "2026-12-27T01:00:00Z", valueCfs: null },
    { t: "2026-12-27T02:00:00Z", valueCfs: 10 },
    { t: "2026-12-27T03:00:00Z", valueCfs: 30 },
  ]);
  assert.deepEqual(means, [{ day: "2026-12-27", meanCfs: 20, n: 2 }]);
});

test("parseInventory handles empty or malformed payload safely", () => {
  assert.deepEqual(parseInventory({}), []);
  assert.deepEqual(parseInventory({ value: {} }), []);
});

test("freshestStation compares instants across mixed timezone offsets", () => {
  const baseStation = (siteId: string, observedAt: string | null, valueCfs: number | null): Station => ({
    siteId,
    name: siteId,
    lat: 35,
    lon: -92,
    valueCfs,
    unit: "ft3/s",
    observedAt,
    qualifiers: ["P"],
    tz: "CST",
    countyCd: null,
    hucCd: null,
  });
  // 15:00-06:00 is 21:00Z (newer than 20:30Z even though lexicographically "15" < "20")
  const rows = [
    baseStation("07000001", "2026-12-27T20:30:00Z", 100),
    baseStation("07000002", "2026-12-27T15:00:00-06:00", 200),
    baseStation("07000003", "2026-12-27T23:00:00Z", null),
    baseStation("07000004", "not-a-date", 300),
  ];
  assert.equal(freshestStation(rows)?.siteId, "07000002");
  assert.equal(freshestStation([]), null);
});

test("formatRelativeAge reports fresh, minutes, hours, days, and stale >2h", () => {
  const now = Date.parse("2026-12-27T18:00:00Z");
  assert.deepEqual(formatRelativeAge(null, now), { label: "time not provided", isStale: false });
  assert.deepEqual(formatRelativeAge("bad-iso", now), { label: "time not provided", isStale: false });
  assert.deepEqual(formatRelativeAge("2026-12-27T17:59:40Z", now), { label: "just now", isStale: false });
  assert.deepEqual(formatRelativeAge("2026-12-27T17:45:00Z", now), { label: "15 min ago", isStale: false });
  assert.deepEqual(formatRelativeAge("2026-12-27T16:30:00Z", now), { label: "1 hr ago", isStale: false });
  assert.deepEqual(formatRelativeAge("2026-12-27T15:00:00Z", now), { label: "3 hr ago", isStale: true });
  assert.deepEqual(formatRelativeAge("2026-12-24T18:00:00Z", now), { label: "3 days ago", isStale: true });
});

test("escapeCsvField handles RFC-4180 commas, quotes, newlines, and nulls", () => {
  assert.equal(escapeCsvField(null), "");
  assert.equal(escapeCsvField(undefined), "");
  assert.equal(escapeCsvField(42.5), "42.5");
  assert.equal(escapeCsvField("Ouachita River"), "Ouachita River");
  assert.equal(escapeCsvField("Ouachita River near Mount Ida, AR"), '"Ouachita River near Mount Ida, AR"');
  assert.equal(escapeCsvField('Site "A"'), '"Site ""A"""');
  assert.equal(escapeCsvField("line1\nline2"), '"line1\nline2"');
});
