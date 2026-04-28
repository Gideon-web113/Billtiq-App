import { z } from "zod";
import { COOKIE_NAME } from "../shared/const.js";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import * as db from "./db";

const billCategoryEnum = z.enum(["rent", "utilities", "subscription", "other"]);
const recurrenceTypeEnum = z.enum(["one-time", "weekly", "monthly", "yearly"]);
const subscriptionPlanEnum = z.enum(["free", "premium"]);

const billInputSchema = z.object({
  name: z.string().min(1).max(255),
  amount: z.string(),
  dueDate: z.string(),
  category: billCategoryEnum,
  isRecurring: z.boolean(),
  recurrenceType: recurrenceTypeEnum,
  isPaid: z.boolean().optional().default(false),
  reminderSettings: z.array(z.string()).optional(),
  notificationIds: z.array(z.string()).optional(),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  bills: router({
    list: protectedProcedure.query(({ ctx }) => {
      return db.getUserBills(ctx.user.id);
    }),

    get: protectedProcedure
      .input(z.object({ id: z.number() }))
      .query(({ ctx, input }) => {
        return db.getBillById(input.id, ctx.user.id);
      }),

    create: protectedProcedure
      .input(billInputSchema)
      .mutation(async ({ ctx, input }) => {
        const billId = await db.createBill({
          userId: ctx.user.id,
          name: input.name,
          amount: input.amount,
          dueDate: input.dueDate,
          category: input.category,
          isRecurring: input.isRecurring,
          recurrenceType: input.recurrenceType,
          isPaid: input.isPaid ?? false,
          reminderSettings: input.reminderSettings ?? [],
          notificationIds: input.notificationIds ?? [],
        });
        return { id: billId };
      }),

    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        name: z.string().min(1).max(255).optional(),
        amount: z.string().optional(),
        dueDate: z.string().optional(),
        category: billCategoryEnum.optional(),
        isRecurring: z.boolean().optional(),
        recurrenceType: recurrenceTypeEnum.optional(),
        isPaid: z.boolean().optional(),
        reminderSettings: z.array(z.string()).optional(),
        notificationIds: z.array(z.string()).optional(),
      }))
      .mutation(({ ctx, input }) => {
        const { id, ...data } = input;
        return db.updateBill(id, ctx.user.id, data);
      }),

    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => {
        return db.deleteBill(input.id, ctx.user.id);
      }),

    count: protectedProcedure.query(({ ctx }) => {
      return db.countUserActiveBills(ctx.user.id);
    }),
  }),

  settings: router({
    get: protectedProcedure.query(({ ctx }) => {
      return db.getUserSettings(ctx.user.id);
    }),

    update: protectedProcedure
      .input(z.object({
        currency: z.string().optional(),
        subscriptionPlan: subscriptionPlanEnum.optional(),
        notificationsEnabled: z.boolean().optional(),
        reminderPreferences: z.array(z.string()).optional(),
      }))
      .mutation(({ ctx, input }) => {
        return db.upsertUserSettings(ctx.user.id, input);
      }),
  }),
});

export type AppRouter = typeof appRouter;
