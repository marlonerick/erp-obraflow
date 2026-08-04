"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingCart,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { PERFIS } from "@/lib/domain";
import { iniciais } from "@/lib/format";
import { MarcaObraFlow } from "./logo";
import { sair } from "@/app/actions/auth";

const MODULOS = [
  { href: "/", rotulo: "Painel", icone: LayoutDashboard, exato: true },
  { href: "/obras", rotulo: "Obras", icone: Building2 },
  { href: "/compras", rotulo: "Compras", icone: ShoppingCart },
  { href: "/financeiro", rotulo: "Financeiro", icone: Wallet },
];

function ehAtivo(pathname: string, href: string, exato?: boolean) {
  return exato ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function Itens({ aoNavegar }: { aoNavegar?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5">
      {MODULOS.map(({ href, rotulo, icone: Icone, exato }) => {
        const ativo = ehAtivo(pathname, href, exato);
        return (
          <Link
            key={href}
            href={href}
            onClick={aoNavegar}
            aria-current={ativo ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              ativo
                ? "bg-white/10 font-medium text-marca-texto"
                : "text-marca-texto/65 hover:bg-white/5 hover:text-marca-texto",
            )}
          >
            <Icone className="size-4 shrink-0" strokeWidth={2} />
            {rotulo}
          </Link>
        );
      })}
    </nav>
  );
}

function Rodape() {
  return (
    <p className="px-3 text-[0.68rem] leading-relaxed text-marca-texto/35">
      Estoque, equipe, diário de obra, medições, documentos e relatórios estão modelados no banco —
      as telas entram nas próximas iterações.
    </p>
  );
}

export function BarraLateral() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col justify-between bg-marca px-3 py-4 text-marca-texto lg:flex">
      <div>
        <div className="px-2 pb-6">
          <MarcaObraFlow />
        </div>
        <p className="mb-2 px-3 text-[0.68rem] font-semibold tracking-widest text-marca-texto/40 uppercase">
          Módulos
        </p>
        <Itens />
      </div>
      <Rodape />
    </aside>
  );
}

export function MenuMobile() {
  const [aberto, setAberto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        className="btn btn-fantasma -ml-1.5 p-2 lg:hidden"
        aria-label="Abrir menu"
      >
        <Menu className="size-5" />
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setAberto(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-64 flex-col justify-between bg-marca px-3 py-4 text-marca-texto">
            <div>
              <div className="flex items-center justify-between px-2 pb-6">
                <MarcaObraFlow />
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="rounded-md p-1 text-marca-texto/60 hover:bg-white/10"
                  aria-label="Fechar menu"
                >
                  <X className="size-5" />
                </button>
              </div>
              <Itens aoNavegar={() => setAberto(false)} />
            </div>
            <Rodape />
          </div>
        </div>
      )}
    </>
  );
}

export function MenuUsuario({
  nome,
  cargo,
  perfil,
}: {
  nome: string;
  cargo: string;
  perfil: string;
}) {
  const [aberto, setAberto] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-2.5 rounded-lg py-1 pr-2 pl-1 transition-colors hover:bg-superficie-3"
        aria-expanded={aberto}
        aria-haspopup="menu"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-marca text-xs font-semibold text-marca-texto">
          {iniciais(nome)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-xs leading-tight font-medium text-texto">{nome}</span>
          <span className="block text-[0.7rem] leading-tight text-texto-fraco">{cargo}</span>
        </span>
        <ChevronDown className="size-4 text-texto-fraco" />
      </button>

      {aberto && (
        <>
          <button
            type="button"
            aria-label="Fechar"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setAberto(false)}
          />
          <div
            role="menu"
            className="cartao absolute right-0 z-50 mt-2 w-60 p-1.5"
            style={{ boxShadow: "var(--sombra-md)" }}
          >
            <div className="border-b border-borda px-3 py-2.5">
              <p className="truncate text-sm font-medium text-texto">{nome}</p>
              <p className="mt-1 text-xs text-texto-suave">{PERFIS.label(perfil)}</p>
            </div>
            <form action={sair}>
              <button
                type="submit"
                className="mt-1 flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-texto-suave transition-colors hover:bg-superficie-3 hover:text-texto"
              >
                <LogOut className="size-4" />
                Sair
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
}
