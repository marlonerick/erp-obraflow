import { cn } from "@/lib/cn";

/** Marca do ObraFlow: um perfil de laje/viga em corte. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <rect x="2" y="4" width="28" height="5" rx="1.5" fill="var(--acento)" />
      <rect x="2" y="13" width="28" height="5" rx="1.5" fill="currentColor" opacity="0.55" />
      <rect x="2" y="22" width="28" height="5" rx="1.5" fill="currentColor" opacity="0.3" />
      <rect x="7" y="4" width="3" height="23" rx="1" fill="currentColor" opacity="0.85" />
      <rect x="22" y="4" width="3" height="23" rx="1" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

export function MarcaObraFlow({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <Logo />
      <span className="text-[0.95rem] leading-none font-semibold tracking-tight">
        Obra<span className="text-acento">Flow</span>
      </span>
    </div>
  );
}
