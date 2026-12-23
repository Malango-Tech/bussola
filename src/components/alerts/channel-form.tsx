"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { CHANNEL, type ChannelKind, type NewChannel } from "./types";

export function ChannelForm({ allowedChannels, emailReady, emailSetupHint, onCancel, onCreate }: {
  allowedChannels: ChannelKind[];
  emailReady: boolean;
  emailSetupHint: string;
  onCancel: () => void;
  onCreate: (input: NewChannel) => Promise<unknown>;
}) {
  const [kind, setKind] = useState<ChannelKind>(allowedChannels[0] ?? "email");
  const [label, setLabel] = useState("");
  const [target, setTarget] = useState("");
  const [saving, setSaving] = useState(false);
  const email = kind === "email";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    await onCreate({ kind, label: label.trim(), target: target.trim() });
    setSaving(false);
  }

  return (
    <Modal onClose={onCancel} title="New channel">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field id="channel-kind" label="Type">
          <Select id="channel-kind" value={kind} onChange={(e) => setKind(e.target.value as ChannelKind)}>
            {allowedChannels.map((option) => <option key={option} value={option}>{CHANNEL[option].label}</option>)}
          </Select>
        </Field>
        <Field id="channel-label" label="Name">
          <Input id="channel-label" value={label} placeholder="On-call" onChange={(e) => setLabel(e.target.value)} />
        </Field>
        {/* Warns without blocking: the variables may well be set next. */}
        <Field id="channel-target" label={email ? "Address" : "Webhook URL"} hint={email && !emailReady ? emailSetupHint : undefined}>
          <Input
            id="channel-target"
            type={email ? "email" : "url"}
            aria-describedby="channel-target-hint"
            value={target}
            placeholder={CHANNEL[kind].placeholder}
            onChange={(e) => setTarget(e.target.value)}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="submit" disabled={!label.trim() || !target.trim() || saving}>{saving ? "Adding…" : "Add channel"}</Button>
        </div>
      </form>
    </Modal>
  );
}
