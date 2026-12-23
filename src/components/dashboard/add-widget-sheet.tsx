"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { SourceIcon, getSourceMeta } from "@/components/brand/source-icons";
import { ConnectionDialog } from "@/components/connections/connection-dialog";
import { WidgetBody } from "@/components/dashboard/widget-frame";
import { Message } from "@/components/dashboard/widgets/kit";
import { renderSnapshotWidget } from "@/components/dashboard/widgets/renderers";
import type { ConnectionOption } from "@/components/dashboard/dashboard-canvas";
import { useCan } from "@/components/providers/role-provider";
import { Button } from "@/components/ui/button";
import { Input, Switch } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import type { Provider } from "@/lib/providers";
import { demoPayload } from "@/lib/widgets/demo";
import { WIDGET_REGISTRY, type WidgetType } from "@/lib/widgets/registry";
import { isReadThroughType } from "@/lib/widgets/snapshots";

/** What the status board reads. */
const BOARD_SOURCES: Provider[] = ["railway", "netlify", "supabase"];

/** The widget itself on sample data, so what you pick is what you get. */
function Preview({ type, provider }: { type: WidgetType; provider: Provider | "multi" }) {
  if (isReadThroughType(type)) return <WidgetBody type={type} />;
  const demo = demoPayload(provider);
  return demo ? renderSnapshotWidget(type, demo) : <Message title="No preview" />;
}

export function AddWidgetSheet({ connections, onClose, onAdd }: {
  connections: ConnectionOption[];
  onClose: () => void;
  onAdd: (type: WidgetType) => Promise<void>;
}) {
  const router = useRouter();
  const canConnect = useCan("manageConnections");
  const connected = new Set(connections.map((c) => c.provider));
  const live = (provider: Provider | "multi") => (provider === "multi" ? BOARD_SOURCES.some((p) => connected.has(p)) : connected.has(provider));

  const [query, setQuery] = useState("");
  // With nothing connected yet, hiding everything would leave an empty shelf.
  const [showAll, setShowAll] = useState(connected.size === 0);
  const [adding, setAdding] = useState<WidgetType | null>(null);
  const [connecting, setConnecting] = useState<Provider | null>(null);

  const q = query.trim().toLowerCase();
  const matches = WIDGET_REGISTRY.filter(
    (def) => (showAll || live(def.provider)) && `${def.name} ${def.description} ${getSourceMeta(def.provider).title}`.toLowerCase().includes(q),
  );
  const providers = [...new Set(matches.map((def) => def.provider))].sort((a, b) => Number(live(b)) - Number(live(a)));

  async function add(type: WidgetType) {
    setAdding(type);
    await onAdd(type);
    setAdding(null);
  }

  return (
    <Modal sheet onClose={onClose} title="Add widget" description="Previews show sample data.">
      <div className="sticky top-0 z-20 -mt-1 flex items-center gap-4 bg-popover pt-1 pb-3">
        <Input aria-label="Search widgets" placeholder="Search widgets" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="flex shrink-0 items-center gap-2 text-sm">
          <Switch checked={showAll} onCheckedChange={setShowAll} />
          All sources
        </label>
      </div>

      {matches.length === 0 ? <p className="py-12 text-center text-muted-foreground">No widget matches. Try another word, or show all sources.</p> : null}

      {providers.map((provider) => (
        <section key={provider} className="space-y-3 pt-2 [content-visibility:auto]">
          <div className="flex h-8 items-center gap-2.5">
            <SourceIcon provider={provider} className="size-5" decorative />
            <h3 className="flex-1 text-base font-medium">{provider === "multi" ? "Several sources" : getSourceMeta(provider).title}</h3>
            {!live(provider) && provider !== "multi" && canConnect ? (
              <Button size="sm" variant="outline" onClick={() => setConnecting(provider)}>Connect</Button>
            ) : null}
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {matches.filter((def) => def.provider === provider).map((def) => (
              <li key={def.type} className="panel flex flex-col gap-3 p-4">
                <div inert aria-hidden className="flex h-40 flex-col overflow-hidden [zoom:0.75] [&_*]:overflow-hidden">
                  <Preview type={def.type} provider={def.provider} />
                </div>
                <div className="mt-auto flex items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{def.name}</p>
                    <p className="text-xs text-pretty text-muted-foreground">{def.description}</p>
                  </div>
                  <Button size="sm" aria-label={`Add ${def.name}`} disabled={adding !== null} onClick={() => void add(def.type)}>
                    {adding === def.type ? "Adding…" : "Add"}
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {connecting ? (
        <ConnectionDialog
          provider={connecting}
          onClose={() => setConnecting(null)}
          onSaved={() => {
            setConnecting(null);
            router.refresh();
          }}
        />
      ) : null}
    </Modal>
  );
}
