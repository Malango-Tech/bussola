"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loading } from "@/components/brand/mark";
import { Badge } from "@/components/ui/button";
import type { TransactionItem } from "@/lib/connectors/types";
import { day } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { useWidgetDataEndpoint } from "@/lib/widgets/widget-data-store";
import { DataTable, Message, Named } from "./kit";

type Page = { error?: string; transactions?: TransactionItem[]; nextCursor?: string | null; hasMore?: boolean };

/**
 * Bank transactions, paged as you scroll.
 *
 * The one widget that fetches for itself: a cursor cannot be snapshotted. The
 * caller keys it on the connection, because a cursor belongs to one account.
 */
export function Transactions({ connectionId, limit = 25 }: { connectionId?: string | null; limit?: number }) {
  const endpoint = useWidgetDataEndpoint();
  const [rows, setRows] = useState<TransactionItem[] | null>(null);
  // Undefined until the first page; null once every page is loaded.
  const [cursor, setCursor] = useState<string | null | undefined>();
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const end = useRef<HTMLParagraphElement>(null);

  const load = useCallback(
    async (after: string | null) => {
      if (busy.current) return;
      busy.current = true;
      const query = new URLSearchParams({ type: "qonto-transactions", limit: String(limit) });
      if (connectionId) query.set("connectionId", connectionId);
      if (after) query.set("cursor", after);
      try {
        const res = await fetch(`${endpoint}?${query}`);
        const page = (await res.json()) as Page;
        if (!res.ok) throw new Error(page.error);
        const fresh = page.transactions ?? [];
        const ids = new Set(fresh.map((tx) => tx.id));
        // A refresh updates the top of the list and leaves loaded pages alone.
        setRows((prev) => {
          const rest = (prev ?? []).filter((tx) => !ids.has(tx.id));
          return after ? [...rest, ...fresh] : [...fresh, ...rest];
        });
        const next = page.hasMore ? (page.nextCursor ?? null) : null;
        setCursor((prev) => (after || prev === undefined ? next : prev));
        setFailed(false);
      } catch {
        setFailed(true);
      } finally {
        busy.current = false;
      }
    },
    [connectionId, endpoint, limit],
  );

  useEffect(() => {
    const first = setTimeout(() => void load(null));
    const timer = setInterval(() => !document.hidden && void load(null), 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    if (!cursor || !end.current) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && void load(cursor));
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [cursor, load]);

  if (!rows) {
    return failed
      ? <Message title="Couldn’t load transactions. Try reconnecting Qonto." action={{ href: "/connections", label: "Check Connections" }} />
      : <Loading label="Loading transactions" />;
  }
  if (rows.length === 0) return <Message title="No recent transactions." />;

  return (
    <DataTable
      rows={rows}
      id={(tx) => tx.id}
      columns={[
        ["Label", (tx) => <Named name={tx.label} sub={tx.accountName} />],
        ["Date", (tx) => (
          <span className="flex items-center gap-2 text-muted-foreground">
            {tx.status && tx.status !== "completed" ? <Badge tone={tx.status === "pending" ? "neutral" : "error"}>{tx.status}</Badge> : null}
            {day(tx.settledAt)}
          </span>
        )],
        ["Amount", (tx) => (
          <span className={tx.side === "credit" ? "text-success" : undefined}>
            {tx.side === "credit" ? "+" : "−"}{formatMoney(tx.amount, tx.currency)}
          </span>
        )],
      ]}
    >
      <p ref={end} className="py-2 text-center text-xs text-muted-foreground">{cursor ? "Loading more…" : "End of list"}</p>
    </DataTable>
  );
}
