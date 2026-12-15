import type { ApiResult } from '../types';
import { delay } from '@/utils/mockUtils';
import { ok } from '@/utils/mockUtils';
import { fail } from '@/utils/mockUtils';

import type {
    ChatCreateRequest, ChatCreateResponse,
    ChatListResponse,
    ChatRenameRequest,
    ChatRenameResponse,
    ChatDeleteRequest,
    ChatDeleteResponse,
    ChatDetailsRequest,
    ChatDetailResponse,
    ChatMessageRequest,
    ChatMessageResponse,
    ChatFollowUpRequest,
    ChatFollowUpResponse,
    GuestMessageRequest,
    GuestMessageResponse,
    GuestFollowUpRequest,
    GuestFollowUpResponse,
} from './types';
import {
    MOCK_CHAT_LIST,
    MOCK_CHAT_DETAILS,
    MOCK_LLM_SUGGESTION,
    MOCK_LLM_RECIPE,
    MOCK_LLM_FAIL,
} from '@/mock/data'; // Adjust to your mocks file path

const chatList = structuredClone(MOCK_CHAT_LIST.chats);
const chatDetails = structuredClone(MOCK_CHAT_DETAILS);
let nextChatId = 100;
let nextMessageId = 1000;

export async function createChat(
    data: ChatCreateRequest,
): Promise<ApiResult<ChatCreateResponse>> {
    await delay();
    const chatId = ++nextChatId;
    const name = data.message.length > 36 ? `${data.message.slice(0, 36)}…` : data.message;

    chatList.unshift({ chatId, name });
    chatDetails[chatId] = {
        chatId,
        name,
        messages: [],
    };

    return ok({ chatId, name });
}

export async function getChatList(): Promise<ApiResult<ChatListResponse>> {
    await delay();
    return ok({ chats: [...chatList] });
}

export async function renameChat(
    data: ChatRenameRequest,
): Promise<ApiResult<ChatRenameResponse>> {
    await delay();
    const item = chatList.find((c) => c.chatId === data.chatId);
    if (!item) return fail('Чат не найден');

    item.name = data.name;
<<<<<<< HEAD
    if (chatDetails[data.chatId]) {
        chatDetails[data.chatId].name = data.name;
=======
    const detail = chatDetails[data.chatId];
    if (detail) {
        detail.name = data.name;
>>>>>>> origin/rag
    }

    return ok({ chatId: item.chatId, name: item.name });
}

export async function deleteChat(
    data: ChatDeleteRequest,
): Promise<ApiResult<ChatDeleteResponse>> {
    await delay();
    const index = chatList.findIndex((c) => c.chatId === data.chatId);
    if (index === -1) return fail('Чат не найден');

    const [removed] = chatList.splice(index, 1);
<<<<<<< HEAD
=======
    if (!removed) return fail('Чат не найден');
>>>>>>> origin/rag
    delete chatDetails[data.chatId];

    return ok({ chatId: removed.chatId, name: removed.name });
}

export async function getChatDetails(
    data: ChatDetailsRequest,
): Promise<ApiResult<ChatDetailResponse>> {
    await delay();
    const detail = chatDetails[data.chatId];
    if (!detail) return fail('Чат не найден');

    return ok(structuredClone(detail));
}

export async function sendMessage(
    data: ChatMessageRequest,
): Promise<ApiResult<ChatMessageResponse>> {
    await delay();
    const detail = chatDetails[data.chatId];

    if (detail) {
        detail.messages.push({
            sender: 'user',
            messageId: ++nextMessageId,
            message: data.content,
        });
    }

    const reply = data.content.toLowerCase().includes('ошибка')
        ? { ...MOCK_LLM_FAIL, messageId: ++nextMessageId }
        : { ...MOCK_LLM_SUGGESTION, messageId: ++nextMessageId };

    if (detail) {
        detail.messages.push(reply);
    }

    return ok({ message: reply });
}

export async function sendFollowUp(
    data: ChatFollowUpRequest,
): Promise<ApiResult<ChatFollowUpResponse>> {
    await delay();
    const detail = chatDetails[data.chatId];
    const selected = MOCK_LLM_SUGGESTION.options.find((o) => o.optionId === data.optionId);
    const title = selected?.name ?? MOCK_LLM_RECIPE.name;

    if (detail) {
        detail.messages.push({
            sender: 'user',
            messageId: ++nextMessageId,
            message: `Покажи рецепт «${title}»`,
        });
    }

    const recipeReply = {
        ...MOCK_LLM_RECIPE,
        messageId: ++nextMessageId,
        name: title,
    };

    if (detail) {
        detail.messages.push(recipeReply);
    }

    return ok({ message: recipeReply });
}

export async function sendGuestMessage(
    data: GuestMessageRequest,
): Promise<ApiResult<GuestMessageResponse>> {
    await delay();
    const reply = data.content.toLowerCase().includes('ошибка')
        ? { ...MOCK_LLM_FAIL, messageId: ++nextMessageId }
        : { ...MOCK_LLM_SUGGESTION, messageId: ++nextMessageId };

    return ok({ message: reply });
}

export async function sendGuestFollowUp(
    data: GuestFollowUpRequest,
): Promise<ApiResult<GuestFollowUpResponse>> {
    await delay();
    const selected = MOCK_LLM_SUGGESTION.options.find((o) => o.optionId === data.optionId);
    const recipeReply = {
        ...MOCK_LLM_RECIPE,
        messageId: ++nextMessageId,
        name: selected?.name ?? MOCK_LLM_RECIPE.name,
    };

    return ok({ message: recipeReply });
}
