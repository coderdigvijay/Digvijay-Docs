"use client";

// Seeded by prisma/seed (README). Shown on purpose: this is a reviewer-facing demo build.
const DEMO_PASSWORD = "password123";
const DEMO_USERS = [
  { name: "Alice", email: "alice@demo.com" },
  { name: "Bob", email: "bob@demo.com" },
  { name: "Carol", email: "carol@demo.com" },
] as const;

export function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  return (
    <aside aria-labelledby="demo-accounts-title" className="mt-6 rounded-xl border border-dashed border-border bg-card/60 p-4">
      <h2 id="demo-accounts-title" className="text-sm font-medium">
        Demo accounts
      </h2>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Password for all: <code className="font-mono">{DEMO_PASSWORD}</code>. Click to fill the form.
      </p>
      <ul className="mt-3 grid gap-1.5">
        {DEMO_USERS.map((u) => (
          <li key={u.email}>
            <button
              type="button"
              onClick={() => onPick(u.email, DEMO_PASSWORD)}
              aria-label={`Fill in demo account ${u.name} (${u.email})`}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
            >
              <span className="font-medium">{u.name}</span>
              <span className="text-muted-foreground">{u.email}</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
