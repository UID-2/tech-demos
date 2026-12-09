import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CallControls } from "./components/CallControls.tsx"
import { Captions } from "./components/Captions.tsx"
import { LatencyPanel } from "./components/LatencyPanel.tsx"
import { ModeControls } from "./components/ModeControls.tsx"
import { Timeline } from "./components/Timeline.tsx"
import { useCallSession } from "./session/use-call-session.ts"

const SOURCE_POST = "https://x.com/realamphion/status/2130316384693547288"
const UPSTREAM = "https://github.com/AmphionTeam/AmphionLive"

export default function App() {
  const session = useCallSession()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-6xl flex-col gap-4 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-medium tracking-tight">AmphionLive · Barge-in playground</h1>
          <p className="text-muted-foreground text-xs">
            The model keeps listening while it speaks. A barge-in is the time from your interruption to silence.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={session.mode === "live" ? "default" : "secondary"} data-testid="mode-badge">
            {session.mode === "live" ? "Live" : "Mock"}
          </Badge>
          <a className="text-xs underline underline-offset-4" href={SOURCE_POST} target="_blank" rel="noreferrer">
            Source post
          </a>
          <a className="text-xs underline underline-offset-4" href={UPSTREAM} target="_blank" rel="noreferrer">
            Upstream
          </a>
        </div>
      </header>
      <Separator />
      {session.error ? (
        <Alert variant="destructive">
          <AlertTitle>Call failed</AlertTitle>
          <AlertDescription>{session.error}</AlertDescription>
          {session.mode === "live" ? (
            <AlertAction>
              <Button type="button" size="sm" variant="outline" onClick={session.switchToMock}>
                Switch to Mock
              </Button>
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}
      <ModeControls
        mode={session.mode}
        serverUrl={session.serverUrl}
        credential={session.credential}
        inputSource={session.inputSource}
        locked={session.locked}
        onMode={session.setMode}
        onServerUrl={session.setServerUrl}
        onCredential={session.setCredential}
        onInputSource={session.setInputSource}
      />
      <CallControls
        phase={session.phase}
        statusText={session.statusText}
        speaking={session.speaking}
        onStart={session.start}
        onEnd={session.end}
      />
      <Captions lines={session.captions} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(18rem,0.9fr)]">
        <Timeline
          timelineRef={session.timelineRef}
          bargeRef={session.bargeRef}
          clockRef={session.clockRef}
          simulated={session.simulated}
        />
        <LatencyPanel barges={session.barges} callStart={session.callStart} simulated={session.simulated} />
      </div>
    </main>
  )
}
