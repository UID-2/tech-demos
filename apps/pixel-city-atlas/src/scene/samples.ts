import lunaPlan from "../../vendor/pixel-city-atlas/references/cinema-plan.json";
import tidewickPlan from "../../vendor/pixel-city-atlas/assets/studio/plan.json";
import type { SampleScene } from "./schema.ts";

export const LUNA_PLAN = lunaPlan as SampleScene;
export const TIDEWICK_PLAN = tidewickPlan as SampleScene;

export const SAMPLE_PLANS = {
  luna: LUNA_PLAN,
  tidewick: TIDEWICK_PLAN,
};
