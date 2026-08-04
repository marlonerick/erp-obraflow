# ObraFlow — ERP de gestão de obras

ERP para construtoras de engenharia civil, organizado pelo ciclo real de uma obra:
**planejamento → orçamento → execução → suprimentos → medição → financeiro → entrega**.

Cada obra funciona como um centro de custo isolado, com cronograma físico (EAP + Gantt),
orçamento por composição, workflow de compras, estoque de canteiro, medições e razão
financeiro próprios — e um painel que consolida a carteira inteira.

```bash
npm install
cp .env.example .env      # e gere um AUTH_SECRET próprio
npm run setup             # migra + gera o client + popula o banco
npm run dev               # http://localhost:3000
```

Login: `admin@obraflow.com.br` / `obraflow123`

---

## Stack

| Camada | Escolha | Por quê |
|---|---|---|
| Framework | **Next.js 16** (App Router, React 19) | Server Components + Server Actions eliminam a camada de API REST para um CRUD com muitas telas de leitura pesada. |
| Linguagem | **TypeScript** estrito | |
| Banco | **SQLite** via **Prisma 7** (driver adapter `better-sqlite3`) | Roda sem Docker e sem serviço externo. Migrar para Postgres é trocar o `provider` no schema e o adapter em `src/lib/prisma.ts`. |
| Estilo | **Tailwind v4** + design system próprio em `globals.css` | Sem biblioteca de componentes: os primitivos (`.cartao`, `.badge`, `.tabela`, `.campo`) ficam em CSS e são reutilizados. Tema claro/escuro por variáveis. |
| Gráficos | **Recharts** | Paleta categórica de ordem fixa, validada para daltonismo em ambos os temas. |
| Auth | **JWT (jose)** em cookie `httpOnly` + **bcryptjs** | Sem dependência de provedor externo; a lógica de sessão cabe em dois arquivos. |
| Validação | **Zod** | Nas server actions, antes de tocar o banco. |

---

## Telas implementadas

| Rota | Tela | O que demonstra |
|---|---|---|
| `/login` | Login | Autenticação por credenciais, sessão assinada, 5 perfis de acesso |
| `/` | Painel | KPIs consolidados, alertas acionáveis, fluxo de caixa, avanço por obra |
| `/obras` | Obras | Listagem com busca e filtros na URL, avanço físico × previsto |
| `/obras/nova` · `/obras/[id]/editar` | CRUD de obra | Formulário validado, exclusão em cascata com confirmação |
| `/obras/[id]` | Resumo da obra | Curva S, orçado × realizado, diário, medições, equipe, estoque, documentos |
| `/obras/[id]/cronograma` | Cronograma | EAP hierárquica, Gantt em CSS, dependências, % editável na linha |
| `/obras/[id]/orcamento` | Orçamento | Composições SINAPI, BDI implícito, custo/m², distribuição por etapa |
| `/compras` · `/obras/[id]/compras` | Compras | Workflow completo com máquina de estados e mapa de cotação |
| `/financeiro` · `/obras/[id]/financeiro` | Financeiro | Contas a pagar/receber, fluxo de caixa, baixa e estorno de títulos |

---

## Decisões que valem explicar

**O avanço físico é calculado, não digitado.** Cada etapa-folha da EAP tem um
`pesoFinanceiro`; o avanço da obra é `Σ(peso × % concluído) / Σ(pesos)`. O avanço
*previsto* usa a mesma fórmula, trocando o percentual informado por quanto do
intervalo da etapa já passou. A diferença entre os dois é o que classifica uma obra
como atrasada — ver `src/lib/queries.ts`.

**O workflow de compras é uma máquina de estados de verdade.** As transições válidas
vivem em `TRANSICOES_SOLICITACAO` (`src/lib/domain.ts`) e toda mudança passa pela função
`mover()` em `src/app/actions/compras.ts`. Não existe caminho — nem pela interface, nem
chamando a action direto — que pule da solicitação para o pedido sem cotação.

**Emitir pedido e receber material são operações transacionais.** Fechar uma cotação
cria o pedido, seus itens e a duplicata no contas a pagar dentro de um
`prisma.$transaction`. Receber dá entrada no estoque e atualiza o saldo por material
no mesmo bloco.

**Filtros moram na URL.** As listagens são Server Components; os filtros são
componentes client que só reescrevem a query string. O estado de qualquer tela é
compartilhável por link e o servidor continua sendo a única fonte dos dados.

**Permissão é verificada no servidor.** `podeEditar(perfil, módulo)` esconde o botão,
mas quem barra de fato é `exigirPermissao()` dentro de cada server action. O
`proxy.ts` faz só o redirecionamento otimista — a checagem que vale está no layout
autenticado e nas actions.

**SQLite não suporta `enum` no Prisma.** Todos os campos de domínio fechado são
`String` no schema, e `src/lib/domain.ts` é a fonte da verdade: valores válidos,
rótulos em pt-BR e o tom de cor de cada badge, num só lugar.

**Valores monetários usam `Float`.** É a simplificação consciente deste projeto. Em
produção: Postgres com `Decimal`, ou centavos em `Int`.

---

## Modelo de dados

23 entidades cobrindo os 12 módulos do ERP — inclusive os que ainda não têm tela.

```
User · Cliente · Fornecedor · Material
Obra ─┬─ Etapa (auto-relacionada: EAP) ─── DependenciaEtapa
      ├─ ItemOrcamento
      ├─ SolicitacaoCompra ─┬─ ItemSolicitacao
      │                     ├─ Cotacao
      │                     └─ PedidoCompra ─── ItemPedido
      ├─ SaldoEstoque · MovimentacaoEstoque
      ├─ AlocacaoFuncionario ─── Funcionario ─── EntregaEPI
      ├─ DiarioObra
      ├─ Medicao ─── ItemMedicao
      ├─ LancamentoFinanceiro
      └─ Documento
```

O seed (`prisma/seed.ts`) é determinístico e gera uma construtora completa: 6 obras em
estágios diferentes (planejamento, execução, paralisada, concluída), 168 etapas de EAP,
~485 itens de orçamento, compras espalhadas por todos os pontos do workflow, estoque,
equipe, diários, medições e mais de 300 lançamentos financeiros — com atrasos e
inadimplência proporcionais ao que uma obra real produz.

---

## Scripts

```bash
npm run dev        # desenvolvimento
npm run build      # build de produção (roda o type-check)
npm run db:seed    # repopula o banco
npm run db:reset   # apaga, migra e repopula
npm run db:studio  # Prisma Studio
npm run setup      # migrate deploy + generate + seed
```

## Estrutura

```
prisma/
  schema.prisma          modelo de dados
  seed.ts                construtora fictícia completa
src/
  app/
    (app)/               área autenticada (layout com sidebar)
      page.tsx           painel
      obras/[id]/        abas da obra: resumo, cronograma, orçamento, compras, financeiro
    actions/             server actions (auth, obras, compras, financeiro)
    login/
    globals.css          design system
  proxy.ts               redirecionamento otimista de sessão
  components/            UI, gráficos, Gantt, painéis reutilizáveis
  lib/
    domain.ts            valores de domínio, rótulos, permissões, transições
    queries.ts           indicadores derivados (avanço, curva S, fluxo de caixa)
    auth.ts · session.ts autenticação e sessão
    format.ts            formatação pt-BR
```

## Perfis de acesso

| Perfil | Pode alterar |
|---|---|
| Administrador | tudo |
| Engenheiro | obras, cronograma, orçamento, diário, medições, estoque, compras |
| Comprador | compras, estoque |
| Financeiro | financeiro, medições |
| Visualizador | nada — somente leitura |

Todas as contas de demonstração usam a senha `obraflow123` e estão listadas na tela de
login.

## Próximos módulos

Estoque, equipe, diário de obra, medições, documentos e relatórios já estão modelados,
populados e aparecem no resumo da obra — faltam as telas dedicadas. Depois disso:
exportação em PDF/Excel, notas fiscais, app de apontamento em campo e integração
bancária.
