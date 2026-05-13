import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { Loader2, HelpCircle } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from "recharts";
import { PeriodFilterButtons } from "@/components/PeriodFilterButtons";

interface SelectedItem {
  value: string;
  label: string;
}

const MARKETPLACE_OPTIONS = [
  { value: "AMAZON", label: "Amazon" },
  { value: "MERCADO LIVRE", label: "Mercado Livre" },
  { value: "SHOPEE", label: "Shopee" },
  { value: "OUTROS", label: "Outros" },
];

export default function Relatorios() {
  const [startDate, setStartDate] = useState(() => {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    return thirtyDaysAgo;
  });
  const [endDate, setEndDate] = useState(() => new Date());
  const [selectedCnpjs, setSelectedCnpjs] = useState<SelectedItem[]>([]);
  const [selectedMarketplaces, setSelectedMarketplaces] = useState<SelectedItem[]>([]);
  const [selectedMarketplaceForDrill, setSelectedMarketplaceForDrill] = useState<string | null>(null);
  const [selectedCnpjForDrill, setSelectedCnpjForDrill] = useState<string | null>(null);

  const handleMarketplaceClick = (marketplace: string) => {
    setSelectedMarketplaceForDrill(marketplace);
    setSelectedMarketplaces([{ value: marketplace, label: marketplace }]);
  };

  const clearMarketplaceFilter = () => {
    setSelectedMarketplaceForDrill(null);
    setSelectedMarketplaces(MARKETPLACE_OPTIONS);
  };

  const handleCnpjClick = (cnpj: string) => {
    setSelectedCnpjForDrill(cnpj);
    setSelectedCnpjs([{ value: cnpj, label: billingCnpjs?.find(c => c.cnpj === cnpj)?.alias || cnpj }]);
  };

  const clearCnpjFilter = () => {
    setSelectedCnpjForDrill(null);
    if (billingCnpjs) {
      const allCnpjs = billingCnpjs.map(c => ({
        value: c.cnpj,
        label: c.alias
      }));
      setSelectedCnpjs(allCnpjs);
    }
  };

  // Obter CNPJs cadastrados
  const { data: billingCnpjs, isLoading: isLoadingCnpjs } = trpc.nfe.getBillingCnpjs.useQuery();

  // Inicializar CNPJs e Marketplaces selecionados com todos marcados por padrão
  useEffect(() => {
    if (billingCnpjs && selectedCnpjs.length === 0) {
      const allCnpjs = billingCnpjs.map(cnpj => ({
        value: cnpj.cnpj,
        label: cnpj.alias
      }));
      setSelectedCnpjs(allCnpjs);
    }
  }, [billingCnpjs, selectedCnpjs.length]);

  useEffect(() => {
    if (selectedMarketplaces.length === 0) {
      setSelectedMarketplaces(MARKETPLACE_OPTIONS);
    }
  }, [selectedMarketplaces.length]);

  // Obter faturamento por período, marketplace e CNPJ
  const { data: revenueData, isLoading: isLoadingRevenue } = trpc.nfe.getRevenueByPeriodAndCnpj.useQuery({
    startDate,
    endDate,
    cnpjs: selectedCnpjs.length > 0 ? selectedCnpjs.map(c => c.value) : undefined,
    marketplaces: selectedMarketplaces.length > 0 ? selectedMarketplaces.map(m => m.value) : undefined,
  });

  // Agregar dados por CNPJ e Marketplace
  const aggregatedData = useMemo(() => {
    if (!revenueData) return [];

    const grouped: any = revenueData.reduce((acc: any, item: any) => {
      const key = `${item.cnpj}_${item.marketplace}`;
      if (!acc[key]) {
        acc[key] = {
          cnpj: item.cnpj,
          marketplace: item.marketplace,
          totalRevenue: 0,
          totalCost: 0,
          totalQuantity: 0,
          itemCount: 0,
          dates: [],
        };
      }
      acc[key].totalRevenue += parseFloat(item.totalRevenue) || 0;
      acc[key].totalCost += parseFloat(item.totalCost) || 0;
      acc[key].totalQuantity += parseFloat(item.totalQuantity) || 0;
      acc[key].itemCount += item.itemCount || 0;
      acc[key].dates.push(item.date);
      return acc;
    }, {});

    return (Object.values(grouped) as any[]).sort((a: any, b: any) => b.totalRevenue - a.totalRevenue);
  }, [revenueData]);

  // Totalizadores
  const totals = useMemo(() => {
    return aggregatedData.reduce(
      (acc: any, item: any) => ({
        revenue: acc.revenue + item.totalRevenue,
        cost: acc.cost + item.totalCost,
        quantity: acc.quantity + item.totalQuantity,
        items: acc.items + item.itemCount,
      }),
      { revenue: 0, cost: 0, quantity: 0, items: 0 }
    );
  }, [aggregatedData]);

  const margin = (totals as any).revenue > 0 ? (totals as any).revenue - (totals as any).cost : 0;
  const marginPercent = (totals as any).revenue > 0 ? ((margin / (totals as any).revenue) * 100).toFixed(2) : "0";

  const toggleCnpj = (cnpj: SelectedItem) => {
    setSelectedCnpjs(prev => 
      prev.some(c => c.value === cnpj.value)
        ? prev.filter(c => c.value !== cnpj.value)
        : [...prev, cnpj]
    );
  };

  const toggleMarketplace = (mp: SelectedItem) => {
    setSelectedMarketplaces(prev => 
      prev.some(m => m.value === mp.value)
        ? prev.filter(m => m.value !== mp.value)
        : [...prev, mp]
    );
  };

  // Encontrar CNPJ por valor
  const findCnpjData = (cnpj: string) => {
    return billingCnpjs?.find(c => c.cnpj === cnpj);
  };

  // Funcao para obter cor baseada no alias do CNPJ
  const getCnpjColor = (alias: string): string => {
    // Tons de verde para TV, TVN, MV
    if (alias === "TV") return "#10b981"; // Verde
    if (alias === "TVN") return "#34d399"; // Verde claro
    if (alias === "MV") return "#059669"; // Verde escuro
    // Tons de laranja para AX, AXS, AXGS
    if (alias === "AX") return "#f97316"; // Laranja
    if (alias === "AXS") return "#fb923c"; // Laranja claro
    if (alias === "AXGS") return "#ea580c"; // Laranja escuro
    return "#6b7280"; // Cinza padrao
  };

  // Funcao para obter cor baseada no marketplace
  const getMarketplaceColor = (marketplace: string): string => {
    if (marketplace === "AMAZON") return "#002F36"; // Azul escuro Amazon
    if (marketplace === "MERCADO LIVRE") return "#FBC53B"; // Amarelo Mercado Livre
    if (marketplace === "SHOPEE") return "#EE4D2D"; // Vermelho Shopee
    if (marketplace === "OUTROS") return "#9CA3AF"; // Cinza
    return "#6b7280"; // Cinza padrao
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Relatórios de Faturamento</h1>
        <p className="text-muted-foreground mt-2">
          Análise de faturamento por período, marketplace e CNPJ
        </p>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Botões de período rápido */}
          <PeriodFilterButtons
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
          {/* Datas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
          </div>

          {/* CNPJs e Marketplaces lado a lado */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* CNPJs com Checkboxes - Esquerda */}
            <div>
              <Label className="text-base font-medium mb-3 block">CNPJs de Faturamento</Label>
              <div className="space-y-3 border rounded-lg p-4 max-h-80 overflow-y-auto">
                {isLoadingCnpjs ? (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Carregando CNPJs...</span>
                  </div>
                ) : billingCnpjs && billingCnpjs.length > 0 ? (
                  billingCnpjs.map(cnpj => (
                    <div key={cnpj.id} className="flex items-start gap-3">
                      <Checkbox
                        id={`cnpj-${cnpj.id}`}
                        checked={selectedCnpjs.some(s => s.value === cnpj.cnpj)}
                        onCheckedChange={() => toggleCnpj({
                          value: cnpj.cnpj,
                          label: cnpj.alias
                        })}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {cnpj.logoUrl && (
                            <img 
                              src={cnpj.logoUrl} 
                              alt={cnpj.alias}
                              className="h-6 w-6 object-contain"
                            />
                          )}
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Label htmlFor={`cnpj-${cnpj.id}`} className="cursor-pointer font-medium flex items-center gap-1">
                                  {cnpj.alias}
                                  <HelpCircle className="h-4 w-4 text-muted-foreground" />
                                </Label>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p className="max-w-xs">{cnpj.hint || cnpj.companyName}</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">{cnpj.cnpj}</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">Nenhum CNPJ cadastrado</p>
                )}
              </div>
            </div>

            {/* Marketplaces com Checkboxes - Direita */}
            <div>
              <Label className="text-base font-medium mb-3 block">Marketplaces</Label>
              <div className="space-y-3 border rounded-lg p-4">
                {MARKETPLACE_OPTIONS.map(mp => (
                  <div key={mp.value} className="flex items-center gap-3">
                    <Checkbox
                      id={`marketplace-${mp.value}`}
                      checked={selectedMarketplaces.some(s => s.value === mp.value)}
                      onCheckedChange={() => toggleMarketplace(mp)}
                    />
                    <Label htmlFor={`marketplace-${mp.value}`} className="cursor-pointer flex-1">
                      {mp.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Totalizadores */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Faturamento Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {((totals as any).revenue || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Período selecionado</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Custo Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {((totals as any).cost || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Custo dos produtos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Margem Bruta</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              R$ {margin.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{marginPercent}% de margem</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Quantidade Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{((totals as any).quantity || 0).toFixed(0)}</div>
            <p className="text-xs text-muted-foreground mt-1">Itens vendidos</p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos de Pizza - CNPJs e Marketplaces */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Pizza - CNPJs */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Faturamento por CNPJ</CardTitle>
                <CardDescription>Distribuição de faturamento entre CNPJs {selectedCnpjForDrill && `(Filtrado: ${selectedCnpjForDrill})`}</CardDescription>
              </div>
              {selectedCnpjForDrill && (
                <Button variant="outline" size="sm" onClick={clearCnpjFilter}>
                  Limpar Filtro
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingRevenue ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : aggregatedData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={aggregatedData.reduce((acc: any, item: any) => {
                      const existing = acc.find((a: any) => a.cnpj === item.cnpj);
                      if (existing) {
                        existing.value += item.totalRevenue;
                      } else {
                        acc.push({
                          cnpj: item.cnpj,
                          label: billingCnpjs?.find(c => c.cnpj === item.cnpj)?.alias || item.cnpj,
                          value: item.totalRevenue,
                        });
                      }
                      return acc;
                    }, [])}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ label, value }: any) => `${label}: R$ ${Number(value).toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    onClick={(entry: any) => handleCnpjClick(entry.cnpj)}
                  >
                    {aggregatedData.reduce((acc: any, item: any) => {
                      const existing = acc.find((a: any) => a.cnpj === item.cnpj);
                      if (!existing) {
                        const alias = billingCnpjs?.find(c => c.cnpj === item.cnpj)?.alias || item.cnpj;
                        acc.push({ cnpj: item.cnpj, color: getCnpjColor(alias) });
                      }
                      return acc;
                    }, []).map((item: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={item.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Nenhum dado disponível
              </div>
            )}
          </CardContent>
        </Card>

        {/* Gráfico de Pizza - Marketplaces */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Faturamento por Marketplace</CardTitle>
                <CardDescription>Distribuição de faturamento entre canais {selectedMarketplaceForDrill && `(Filtrado: ${selectedMarketplaceForDrill})`}</CardDescription>
              </div>
              {selectedMarketplaceForDrill && (
                <Button variant="outline" size="sm" onClick={clearMarketplaceFilter}>
                  Limpar Filtro
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingRevenue ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : aggregatedData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={aggregatedData.reduce((acc: any, item: any) => {
                      const existing = acc.find((a: any) => a.marketplace === item.marketplace);
                      if (existing) {
                        existing.value += item.totalRevenue;
                      } else {
                        acc.push({
                          marketplace: item.marketplace,
                          label: item.marketplace || "OUTROS",
                          value: item.totalRevenue,
                        });
                      }
                      return acc;
                    }, [])}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ label, value }: any) => `${label}: R$ ${Number(value).toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    onClick={(entry: any) => handleMarketplaceClick(entry.marketplace)}
                  >
                    {aggregatedData.reduce((acc: any, item: any) => {
                      const existing = acc.find((a: any) => a.marketplace === item.marketplace);
                      if (!existing) {
                        acc.push({ marketplace: item.marketplace, color: getMarketplaceColor(item.marketplace) });
                      }
                      return acc;
                    }, []).map((item: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={item.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip formatter={(value: any) => `R$ ${Number(value).toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                Nenhum dado disponível
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabela de Resultados */}
      <Card>
        <CardHeader>
          <CardTitle>Detalhamento por CNPJ e Marketplace</CardTitle>
          <CardDescription>
            {isLoadingRevenue ? "Carregando dados..." : `${aggregatedData.length} registros`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoadingRevenue ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : aggregatedData.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">CNPJ</th>
                    <th className="text-left py-3 px-4 font-medium">Marketplace</th>
                    <th className="text-right py-3 px-4 font-medium">Faturamento</th>
                    <th className="text-right py-3 px-4 font-medium">Custo</th>
                    <th className="text-right py-3 px-4 font-medium">Margem</th>
                    <th className="text-right py-3 px-4 font-medium">Quantidade</th>
                  </tr>
                </thead>
                <tbody>
                  {aggregatedData.map((item: any, idx: number) => {
                    const cnpjData = findCnpjData(item.cnpj);
                    return (
                      <tr key={idx} className="border-b hover:bg-muted/50">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {cnpjData?.logoUrl && (
                              <img 
                                src={cnpjData.logoUrl} 
                                alt={cnpjData.alias}
                                className="h-5 w-5 object-contain"
                              />
                            )}
                            <div>
                              <div className="font-medium">{cnpjData?.alias || item.cnpj}</div>
                              <div className="text-xs text-muted-foreground">{item.cnpj}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">{item.marketplace}</td>
                        <td className="text-right py-3 px-4">
                          R$ {item.totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right py-3 px-4">
                          R$ {item.totalCost.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right py-3 px-4">
                          R$ {(item.totalRevenue - item.totalCost).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                        </td>
                        <td className="text-right py-3 px-4">{item.totalQuantity.toFixed(0)}</td>
                      </tr>
                    );
                  })}
                  <tr className="font-medium bg-muted/50">
                    <td colSpan={2} className="py-3 px-4">TOTAL</td>
                    <td className="text-right py-3 px-4">
                      R$ {((totals as any).revenue || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right py-3 px-4">
                      R$ {((totals as any).cost || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right py-3 px-4">
                      R$ {margin.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </td>
                    <td className="text-right py-3 px-4">{((totals as any).quantity || 0).toFixed(0)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum dado encontrado para o período selecionado
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
