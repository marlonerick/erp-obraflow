import { CabecalhoPagina } from "@/components/ui";
import { PainelFinanceiro } from "@/components/painel-financeiro";

export const metadata = { title: "Financeiro" };

export default async function PaginaFinanceiro({ searchParams }: PageProps<"/financeiro">) {
  const filtros = (await searchParams) as Record<string, string>;

  return (
    <>
      <CabecalhoPagina
        titulo="Financeiro"
        descricao="Contas a pagar e a receber de toda a carteira, com fluxo de caixa por mês de vencimento e centro de custo por obra."
      />
      <PainelFinanceiro filtros={filtros} />
    </>
  );
}
