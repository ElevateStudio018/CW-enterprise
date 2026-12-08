"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";
import { AdminDataProvider } from "@/contexts/admin/AdminDataContext";
import { branch, repository } from "@/lib/admin/github";

// Pictures uploaded in the admin are in the repository at once but on the site only after the next build, so the site's
// own components shown here (the logo sample in Inställningar) fetch them from the repository, as the preview does.
if (typeof window !== "undefined") (window as { __uploadsFrom?: string }).__uploadsFrom = `https://raw.githubusercontent.com/${repository}/${branch}/public`;

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AdminDataProvider>
        <AdminShell>{children}</AdminShell>
      </AdminDataProvider>
    </ProtectedRoute>
  );
}
