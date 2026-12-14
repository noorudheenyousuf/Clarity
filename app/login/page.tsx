import { getSupabaseConfig } from "@/lib/db/supabase/config";
import { AuthForm } from "@/components/features/auth-form";
import { ThemeToggle } from "@/components/features/theme-toggle";

interface LoginPageProps {
  searchParams: Promise<{ error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const supabaseConfigured = getSupabaseConfig() !== null;
  const initialError =
    params.error === "auth_callback_failed"
      ? "Authentication could not be completed. Please try again."
      : null;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between bg-primary px-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-4 text-primary-foreground sm:px-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-foreground/15 text-sm font-bold text-primary-foreground">
            C
          </div>
          <span className="text-lg font-semibold tracking-tight text-primary-foreground">
            Clarity
          </span>
        </div>
        <ThemeToggle compact />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <AuthForm
          supabaseConfigured={supabaseConfigured}
          initialError={initialError}
        />
      </main>
    </div>
  );
}
