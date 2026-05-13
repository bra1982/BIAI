import * as xml2js from "xml2js";

export interface NfeParseResult {
  nfeKey: string | null;
  nfeId: string | null;
  emitterCnpj: string | null;
  destinyCnpj: string | null;
  destinyUf: string | null;
  emissionDate: Date | null;
  totalValue: number | null;
  intermediatorCnpj: string | null;
  isIntermediated: boolean;
  items: NfeItemData[];
  rawData: Record<string, any>;
}

export interface NfeItemData {
  sequence: number;
  rawSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  cfop?: string; // Código Fiscal de Operação
}

export interface NfeUid {
  type: "CHAVE" | "ID" | "TRIPLA" | "FILENAME";
  value: string;
}

/**
 * Extrai um identificador único para a NF-e
 */
export function getNfeUid(xmlContent: string): NfeUid {
  try {
    const parser = new xml2js.Parser({ preserveChildrenOrder: true });
    let result: any;
    let parseError: Error | null = null;

    parser.parseString(xmlContent, (err, parsed) => {
      if (err) {
        parseError = err;
      } else {
        result = parsed;
      }
    });

    if (parseError) throw parseError;
    if (!result) return { type: "FILENAME", value: "" };

    // Tentar chNFe em protNFe/infProt/chNFe
    let chNfe = findInXmlPath(result, "nfeProc/protNFe/infProt/chNFe");
    if (!chNfe) {
      // Fallback: procurar em qualquer lugar
      chNfe = findInXml(result, "chNFe");
    }

    if (chNfe) {
      return { type: "CHAVE", value: chNfe.trim() };
    }

    // Tentar Id do infNFe
    const infNfe = findInXmlPath(result, "nfeProc/NFe/infNFe");
    if (infNfe && infNfe.$?.Id) {
      return { type: "ID", value: infNfe.$.Id.trim() };
    }

    // Fallback: CNPJ + série + número
    const emitCnpj = findInXmlPath(result, "nfeProc/NFe/infNFe/emit/CNPJ");
    const serie = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/serie");
    const nNf = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/nNF");

    if (emitCnpj && serie && nNf) {
      return {
        type: "TRIPLA",
        value: `${emitCnpj.trim()}|${serie.trim()}|${nNf.trim()}`,
      };
    }
  } catch (error) {
    console.error("Error extracting NF-e UID:", error);
  }

  return { type: "FILENAME", value: "" };
}

/**
 * Verifica se um CFOP é de venda (começa com 5 ou 6)
 */
function isValidSaleCfop(cfop: string): boolean {
  if (!cfop) return false;
  // Aceitar qualquer CFOP que comece com 5 ou 6 (venda)
  return cfop.startsWith('5') || cfop.startsWith('6');
}

/**
 * Verifica se a NF-e deve ser processada (tpNF=1 e indPres válido e tem CFOP de venda)
 * indPres: 0=presencial, 1=internet, 2=não presencial, 3=presencial externo, 4=NFC-e
 */
export async function shouldProcessNfe(xmlContent: string): Promise<boolean> {
  try {
    const parser = new xml2js.Parser({ preserveChildrenOrder: true });
    const result = await parser.parseStringPromise(xmlContent);

    if (!result) return false;

    const tpNf = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/tpNF");
    const indPres = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/indPres");
    const cSitNfe = findInXmlPath(result, "nfeProc/protNFe/infProt/cStat");

    const isType1 = tpNf === "1";
    // Aceitar qualquer indPres exceto 0 (presencial) - inclui internet (1), não presencial (2), presencial externo (3), NFC-e (4)
    const isValidPresence = indPres !== "0" && indPres !== undefined && indPres !== null;
    // Verificar se foi autorizado (cStat=100)
    const isAuthorized = cSitNfe === "100";

    // Verificar se tem pelo menos um item com CFOP de venda
    let hasValidCfop = false;
    try {
      let detList = findInXmlPath(result, "nfeProc/NFe/infNFe/det");
      if (!Array.isArray(detList)) {
        detList = findInXmlArray(result, "det");
      }

      if (Array.isArray(detList)) {
        for (const det of detList) {
          const cfop = det?.prod?.[0]?.CFOP?.[0];
          if (cfop && isValidSaleCfop(cfop)) {
            hasValidCfop = true;
            break;
          }
        }
      }
    } catch (e) {
      console.warn("Error checking CFOP:", e);
      // Se não conseguir verificar CFOP, aceitar a NF-e (fallback)
      hasValidCfop = true;
    }

    return isType1 && isValidPresence && isAuthorized && hasValidCfop;
  } catch (error) {
    console.error("Error checking if NF-e should be processed:", error);
    return false;
  }
}

/**
 * Faz parsing completo de uma NF-e
 */
export async function parseNfe(xmlContent: string): Promise<NfeParseResult> {
  return new Promise((resolve, reject) => {
    try {
      const parser = new xml2js.Parser({ preserveChildrenOrder: true });

      parser.parseString(xmlContent, (err, result) => {
        if (err) {
          reject(err);
          return;
        }

        try {
          // Extrair chNFe de protNFe/infProt
          const chNfe = findInXmlPath(result, "nfeProc/protNFe/infProt/chNFe");
          const infNfe = findInXmlPath(result, "nfeProc/NFe/infNFe", true);
          const nfeId = Array.isArray(infNfe) ? infNfe[0]?.$?.Id : infNfe?.$?.Id;
          const emitterCnpj = findInXmlPath(result, "nfeProc/NFe/infNFe/emit/CNPJ");
          const destinyCnpj = findInXmlPath(result, "nfeProc/NFe/infNFe/dest/CNPJ") ||
                             findInXmlPath(result, "nfeProc/NFe/infNFe/dest/CPF");
          const destinyUf = findInXmlPath(result, "nfeProc/NFe/infNFe/dest/enderDest/UF");
          const emissionDateStr = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/dhEmi");
          const totalValueStr = findInXmlPath(result, "nfeProc/NFe/infNFe/total/ICMSTot/vNF");
          const indIntermed = findInXmlPath(result, "nfeProc/NFe/infNFe/ide/indIntermed");
          const intermediatorCnpj = findInXmlPath(result, "nfeProc/NFe/infNFe/infIntermed/CNPJ");

          let emissionDate: Date | null = null;
          if (emissionDateStr) {
            try {
              // Extrair apenas a data (YYYY-MM-DD) da string ISO 8601 com timezone
              // Formato: 2026-03-01T00:23:52-03:00
              const dateMatch = emissionDateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
              if (dateMatch) {
                const [, year, month, day] = dateMatch;
                // Criar data local sem considerar timezone
                emissionDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), 0, 0, 0, 0);
              } else {
                emissionDate = new Date(emissionDateStr);
              }
            } catch (e) {
              console.error("Error parsing emission date:", e);
            }
          }

          let totalValue: number | null = null;
          if (totalValueStr) {
            try {
              totalValue = parseFloat(totalValueStr);
            } catch (e) {
              console.error("Error parsing total value:", e);
            }
          }

          const items = parseNfeItems(result);

          resolve({
            nfeKey: chNfe || null,
            nfeId: nfeId || null,
            emitterCnpj: emitterCnpj || null,
            destinyCnpj: destinyCnpj || null,
            destinyUf: destinyUf || null,
            emissionDate,
            totalValue,
            intermediatorCnpj: intermediatorCnpj || null,
            isIntermediated: indIntermed === "1",
            items,
            rawData: result,
          });
        } catch (parseErr) {
          reject(parseErr);
        }
      });
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Extrai itens da NF-e
 */
function parseNfeItems(xmlData: any): NfeItemData[] {
  const items: NfeItemData[] = [];

  try {
    // Buscar detalhes em nfeProc/NFe/infNFe/det
    let detList = findInXmlPath(xmlData, "nfeProc/NFe/infNFe/det");
    
    // Se não encontrar, tentar busca genérica
    if (!detList) {
      detList = findInXmlArray(xmlData, "det");
    }

    if (!Array.isArray(detList)) {
      console.warn("detList is not an array:", typeof detList, detList);
      return items;
    }

    detList.forEach((det: any, index: number) => {
      try {
        if (!det || typeof det !== "object") return;

        const prod = det.prod?.[0];
        if (!prod) {
          console.warn(`No prod found in det ${index}`);
          return;
        }

        const xProd = prod.xProd?.[0];
        const qCom = prod.qCom?.[0];
        const vUnCom = prod.vUnCom?.[0];
        const vProd = prod.vProd?.[0];
        const cProd = prod.cProd?.[0];
        const cfop = prod.CFOP?.[0]; // Extrair CFOP

        if (xProd && qCom && vUnCom && vProd) {
          items.push({
            sequence: index + 1,
            rawSku: cProd || xProd,
            productName: xProd,
            quantity: parseFloat(qCom),
            unitPrice: parseFloat(vUnCom),
            totalPrice: parseFloat(vProd),
            cfop: cfop || undefined, // Adicionar CFOP ao item
          });
        } else {
          console.warn(`Missing fields in item ${index}: xProd=${xProd}, qCom=${qCom}, vUnCom=${vUnCom}, vProd=${vProd}`);
        }
      } catch (e) {
        console.error(`Error parsing item ${index}:`, e);
      }
    });
  } catch (error) {
    console.error("Error parsing NF-e items:", error);
  }

  return items;
}

/**
 * Busca um valor no XML (função auxiliar)
 */
function findInXml(obj: any, key: string, returnObj = false): any {
  if (!obj) return null;

  if (Array.isArray(obj)) {
    for (const item of obj) {
      const result = findInXml(item, key, returnObj);
      if (result !== null) return result;
    }
  } else if (typeof obj === "object") {
    if (key in obj) {
      const value = obj[key];
      if (returnObj) return value;
      return Array.isArray(value) ? value[0] : value;
    }

    for (const k in obj) {
      const result = findInXml(obj[k], key, returnObj);
      if (result !== null) return result;
    }
  }

  return null;
}

/**
 * Busca um caminho no XML (ex: "nfeProc/NFe/infNFe/emit/CNPJ")
 */
function findInXmlPath(obj: any, path: string, returnObj = false): any {
  const parts = path.split("/");
  let current = obj;

  for (const part of parts) {
    if (!current || typeof current !== "object") return null;

    if (Array.isArray(current)) {
      current = current[0];
    }

    if (part in current) {
      current = current[part];
    } else {
      return null;
    }
  }

  if (Array.isArray(current)) {
    // Se for array e for o último elemento do caminho, retornar o array completo
    // a menos que seja um valor escalar (string, number)
    if (returnObj || (current.length > 0 && typeof current[0] === "object")) {
      return current;
    }
    return current[0] || null;
  }

  return current || null;
}

/**
 * Busca um array no XML
 */
function findInXmlArray(obj: any, key: string): any[] {
  const result = findInXml(obj, key, false);
  return Array.isArray(result) ? result : [];
}

/**
 * Mapeia CNPJ intermediador para nome do marketplace
 */
export function getMarketplaceFromCnpj(cnpj: string | null): string {
  if (!cnpj) return "OUTROS";

  const marketplaceMap: Record<string, string> = {
    "15436940000103": "AMAZON",
    "03007331000141": "MERCADO LIVRE",
    "35635824000112": "SHOPEE",
  };

  return marketplaceMap[cnpj] || "OUTROS";
}
