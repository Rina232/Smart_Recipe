import { z } from 'zod';

import { ChatHistoryMessageSchema } from '@/types/chat';
import { LLMMessageResponseSchema } from '@/types/chat';

export const ChatCreateRequestSchema = z.object({
    message: z.string(),
});
export type ChatCreateRequest = z.infer<typeof ChatCreateRequestSchema>;

export const ChatListRequestSchema = z.object({}).strict();
export type ChatListRequest = z.infer<typeof ChatListRequestSchema>;

export const ChatRenameRequestSchema = z.object({
    chatId: z.number(),
    name: z.string(),
});
export type ChatRenameRequest = z.infer<typeof ChatRenameRequestSchema>;

export const ChatDeleteRequestSchema = z.object({
    chatId: z.number(),
});
export type ChatDeleteRequest = z.infer<typeof ChatDeleteRequestSchema>;

export const ChatDetailsRequestSchema = z.object({
    chatId: z.number(),
});
export type ChatDetailsRequest = z.infer<typeof ChatDetailsRequestSchema>;

export const ChatMessageRequestSchema = z.object({
    chatId: z.number(),
    content: z.string(),
});
export type ChatMessageRequest = z.infer<typeof ChatMessageRequestSchema>;

export const ChatFollowUpRequestSchema = z.object({
    chatId: z.number(),
    optionId: z.number(),
});
export type ChatFollowUpRequest = z.infer<typeof ChatFollowUpRequestSchema>;

export const GuestMessageRequestSchema = z.object({
    content: z.string(),
    history: z.array(ChatHistoryMessageSchema).optional(),
});
export type GuestMessageRequest = z.infer<typeof GuestMessageRequestSchema>;

export const GuestFollowUpRequestSchema = ChatFollowUpRequestSchema.omit({
    chatId: true,
});
export type GuestFollowUpRequest = z.infer<typeof GuestFollowUpRequestSchema>;


export const ChatCreateResponseSchema = z.object({
    chatId: z.number(),
    name: z.string(),
});
export type ChatCreateResponse = z.infer<typeof ChatCreateResponseSchema>;

export const ChatListResponseSchema = z.object({
    chats: z.array(
        z.object({
            chatId: z.number(),
            name: z.string(),
        }),
    ),
});
export type ChatListResponse = z.infer<typeof ChatListResponseSchema>;

export const ChatRenameResponseSchema = z.object({
    chatId: z.number(),
    name: z.string(),
});
export type ChatRenameResponse = z.infer<typeof ChatRenameResponseSchema>;

export const ChatDeleteResponseSchema = z.object({
    chatId: z.number(),
    name: z.string(),
});
export type ChatDeleteResponse = z.infer<typeof ChatDeleteResponseSchema>;

export const ChatDetailResponseSchema = z.object({
    chatId: z.number(),
    name: z.string(),
    messages: z.array(ChatHistoryMessageSchema),
});
export type ChatDetailResponse = z.infer<typeof ChatDetailResponseSchema>;

export const ChatMessageResponseSchema = z.object({
    message: LLMMessageResponseSchema,
});
export type ChatMessageResponse = z.infer<typeof ChatMessageResponseSchema>;

export const ChatFollowUpResponseSchema = z.object({
    message: LLMMessageResponseSchema,
});
export type ChatFollowUpResponse = z.infer<typeof ChatFollowUpResponseSchema>;

export const GuestMessageResponseSchema = ChatMessageResponseSchema;
export type GuestMessageResponse = z.infer<typeof GuestMessageResponseSchema>;

export const GuestFollowUpResponseSchema = ChatFollowUpResponseSchema;
export type GuestFollowUpResponse = z.infer<typeof GuestFollowUpResponseSchema>;
