import { Suspense, type ReactNode } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PwaRuntimeProvider } from "@/components/PwaRuntimeProvider";
import { AppShell } from "@/components/AppShell";

async function AuthenticatedAppGate({ children }: { children: ReactNode }) {
  await io();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <PwaRuntimeProvider>
      <AppShell>{children}</AppShell>
    </PwaRuntimeProvider>
  );
}

export default function ProtectedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-sm text-zinc-400">
          Cargando entorno seguro de SudoFit...
        </div>
      }
    >
      <AuthenticatedAppGate>{children}</AuthenticatedAppGate>
    </Suspense>
  );
}
