import { api } from '../api';
import type { ApiResult } from '../types';
import {
    ChatCreateResponseSchema,
    ChatListResponseSchema,
    ChatRenameResponseSchema,
    ChatDeleteResponseSchema,
    ChatDetailResponseSchema,
    ChatMessageResponseSchema,
    ChatFollowUpResponseSchema,
    GuestMessageResponseSchema,
    GuestFollowUpResponseSchema,
    type ChatCreateRequest,
    type ChatCreateResponse,
    type ChatListResponse,
    type ChatRenameRequest,
    type ChatRenameResponse,
    type ChatDeleteRequest,
    type ChatDeleteResponse,
    type ChatDetailsRequest,
    type ChatDetailResponse,
    type ChatMessageRequest,
    type ChatMessageResponse,
    type ChatFollowUpRequest,
    type ChatFollowUpResponse,
    type GuestMessageRequest,
    type GuestMessageResponse,
    type GuestFollowUpRequest,
    type GuestFollowUpResponse,
} from './types'; // Adjust to your Chat schemas path

export function createChat(data: ChatCreateRequest): Promise<ApiResult<ChatCreateResponse>> {
    return api.post('/create-chat', ChatCreateResponseSchema, data);
}

export function getChatList(): Promise<ApiResult<ChatListResponse>> {
    return api.post('/get-chat-list', ChatListResponseSchema, {});
}

export function renameChat(data: ChatRenameRequest): Promise<ApiResult<ChatRenameResponse>> {
    return api.post('/rename-chat', ChatRenameResponseSchema, data);
}

export function deleteChat(data: ChatDeleteRequest): Promise<ApiResult<ChatDeleteResponse>> {
    return api.post('/delete-chat', ChatDeleteResponseSchema, data);
}

export function getChatDetails(data: ChatDetailsRequest): Promise<ApiResult<ChatDetailResponse>> {
    return api.post('/get-chat-details', ChatDetailResponseSchema, data);
}

export function sendMessage(data: ChatMessageRequest): Promise<ApiResult<ChatMessageResponse>> {
    return api.post('/send-message', ChatMessageResponseSchema, data);
}

export function sendFollowUp(data: ChatFollowUpRequest): Promise<ApiResult<ChatFollowUpResponse>> {
    return api.post('/send-follow-up', ChatFollowUpResponseSchema, data);
}

export function sendGuestMessage(
    data: GuestMessageRequest,
): Promise<ApiResult<GuestMessageResponse>> {
    return api.post('/send-guest-message', GuestMessageResponseSchema, data);
}

export function sendGuestFollowUp(
    data: GuestFollowUpRequest,
): Promise<ApiResult<GuestFollowUpResponse>> {
    return api.post('/send-guest-follow-up', GuestFollowUpResponseSchema, data);
}
