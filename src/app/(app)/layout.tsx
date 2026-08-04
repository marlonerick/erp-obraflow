import { exigirSessao } from "@/lib/auth";
import { BarraLateral, MenuMobile, MenuUsuario } from "@/components/navegacao";
import { MarcaObraFlow } from "@/components/logo";

export default async function LayoutAutenticado({ children }: LayoutProps<"/">) {
  const sessao = await exigirSessao();

  return (
    <div className="flex min-h-dvh">
      <BarraLateral />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-borda bg-superficie/85 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <MenuMobile />
            <div className="lg:hidden">
              <MarcaObraFlow />
            </div>
          </div>

          <MenuUsuario nome={sessao.nome} cargo={sessao.cargo} perfil={sessao.perfil} />
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[100rem]">{children}</div>
        </main>
      </div>
    </div>
  );
}
