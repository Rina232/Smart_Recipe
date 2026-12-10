import { z } from 'zod';

export const RoleSchema = z.enum(['guest', 'user', 'admin']);
export type Role = z.infer<typeof RoleSchema>;

export type User = {
    name: string;
    role: Role;
}

export const GUEST = {
    name: 'Гость',
    role: 'admin',
} as const satisfies User;
