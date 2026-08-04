/**
 * Seed do ObraFlow — popula o banco com uma construtora fictícia completa:
 * 6 obras em estágios diferentes, EAP, orçamento, compras em vários pontos do
 * workflow, estoque, equipe, diários, medições e financeiro.
 *
 * Rode com: npm run db:seed
 */
import "dotenv/config";
import { hashSync } from "bcryptjs";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    url: process.env.DATABASE_URL ?? "file:./dev.db",
  }),
});

// ── utilidades ───────────────────────────────────────────────

/** PRNG determinístico: o seed sempre gera o mesmo banco. */
function rng(semente: number) {
  let a = semente;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20260804);

const entre = (min: number, max: number) => min + rand() * (max - min);
const inteiro = (min: number, max: number) => Math.floor(entre(min, max + 1));
const escolha = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)]!;
const r2 = (n: number) => Math.round(n * 100) / 100;

const HOJE = (() => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
})();

/** Data deslocada em dias a partir de HOJE (ou de outra base). */
function dia(offset: number, base: Date = HOJE) {
  return new Date(base.getTime() + offset * 86_400_000);
}
const diasEntre = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

async function limpar() {
  // ordem inversa das dependências
  await prisma.lancamentoFinanceiro.deleteMany();
  await prisma.itemMedicao.deleteMany();
  await prisma.medicao.deleteMany();
  await prisma.documento.deleteMany();
  await prisma.diarioObra.deleteMany();
  await prisma.entregaEPI.deleteMany();
  await prisma.alocacaoFuncionario.deleteMany();
  await prisma.funcionario.deleteMany();
  await prisma.movimentacaoEstoque.deleteMany();
  await prisma.saldoEstoque.deleteMany();
  await prisma.itemPedido.deleteMany();
  await prisma.pedidoCompra.deleteMany();
  await prisma.cotacao.deleteMany();
  await prisma.itemSolicitacao.deleteMany();
  await prisma.solicitacaoCompra.deleteMany();
  await prisma.itemOrcamento.deleteMany();
  await prisma.dependenciaEtapa.deleteMany();
  await prisma.etapa.deleteMany();
  await prisma.obra.deleteMany();
  await prisma.material.deleteMany();
  await prisma.fornecedor.deleteMany();
  await prisma.cliente.deleteMany();
  await prisma.user.deleteMany();
}

// ── catálogos ────────────────────────────────────────────────

const USUARIOS = [
  { nome: "Marlon Amarante", email: "admin@obraflow.com.br", cargo: "Diretor de Operações", perfil: "ADMIN" },
  { nome: "Camila Ferraz", email: "camila@obraflow.com.br", cargo: "Engenheira Civil", perfil: "ENGENHEIRO" },
  { nome: "Rodrigo Belmonte", email: "rodrigo@obraflow.com.br", cargo: "Engenheiro Civil", perfil: "ENGENHEIRO" },
  { nome: "Patrícia Nunes", email: "patricia@obraflow.com.br", cargo: "Analista de Suprimentos", perfil: "COMPRADOR" },
  { nome: "Eduardo Tanaka", email: "eduardo@obraflow.com.br", cargo: "Controller", perfil: "FINANCEIRO" },
  { nome: "Helena Vasques", email: "helena@obraflow.com.br", cargo: "Estagiária de Engenharia", perfil: "VISUALIZADOR" },
];

const CLIENTES = [
  { nome: "Incorporadora Vitória Régia S/A", documento: "12345678000190", tipo: "PJ", cidade: "Campinas", uf: "SP" },
  { nome: "Condomínio Residencial Alvorada", documento: "23456789000181", tipo: "PJ", cidade: "Campinas", uf: "SP" },
  { nome: "Prefeitura Municipal de Itatiba", documento: "34567890000172", tipo: "PJ", cidade: "Itatiba", uf: "SP" },
  { nome: "Grupo Meridiano Logística", documento: "45678901000163", tipo: "PJ", cidade: "Jundiaí", uf: "SP" },
  { nome: "Roberto Salgueiro Filho", documento: "12345678901", tipo: "PF", cidade: "Valinhos", uf: "SP" },
];

const FORNECEDORES = [
  { nome: "Concreteira Bandeirantes Ltda", documento: "56789012000154", categoria: "MATERIAL", prazoMedio: 3 },
  { nome: "Aços Paulista Distribuidora", documento: "67890123000145", categoria: "MATERIAL", prazoMedio: 7 },
  { nome: "Depósito Construrápido", documento: "78901234000136", categoria: "MATERIAL", prazoMedio: 2 },
  { nome: "Cerâmica São Jorge", documento: "89012345000127", categoria: "MATERIAL", prazoMedio: 10 },
  { nome: "Locavia Equipamentos", documento: "90123456000118", categoria: "LOCACAO", prazoMedio: 1 },
  { nome: "Elétrica Total Materiais", documento: "01234567000109", categoria: "MATERIAL", prazoMedio: 5 },
  { nome: "Hidrotec Suprimentos", documento: "11234567000199", categoria: "MATERIAL", prazoMedio: 4 },
  { nome: "Empreiteira Solidez ME", documento: "21234567000188", categoria: "MAO_DE_OBRA", prazoMedio: 0 },
  { nome: "Tintas & Cia Atacado", documento: "31234567000177", categoria: "MATERIAL", prazoMedio: 6 },
  { nome: "Esquadrias Alumitec", documento: "41234567000166", categoria: "MATERIAL", prazoMedio: 21 },
];

const MATERIAIS = [
  { codigo: "SINAPI-01525", descricao: "Concreto usinado bombeável fck 25 MPa", unidade: "m³", categoria: "MATERIAL", precoReferencia: 528.0, estoqueMinimo: 0 },
  { codigo: "SINAPI-00034", descricao: "Aço CA-50 Ø 10,0 mm", unidade: "kg", categoria: "MATERIAL", precoReferencia: 8.6, estoqueMinimo: 500 },
  { codigo: "SINAPI-00037", descricao: "Aço CA-60 Ø 5,0 mm", unidade: "kg", categoria: "MATERIAL", precoReferencia: 9.35, estoqueMinimo: 300 },
  { codigo: "SINAPI-01379", descricao: "Cimento Portland CP II-32 (saco 50 kg)", unidade: "sc", categoria: "MATERIAL", precoReferencia: 41.9, estoqueMinimo: 60 },
  { codigo: "SINAPI-00370", descricao: "Areia média lavada", unidade: "m³", categoria: "MATERIAL", precoReferencia: 122.0, estoqueMinimo: 10 },
  { codigo: "SINAPI-04721", descricao: "Brita nº 1", unidade: "m³", categoria: "MATERIAL", precoReferencia: 138.0, estoqueMinimo: 10 },
  { codigo: "SINAPI-07356", descricao: "Bloco cerâmico vedação 9x19x39 cm", unidade: "un", categoria: "MATERIAL", precoReferencia: 2.18, estoqueMinimo: 2000 },
  { codigo: "SINAPI-34557", descricao: "Bloco de concreto estrutural 14x19x39 cm", unidade: "un", categoria: "MATERIAL", precoReferencia: 4.85, estoqueMinimo: 1500 },
  { codigo: "SINAPI-00581", descricao: "Cal hidratada CH-I (saco 20 kg)", unidade: "sc", categoria: "MATERIAL", precoReferencia: 17.8, estoqueMinimo: 40 },
  { codigo: "SINAPI-11257", descricao: "Argamassa colante AC-II (saco 20 kg)", unidade: "sc", categoria: "MATERIAL", precoReferencia: 24.5, estoqueMinimo: 50 },
  { codigo: "SINAPI-04813", descricao: "Chapa compensada plastificada 18 mm", unidade: "m²", categoria: "MATERIAL", precoReferencia: 79.0, estoqueMinimo: 20 },
  { codigo: "SINAPI-00239", descricao: "Tábua de pinus 2,5 x 30 cm", unidade: "m", categoria: "MATERIAL", precoReferencia: 21.6, estoqueMinimo: 50 },
  { codigo: "SINAPI-01358", descricao: "Prego polido 18x27", unidade: "kg", categoria: "MATERIAL", precoReferencia: 19.4, estoqueMinimo: 15 },
  { codigo: "SINAPI-43134", descricao: "Tubo PVC esgoto série normal DN 100 mm", unidade: "m", categoria: "MATERIAL", precoReferencia: 28.7, estoqueMinimo: 30 },
  { codigo: "SINAPI-09837", descricao: "Tubo PVC soldável água fria DN 25 mm", unidade: "m", categoria: "MATERIAL", precoReferencia: 6.45, estoqueMinimo: 60 },
  { codigo: "SINAPI-00983", descricao: "Cabo flexível 2,5 mm² 750 V", unidade: "m", categoria: "MATERIAL", precoReferencia: 3.95, estoqueMinimo: 200 },
  { codigo: "SINAPI-39017", descricao: "Eletroduto PVC flexível corrugado DN 25 mm", unidade: "m", categoria: "MATERIAL", precoReferencia: 2.75, estoqueMinimo: 150 },
  { codigo: "SINAPI-00392", descricao: "Tinta acrílica premium fosca (balde 18 L)", unidade: "bd", categoria: "MATERIAL", precoReferencia: 379.0, estoqueMinimo: 8 },
  { codigo: "SINAPI-07306", descricao: "Massa corrida PVA (balde 18 L)", unidade: "bd", categoria: "MATERIAL", precoReferencia: 94.5, estoqueMinimo: 10 },
  { codigo: "SINAPI-10568", descricao: "Porcelanato esmaltado polido 60x60 cm", unidade: "m²", categoria: "MATERIAL", precoReferencia: 67.9, estoqueMinimo: 40 },
  { codigo: "SINAPI-11050", descricao: "Revestimento cerâmico parede 30x60 cm", unidade: "m²", categoria: "MATERIAL", precoReferencia: 41.8, estoqueMinimo: 40 },
  { codigo: "SINAPI-34488", descricao: "Telha cerâmica portuguesa", unidade: "un", categoria: "MATERIAL", precoReferencia: 2.92, estoqueMinimo: 500 },
  { codigo: "SINAPI-20247", descricao: "Porta de madeira semi-oca 80x210 cm com batente", unidade: "un", categoria: "MATERIAL", precoReferencia: 418.0, estoqueMinimo: 5 },
  { codigo: "SINAPI-21130", descricao: "Janela de alumínio de correr 120x100 cm", unidade: "un", categoria: "MATERIAL", precoReferencia: 682.0, estoqueMinimo: 4 },
  { codigo: "SINAPI-13346", descricao: "Manta asfáltica impermeabilizante 3 mm", unidade: "m²", categoria: "MATERIAL", precoReferencia: 57.4, estoqueMinimo: 20 },
  { codigo: "LOC-0001", descricao: "Locação de betoneira 400 L", unidade: "mês", categoria: "EQUIPAMENTO", precoReferencia: 460.0, estoqueMinimo: 0 },
  { codigo: "LOC-0002", descricao: "Locação de andaime fachadeiro", unidade: "m²·mês", categoria: "EQUIPAMENTO", precoReferencia: 12.5, estoqueMinimo: 0 },
  { codigo: "LOC-0003", descricao: "Locação de grua ascensional", unidade: "mês", categoria: "EQUIPAMENTO", precoReferencia: 28500.0, estoqueMinimo: 0 },
  { codigo: "MO-0001", descricao: "Pedreiro (hora)", unidade: "h", categoria: "MAO_DE_OBRA", precoReferencia: 28.4, estoqueMinimo: 0 },
  { codigo: "MO-0002", descricao: "Servente (hora)", unidade: "h", categoria: "MAO_DE_OBRA", precoReferencia: 18.2, estoqueMinimo: 0 },
];

/** EAP padrão de edificação — [código, nome, peso financeiro %, duração relativa %] */
const EAP: Array<{ codigo: string; nome: string; peso: number; inicio: number; fim: number }> = [
  { codigo: "1", nome: "Serviços preliminares", peso: 4, inicio: 0, fim: 8 },
  { codigo: "1.1", nome: "Instalação do canteiro de obras", peso: 2.5, inicio: 0, fim: 5 },
  { codigo: "1.2", nome: "Ligações provisórias e tapumes", peso: 1.5, inicio: 3, fim: 8 },
  { codigo: "2", nome: "Fundação", peso: 14, inicio: 6, fim: 24 },
  { codigo: "2.1", nome: "Escavação e movimentação de terra", peso: 3, inicio: 6, fim: 12 },
  { codigo: "2.2", nome: "Estacas e blocos de coroamento", peso: 7, inicio: 11, fim: 20 },
  { codigo: "2.3", nome: "Vigas baldrame e impermeabilização", peso: 4, inicio: 18, fim: 24 },
  { codigo: "3", nome: "Estrutura", peso: 26, inicio: 22, fim: 52 },
  { codigo: "3.1", nome: "Formas e escoramento", peso: 7, inicio: 22, fim: 44 },
  { codigo: "3.2", nome: "Armação e concretagem de pilares", peso: 9, inicio: 26, fim: 48 },
  { codigo: "3.3", nome: "Vigas, lajes e escadas", peso: 10, inicio: 32, fim: 52 },
  { codigo: "4", nome: "Alvenaria e vedação", peso: 12, inicio: 46, fim: 68 },
  { codigo: "4.1", nome: "Alvenaria de blocos", peso: 9, inicio: 46, fim: 64 },
  { codigo: "4.2", nome: "Vergas, contravergas e encunhamento", peso: 3, inicio: 58, fim: 68 },
  { codigo: "5", nome: "Instalações", peso: 13, inicio: 52, fim: 80 },
  { codigo: "5.1", nome: "Instalações hidrossanitárias", peso: 6.5, inicio: 52, fim: 76 },
  { codigo: "5.2", nome: "Instalações elétricas e cabeamento", peso: 6.5, inicio: 56, fim: 80 },
  { codigo: "6", nome: "Cobertura", peso: 7, inicio: 62, fim: 76 },
  { codigo: "6.1", nome: "Estrutura de telhado", peso: 4, inicio: 62, fim: 70 },
  { codigo: "6.2", nome: "Telhamento e calhas", peso: 3, inicio: 68, fim: 76 },
  { codigo: "7", nome: "Acabamentos", peso: 20, inicio: 70, fim: 96 },
  { codigo: "7.1", nome: "Revestimentos de parede e forro", peso: 6, inicio: 70, fim: 84 },
  { codigo: "7.2", nome: "Pisos e rodapés", peso: 5, inicio: 78, fim: 90 },
  { codigo: "7.3", nome: "Esquadrias e vidros", peso: 4, inicio: 80, fim: 92 },
  { codigo: "7.4", nome: "Pintura geral", peso: 5, inicio: 84, fim: 96 },
  { codigo: "8", nome: "Entrega", peso: 4, inicio: 94, fim: 100 },
  { codigo: "8.1", nome: "Limpeza final e desmobilização", peso: 2, inicio: 94, fim: 98 },
  { codigo: "8.2", nome: "Vistoria, as-built e habite-se", peso: 2, inicio: 96, fim: 100 },
];

type DefObra = {
  codigo: string;
  nome: string;
  descricao: string;
  cliente: number;
  responsavel: number;
  endereco: string;
  cidade: string;
  uf: string;
  status: string;
  inicioOffset: number; // dias em relação a hoje
  duracao: number; // dias
  valorContrato: number;
  area: number;
  /** desvio de execução: >0 adiantada, <0 atrasada (em pontos percentuais) */
  desvio: number;
  /** fator de custo realizado sobre o orçado */
  fatorCusto: number;
};

const OBRAS: DefObra[] = [
  {
    codigo: "OB-2025-001",
    nome: "Residencial Vitória Régia — Torre A",
    descricao: "Edifício residencial de 18 pavimentos, 72 unidades, com dois subsolos de garagem.",
    cliente: 0, responsavel: 1,
    endereco: "Av. das Amoreiras, 2450", cidade: "Campinas", uf: "SP",
    status: "EXECUCAO", inicioOffset: -430, duracao: 720,
    valorContrato: 28_400_000, area: 12_800, desvio: -6, fatorCusto: 1.07,
  },
  {
    codigo: "OB-2025-004",
    nome: "Galpão Logístico Meridiano",
    descricao: "Galpão industrial em estrutura metálica com 6.400 m² e pátio de manobras.",
    cliente: 3, responsavel: 2,
    endereco: "Rod. Anhanguera, km 68 — Lote 12", cidade: "Jundiaí", uf: "SP",
    status: "EXECUCAO", inicioOffset: -265, duracao: 420,
    valorContrato: 9_750_000, area: 6_400, desvio: 3, fatorCusto: 0.94,
  },
  {
    codigo: "OB-2026-002",
    nome: "Reforma da Escola Municipal Itatiba",
    descricao: "Reforma estrutural e ampliação de 6 salas de aula — contrato público com medições mensais.",
    cliente: 2, responsavel: 1,
    endereco: "Rua Carlos Gomes, 180", cidade: "Itatiba", uf: "SP",
    status: "EXECUCAO", inicioOffset: -145, duracao: 300,
    valorContrato: 3_180_000, area: 1_450, desvio: -11, fatorCusto: 1.12,
  },
  {
    codigo: "OB-2026-005",
    nome: "Condomínio Alvorada — Retrofit de fachada",
    descricao: "Recuperação estrutural e retrofit de fachada de 4 blocos residenciais.",
    cliente: 1, responsavel: 2,
    endereco: "Rua dos Ipês, 77", cidade: "Campinas", uf: "SP",
    status: "PARALISADA", inicioOffset: -190, duracao: 240,
    valorContrato: 2_450_000, area: 3_100, desvio: -24, fatorCusto: 1.02,
  },
  {
    codigo: "OB-2026-008",
    nome: "Residencial Vitória Régia — Torre B",
    descricao: "Segunda torre do empreendimento, em fase de projeto executivo e mobilização.",
    cliente: 0, responsavel: 1,
    endereco: "Av. das Amoreiras, 2450 — Bloco B", cidade: "Campinas", uf: "SP",
    status: "PLANEJAMENTO", inicioOffset: 25, duracao: 700,
    valorContrato: 29_900_000, area: 12_800, desvio: 0, fatorCusto: 1.0,
  },
  {
    codigo: "OB-2024-003",
    nome: "Casa Alto Padrão Salgueiro",
    descricao: "Residência unifamiliar de 640 m² com piscina e área gourmet. Obra concluída e entregue.",
    cliente: 4, responsavel: 2,
    endereco: "Alameda das Palmeiras, 320", cidade: "Valinhos", uf: "SP",
    status: "CONCLUIDA", inicioOffset: -690, duracao: 480,
    valorContrato: 4_260_000, area: 640, desvio: 0, fatorCusto: 0.98,
  },
];

const FUNCOES = [
  { funcao: "Mestre de obras", custoDiario: 420, vinculo: "CLT" },
  { funcao: "Encarregado de estrutura", custoDiario: 340, vinculo: "CLT" },
  { funcao: "Pedreiro", custoDiario: 250, vinculo: "CLT" },
  { funcao: "Pedreiro", custoDiario: 260, vinculo: "TERCEIRO" },
  { funcao: "Servente", custoDiario: 160, vinculo: "CLT" },
  { funcao: "Servente", custoDiario: 155, vinculo: "TERCEIRO" },
  { funcao: "Carpinteiro", custoDiario: 275, vinculo: "CLT" },
  { funcao: "Armador", custoDiario: 280, vinculo: "TERCEIRO" },
  { funcao: "Eletricista", custoDiario: 300, vinculo: "AUTONOMO" },
  { funcao: "Encanador", custoDiario: 290, vinculo: "AUTONOMO" },
  { funcao: "Pintor", custoDiario: 240, vinculo: "TERCEIRO" },
  { funcao: "Azulejista", custoDiario: 285, vinculo: "TERCEIRO" },
  { funcao: "Apontador", custoDiario: 190, vinculo: "CLT" },
  { funcao: "Vigia", custoDiario: 150, vinculo: "TERCEIRO" },
];

const NOMES = [
  "José Aparecido Lima", "Antônio Carlos Souza", "Marcos Vinícius Alves", "Sebastião Rodrigues",
  "João Batista Ferreira", "Luiz Henrique Campos", "Paulo Roberto Dias", "Francisco das Chagas",
  "Edinaldo Barbosa", "Gilberto Moreira", "Wanderson Silva", "Cícero Nascimento",
  "Adriano Pereira", "Reginaldo Santos", "Valdir Oliveira", "Josenildo Ramos",
  "Cleiton Araújo", "Fábio Junior Melo", "Genivaldo Costa", "Odair José Pinto",
  "Ronaldo Teixeira", "Everaldo Macedo", "Maurício Prado", "Elias Fontes",
  "Nilson Batista", "Raimundo Cardoso", "Aparecida Gomes", "Marli dos Santos",
];

const EPIS = [
  { equipamento: "Capacete classe B", ca: "CA-31469" },
  { equipamento: "Bota de segurança com biqueira", ca: "CA-42155" },
  { equipamento: "Luva de raspa", ca: "CA-28503" },
  { equipamento: "Óculos de proteção", ca: "CA-15426" },
  { equipamento: "Cinturão paraquedista", ca: "CA-35952" },
  { equipamento: "Protetor auricular plug", ca: "CA-19271" },
];

const ATIVIDADES_DIARIO = [
  "Concretagem da laje do 8º pavimento — 62 m³ de concreto usinado.",
  "Montagem de formas e escoramento dos pilares do pavimento tipo.",
  "Armação de vigas do 7º pavimento e conferência de bitolas com o projeto estrutural.",
  "Execução de alvenaria de vedação nos apartamentos 401 a 406.",
  "Assentamento de tubulação hidrossanitária nos shafts do bloco central.",
  "Passagem de eletrodutos e caixas de derivação no 5º pavimento.",
  "Chapisco e emboço das fachadas norte e leste.",
  "Aplicação de contrapiso nas áreas comuns do térreo.",
  "Assentamento de porcelanato nos halls de circulação.",
  "Recebimento e conferência de carga de aço CA-50 e CA-60.",
  "Impermeabilização de reservatório inferior com manta asfáltica.",
  "Instalação de esquadrias de alumínio nos pavimentos 3 e 4.",
];

const OCORRENCIAS = [
  "Chuva forte no período da tarde — serviços externos paralisados às 14h30.",
  "Atraso na entrega de concreto usinado; concretagem deslocada para o dia seguinte.",
  "Falta de energia da concessionária por 2h — betoneira e serra circular parados.",
  "Inspeção do engenheiro fiscal do cliente; nenhuma não conformidade registrada.",
  "Identificada divergência entre projeto estrutural e hidráulico no shaft do eixo C.",
  "Treinamento de segurança (DDS) sobre trabalho em altura para toda a equipe.",
  null, null, null, null,
];

const PENDENCIAS = [
  "Aguardando liberação do projeto executivo de instalações revisado.",
  "Solicitar reposição de EPIs — luvas e óculos de proteção.",
  "Cobrar fornecedor sobre a entrega das esquadrias (prazo estourado).",
  "Providenciar aterramento provisório do canteiro.",
  null, null, null,
];

const DOCUMENTOS = [
  { nome: "Projeto arquitetônico executivo — R04", categoria: "ARQUITETONICO", ext: "pdf" },
  { nome: "Projeto estrutural — fundações", categoria: "ESTRUTURAL", ext: "pdf" },
  { nome: "Projeto estrutural — pavimento tipo", categoria: "ESTRUTURAL", ext: "pdf" },
  { nome: "Projeto elétrico — prumadas", categoria: "ELETRICO", ext: "pdf" },
  { nome: "Projeto hidrossanitário — R02", categoria: "HIDRAULICO", ext: "pdf" },
  { nome: "ART de execução — CREA-SP", categoria: "ART_RRT", ext: "pdf" },
  { nome: "Contrato de empreitada global", categoria: "CONTRATO", ext: "pdf" },
  { nome: "Alvará de construção", categoria: "LICENCA", ext: "pdf" },
  { nome: "Relatório fotográfico — fundações", categoria: "FOTO", ext: "zip" },
  { nome: "Memorial descritivo de acabamentos", categoria: "OUTRO", ext: "docx" },
];

// ── seed ─────────────────────────────────────────────────────

async function main() {
  console.log("Limpando o banco...");
  await limpar();

  // Usuários ------------------------------------------------
  const senhaHash = hashSync("obraflow123", 10);
  const usuarios = [];
  for (const u of USUARIOS) {
    usuarios.push(await prisma.user.create({ data: { ...u, senhaHash } }));
  }
  console.log(`${usuarios.length} usuários`);

  // Clientes e fornecedores ---------------------------------
  const clientes = [];
  for (const c of CLIENTES) {
    clientes.push(
      await prisma.cliente.create({
        data: {
          ...c,
          email: `contato@${c.nome.split(" ")[0]!.toLowerCase().replace(/\W/g, "")}.com.br`,
          telefone: `(19) 9${inteiro(6000, 9999)}-${inteiro(1000, 9999)}`,
          endereco: `Rua ${escolha(["das Flores", "Barão de Jaguara", "XV de Novembro", "Sete de Setembro"])}, ${inteiro(50, 1800)}`,
        },
      }),
    );
  }

  const fornecedores = [];
  for (const f of FORNECEDORES) {
    fornecedores.push(
      await prisma.fornecedor.create({
        data: {
          ...f,
          email: `vendas@${f.nome.split(" ")[0]!.toLowerCase().replace(/\W/g, "")}.com.br`,
          telefone: `(19) 3${inteiro(200, 999)}-${inteiro(1000, 9999)}`,
          cidade: escolha(["Campinas", "Jundiaí", "Sumaré", "Indaiatuba", "Valinhos"]),
          uf: "SP",
        },
      }),
    );
  }
  console.log(`${clientes.length} clientes, ${fornecedores.length} fornecedores`);

  // Materiais -----------------------------------------------
  const materiais = [];
  for (const m of MATERIAIS) materiais.push(await prisma.material.create({ data: m }));
  const materiaisEstocaveis = materiais.filter((m) => m.categoria === "MATERIAL");
  console.log(`${materiais.length} materiais`);

  // Obras ---------------------------------------------------
  for (const def of OBRAS) {
    const inicio = dia(def.inicioOffset);
    const previstaFim = dia(def.duracao, inicio);
    const concluida = def.status === "CONCLUIDA";
    const dataFim = concluida ? dia(inteiro(-14, 10), previstaFim) : null;

    const obra = await prisma.obra.create({
      data: {
        codigo: def.codigo,
        nome: def.nome,
        descricao: def.descricao,
        clienteId: clientes[def.cliente]!.id,
        responsavelId: usuarios[def.responsavel]!.id,
        endereco: def.endereco,
        cidade: def.cidade,
        uf: def.uf,
        cep: `1${inteiro(3000, 3999)}-${inteiro(100, 999)}`,
        status: def.status,
        dataInicio: inicio,
        dataPrevistaFim: previstaFim,
        dataFim,
        valorContrato: def.valorContrato,
        areaConstruida: def.area,
      },
    });

    // avanço físico esperado pelo cronograma, na data de hoje
    const decorrido = clamp(diasEntre(inicio, HOJE) / def.duracao, 0, 1) * 100;
    const avancoPrevisto = concluida ? 100 : decorrido;
    const avancoReal = concluida
      ? 100
      : def.status === "PLANEJAMENTO"
        ? 0
        : clamp(avancoPrevisto + def.desvio, 0, 100);

    // Etapas (EAP) ------------------------------------------
    const etapasPorCodigo = new Map<string, { id: string; peso: number; nome: string; codigo: string }>();
    let ordem = 0;
    for (const e of EAP) {
      const paiCodigo = e.codigo.includes(".") ? e.codigo.split(".")[0]! : null;
      const dIni = dia(Math.round((e.inicio / 100) * def.duracao), inicio);
      const dFim = dia(Math.round((e.fim / 100) * def.duracao), inicio);

      // progresso: proporcional ao quanto do intervalo da etapa já passou,
      // deslocado pelo desvio da obra e com ruído para gerar etapas atrasadas.
      let pct: number;
      if (def.status === "PLANEJAMENTO") pct = 0;
      else if (concluida) pct = 100;
      else {
        const bruto = ((avancoReal - e.inicio) / Math.max(1, e.fim - e.inicio)) * 100;
        pct = clamp(bruto + (bruto > 0 && bruto < 100 ? entre(-14, 8) : 0), 0, 100);
      }

      const criada = await prisma.etapa.create({
        data: {
          obraId: obra.id,
          parentId: paiCodigo ? (etapasPorCodigo.get(paiCodigo)?.id ?? null) : null,
          codigo: e.codigo,
          nome: e.nome,
          dataInicio: dIni,
          dataFim: dFim,
          percentualConcluido: r2(pct),
          pesoFinanceiro: e.peso,
          responsavelId: usuarios[def.responsavel]!.id,
          ordem: ordem++,
        },
      });
      etapasPorCodigo.set(e.codigo, { id: criada.id, peso: e.peso, nome: e.nome, codigo: e.codigo });
    }

    // dependências entre as macroetapas (fim → início)
    const macros = EAP.filter((e) => !e.codigo.includes("."));
    for (let i = 1; i < macros.length; i++) {
      await prisma.dependenciaEtapa.create({
        data: {
          predecessoraId: etapasPorCodigo.get(macros[i - 1]!.codigo)!.id,
          sucessoraId: etapasPorCodigo.get(macros[i]!.codigo)!.id,
          tipo: "FS",
          folgaDias: inteiro(-5, 3),
        },
      });
    }

    // Orçamento ---------------------------------------------
    // BDI já embutido: o custo direto orçado fica em ~78% do contrato.
    const custoDireto = def.valorContrato * 0.78;
    const folhas = EAP.filter((e) => e.codigo.includes("."));
    const pesoTotalFolhas = folhas.reduce((s, e) => s + e.peso, 0);
    const itensOrcamento: Array<{ id: string; categoria: string; total: number; etapaId: string }> = [];

    let ordemItem = 0;
    for (const folha of folhas) {
      const verbaEtapa = (folha.peso / pesoTotalFolhas) * custoDireto;
      const etapa = etapasPorCodigo.get(folha.codigo)!;

      // cada etapa recebe de 2 a 4 itens, distribuídos entre as categorias
      const composicao: Array<[string, number]> = [
        ["MATERIAL", 0.52],
        ["MAO_DE_OBRA", 0.33],
        ["EQUIPAMENTO", 0.1],
        ["SERVICO", 0.05],
      ];

      for (const [categoria, fracao] of composicao) {
        const valor = verbaEtapa * fracao;
        if (valor < 1500) continue;

        const candidatos = materiais.filter((m) =>
          categoria === "SERVICO" ? m.categoria === "MAO_DE_OBRA" : m.categoria === categoria,
        );
        const mat = candidatos.length ? escolha(candidatos) : null;
        const unitario = mat ? r2(mat.precoReferencia * entre(0.95, 1.12)) : r2(entre(50, 400));
        const quantidade = r2(valor / unitario);

        const item = await prisma.itemOrcamento.create({
          data: {
            obraId: obra.id,
            etapaId: etapa.id,
            materialId: mat?.id ?? null,
            codigo: mat?.codigo ?? `INT-${String(ordemItem + 1).padStart(4, "0")}`,
            descricao: mat
              ? mat.descricao
              : `${categoria === "SERVICO" ? "Serviço técnico" : "Verba"} — ${folha.nome}`,
            unidade: mat?.unidade ?? "vb",
            quantidade,
            valorUnitario: unitario,
            categoria,
            ordem: ordemItem++,
          },
        });
        itensOrcamento.push({ id: item.id, categoria, total: quantidade * unitario, etapaId: etapa.id });
      }
    }

    // administração local da obra (canteiro, engenheiro, encargos)
    const admin = await prisma.itemOrcamento.create({
      data: {
        obraId: obra.id,
        codigo: "INT-ADM",
        descricao: "Administração local da obra (engenharia, encargos e canteiro)",
        unidade: "mês",
        quantidade: Math.round(def.duracao / 30),
        valorUnitario: r2((def.valorContrato * 0.06) / Math.max(1, Math.round(def.duracao / 30))),
        categoria: "ADMINISTRATIVO",
        ordem: ordemItem++,
      },
    });
    itensOrcamento.push({
      id: admin.id,
      categoria: "ADMINISTRATIVO",
      total: admin.quantidade * admin.valorUnitario,
      etapaId: "",
    });

    // Equipe ------------------------------------------------
    const qtdEquipe = def.status === "PLANEJAMENTO" ? 2 : inteiro(8, 14);
    const equipe = [];
    for (let i = 0; i < qtdEquipe; i++) {
      const f = FUNCOES[i % FUNCOES.length]!;
      const nome = NOMES[(OBRAS.indexOf(def) * 5 + i) % NOMES.length]!;
      const func = await prisma.funcionario.create({
        data: {
          nome,
          cpf: String(inteiro(10_000_000_000, 99_999_999_999)),
          funcao: f.funcao,
          tipoVinculo: f.vinculo,
          empresa: f.vinculo === "TERCEIRO" ? escolha(["Empreiteira Solidez ME", "JB Serviços de Construção"]) : null,
          custoDiario: f.custoDiario,
          custoHora: r2(f.custoDiario / 8),
          admissao: dia(inteiro(-400, -30)),
          ativo: !concluida,
        },
      });
      equipe.push(func);
      await prisma.alocacaoFuncionario.create({
        data: {
          funcionarioId: func.id,
          obraId: obra.id,
          dataInicio: dia(inteiro(0, 60), inicio),
          dataFim: concluida ? dataFim : null,
        },
      });
      for (const epi of EPIS.slice(0, inteiro(2, 5))) {
        await prisma.entregaEPI.create({
          data: {
            funcionarioId: func.id,
            equipamento: epi.equipamento,
            ca: epi.ca,
            quantidade: 1,
            dataEntrega: dia(inteiro(1, 30), inicio),
            dataValidade: dia(inteiro(200, 700), inicio),
          },
        });
      }
    }

    // Compras -----------------------------------------------
    // Distribui solicitações ao longo da obra, cada uma num ponto do workflow.
    const qtdSolicitacoes = def.status === "PLANEJAMENTO" ? 2 : inteiro(6, 10);
    const estagios = [
      "AGUARDANDO_APROVACAO",
      "APROVADA",
      "EM_COTACAO",
      "PEDIDO_EMITIDO",
      "PEDIDO_EMITIDO",
      "PEDIDO_EMITIDO",
      "RASCUNHO",
      "REPROVADA",
    ];
    let numSolic = 0;
    let numPedido = 0;

    for (let i = 0; i < qtdSolicitacoes; i++) {
      const status = def.status === "PLANEJAMENTO" ? "RASCUNHO" : estagios[i % estagios.length]!;
      const dataCriacao = dia(inteiro(-Math.min(120, Math.max(10, diasEntre(inicio, HOJE))), -2));
      const aprovada = ["APROVADA", "EM_COTACAO", "PEDIDO_EMITIDO"].includes(status);

      const solicitacao = await prisma.solicitacaoCompra.create({
        data: {
          numero: `SC-${obra.codigo.slice(3)}-${String(++numSolic).padStart(3, "0")}`,
          obraId: obra.id,
          solicitanteId: usuarios[def.responsavel]!.id,
          aprovadorId: aprovada || status === "REPROVADA" ? usuarios[0]!.id : null,
          status,
          prioridade: escolha(["BAIXA", "NORMAL", "NORMAL", "ALTA", "URGENTE"]),
          justificativa: escolha([
            "Reposição de estoque para a frente de serviço em andamento.",
            "Material necessário para a concretagem programada da próxima semana.",
            "Consumo acima do previsto na etapa de alvenaria.",
            "Início da frente de acabamentos conforme cronograma.",
          ]),
          dataNecessida: dia(inteiro(5, 40), dataCriacao),
          dataAprovacao: aprovada || status === "REPROVADA" ? dia(inteiro(1, 6), dataCriacao) : null,
          motivoRecusa:
            status === "REPROVADA"
              ? "Quantidade acima da necessidade da etapa. Revisar com base no saldo de estoque."
              : null,
          criadoEm: dataCriacao,
        },
      });

      const itens: Array<{
        materialId: string;
        quantidade: number;
        unidade: string;
        preco: number;
      }> = [];
      for (let j = 0; j < inteiro(2, 5); j++) {
        const mat = escolha(materiaisEstocaveis);
        if (itens.some((it) => it.materialId === mat.id)) continue;
        const quantidade = r2(entre(20, 800) * (mat.precoReferencia > 100 ? 0.08 : 1));
        itens.push({ materialId: mat.id, quantidade, unidade: mat.unidade, preco: mat.precoReferencia });
        await prisma.itemSolicitacao.create({
          data: {
            solicitacaoId: solicitacao.id,
            materialId: mat.id,
            quantidade,
            unidade: mat.unidade,
            observacao: rand() > 0.7 ? "Conferir marca homologada em projeto." : null,
          },
        });
      }
      const baseValor = itens.reduce((s, it) => s + it.quantidade * it.preco, 0);

      // Cotações: aparecem a partir de EM_COTACAO
      let cotacaoVencedora: { id: string; fornecedorId: string; valorTotal: number; prazo: number; cond: string } | null =
        null;
      if (status === "EM_COTACAO" || status === "PEDIDO_EMITIDO") {
        const concorrentes = [...fornecedores].sort(() => rand() - 0.5).slice(0, 3);
        let melhor = Infinity;
        const criadas = [];
        for (const forn of concorrentes) {
          const valorTotal = r2(baseValor * entre(0.92, 1.18));
          const c = await prisma.cotacao.create({
            data: {
              solicitacaoId: solicitacao.id,
              fornecedorId: forn.id,
              valorTotal,
              prazoEntregaDias: Math.max(1, forn.prazoMedio + inteiro(-1, 5)),
              condicaoPagamento: escolha(["À vista", "28 dias", "28/56 dias", "30/60/90 dias"]),
              observacao: rand() > 0.6 ? "Frete incluso para o canteiro." : null,
              data: dia(inteiro(1, 5), solicitacao.dataAprovacao ?? dataCriacao),
            },
          });
          criadas.push({ c, forn, valorTotal });
          melhor = Math.min(melhor, valorTotal);
        }
        const vencedora = criadas.find((x) => x.valorTotal === melhor)!;
        await prisma.cotacao.update({ where: { id: vencedora.c.id }, data: { selecionada: true } });
        cotacaoVencedora = {
          id: vencedora.c.id,
          fornecedorId: vencedora.forn.id,
          valorTotal: vencedora.valorTotal,
          prazo: vencedora.c.prazoEntregaDias,
          cond: vencedora.c.condicaoPagamento,
        };
      }

      // Pedido de compra + recebimento + estoque + financeiro
      if (status === "PEDIDO_EMITIDO" && cotacaoVencedora) {
        const dataEmissao = dia(inteiro(1, 4), solicitacao.dataAprovacao ?? dataCriacao);
        const prevista = dia(cotacaoVencedora.prazo, dataEmissao);
        const jaVenceu = prevista < HOJE;
        const statusPedido = !jaVenceu ? "EMITIDO" : rand() > 0.25 ? "RECEBIDO" : "PARCIAL";

        const pedido = await prisma.pedidoCompra.create({
          data: {
            numero: `PC-${obra.codigo.slice(3)}-${String(++numPedido).padStart(3, "0")}`,
            obraId: obra.id,
            fornecedorId: cotacaoVencedora.fornecedorId,
            solicitacaoId: solicitacao.id,
            cotacaoId: cotacaoVencedora.id,
            status: statusPedido,
            dataEmissao,
            dataPrevistaEntrega: prevista,
            dataEntrega: statusPedido === "RECEBIDO" ? dia(inteiro(-2, 4), prevista) : null,
            condicaoPagamento: cotacaoVencedora.cond,
            valorTotal: cotacaoVencedora.valorTotal,
          },
        });

        const proporcao = cotacaoVencedora.valorTotal / Math.max(1, baseValor);
        for (const it of itens) {
          const unit = r2(it.preco * proporcao);
          const recebida =
            statusPedido === "RECEBIDO"
              ? it.quantidade
              : statusPedido === "PARCIAL"
                ? r2(it.quantidade * entre(0.35, 0.8))
                : 0;
          await prisma.itemPedido.create({
            data: {
              pedidoId: pedido.id,
              materialId: it.materialId,
              quantidade: it.quantidade,
              quantidadeRecebida: recebida,
              valorUnitario: unit,
            },
          });

          if (recebida > 0) {
            await prisma.movimentacaoEstoque.create({
              data: {
                obraId: obra.id,
                materialId: it.materialId,
                pedidoId: pedido.id,
                responsavelId: usuarios[3]!.id,
                tipo: "ENTRADA",
                quantidade: recebida,
                valorUnitario: unit,
                data: pedido.dataEntrega ?? prevista,
                documento: `NF-e ${inteiro(10000, 99999)}`,
                observacao: statusPedido === "PARCIAL" ? "Entrega parcial — saldo pendente." : null,
              },
            });
            // consumo em obra: a maior parte do que entrou já foi aplicada
            const consumo = r2(recebida * entre(0.45, 0.95));
            await prisma.movimentacaoEstoque.create({
              data: {
                obraId: obra.id,
                materialId: it.materialId,
                responsavelId: usuarios[def.responsavel]!.id,
                tipo: "SAIDA",
                quantidade: consumo,
                valorUnitario: unit,
                data: dia(inteiro(1, 20), pedido.dataEntrega ?? prevista),
                observacao: "Requisição para frente de serviço.",
              },
            });
            const saldo = r2(recebida - consumo);
            await prisma.saldoEstoque.upsert({
              where: { obraId_materialId: { obraId: obra.id, materialId: it.materialId } },
              create: {
                obraId: obra.id,
                materialId: it.materialId,
                quantidade: saldo,
                localArmazenamento: escolha(["Almoxarifado central", "Pátio", "Depósito subsolo", "Canteiro - área 2"]),
              },
              update: { quantidade: { increment: saldo } },
            });
          }
        }

        // duplicata do pedido no contas a pagar
        const vencimento = dia(inteiro(20, 45), dataEmissao);
        // ~20% dos títulos vencidos continuam em aberto — é o que alimenta os
        // alertas de inadimplência do painel.
        const pago = vencimento < dia(-3) && rand() > 0.2;
        await prisma.lancamentoFinanceiro.create({
          data: {
            obraId: obra.id,
            tipo: "PAGAR",
            categoria: "MATERIAL",
            descricao: `Pedido ${pedido.numero} — ${fornecedores.find((f) => f.id === cotacaoVencedora!.fornecedorId)!.nome}`,
            valor: cotacaoVencedora.valorTotal,
            dataVencimento: vencimento,
            dataPagamento: pago ? dia(inteiro(-4, 2), vencimento) : null,
            status: pago ? "PAGO" : vencimento < HOJE ? "ATRASADO" : "PENDENTE",
            formaPagamento: escolha(["BOLETO", "PIX", "TRANSFERENCIA"]),
            centroCusto: obra.codigo,
            documento: `NF-e ${inteiro(10000, 99999)}`,
            fornecedorId: cotacaoVencedora.fornecedorId,
            pedidoCompraId: pedido.id,
          },
        });
      }
    }

    // Diário de obra ----------------------------------------
    if (def.status !== "PLANEJAMENTO") {
      const diasDiario = concluida ? 8 : 22;
      for (let d = 1; d <= diasDiario; d++) {
        const dataDiario = dia(-d * (concluida ? 30 : 2), concluida ? (dataFim ?? HOJE) : HOJE);
        if (dataDiario < inicio) break;
        if (dataDiario.getUTCDay() === 0) continue; // domingo
        const clima = escolha(["BOM", "BOM", "BOM", "NUBLADO", "CHUVOSO"] as const);
        await prisma.diarioObra.create({
          data: {
            obraId: obra.id,
            autorId: usuarios[def.responsavel]!.id,
            data: dataDiario,
            climaManha: clima,
            climaTarde: escolha(["BOM", "NUBLADO", "CHUVOSO"] as const),
            temperatura: r2(entre(16, 34)),
            condicaoTrabalho: clima === "CHUVOSO" ? escolha(["PARCIAL", "IMPRATICAVEL"]) : "PRATICAVEL",
            efetivoTotal: inteiro(Math.max(2, equipe.length - 3), equipe.length + 6),
            atividades: [escolha(ATIVIDADES_DIARIO), escolha(ATIVIDADES_DIARIO)]
              .filter((v, i, a) => a.indexOf(v) === i)
              .map((a) => `• ${a}`)
              .join("\n"),
            equipamentos: escolha([
              "Betoneira 400 L, serra circular, vibrador de imersão.",
              "Grua ascensional, bomba de concreto, andaimes fachadeiros.",
              "Retroescavadeira, caminhão basculante, compactador de solo.",
              "Policorte, furadeira de impacto, nível a laser.",
            ]),
            ocorrencias: escolha(OCORRENCIAS),
            pendencias: escolha(PENDENCIAS),
          },
        });
      }
    }

    // Medições ----------------------------------------------
    const mesesDecorridos = Math.max(0, Math.floor(diasEntre(inicio, concluida ? dataFim! : HOJE) / 30));
    const qtdMedicoes = def.status === "PLANEJAMENTO" ? 0 : Math.min(mesesDecorridos, concluida ? 12 : 10);
    let acumuladoAnterior = 0;
    const etapasFolha = folhas.map((f) => etapasPorCodigo.get(f.codigo)!);

    for (let n = 1; n <= qtdMedicoes; n++) {
      const periodoInicio = dia((n - 1) * 30, inicio);
      const periodoFim = dia(n * 30 - 1, inicio);
      const acumulado = concluida
        ? (n / qtdMedicoes) * 100
        : clamp((avancoReal * n) / qtdMedicoes, 0, avancoReal);
      const doPeriodo = acumulado - acumuladoAnterior;

      const ultima = n === qtdMedicoes;
      const status = concluida
        ? "APROVADA"
        : ultima
          ? escolha(["ENVIADA", "RASCUNHO"])
          : n === qtdMedicoes - 1 && rand() > 0.6
            ? "ENVIADA"
            : "APROVADA";

      // O faturado fica abaixo do executado: retenção contratual (~5%) e
      // glosas do fiscal. É isso que separa a curva física da financeira.
      const retencao = entre(0.03, 0.11);
      const valorMedido = r2((doPeriodo / 100) * def.valorContrato * (1 - retencao));
      const medicao = await prisma.medicao.create({
        data: {
          numero: n,
          obraId: obra.id,
          aprovadorId: status === "APROVADA" ? usuarios[0]!.id : null,
          periodoInicio,
          periodoFim,
          percentualAcumulado: r2(acumulado),
          valorMedido,
          status,
          dataAprovacao: status === "APROVADA" ? dia(inteiro(3, 12), periodoFim) : null,
          observacao: ultima && status === "RASCUNHO" ? "Aguardando fechamento do período." : null,
        },
      });

      // itens da medição: distribui o avanço do período entre as etapas ativas
      const ativas = etapasFolha.filter((_, idx) => {
        const e = folhas[idx]!;
        return e.inicio <= acumulado + 8 && e.fim >= acumuladoAnterior - 8;
      });
      const pesoAtivas = ativas.reduce((s, e) => s + e.peso, 0) || 1;
      for (const e of ativas) {
        const parcela = (e.peso / pesoAtivas) * doPeriodo;
        await prisma.itemMedicao.create({
          data: {
            medicaoId: medicao.id,
            etapaId: e.id,
            percentualPeriodo: r2(parcela),
            percentualAcum: r2(Math.min(100, acumulado)),
            valor: r2((parcela / 100) * def.valorContrato * (1 - retencao)),
          },
        });
      }

      // medição aprovada vira contas a receber
      if (status === "APROVADA") {
        const venc = dia(30, medicao.dataAprovacao!);
        const recebido = venc < dia(-5) && rand() > 0.18;
        await prisma.lancamentoFinanceiro.create({
          data: {
            obraId: obra.id,
            tipo: "RECEBER",
            categoria: "MEDICAO",
            descricao: `Medição nº ${n} — ${def.nome}`,
            valor: valorMedido,
            dataVencimento: venc,
            dataPagamento: recebido ? dia(inteiro(-2, 8), venc) : null,
            status: recebido ? "PAGO" : venc < HOJE ? "ATRASADO" : "PENDENTE",
            formaPagamento: "TRANSFERENCIA",
            centroCusto: obra.codigo,
            documento: `NF-e ${inteiro(10000, 99999)}`,
            clienteId: clientes[def.cliente]!.id,
            medicaoId: medicao.id,
          },
        });
      }

      acumuladoAnterior = acumulado;
    }

    // Financeiro: custos mensais (mão de obra, equipamentos, administrativo)
    const mesesCorridos = Math.max(1, mesesDecorridos);
    const orcadoPorCategoria = itensOrcamento.reduce<Record<string, number>>((acc, it) => {
      acc[it.categoria] = (acc[it.categoria] ?? 0) + it.total;
      return acc;
    }, {});

    for (const [categoria, orcado] of Object.entries(orcadoPorCategoria)) {
      let realizadoTotal = orcado * (avancoReal / 100) * def.fatorCusto;

      // Material: os pedidos de compra já lançaram parte do custo. O restante
      // representa as compras feitas antes do sistema (notas avulsas, contratos
      // de fornecimento) e é rateado mês a mês.
      if (categoria === "MATERIAL") {
        const jaLancado = await prisma.lancamentoFinanceiro.aggregate({
          where: { obraId: obra.id, tipo: "PAGAR", categoria: "MATERIAL" },
          _sum: { valor: true },
        });
        realizadoTotal -= jaLancado._sum.valor ?? 0;
      }

      if (realizadoTotal <= 0) continue;
      const parcelas = Math.max(1, mesesCorridos);

      for (let m = 0; m < parcelas; m++) {
        const venc = dia(m * 30 + 25, inicio);
        if (venc > dia(60)) break;
        const valor = r2((realizadoTotal / parcelas) * entre(0.85, 1.15));
        if (valor < 200) continue;
        const pago = venc < dia(-2) && rand() > 0.14;
        await prisma.lancamentoFinanceiro.create({
          data: {
            obraId: obra.id,
            tipo: "PAGAR",
            categoria,
            descricao:
              categoria === "MAO_DE_OBRA"
                ? `Folha e encargos de mão de obra — ${venc.toLocaleDateString("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })}`
                : categoria === "MATERIAL"
                  ? `Fornecimento de materiais — competência ${m + 1}`
                  : categoria === "EQUIPAMENTO"
                    ? `Locação de equipamentos — competência ${m + 1}`
                    : categoria === "SERVICO"
                      ? "Serviços técnicos especializados"
                      : "Administração local da obra",
            valor,
            dataVencimento: venc,
            dataPagamento: pago ? dia(inteiro(-3, 1), venc) : null,
            status: pago ? "PAGO" : venc < HOJE ? "ATRASADO" : "PENDENTE",
            formaPagamento: escolha(["PIX", "TRANSFERENCIA", "BOLETO"]),
            centroCusto: obra.codigo,
            fornecedorId: rand() > 0.5 ? escolha(fornecedores).id : null,
          },
        });
      }
    }

    // impostos sobre o faturamento medido
    const faturado = await prisma.lancamentoFinanceiro.aggregate({
      where: { obraId: obra.id, tipo: "RECEBER" },
      _sum: { valor: true },
    });
    if ((faturado._sum.valor ?? 0) > 0) {
      const base = faturado._sum.valor!;
      for (let m = 0; m < Math.min(6, mesesCorridos); m++) {
        const venc = dia(m * 30 + 20, dia(-Math.min(180, mesesCorridos * 30)));
        await prisma.lancamentoFinanceiro.create({
          data: {
            obraId: obra.id,
            tipo: "PAGAR",
            categoria: "IMPOSTO",
            descricao: `Tributos sobre faturamento (ISS, PIS/COFINS, IRPJ/CSLL) — parcela ${m + 1}`,
            valor: r2((base * 0.0865) / Math.min(6, mesesCorridos)),
            dataVencimento: venc,
            dataPagamento: venc < HOJE ? venc : null,
            status: venc < HOJE ? "PAGO" : "PENDENTE",
            formaPagamento: "BOLETO",
            centroCusto: obra.codigo,
          },
        });
      }
    }

    // Documentos --------------------------------------------
    for (const doc of DOCUMENTOS.slice(0, inteiro(6, DOCUMENTOS.length))) {
      await prisma.documento.create({
        data: {
          obraId: obra.id,
          autorId: usuarios[def.responsavel]!.id,
          nome: doc.nome,
          categoria: doc.categoria,
          arquivo: `/uploads/${obra.codigo}/${doc.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.${doc.ext}`,
          tamanhoKb: inteiro(180, 24000),
          versao: `${inteiro(1, 4)}.${inteiro(0, 9)}`,
          criadoEm: dia(inteiro(0, 90), inicio),
        },
      });
    }

    console.log(`✓ ${obra.codigo} — ${obra.nome}`);
  }

  // Resumo ---------------------------------------------------
  const [nObras, nEtapas, nItens, nSolic, nPed, nMov, nDiarios, nMed, nLanc, nDocs, nFunc] =
    await Promise.all([
      prisma.obra.count(),
      prisma.etapa.count(),
      prisma.itemOrcamento.count(),
      prisma.solicitacaoCompra.count(),
      prisma.pedidoCompra.count(),
      prisma.movimentacaoEstoque.count(),
      prisma.diarioObra.count(),
      prisma.medicao.count(),
      prisma.lancamentoFinanceiro.count(),
      prisma.documento.count(),
      prisma.funcionario.count(),
    ]);

  console.log(`
Banco populado:
  obras ................ ${nObras}
  etapas (EAP) ......... ${nEtapas}
  itens de orçamento ... ${nItens}
  solicitações ......... ${nSolic}
  pedidos de compra .... ${nPed}
  mov. de estoque ...... ${nMov}
  funcionários ......... ${nFunc}
  diários de obra ...... ${nDiarios}
  medições ............. ${nMed}
  lançamentos fin. ..... ${nLanc}
  documentos ........... ${nDocs}

Login: admin@obraflow.com.br / obraflow123
`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
