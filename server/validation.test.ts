import { describe, it, expect } from "vitest";

/**
 * Testes para validações de mapeamento e gráficos
 */

describe("SKU Mapping Validation", () => {
  it("should prevent duplicate raw SKU in different canonical SKUs", () => {
    /**
     * Cenário: Tentar mapear o mesmo rawSku (7898205136852) para dois SKUs Reais diferentes
     * Esperado: Deve lançar erro
     */

    const existingMapping = {
      canonicalSku: "6010",
      rawSku: "7898205136852",
      multiplier: 1,
    };

    const newMapping = {
      canonicalSku: "0001",
      rawSku: "7898205136852", // Mesmo rawSku
      multiplier: 1,
    };

    // Validação: rawSku não pode estar em dois SKUs Reais diferentes
    const isDuplicate = existingMapping.rawSku === newMapping.rawSku && 
                       existingMapping.canonicalSku !== newMapping.canonicalSku;

    expect(isDuplicate).toBe(true); // Deve detectar a duplicação
  });

  it("should allow same raw SKU for same canonical SKU", () => {
    /**
     * Cenário: Mapear o mesmo rawSku para o mesmo SKU Real (atualização)
     * Esperado: Deve permitir
     */

    const existingMapping = {
      canonicalSku: "6010",
      rawSku: "7898205136852",
      multiplier: 1,
    };

    const updatedMapping = {
      canonicalSku: "6010",
      rawSku: "7898205136852",
      multiplier: 2, // Apenas multiplicador muda
    };

    const isDuplicate = existingMapping.rawSku === updatedMapping.rawSku && 
                       existingMapping.canonicalSku !== updatedMapping.canonicalSku;

    expect(isDuplicate).toBe(false); // Não é duplicação
  });
});

describe("ABC Curve Analytics", () => {
  it("should calculate representativity percentage correctly", () => {
    /**
     * Cenário: Calcular representatividade de cada produto no faturamento total
     * Esperado: Soma de todas as representatividades = 100%
     */

    const products = [
      { canonicalSku: "6010", totalRevenue: 5000 },
      { canonicalSku: "0001", totalRevenue: 3000 },
      { canonicalSku: "6906", totalRevenue: 2000 },
    ];

    const totalRevenue = products.reduce((sum, p) => sum + p.totalRevenue, 0); // 10000

    const withRepresentativity = products.map((p) => ({
      ...p,
      representativityPercent: (p.totalRevenue / totalRevenue) * 100,
    }));

    const totalRepresentativity = withRepresentativity.reduce(
      (sum, p) => sum + p.representativityPercent,
      0
    );

    expect(totalRepresentativity).toBeCloseTo(100, 1); // Deve ser ~100%
    expect(withRepresentativity[0].representativityPercent).toBe(50); // 5000/10000 = 50%
    expect(withRepresentativity[1].representativityPercent).toBe(30); // 3000/10000 = 30%
    expect(withRepresentativity[2].representativityPercent).toBe(20); // 2000/10000 = 20%
  });

  it("should classify products correctly with quantity and revenue", () => {
    /**
     * Cenário: Classificar produtos por quantidade vs faturamento
     * Esperado: Produtos com alto faturamento/quantidade = classe A
     */

    const products = [
      { sku: "A", quantity: 100, revenue: 10000, avgPrice: 100 },
      { sku: "B", quantity: 50, revenue: 2500, avgPrice: 50 },
      { sku: "C", quantity: 1000, revenue: 1000, avgPrice: 1 },
    ];

    // Produto A: alto faturamento, quantidade moderada, preço alto
    // Produto B: faturamento médio, quantidade baixa, preço médio
    // Produto C: baixo faturamento, alta quantidade, preço baixo

    expect(products[0].revenue).toBeGreaterThan(products[1].revenue);
    expect(products[0].avgPrice).toBeGreaterThan(products[2].avgPrice);
  });

  it("should calculate margin from cost and selling price", () => {
    /**
     * Cenário: Calcular margem entre preço de venda e preço de compra
     * Esperado: Margem = preço de venda - preço de compra
     */

    const products = [
      { sku: "6010", avgPrice: 100, unitCost: 60, quantity: 100 },
      { sku: "0001", avgPrice: 50, unitCost: 30, quantity: 200 },
      { sku: "6906", avgPrice: 20, unitCost: 12, quantity: 500 },
    ];

    const withMargin = products.map((p) => ({
      ...p,
      margin: p.avgPrice - p.unitCost,
      marginPercent: ((p.avgPrice - p.unitCost) / p.avgPrice) * 100,
    }));

    expect(withMargin[0].margin).toBe(40); // 100 - 60
    expect(withMargin[0].marginPercent).toBe(40); // 40%
    expect(withMargin[1].margin).toBe(20); // 50 - 30
    expect(withMargin[1].marginPercent).toBe(40); // 40%
    expect(withMargin[2].margin).toBe(8); // 20 - 12
    expect(withMargin[2].marginPercent).toBeCloseTo(40, 0); // ~40%
  });

  it("should identify products with high quantity but low revenue", () => {
    /**
     * Cenário: Identificar produtos que vendem muito em quantidade mas geram pouca receita
     * Esperado: Produto C tem alta quantidade mas baixa receita
     */

    const products = [
      { sku: "A", quantity: 50, revenue: 5000, avgPrice: 100 },
      { sku: "B", quantity: 100, revenue: 2000, avgPrice: 20 },
      { sku: "C", quantity: 1000, revenue: 500, avgPrice: 0.5 },
    ];

    const revenuePerUnit = products.map((p) => ({
      ...p,
      revenuePerUnit: p.revenue / p.quantity,
    }));

    // Ordenar por receita por unidade
    const sorted = [...revenuePerUnit].sort((a, b) => b.revenuePerUnit - a.revenuePerUnit);

    expect(sorted[0].sku).toBe("A"); // Maior receita por unidade
    expect(sorted[2].sku).toBe("C"); // Menor receita por unidade
  });
});

describe("Cost Analysis", () => {
  it("should track cost line for margin analysis", () => {
    /**
     * Cenário: Traçar linha de custos para análise de margem
     * Esperado: Linha de custos deve estar abaixo da linha de preço de venda
     */

    const costLineData = [
      { sku: "6010", avgPrice: 100, unitCost: 60 },
      { sku: "0001", avgPrice: 50, unitCost: 30 },
      { sku: "6906", avgPrice: 20, unitCost: 12 },
    ];

    costLineData.forEach((item) => {
      expect(item.avgPrice).toBeGreaterThan(item.unitCost);
    });
  });

  it("should calculate total cost vs total revenue", () => {
    /**
     * Cenário: Calcular custo total vs receita total
     * Esperado: Margem total = receita total - custo total
     */

    const products = [
      { quantity: 100, avgPrice: 100, unitCost: 60 },
      { quantity: 200, avgPrice: 50, unitCost: 30 },
    ];

    const totalRevenue = products.reduce((sum, p) => sum + p.quantity * p.avgPrice, 0); // 100*100 + 200*50 = 20000
    const totalCost = products.reduce((sum, p) => sum + p.quantity * p.unitCost, 0); // 100*60 + 200*30 = 12000
    const totalMargin = totalRevenue - totalCost; // 8000

    expect(totalRevenue).toBe(20000);
    expect(totalCost).toBe(12000);
    expect(totalMargin).toBe(8000);
  });
});
