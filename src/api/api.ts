import type { z } from 'zod';
import type { ApiResult, RequestOptions } from './types';

export const BACKEND_LOCATION = '';

class Api {
    private baseUrl: string;
    private defaultHeaders: HeadersInit;

    constructor(baseUrl = '', defaultHeaders: HeadersInit = {}) {
        this.baseUrl = baseUrl;
        this.defaultHeaders = {
            'Content-Type': 'application/json',
            ...defaultHeaders,
        };
    }

    private toSnakeCase(str: string): string {
        return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
    }

    private toCamelCase(str: string): string {
        return str.replace(/_([a-z0-9])/g, (_, letter) => letter.toUpperCase());
    }

    private convertKeys(data: unknown, converter: (key: string) => string): unknown {
        if (Array.isArray(data)) {
            return data.map((item) => this.convertKeys(item, converter));
        }

        if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
            return Object.entries(data as Record<string, unknown>).reduce(
                (acc, [key, value]) => {
                    acc[converter(key)] = this.convertKeys(value, converter);
                    return acc;
                },
                {} as Record<string, unknown>,
            );
        }

        return data;
    }

    private extractErrorMessages(rawText: string, status: number): string[] {
        if (!rawText) {
            return [`Ошибка сервера (код ${status})`];
        }

        try {
            const payload = JSON.parse(rawText) as Record<string, unknown>;
            const detail = payload.detail;

            if (typeof detail === 'string' && detail.trim()) {
                return [detail.trim()];
            }

            // Формат ошибок валидации FastAPI / Pydantic: detail: [{ msg: string, loc: [...] }]
            if (Array.isArray(detail)) {
                const messages = detail
                    .map((item) => {
                        if (typeof item === 'string') return item;
                        if (item && typeof item === 'object' && 'msg' in item) {
                            return String((item as { msg: unknown }).msg);
                        }
                        return null;
                    })
                    .filter((msg): msg is string => Boolean(msg));

                if (messages.length > 0) {
                    return messages;
                }
            }

            if (typeof payload.message === 'string' && payload.message.trim()) {
                return [payload.message.trim()];
            }
        } catch {
            // Если ответ не JSON, возвращаем текстовое тело (если оно короткое)
            const trimmed = rawText.trim();
            if (trimmed && trimmed.length < 200) {
                return [trimmed];
            }
        }

        return [`Ошибка запроса (код ${status})`];
    }

    public async request<TSchema extends z.ZodType>(
        endpoint: string,
        schema: TSchema,
        options: RequestOptions = {},
    ): Promise<ApiResult<z.infer<TSchema>>> {
        const { body, params, headers, ...restOptions } = options;

        let url = `${this.baseUrl}${endpoint}`;
        if (params) {
            const searchParams = new URLSearchParams();
            const snakeParams = this.convertKeys(params, this.toSnakeCase) as Record<string, unknown>;

            Object.entries(snakeParams).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                    searchParams.append(key, String(value));
                }
            });

            const queryString = searchParams.toString();
            if (queryString) {
                url += `${url.includes('?') ? '&' : '?'}${queryString}`;
            }
        }

        const isFormData = body instanceof FormData;
        const requestHeaders: Record<string, string> = {
            ...(this.defaultHeaders as Record<string, string>),
            ...(headers as Record<string, string>),
        };

        if (isFormData) {
            delete requestHeaders['Content-Type'];
        }

        const preparedBody =
            body !== undefined
                ? isFormData
                    ? body
                    : JSON.stringify(this.convertKeys(body, this.toSnakeCase))
                : undefined;

        try {
            const response = await fetch(url, {
                ...restOptions,
                credentials: 'include',
                headers: requestHeaders,
                body: preparedBody,
            });

            const text = await response.text();

            if (!response.ok) {
                return {
                    data: null,
                    ok: false,
                    message: this.extractErrorMessages(text, response.status),
                };
            }

            // Пустой ответ: 204 No Content или 200 с пустым телом.
            if (!text) {
                let parsed = schema.safeParse(undefined);
                if (!parsed.success) {
                    parsed = schema.safeParse({});
                }
                if (!parsed.success) {
                    return {
                        data: null,
                        ok: false,
                        message: ['Пустой ответ от сервера'],
                    };
                }
                return {
                    data: parsed.data,
                    ok: true,
                    message: null,
                };
            }

            let json: unknown;
            try {
                json = JSON.parse(text);
            } catch {
                return {
                    data: null,
                    ok: false,
                    message: ['Некорректный JSON в ответе'],
                };
            }

            const camelJson = this.convertKeys(json, this.toCamelCase);
            const parsed = schema.safeParse(camelJson);

            if (!parsed.success) {
                return {
                    data: null,
                    ok: false,
                    message: parsed.error.issues.map(
                        (issue) =>
                            `${issue.path.join('.') || '(root)'}: ${issue.message}`,
                    ),
                };
            }

            return {
                data: parsed.data,
                ok: true,
                message: null,
            };
        } catch (error) {
            const errorText =
                error instanceof Error && error.message
                    ? 'Не удалось подключиться к серверу'
                    : 'Ошибка сети';
            return {
                data: null,
                ok: false,
                message: [errorText],
            };
        }
    }

    public post<TSchema extends z.ZodType>(
        endpoint: string,
        schema: TSchema,
        body?: unknown,
        options?: Omit<RequestOptions, 'method' | 'body'>,
    ): Promise<ApiResult<z.infer<TSchema>>> {
        return this.request(endpoint, schema, { ...options, method: 'POST', body });
    }

    public get<TSchema extends z.ZodType>(
        endpoint: string,
        schema: TSchema,
        options?: Omit<RequestOptions, 'method' | 'body'>,
    ): Promise<ApiResult<z.infer<TSchema>>> {
        return this.request(endpoint, schema, { ...options, method: 'GET' });
    }
}

export const api = new Api(`${BACKEND_LOCATION}/api`);
