import { z } from "zod";

export const productSearchSchema = z
  .object({
    category: z.string().trim().min(1).optional(),

    brand: z.string().trim().min(1).optional(),

    keyword: z.string().trim().min(1).optional(),

    minBudget: z.number().nonnegative().optional(),

    maxBudget: z.number().nonnegative().optional(),

    inStock: z.boolean().optional(),

    limit: z.number().int().min(1).max(10).default(5),
  })
  .strict()
  .refine(
    (data) => {
      if (
        data.minBudget !== undefined &&
        data.maxBudget !== undefined
      ) {
        return data.minBudget <= data.maxBudget;
      }

      return true;
    },
    {
      message: "Minimum budget cannot exceed maximum budget",
      path: ["minBudget"],
    },
  );

export type ProductSearchArgs = z.infer<typeof productSearchSchema>;