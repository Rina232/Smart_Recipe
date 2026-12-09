import { z } from 'zod';

export const FilterOrderSchema = z.enum(['asc', 'desc', 'off']);
export type FilterOrder = z.infer<typeof FilterOrderSchema>;

export const GlobalStatResponseSchema = z.object({
    count: z.number(),
    growth: z.number(),
});
export type GlobalStatResponse = z.infer<typeof GlobalStatResponseSchema>;
