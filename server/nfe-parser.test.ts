import { describe, it, expect } from "vitest";
import { parseNfe, getNfeUid, shouldProcessNfe } from "./nfe-parser";
import * as fs from "fs";
import * as path from "path";

// XML de teste (estrutura procNFe com protNFe)
const testXml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?><nfeProc versao="4.00" xmlns="http://www.portalfiscal.inf.br/nfe"><NFe><infNFe Id="NFe35260259941000000139550030000042361970937267" versao="4.00"><ide><cUF>35</cUF><cNF>97093726</cNF><natOp>Venda de mercadorias</natOp><mod>55</mod><serie>3</serie><nNF>4236</nNF><dhEmi>2026-02-01T01:16:21-03:00</dhEmi><dhSaiEnt>2026-02-01T01:16:21-03:00</dhSaiEnt><tpNF>1</tpNF><idDest>2</idDest><cMunFG>3552205</cMunFG><tpImp>1</tpImp><tpEmis>1</tpEmis><cDV>7</cDV><tpAmb>1</tpAmb><finNFe>1</finNFe><indFinal>1</indFinal><indPres>2</indPres><indIntermed>1</indIntermed><procEmi>0</procEmi><verProc>mercadolivre.invoice</verProc></ide><emit><CNPJ>59941000000139</CNPJ><xNome>TEM VIDA NUTRITION LTDA</xNome><IE>153277294112</IE><CRT>1</CRT></emit><dest><CPF>05958003941</CPF><xNome>Fabiele Schneider</xNome></dest><det nItem="1"><prod><cProd>6986</cProd><cEAN>7898205131178</cEAN><xProd>Melatonina Gummy Sunflower - 60 gomas</xProd><NCM>21069090</NCM><CFOP>6106</CFOP><uCom>UNID</uCom><qCom>1</qCom><vUnCom>47.90000000</vUnCom><vProd>47.90</vProd></prod></det><total><ICMSTot><vBC>0.00</vBC><vICMS>0.00</vICMS><vProd>47.90</vProd><vNF>47.90</vNF></ICMSTot></total><infIntermed><CNPJ>03007331000141</CNPJ></infIntermed></infNFe></NFe><protNFe versao="4.00"><infProt><tpAmb>1</tpAmb><verAplic>SP_NFE_PL009_V4</verAplic><chNFe>35260259941000000139550030000042361970937267</chNFe><dhRecbto>2026-02-01T01:16:23-03:00</dhRecbto><nProt>135260403576574</nProt><cStat>100</cStat><xMotivo>Autorizado o uso da NF-e</xMotivo></infProt></protNFe></nfeProc>`;

describe("NFe Parser", () => {
  describe("getNfeUid", () => {
    it("deve extrair chNFe de procNFe/protNFe/infProt", () => {
      const uid = getNfeUid(testXml);
      expect(uid.type).toBe("CHAVE");
      expect(uid.value).toBe("35260259941000000139550030000042361970937267");
    });
  });

  describe("shouldProcessNfe", () => {
    it("deve retornar true para NF-e válida (tpNF=1, indPres!=0)", async () => {
      const shouldProcess = await shouldProcessNfe(testXml);
      expect(shouldProcess).toBe(true);
    });

    it("deve retornar false para XML inválido", async () => {
      const shouldProcess = await shouldProcessNfe("<invalid>xml</invalid>");
      expect(shouldProcess).toBe(false);
    });
  });

  describe("parseNfe", () => {
    it("deve fazer parsing completo da NF-e", async () => {
      const result = await parseNfe(testXml);

      expect(result.nfeKey).toBe("35260259941000000139550030000042361970937267");
      expect(result.nfeId).toBe("NFe35260259941000000139550030000042361970937267");
      expect(result.emitterCnpj).toBe("59941000000139");
      expect(result.destinyCnpj).toBe("05958003941");
      expect(result.totalValue).toBe(47.90);
      expect(result.isIntermediated).toBe(true);
      expect(result.intermediatorCnpj).toBe("03007331000141");
    });

    it("deve extrair itens corretamente", async () => {
      const result = await parseNfe(testXml);

      expect(result.items.length).toBe(1);
      expect(result.items[0].rawSku).toBe("6986");
      expect(result.items[0].productName).toBe("Melatonina Gummy Sunflower - 60 gomas");
      expect(result.items[0].quantity).toBe(1);
      expect(result.items[0].unitPrice).toBe(47.90);
      expect(result.items[0].totalPrice).toBe(47.90);
    });

    it("deve extrair data de emissão corretamente", async () => {
      const result = await parseNfe(testXml);

      expect(result.emissionDate).not.toBeNull();
      expect(result.emissionDate?.getFullYear()).toBe(2026);
      // Nota: Data é extraída apenas a parte YYYY-MM-DD (sem timezone)
      // então 2026-02-01T01:16:21-03:00 é parseada como 2026-02-01 local
      expect(result.emissionDate?.getMonth()).toBe(1); // Fevereiro (0-indexed)
      expect(result.emissionDate?.getDate()).toBe(1);
    });

    it("deve identificar marketplace Mercado Livre", async () => {
      const result = await parseNfe(testXml);

      expect(result.isIntermediated).toBe(true);
      expect(result.intermediatorCnpj).toBe("03007331000141");
    });
  });
});
