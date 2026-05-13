import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

interface BrazilMapRegionalProps {
  data: Array<{
    uf: string;
    totalRevenue: number;
    totalQuantity: number;
  }>;
  onUFClick?: (uf: string) => void;
}

export function BrazilMapRegional({ data, onUFClick }: BrazilMapRegionalProps) {
  // Calcular total para percentuais
  const totalRevenue = useMemo(() => {
    return data.reduce((sum, item) => sum + item.totalRevenue, 0);
  }, [data]);

  // Ordenar dados por faturamento decrescente
  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [data]);

  // Calcular percentuais
  const dataWithPercentage = useMemo(() => {
    return sortedData.map((item) => ({
      ...item,
      percentage: totalRevenue > 0 ? ((item.totalRevenue / totalRevenue) * 100).toFixed(2) : "0.00",
    }));
  }, [sortedData, totalRevenue]);

  // Cores para estados (gradiente verde baseado em percentual)
  const getColorForPercentage = (percentage: number) => {
    if (percentage === 0) return "#e5e7eb"; // Cinza para sem dados
    if (percentage < 1) return "#dcfce7"; // Verde muito claro
    if (percentage < 3) return "#bbf7d0"; // Verde claro
    if (percentage < 5) return "#86efac"; // Verde médio-claro
    if (percentage < 10) return "#4ade80"; // Verde médio
    if (percentage < 20) return "#22c55e"; // Verde
    if (percentage < 30) return "#16a34a"; // Verde escuro
    return "#15803d"; // Verde muito escuro
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Tabela de Dados dos Estados */}
      <div className="w-full">
        <h3 className="text-lg font-semibold mb-4">Distribuição de Vendas por Estado</h3>
        
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted">
                <TableHead className="w-16">UF</TableHead>
                <TableHead className="text-right">Faturamento</TableHead>
                <TableHead className="text-right">%</TableHead>
                <TableHead className="text-right">Quantidade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {dataWithPercentage.map((item) => (
                <TableRow
                  key={item.uf}
                  className="cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => onUFClick?.(item.uf)}
                >
                  <TableCell className="font-semibold">{item.uf}</TableCell>
                  <TableCell className="text-right">
                    R$ {item.totalRevenue.toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </TableCell>
                  <TableCell className="text-right">{item.percentage}%</TableCell>
                  <TableCell className="text-right">{item.totalQuantity.toLocaleString("pt-BR")}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Mapa do Brasil */}
      <div className="w-full">
        <h3 className="text-lg font-semibold mb-4">Mapa de Distribuição Regional</h3>
        
        {/* Legenda */}
        <div className="flex items-center gap-2 mb-4 text-sm flex-wrap">
          <span className="text-gray-600 font-medium">Faturamento:</span>
          <div className="flex gap-1">
            <div className="w-6 h-6 bg-gray-300 border border-gray-400"></div>
            <span className="text-xs">Sem dados</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-100 border border-gray-400"></div>
            <span className="text-xs">&lt;1%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-300 border border-gray-400"></div>
            <span className="text-xs">1-5%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-500 border border-gray-400"></div>
            <span className="text-xs">5-20%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-700 border border-gray-400"></div>
            <span className="text-xs">20%+</span>
          </div>
        </div>

        {/* Mapa SVG */}
        <div className="relative w-full bg-white border border-gray-300 rounded-lg overflow-hidden">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 960 960"
            className="w-full h-auto"
          >
            <style>{`
              .state-region {
                stroke: #FFFFFF;
                stroke-width: 2;
                stroke-linecap: round;
                stroke-linejoin: round;
                transition: 0.3s linear;
                cursor: pointer;
              }
              .state-region:hover {
                opacity: 0.8;
                filter: brightness(1.1);
                stroke-width: 3;
              }
              .state-text {
                font-size: 14px;
                font-weight: bold;
                text-anchor: middle;
                pointer-events: none;
                fill: #333;
                text-shadow: 1px 1px 2px white;
              }
            `}</style>

            {/* Renderizar estados com dados reais do Brasil */}
            {[
              { uf: "AC", x: 200, y: 300 },
              { uf: "AL", x: 750, y: 550 },
              { uf: "AP", x: 550, y: 100 },
              { uf: "AM", x: 300, y: 200 },
              { uf: "BA", x: 650, y: 450 },
              { uf: "CE", x: 650, y: 300 },
              { uf: "DF", x: 500, y: 450 },
              { uf: "ES", x: 750, y: 500 },
              { uf: "GO", x: 450, y: 400 },
              { uf: "MA", x: 550, y: 350 },
              { uf: "MT", x: 400, y: 350 },
              { uf: "MS", x: 450, y: 500 },
              { uf: "PA", x: 450, y: 200 },
              { uf: "PB", x: 750, y: 400 },
              { uf: "PR", x: 600, y: 600 },
              { uf: "PE", x: 750, y: 450 },
              { uf: "PI", x: 600, y: 350 },
              { uf: "RJ", x: 750, y: 550 },
              { uf: "RN", x: 750, y: 350 },
              { uf: "RS", x: 550, y: 750 },
              { uf: "RO", x: 250, y: 350 },
              { uf: "RR", x: 350, y: 100 },
              { uf: "SC", x: 600, y: 700 },
              { uf: "SP", x: 650, y: 550 },
              { uf: "SE", x: 750, y: 500 },
              { uf: "TO", x: 450, y: 300 },
            ].map(({ uf, x, y }) => {
              const item = data.find((d) => d.uf === uf);
              const percentage = item && totalRevenue > 0 ? (item.totalRevenue / totalRevenue) * 100 : 0;
              const color = getColorForPercentage(percentage);

              return (
                <g key={uf} onClick={() => onUFClick?.(uf)}>
                  {/* Círculo representando o estado */}
                  <circle
                    className="state-region"
                    cx={x}
                    cy={y}
                    r="35"
                    fill={color}
                    data-uf={uf}
                  />
                  {/* Rótulo do estado */}
                  <text className="state-text" x={x} y={y + 5}>
                    {uf}
                  </text>
                  {/* Percentual */}
                  <text className="state-text" x={x} y={y + 20} fontSize="10">
                    {percentage.toFixed(1)}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
