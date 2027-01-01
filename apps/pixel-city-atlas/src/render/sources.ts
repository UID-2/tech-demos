import art from "../../vendor/pixel-city-atlas/assets/studio/art.js?raw";
import pixel from "../../vendor/pixel-city-atlas/assets/studio/pixel.js?raw";
import people from "../../vendor/pixel-city-atlas/assets/studio/people.js?raw";
import trees from "../../vendor/pixel-city-atlas/assets/studio/trees.js?raw";
import buildings from "../../vendor/pixel-city-atlas/assets/studio/buildings.js?raw";
import vehicles from "../../vendor/pixel-city-atlas/assets/studio/vehicles.js?raw";
import streets from "../../vendor/pixel-city-atlas/assets/studio/streets.js?raw";
import doors from "../../vendor/pixel-city-atlas/assets/studio/doors.js?raw";
import water from "../../vendor/pixel-city-atlas/assets/studio/water.js?raw";
import depth from "../../vendor/pixel-city-atlas/assets/studio/depth.js?raw";
import wildlife from "../../vendor/pixel-city-atlas/assets/studio/wildlife.js?raw";
import cruise from "../../vendor/pixel-city-atlas/assets/studio/cruise.js?raw";
import spill from "../../vendor/pixel-city-atlas/assets/studio/spill.js?raw";
import district from "../../vendor/pixel-city-atlas/assets/studio/district.js?raw";
import scene from "../../vendor/pixel-city-atlas/assets/studio/scene.js?raw";
import world from "../../vendor/pixel-city-atlas/assets/studio/world.js?raw";
import engine from "../../vendor/pixel-city-atlas/assets/studio/engine.js?raw";
import routes from "../../vendor/pixel-city-atlas/assets/studio/routes.js?raw";
import controls from "../../vendor/pixel-city-atlas/assets/studio/controls.js?raw";
import shell from "../../vendor/pixel-city-atlas/assets/studio/shell.html?raw";
import lunaScene from "../../vendor/pixel-city-atlas/references/cinema-example.js?raw";
import license from "../../vendor/pixel-city-atlas/LICENSE?raw";
import nb3Licenses from "../../vendor/pixel-city-atlas/assets/studio/NB3-LICENSES.txt?raw";
import generatedScene from "./generated-scene.js?raw";
import bridge from "./bridge.js?raw";
import type { VendorSources } from "./assemble.ts";

export const vendorSources: VendorSources = {
  shell,
  modules: {
    art,
    pixel,
    people,
    trees,
    buildings,
    vehicles,
    streets,
    doors,
    water,
    depth,
    wildlife,
    cruise,
    spill,
    district,
    scene,
    world,
    engine,
    routes,
    controls,
  },
  lunaScene,
  tidewickScene: scene,
  generatedScene,
  bridge,
  license,
  nb3Licenses,
};
