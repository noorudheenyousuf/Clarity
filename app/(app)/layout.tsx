import * as React from "react";
import { createSupabaseServerClient } from "@/lib/db/supabase/server";
import { AppShell } from "@/components/features/app-shell";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let userEmail: string | null = null;
  let userName: string | null = null;

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      userEmail = user.email ?? null;
      userName =
        (user.user_metadata?.full_name as string | undefined) ??
        (user.user_metadata?.name as string | undefined) ??
        null;
    }
  }

  return (
    <AppShell userEmail={userEmail} userName={userName}>
      {children}
    </AppShell>
  );
}
