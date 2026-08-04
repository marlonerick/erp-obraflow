import { CabecalhoPagina } from "@/components/ui";
import { PainelFinanceiro } from "@/components/painel-financeiro";

export const metadata = { title: "Financeiro da obra" };

export default async function PaginaFinanceiroObra({
  params,
  searchParams,
}: PageProps<"/obras/[id]/financeiro">) {
  const [{ id }, filtros] = await Promise.all([params, searchParams]);

  return (
    <>
      <CabecalhoPagina
        titulo="Financeiro da obra"
        descricao="Centro de custo isolado: desembolsos com fornecedores e mão de obra, e recebimentos das medições aprovadas."
      />
      <PainelFinanceiro obraId={id} filtros={filtros as Record<string, string>} />
    </>
  );
}
