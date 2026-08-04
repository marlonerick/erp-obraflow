import { CabecalhoPagina } from "@/components/ui";
import { PainelCompras } from "@/components/painel-compras";

export const metadata = { title: "Compras" };

export default async function PaginaCompras({ searchParams }: PageProps<"/compras">) {
  const filtros = (await searchParams) as Record<string, string>;

  return (
    <>
      <CabecalhoPagina
        titulo="Compras e suprimentos"
        descricao="Solicitação → aprovação → cotação → pedido → recebimento, de todas as obras da carteira."
      />
      <PainelCompras filtros={filtros} />
    </>
  );
}
