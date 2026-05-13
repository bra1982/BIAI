import { useMemo } from "react";

interface BrazilMapProps {
  data: Array<{ uf: string; total: number }>;
  onUFClick?: (uf: string) => void;
  maxValue?: number;
}

// Coordenadas aproximadas dos centros de cada UF para posicionar os textos
const UF_POSITIONS: { [key: string]: { x: number; y: number } } = {
  AC: { x: 80, y: 380 },
  AL: { x: 840, y: 280 },
  AP: { x: 300, y: 80 },
  AM: { x: 250, y: 200 },
  BA: { x: 800, y: 380 },
  CE: { x: 820, y: 240 },
  DF: { x: 650, y: 340 },
  ES: { x: 780, y: 380 },
  GO: { x: 600, y: 340 },
  MA: { x: 700, y: 220 },
  MT: { x: 450, y: 280 },
  MS: { x: 500, y: 380 },
  MG: { x: 700, y: 380 },
  PA: { x: 350, y: 180 },
  PB: { x: 860, y: 260 },
  PR: { x: 650, y: 420 },
  PE: { x: 850, y: 280 },
  PI: { x: 750, y: 280 },
  RJ: { x: 750, y: 400 },
  RN: { x: 840, y: 240 },
  RS: { x: 600, y: 480 },
  RO: { x: 150, y: 320 },
  RR: { x: 200, y: 100 },
  SC: { x: 650, y: 450 },
  SP: { x: 700, y: 400 },
  SE: { x: 820, y: 320 },
  TO: { x: 500, y: 260 },
};

export function BrazilMap({ data, onUFClick, maxValue }: BrazilMapProps) {
  const dataMap = useMemo(() => {
    const map: { [key: string]: number } = {};
    data.forEach((item) => {
      map[item.uf] = item.total;
    });
    return map;
  }, [data]);

  const max = useMemo(() => {
    return maxValue || Math.max(...data.map((d) => d.total), 1);
  }, [data, maxValue]);

  const getColor = (uf: string): string => {
    const value = dataMap[uf] || 0;
    if (value === 0) return "#e5e7eb"; // Cinza claro para sem dados
    
    const percentage = value / max;
    
    // Gradiente de cores: verde claro → verde escuro
    if (percentage < 0.2) return "#dcfce7";
    if (percentage < 0.4) return "#bbf7d0";
    if (percentage < 0.6) return "#86efac";
    if (percentage < 0.8) return "#4ade80";
    return "#22c55e";
  };

  const getTooltipText = (uf: string): string => {
    const value = dataMap[uf] || 0;
    return `${uf}: R$ ${value.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;
  };

  const renderStateBox = (uf: string, x: number, y: number, width: number, height: number) => {
    const value = dataMap[uf] || 0;
    const formattedValue = value > 0 
      ? `R$ ${(value / 1000).toFixed(1)}k`
      : "Sem dados";

    return (
      <g key={uf}>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          fill={getColor(uf)}
          stroke="#333"
          strokeWidth="2"
          className="cursor-pointer hover:opacity-80 transition"
          onClick={() => onUFClick?.(uf)}
          data-title={getTooltipText(uf)}
        />
        <text
          x={x + width / 2}
          y={y + height / 2 - 8}
          textAnchor="middle"
          fontSize="14"
          fontWeight="bold"
          fill="#333"
          className="pointer-events-none"
        >
          {uf}
        </text>
        <text
          x={x + width / 2}
          y={y + height / 2 + 12}
          textAnchor="middle"
          fontSize="11"
          fill="#666"
          className="pointer-events-none"
        >
          {formattedValue}
        </text>
      </g>
    );
  };

  return (
    <div className="w-full flex flex-col items-center justify-center gap-4">
      <svg
        viewBox="0 0 1000 600"
        className="w-full max-w-4xl border border-gray-300 rounded-lg"
        style={{ aspectRatio: "1000/600" }}
      >
        {/* Norte */}
        {renderStateBox("RR", 50, 20, 100, 80)}
        {renderStateBox("AP", 180, 20, 100, 80)}
        {renderStateBox("AM", 50, 120, 130, 100)}
        {renderStateBox("PA", 200, 120, 150, 100)}
        {renderStateBox("AC", 50, 240, 100, 80)}
        {renderStateBox("RO", 180, 240, 100, 80)}
        {renderStateBox("TO", 300, 240, 100, 80)}

        {/* Nordeste */}
        {renderStateBox("MA", 420, 120, 100, 80)}
        {renderStateBox("PI", 540, 120, 100, 80)}
        {renderStateBox("CE", 660, 120, 100, 80)}
        {renderStateBox("RN", 780, 120, 100, 60)}
        {renderStateBox("PB", 780, 190, 100, 60)}
        {renderStateBox("PE", 780, 260, 100, 80)}
        {renderStateBox("AL", 780, 350, 100, 60)}
        {renderStateBox("SE", 780, 420, 100, 60)}
        {renderStateBox("BA", 660, 240, 100, 140)}

        {/* Centro-Oeste */}
        {renderStateBox("MT", 300, 340, 100, 100)}
        {renderStateBox("MS", 420, 340, 100, 100)}
        {renderStateBox("GO", 420, 450, 100, 80)}
        {renderStateBox("DF", 540, 450, 80, 60)}

        {/* Sudeste */}
        {renderStateBox("MG", 540, 240, 100, 140)}
        {renderStateBox("SP", 660, 340, 100, 100)}
        {renderStateBox("RJ", 780, 340, 80, 80)}
        {renderStateBox("ES", 880, 240, 80, 100)}

        {/* Sul */}
        {renderStateBox("PR", 540, 390, 100, 80)}
        {renderStateBox("SC", 660, 480, 100, 80)}
        {renderStateBox("RS", 420, 480, 120, 100)}
      </svg>

      {/* Legenda */}
      <div className="flex flex-wrap gap-4 justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "#dcfce7" }}></div>
          <span>0-20%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "#86efac" }}></div>
          <span>40-60%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "#22c55e" }}></div>
          <span>80-100%</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: "#e5e7eb" }}></div>
          <span>Sem dados</span>
        </div>
      </div>

      {/* Dica */}
      <p className="text-xs text-muted-foreground text-center">
        Clique em um estado para filtrar o Dashboard
      </p>
    </div>
  );
}
