import { describe, expect, test } from "bun:test";
import { computeBounds } from "../src/shared/bounds.ts";
import { detectRaisedStructures } from "../src/shared/detect.ts";
import { readPly } from "../src/shared/ply.ts";
import { buildRoute, routeVisitsStructures, waypointsStayAbove } from "../src/shared/route.ts";

describe("route builder", () => {
  test("waypoints stay above the scene bounds and visit each detected structure", async () => {
    const bytes = await Bun.file(new URL("../public/samples/roof-sample.ply", import.meta.url)).bytes();
    const cloud = readPly(bytes);
    const bounds = computeBounds(cloud.points);
    const structures = detectRaisedStructures(cloud.points);
    const route = buildRoute(bounds, structures);
    expect(waypointsStayAbove(bounds, route)).toBe(true);
    expect(routeVisitsStructures(route, structures)).toBe(true);
    expect(route[0]?.id).toBe("overview");
    expect(route.at(-1)?.id).toBe("return");
  });
});
