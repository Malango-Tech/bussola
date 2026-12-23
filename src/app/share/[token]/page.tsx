import type { Metadata } from "next";
import { SharedCanvas } from "@/components/dashboard/shared-canvas";
import { AuthShell } from "@/components/layout/auth-shell";
import { LIMITS, rateLimit } from "@/lib/http/rate-limit";
import { recordShareView, resolveShare } from "@/lib/sharing/resolve";
import { hashToken, looksLikeToken } from "@/lib/sharing/tokens";
import { toCanvasWidget } from "@/lib/widgets/serialize";

// The token is the credential and the numbers are live, so nothing is cached.
export const dynamic = "force-dynamic";

// A crawler that follows a link out of a chat log must not index it.
export const metadata: Metadata = { robots: { index: false, follow: false, nocache: true } };

export default async function SharedDashboardPage({ params }: PageProps<"/share/[token]">) {
  const { token } = await params;
  // Before the lookup, so a flood costs a map read and not a query. A malformed
  // token gets no bucket; it ends at the same dead link below.
  if (looksLikeToken(token) && !rateLimit(`share-page:${hashToken(token)}`, LIMITS.sharePage).ok) {
    return <AuthShell title="Too many requests" description="This link is being opened faster than it can be served. Try again in a moment." />;
  }

  const share = await resolveShare(token);
  if (!share) {
    return <AuthShell title="This link is no longer active" description="It was revoked or has expired. Ask whoever shared it for a new one." />;
  }

  const widgets = (await share.repos.widgets.listFor(share.dashboardId)).map(toCanvasWidget);
  // Not awaited: a view counter must never slow a page. It logs its failures.
  void recordShareView(share.shareId);
  return <SharedCanvas token={token} dashboardName={share.dashboardName} widgets={widgets} whiteLabel={share.whiteLabel} />;
}
