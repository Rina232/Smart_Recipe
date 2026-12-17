import type { ApiResult } from '../types';
import { delay } from '@/utils/mockUtils';
import { ok } from '@/utils/mockUtils';
import type {
    GlobalStatsRequest,
    GlobalStatsResponse,
    UserStatsRequest,
    UserStatsResponse,
} from './types';
import type { StatResponse } from '@/types/stats';
import {
    MOCK_USERS_GLOBAL,
    MOCK_GLOBAL_STATS,
    MOCK_USER_STATS,
} from '@/mock/data';

export async function getGlobalUserStats(): Promise<ApiResult<StatResponse>> {
    await delay();
    return ok(structuredClone(MOCK_USERS_GLOBAL));
}

export async function getTimedGlobalStats(
    data: GlobalStatsRequest,
): Promise<ApiResult<GlobalStatsResponse>> {
    await delay();
    const multiplier = data.timeSpan / 7;
    return ok({
        activeUserStats: {
            count: Math.max(1, Math.round(MOCK_GLOBAL_STATS.activeUserStats.count * multiplier)),
            growth: MOCK_GLOBAL_STATS.activeUserStats.growth,
        },
        newChatStats: {
            count: Math.max(1, Math.round(MOCK_GLOBAL_STATS.newChatStats.count * multiplier)),
            growth: MOCK_GLOBAL_STATS.newChatStats.growth,
        },
        newMessageStats: {
            count: Math.max(1, Math.round(MOCK_GLOBAL_STATS.newMessageStats.count * multiplier)),
            growth: MOCK_GLOBAL_STATS.newMessageStats.growth,
        },
    });
}

export async function getTimedUserStats(
    data: UserStatsRequest,
): Promise<ApiResult<UserStatsResponse>> {
    await delay();

    const multiplier = data.timeSpan / 7;

    let records = structuredClone(MOCK_USER_STATS.records).map((r) => ({
        ...r,
        messagesPeriod: Math.round(r.messagesPeriod * multiplier),
    }));


    if (data.query.trim()) {
        const q = data.query.trim().toLowerCase();
        records = records.filter((r) => r.name.toLowerCase().includes(q));
    }

    const activeSortEntry = Object.entries(data.filters).find(
        ([, order]) => order !== 'off',
    ) as [keyof UserStatsRequest['filters'], 'asc' | 'desc'] | undefined;

    if (activeSortEntry) {
        const [field, order] = activeSortEntry;
        const dir = order === 'asc' ? 1 : -1;

        records.sort((a, b) => {
            const valA = a[field];
            const valB = b[field];
            if (valA instanceof Date && valB instanceof Date) {
                return (valA.getTime() - valB.getTime()) * dir;
            }
            if (typeof valA === 'string' && typeof valB === 'string') {
                return valA.localeCompare(valB, 'ru') * dir;
            }
            return (Number(valA) - Number(valB)) * dir;
        });
    }

    const total = records.length;
    const startIndex =
        data.lastUserId > 0
            ? Math.max(0, records.findIndex((r) => r.userId === data.lastUserId) + 1)
            : 0;

    return ok({
        records: records.slice(startIndex, startIndex + 5),
        recordsTotal: total,
    });

}
