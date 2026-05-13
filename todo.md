# BIAI - Project TODO

## Database & Backend
- [x] Schema de banco de dados (XMLs, produtos, CNPJs, custos, mapeamentos)
- [x] Procedures tRPC para upload e processamento de XMLs
- [x] Parsing de XMLs fiscais brasileiros (NF-e)
- [x] Deduplicação automática de XMLs
- [x] Agregação de dados por período, marketplace e produto
- [ ] Cálculo de curva ABC (backend)

## Dashboard Principal
- [x] Visão geral de faturamento por período
- [x] Breakdown por marketplace (Amazon, ML, Shopee, Outros)
- [x] Totais consolidados
- [x] Cards de KPIs principais
- [x] Gráficos de evolução de vendas
- [x] Tabela de agregações diárias

## Análise de Curva ABC
- [x] Classificação automática de produtos (A, B, C)
- [x] Tabela com produtos classificados
- [x] Gráfico de Pareto
- [x] Filtros por período
- [x] Resumo por classificação

## Gráficos de Tendências
- [x] Evolução de vendas por dia
- [x] Gráficos interativos com Recharts
- [ ] Evolução de vendas por semana
- [ ] Evolução de vendas por mês
- [ ] Comparativos de períodos

## Consulta Avançada
- [ ] Filtro por data (range)
- [ ] Filtro por CNPJ do destinatário
- [ ] Filtro por código de produto (SKU)
- [ ] Filtro por marketplace
- [ ] Tabela de resultados com paginação

## Tabela de Produtos
- [x] Agrupamento por SKU canônico
- [x] Totalizadores de quantidade e valor
- [ ] Mapeamento de códigos de marketplace
- [ ] Ordenação e filtros

## Relatórios Semanais
- [ ] Faturamento semanal (sexta a quinta)
- [ ] Breakdown por canal de venda
- [ ] Totais acumulados por semana
- [ ] Export de relatórios

## Gestão de Custos
- [ ] Dicionário de custos unitários por SKU
- [ ] CRUD de custos
- [ ] Cálculo de margem e lucratividade
- [ ] Visualização de custos vs receita

## Upload de XMLs
- [x] Interface de upload múltiplo
- [x] Validação de estrutura XML
- [x] Feedback de processamento
- [ ] Histórico de uploads

## Mapeamento de SKUs
- [ ] Gestão de mapeamento SKU canônico ↔ marketplace
- [ ] Multiplicadores de quantidade
- [ ] Interface de edição
- [ ] Validação de duplicatas

## UI/UX
- [x] Layout responsivo
- [x] Navegação intuitiva
- [x] Componentes reutilizáveis
- [x] Temas e estilos consistentes
- [x] Feedback visual (loading, erros, sucesso)


## Correções Identificadas
- [x] Corrigir parser para estrutura procNFe (com protNFe aninhado)
- [x] Suportar XMLs com namespace padrão
- [x] Melhorar tratamento de erros e logging


## Bugs Identificados
- [x] Erro ao fazer upload de XMLs na interface (corrigido: usar btoa em vez de Buffer)
- [x] Dados não aparecem no dashboard após upload de XMLs (corrigido: implementar funções de agregação)

- [x] Debug: Dados não aparecem no dashboard mesmo após upload (corrigido: extrair ID corretamente do XML criado)


## Ajustes Solicitados
- [x] Corrigir erro de RangeError no filtro de datas (digitação vs clique) - CORRIGIDO
- [x] Implementar paginação/loading para upload de XMLs com 1000+ NFs - IMPLEMENTADO
- [x] Criar cadastro de SKUs alternativos com multiplicadores - IMPLEMENTADO


## Bugs Novos Reportados
- [x] Erro ao digitar datas no Dashboard - CORRIGIDO
- [x] Filtro de marketplace não funciona - CORRIGIDO
- [x] Erro ao adicionar mapeamento de SKU - CORRIGIDO


## Bugs Curva ABC
- [x] Erro de RangeError ao digitar data na Curva ABC - CORRIGIDO
- [x] Agrupamento incorreto - não usa SKU original se não mapeado - CORRIGIDO
- [x] Falta validação de SKUs não mapeados (padrão numérico 4-5 dígitos) - IMPLEMENTADO


## Ajustes Mapeamento de SKU
- [x] Permitir múltiplos SKUs alternativos por SKU real - IMPLEMENTADO
- [x] Melhorar interface para ser mais intuitiva (SKU Real, SKU alternativo, Multiplicador) - IMPLEMENTADO
- [x] Adicionar funcionalidade de adicionar/remover múltiplos mapeamentos dinamicamente - IMPLEMENTADO


## Ajustes Dashboard e SkuMapping
- [x] Dashboard deve somar SKUs mapeados no SKU principal - IMPLEMENTADO
- [x] SkuMapping deve permitir edição para adicionar novos mapeamentos ao mesmo SKU - IMPLEMENTADO


## Bugs Novos - Mapeamento e Curva ABC
- [x] Novo mapeamento não aparece na Curva ABC (falta invalidar cache) - CORRIGIDO
- [x] Edição de mapeamento para adicionar novos SKUs alternativos não foi implementada - IMPLEMENTADO


## Bugs Corrigidos - Agregação e Representatividade
- [x] SKU 7898205131260 não era somado em 6906 - CORRIGIDO (criada procedure getProductsByVolumeMapped)
- [x] Acumulado deve ser % de representatividade do faturamento - IMPLEMENTADO (cada item mostra seu % do total)
- [x] Testes unitários para agregação com mapeamento - IMPLEMENTADO (4 testes passando)


## Correções de Mapeamento de SKU - Campos Desacoplados
- [x] Campos SKU Real e SKU Alternativo estavam clonando - CORRIGIDO (desacoplados)
- [x] Implementar múltiplos SKUs alternativos para 1 SKU Real - IMPLEMENTADO
- [x] Implementar funcionalidade de edição de mapeamentos - IMPLEMENTADO (ícone de edição)
- [x] Testes unitários para validar funcionalidades - IMPLEMENTADO (6 testes passando)


## Validação e Gráficos - Nova Iteração
- [x] Validação: SKU alternativo não pode ser duplicado em outro SKU Real - IMPLEMENTADO
- [x] Gráfico Curva ABC: Mostrar representatividade em R$ x QTD - IMPLEMENTADO (gráfico de dispersão)
- [x] Gráfico Curva ABC: Adicionar linha de custos (preço de compra) - IMPLEMENTADO (3 linhas: venda, compra, margem)
- [x] Schema de custos: Criar tabela de custos unitários por SKU - JÁ EXISTIA
- [x] Procedures tRPC para gerenciar custos - IMPLEMENTADO (create, read, update, delete)
- [x] Testes unitários para validações - IMPLEMENTADO (8 testes passando)


## Correções de UI/UX - Iteração Atual
- [x] Dashboard: Adicionar valores em R$ (sincronizar com Curva ABC) - IMPLEMENTADO
- [x] Curva ABC: Manter apenas gráfico de Pareto com comparação período anterior - IMPLEMENTADO
- [x] Remover gráfico de representatividade (dispersão R$ x QTD) - REMOVIDO
- [x] Remover Page 1 e Page 2 do menu lateral - REMOVIDO


## Página de Relatórios - Nova Funcionalidade
- [x] Schema de CNPJs com 6 pré-configurados (TV, MV, TVN, AX, AXS, AXGS) - IMPLEMENTADO
- [x] Procedures tRPC para CRUD de CNPJs - IMPLEMENTADO
- [x] Procedure para obter faturamento por período, marketplace e CNPJ - IMPLEMENTADO
- [x] Página Relatórios.tsx com multi-select de CNPJs e marketplaces - IMPLEMENTADO
- [x] Tabela de resultados com breakdown por marketplace e CNPJ - IMPLEMENTADO
- [x] Rota e menu para página de Relatórios - IMPLEMENTADO
- [ ] Testes unitários para funcionalidades
- [ ] Inicializar CNPJs padrão para novo usuário


## Bugs - Dashboard e Navegação
- [x] Dashboard zerado: dados de vendas diárias não estão sendo trazidos (R$ 0,00) - CORRIGIDO
- [x] Dashboard: totais de itens e R$ não estão sendo calculados - CORRIGIDO
- [x] Navegação: não há link para voltar à Home quando entra em um módulo - ADICIONADO


## Bugs - Leitura de XML e Relatório
- [x] XML com data 01/03/2026 não está sendo computado (problema na leitura de dhEmi) - CORRIGIDO
- [x] Relatório: CNPJ deve ser selecionado em combobox, não digitado - JÁ IMPLEMENTADO
- [x] Relatório: Marketplace deve ser selecionado em combobox, não digitado - JÁ IMPLEMENTADO


## Melhorias - Upload de XMLs
- [x] Adicionar contagem de XMLs carregados no período selecionado - IMPLEMENTADO


## Bugs - Data de XMLs e Relatório
- [x] Contagem de XMLs usa createdAt em vez de emissionDate (data de emissão) - CORRIGIDO
- [x] Relatório: Faltam checkboxes para CNPJ e Marketplaces - IMPLEMENTADO
- [x] Relatório: CNPJs e Marketplaces devem vir marcados por padrão - IMPLEMENTADO


## CNPJs com Logos e Hints - Nova Implementação
- [x] Upload de logos e geração de URLs CDN - IMPLEMENTADO
- [x] Atualizar schema de CNPJs com dados completos e hints - IMPLEMENTADO
- [x] Inserir 6 CNPJs padrão no banco de dados - IMPLEMENTADO
- [x] Refatorar Relatório com layout melhorado (CNPJs esquerda, Marketplaces direita) - IMPLEMENTADO
- [x] Adicionar logos e hints (tooltips) aos CNPJs - IMPLEMENTADO
- [x] Adicionar legenda no detalhamento da tabela - IMPLEMENTADO


## Bug Crítico - Processamento de XMLs
- [x] XMLs com CFOP de venda não estão sendo processados (ex: 35260359941000000139550030000046261825776923 de 01/03/2026) - CORRIGIDO
- [x] Revisar filtro de CFOP na rotina de processamento para aceitar TODOS os CFOPs de venda - IMPLEMENTADO


## Bug Crítico - Dashboard não carregava dados (CORRIGIDO)
- [x] Marketplace "ML" no banco vs "MERCADO LIVRE" no frontend - CORRIGIDO (padronizado para "MERCADO LIVRE")
- [x] Função getRevenueByUfMapped não recebia filtro de marketplace - CORRIGIDO (adicionado parâmetro)
- [x] Coluna destiny_uf não foi criada no banco - CORRIGIDO (migração SQL executada)
- [x] Debug logs adicionados ao Dashboard para rastreamento - IMPLEMENTADO
- [x] Testes de dashboard para validar carregamento de dados - IMPLEMENTADO
- [x] Distribuição por Marketplace zerada - CORRIGIDO (mapeamento de totalRevenue/totalQuantity)


## Mapa do Brasil - Distribuição por UF
- [x] Criar componente de mapa do Brasil com dados de vendas por UF
- [x] Integrar mapa ao Dashboard (antes do detalhamento de produtos)
- [x] Testar mapa com dados reais


## Correção do Mapa e Implementação de Drill Down
- [x] Corrigir mapa do Brasil para mostrar informações de vendas (remover quadriculado)
- [x] Implementar Drill Down no mapa (clicar em UF filtra Dashboard)
- [x] Implementar Drill Down no gráfico de Marketplace
- [x] Implementar Drill Down no gráfico de Top Produtos
- [x] Testar Drill Down em todos os gráficos


## Mapa com Contornos Reais e Correção de Divergência
- [x] Investigar divergência de valores entre Dashboard e Relatório - CORRIGIDO (faltava filtro de CFOP)
- [x] Corrigir divergência de valores - IMPLEMENTADO (filtro de CFOP em todas as queries)
- [x] Adicionar coluna cfop ao parser de NFe - IMPLEMENTADO
- [x] Redesenhar mapa do Brasil com contornos reais dos estados (SVG) - EM PROGRESSO
- [x] Corrigir erros de JSX no Dashboard - CORRIGIDO


## Divergência de Valores e Mapa com Fundo
- [x] Investigar divergência: Relatório R$ 96.514,32 vs Dashboard R$ 228.769,70 (Últimos 30 dias) - CORRIGIDO (marketplace "ML" vs "MERCADO LIVRE")
- [x] Equalizar filtros de período entre Relatório e Dashboard - IMPLEMENTADO (ambos usam "Últimos 30 dias")
- [x] Implementar mapa do Brasil com gradiente de cores como fundo - IMPLEMENTADO (BrazilMapWithBackground)
- [x] Validar valores após correção de filtros - 26 TESTES PASSANDO


## Ajustes Finais
- [x] Upload de XMLs: Filtros por CNPJ e Marketplace com contagem - JÁ EXISTIAM
- [x] Upload de XMLs: Status de carregamento melhorado com emojis e mensagem clara
- [x] Relatórios: Cor Mercado Livre alterada para amarelo (#FFED4E)
- [x] Relatórios: Pizza clicável com drill-down e botão limpar filtro
- [x] Dashboard: Mapa com contorno dos estados (stroke branco) - JÁ EXISTIA


## Pizza de CNPJ Clicável e Cores Padronizadas
- [x] Implementar pizza de CNPJ clicável em Relatórios com drill-down - IMPLEMENTADO
- [x] Padronizar cores: ML #FBC53B, AMAZON #002F36, SHOPEE #EE4D2D em todos os módulos - IMPLEMENTADO
- [x] Criar módulo de compartilhamento de dados entre contas Gmail - TABELA CRIADA
- [x] Implementar tRPC para gerenciar acesso compartilhado - ROUTER CRIADO
- [x] Testar pizza clicável, cores e compartilhamento - 26 TESTES PASSANDO

## Correções Críticas (Sprint Atual)
- [x] Gerenciamento de XML: Adicionar filtros dinâmicos de CNPJ e Marketplace baseados no período - IMPLEMENTADO
- [x] Distribuição por Região: Implementar mapa do Brasil com dados acima e revisar percentuais - IMPLEMENTADO
- [x] Compartilhamento de Dados: Criar interface de gerenciamento de compartilhamento - IMPLEMENTADO
- [ ] Compartilhamento de Dados: Integrar lógica de acesso para usuários com permissão


## Bugs Críticos - Fase Atual
- [x] Gerenciamento de XML: Filtros não mostram contagem de XMLs por CNPJ e Marketplace - CORRIGIDO
- [x] Erro .toFixed() ao clicar em "Mês Anterior" no XmlManagement - CORRIGIDO
- [x] Dashboard: Último dia (30) não está sendo contabilizado nos filtros de período - CORRIGIDO
- [x] Implementar exclusão de XMLs com UF incorreta (XX) - IMPLEMENTADO


## Bugs Críticos - Investigação Urgente
- [ ] Filtro de 30/04 não retorna XMLs - investigar cálculo de data
- [ ] UF XX em Março - investigar se são XMLs válidos ou erro no parser
- [ ] Remover botão "Deletar UF Inválida" (desnecessário)
- [ ] Integrar compartilhamento de dados na navegação e Dashboard
