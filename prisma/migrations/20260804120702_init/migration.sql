-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "cargo" TEXT NOT NULL,
    "perfil" TEXT NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "endereco" TEXT,
    "cidade" TEXT,
    "uf" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Fornecedor" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "documento" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "cidade" TEXT,
    "uf" TEXT,
    "prazoMedio" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Material" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "precoReferencia" REAL NOT NULL DEFAULT 0,
    "estoqueMinimo" REAL NOT NULL DEFAULT 0,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Obra" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "clienteId" TEXT NOT NULL,
    "responsavelId" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
    "cidade" TEXT NOT NULL,
    "uf" TEXT NOT NULL,
    "cep" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PLANEJAMENTO',
    "dataInicio" DATETIME NOT NULL,
    "dataPrevistaFim" DATETIME NOT NULL,
    "dataFim" DATETIME,
    "valorContrato" REAL NOT NULL,
    "areaConstruida" REAL NOT NULL DEFAULT 0,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "Obra_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Obra_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Etapa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "parentId" TEXT,
    "codigo" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "dataInicio" DATETIME NOT NULL,
    "dataFim" DATETIME NOT NULL,
    "percentualConcluido" REAL NOT NULL DEFAULT 0,
    "pesoFinanceiro" REAL NOT NULL DEFAULT 0,
    "responsavelId" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "Etapa_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Etapa_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Etapa" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Etapa_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DependenciaEtapa" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "predecessoraId" TEXT NOT NULL,
    "sucessoraId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL DEFAULT 'FS',
    "folgaDias" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "DependenciaEtapa_predecessoraId_fkey" FOREIGN KEY ("predecessoraId") REFERENCES "Etapa" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DependenciaEtapa_sucessoraId_fkey" FOREIGN KEY ("sucessoraId") REFERENCES "Etapa" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemOrcamento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "etapaId" TEXT,
    "materialId" TEXT,
    "codigo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "unidade" TEXT NOT NULL,
    "quantidade" REAL NOT NULL,
    "valorUnitario" REAL NOT NULL,
    "categoria" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "ItemOrcamento_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ItemOrcamento_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "Etapa" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ItemOrcamento_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SolicitacaoCompra" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" TEXT NOT NULL,
    "obraId" TEXT NOT NULL,
    "solicitanteId" TEXT NOT NULL,
    "aprovadorId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'RASCUNHO',
    "prioridade" TEXT NOT NULL DEFAULT 'NORMAL',
    "justificativa" TEXT,
    "dataNecessida" DATETIME NOT NULL,
    "dataAprovacao" DATETIME,
    "motivoRecusa" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "SolicitacaoCompra_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SolicitacaoCompra_solicitanteId_fkey" FOREIGN KEY ("solicitanteId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "SolicitacaoCompra_aprovadorId_fkey" FOREIGN KEY ("aprovadorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemSolicitacao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "solicitacaoId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "quantidade" REAL NOT NULL,
    "unidade" TEXT NOT NULL,
    "observacao" TEXT,
    CONSTRAINT "ItemSolicitacao_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "SolicitacaoCompra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ItemSolicitacao_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Cotacao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "solicitacaoId" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,
    "valorTotal" REAL NOT NULL,
    "prazoEntregaDias" INTEGER NOT NULL,
    "condicaoPagamento" TEXT NOT NULL,
    "selecionada" BOOLEAN NOT NULL DEFAULT false,
    "observacao" TEXT,
    "data" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Cotacao_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "SolicitacaoCompra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Cotacao_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PedidoCompra" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" TEXT NOT NULL,
    "obraId" TEXT NOT NULL,
    "fornecedorId" TEXT NOT NULL,
    "solicitacaoId" TEXT,
    "cotacaoId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'EMITIDO',
    "dataEmissao" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataPrevistaEntrega" DATETIME NOT NULL,
    "dataEntrega" DATETIME,
    "condicaoPagamento" TEXT NOT NULL,
    "valorTotal" REAL NOT NULL,
    "observacao" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "PedidoCompra_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PedidoCompra_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PedidoCompra_solicitacaoId_fkey" FOREIGN KEY ("solicitacaoId") REFERENCES "SolicitacaoCompra" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "PedidoCompra_cotacaoId_fkey" FOREIGN KEY ("cotacaoId") REFERENCES "Cotacao" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemPedido" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pedidoId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "quantidade" REAL NOT NULL,
    "quantidadeRecebida" REAL NOT NULL DEFAULT 0,
    "valorUnitario" REAL NOT NULL,
    CONSTRAINT "ItemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "PedidoCompra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ItemPedido_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SaldoEstoque" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "quantidade" REAL NOT NULL DEFAULT 0,
    "localArmazenamento" TEXT,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "SaldoEstoque_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SaldoEstoque_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MovimentacaoEstoque" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "materialId" TEXT NOT NULL,
    "etapaId" TEXT,
    "pedidoId" TEXT,
    "responsavelId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "quantidade" REAL NOT NULL,
    "valorUnitario" REAL NOT NULL DEFAULT 0,
    "data" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "documento" TEXT,
    "observacao" TEXT,
    CONSTRAINT "MovimentacaoEstoque_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "MovimentacaoEstoque_materialId_fkey" FOREIGN KEY ("materialId") REFERENCES "Material" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "MovimentacaoEstoque_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "Etapa" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MovimentacaoEstoque_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "PedidoCompra" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "MovimentacaoEstoque_responsavelId_fkey" FOREIGN KEY ("responsavelId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Funcionario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "cpf" TEXT NOT NULL,
    "funcao" TEXT NOT NULL,
    "tipoVinculo" TEXT NOT NULL,
    "empresa" TEXT,
    "custoHora" REAL NOT NULL DEFAULT 0,
    "custoDiario" REAL NOT NULL DEFAULT 0,
    "admissao" DATETIME NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "AlocacaoFuncionario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "funcionarioId" TEXT NOT NULL,
    "obraId" TEXT NOT NULL,
    "dataInicio" DATETIME NOT NULL,
    "dataFim" DATETIME,
    CONSTRAINT "AlocacaoFuncionario_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AlocacaoFuncionario_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EntregaEPI" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "funcionarioId" TEXT NOT NULL,
    "equipamento" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "ca" TEXT,
    "dataEntrega" DATETIME NOT NULL,
    "dataValidade" DATETIME,
    CONSTRAINT "EntregaEPI_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DiarioObra" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "data" DATETIME NOT NULL,
    "climaManha" TEXT NOT NULL,
    "climaTarde" TEXT NOT NULL,
    "temperatura" REAL,
    "condicaoTrabalho" TEXT NOT NULL,
    "efetivoTotal" INTEGER NOT NULL DEFAULT 0,
    "atividades" TEXT NOT NULL,
    "equipamentos" TEXT,
    "ocorrencias" TEXT,
    "pendencias" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DiarioObra_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DiarioObra_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Medicao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" INTEGER NOT NULL,
    "obraId" TEXT NOT NULL,
    "aprovadorId" TEXT,
    "periodoInicio" DATETIME NOT NULL,
    "periodoFim" DATETIME NOT NULL,
    "percentualAcumulado" REAL NOT NULL DEFAULT 0,
    "valorMedido" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'RASCUNHO',
    "dataAprovacao" DATETIME,
    "observacao" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "Medicao_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Medicao_aprovadorId_fkey" FOREIGN KEY ("aprovadorId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ItemMedicao" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "medicaoId" TEXT NOT NULL,
    "etapaId" TEXT NOT NULL,
    "percentualPeriodo" REAL NOT NULL,
    "percentualAcum" REAL NOT NULL,
    "valor" REAL NOT NULL,
    CONSTRAINT "ItemMedicao_medicaoId_fkey" FOREIGN KEY ("medicaoId") REFERENCES "Medicao" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ItemMedicao_etapaId_fkey" FOREIGN KEY ("etapaId") REFERENCES "Etapa" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LancamentoFinanceiro" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" REAL NOT NULL,
    "dataVencimento" DATETIME NOT NULL,
    "dataPagamento" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "formaPagamento" TEXT,
    "centroCusto" TEXT,
    "documento" TEXT,
    "fornecedorId" TEXT,
    "clienteId" TEXT,
    "pedidoCompraId" TEXT,
    "medicaoId" TEXT,
    "itemOrcamentoId" TEXT,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL,
    CONSTRAINT "LancamentoFinanceiro_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "LancamentoFinanceiro_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LancamentoFinanceiro_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LancamentoFinanceiro_pedidoCompraId_fkey" FOREIGN KEY ("pedidoCompraId") REFERENCES "PedidoCompra" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LancamentoFinanceiro_medicaoId_fkey" FOREIGN KEY ("medicaoId") REFERENCES "Medicao" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "LancamentoFinanceiro_itemOrcamentoId_fkey" FOREIGN KEY ("itemOrcamentoId") REFERENCES "ItemOrcamento" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Documento" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "obraId" TEXT NOT NULL,
    "autorId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "arquivo" TEXT NOT NULL,
    "tamanhoKb" INTEGER NOT NULL DEFAULT 0,
    "versao" TEXT NOT NULL DEFAULT '1.0',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Documento_obraId_fkey" FOREIGN KEY ("obraId") REFERENCES "Obra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Documento_autorId_fkey" FOREIGN KEY ("autorId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Cliente_documento_key" ON "Cliente"("documento");

-- CreateIndex
CREATE UNIQUE INDEX "Fornecedor_documento_key" ON "Fornecedor"("documento");

-- CreateIndex
CREATE UNIQUE INDEX "Material_codigo_key" ON "Material"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "Obra_codigo_key" ON "Obra"("codigo");

-- CreateIndex
CREATE INDEX "Obra_status_idx" ON "Obra"("status");

-- CreateIndex
CREATE INDEX "Obra_clienteId_idx" ON "Obra"("clienteId");

-- CreateIndex
CREATE INDEX "Etapa_obraId_idx" ON "Etapa"("obraId");

-- CreateIndex
CREATE UNIQUE INDEX "Etapa_obraId_codigo_key" ON "Etapa"("obraId", "codigo");

-- CreateIndex
CREATE UNIQUE INDEX "DependenciaEtapa_predecessoraId_sucessoraId_key" ON "DependenciaEtapa"("predecessoraId", "sucessoraId");

-- CreateIndex
CREATE INDEX "ItemOrcamento_obraId_idx" ON "ItemOrcamento"("obraId");

-- CreateIndex
CREATE UNIQUE INDEX "SolicitacaoCompra_numero_key" ON "SolicitacaoCompra"("numero");

-- CreateIndex
CREATE INDEX "SolicitacaoCompra_obraId_idx" ON "SolicitacaoCompra"("obraId");

-- CreateIndex
CREATE INDEX "SolicitacaoCompra_status_idx" ON "SolicitacaoCompra"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Cotacao_solicitacaoId_fornecedorId_key" ON "Cotacao"("solicitacaoId", "fornecedorId");

-- CreateIndex
CREATE UNIQUE INDEX "PedidoCompra_numero_key" ON "PedidoCompra"("numero");

-- CreateIndex
CREATE INDEX "PedidoCompra_obraId_idx" ON "PedidoCompra"("obraId");

-- CreateIndex
CREATE INDEX "PedidoCompra_status_idx" ON "PedidoCompra"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SaldoEstoque_obraId_materialId_key" ON "SaldoEstoque"("obraId", "materialId");

-- CreateIndex
CREATE INDEX "MovimentacaoEstoque_obraId_idx" ON "MovimentacaoEstoque"("obraId");

-- CreateIndex
CREATE INDEX "MovimentacaoEstoque_materialId_idx" ON "MovimentacaoEstoque"("materialId");

-- CreateIndex
CREATE UNIQUE INDEX "Funcionario_cpf_key" ON "Funcionario"("cpf");

-- CreateIndex
CREATE INDEX "AlocacaoFuncionario_obraId_idx" ON "AlocacaoFuncionario"("obraId");

-- CreateIndex
CREATE INDEX "DiarioObra_obraId_idx" ON "DiarioObra"("obraId");

-- CreateIndex
CREATE UNIQUE INDEX "DiarioObra_obraId_data_key" ON "DiarioObra"("obraId", "data");

-- CreateIndex
CREATE UNIQUE INDEX "Medicao_obraId_numero_key" ON "Medicao"("obraId", "numero");

-- CreateIndex
CREATE UNIQUE INDEX "ItemMedicao_medicaoId_etapaId_key" ON "ItemMedicao"("medicaoId", "etapaId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_obraId_idx" ON "LancamentoFinanceiro"("obraId");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_tipo_status_idx" ON "LancamentoFinanceiro"("tipo", "status");

-- CreateIndex
CREATE INDEX "LancamentoFinanceiro_dataVencimento_idx" ON "LancamentoFinanceiro"("dataVencimento");

-- CreateIndex
CREATE INDEX "Documento_obraId_idx" ON "Documento"("obraId");
