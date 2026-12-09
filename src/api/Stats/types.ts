import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { GlobalStatResponseSchema } from '@/types/stats';
import { FilterOrderSchema } from '@/types/stats';

export const UsersGlobalRequestSchema = z.object({}).strict();
export type UsersGlobalRequest = z.infer<typeof UsersGlobalRequestSchema>;

export const GlobalStatsRequestSchema = z.object({
    timeSpan: z.number(),
});
export type GlobalStatsRequest = z.infer<typeof GlobalStatsRequestSchema>;

export const UserStatsRequestSchema = z.object({
    timeSpan: z.number(),
    filters: z.object({
        name: FilterOrderSchema,
        chatsTotal: FilterOrderSchema,
        activeChats: FilterOrderSchema,
        messagesTotal: FilterOrderSchema,
        messagesPeriod: FilterOrderSchema,
        lastActivity: FilterOrderSchema,
    }),
    lastUserId: z.number(),
    query: z.string(),
});
export type UserStatsRequest = z.infer<typeof UserStatsRequestSchema>;


export const UsersGlobalResponseSchema = z.object({
    userCount: z.number(),
    growthPercent: z.number(),
});
export type UsersGlobalResponse = z.infer<typeof UsersGlobalResponseSchema>;

export const GlobalStatsResponseSchema = z.object({
    activeUserStats: GlobalStatResponseSchema,
    newChatStats: GlobalStatResponseSchema,
    newMessageStats: GlobalStatResponseSchema,
});
export type GlobalStatsResponse = z.infer<typeof GlobalStatsResponseSchema>;

export const UserStatsResponseSchema = z.object({
    records: z.array(
        z.object({
            userId: z.number(),
            name: z.string(),
            chatsTotal: z.number(),
            activeChats: z.number(),
            messagesTotal: z.number(),
            messagesPeriod: z.number(),
            lastActivity: IsoDateSchema,
        }),
    ),
    recordsTotal: z.number(),
});
export type UserStatsResponse = z.infer<typeof UserStatsResponseSchema>;
