const BACKGROUND_NAMES = [
  ["SHOP", "MART", "DELI"],
  ["CAFE", "BOOK", "TEA"],
  ["GOODS", "POST", "INK"],
  ["BREAD", "OILS", "PINS"],
  ["SOAP", "HATS", "FIGS"],
];

function rgb(value, fallback) {
  return Number.isInteger(value) ? value : fallback;
}

function recordFacade(id, name, a, b, w, d, h, sign) {
  const shops = (window.PIXEL_MY_BLOCK_SHOPS ||= []);
  const x0 = a - (b + d);
  const x1 = a + w - b;
  const y1 = (a + w + b + d) / 2;
  const y0 = (a + b + d) / 2 - h;
  shops.push({
    id,
    name,
    sign,
    a: a + w * 0.52,
    b: b + d,
    x0: Math.min(x0, x1) - 8,
    x1: Math.max(x0, x1) + 8,
    y0: Math.min(y0, y1) - 8,
    y1: Math.max(y0, y1) + 12,
  });
}

function paintShops(a, b, block, place) {
  const wall = rgb(block.wall, 0xd8c4a0);
  const trim = rgb(block.trim, 0x8a5a32);
  const floors = Math.max(1, Math.min(3, block.floors || 1));
  const sign = block.sign || "SHOP";
  Buildings.building(a + 138, b + 349, 200, 225, floors, wall, trim, sign, 1);
  Buildings.building(a + 356, b + 352, 204, 222, Math.max(1, floors - 1), wall, trim, "MART", 0);
  recordFacade(place.id, place.name, a + 138, b + 349, 200, 225, 92 + floors * 70, sign);
  Street.tree(a + 113, b + 218, 2);
  Street.bench(a + 120, b + 325, 1);
}

function paintPlaza(a, b) {
  Street.grass(a + 150, b + 150, 420, 400, 2, 1);
  Street.fountain(a + 368, b + 368, 78);
  for (let i = 0; i < 4; i++) {
    Street.tree(a + 170 + i * 90, b + 180, i % 4);
    Street.tree(a + 170 + i * 90, b + 520, (i + 1) % 4);
  }
  Street.bench(a + 250, b + 300, 0, true, 3);
  Street.bench(a + 470, b + 430, 1, true, 3);
}

function paintDeco(a, b, wall, trim) {
  const cream = wall;
  for (let k = 0; k < 5; k++) {
    const w = 220 - k * 28;
    const h = 180 + k * 42;
    Pixel.box(a + 250 - w / 2, b + 210, 8, w, 90, h, cream, trim, Pixel.dark(trim, 0.2));
  }
  Pixel.box(a + 236, b + 206, 390, 28, 98, 36, trim);
}

function paintNeon(a, b, wall, trim) {
  Buildings.office(a + 168, b + 150, 380, 180, 4, trim, "NEON", 1);
  const f = Buildings.facade(0, a + 168, b + 330);
  f.slab(20, 210, 340, 28, 10, trim, trim, Pixel.dark(trim, 0.3));
  f.text(20, 214, 340, "CROSSING", 2, Pixel.neon | 0xfff3d5, 12);
  Pixel.box(a + 200, b + 170, 8, 80, 70, 220, wall);
}

function paintLattice(a, b) {
  const iron = 0x6b5344;
  const gold = 0xc4a574;
  Pixel.box(a + 230, b + 168, 4, 180, 150, 16, gold);
  for (let level = 0; level < 8; level++) {
    const inset = level * 9;
    const z = 20 + level * 42;
    const left = a + 248 + inset;
    const right = a + 392 - inset;
    const front = b + 186 + inset;
    const back = b + 300 - inset;
    Pixel.box(left, front, z, right - left, back - front, 8, iron);
    Pixel.line([left, front, z], [right, back, z + 42], gold, 3);
    Pixel.line([right, front, z], [left, back, z + 42], gold, 3);
    Pixel.line([left, back, z], [right, front, z + 42], gold, 2);
    Pixel.line([right, back, z], [left, front, z + 42], gold, 2);
  }
  Pixel.cyl(a + 320, b + 243, 356, 7, 48, gold);
}

function paintStation(a, b, wall, trim) {
  Buildings.office(a + 160, b + 148, 400, 190, 3, trim, "STATION", 0);
  Pixel.box(a + 200, b + 200, 8, 250, 80, 70, wall);
}

function paintMarketHall(a, b, wall, trim) {
  Buildings.building(a + 170, b + 180, 300, 200, 2, wall, trim, "HALL", 2);
}

function paintLandmark(a, b, block, place) {
  const wall = rgb(block.wall, 0xd8c4a0);
  const trim = rgb(block.trim, 0x8a5a32);
  switch (block.landmark) {
    case "deco":
      paintDeco(a, b, wall, trim);
      break;
    case "neon":
      paintNeon(a, b, wall, trim);
      break;
    case "lattice":
      paintLattice(a, b);
      break;
    case "station":
      paintStation(a, b, wall, trim);
      break;
    case "market":
      paintMarketHall(a, b, wall, trim);
      break;
    default:
      paintDeco(a, b, wall, trim);
      break;
  }
  const floors = block.landmark === "lattice" ? 1 : 1;
  const depth = block.landmark === "lattice" ? 160 : 225;
  const back = block.landmark === "lattice" ? 414 : 349;
  Buildings.building(a + 168, b + back, 280, depth, floors, wall, trim, block.sign || "HALL", 1);
  recordFacade(place.id, place.name, a + 168, b + back, 280, depth, 162, block.sign);
}

function occupiedMap() {
  const blocks = (PLAN.pixelMyBlock && PLAN.pixelMyBlock.blocks) || [];
  const map = new Map();
  for (const block of blocks) map.set(block.i + "," + block.j, block);
  return map;
}

function paintCity(sites) {
  const extra = PLAN.pixelMyBlock || {};
  const inspired = ((extra.subject && extra.subject.inspiredBy) || "") + " " + (PLAN.title || "");
  if (/shibuya|tokyo/i.test(inspired)) Street.data.leftTraffic = true;
  Pixel.flat(-2600, -2600, 9000, 9000, 0, 0xa79d84);
  const occupied = occupiedMap();
  for (let i = -2; i <= 6; i++) {
    for (let j = -2; j <= 6; j++) {
      if (Math.abs(i - j) > 4 || i + j < 0 || i + j > 10) continue;
      const block = occupied.get(i + "," + j);
      District.block(i, j, (a, b) => {
        if (!block) {
          District.row(a, b, BACKGROUND_NAMES[(i * 7 + j * 2 + 36) % 5], 1);
          return;
        }
        const place = sites.get(block.place);
        if (block.kind === "plaza") paintPlaza(a, b);
        else if (block.kind === "landmark") paintLandmark(a, b, block, place);
        else paintShops(a, b, block, place);
      });
    }
  }
}

function animateCity(t, sites, actors) {
  const extra = PLAN.pixelMyBlock;
  if (!extra || !extra.commuter) return;
  actors.routeWalker("commuter", 16, extra.commuter.nodes, t, 1);
}
