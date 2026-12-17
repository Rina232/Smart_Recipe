import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { ChatStatusSchema } from '@/types/chat';
import { RoleSchema } from '@/types/user';

/** Запрос на вход в систему
 * POST /login
 */
export const LoginRequestSchema = z.object({
    /** Уникальный логин пользователя */
    login: z.string().min(1, 'Введите логин'),
    /** Пароль в открытом виде (передается по HTTPS) */
    password: z.string().min(1, 'Введите пароль'),
})
/** Тип запроса на вход в систему
 * POST /login
 */
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

const SINGLE_TYPE_ONLY = /^(?:[a-z]+|[A-Z]+|[0-9]+|[`~!@#$%^&*()_\-+={}[\];:'"<>,.?/]+)$/;
/** Запрос на регистрацию нового аккаунта
 * POST /register
 */
export const RegisterRequestSchema = z.object({
    /** Отображаемое имя, которое будет видно в профиле и чате */
    name: z
        .string()
        .min(3, 'Имя должно содержать от 3 до 30 символов')
        .max(30, 'Имя должно содержать от 3 до 30 символов')
        .regex(/^[\p{L}\s\-']+$/u, 'Имя должно содержать только буквы, пробел, дефис или апостроф'),
    /** Уникальный логин для входа */
    login: z
        .string()
        .min(3, 'Логин должен содержать от 3 до 30 символов')
        .max(30, 'Имя должен содержать от 3 до 30 символов')
        .regex(/^[a-zA-Z0-9\-_]+$/, 'Логин должен содержать только латинские буквы, цифры, дефис или подчёркивание'),
    /** Пароль для нового аккаунта */
    password: z
        .string()
        .min(6, 'Пароль должен содержать от 6 до 30 символов')
        .max(30, 'Пароль должен содержать от 6 до 30 символов')
        .regex(/^[a-zA-Z0-9`~!@#$%^&*()_\-+={}[\];:'"<>,.?/]+$/, 'Пароль должен содержать только латинские буквы, цифры или спецсимволы')
        .refine((val) => !SINGLE_TYPE_ONLY.test(val), {
            message: 'Используйте хотя бы два типа символов (буквы, цифры, спецсимволы)',
        }),
});
/** Тип запроса на регистрацию нового аккаунта
 * POST /register
 */
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

/** Запрос на выход из аккаунта (идентификатор сессии берется из user_cookie в заголовках)
 * POST /logout
 */
export const LogoutRequestSchema = z.object({}).strict();
/** Тип запроса на выход из аккаунта
 * POST /logout
 */
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

/** Запрос детальной информации и статистики по конкретному пользователю
 * POST /get-user-details
 */
export const UserDetailsRequestSchema = z.object({
    /** Идентификатор целевого пользователя */
    userId: z.number(),
});
/** Тип запроса детальной информации и статистики по конкретному пользователю
 * POST /get-user-details
 */
export type UserDetailsRequest = z.infer<typeof UserDetailsRequestSchema>;

/** Запрос списка чатов конкретного пользователя с курсорной пагинацией (для админ-панели)
 * POST /get-user-chat-list
 */
export const UserChatsRequestSchema = z.object({
    /** Идентификатор пользователя, чьи чаты запрашиваются */
    userId: z.number(),
    /** Курсор пагинации: ID последнего загруженного чата (0 для первой страницы) */
    lastChatId: z.number(),
});
/** Тип запроса списка чатов конкретного пользователя с курсорной пагинацией
 * POST /get-user-chat-list
 */
export type UserChatsRequest = z.infer<typeof UserChatsRequestSchema>;


/** Ответ при успешном входе в систему (сессия устанавливается через user_cookie в заголовках) */
export const LoginResponseSchema = z.object({
    /** Отображаемое имя пользователя в интерфейсе */
    name: z.string(),
    /** Роль пользователя для разграничения прав доступа */
    role: RoleSchema,
});
/** Тип ответа при успешном входе в систему */
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

/** Ответ при успешной регистрации (сессия устанавливается через user_cookie в заголовках) */
export const RegisterResponseSchema = z.object({
    /** Отображаемое имя пользователя */
    name: z.string(),
    /** Присвоенная роль (обычно 'user') */
    role: RoleSchema,
});
/** Тип ответа при успешной регистрации */
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;

/** Ответ при успешном выходе из аккаунта */
export const LogoutResponseSchema = z.object({}).strict();
/** Тип ответа при успешном выходе из аккаунта */
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

/** Детальная карточка пользователя для профиля и админ-панели */
export const UserDetailsResponseSchema = z.object({
    /** Уникальный идентификатор пользователя */
    userId: z.number(),
    /** Отображаемое имя (никнейм) пользователя */
    name: z.string(),
    /** Текущая роль пользователя */
    role: RoleSchema,
    /** Дата и время регистрации (ISO-строка) */
    joinDate: IsoDateSchema,
    /** Дата и время последней активности (ISO-строка) */
    lastActivity: IsoDateSchema,
    /** Общее количество созданных пользователем чатов за все время */
    chatsTotal: z.number(),
    /** Количество активных (неудаленных) чатов */
    activeChats: z.number(),
    /** Общее количество отправленных сообщений за все время */
    messagesTotal: z.number(),
    /** Количество сообщений за последние 7 дней */
    messagesWeekly: z.number(),
    /** Лог последних действий пользователя для ленты активности */
    lastActivityRecords: z.array(z.string()),
});
/** Тип детальной карточки пользователя */
export type UserDetailsResponse = z.infer<typeof UserDetailsResponseSchema>;

/** Ответ со списком чатов пользователя и их метриками для таблицы в админ-панели */
export const UserChatsResponseSchema = z.object({
    /** Массив чатов пользователя */
    chats: z.array(
        z.object({
            /** Уникальный идентификатор чата */
            chatId: z.number(),
            /** Название чата */
            name: z.string(),
            /** Дата и время создания чата (ISO-строка) */
            createdAt: IsoDateSchema,
            /** Дата и время последнего сообщения в чате (ISO-строка) */
            lastActivity: IsoDateSchema,
            /** Общее количество сообщений в этом чате */
            messages: z.number(),
            /** Текущий статус чата ('active' или 'deleted') */
            status: ChatStatusSchema,
        }),
    ),
    /** Общее количество чатов пользователя в базе (для расчета пагинации) */
    recordsTotal: z.number(),
});
/** Тип ответа со списком чатов пользователя и их метриками */
export type UserChatsResponse = z.infer<typeof UserChatsResponseSchema>;

/** Ответ при проверке текущей сессии по cookie
 * POST /me
 */
export const MeResponseSchema = z.object({
    /** Отображаемое имя пользователя */
    name: z.string(),
    /** Роль пользователя для разграничения прав доступа */
    role: RoleSchema,
});
/** Тип ответа при проверке текущей сессии */
export type MeResponse = z.infer<typeof MeResponseSchema>;
