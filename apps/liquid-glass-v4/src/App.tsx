import { CalendarBlank, Pulse, SquaresFour } from "@phosphor-icons/react"
import { createDateInputController } from "@ui-sdk/react/date-input"
import { useEffect, useMemo, useRef, useState } from "react"
import { BackdropLayer } from "@/components/backdrops"
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
  GlassTabs,
} from "@/components/liquid-glass"
import { GlassDateReel } from "@/components/liquid-glass/glass-date-reel"
import { GlassSlideToConfirm } from "@/components/liquid-glass/glass-slide-to-confirm"
import { GlassTabBar, GlassTabBarPanel } from "@/components/liquid-glass/glass-tab-bar"
import { GlassToaster, toast } from "@/components/liquid-glass/glass-toast"
import { useGlassReady } from "@/hooks/use-glass-ready"
import {
  BACKDROPS,
  MATERIALS,
  deployAction,
  formatReelValue,
  materialProps,
  roundToMinuteStep,
  toLocalIso,
  tomorrowAtNine,
  type BackdropId,
  type MaterialId,
  type SectionId,
} from "@/lib/deck-state"

const RANGE_OPTIONS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
] as const

type RangeId = (typeof RANGE_OPTIONS)[number]["value"]

const TAB_ITEMS = [
  { value: "deck" as const, label: "Deck", icon: <SquaresFour /> },
  { value: "schedule" as const, label: "Schedule", icon: <CalendarBlank /> },
  { value: "activity" as const, label: "Activity", icon: <Pulse /> },
]

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export default function App() {
  const [backdrop, setBackdrop] = useState<BackdropId>("mesh")
  const [material, setMaterial] = useState<MaterialId>("clear")
  const [section, setSection] = useState<SectionId>("deck")
  const [range, setRange] = useState<RangeId>("week")
  const [deployRun, setDeployRun] = useState(0)
  const [failNext, setFailNext] = useState(false)
  const [reelValue, setReelValue] = useState(() => toLocalIso(roundToMinuteStep(new Date(), 5)))
  const [activity, setActivity] = useState<string[]>(["Deck ready"])
  const reelController = useMemo(() => createDateInputController(), [])
  const previousSection = useRef<SectionId | null>(null)
  const glassReady = useGlassReady()
  const glass = materialProps(material)
  const tintClass = glass.className

  const note = (line: string) => {
    setActivity((prev) => [line, ...prev].slice(0, 8))
  }

  const onSection = (next: SectionId) => {
    setSection(next)
  }

  useEffect(() => {
    const previous = previousSection.current
    previousSection.current = section
    if (previous === null || previous === section) {
      return
    }
    document.getElementById(`panel-${section}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }, [section])

  return (
    <div className="deck-shell">
      <BackdropLayer backdrop={backdrop} />

      <header className="deck-header">
        <div className="deck-title-row">
          <h1>Tactile Control Deck</h1>
          <span className="deck-badge">Real Liquid Glass UI v4 · MIT</span>
        </div>
        <div className="deck-header-controls">
          <div className="deck-control-stack">
            <span className="verb-label">Backdrop</span>
            <GlassTabs
              aria-label="Backdrop"
              size="sm"
              value={backdrop}
              onValueChange={setBackdrop}
              options={BACKDROPS}
            />
          </div>
          <div className="deck-control-stack">
            <span className="verb-label">Material</span>
            <GlassTabs
              aria-label="Material"
              size="sm"
              value={material}
              onValueChange={setMaterial}
              options={MATERIALS}
            />
          </div>
        </div>
      </header>

      <GlassTabBar
        aria-label="Deck sections"
        items={TAB_ITEMS}
        value={section}
        onValueChange={onSection}
        live
        className="deck-tab-bar"
      >
        <GlassTabBarPanel value="deck" id="panel-deck" className="deck-panel">
          <div className="deck-grid">
            <GlassCard live material={glass.material} className={`deck-card ${tintClass ?? ""}`}>
              <p className="verb-label">Merge · GlassActionButton</p>
              <GlassActionButton
                material={glass.material}
                className={tintClass}
                pendingLabel="Deploying"
                successLabel="Deployed"
                errorLabel="Deploy failed, press to retry"
                resetKey={deployRun}
                onAction={() => {
                  const fail = failNext
                  note("Deploy started")
                  return deployAction({ fail, ms: 1600 })().then(
                    () => {
                      note("Deployed")
                    },
                    (error: unknown) => {
                      note("Deploy failed")
                      throw error
                    },
                  )
                }}
              >
                Deploy
              </GlassActionButton>
              <div className="deck-row">
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setDeployRun((n) => n + 1)
                    note("Deploy reset")
                  }}
                >
                  Start over
                </button>
                <label className="switch-label">
                  <input
                    type="checkbox"
                    checked={failNext}
                    onChange={(event) => setFailNext(event.target.checked)}
                  />
                  Simulate failure
                </label>
              </div>
            </GlassCard>

            <GlassCard live material={glass.material} className={`deck-card ${tintClass ?? ""}`}>
              <p className="verb-label">Travel · GlassTabs</p>
              <GlassTabs
                aria-label="Range"
                value={range}
                onValueChange={setRange}
                options={[...RANGE_OPTIONS]}
              />
              <p className="deck-readout">Showing {range}</p>
            </GlassCard>

            <GlassCard live material={glass.material} className={`deck-card ${tintClass ?? ""}`}>
              <p className="verb-label">Drag · GlassSlideToConfirm</p>
              <GlassSlideToConfirm
                pendingLabel="Launching"
                successLabel="Launched"
                resetAfter={3000}
                className="w-full"
                onConfirm={() => {
                  note("Launch confirmed")
                  return wait(1200)
                }}
              >
                Slide to launch
              </GlassSlideToConfirm>
            </GlassCard>

            <GlassCard live material={glass.material} className={`deck-card ${tintClass ?? ""}`}>
              <p className="verb-label">Spin · GlassDateReel</p>
              <GlassDateReel
                mode="datetime"
                minuteStep={5}
                intro={false}
                aria-label="Launch at"
                value={reelValue}
                controller={reelController}
                onValueChange={(value) => {
                  if (value) setReelValue(value)
                }}
              />
              <p className="deck-readout">{formatReelValue(reelValue) || "Pick a launch time"}</p>
              <GlassButton
                size="sm"
                material={glass.material}
                className={tintClass}
                onClick={() => {
                  const next = tomorrowAtNine()
                  reelController.setValue(next)
                  setReelValue(next)
                }}
              >
                Tomorrow, 9:00
              </GlassButton>
            </GlassCard>

            <GlassCard live material={glass.material} className={`deck-card ${tintClass ?? ""}`}>
              <p className="verb-label">Arrive · GlassToaster</p>
              <div className="deck-row wrap">
                <GlassButton
                  size="sm"
                  material={glass.material}
                  className={tintClass}
                  onClick={() => {
                    toast("Deck notified", {
                      description: "Controls are live on this page.",
                      action: {
                        label: "Undo",
                        onAction: () => toast("Notification undone"),
                      },
                    })
                    note("Notify toast")
                  }}
                >
                  Notify
                </GlassButton>
                <GlassButton
                  size="sm"
                  material={glass.material}
                  className={tintClass}
                  onClick={() => {
                    toast.success("Launch window saved")
                    note("Success toast")
                  }}
                >
                  Success
                </GlassButton>
                <GlassButton
                  size="sm"
                  material={glass.material}
                  className={tintClass}
                  onClick={() => {
                    toast.promise(wait(1500).then(() => "Range synced"), {
                      loading: "Syncing range…",
                      success: "Range synced",
                      error: "Sync failed",
                    })
                    note("Promise toast")
                  }}
                >
                  Promise
                </GlassButton>
              </div>
            </GlassCard>

            <div className="hold-stack">
              <p className="verb-label">Hold · GlassCard</p>
              <GlassCard live className="hold-card">
                <p className="hold-title">Status</p>
                <p>Backdrop {backdrop}</p>
                <p>Material {material}</p>
              </GlassCard>
              <GlassCard live surface="clear" className="hold-card hold-card-clear">
                <p className="hold-title">Clear rim</p>
                <p>Live refraction over the moving backdrop.</p>
              </GlassCard>
            </div>
          </div>
        </GlassTabBarPanel>

        <GlassTabBarPanel value="schedule" id="panel-schedule" className="deck-panel">
          <GlassCard live material={glass.material} className={`deck-card schedule-card ${tintClass ?? ""}`}>
            <p className="verb-label">Schedule</p>
            <p className="deck-readout">Range: {range}</p>
            <p className="deck-readout">Launch at: {formatReelValue(reelValue)}</p>
            <p>The date reel and range tabs on Deck set this window.</p>
          </GlassCard>
        </GlassTabBarPanel>

        <GlassTabBarPanel value="activity" id="panel-activity" className="deck-panel">
          <GlassCard live material={glass.material} className={`deck-card schedule-card ${tintClass ?? ""}`}>
            <p className="verb-label">Activity</p>
            <ul className="activity-list">
              {activity.map((line, index) => (
                <li key={`${line}-${index}`}>{line}</li>
              ))}
            </ul>
          </GlassCard>
        </GlassTabBarPanel>
      </GlassTabBar>

      <p className="status-line" data-testid="status-line">
        Backdrop {backdrop} · Material {material} ·{" "}
        {glassReady ? "WebGL2 glass drew" : "WebGL2 glass waiting"}
      </p>
      <footer className="deck-footer">
        Glass components by Liquid Glass UI (Bilal Abdullah Gürşen), MIT. Backdrops are generated locally.
      </footer>

      <GlassToaster side="bottom" align="end" />
    </div>
  )
}
