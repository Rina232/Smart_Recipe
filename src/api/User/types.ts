import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { ChatStatusSchema } from '@/types/chat';
import { RoleSchema } from '@/types/user';

export const LoginRequestSchema = z.object({
    login: z.string().min(1, 'Введите логин'),
    password: z.string().min(1, 'Введите пароль'),
})
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const RegisterRequestSchema = z.object({
    name: z.string(),
    login: z.string(),
    password: z.string(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LogoutRequestSchema = z.object({}).strict();
export type LogoutRequest = z.infer<typeof LogoutRequestSchema>;

export const UserDetailsRequestSchema = z.object({
    userId: z.number(),
});
export type UserDetailsRequest = z.infer<typeof UserDetailsRequestSchema>;

export const UserChatsRequestSchema = z.object({
    userId: z.number(),
    lastChatId: z.number(),
});
export type UserChatsRequest = z.infer<typeof UserChatsRequestSchema>;


export const LoginResponseSchema = z.object({
    name: z.string(),
    role: RoleSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export const RegisterResponseSchema = z.object({
    name: z.string(),
    role: RoleSchema,
});
export type RegisterResponse = z.infer<typeof RegisterResponseSchema>;

export const LogoutResponseSchema = z.object({}).strict();
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;

export const UserDetailsResponseSchema = z.object({
    userId: z.number(),
    name: z.string(),
    role: RoleSchema,
    joinDate: IsoDateSchema,
    lastActivity: IsoDateSchema,
    chatsTotal: z.number(),
    activeChats: z.number(),
    messagesTotal: z.number(),
    messagesWeekly: z.number(),
    lastActivityRecords: z.array(z.string()),
});
export type UserDetailsResponse = z.infer<typeof UserDetailsResponseSchema>;

export const UserChatsResponseSchema = z.object({
    chats: z.array(
        z.object({
            chatId: z.number(),
            name: z.string(),
            createdAt: IsoDateSchema,
            lastActivity: IsoDateSchema,
            messages: z.number(),
            status: ChatStatusSchema,
        }),
    ),
    recordsTotal: z.number(),
});
export type UserChatsResponse = z.infer<typeof UserChatsResponseSchema>;
