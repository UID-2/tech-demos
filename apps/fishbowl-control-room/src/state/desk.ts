import type { PresetApply, SceneIndex } from "./presets";

export const LOG_LIMIT = 12;
export const CARE_IDS = ["feed", "water", "filter"] as const;
export type CareId = (typeof CARE_IDS)[number];

export const CARE_LABELS: Record<CareId, string> = {
  feed: "Feed the fish",
  water: "Change a third of the water",
  filter: "Check the filter",
};

export const SCENE_NAMES = ["Reef", "Kelp", "Lagoon"] as const;

export type CareState = Record<CareId, boolean>;

export type DeskSnapshot = {
  lightsOn: boolean;
  population: number;
  clarity: number;
  scene: SceneIndex;
  query: string;
  care: CareState;
};

export type LogEntry = {
  id: number;
  control: string;
  event: string;
  value: string;
};

export type DeskState = DeskSnapshot & {
  feeding: boolean;
  snapshot: DeskSnapshot | null;
  log: LogEntry[];
  nextLogId: number;
};

export const DEFAULT_CARE: CareState = {
  feed: false,
  water: false,
  filter: false,
};

export const DEFAULT_SNAPSHOT: DeskSnapshot = {
  lightsOn: true,
  population: 3,
  clarity: 35,
  scene: 0,
  query: "",
  care: { ...DEFAULT_CARE },
};

export function createDeskState(): DeskState {
  return {
    ...DEFAULT_SNAPSHOT,
    care: { ...DEFAULT_CARE },
    feeding: false,
    snapshot: null,
    log: [],
    nextLogId: 1,
  };
}

export function careCount(care: CareState): number {
  return CARE_IDS.filter((id) => care[id]).length;
}

export function snapshotDesk(state: DeskState): DeskSnapshot {
  return {
    lightsOn: state.lightsOn,
    population: state.population,
    clarity: state.clarity,
    scene: state.scene,
    query: state.query,
    care: { ...state.care },
  };
}

function pushLog(state: DeskState, control: string, event: string, value: string): DeskState {
  const entry: LogEntry = {
    id: state.nextLogId,
    control,
    event,
    value,
  };
  return {
    ...state,
    log: [entry, ...state.log].slice(0, LOG_LIMIT),
    nextLogId: state.nextLogId + 1,
  };
}

function applySnapshot(state: DeskState, snap: DeskSnapshot): DeskState {
  return {
    ...state,
    lightsOn: snap.lightsOn,
    population: snap.population,
    clarity: snap.clarity,
    scene: snap.scene,
    query: snap.query,
    care: { ...snap.care },
    feeding: false,
  };
}

export type DeskAction =
  | { type: "lights"; checked: boolean }
  | { type: "population"; value: number }
  | { type: "clarity"; value: number; event: "input" | "change" }
  | { type: "scene"; value: SceneIndex; label: string }
  | { type: "query"; value: string }
  | { type: "search"; value: string }
  | { type: "care"; id: CareId; checked: boolean }
  | { type: "feed-start" }
  | { type: "feed-done" }
  | { type: "progress-complete" }
  | { type: "preset"; name: string; apply: PresetApply }
  | { type: "reset" }
  | { type: "undo" }
  | { type: "log"; control: string; event: string; value: string };

export function deskReducer(state: DeskState, action: DeskAction): DeskState {
  switch (action.type) {
    case "lights":
      return pushLog(
        { ...state, lightsOn: action.checked },
        "switch",
        "change",
        action.checked ? "day" : "night",
      );
    case "population":
      return pushLog(
        { ...state, population: action.value },
        "stepper",
        "change",
        String(action.value),
      );
    case "clarity":
      return pushLog(
        { ...state, clarity: action.value },
        "slider",
        action.event,
        String(action.value),
      );
    case "scene":
      return pushLog(
        { ...state, scene: action.value },
        "tabs",
        "change",
        action.label,
      );
    case "query":
      return pushLog({ ...state, query: action.value }, "search", "input", action.value);
    case "search":
      return pushLog({ ...state, query: action.value }, "search", "search", action.value);
    case "care":
      return pushLog(
        { ...state, care: { ...state.care, [action.id]: action.checked } },
        "checkbox",
        "change",
        `${CARE_LABELS[action.id]}: ${action.checked ? "done" : "open"}`,
      );
    case "feed-start":
      return pushLog({ ...state, feeding: true }, "button", "click", "Feed");
    case "feed-done":
      return pushLog(
        {
          ...state,
          feeding: false,
          care: { ...state.care, feed: true },
        },
        "button",
        "done",
        "Feed the fish",
      );
    case "progress-complete":
      return pushLog(state, "progress", "complete", "3 of 3");
    case "preset":
      return pushLog(
        {
          ...state,
          scene: action.apply.scene,
          population: action.apply.population,
          clarity: action.apply.clarity,
          lightsOn: action.apply.lightsOn,
        },
        "preset",
        "apply",
        action.name,
      );
    case "reset":
      return pushLog(
        {
          ...applySnapshot(state, DEFAULT_SNAPSHOT),
          snapshot: snapshotDesk(state),
        },
        "delete",
        "confirm",
        "desk reset",
      );
    case "undo": {
      if (!state.snapshot) {
        return pushLog(state, "delete", "undo", "nothing to restore");
      }
      return pushLog(applySnapshot(state, state.snapshot), "delete", "undo", "desk restored");
    }
    case "log":
      return pushLog(state, action.control, action.event, action.value);
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
