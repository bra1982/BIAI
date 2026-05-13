import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { storagePut } from "../storage";
import * as db from "../db";
import { getDb } from "../db";
import { nfeXmls } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import {
  parseNfe,
  getNfeUid,
  shouldProcessNfe,
  getMarketplaceFromCnpj,
} from "../nfe-parser";
import { TRPCError } from "@trpc/server";

export const nfeRouter = router({
  /**
   * Upload e processamento de múltiplos XMLs
   */
  uploadXmls: protectedProcedure
    .input(
      z.object({
        files: z.array(
          z.object({
            fileName: z.string(),
            content: z.string(),
          })
        ),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const results: any[] = [];
      const database = await db.getDb();

      if (!database) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Database not available",
        });
      }

      for (const file of input.files) {
        try {
          const xmlContent = Buffer.from(file.content, "base64").toString("utf-8");

          if (!(await shouldProcessNfe(xmlContent))) {
            results.push({
              fileName: file.fileName,
              status: "skipped",
              reason: "NF-e não atende aos critérios de processamento",
            });
            continue;
          }

          const uid = getNfeUid(xmlContent);

          let existingXml = null;
          if (uid.type === "CHAVE") {
            existingXml = await db.getNfeXmlByKey(ctx.user.id, uid.value);
          }

          if (existingXml) {
            results.push({
              fileName: file.fileName,
              status: "duplicate",
              nfeKey: uid.value,
            });
            continue;
          }

          const fileKey = `nfe-xmls/${ctx.user.id}/${Date.now()}-${file.fileName}`;
          const { url: fileUrl } = await storagePut(
            fileKey,
            xmlContent,
            "application/xml"
          );

          const parseResult = await parseNfe(xmlContent);

          const marketplace = parseResult.isIntermediated
            ? getMarketplaceFromCnpj(parseResult.intermediatorCnpj)
            : "OUTROS";

          const totalValueStr = parseResult.totalValue
            ? parseResult.totalValue.toString()
            : undefined;

          const xmlRecord = await db.createNfeXml(ctx.user.id, {
            fileName: file.fileName,
            fileKey,
            fileUrl,
            nfeKey: parseResult.nfeKey || undefined,
            nfeId: parseResult.nfeId || undefined,
            emitterCnpj: parseResult.emitterCnpj || undefined,
            destinyCnpj: parseResult.destinyCnpj || undefined,
            destinyUf: parseResult.destinyUf || undefined,
            emissionDate: parseResult.emissionDate || undefined,
            totalValue: totalValueStr || undefined,
            marketplace,
            status: "processed",
            rawData: parseResult.rawData,
          });

          const createdXml = await db.getNfeXmlByKey(ctx.user.id, parseResult.nfeKey || "");
          const xmlId = createdXml?.id;
          
          if (parseResult.items.length > 0 && xmlId) {
            const items = parseResult.items.map((item) => ({
              nfeXmlId: xmlId,
              nfeKey: parseResult.nfeKey || undefined,
              sequence: item.sequence,
              rawSku: item.rawSku,
              productName: item.productName,
              quantity: item.quantity.toString(),
              unitPrice: item.unitPrice.toString(),
              totalPrice: item.totalPrice.toString(),
              emissionDate: parseResult.emissionDate || undefined,
              marketplace,
              cfop: item.cfop || undefined, // Adicionar CFOP
            }));

            await db.createNfeItems(items);
          }

          results.push({
            fileName: file.fileName,
            status: "success",
            nfeKey: parseResult.nfeKey,
            itemCount: parseResult.items.length,
            totalValue: parseResult.totalValue,
          });
        } catch (error) {
          console.error(`Error processing ${file.fileName}:`, error);
          results.push({
            fileName: file.fileName,
            status: "error",
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      return {
        total: input.files.length,
        successful: results.filter((r) => r.status === "success").length,
        duplicates: results.filter((r) => r.status === "duplicate").length,
        skipped: results.filter((r) => r.status === "skipped").length,
        errors: results.filter((r) => r.status === "error").length,
        results,
      };
    }),

  /**
   * Listar XMLs processados
   */
  listXmls: protectedProcedure
    .input(
      z.object({
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNfeXmlsForUser(ctx.user.id, input.limit, input.offset);
    }),

  /**
   * Obter itens por período com filtros
   */
  getItemsByDateRange: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        marketplace: z.string().optional(),
        canonicalSku: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNfeItemsByDateRange(
        ctx.user.id,
        input.startDate,
        input.endDate,
        {
          marketplace: input.marketplace,
          canonicalSku: input.canonicalSku,
        }
      );
    }),

  /**
   * Obter agregações diárias
   */
  getDailyAggregations: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        marketplace: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getDailyAggregations(
        ctx.user.id,
        input.startDate,
        input.endDate,
        input.marketplace
      );
    }),

  /**
   * Obter estatísticas do dashboard
   */
  getDashboardStats: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        marketplace: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const [totalRevenue, revenueByMarketplace, revenueByUf, dailyRevenue, topProducts] =
        await Promise.all([
          db.getTotalRevenueMapped(ctx.user.id, input.startDate, input.endDate, input.marketplace),
          db.getRevenueByMarketplaceMapped(ctx.user.id, input.startDate, input.endDate),
          db.getRevenueByUfMapped(ctx.user.id, input.startDate, input.endDate, input.marketplace),
          db.getDailyRevenueMapped(ctx.user.id, input.startDate, input.endDate, input.marketplace),
          db.getProductsByVolumeMapped(ctx.user.id, input.startDate, input.endDate, 10, input.marketplace),
        ]);

      return {
        totalRevenue,
        revenueByMarketplace: revenueByMarketplace.map((item: any) => ({
          marketplace: item.marketplace || "OUTROS",
          total: item.totalRevenue ? parseFloat(item.totalRevenue.toString()) : 0,
          itemCount: item.totalQuantity || 0,
        })),
        revenueByUf: revenueByUf.map((item: any) => ({
          uf: item.uf,
          total: item.total ? parseFloat(item.total.toString()) : 0,
        })),
        dailyRevenue: dailyRevenue.map((item: any) => ({
          date: item.date,
          total: item.total ? parseFloat(item.total.toString()) : 0,
          itemCount: item.itemCount || 0,
        })),
        topProducts: topProducts.map((item: any) => ({
          canonicalSku: item.canonicalSku,
          productName: item.productName,
          totalQuantity: item.totalQuantity || 0,
          totalRevenue: item.totalRevenue ? parseFloat(item.totalRevenue.toString()) : 0,
          avgUnitPrice: item.avgUnitPrice ? parseFloat(item.avgUnitPrice.toString()) : 0,
        })),
      };
    }),

  /**
   * Obter produtos por volume (curva ABC)
   */
  getProductsByVolume: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        limit: z.number().optional().default(50),
      })
    )
    .query(async ({ input, ctx }) => {
      const products = await db.getProductsByVolume(
        ctx.user.id,
        input.startDate,
        input.endDate,
        input.limit
      );

      return products.map((item: any) => ({
        canonicalSku: item.canonicalSku,
        productName: item.productName,
        totalQuantity: item.totalQuantity || 0,
        totalRevenue: item.totalRevenue ? parseFloat(item.totalRevenue.toString()) : 0,
        avgUnitPrice: item.avgUnitPrice ? parseFloat(item.avgUnitPrice.toString()) : 0,
      }));
    }),

  /**
   * Obter produtos por volume com mapeamento de SKU (para Curva ABC)
   */
  getProductsByVolumeMapped: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        limit: z.number().optional().default(50),
        marketplace: z.string().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      const products = await db.getProductsByVolumeMapped(
        ctx.user.id,
        input.startDate,
        input.endDate,
        input.limit,
        input.marketplace
      );

      return products.map((item: any) => ({
        canonicalSku: item.canonicalSku,
        productName: item.productName,
        totalQuantity: item.totalQuantity || 0,
        totalRevenue: item.totalRevenue ? parseFloat(item.totalRevenue.toString()) : 0,
        avgUnitPrice: item.avgUnitPrice ? parseFloat(item.avgUnitPrice.toString()) : 0,
      }));
    }),

  getSkuMappings: protectedProcedure.query(async ({ ctx }) => {
    return db.getSkuMappingsForUser(ctx.user.id);
  }),

  createSkuMapping: protectedProcedure
    .input(
      z.object({
        canonicalSku: z.string(),
        rawSku: z.string(),
        multiplier: z.number().default(1),
        productName: z.string().optional(),
        marketplace: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createSkuMapping(ctx.user.id, {
        canonicalSku: input.canonicalSku,
        rawSku: input.rawSku,
        multiplier: input.multiplier.toString(),
        productName: input.productName,
        marketplace: input.marketplace,
      });
    }),

  updateSkuMapping: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        canonicalSku: z.string(),
        rawSku: z.string(),
        multiplier: z.number().default(1),
        productName: z.string().optional(),
        marketplace: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.updateSkuMapping(input.id, ctx.user.id, {
        canonicalSku: input.canonicalSku,
        rawSku: input.rawSku,
        multiplier: input.multiplier.toString(),
        productName: input.productName,
        marketplace: input.marketplace,
      });
    }),

  deleteSkuMapping: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return db.deleteSkuMapping(input.id, ctx.user.id);
    }),

  // ============ Product Costs ============

  getProductCosts: protectedProcedure.query(async ({ ctx }) => {
    return db.getProductCostsForUser(ctx.user.id);
  }),

  createProductCost: protectedProcedure
    .input(
      z.object({
        canonicalSku: z.string(),
        unitCost: z.number(),
        productName: z.string().optional(),
        effectiveDate: z.date(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createProductCost(ctx.user.id, {
        canonicalSku: input.canonicalSku,
        unitCost: input.unitCost.toString(),
        productName: input.productName,
        effectiveDate: input.effectiveDate,
        notes: input.notes,
      });
    }),

  updateProductCost: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        canonicalSku: z.string(),
        unitCost: z.number(),
        productName: z.string().optional(),
        effectiveDate: z.date(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.updateProductCost(input.id, ctx.user.id, {
        canonicalSku: input.canonicalSku,
        unitCost: input.unitCost.toString(),
        productName: input.productName,
        effectiveDate: input.effectiveDate,
        notes: input.notes,
      });
    }),

  deleteProductCost: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return db.deleteProductCost(input.id, ctx.user.id);
    }),
  // ============ Billing CNPJs ============
  getBillingCnpjs: protectedProcedure.query(async ({ ctx }) => {
    return db.getBillingCnpjs(ctx.user.id);
  }),
  createBillingCnpj: protectedProcedure
    .input(
      z.object({
        cnpj: z.string(),
        alias: z.string(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createBillingCnpj(ctx.user.id, input as any);
    }),
  updateBillingCnpj: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        cnpj: z.string(),
        alias: z.string(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      return db.updateBillingCnpj(ctx.user.id, id, data as any);
    }),
  deleteBillingCnpj: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return db.deleteBillingCnpj(ctx.user.id, input.id);
    }),
  // ============ XML Statistics ============
  getXmlCountByPeriod: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input, ctx }) => {
      const count = await db.countNfeXmlsByPeriod(
        ctx.user.id,
        input.startDate,
        input.endDate
      );
      return { count };
    }),

  // ============ XML Management ============

  /**
   * Listar XMLs com filtros avançados
   */
  listXmlsWithFilters: protectedProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
        marketplace: z.array(z.string()).optional(),
        cnpjs: z.array(z.string()).optional(),
        status: z.string().optional(),
        isDuplicate: z.boolean().optional(),
        limit: z.number().default(50),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getNfeXmlsWithFilters(
        ctx.user.id,
        {
          startDate: input.startDate,
          endDate: input.endDate,
          marketplace: input.marketplace,
          cnpjs: input.cnpjs,
          status: input.status,
          isDuplicate: input.isDuplicate,
        },
        input.limit,
        input.offset
      );
    }),

  /**
   * Listar duplicatas
   */
  listDuplicates: protectedProcedure.query(async ({ ctx }) => {
    return db.getDuplicates(ctx.user.id);
  }),

  /**
   * Deletar XML
   */
  deleteXml: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      try {
        const deleted = await db.deleteNfeXml(ctx.user.id, input.id);
        return {
          success: true,
          message: `XML ${deleted.fileName} deletado com sucesso`,
          deletedXml: deleted,
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Erro ao deletar XML",
        });
      }
    }),

  /**
   * Deletar múltiplos XMLs
   */
  deleteMultipleXmls: protectedProcedure
    .input(z.object({ ids: z.array(z.number()) }))
    .mutation(async ({ input, ctx }) => {
      const results = [];
      let successCount = 0;
      let errorCount = 0;

      for (const id of input.ids) {
        try {
          await db.deleteNfeXml(ctx.user.id, id);
          successCount++;
        } catch (error) {
          errorCount++;
          results.push({
            id,
            error: error instanceof Error ? error.message : "Erro desconhecido",
          });
        }
      }

      return {
        success: errorCount === 0,
        successCount,
        errorCount,
        errors: results,
      };
    }),

  /**
   * Marcar como duplicado
   */
  markAsDuplicate: protectedProcedure
    .input(
      z.object({
        duplicateXmlId: z.number(),
        originalXmlId: z.number(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      try {
        await db.markAsDuplicate(
          ctx.user.id,
          input.duplicateXmlId,
          input.originalXmlId
        );
        return {
          success: true,
          message: "XML marcado como duplicado",
        };
      } catch (error) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: error instanceof Error ? error.message : "Erro ao marcar como duplicado",
        });
      }
    }),

  /**
   * Executar limpeza e otimizacao de XMLs
   */
  runCleanup: protectedProcedure.mutation(async ({ ctx }) => {
    try {
      const { runFullCleanup } = await import("../xml-cleanup");
      const report = await runFullCleanup(ctx.user.id);
      return {
        success: true,
        report,
      };
    } catch (error) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: error instanceof Error ? error.message : "Erro ao executar limpeza",
      });
    }
  }),

  // ============ Reports ============
  getRevenueByPeriodAndCnpj: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
        cnpjs: z.array(z.string()).optional(),
        marketplaces: z.array(z.string()).optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getRevenueByPeriodAndCnpj(
        ctx.user.id,
        input.startDate,
        input.endDate,
        input.cnpjs,
        input.marketplaces
      );
    }),

  /**
   * Obter CNPJs únicos no período
   */
  getUniqueCnpjsByPeriod: protectedProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getUniqueCnpjsByPeriod(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Obter Marketplaces únicos no período
   */
  getUniqueMarketplacesByPeriod: protectedProcedure
    .input(
      z.object({
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getUniqueMarketplacesByPeriod(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Deletar XMLs com UF incorreta (XX)
   */
  deleteXmlsWithInvalidUf: protectedProcedure
    .mutation(async ({ ctx }) => {
      const db_instance = await getDb();
      if (!db_instance) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

      // Encontrar XMLs com UF = 'XX'
      const invalidXmls = await db_instance
        .select({ id: nfeXmls.id })
        .from(nfeXmls)
        .where(and(eq(nfeXmls.userId, ctx.user.id), eq(nfeXmls.destinyUf, "XX")));

      if (invalidXmls.length === 0) {
        return { success: true, deletedCount: 0, message: "Nenhum XML com UF inválida encontrado" };
      }

      // Deletar XMLs inválidos
      const ids = invalidXmls.map((xml) => xml.id);
      for (const id of ids) {
        await db.deleteNfeXml(ctx.user.id, id);
      }

      return { success: true, deletedCount: ids.length, message: `${ids.length} XML(s) com UF inválida deletado(s)` };
    }),
});

// Endpoints de Frete (adicionados separadamente)
export const shippingRouter = router({
  /**
   * Criar custo de frete
   */
  createShippingCost: protectedProcedure
    .input(
      z.object({
        nfeXmlId: z.number(),
        marketplace: z.string().optional(),
        destinationUf: z.string().optional(),
        shippingCost: z.string(),
        trackingNumber: z.string().optional(),
        carrier: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      return db.createShippingCost(ctx.user.id, input);
    }),

  /**
   * Obter fretes por período
   */
  getShippingCosts: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getShippingCostsByPeriod(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Obter total de fretes
   */
  getTotalShippingCost: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getTotalShippingCost(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Obter fretes por marketplace
   */
  getShippingCostByMarketplace: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getShippingCostByMarketplace(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Obter fretes por UF
   */
  getShippingCostByUf: protectedProcedure
    .input(
      z.object({
        startDate: z.date(),
        endDate: z.date(),
      })
    )
    .query(async ({ input, ctx }) => {
      return db.getShippingCostByUf(ctx.user.id, input.startDate, input.endDate);
    }),

  /**
   * Atualizar custo de frete
   */
  updateShippingCost: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        shippingCost: z.string().optional(),
        trackingNumber: z.string().optional(),
        carrier: z.string().optional(),
        status: z.enum(["pending", "shipped", "delivered", "returned", "cancelled"]).optional(),
        notes: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...data } = input;
      return db.updateShippingCost(ctx.user.id, id, data);
    }),

  /**
   * Deletar custo de frete
   */
  deleteShippingCost: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input, ctx }) => {
      return db.deleteShippingCost(ctx.user.id, input.id);
    }),
});
