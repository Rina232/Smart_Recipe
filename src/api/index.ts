import * as realChatApi from './Chat/requests';
import * as mockChatApi from './Chat/requests.mock';

import * as realUserApi from './User/requests';
import * as mockUserApi from './User/requests.mock';

import * as realStatsApi from './Stats/requests';
import * as mockStatsApi from './Stats/requests.mock';

const chatApi = import.meta.env.DEV ? mockChatApi : realChatApi;
const userApi = import.meta.env.DEV ? mockUserApi : realUserApi;
const statsApi = import.meta.env.DEV ? mockStatsApi : realStatsApi;

export const {
    createChat,
    getChatList,
    renameChat,
    deleteChat,
    getChatDetails,
    sendMessage,
    sendFollowUp,
    sendGuestMessage,
    sendGuestFollowUp,
} = chatApi;

export const {
    getMe,
    login,
    register,
    logout,
    getUserDetails,
    getUserChatList,
} = userApi;

export const {
    getGlobalUserStats,
    getTimedGlobalStats,
    getTimedUserStats,
} = statsApi;
