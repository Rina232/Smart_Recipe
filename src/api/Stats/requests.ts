import { api } from '../api';
import type { ApiResult } from '../types';
import { StatResponseSchema } from '@/types/stats';
import {
    GlobalStatsResponseSchema,
    UserStatsResponseSchema,
    type GlobalStatsRequest,
    type GlobalStatsResponse,
    type UserStatsRequest,
    type UserStatsResponse,
} from './types';
import type { StatResponse } from '@/types/stats';

export function getGlobalUserStats(): Promise<ApiResult<StatResponse>> {
    return api.post('/get-global-user-stats', StatResponseSchema, {});
}

export function getTimedGlobalStats(
    data: GlobalStatsRequest,
): Promise<ApiResult<GlobalStatsResponse>> {
    return api.post('/get-timed-global-stats', GlobalStatsResponseSchema, data);
}

export function getTimedUserStats(
    data: UserStatsRequest,
): Promise<ApiResult<UserStatsResponse>> {
    return api.post('/get-timed-user-stats', UserStatsResponseSchema, data);
}
