import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { trpc } from "@/lib/trpc";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { PeriodFilterButtons } from "@/components/PeriodFilterButtons";
import { Loader2 } from "lucide-react";

interface ProductAnalysis {
  canonicalSku: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
  avgUnitPrice: number;
  classification: "A" | "B" | "C";
  representativityPercent: number;
}

const CLASSIFICATION_COLORS = {
  A: "#ef4444",
  B: "#f59e0b",
  C: "#10b981",
};

export default function CurvaAbc() {
  const [startDate, setStartDate] = useState(() => startOfMonth(new Date()));
  const [endDate, setEndDate] = useState(() => endOfMonth(new Date()));

  // Calcular período anterior com mesma duração
  const periodDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
  const prevEndDate = new Date(startDate);
  prevEndDate.setDate(prevEndDate.getDate() - 1);
  const prevStartDate = new Date(prevEndDate);
  prevStartDate.setDate(prevStartDate.getDate() - periodDays);

  // Dados do período atual
  const { data: products, isLoading } = trpc.nfe.getProductsByVolumeMapped.useQuery({
    startDate,
    endDate,
    limit: 100,
  });

  // Dados do período anterior
  const { data: prevProducts, isLoading: isPrevLoading } = trpc.nfe.getProductsByVolumeMapped.useQuery({
    startDate: prevStartDate,
    endDate: prevEndDate,
    limit: 100,
  });

  // Calcular curva ABC com representatividade em %
  const analysis = useMemo(() => {
    if (!products || products.length === 0) return [];

    const totalRevenue = products.reduce((sum: number, p: any) => sum + (p.totalRevenue || 0), 0);
    let sorted = [...products].sort((a: any, b: any) => (b.totalRevenue || 0) - (a.totalRevenue || 0));

    let cumulativeRevenue = 0;
    return sorted.map((p: any) => {
      cumulativeRevenue += p.totalRevenue || 0;
      const cumulativePercent = totalRevenue > 0 ? (cumulativeRevenue / totalRevenue) * 100 : 0;
      const representativityPercent = totalRevenue > 0 ? ((p.totalRevenue || 0) / totalRevenue) * 100 : 0;

      let classification: "A" | "B" | "C" = "C";
      if (cumulativePercent <= 80) {
        classification = "A";
      } else if (cumulativePercent <= 95) {
        classification = "B";
      }

      return {
        canonicalSku: p.canonicalSku,
        productName: p.productName,
        totalQuantity: p.totalQuantity || 0,
        totalRevenue: p.totalRevenue || 0,
        avgUnitPrice: p.avgUnitPrice || 0,
        classification,
        representativityPercent,
      };
    });
  }, [products]);

  // Calcular análise do período anterior
  const prevAnalysis = useMemo(() => {
    if (!prevProducts || prevProducts.length === 0) return [];

    const totalRevenue = prevProducts.reduce((sum: number, p: any) => sum + (p.totalRevenue || 0), 0);
    let sorted = [...prevProducts].sort((a: any, b: any) => (b.totalRevenue || 0) - (a.totalRevenue || 0));

    return sorted.map((p: any) => ({
      canonicalSku: p.canonicalSku,
      totalRevenue: p.totalRevenue || 0,
    }));
  }, [prevProducts]);

  // Dados para gráfico de Pareto com comparação
  const paretoData = analysis.slice(0, 20).map((p) => {
    // Buscar valor do período anterior
    const prevProduct = prevAnalysis.find((prev: any) => prev.canonicalSku === p.canonicalSku);
    const prevRevenue = prevProduct ? prevProduct.totalRevenue : 0;

    return {
      sku: p.canonicalSku.substring(0, 10),
      current: p.totalRevenue,
      previous: prevRevenue,
      variation: prevRevenue > 0 ? (((p.totalRevenue - prevRevenue) / prevRevenue) * 100).toFixed(1) : "N/A",
    };
  });

  // Resumo por classificação
  const summary = {
    A: analysis.filter((p) => p.classification === "A"),
    B: analysis.filter((p) => p.classification === "B"),
    C: analysis.filter((p) => p.classification === "C"),
  };

  const totalRevenueA = summary.A.reduce((sum, p) => sum + p.totalRevenue, 0);
  const totalRevenueB = summary.B.reduce((sum, p) => sum + p.totalRevenue, 0);
  const totalRevenueC = summary.C.reduce((sum, p) => sum + p.totalRevenue, 0);
  const totalRevenue = totalRevenueA + totalRevenueB + totalRevenueC;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Análise de Curva ABC</h1>
        <p className="text-muted-foreground mt-2">
          Classificação de produtos por volume de vendas com comparação período anterior
        </p>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Período</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Botões de período rápido */}
          <PeriodFilterButtons
            startDate={startDate}
            endDate={endDate}
            onStartDateChange={setStartDate}
            onEndDateChange={setEndDate}
          />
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
          <div className="text-sm text-muted-foreground">
            Período anterior: {format(prevStartDate, "dd/MM/yyyy")} a {format(prevEndDate, "dd/MM/yyyy")}
          </div>
        </CardContent>
      </Card>

      {/* Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-red-600">Classe A</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.A.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              R$ {totalRevenueA.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} ({totalRevenue > 0 ? ((totalRevenueA / totalRevenue) * 100).toFixed(1) : 0}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-amber-600">Classe B</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.B.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              R$ {totalRevenueB.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} ({totalRevenue > 0 ? ((totalRevenueB / totalRevenue) * 100).toFixed(1) : 0}%)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-green-600">Classe C</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.C.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              R$ {totalRevenueC.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} ({totalRevenue > 0 ? ((totalRevenueC / totalRevenue) * 100).toFixed(1) : 0}%)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Pareto com Comparação */}
      <Card>
        <CardHeader>
          <CardTitle>Gráfico de Pareto - Comparação Períodos</CardTitle>
          <CardDescription>Faturamento atual vs período anterior (top 20 produtos)</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || isPrevLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={paretoData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="sku" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip 
                  formatter={(value: any) => `R$ ${Number(value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
                  labelFormatter={(label) => `SKU: ${label}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="current"
                  stroke="#3b82f6"
                  name="Período Atual"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="previous"
                  stroke="#9ca3af"
                  name="Período Anterior"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Tabela de Produtos */}
      <Card>
        <CardHeader>
          <CardTitle>Produtos por Classificação</CardTitle>
          <CardDescription>Detalhes de vendas e representatividade no faturamento total</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {(["A", "B", "C"] as const).map((classification) => (
              <div key={classification}>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{
                      backgroundColor: CLASSIFICATION_COLORS[classification],
                    }}
                  />
                  Classe {classification} ({summary[classification].length} produtos)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b">
                      <tr>
                        <th className="text-left py-2 px-2">SKU</th>
                        <th className="text-left py-2 px-2">Produto</th>
                        <th className="text-right py-2 px-2">Qtd</th>
                        <th className="text-right py-2 px-2">Faturamento</th>
                        <th className="text-right py-2 px-2">Preço Médio</th>
                        <th className="text-right py-2 px-2">% Representatividade</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary[classification].slice(0, 10).map((product, idx) => (
                        <tr key={idx} className="border-b hover:bg-muted/50">
                          <td className="py-2 px-2 font-mono text-xs">{product.canonicalSku}</td>
                          <td className="py-2 px-2 truncate">{product.productName}</td>
                          <td className="text-right py-2 px-2">{product.totalQuantity.toFixed(0)}</td>
                          <td className="text-right py-2 px-2 font-medium">
                            R$ {product.totalRevenue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-right py-2 px-2">
                            R$ {product.avgUnitPrice.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="text-right py-2 px-2 font-medium">
                            {product.representativityPercent.toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
