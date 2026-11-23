import { z } from "zod";
import { toPaise } from "./format";

/** Recording money one organiser passed to another for a trip. */
export const handoverSchema = z
  .object({
    fromId: z.string().trim().min(1, "Pick who paid."),
    toId: z.string().trim().min(1, "Pick who received it."),
    amount: z
      .string()
      .trim()
      .regex(/^\d{1,7}(\.\d{1,2})?$/, "Enter an amount like 2500 or 2500.50.")
      .refine((v) => toPaise(v) > 0, "Enter an amount above zero."),
    method: z.enum(["UPI", "BANK", "CASH", "OTHER"]),
    reference: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((v) => v || null),
    note: z
      .string()
      .trim()
      .max(500)
      .optional()
      .transform((v) => v || null),
    paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the date it was paid."),
  })
  .refine((v) => v.fromId !== v.toId, { path: ["toId"], message: "Pick two different people." });

export type HandoverInput = z.input<typeof handoverSchema>;
