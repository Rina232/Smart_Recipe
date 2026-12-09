import { z } from 'zod';
import { IsoDateSchema } from '../types';
import { ChatStatusSchema } from '@/types/chat';
import { RoleSchema } from '@/types/user';

export const LoginRequestSchema = z.object({
    login: z.string().min(1, 'Введите логин'),
    password: z.string().min(1, 'Введите пароль'),
})
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

const SINGLE_TYPE_ONLY = /^(?:[a-z]+|[A-Z]+|[0-9]+|[`~!@#$%^&*()_\-+={}[\];:'"<>,.?/]+)$/;
export const RegisterRequestSchema = z.object({
    name: z
        .string()
        .min(3, 'Имя должно содержать от 3 до 30 символов')
        .max(30, 'Имя должно содержать от 3 до 30 символов')
        .regex(/^[\p{L}\s\-']+$/u, 'Имя должно содержать только буквы, пробел, дефис или апостроф'),
    login: z
        .string()
        .min(3, 'Логин должен содержать от 3 до 30 символов')
        .max(30, 'Имя должен содержать от 3 до 30 символов')
        .regex(/^[a-zA-Z0-9\-_]+$/, 'Логин должен содержать только латинские буквы, цифры, дефис или подчёркивание'),
    password: z
        .string()
        .min(6, 'Пароль должен содержать от 6 до 30 символов')
        .max(30, 'Пароль должен содержать от 6 до 30 символов')
        .regex(/^[a-zA-Z0-9`~!@#$%^&*()_\-+={}[\];:'"<>,.?/]+$/, 'Пароль должен содержать только латинские буквы, цифры или спецсимволы')
        .refine((val) => !SINGLE_TYPE_ONLY.test(val), {
            message: 'Используйте хотя бы два типа символов (буквы, цифры, спецсимволы)',
        }),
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
