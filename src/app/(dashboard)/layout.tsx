import React from "react";
import { requireUserPage } from "@/server/policies/auth-policy";
import { AppShell } from "@/components/layout/app-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUserPage();

  return (
    <AppShell user={user} mode="user">
      {children}
    </AppShell>
  );
}
