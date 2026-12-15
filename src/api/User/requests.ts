import { api } from '../api';
import type { ApiResult } from '../types';
import {
    LoginResponseSchema,
    RegisterResponseSchema,
    LogoutResponseSchema,
    MeResponseSchema,
    UserDetailsResponseSchema,
    UserChatsResponseSchema,
    type LoginRequest,
    type LoginResponse,
    type RegisterRequest,
    type RegisterResponse,
    type LogoutResponse,
    type MeResponse,
    type UserDetailsRequest,
    type UserDetailsResponse,
    type UserChatsRequest,
    type UserChatsResponse,
} from './types';

export function login(data: LoginRequest): Promise<ApiResult<LoginResponse>> {
    return api.post('/login', LoginResponseSchema, data);
}

export function register(data: RegisterRequest): Promise<ApiResult<RegisterResponse>> {
    return api.post('/register', RegisterResponseSchema, data);
}

export function logout(): Promise<ApiResult<LogoutResponse>> {
    return api.post('/logout', LogoutResponseSchema, {});
}

export function getMe(): Promise<ApiResult<MeResponse>> {
    return api.get('/me', MeResponseSchema, {});
}

export function getUserDetails(
    data: UserDetailsRequest,
): Promise<ApiResult<UserDetailsResponse>> {
    return api.post('/get-user-details', UserDetailsResponseSchema, data);
}

export function getUserChatList(
    data: UserChatsRequest,
): Promise<ApiResult<UserChatsResponse>> {
    return api.post('/get-user-chat-list', UserChatsResponseSchema, data);
}
