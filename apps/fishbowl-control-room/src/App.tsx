import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ButtonControl } from "@/fishbowl/ButtonControl";
import { CheckboxControl } from "@/fishbowl/CheckboxControl";
import { DeleteControl } from "@/fishbowl/DeleteControl";
import type { FishbowlElement } from "@/fishbowl/fishbowl";
import { waitForFishbowl } from "@/fishbowl/loadFishbowl";
import { ProgressControl } from "@/fishbowl/ProgressControl";
import { SearchControl } from "@/fishbowl/SearchControl";
import { SliderControl } from "@/fishbowl/SliderControl";
import { StepperControl } from "@/fishbowl/StepperControl";
import { SwitchControl } from "@/fishbowl/SwitchControl";
import { TabsControl } from "@/fishbowl/TabsControl";
import {
  CARE_IDS,
  CARE_LABELS,
  SCENE_NAMES,
  careCount,
  createDeskState,
  deskReducer,
  DEFAULT_SNAPSHOT,
  type CareId,
  type DeskSnapshot,
} from "@/state/desk";
import { filterCatalog, type CatalogItem, type SceneIndex } from "@/state/presets";

const SCENES: { name: string; blurb: string }[] = [
  {
    name: "Reef",
    blurb: "Warm sun on branching coral. The glass picks up a pale aqua page.",
  },
  {
    name: "Kelp",
    blurb: "Tall green ribbons and slower light. The page leans olive.",
  },
  {
    name: "Lagoon",
    blurb: "Shallow turquoise water over pale sand. The page cools toward teal.",
  },
];

function applySnapshotToElements(
  snap: DeskSnapshot,
  refs: {
    lights: FishbowlElement | null;
    stepper: FishbowlElement | null;
    slider: FishbowlElement | null;
    search: FishbowlElement | null;
    tabs: FishbowlElement | null;
    care: Record<CareId, FishbowlElement | null>;
    progress: FishbowlElement | null;
  },
) {
  if (refs.lights) refs.lights.checked = snap.lightsOn;
  if (refs.stepper) refs.stepper.value = snap.population;
  if (refs.slider) refs.slider.value = snap.clarity;
  if (refs.search) refs.search.value = snap.query;
  if (refs.tabs) refs.tabs.value = snap.scene;
  for (const id of CARE_IDS) {
    const el = refs.care[id];
    if (el) el.checked = snap.care[id];
  }
  if (refs.progress) {
    refs.progress.max = 3;
    refs.progress.value = careCount(snap.care);
  }
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(false);
  const [state, dispatch] = useReducer(deskReducer, undefined, createDeskState);
  const feedTimer = useRef<number | null>(null);
  const snapshotRef = useRef<DeskSnapshot | null>(null);
  snapshotRef.current = state.snapshot;

  const lightsRef = useRef<FishbowlElement | null>(null);
  const stepperRef = useRef<FishbowlElement | null>(null);
  const sliderRef = useRef<FishbowlElement | null>(null);
  const searchRef = useRef<FishbowlElement | null>(null);
  const tabsRef = useRef<FishbowlElement | null>(null);
  const feedBoxRef = useRef<FishbowlElement | null>(null);
  const waterBoxRef = useRef<FishbowlElement | null>(null);
  const filterBoxRef = useRef<FishbowlElement | null>(null);
  const buttonRef = useRef<FishbowlElement | null>(null);
  const progressRef = useRef<FishbowlElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    waitForFishbowl().then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    if (!ready) return;
    applySnapshotToElements(DEFAULT_SNAPSHOT, {
      lights: lightsRef.current,
      stepper: stepperRef.current,
      slider: sliderRef.current,
      search: searchRef.current,
      tabs: tabsRef.current,
      care: {
        feed: feedBoxRef.current,
        water: waterBoxRef.current,
        filter: filterBoxRef.current,
      },
      progress: progressRef.current,
    });
  }, [ready]);

  useEffect(() => {
    document.documentElement.dataset.scene = String(state.scene);
  }, [state.scene]);

  useEffect(() => {
    if (window.Fishbowl) window.Fishbowl.muted = muted;
  }, [muted, ready]);

  useEffect(() => {
    return () => {
      if (feedTimer.current !== null) window.clearTimeout(feedTimer.current);
    };
  }, []);

  const done = careCount(state.care);
  const matches = filterCatalog(state.query);
  const scene = SCENES[state.scene] ?? SCENES[0];
  const waterMix = Math.max(0, Math.min(100, state.clarity));

  function elementRefs() {
    return {
      lights: lightsRef.current,
      stepper: stepperRef.current,
      slider: sliderRef.current,
      search: searchRef.current,
      tabs: tabsRef.current,
      care: {
        feed: feedBoxRef.current,
        water: waterBoxRef.current,
        filter: filterBoxRef.current,
      },
      progress: progressRef.current,
    };
  }

  function applyPreset(item: CatalogItem) {
    if (!item.apply) return;
    dispatch({ type: "preset", name: item.name, apply: item.apply });
    applySnapshotToElements(
      {
        lightsOn: item.apply.lightsOn,
        population: item.apply.population,
        clarity: item.apply.clarity,
        scene: item.apply.scene,
        query: state.query,
        care: state.care,
      },
      elementRefs(),
    );
  }

  function startFeed() {
    if (state.feeding) return;
    dispatch({ type: "feed-start" });
    const button = buttonRef.current;
    if (button) button.busy = true;
    if (feedTimer.current !== null) window.clearTimeout(feedTimer.current);
    feedTimer.current = window.setTimeout(() => {
      if (buttonRef.current) buttonRef.current.busy = false;
      feedTimer.current = null;
    }, 3000);
  }

  function finishFeed() {
    dispatch({ type: "feed-done" });
    if (feedBoxRef.current) feedBoxRef.current.checked = true;
  }

  function resetDesk() {
    if (feedTimer.current !== null) {
      window.clearTimeout(feedTimer.current);
      feedTimer.current = null;
    }
    if (buttonRef.current) buttonRef.current.busy = false;
    dispatch({ type: "reset" });
    applySnapshotToElements(DEFAULT_SNAPSHOT, elementRefs());
  }

  function undoDesk() {
    const snap = snapshotRef.current;
    dispatch({ type: "undo" });
    if (snap) applySnapshotToElements(snap, elementRefs());
  }

  return (
    <div className="desk-shell min-h-svh">
      <header className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-6 py-8 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-xs tracking-[0.2em] uppercase opacity-70">Single-user desk</p>
          <h1 className="font-heading text-2xl font-medium">Aquarium Control Room</h1>
          <p className="max-w-xl text-sm opacity-80">
            Nine Fishbowl UI tanks run the lights, population, clarity, scenes, search, care list,
            feeding, progress, and hold-to-reset.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" data-readout="lights">
            {state.lightsOn ? "Day" : "Night"}
          </Badge>
          <Badge variant="outline" data-readout="population">
            {state.population} goldfish
          </Badge>
          <Badge variant="outline" data-readout="clarity">
            Clarity {state.clarity}%
          </Badge>
          <Badge variant="secondary" data-readout="scene">
            {SCENE_NAMES[state.scene]}
          </Badge>
          <Button
            type="button"
            variant="outline"
            onClick={() => setMuted((value) => !value)}
            data-sound-toggle=""
          >
            {muted ? "Sound off" : "Sound on"}
          </Button>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-10 px-6 pb-16 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <section className="grid gap-12">
          {!ready ? (
            <p className="text-sm opacity-70">Filling the tanks…</p>
          ) : (
            <>
              <div className="control-slot">
                <div className="mb-3 flex items-center gap-3">
                  <Label>Tank lights</Label>
                  <span className="text-xs opacity-70">{state.lightsOn ? "Day" : "Night"}</span>
                </div>
                <SwitchControl ref={lightsRef} onCheckedChange={(checked) => dispatch({ type: "lights", checked })} />
              </div>

              <div className="control-slot">
                <div className="mb-3 flex items-center gap-3">
                  <Label>Population</Label>
                  <span className="text-xs opacity-70" data-readout="population-copy">
                    {state.population} goldfish
                  </span>
                </div>
                <StepperControl
                  ref={stepperRef}
                  onValueChange={(value) => dispatch({ type: "population", value })}
                />
              </div>

              <div className="control-slot">
                <div className="mb-3 flex items-center gap-3">
                  <Label>Water clarity</Label>
                  <span className="text-xs opacity-70" data-readout="clarity-copy">
                    Clarity {state.clarity}%
                  </span>
                  <span
                    className="inline-block size-4 rounded-full ring-1 ring-foreground/20"
                    style={{
                      background: `color-mix(in srgb, #7a8f3a ${100 - waterMix}%, #7ec8d4 ${waterMix}%)`,
                    }}
                    aria-hidden="true"
                  />
                </div>
                <SliderControl
                  ref={sliderRef}
                  onInput={(value) => dispatch({ type: "clarity", value, event: "input" })}
                  onChange={(value) => dispatch({ type: "clarity", value, event: "change" })}
                />
              </div>

              <div className="control-slot">
                <div className="mb-3">
                  <Label>Scene</Label>
                </div>
                <TabsControl
                  ref={tabsRef}
                  onSceneChange={(value: SceneIndex, label: string) =>
                    dispatch({ type: "scene", value, label })
                  }
                />
                <div
                  className="mt-8 max-w-lg"
                  role="tabpanel"
                  aria-label={`${scene.name} scene`}
                >
                  <h2 className="text-sm font-medium">{scene.name}</h2>
                  <p className="mt-1 text-sm opacity-80">{scene.blurb}</p>
                </div>
              </div>

              <div className="control-slot">
                <div className="mb-3">
                  <Label>Presets and care notes</Label>
                </div>
                <SearchControl
                  ref={searchRef}
                  onInput={(value) => dispatch({ type: "query", value })}
                  onSearch={(value) => dispatch({ type: "search", value })}
                />
                <ul className="mt-8 grid max-w-xl gap-2" data-catalog="">
                  {matches.length === 0 ? (
                    <li className="text-sm opacity-70">No presets or notes match.</li>
                  ) : (
                    matches.map((item) => (
                      <li key={item.id}>
                        {item.kind === "preset" ? (
                          <button
                            type="button"
                            className="w-full rounded-none border border-foreground/10 px-3 py-2 text-left text-sm hover:bg-foreground/5"
                            onClick={() => applyPreset(item)}
                          >
                            <span className="font-medium">{item.name}</span>
                            <span className="mt-1 block text-xs opacity-70">{item.text}</span>
                          </button>
                        ) : (
                          <div className="px-3 py-2 text-sm">
                            <span className="font-medium">{item.name}</span>
                            <span className="mt-1 block text-xs opacity-70">{item.text}</span>
                          </div>
                        )}
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="control-slot grid gap-8">
                <Label>Daily care</Label>
                <CheckboxControl
                  ref={feedBoxRef}
                  onCheckedChange={(checked) => dispatch({ type: "care", id: "feed", checked })}
                >
                  {CARE_LABELS.feed}
                </CheckboxControl>
                <CheckboxControl
                  ref={waterBoxRef}
                  onCheckedChange={(checked) => dispatch({ type: "care", id: "water", checked })}
                >
                  {CARE_LABELS.water}
                </CheckboxControl>
                <CheckboxControl
                  ref={filterBoxRef}
                  onCheckedChange={(checked) => dispatch({ type: "care", id: "filter", checked })}
                >
                  {CARE_LABELS.filter}
                </CheckboxControl>
              </div>

              <div className="control-slot">
                <div className="mb-3">
                  <Label>Feed</Label>
                </div>
                <ButtonControl ref={buttonRef} onPress={startFeed} onDone={finishFeed} />
              </div>

              <div className="control-slot">
                <div className="mb-3 flex items-center gap-3">
                  <Label>Care progress</Label>
                  <span className="text-xs opacity-70" data-readout="care">
                    {done} of 3
                  </span>
                </div>
                <ProgressControl
                  ref={progressRef}
                  value={done}
                  onComplete={() => dispatch({ type: "progress-complete" })}
                />
              </div>

              <div className="control-slot pb-16">
                <div className="mb-3">
                  <Label>Reset desk</Label>
                </div>
                <DeleteControl onConfirm={resetDesk} onUndo={undoDesk} />
              </div>
            </>
          )}
        </section>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Event log</CardTitle>
              <CardDescription>Last 12 Fishbowl events, newest first.</CardDescription>
            </CardHeader>
            <CardContent>
              <ol className="grid gap-2" data-event-log="">
                {state.log.length === 0 ? (
                  <li className="text-muted-foreground">Use a tank to record an event.</li>
                ) : (
                  state.log.map((entry) => (
                    <li key={entry.id} className="border-b border-foreground/10 pb-2 last:border-0">
                      <span className="font-medium">{entry.control}</span>
                      <span className="opacity-70"> · {entry.event}</span>
                      <div className="opacity-80">{entry.value || "—"}</div>
                    </li>
                  ))
                )}
              </ol>
            </CardContent>
          </Card>
        </aside>
      </main>

      <Separator />
      <footer className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-6 py-6 text-xs opacity-80">
        <p>Fishbowl UI by Justin Finkelman (MIT)</p>
        <p>SFX by elevenlabs.io</p>
      </footer>
    </div>
  );
}
