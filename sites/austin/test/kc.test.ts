import { strict as assert } from "node:assert";
import test from "node:test";
import {
  clock,
  times,
  sun,
  lighting,
  neutral,
  bucket,
  states,
} from "../src/scripts/kc.ts";
test("KC winter and summer local time", () => {
  assert.match(clock(Date.parse("2026-06-12T18:00Z")), /1:00/);
  assert.match(clock(Date.parse("2026-12-12T18:00Z")), /12:00/);
});
test("Sun runs east through south to west", () => {
  const t = Date.parse("2026-12-12T18:00Z"),
    d = times(t);
  assert.ok(
    d.dawn < d.rise &&
      d.rise < d.morning &&
      d.morning < d.golden &&
      d.golden < d.set &&
      d.set < d.dusk,
  );
  assert.ok(sun(d.rise).azimuth > 0 && sun(d.set).azimuth < 0);
  assert.ok(sun(t).elevation > 0.44 && sun(t).elevation < 0.54);
  assert.ok(Math.abs(sun(d.rise).elevation + 0.01454) < 0.001);
  assert.ok(sun(t + 43200000).elevation < 0);
});
test("KC day rolls over at local midnight", () => {
  const t = Date.parse("2026-12-13T04:00Z");
  assert.equal(times(t).set, times(t - 36000000).set);
});
test("NWS phrases cover all eight states", () =>
  assert.deepEqual(
    [
      "Sunny",
      "Mostly Sunny",
      "Mostly Cloudy",
      "Patchy Fog",
      "Light Rain",
      "Rain Showers",
      "Snow Likely",
      "Slight Chance Showers And Thunderstorms",
    ].map(bucket),
    states,
  ));
test("Offline floor, storm shade and twilight", () => {
  const t = Date.parse("2026-06-12T18:00Z");
  assert.ok(lighting(t + 43200000, neutral).ambient > 0.5);
  assert.ok(lighting(t, { ...neutral, cloud: 1, state: "storm" }).direct === 0);
  assert.ok(sun(times(t).set).twilight > 0.9);
});
