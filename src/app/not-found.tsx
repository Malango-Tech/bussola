import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { pill } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AuthShell title="This page does not exist" description="The dashboard may have been deleted, or the link may be wrong.">
      <Link href="/dashboards" className={pill({ className: "w-full" })}>Back to dashboards</Link>
    </AuthShell>
  );
}
