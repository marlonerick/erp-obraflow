import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sessaoAtual } from "@/lib/auth";
import { MarcaObraFlow } from "@/components/logo";
import { FormularioLogin } from "./formulario";

export const metadata: Metadata = { title: "Entrar" };

const PERFIS_DEMO = [
  { email: "admin@obraflow.com.br", papel: "Administrador — acesso total" },
  { email: "camila@obraflow.com.br", papel: "Engenheira — obras, cronograma, medições" },
  { email: "patricia@obraflow.com.br", papel: "Suprimentos — compras e estoque" },
  { email: "eduardo@obraflow.com.br", papel: "Financeiro — contas e medições" },
  { email: "helena@obraflow.com.br", papel: "Visualizador — somente leitura" },
];

export default async function PaginaLogin() {
  if (await sessaoAtual()) redirect("/");

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1fr_minmax(0,30rem)]">
      {/* Painel de marca */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-marca p-10 text-marca-texto lg:flex">
        <MarcaObraFlow />

        <div className="relative z-10 max-w-md">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight">
            Do orçamento à entrega,
            <br />
            <span className="text-acento">uma obra por vez.</span>
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-marca-texto/65">
            Planejamento físico-financeiro, suprimentos, estoque de canteiro, diário de obra,
            medições e centro de custo — integrados por obra.
          </p>

          <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-white/10 pt-6">
            {[
              ["12", "módulos modelados"],
              ["EAP", "cronograma e curva S"],
              ["SINAPI", "base de composições"],
            ].map(([valor, rotulo]) => (
              <div key={rotulo}>
                <dt className="text-lg font-semibold text-acento">{valor}</dt>
                <dd className="mt-1 text-xs text-marca-texto/55">{rotulo}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="relative z-10 text-xs text-marca-texto/35">
          ObraFlow — projeto de demonstração de ERP para construção civil.
        </p>

        {/* malha de vigas decorativa */}
        <svg
          aria-hidden
          className="pointer-events-none absolute -right-24 -bottom-24 size-[32rem] text-white/[0.04]"
          viewBox="0 0 200 200"
        >
          <g stroke="currentColor" strokeWidth="2" fill="none">
            {Array.from({ length: 9 }, (_, i) => (
              <g key={i}>
                <line x1={i * 25} y1="0" x2={i * 25} y2="200" />
                <line x1="0" y1={i * 25} x2="200" y2={i * 25} />
              </g>
            ))}
            <line x1="0" y1="0" x2="200" y2="200" />
            <line x1="200" y1="0" x2="0" y2="200" />
          </g>
        </svg>
      </div>

      {/* Formulário */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <MarcaObraFlow />
          </div>

          <h2 className="text-xl font-semibold tracking-tight text-texto">Acessar o sistema</h2>
          <p className="mt-1 mb-7 text-sm text-texto-suave">
            Use uma das contas de demonstração abaixo.
          </p>

          <FormularioLogin />

          <div className="mt-8 rounded-xl border border-borda bg-superficie-2 p-4">
            <p className="rotulo-secao">Contas de demonstração</p>
            <p className="mt-2 text-xs text-texto-suave">
              Senha para todas: <code className="font-mono text-texto">obraflow123</code>
            </p>
            <ul className="mt-3 space-y-1.5">
              {PERFIS_DEMO.map((p) => (
                <li key={p.email} className="text-xs">
                  <code className="font-mono text-texto">{p.email}</code>
                  <span className="block text-texto-fraco">{p.papel}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
