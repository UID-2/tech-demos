import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { CallMode, InputSource } from "../session/use-call-session.ts"

interface ModeControlsProps {
  mode: CallMode
  serverUrl: string
  credential: string
  inputSource: InputSource
  locked: boolean
  onMode: (mode: CallMode) => void
  onServerUrl: (url: string) => void
  onCredential: (credential: string) => void
  onInputSource: (source: InputSource) => void
}

export function ModeControls({
  mode,
  serverUrl,
  credential,
  inputSource,
  locked,
  onMode,
  onServerUrl,
  onCredential,
  onInputSource,
}: ModeControlsProps) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Setup</CardTitle>
        <CardDescription>
          {mode === "mock"
            ? "Mock runs in the browser. Simulated user plays a scripted conversation with two barge-ins and needs no microphone."
            : "Live connects to an AmphionLive server you already have running. The 0.6B model is GPU only."}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label>Mode</Label>
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            spacing={0}
            value={mode}
            disabled={locked}
            onValueChange={(value) => {
              if (value === "mock" || value === "live") onMode(value)
            }}
          >
            <ToggleGroupItem value="mock">Mock</ToggleGroupItem>
            <ToggleGroupItem value="live">Live</ToggleGroupItem>
          </ToggleGroup>
        </div>
        {mode === "live" ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="server-url">Server URL</Label>
              <Input
                id="server-url"
                value={serverUrl}
                disabled={locked}
                placeholder="ws://127.0.0.1:8765"
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => {
                  onServerUrl(event.target.value)
                }}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="credential">Credential</Label>
              <Input
                id="credential"
                type="password"
                value={credential}
                disabled={locked}
                placeholder="Optional access token"
                autoComplete="off"
                onChange={(event) => {
                  onCredential(event.target.value)
                }}
              />
              <p className="text-muted-foreground text-xs">
                Kept in memory for this call only. Browsers cannot set WebSocket headers, so a token is sent as
                access_token.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Label>Input</Label>
            <ToggleGroup
              type="single"
              variant="outline"
              size="sm"
              spacing={0}
              value={inputSource}
              disabled={locked}
              onValueChange={(value) => {
                if (value === "simulated" || value === "microphone") onInputSource(value)
              }}
            >
              <ToggleGroupItem value="simulated">Simulated user</ToggleGroupItem>
              <ToggleGroupItem value="microphone">Microphone</ToggleGroupItem>
            </ToggleGroup>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
