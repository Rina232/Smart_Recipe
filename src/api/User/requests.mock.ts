import type { ApiResult } from '../types';
<<<<<<< HEAD
import { delay, ok } from '@/utils/mockUtils';
=======
import { delay, ok, fail } from '@/utils/mockUtils';
>>>>>>> origin/rag
import type {
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
    LogoutResponse,
    UserDetailsRequest,
    UserDetailsResponse,
    UserChatsRequest,
    UserChatsResponse,
} from './types';
import {
    MOCK_ADMIN,
    MOCK_USER,
    MOCK_USER_DETAILS,
    MOCK_USER_CHATS,
} from '@/mock/data'; // Adjust to your mocks file path

export async function login(data: LoginRequest): Promise<ApiResult<LoginResponse>> {
    await delay();
    if (data.login.toLowerCase().includes('admin')) {
        return ok({ name: MOCK_ADMIN.name, role: MOCK_ADMIN.role });
    }
    return ok({ name: data.login || MOCK_USER.name, role: MOCK_USER.role });
}

export async function register(data: RegisterRequest): Promise<ApiResult<RegisterResponse>> {
    await delay();
    return ok({ name: data.name, role: 'user' });
}

export async function logout(): Promise<ApiResult<LogoutResponse>> {
    await delay();
    return ok({});
}

export async function getUserDetails(
    data: UserDetailsRequest,
): Promise<ApiResult<UserDetailsResponse>> {
    await delay();
    const details = MOCK_USER_DETAILS[data.userId] ?? MOCK_USER_DETAILS[1];
<<<<<<< HEAD
=======
    if (!details) return fail('Пользователь не найден');
>>>>>>> origin/rag
    return ok({
        ...structuredClone(details),
        userId: data.userId,
    });
}

export async function getUserChatList(
    data: UserChatsRequest,
): Promise<ApiResult<UserChatsResponse>> {
    await delay();
<<<<<<< HEAD
    const chatsData = structuredClone(MOCK_USER_CHATS[data.userId] ?? MOCK_USER_CHATS[1]);
=======
    const source = MOCK_USER_CHATS[data.userId] ?? MOCK_USER_CHATS[1];
    if (!source) return fail('Чаты пользователя не найдены');
    const chatsData = structuredClone(source);
>>>>>>> origin/rag
    const total = chatsData.chats.length;
    const startIndex =
        data.lastChatId > 0
            ? Math.max(0, chatsData.chats.findIndex((c) => c.chatId === data.lastChatId) + 1)
            : 0;

    return ok({
        chats: chatsData.chats.slice(startIndex, startIndex + 3),
        recordsTotal: total,
    });
}
