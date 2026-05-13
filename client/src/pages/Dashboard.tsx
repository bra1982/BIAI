import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from "recharts";
import { trpc } from "@/lib/trpc";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, TrendingUp, Package, ShoppingCart, DollarSign } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { PeriodFilterButtons } from "@/components/PeriodFilterButtons";
import { BrazilMapRegional } from "@/components/BrazilMapRegional";

// Cores para marketplaces
const MARKETPLACE_COLORS: { [key: string]: string } = {
  AMAZON: "#002F36",      // Azul escuro Amazon
  "MERCADO LIVRE": "#FBC53B", // Amarelo Mercado Livre
  SHOPEE: "#EE4D2D",       // Vermelho Shopee
  OUTROS: "#9CA3AF",       // Cinza neutro
};

export default function Dashboard() {
  const [startDate, setStartDate] = useState<Date>(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState<Date>(() => endOfMonth(new Date()));
  const [selectedMarketplace, setSelectedMarketplace] = useState<string>("");
  const [selectedUF, setSelectedUF] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<string>("");

  const { data: dashboardStats, isLoading } = trpc.nfe.getDashboardStats.useQuery({
    startDate,
    endDate,
    marketplace: selectedMarketplace || undefined,
  });

  // Funções de Drill Down
  const handleUFClick = (uf: string) => {
    setSelectedUF(selectedUF === uf ? "" : uf);
    console.log('Filtrar por UF:', uf);
  };

  const handleMarketplaceClick = (marketplace: string) => {
    setSelectedMarketplace(selectedMarketplace === marketplace ? "" : marketplace);
    console.log('Filtrar por Marketplace:', marketplace);
  };

  const handleProductClick = (sku: string) => {
    setSelectedProduct(selectedProduct === sku ? "" : sku);
    console.log('Filtrar por Produto:', sku);
  };

  // Debug logs
  useEffect(() => {
    console.log('Dashboard Query Params:', {
      startDate,
      endDate,
      marketplace: selectedMarketplace || undefined,
      uf: selectedUF || undefined,
      product: selectedProduct || undefined,
    });
    console.log('Dashboard Response:', dashboardStats);
  }, [dashboardStats, startDate, endDate, selectedMarketplace, selectedUF, selectedProduct]);

  // Extrair dados com segurança
  const totalRevenue = typeof dashboardStats?.totalRevenue === 'object' && dashboardStats?.totalRevenue?.totalRevenue
    ? dashboardStats.totalRevenue.totalRevenue
    : 0;
  const totalQuantity = typeof dashboardStats?.totalRevenue === 'object' && dashboardStats?.totalRevenue?.totalQuantity 
    ? dashboardStats.totalRevenue.totalQuantity 
    : 0;
  const totalItems = typeof dashboardStats?.totalRevenue === 'object' && dashboardStats?.totalRevenue?.totalItems
    ? dashboardStats.totalRevenue.totalItems
    : 0;

  // Dados para gráfico de linha (vendas diárias)
  const chartData = dashboardStats?.dailyRevenue?.map((item: any) => ({
    date: format(new Date(item.date), "dd/MM", { locale: ptBR }),
    sales: item.total ? parseFloat(item.total.toString()) : 0,
    items: item.itemCount || 0,
  })) || [];

  // Dados para gráfico de pizza (por marketplace) - CORRIGIDO
  const marketplaceData = dashboardStats?.revenueByMarketplace?.map((item: any) => ({
    name: item.marketplace || "OUTROS",
    value: item.total ? parseFloat(item.total.toString()) : 0,
    itemCount: item.itemCount || 0,
  })) || [];

  // Top produtos
  const topProducts = dashboardStats?.topProducts || [];

  // Calcular totais agregados
  const aggregatedTotals = {
    revenue: dashboardStats?.dailyRevenue?.reduce((sum: number, item: any) => sum + (item.total ? parseFloat(item.total.toString()) : 0), 0) || 0,
    items: dashboardStats?.dailyRevenue?.reduce((sum: number, item: any) => sum + (item.itemCount || 0), 0) || 0,
  };

  // Calcular KPIs adicionais
  const ticketMedio = aggregatedTotals.items > 0 ? aggregatedTotals.revenue / aggregatedTotals.items : 0;
  const transacoes = dashboardStats?.dailyRevenue?.length || 0;
  const mediaFaturamentoDia = transacoes > 0 ? aggregatedTotals.revenue / transacoes : 0;

  // Dados para gráfico de barras (top 5 produtos)
  const topProductsChart = topProducts.slice(0, 5).map((item: any) => ({
    name: item.productName?.substring(0, 20) || item.canonicalSku,
    quantidade: item.totalQuantity || 0,
    faturamento: item.totalRevenue ? parseFloat(item.totalRevenue.toString()) : 0,
  }));

  // Cor dinâmica para marketplace
  const getMarketplaceColor = (marketplace: string) => {
    const key = marketplace.toUpperCase();
    return MARKETPLACE_COLORS[key] || MARKETPLACE_COLORS.OUTROS;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Dashboard BIAI</h1>
        <p className="text-muted-foreground mt-2">Análise de vendas e faturamento em tempo real</p>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Botões de período rápido */}
          <PeriodFilterButtons
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="startDate">Data Inicial</Label>
              <Input
                id="startDate"
                type="date"
                value={format(startDate, "yyyy-MM-dd")}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [year, month, day] = e.target.value.split('-').map(Number);
                  const newDate = new Date(year, month - 1, day, 0, 0, 0, 0);
                  setStartDate(newDate);
                }}
              />
            </div>
            <div>
              <Label htmlFor="endDate">Data Final</Label>
              <Input
                id="endDate"
                type="date"
                value={format(endDate, "yyyy-MM-dd")}
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [year, month, day] = e.target.value.split('-').map(Number);
                  const newDate = new Date(year, month - 1, day, 23, 59, 59, 999);
                  setEndDate(newDate);
                }}
              />
            </div>
            <div>
              <Label htmlFor="marketplace">Marketplace</Label>
              <select
                id="marketplace"
                className="w-full px-3 py-2 border border-input rounded-md bg-background"
                value={selectedMarketplace}
                onChange={(e) => setSelectedMarketplace(e.target.value)}
              >
                <option value="">Todos</option>
                <option value="AMAZON">Amazon</option>
                <option value="MERCADO LIVRE">Mercado Livre</option>
                <option value="SHOPEE">Shopee</option>
                <option value="OUTROS">Outros</option>
              </select>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">Período: {format(startDate, "dd/MM/yyyy", { locale: ptBR })} até {format(endDate, "dd/MM/yyyy", { locale: ptBR })}</p>
        </CardContent>
      </Card>

      {/* KPIs Principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Faturamento Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {aggregatedTotals.revenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Período selecionado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Package className="h-4 w-4" />
              Total de Itens
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{aggregatedTotals.items}</div>
            <p className="text-xs text-muted-foreground mt-1">Itens vendidos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              Ticket Médio
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {ticketMedio.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Por item</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Média/Dia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {mediaFaturamentoDia.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{transacoes} dias com vendas</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Principais */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Linha - Evolução de Vendas */}
        <Card>
          <CardHeader>
            <CardTitle>Evolução de Vendas Diárias</CardTitle>
            <CardDescription>Faturamento por dia do período</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin" />
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
                  <Legend />
                  <Line type="monotone" dataKey="sales" stroke="#3b82f6" name="Faturamento" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Nenhum dado disponível para o período
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfico de Pizza - Distribuição por Marketplace - CORRIGIDO */}
        <Card>
          <CardHeader>
            <CardTitle>Distribuição por Marketplace</CardTitle>
            <CardDescription>Faturamento por canal de venda</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="animate-spin" />
              </div>
            ) : marketplaceData.length > 0 ? (
              <div>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={marketplaceData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${((value / aggregatedTotals.revenue) * 100).toFixed(1)}%`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="value"
                      onClick={(entry: any) => handleMarketplaceClick(entry.name)}
                    >
                      {marketplaceData.map((entry: any, index: number) => (
                        <Cell key={`cell-${index}`} fill={getMarketplaceColor(entry.name)} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`} />
                  </PieChart>
                </ResponsiveContainer>
                <p className="text-xs text-muted-foreground text-center mt-2">Clique em um marketplace para filtrar</p>
                <div className="mt-4 space-y-2">
                  {marketplaceData.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-3 h-3 rounded-full" 
                          style={{ backgroundColor: getMarketplaceColor(item.name) }}
                        />
                        <span>{item.name}</span>
                      </div>
                      <span className="font-medium">R$ {item.value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Nenhum dado disponível para o período
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Mapa do Brasil - Distribuição por UF */}
      <Card>
        <CardHeader>
          <CardTitle>Distribuição por Região (UF)</CardTitle>
          <CardDescription>Faturamento por estado do destinatário</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin" />
            </div>
          ) : dashboardStats?.revenueByUf && dashboardStats.revenueByUf.length > 0 ? (
            <BrazilMapRegional 
              data={dashboardStats.revenueByUf?.map((item: any) => ({
                uf: item.uf,
                totalRevenue: item.total ? parseFloat(item.total.toString()) : 0,
                totalQuantity: item.itemCount || 0,
              })) || []}
              onUFClick={handleUFClick}
            />
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Nenhum dado disponível para o período
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Produtos */}
      <Card>
        <CardHeader>
          <CardTitle>Top Produtos do Período</CardTitle>
          <CardDescription>Produtos mais vendidos por quantidade e faturamento</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin" />
            </div>
          ) : topProductsChart.length > 0 ? (
            <div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topProductsChart}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Bar yAxisId="left" dataKey="quantidade" fill="#10b981" name="Quantidade" onClick={(data: any) => handleProductClick(data.name)} />
                  <Bar yAxisId="right" dataKey="faturamento" fill="#3b82f6" name="Faturamento (R$)" onClick={(data: any) => handleProductClick(data.name)} />
                </BarChart>
              </ResponsiveContainer>
              <p className="text-xs text-muted-foreground text-center mt-2">Clique em um produto para filtrar</p>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Nenhum produto encontrado
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Top Produtos Detalhada */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhes dos Top 10 Produtos</CardTitle>
          <CardDescription>Análise detalhada dos produtos mais vendidos</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin" />
            </div>
          ) : topProducts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b">
                  <tr>
                    <th className="text-left py-2 px-2">SKU</th>
                    <th className="text-left py-2 px-2">Produto</th>
                    <th className="text-right py-2 px-2">Quantidade</th>
                    <th className="text-right py-2 px-2">Faturamento</th>
                    <th className="text-right py-2 px-2">Ticket Médio</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((product: any, idx: number) => (
                    <tr key={idx} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-2 font-mono text-xs">{product.canonicalSku}</td>
                      <td className="py-2 px-2">{product.productName?.substring(0, 40)}</td>
                      <td className="text-right py-2 px-2">{product.totalQuantity || 0}</td>
                      <td className="text-right py-2 px-2 font-medium">
                        R$ {(product.totalRevenue ? parseFloat(product.totalRevenue.toString()) : 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="text-right py-2 px-2">
                        R$ {(product.totalQuantity > 0 ? parseFloat(product.totalRevenue.toString()) / product.totalQuantity : 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground">
              Nenhum produto encontrado
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Vendas Diárias */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhes Diários</CardTitle>
          <CardDescription>Faturamento e quantidade de itens por dia</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b">
                  <tr>
                    <th className="text-left py-2 px-2">Data</th>
                    <th className="text-right py-2 px-2">Faturamento</th>
                    <th className="text-right py-2 px-2">Quantidade</th>
                    <th className="text-right py-2 px-2">Ticket Médio</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((item: any, idx: number) => (
                    <tr key={idx} className="border-b hover:bg-muted/50">
                      <td className="py-2 px-2">{item.date}</td>
                      <td className="text-right py-2 px-2 font-medium">R$ {item.sales.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</td>
                      <td className="text-right py-2 px-2">{item.items}</td>
                      <td className="text-right py-2 px-2">
                        R$ {(item.items > 0 ? item.sales / item.items : 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
