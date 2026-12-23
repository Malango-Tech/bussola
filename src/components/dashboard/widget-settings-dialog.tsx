"use client";

import { useState } from "react";
import type { ConnectionOption } from "@/components/dashboard/dashboard-canvas";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { LIMIT_CHOICES, RANGE_CHOICES, isMultiSource, optionsFor, scopeValuesFor, type WidgetConfig } from "@/lib/widgets/config";
import { getWidgetDefinition, type WidgetType } from "@/lib/widgets/registry";
import type { CanvasWidgetDto } from "@/lib/widgets/serialize";
import { useWidgetData } from "@/lib/widgets/widget-data-store";

export type WidgetPatch = Pick<CanvasWidgetDto, "title" | "connectionId" | "config">;

/**
 * Everything about one widget that is not its position. The widget's payload
 * decides which controls appear, so none is offered that the data cannot honour.
 */
export function WidgetSettingsDialog({ widget, connections, onClose, onSave }: {
  widget: CanvasWidgetDto;
  connections: ConnectionOption[];
  onClose: () => void;
  onSave: (patch: WidgetPatch) => Promise<boolean>;
}) {
  const type = widget.widgetType as WidgetType;
  const def = getWidgetDefinition(type);
  const options = optionsFor(type);
  const multiSource = isMultiSource(type);

  const [title, setTitle] = useState(widget.title === def?.name ? "" : (widget.title ?? ""));
  const [connectionId, setConnectionId] = useState(widget.connectionId ?? "");
  const [config, setConfig] = useState<WidgetConfig>(widget.config);
  const [saving, setSaving] = useState(false);
  const change = (patch: WidgetConfig) => setConfig((prev) => ({ ...prev, ...patch }));

  // Read through the connection picked here, so scopes follow the chosen account.
  const { data } = useWidgetData(type, connectionId || null);
  const scopes = scopeValuesFor(type, data);
  // A stored scope that no longer exists upstream means "everything"; an empty
  // list only means the data has not loaded, which says nothing about it.
  const scope = config.scope && (scopes.length === 0 || scopes.includes(config.scope)) ? config.scope : undefined;
  const candidates = connections.filter((c) => c.provider === def?.provider);
  // A widget from before sources were explicit has no set, which meant "all".
  const sources = config.connectionIds ?? connections.map((c) => c.id);

  async function save() {
    setSaving(true);
    const ok = await onSave({
      title: title.trim() || null,
      connectionId: connectionId || null,
      config: { ...config, scope, connectionIds: multiSource ? sources : undefined },
    });
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Modal
      onClose={onClose}
      title={`${def?.name ?? "Widget"} settings`}
      description={def?.description}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
        </>
      }
    >
      <Field id="widget-title" label="Title" hint="Leave empty to use the default name.">
        <Input id="widget-title" value={title} placeholder={def?.name} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
      </Field>

      {candidates.length ? (
        <Field id="widget-connection" label="Source">
          <Select
            id="widget-connection"
            value={connectionId}
            onChange={(e) => {
              setConnectionId(e.target.value);
              // A scope belongs to an account the new one has never heard of.
              change({ scope: undefined });
            }}
          >
            <option value="">Default ({candidates[0]!.label})</option>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </Select>
        </Field>
      ) : null}

      {multiSource ? (
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-medium">Sources</legend>
          <div className="rows">
            {connections.map((c) => (
              <label key={c.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="truncate">{c.label}</span>
                <Switch
                  checked={sources.includes(c.id)}
                  aria-label={`Include ${c.label}`}
                  onCheckedChange={(on) => change({ connectionIds: on ? [...sources, c.id] : sources.filter((id) => id !== c.id) })}
                />
              </label>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            {connections.length === 0 ? "Nothing connected yet." : sources.length === 0 ? "No sources selected, so this block will be empty." : "A shared link shows only what is selected here."}
          </p>
        </fieldset>
      ) : null}

      {options.includes("scope") ? (
        <Field id="widget-scope" label="Show only" hint={scopes.length ? undefined : "Fills in once the source has synced."}>
          <Select id="widget-scope" value={scope ?? ""} disabled={!scopes.length} onChange={(e) => change({ scope: e.target.value || undefined })}>
            <option value="">Everything</option>
            {scopes.map((value) => <option key={value} value={value}>{value}</option>)}
          </Select>
        </Field>
      ) : null}

      {options.includes("limit") ? (
        <Field id="widget-limit" label="Rows">
          <Select id="widget-limit" value={config.limit ?? 0} onChange={(e) => change({ limit: Number(e.target.value) || undefined })}>
            <option value={0}>All</option>
            {LIMIT_CHOICES.map((n) => <option key={n} value={n}>{n} rows</option>)}
          </Select>
        </Field>
      ) : null}

      {options.includes("range") ? (
        <Field id="widget-range" label="Time range">
          <Select id="widget-range" value={config.rangeDays ?? 0} onChange={(e) => change({ rangeDays: Number(e.target.value) || undefined })}>
            <option value={0}>Everything the source reports</option>
            {RANGE_CHOICES.map((n) => <option key={n} value={n}>Last {n} days</option>)}
          </Select>
        </Field>
      ) : null}
    </Modal>
  );
}
