import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/server/auth";
import { AdminShell } from "@/components/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    redirect("/account/login");
  }

  return <AdminShell adminName={user.name}>{children}</AdminShell>;
}
