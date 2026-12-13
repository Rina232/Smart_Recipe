import { z } from 'zod';

export const FilterOrderSchema = z.enum(['asc', 'desc', 'off']);
export type FilterOrder = z.infer<typeof FilterOrderSchema>;

/** Общая метрика: текущее значение + процент прироста за период */
export const StatResponseSchema = z.object({
    count: z.number(),
    growth: z.number(),
});
export type StatResponse = z.infer<typeof StatResponseSchema>;
