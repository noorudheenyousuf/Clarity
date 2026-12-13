import { Badge } from "@/components/ui/badge";
import { BidiText } from "@/components/ui/bidi-text";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PhasePlaceholderProps {
  title: string;
  description: string;
  phase: string;
}

export function PhasePlaceholder({
  title,
  description,
  phase,
}: PhasePlaceholderProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
        <Badge variant="default">{phase}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Foundation Ready</CardTitle>
          <CardDescription>
            Design tokens, typography (Inter, Noto Sans Malayalam, Noto Naskh
            Arabic), RTL support, and database schema are in place.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div className="rounded-xl border border-border bg-subtle p-3.5 text-foreground">
            <p className="mb-1 text-xs font-medium text-muted-foreground">
              Multilingual &amp; Automatic RTL Verification
            </p>
            <div className="space-y-1.5">
              <BidiText
                as="p"
                text="Clarity — Reduce mental clutter and focus on what matters today."
              />
              <BidiText
                as="p"
                text="ഇന്ന് ചെയ്യേണ്ട കാര്യങ്ങളും ദീർഘകാല ലക്ഷ്യങ്ങളും വ്യക്തമായി കാണാം."
              />
              <BidiText
                as="p"
                text="تنظيم المهام اليومية والأهداف طويلة المدى بوضوح وهدوء."
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
