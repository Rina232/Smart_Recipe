import { z } from 'zod';

import { ChatHistoryMessageSchema } from '@/types/chat';
import { LLMMessageResponseSchema } from '@/types/chat';

/** Запрос на создание нового чата по первому сообщению пользователя
 * POST /create-chat
 */
export const ChatCreateRequestSchema = z.object({
    /** Текст первого сообщения пользователя (используется сервером для генерации названия чата) */
    message: z.string(),
});
/** Тип запроса на создание нового чата по первому сообщению пользователя
 * POST /create-chat
 */
export type ChatCreateRequest = z.infer<typeof ChatCreateRequestSchema>;

/** Запрос списка чатов текущего пользователя
 * POST /get-chat-list
 */
export const ChatListRequestSchema = z.object({}).strict();
/** Тип запроса списка чатов текущего пользователя
 * POST /get-chat-list
 */
export type ChatListRequest = z.infer<typeof ChatListRequestSchema>;

/** Запрос на переименование чата
 * POST /rename-chat
 */
export const ChatRenameRequestSchema = z.object({
    /** Идентификатор переименовываемого чата */
    chatId: z.number(),
    /** Новое название чата */
    name: z.string(),
});
/** Тип запроса на переименование чата
 * POST /rename-chat
 */
export type ChatRenameRequest = z.infer<typeof ChatRenameRequestSchema>;

/** Запрос на удаление чата (soft delete)
 * POST /delete-chat
 */
export const ChatDeleteRequestSchema = z.object({
    /** Идентификатор удаляемого чата */
    chatId: z.number(),
});
/** Тип запроса на удаление чата (soft delete)
 * POST /delete-chat
 */
export type ChatDeleteRequest = z.infer<typeof ChatDeleteRequestSchema>;

/** Запрос полной истории конкретного чата
 * POST /get-chat-details
 */
export const ChatDetailsRequestSchema = z.object({
    /** Идентификатор запрашиваемого чата */
    chatId: z.number(),
});
/** Тип запроса полной истории конкретного чата
 * POST /get-chat-details
 */
export type ChatDetailsRequest = z.infer<typeof ChatDetailsRequestSchema>;

/** Отправка нового текстового сообщения от пользователя в чат
 * POST /send-message
 */
export const ChatMessageRequestSchema = z.object({
    /** Идентификатор чата, в который отправляется сообщение */
    chatId: z.number(),
    /** Текст запроса пользователя */
    content: z.string(),
});
/** Тип запроса на отправку нового текстового сообщения от пользователя в чат
 * POST /send-message
 */
export type ChatMessageRequest = z.infer<typeof ChatMessageRequestSchema>;

/** Запрос на раскрытие полного рецепта при клике на карточку превью
 * POST /send-follow-up
 */
export const ChatFollowUpRequestSchema = z.object({
    /** Идентификатор текущего чата (нужен серверу, чтобы сохранить ответ в БД) */
    chatId: z.number(),
    /** Конкретный ID рецепта из базы данных */
    optionId: z.number(),
});
/** Тип запроса на раскрытие полного рецепта при клике на карточку превью
 * POST /send-follow-up
 */
export type ChatFollowUpRequest = z.infer<typeof ChatFollowUpRequestSchema>;

/** Отправка нового текстового сообщения от гостя (история хранится на клиенте в localStorage)
 * POST /send-guest-message
 */
export const GuestMessageRequestSchema = z.object({
    /** Текст текущего запроса гостя */
    content: z.string(),
    /**
     * Предыдущие сообщения из localStorage для сохранения контекста диалога в LLM.
     * Можно передавать только последние N сообщений, чтобы не раздувать запрос.
     */
    history: z.array(ChatHistoryMessageSchema).optional(),
});
/** Тип запроса на отправку нового текстового сообщения от гостя
 * POST /send-guest-message
 */
export type GuestMessageRequest = z.infer<typeof GuestMessageRequestSchema>;

/** Запрос гостя на раскрытие полного рецепта (без сохранения в БД)
 * POST /send-guest-follow-up
 */
export const GuestFollowUpRequestSchema = ChatFollowUpRequestSchema.omit({
    chatId: true,
});
/** Тип запроса гостя на раскрытие полного рецепта (без сохранения в БД)
 * POST /send-guest-follow-up
 */
export type GuestFollowUpRequest = z.infer<typeof GuestFollowUpRequestSchema>;


/** Ответ с данными созданного чата для добавления в боковое меню и последующей отправки первого сообщения */
export const ChatCreateResponseSchema = z.object({
    /** Уникальный идентификатор созданного чата */
    chatId: z.number(),
    /** Сгенерированное название нового чата */
    name: z.string(),
});
/** Тип ответа с данными созданного чата */
export type ChatCreateResponse = z.infer<typeof ChatCreateResponseSchema>;

/** Ответ со списком доступных чатов для бокового меню */
export const ChatListResponseSchema = z.object({
    /** Массив кратких карточек чатов пользователя */
    chats: z.array(
        z.object({
            /** Уникальный идентификатор чата */
            chatId: z.number(),
            /** Название чата */
            name: z.string(),
        }),
    ),
});
/** Тип ответа со списком доступных чатов для бокового меню */
export type ChatListResponse = z.infer<typeof ChatListResponseSchema>;

/** Подтверждение переименования чата */
export const ChatRenameResponseSchema = z.object({
    /** Идентификатор обновленного чата */
    chatId: z.number(),
    /** Актуальное название чата */
    name: z.string(),
});
/** Тип подтверждения переименования чата */
export type ChatRenameResponse = z.infer<typeof ChatRenameResponseSchema>;

/** Подтверждение удаления чата */
export const ChatDeleteResponseSchema = z.object({
    /** Идентификатор удаленного чата */
    chatId: z.number(),
    /** Название удаленного чата (для уведомления в UI) */
    name: z.string(),
});
/** Тип подтверждения удаления чата */
export type ChatDeleteResponse = z.infer<typeof ChatDeleteResponseSchema>;

/** Ответ с метаданными чата и полной историей его сообщений */
export const ChatDetailResponseSchema = z.object({
    /** Идентификатор чата */
    chatId: z.number(),
    /** Название чата */
    name: z.string(),
    /** Упорядоченный список всех сообщений в чате */
    messages: z.array(ChatHistoryMessageSchema),
});
/** Тип ответа с метаданными чата и полной историей его сообщений */
export type ChatDetailResponse = z.infer<typeof ChatDetailResponseSchema>;

/** Ответ сервера на новое сообщение пользователя (содержит только ответ LLM) */
export const ChatMessageResponseSchema = z.object({
    /** Сгенерированное ответное сообщение от модели */
    message: LLMMessageResponseSchema,
});
/** Тип ответа сервера на новое сообщение пользователя */
export type ChatMessageResponse = z.infer<typeof ChatMessageResponseSchema>;

/** Ответ сервера с полным рецептом после выбора карточки превью */
export const ChatFollowUpResponseSchema = z.object({
    /** Сгенерированное сообщение от модели (обычно LLMRecipe или LLMFail) */
    message: LLMMessageResponseSchema,
});
/** Тип ответа сервера с полным рецептом после выбора карточки превью */
export type ChatFollowUpResponse = z.infer<typeof ChatFollowUpResponseSchema>;

/** Ответ сервера на сообщение гостя (идентичен обычному ответу) */
export const GuestMessageResponseSchema = ChatMessageResponseSchema;
/** Тип ответа сервера на сообщение гостя */
export type GuestMessageResponse = z.infer<typeof GuestMessageResponseSchema>;

/** Ответ сервера с полным рецептом для гостя */
export const GuestFollowUpResponseSchema = ChatFollowUpResponseSchema;
/** Тип ответа сервера с полным рецептом для гостя */
export type GuestFollowUpResponse = z.infer<typeof GuestFollowUpResponseSchema>;
