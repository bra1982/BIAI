/**
 * Rotina de limpeza e otimização de XMLs
 * Detecta e marca duplicatas, remove XMLs órfãos, etc.
 */

import * as db from "./db";
import { nfeXmls, nfeItems } from "../drizzle/schema";
import { eq, and, isNull } from "drizzle-orm";

/**
 * Detectar duplicatas por conteúdo (CNPJ + Valor Total + Data)
 */
export async function detectAndMarkDuplicates(userId: number) {
  const database = await db.getDb();
  if (!database) throw new Error("Database not available");

  const xmls = await database
    .select()
    .from(nfeXmls)
    .where(and(eq(nfeXmls.userId, userId), eq(nfeXmls.isDuplicate, false)));

  const seen = new Map<string, number>();
  const duplicates: { duplicateId: number; originalId: number }[] = [];

  for (const xml of xmls) {
    const key = `${xml.emitterCnpj}_${xml.totalValue}_${xml.emissionDate}`;

    if (seen.has(key)) {
      duplicates.push({
        duplicateId: xml.id,
        originalId: seen.get(key)!,
      });
    } else {
      seen.set(key, xml.id);
    }
  }

  // Marcar duplicatas
  for (const { duplicateId, originalId } of duplicates) {
    await db.markAsDuplicate(userId, duplicateId, originalId);
  }

  return duplicates;
}

/**
 * Remover XMLs com status "error" mais antigos que N dias
 */
export async function removeOldErrorXmls(userId: number, daysOld: number = 30) {
  const database = await db.getDb();
  if (!database) throw new Error("Database not available");

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysOld);

  const errorXmls = await database
    .select()
    .from(nfeXmls)
    .where(
      and(
        eq(nfeXmls.userId, userId),
        eq(nfeXmls.status, "error"),
        // Comparar com data de criação
      )
    );

  let deletedCount = 0;

  for (const xml of errorXmls) {
    if (xml.createdAt < cutoffDate) {
      try {
        await db.deleteNfeXml(userId, xml.id);
        deletedCount++;
      } catch (error) {
        console.error(`Failed to delete XML ${xml.id}:`, error);
      }
    }
  }

  return deletedCount;
}

/**
 * Consolidar XMLs duplicados (manter original, deletar cópias)
 */
export async function consolidateDuplicates(userId: number) {
  const duplicates = await db.getDuplicates(userId);

  let consolidatedCount = 0;

  for (const duplicate of duplicates) {
    try {
      // Deletar itens do duplicado
      const database = await db.getDb();
      if (database) {
        await database
          .delete(nfeItems)
          .where(eq(nfeItems.nfeXmlId, duplicate.id));

        // Deletar XML duplicado
        await database.delete(nfeXmls).where(eq(nfeXmls.id, duplicate.id));
        consolidatedCount++;
      }
    } catch (error) {
      console.error(`Failed to consolidate duplicate ${duplicate.id}:`, error);
    }
  }

  return consolidatedCount;
}

/**
 * Validar integridade dos dados
 */
export async function validateDataIntegrity(userId: number) {
  const database = await db.getDb();
  if (!database) throw new Error("Database not available");

  const issues: string[] = [];

  // Verificar XMLs sem itens
  const xmlsWithoutItems = await database
    .select()
    .from(nfeXmls)
    .where(eq(nfeXmls.userId, userId));

  for (const xml of xmlsWithoutItems) {
    const items = await database
      .select()
      .from(nfeItems)
      .where(eq(nfeItems.nfeXmlId, xml.id));

    if (items.length === 0 && xml.status === "processed") {
      issues.push(`XML ${xml.id} (${xml.fileName}) processado mas sem itens`);
    }
  }

  // Verificar itens órfãos
  const allItems = await database.select().from(nfeItems);
  for (const item of allItems) {
    const xml = await database
      .select()
      .from(nfeXmls)
      .where(eq(nfeXmls.id, item.nfeXmlId));

    if (xml.length === 0) {
      issues.push(`Item ${item.id} órfão (XML ${item.nfeXmlId} não existe)`);
    }
  }

  return issues;
}

/**
 * Gerar relatório de limpeza
 */
export interface CleanupReport {
  duplicatesDetected: number;
  duplicatesConsolidated: number;
  oldErrorsRemoved: number;
  integrityIssues: string[];
  timestamp: Date;
  userId: number;
}

export async function runFullCleanup(userId: number): Promise<CleanupReport> {
  console.log(`[XML Cleanup] Starting cleanup for user ${userId}`);

  try {
    // 1. Detectar duplicatas
    const duplicates = await detectAndMarkDuplicates(userId);
    console.log(`[XML Cleanup] Detected ${duplicates.length} duplicates`);

    // 2. Remover XMLs antigos com erro
    const removedOldErrors = await removeOldErrorXmls(userId, 30);
    console.log(`[XML Cleanup] Removed ${removedOldErrors} old error XMLs`);

    // 3. Consolidar duplicatas
    const consolidated = await consolidateDuplicates(userId);
    console.log(`[XML Cleanup] Consolidated ${consolidated} duplicates`);

    // 4. Validar integridade
    const issues = await validateDataIntegrity(userId);
    if (issues.length > 0) {
      console.log(`[XML Cleanup] Found ${issues.length} integrity issues:`);
      issues.forEach((issue) => console.log(`  - ${issue}`));
    }

    const report: CleanupReport = {
      duplicatesDetected: duplicates.length,
      duplicatesConsolidated: consolidated,
      oldErrorsRemoved: removedOldErrors,
      integrityIssues: issues,
      timestamp: new Date(),
      userId,
    };

    console.log(`[XML Cleanup] Cleanup completed for user ${userId}`);
    return report;
  } catch (error) {
    console.error(`[XML Cleanup] Error during cleanup for user ${userId}:`, error);
    throw error;
  }
}
