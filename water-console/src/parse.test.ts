import assert from "node:assert/strict";
import test from "node:test";
import {
  filterStations,
  numericOrMissing,
  parseHistory,
  parseInventory,
  siteFromHash,
  storyFromHistory,
  type Station,
} from "./parse.ts";

test("missing sentinel is not a discharge", () => {
  assert.equal(numericOrMissing("-999999"), null);
  assert.equal(numericOrMissing("12.5"), 12.5);
  assert.equal(numericOrMissing(""), null);
});

test("inventory keeps a station that has no coordinates", () => {
  const rows = parseInventory({
    value: {
      timeSeries: [
        {
          sourceInfo: {
            siteName: "NO COORDS",
            siteCode: [{ value: "07000001" }],
            siteProperty: [
              { name: "countyCd", value: "05111" },
              { name: "hucCd", value: "08020205" },
            ],
          },
          variable: { unit: { unitCode: "ft3/s" } },
          values: [
            {
              value: [
                {
                  value: "-999999",
                  dateTime: "2026-10-25T00:00:00-05:00",
                  qualifiers: ["P"],
                },
              ],
            },
          ],
        },
      ],
    },
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].lat, null);
  assert.equal(rows[0].valueCfs, null);
  assert.equal(rows[0].countyCd, "05111");
});

test("hash and filters", () => {
  assert.equal(siteFromHash("#site=07047932"), "07047932");
  assert.equal(siteFromHash("#site=nope"), null);
  const rows: Station[] = [
    {
      siteId: "11111111",
      name: "Alpha",
      lat: 1,
      lon: 2,
      valueCfs: 1,
      unit: "ft3/s",
      observedAt: null,
      qualifiers: [],
      tz: "CST",
      countyCd: "05001",
      hucCd: "11111111",
    },
    {
      siteId: "22222222",
      name: "Beta",
      lat: null,
      lon: null,
      valueCfs: null,
      unit: "ft3/s",
      observedAt: null,
      qualifiers: [],
      tz: "CST",
      countyCd: "05002",
      hucCd: "2222",
    },
  ];
  assert.equal(filterStations(rows, "2222", "", "").length, 1);
  assert.equal(filterStations(rows, "", "05002", "").length, 1);
  assert.equal(filterStations(rows, "", "", "1111").length, 1);
});

test("story days are the high, low, and median daily means", () => {
  const story = storyFromHistory([
    { t: "2026-10-01T00:00:00-05:00", valueCfs: 1 },
    { t: "2026-10-02T00:00:00-05:00", valueCfs: 5 },
    { t: "2026-10-03T00:00:00-05:00", valueCfs: 9 },
  ]);
  assert.equal(story?.low.day, "2026-10-01");
  assert.equal(story?.high.day, "2026-10-03");
  assert.equal(story?.mid.day, "2026-10-02");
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
});

test("storyFromHistory returns null when fewer than one numeric day exists", () => {
  assert.equal(storyFromHistory([]), null);
  assert.equal(storyFromHistory([{ t: "2026-12-27T00:00:00Z", valueCfs: null }]), null);
});

test("parseInventory handles empty or malformed payload safely", () => {
  assert.deepEqual(parseInventory({}), []);
  assert.deepEqual(parseInventory({ value: {} }), []);
});
