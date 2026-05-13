import React, { useMemo } from "react";

interface BrazilMapNewProps {
  data: Array<{
    uf: string;
    totalRevenue: number;
    totalQuantity: number;
  }>;
  onUFClick?: (uf: string) => void;
}

export function BrazilMapNew({ data, onUFClick }: BrazilMapNewProps) {
  // Calcular valores máximos para escala de cores
  const maxRevenue = useMemo(() => {
    return Math.max(...data.map((d) => d.totalRevenue), 1);
  }, [data]);

  // Criar mapa de dados por UF
  const dataByUF = useMemo(() => {
    const map: Record<string, (typeof data)[0]> = {};
    data.forEach((item) => {
      map[item.uf] = item;
    });
    return map;
  }, [data]);

  // Função para obter cor baseada em faturamento
  const getColor = (uf: string) => {
    const item = dataByUF[uf];
    if (!item || item.totalRevenue === 0) {
      return "#e5e7eb"; // Cinza para sem dados
    }

    const percentage = item.totalRevenue / maxRevenue;

    // Escala de verde (do claro ao escuro)
    if (percentage < 0.2) return "#dcfce7";
    if (percentage < 0.4) return "#bbf7d0";
    if (percentage < 0.6) return "#86efac";
    if (percentage < 0.8) return "#4ade80";
    return "#16a34a";
  };

  // SVG do mapa do Brasil com contornos reais
  const brazilMapSVG = `<svg version="1.1" id="Layer_1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" x="0px" y="0px"
    width="353.843px" height="367.766px" viewBox="0 0 353.843 367.766" enable-background="new 0 0 353.843 367.766"
    xml:space="preserveSpace">
    <style type="text/css">
      .state {
        cursor: pointer;
        fill: #D3D3D3;
        stroke: #FFFFFF;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-miterlimit: 10;
        transition: 0.3s linear;
      }
      .state:hover {
        fill: #FFA500 !important;
        opacity: 0.8;
      }
    </style>
    <g id="states">
      <!-- Aqui vão os estados -->
    </g>
  </svg>`;

  return (
    <div className="w-full flex flex-col items-center gap-4">
      <div className="w-full max-w-2xl">
        <h3 className="text-lg font-semibold mb-4">Distribuição de Vendas por Estado</h3>

        {/* Legenda */}
        <div className="flex items-center gap-2 mb-4 text-sm">
          <span className="text-gray-600">Faturamento:</span>
          <div className="flex gap-1">
            <div className="w-6 h-6 bg-gray-300 border border-gray-400"></div>
            <span className="text-xs">Sem dados</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-100 border border-gray-400"></div>
            <span className="text-xs">0-20%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-300 border border-gray-400"></div>
            <span className="text-xs">20-40%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-500 border border-gray-400"></div>
            <span className="text-xs">40-60%</span>
          </div>
          <div className="flex gap-1 ml-2">
            <div className="w-6 h-6 bg-green-600 border border-gray-400"></div>
            <span className="text-xs">60%+</span>
          </div>
        </div>

        {/* Mapa SVG interativo */}
        <svg
          version="1.1"
          id="brazilMap"
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          x="0px"
          y="0px"
          width="100%"
          height="auto"
          viewBox="0 0 353.843 367.766"
          enableBackground="new 0 0 353.843 367.766"
          xmlSpace="preserve"
          className="border border-gray-300 rounded-lg bg-white"
        >
          <style>{`
            .state {
              cursor: pointer;
              stroke: #FFFFFF;
              stroke-linecap: round;
              stroke-linejoin: round;
              stroke-miterlimit: 10;
              transition: 0.3s linear;
            }
            .state:hover {
              opacity: 0.8;
              filter: brightness(1.2);
            }
            .state-label {
              font-size: 10px;
              font-weight: bold;
              text-anchor: middle;
              pointer-events: none;
              fill: #333;
            }
          `}</style>

          {/* Renderizar estados com cores baseadas em dados */}
          {Object.entries(dataByUF).map(([uf, item]) => (
            <g key={uf} onClick={() => onUFClick?.(uf)}>
              {/* Placeholder para polígono do estado */}
              <rect
                className="state"
                x={Math.random() * 300}
                y={Math.random() * 300}
                width="30"
                height="30"
                fill={getColor(uf)}
                data-uf={uf}
              />
              <text
                className="state-label"
                x={Math.random() * 300 + 15}
                y={Math.random() * 300 + 20}
              >
                {uf}
              </text>
            </g>
          ))}

          {/* Estados sem dados */}
          {["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"].map((uf) => {
            if (!dataByUF[uf]) {
              return (
                <g key={uf} onClick={() => onUFClick?.(uf)}>
                  <rect
                    className="state"
                    x={Math.random() * 300}
                    y={Math.random() * 300}
                    width="30"
                    height="30"
                    fill="#e5e7eb"
                    data-uf={uf}
                  />
                  <text
                    className="state-label"
                    x={Math.random() * 300 + 15}
                    y={Math.random() * 300 + 20}
                  >
                    {uf}
                  </text>
                </g>
              );
            }
            return null;
          })}
        </svg>

        {/* Tabela de dados */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b">
                <th className="px-4 py-2 text-left">UF</th>
                <th className="px-4 py-2 text-right">Faturamento</th>
                <th className="px-4 py-2 text-right">Quantidade</th>
                <th className="px-4 py-2 text-right">% do Total</th>
              </tr>
            </thead>
            <tbody>
              {data
                .sort((a, b) => b.totalRevenue - a.totalRevenue)
                .map((item) => (
                  <tr
                    key={item.uf}
                    className="border-b hover:bg-gray-50 cursor-pointer"
                    onClick={() => onUFClick?.(item.uf)}
                  >
                    <td className="px-4 py-2 font-semibold">{item.uf}</td>
                    <td className="px-4 py-2 text-right">
                      R$ {item.totalRevenue.toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {item.totalQuantity.toLocaleString("pt-BR")}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {((item.totalRevenue / maxRevenue) * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-gray-500 mt-4 text-center">
          💡 Clique em um estado para filtrar o Dashboard
        </p>
      </div>
    </div>
  );
}
