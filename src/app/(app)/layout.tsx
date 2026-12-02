import { Suspense } from "react";
import { requireAuthenticatedUser } from "@/lib/auth";
import { AppShell } from "@/components/AppShell";

async function AuthenticatedShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireAuthenticatedUser();

  return (
    <AppShell
      userEmail={ctx.email}
      displayName={ctx.displayName}
      role={ctx.role}
    >
      {children}
    </AppShell>
  );
}

function ShellFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm text-slate-600 shadow-xs">
        Đang tải không gian học tập...
      </div>
    </div>
  );
}

export default function AppGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
