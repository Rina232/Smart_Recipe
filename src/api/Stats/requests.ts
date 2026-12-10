import { api } from '../api'; // Adjust to your Api instance path
import type { ApiResult } from '../types';
import {
    UsersGlobalResponseSchema,
    GlobalStatsResponseSchema,
    UserStatsResponseSchema,
    type UsersGlobalResponse,
    type GlobalStatsRequest,
    type GlobalStatsResponse,
    type UserStatsRequest,
    type UserStatsResponse,
} from './types'; // Adjust to your Stats schemas path

export function getGlobalUserStats(): Promise<ApiResult<UsersGlobalResponse>> {
    return api.post('/get-global-user-stats', UsersGlobalResponseSchema, {});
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
