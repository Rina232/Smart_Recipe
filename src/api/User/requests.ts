import { api } from '../api';
import { LoginResponseSchema } from './types';
import { RegisterResponseSchema } from './types';
import { LogoutResponseSchema } from './types';
import type { LoginRequest } from './types';
import type { RegisterRequest } from './types';

export function login(data: LoginRequest) {
    return api.post('/login', LoginResponseSchema, data);
}

export function register(data: RegisterRequest) {
    return api.post('/register', RegisterResponseSchema, data);
}

export function logout() {
    return api.post('/logout', LogoutResponseSchema);
}
