import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { StatResponseSchema, FilterOrderSchema } from '@/types/stats';

/* ─────────────── Requests ─────────────── */

/** Запрос общей метрики зарегистрированных пользователей (без таймфрейма)
 * POST /get-global-user-stats
 */
export const UsersGlobalRequestSchema = z.object({}).strict();
export type UsersGlobalRequest = z.infer<typeof UsersGlobalRequestSchema>;

/** Запрос агрегированной статистики активности за выбранный период
 * POST /get-timed-global-stats
 */
export const GlobalStatsRequestSchema = z.object({
    /** Период выборки статистики в днях (например, 1, 3, 7, 30) */
    timeSpan: z.number(),
});
export type GlobalStatsRequest = z.infer<typeof GlobalStatsRequestSchema>;

/** Запрос сводной статистики пользователей (таблица админ-панели) */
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

/* ─────────────── Responses ─────────────── */

/**
 * Единый ответ для обоих «глобальных» эндпоинтов.
 * `UsersGlobal` возвращает его без таймфрейма (значения за всё время),
 * `GlobalStats` — с периодом `timeSpan` из запроса.
 */
export const GlobalStatsResponseSchema = z.object({
    activeUserStats: StatResponseSchema,
    /** Статистика созданных чатов */
    newChatStats: StatResponseSchema,
    /** Статистика отправленных сообщений */
    newMessageStats: StatResponseSchema,
});
export type GlobalStatsResponse = z.infer<typeof GlobalStatsResponseSchema>;

/** Ответ со списком пользователей и их статистикой для таблицы админ-панели */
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
