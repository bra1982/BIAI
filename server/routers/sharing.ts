import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { getDb } from "../db";
import { dataSharing, users } from "../../drizzle/schema";
import { eq, and } from "drizzle-orm";
import { TRPCError } from "@trpc/server";

export const sharingRouter = router({
  // Listar compartilhamentos do usuário
  listSharedWith: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    const shared = await db
      .select({
        id: dataSharing.id,
        sharedWithEmail: dataSharing.sharedWithEmail,
        permission: dataSharing.permission,
        createdAt: dataSharing.createdAt,
      })
      .from(dataSharing)
      .where(eq(dataSharing.ownerId, ctx.user.id));

    return shared;
  }),

  // Listar dados compartilhados com o usuário
  listSharedByOthers: protectedProcedure.query(async ({ ctx }) => {
    const db = await getDb();
    if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    const shared = await db
      .select({
        id: dataSharing.id,
        ownerEmail: users.email,
        ownerName: users.name,
        permission: dataSharing.permission,
        createdAt: dataSharing.createdAt,
      })
      .from(dataSharing)
      .innerJoin(users, eq(dataSharing.ownerId, users.id))
      .where(eq(dataSharing.sharedWithEmail, ctx.user.email || ""));

    return shared;
  }),

  // Compartilhar dados com outro usuário
  shareWith: protectedProcedure
    .input(
      z.object({
        email: z.string().email("Email inválido"),
        permission: z.enum(["view", "edit", "admin"]).default("view"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      // Verificar se o usuário a compartilhar existe
      const targetUser = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, input.email))
        .limit(1);

      // Verificar se já existe compartilhamento
      const existing = await db
        .select({ id: dataSharing.id })
        .from(dataSharing)
        .where(
          and(
            eq(dataSharing.ownerId, ctx.user.id),
            eq(dataSharing.sharedWithEmail, input.email)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Dados já foram compartilhados com este usuário",
        });
      }

      await db.insert(dataSharing).values({
        ownerId: ctx.user.id,
        sharedWithEmail: input.email,
        sharedWithUserId: targetUser.length > 0 ? targetUser[0].id : null,
        permission: input.permission,
      });

      return { success: true };
    }),

  // Revogar compartilhamento
  revoke: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const sharing = await db
        .select({ id: dataSharing.id })
        .from(dataSharing)
        .where(
          and(
            eq(dataSharing.id, input.id),
            eq(dataSharing.ownerId, ctx.user.id)
          )
        )
        .limit(1);

      if (sharing.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Compartilhamento não encontrado",
        });
      }

      await db.delete(dataSharing).where(eq(dataSharing.id, input.id));

      return { success: true };
    }),

  // Atualizar permissão
  updatePermission: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        permission: z.enum(["view", "edit", "admin"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = await getDb();
      if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
      const sharing = await db
        .select({ id: dataSharing.id })
        .from(dataSharing)
        .where(
          and(
            eq(dataSharing.id, input.id),
            eq(dataSharing.ownerId, ctx.user.id)
          )
        )
        .limit(1);

      if (sharing.length === 0) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Compartilhamento não encontrado",
        });
      }

      await db
        .update(dataSharing)
        .set({ permission: input.permission })
        .where(eq(dataSharing.id, input.id));

      return { success: true };
    }),
});
