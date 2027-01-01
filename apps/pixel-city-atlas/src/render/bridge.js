(function pixelMyBlockBridge() {
  const token = window.PIXEL_MY_BLOCK_TOKEN || "";
  const shopHits = window.PIXEL_MY_BLOCK_SHOPS || [];

  function parentOk(event) {
    return event.source === window.parent;
  }

  function send(type, payload) {
    if (window.parent === window) return;
    window.parent.postMessage(
      { source: "pixel-my-block", token, type, payload },
      "*",
    );
  }

  function project(a, b, z) {
    return [a - b, (a + b) / 2 - z];
  }

  function recordShop(hit) {
    shopHits.push(hit);
  }

  window.PIXEL_MY_BLOCK_SHOPS = shopHits;
  window.pixelMyBlock = {
    recordShop,
    shops: shopHits,
  };

  locate = function patchedLocate(id) {
    const hold = paused;
    seek(id, time, mood);
    paused = hold;
    labels();
  };

  const originalTouch = touch;
  touch = function patchedTouch(x, y) {
    let guy = null;
    let best = 28;
    for (const p of walkers) {
      if (!p.open) continue;
      const d = hypot(p.x - x, (p.y - y) * 0.78);
      if (d < best) {
        guy = p;
        best = d;
      }
    }
    if (guy) return originalTouch(x, y);

    const door = CITY.doors.find(
      (d) => hypot(d.a - d.b - x, (d.a + d.b) / 2 - y - 31) < 40,
    );
    if (door) {
      originalTouch(x, y);
      const place = matchPlace(door.name, door.a, door.b);
      if (place) send("shop", { id: place.id, name: place.name });
      return;
    }

    const shop = hitShop(x, y);
    if (shop) {
      const doorMatch = CITY.doors.find(
        (d) => hypot(d.a - shop.a, d.b - shop.b) < 80 || d.name === shop.sign,
      );
      if (doorMatch) {
        touchDoor(doorMatch, time);
        paused = false;
        labels();
      }
      send("shop", { id: shop.id, name: shop.name });
      return;
    }

    return originalTouch(x, y);
  };

  function matchPlace(name, a, b) {
    const places = PLAN.places || [];
    const byName = places.find(
      (p) => p.name === name || p.id === String(name).toLowerCase(),
    );
    if (byName) return byName;
    let best = null;
    let dist = 90;
    for (const place of places) {
      const d = hypot(place.at[0] - a, place.at[1] - b);
      if (d < dist) {
        dist = d;
        best = place;
      }
    }
    return best;
  }

  function hitShop(x, y) {
    for (let i = shopHits.length - 1; i >= 0; i--) {
      const hit = shopHits[i];
      if (x >= hit.x0 && x <= hit.x1 && y >= hit.y0 && y <= hit.y1) return hit;
    }
    const places = PLAN.places || [];
    let best = null;
    let dist = 70;
    for (const place of places) {
      const [px, py] = project(place.at[0], place.at[1], place.at[2] || 0);
      const d = hypot(px - x, py - y);
      if (d < dist) {
        dist = d;
        best = {
          id: place.id,
          name: place.name,
          a: place.at[0],
          b: place.at[1],
          sign: place.name,
        };
      }
    }
    return best;
  }

  function setMood(next) {
    mood = next === 1 ? 1 : 0;
    dirty = true;
    labels();
  }

  function setPaused(next) {
    paused = Boolean(next);
    labels();
  }

  function resetView() {
    following = null;
    locate(PLAN.start || PLAN.places[0].id);
  }

  function lookAt(id) {
    const hold = paused;
    locate(id);
    paused = hold;
    labels();
  }

  window.addEventListener("message", (event) => {
    if (!parentOk(event)) return;
    const data = event.data;
    if (!data || data.source !== "pixel-my-block-parent") return;
    if (token && data.token !== token) return;
    const type = data.type;
    const payload = data.payload || {};
    switch (type) {
      case "mood":
        setMood(payload.mood);
        break;
      case "pause":
        setPaused(payload.paused);
        break;
      case "follow":
        follow(payload.key || null);
        break;
      case "zoom":
        magnify(payload.step || 1);
        break;
      case "reset":
        resetView();
        break;
      case "locate":
        if (typeof payload.id === "string") lookAt(payload.id);
        break;
      case "state":
        send("state", {
          mood,
          paused,
          following,
          zoom: cam.zoom,
        });
        break;
      default:
        break;
    }
  });

  const waitReady = () => {
    if (window.atlas && loaded) {
      send("ready", {
        title: PLAN.title,
        start: PLAN.start,
        places: (PLAN.places || []).map((p) => ({ id: p.id, name: p.name })),
      });
      return;
    }
    requestAnimationFrame(waitReady);
  };
  waitReady();
})();
