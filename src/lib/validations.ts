import { z } from 'zod';
export const profileSchema = z.object({ name: z.string().trim().min(1,'Enter your name.'), diet: z.string(), dislikes: z.string(), servings: z.coerce.number().int().min(1).max(12), minutes: z.coerce.number().min(5).max(180), cuisine: z.string(), budget: z.string().optional(), experience: z.string().optional() });
export const inventorySchema = z.object({ name: z.string().trim().min(1,'Enter an ingredient.'), amount: z.coerce.number().positive('Enter a quantity greater than zero.'), unit: z.string().min(1), category: z.string().min(1) });
export const journalSchema = z.object({ note: z.string().trim().min(1,'Write a short reflection.'), sleep: z.coerce.number().min(0).max(24), activity: z.coerce.number().min(0).max(1440) });
