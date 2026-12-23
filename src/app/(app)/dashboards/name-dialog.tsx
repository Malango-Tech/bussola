"use client";

import { useState, useTransition } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Modal } from "@/components/ui/modal";
import { createDashboardAction, renameDashboardAction } from "./actions";

/** Names a new dashboard, or renames the one it is given. */
export function DashboardNameDialog({ dashboard, onClose, onDone }: {
  dashboard?: { id: string; name: string };
  onClose: () => void;
  onDone?: () => void;
}) {
  const [name, setName] = useState(dashboard?.name ?? "");
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      // Creating redirects to the new canvas, so only a failure comes back.
      const result = await (dashboard ? renameDashboardAction(dashboard.id, name) : createDashboardAction(name));
      if (result && !result.ok) return void toast.error(result.error);
      onDone?.();
      onClose();
    });
  }

  return (
    <Modal onClose={onClose} title={dashboard ? "Rename dashboard" : "New dashboard"}>
      <form onSubmit={submit} className="space-y-4">
        <Field id="dashboard-name" label="Name">
          <Input id="dashboard-name" autoFocus required maxLength={80} placeholder="Ops overview" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Button type="submit" className="w-full" disabled={pending || !name.trim()}>
          {pending ? "Saving…" : dashboard ? "Rename" : "Create dashboard"}
        </Button>
      </form>
    </Modal>
  );
}

export function CreateDashboard() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}><PlusIcon aria-hidden />New dashboard</Button>
      {open ? <DashboardNameDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}
