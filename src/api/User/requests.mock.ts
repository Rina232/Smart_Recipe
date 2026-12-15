import type { ApiResult } from '../types';
import { delay, ok, fail } from '@/utils/mockUtils';
import type {
    MeResponse,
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
    MOCK_ACCOUNTS,
    MOCK_USER_DETAILS,
    MOCK_USER_CHATS,
    type MockAccount,
} from '@/mock/data';

const accounts: MockAccount[] = structuredClone(MOCK_ACCOUNTS);
let currentAccount: MockAccount | null = null;
let nextUserId = 100;

export async function login(data: LoginRequest): Promise<ApiResult<LoginResponse>> {
    await delay();

    const normalizedLogin = data.login.trim().toLowerCase();
    const found = accounts.find(
        (acc) =>
            acc.login.toLowerCase() === normalizedLogin ||
            acc.name.toLowerCase() === normalizedLogin,
    );

    if (!found || found.password !== data.password) {
        return fail('Неверный логин или пароль');
    }

    currentAccount = found;
    return ok({ name: found.name, role: found.role });
}

export async function register(data: RegisterRequest): Promise<ApiResult<RegisterResponse>> {
    await delay();

    const loginValue = (data.login ?? data.name).trim();
    const displayName = data.name.trim();

    if (!loginValue || !displayName || !data.password) {
        return fail('Заполните все обязательные поля');
    }

    const isTaken = accounts.some(
        (acc) => acc.login.toLowerCase() === loginValue.toLowerCase(),
    );
    if (isTaken) {
        return fail('Пользователь с таким логином уже существует');
    }

    const newAccount: MockAccount = {
        userId: ++nextUserId,
        login: loginValue,
        password: data.password,
        name: displayName,
        role: 'user',
    };

    accounts.push(newAccount);
    currentAccount = newAccount;

    return ok({ name: newAccount.name, role: newAccount.role });
}

export async function logout(): Promise<ApiResult<LogoutResponse>> {
    await delay();
    currentAccount = null;
    return ok({});
}

export async function getUserDetails(
    data: UserDetailsRequest,
): Promise<ApiResult<UserDetailsResponse>> {
    await delay();
    const details = MOCK_USER_DETAILS[data.userId] ?? MOCK_USER_DETAILS[1];
    if (!details) return fail('Пользователь не найден');
    return ok({
        ...structuredClone(details),
        userId: data.userId,
    });
}

export async function getUserChatList(
    data: UserChatsRequest,
): Promise<ApiResult<UserChatsResponse>> {
    await delay();
    const source = MOCK_USER_CHATS[data.userId] ?? MOCK_USER_CHATS[1];
    if (!source) return fail('Чаты пользователя не найдены');
    const chatsData = structuredClone(source);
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

export async function getMe(): Promise<ApiResult<MeResponse>> {
    await delay();

    if (!currentAccount) {
        return fail('Не авторизован');
    }

    return ok({
        name: currentAccount.name,
        role: currentAccount.role,
    });
}
