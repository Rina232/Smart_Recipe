import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { GlobalStatResponseSchema } from '@/types/stats';
import { FilterOrderSchema } from '@/types/stats';

/** Запрос общей метрики зарегистрированных пользователей
 * POST /get-global-user-stats
 */
export const UsersGlobalRequestSchema = z.object({}).strict();
/** Тип запроса общей метрики зарегистрированных пользователей
 * POST /get-global-user-stats
 */
export type UsersGlobalRequest = z.infer<typeof UsersGlobalRequestSchema>;

/** Запрос агрегированной статистики активности за выбранный период
 * POST /get-timed-global-stats
 */
export const GlobalStatsRequestSchema = z.object({
    /** Период выборки статистики в днях (например, 1, 3, 7, 30) */
    timeSpan: z.number(),
});
/** Тип запроса агрегированной статистики активности за выбранный период
 * POST /get-timed-global-stats
 */
export type GlobalStatsRequest = z.infer<typeof GlobalStatsRequestSchema>;

/** Запрос сводной статистики пользователей с фильтрацией, сортировкой и поиском (админ-панель)
 * POST /get-timed-user-stats
 */
export const UserStatsRequestSchema = z.object({
    /** Период выборки статистики в днях (например, 1, 3, 7, 30) */
    timeSpan: z.number(),
    /** Настройки сортировки по колонкам таблицы */
    filters: z.object({
        /** Сортировка по имени пользователя */
        name: FilterOrderSchema,
        /** Сортировка по общему числу чатов */
        chatsTotal: FilterOrderSchema,
        /** Сортировка по числу активных чатов */
        activeChats: FilterOrderSchema,
        /** Сортировка по общему числу сообщений */
        messagesTotal: FilterOrderSchema,
        /** Сортировка по числу сообщений за выбранный период time_span */
        messagesPeriod: FilterOrderSchema,
        /** Сортировка по времени последней активности */
        lastActivity: FilterOrderSchema,
    }),
    /** Курсор пагинации: ID последнего загруженного пользователя (0 для первой страницы) */
    lastUserId: z.number(),
    /** Поисковая строка для фильтрации по имени пользователя */
    query: z.string(),
});
/** Тип запроса сводной статистики пользователей
 * POST /get-timed-user-stats
 */
export type UserStatsRequest = z.infer<typeof UserStatsRequestSchema>;


/** Ответ с общим числом пользователей и динамикой прироста */
export const UsersGlobalResponseSchema = z.object({
    /** Общее количество зарегистрированных пользователей */
    userCount: z.number(),
    /** Процент прироста пользователей за расчетный период (7 дней) */
    growthPercent: z.number(),
});
/** Тип ответа с общим числом пользователей и динамикой прироста */
export type UsersGlobalResponse = z.infer<typeof UsersGlobalResponseSchema>;

/** Сводка ключевых метрик платформы для карточек в шапке админ-панели */
export const GlobalStatsResponseSchema = z.object({
    /** Статистика активных пользователей */
    activeUserStats: GlobalStatResponseSchema,
    /** Статистика созданных чатов */
    newChatStats: GlobalStatResponseSchema,
    /** Статистика отправленных сообщений */
    newMessageStats: GlobalStatResponseSchema,
});
/** Тип сводки ключевых метрик платформы */
export type GlobalStatsResponse = z.infer<typeof GlobalStatsResponseSchema>;

/** Ответ со списком пользователей и их статистикой для таблицы в админ-панели */
export const UserStatsResponseSchema = z.object({
    /** Массив записей статистики по каждому пользователю */
    records: z.array(
        z.object({
            /** Уникальный идентификатор пользователя */
            userId: z.number(),
            /** Отображаемое имя (никнейм) пользователя */
            name: z.string(),
            /** Общее количество созданных пользователем чатов за все время */
            chatsTotal: z.number(),
            /** Количество активных (неудаленных) чатов */
            activeChats: z.number(),
            /** Общее количество отправленных сообщений за все время */
            messagesTotal: z.number(),
            /** Количество сообщений за выбранный в запросе период time_span */
            messagesPeriod: z.number(),
            /** Дата и время последней активности пользователя (ISO-строка) */
            lastActivity: IsoDateSchema,
        }),
    ),
    /** Общее количество записей, подходящих под условия поиска/фильтрации */
    recordsTotal: z.number(),
});
/** Тип ответа со списком пользователей и их статистикой */
export type UserStatsResponse = z.infer<typeof UserStatsResponseSchema>;
