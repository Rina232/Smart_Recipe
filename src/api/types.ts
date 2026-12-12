import { z } from 'zod';

export type ApiResult<T> = ApiSuccess<T> | ApiFail;

export type ApiSuccess<T> = {
    data: T;
    ok: true;
    message: null;
};

export type ApiFail = {
    data: null;
    ok: false;
    message: string[];
};

export interface RequestOptions extends Omit<RequestInit, 'body'> {
    body?: unknown;
    params?: Record<string, string | number | boolean | undefined | null>;
}


/** Дата в ISO-формате. После валидации — настоящий Date. */
export const IsoDateSchema = z.coerce.date();
export type IsoDate = z.infer<typeof IsoDateSchema>;
