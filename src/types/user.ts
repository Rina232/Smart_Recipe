export type Role = 'guest' | 'user' | 'admin';

export type User = {
    id: number;
    name: string;
    role: Role;
}

export const GUEST = {
    id: -1,
    name: 'Гость',
    role: 'guest',
} as const satisfies User;
