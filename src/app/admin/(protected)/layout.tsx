import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";
import { ToastProvider } from "@/components/admin/ToastProvider";
import { requireAdminPage } from "@/lib/auth";
import { SHOP_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: {
    default: `${SHOP_NAME} - Admin`,
    template: `%s | ${SHOP_NAME} - Admin`,
  },
  robots: { index: false, follow: false },
};

async function AdminGate({ children }: { children: ReactNode }) {
  const session = await requireAdminPage();
  return <AdminShell adminEmail={session.email}>{children}</AdminShell>;
}

export default function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ToastProvider>
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
            Loading {SHOP_NAME} - Admin...
          </div>
        }
      >
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </ToastProvider>
  );
}
