import type { ApiResult } from "@/api/types";

export const MOCK_DELAY_MS = 10000;

export function delay(ms = MOCK_DELAY_MS): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ok<T>(data: T): ApiResult<T> {
    return {
        data,
        ok: true,
        message: null,
    };
}

export function fail<T>(message: string): ApiResult<T> {
    return {
        data: null,
        ok: false,
        message: [message],
    };
}
