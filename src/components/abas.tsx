"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

export type Aba = { href: Route; rotulo: string; contador?: number };

export function Abas({ abas }: { abas: Aba[] }) {
  const pathname = usePathname();

  return (
    <nav className="rolagem-x -mb-px border-b border-borda">
      <ul className="flex min-w-max gap-1">
        {abas.map((aba) => {
          const ativo = pathname === aba.href;
          return (
            <li key={aba.href}>
              <Link
                href={aba.href}
                aria-current={ativo ? "page" : undefined}
                className={cn(
                  "inline-flex items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm transition-colors",
                  ativo
                    ? "border-acento font-medium text-texto"
                    : "border-transparent text-texto-suave hover:border-borda-forte hover:text-texto",
                )}
              >
                {aba.rotulo}
                {aba.contador !== undefined && aba.contador > 0 && (
                  <span className="badge badge-neutro px-1.5 py-0 text-[0.68rem] tabular-nums">
                    {aba.contador}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
