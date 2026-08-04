import { CabecalhoPagina } from "@/components/ui";
import { PainelCompras } from "@/components/painel-compras";

export const metadata = { title: "Compras da obra" };

export default async function PaginaComprasObra({
  params,
  searchParams,
}: PageProps<"/obras/[id]/compras">) {
  const [{ id }, filtros] = await Promise.all([params, searchParams]);

  return (
    <>
      <CabecalhoPagina
        titulo="Suprimentos da obra"
        descricao="Solicitações, mapa de cotação, pedidos e recebimentos vinculados a este centro de custo."
      />
      <PainelCompras obraId={id} filtros={filtros as Record<string, string>} />
    </>
  );
}
