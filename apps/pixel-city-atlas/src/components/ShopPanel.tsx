import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import type { GeneratedScene, SampleScene } from "@/scene/schema.ts";

type PlaceLike = {
  id: string;
  name: string;
  signature?: string;
  fiction?: boolean;
};

type ShopPanelProps = {
  scene: GeneratedScene | SampleScene;
  selectedId: string | null;
  jsonOpen: boolean;
  onToggleJson: () => void;
  onSelect: (id: string) => void;
};

function placesOf(scene: GeneratedScene | SampleScene): PlaceLike[] {
  if (!Array.isArray(scene.places)) return [];
  return scene.places.flatMap((place) => {
    if (!place || typeof place !== "object") return [];
    const record = place as Record<string, unknown>;
    if (typeof record.id !== "string" || typeof record.name !== "string") return [];
    return [
      {
        id: record.id,
        name: record.name,
        signature: typeof record.signature === "string" ? record.signature : undefined,
        fiction: record.fiction === true,
      },
    ];
  });
}

export function ShopPanel({
  scene,
  selectedId,
  jsonOpen,
  onToggleJson,
  onSelect,
}: ShopPanelProps) {
  const places = placesOf(scene);
  const selected = places.find((place) => place.id === selectedId) ?? null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <Card size="sm">
        <CardHeader>
          <CardTitle>Shops and landmarks</CardTitle>
          <CardDescription>Select a place to move the camera and open its card.</CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            <div className="flex flex-col gap-1 pr-2">
              {places.map((place) => (
                <Button
                  key={place.id}
                  type="button"
                  variant={place.id === selectedId ? "default" : "outline"}
                  className="justify-start"
                  onClick={() => onSelect(place.id)}
                >
                  {place.name}
                </Button>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {selected ? (
        <Card size="sm" data-testid="shop-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <CardTitle>{selected.name}</CardTitle>
              <Badge variant="secondary">
                {selected.id === "landmark" ? "Landmark" : "Fictional shop"}
              </Badge>
            </div>
            <CardDescription>
              {selected.signature ?? "A place in this pixel city."}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      <Separator />

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <Button type="button" variant="outline" onClick={onToggleJson}>
          {jsonOpen ? "Hide street plan JSON" : "Show street plan JSON"}
        </Button>
        {jsonOpen ? (
          <ScrollArea className="min-h-40 flex-1 rounded-none ring-1 ring-foreground/10">
            <pre
              data-testid="street-plan-json"
              className="p-3 text-[11px] leading-relaxed whitespace-pre-wrap"
            >
              {JSON.stringify(scene, null, 2)}
            </pre>
          </ScrollArea>
        ) : null}
      </div>
    </div>
  );
}
