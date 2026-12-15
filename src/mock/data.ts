import type { StatResponse } from '@/types/stats'
import type {
    Ingredient,
    LLMFail,
    LLMRecipe,
    LLMSuggestion,
    NutritionalValue,
    RecipeOption,
    UserMessage,
} from '@/types/chat'
import type { GlobalStatsResponse } from '@/api/Stats/types'
import type { ChatDetailResponse, ChatListResponse } from '@/api/Chat/types'
import type { UserChatsResponse } from '@/api/User/types'
import type { UserDetailsResponse } from '@/api/User/types'
import type { UserStatsResponse } from '@/api/Stats/types'

import type { User } from '@/types/user'

/**
 * Путь к картинке-заглушке.
 * Файл: public/assets/dish-fallback.png
 * URL:  /assets/dish-fallback.png (Vite убирает префикс `public/`)
 */
export const DISH_FALLBACK = '/assets/dish-placeholder.png'

// ---------------------------------------------------------------------------
// Хелперы
// ---------------------------------------------------------------------------

const NOW = new Date()

/** ISO-строка «N дней и M часов назад» — удобно для моков админки. */
function ago(days: number, hours = 0) {
    const d = new Date(NOW)
    d.setDate(d.getDate() - days)
    d.setHours(d.getHours() - hours)
    return d;
}

// ---------------------------------------------------------------------------
// Пользователи
// ---------------------------------------------------------------------------

export interface MockAccount {
    userId: number;
    login: string;
    password: string;
    name: string;
    role: 'user' | 'admin';
}

export const MOCK_ACCOUNTS: MockAccount[] = [
    {
        userId: 1,
        login: 'user',
        password: 'user1234',
        name: 'Камелия',
        role: 'user',
    },
    {
        userId: 2,
        login: 'admin',
        password: 'admin123',
        name: 'Админ',
        role: 'admin',
    },
];

export const MOCK_USER: User = { name: 'Камелия', role: 'user' };
export const MOCK_ADMIN: User = { name: 'Админ', role: 'admin' };


// ---------------------------------------------------------------------------
// Рецепты
// ---------------------------------------------------------------------------

const CHICKEN_NUTRITION: NutritionalValue = {
    calorie: 540,
    protein: 32,
    fat: 18,
    carbohydrate: 58,
}

const KIMCHI_NUTRITION: NutritionalValue = {
    calorie: 380,
    protein: 14,
    fat: 12,
    carbohydrate: 52,
}

const TERIYAKI_NUTRITION: NutritionalValue = {
    calorie: 460,
    protein: 35,
    fat: 16,
    carbohydrate: 42,
}

export const MOCK_OPTIONS: RecipeOption[] = [
    {
        optionId: 101,
        name: 'Пряная курица с овощами и рисом',
        cookingTime: 30,
        nutritionalValue: CHICKEN_NUTRITION,
        imageUrl: DISH_FALLBACK,
    },
    {
        optionId: 102,
        name: 'Кимчи с рисом и яйцом',
        cookingTime: 20,
        nutritionalValue: KIMCHI_NUTRITION,
        imageUrl: DISH_FALLBACK,
    },
    {
        optionId: 103,
        name: 'Курица терияки с брокколи',
        cookingTime: 25,
        nutritionalValue: TERIYAKI_NUTRITION,
        imageUrl: DISH_FALLBACK,
    },
]

export const MOCK_CHICKEN_INGREDIENTS: Ingredient[] = [
    { name: 'Куриное филе', quantity: 300, unit: 'г', pluralize: false },
    { name: 'Рис сухой', quantity: 140, unit: 'г', pluralize: false },
    { name: 'Болгарский перец', quantity: 150, unit: 'г', pluralize: false },
    { name: 'Морковь', quantity: 100, unit: 'г', pluralize: false },
    { name: 'Репчатый лук', quantity: 100, unit: 'г', pluralize: false },
    { name: 'Чеснок', quantity: 8, unit: 'г', pluralize: false },
    { name: 'Соевый соус', quantity: 30, unit: 'г', pluralize: false },
    { name: 'Растительное масло', quantity: 10, unit: 'г', pluralize: false },
    { name: 'Паприка', quantity: 4, unit: 'г', pluralize: false },
    { name: 'Соль', quantity: 2, unit: 'г', pluralize: false },
    { name: 'Чёрный перец', quantity: 1, unit: 'г', pluralize: false },
]

// ---------------------------------------------------------------------------
// Ответы LLM
// ---------------------------------------------------------------------------

export const MOCK_LLM_SUGGESTION: LLMSuggestion = {
    sender: 'llm',
    responseType: 'suggestion',
    messageId: 2,
    message: [
        'Подобрал **3 варианта** из корейской кухни — все готовятся из *курицы* и *риса*:',
        '- **Пряная курица с овощами и рисом** — сытный вариант на `30 минут` с паприкой и чесноком.',
        '- **Кимчи с рисом и яйцом** — быстрое блюдо с яркой остринкой и ферментированной капустой.',
        '- **Курица терияки с брокколи** — сбалансированный ужин с высоким содержанием белка.',
        'Выберите карточку ниже, чтобы раскрыть полный рецепт с пошаговой инструкцией.',
    ],
    options: MOCK_OPTIONS,
}

export const MOCK_LLM_RECIPE: LLMRecipe = {
    sender: 'llm',
    responseType: 'recipe',
    messageId: 4,
    name: 'Пряная курица с овощами и рисом',
    message: [
        '### Пошаговое приготовление',
        '1. Промойте рис до прозрачной воды и отварите до готовности — около `15 минут`.',
        '2. **Куриное филе** нарежьте тонкими полосками поперёк волокон и обжарьте на растительном масле до золотистой корочки.',
        '3. Добавьте нарезанные перец, морковь и лук, готовьте на среднем огне ещё `5–7 минут`.',
        '4. Влейте **соевый соус**, добавьте паприку, соль и чёрный перец. Перемешайте и тушите под крышкой `3 минуты`.',
        '> **Совет от шефа:** в конце можно добавить щепотку кунжута или капельку кунжутного масла для более насыщенного аромата.',
        'Подавайте курицу с овощами поверх горячего риса, посыпав рубленым чесноком.',
    ],
    cookingTime: 30,
    nutritionalValue: CHICKEN_NUTRITION,
    imageUrl: DISH_FALLBACK,
    ingredientList: MOCK_CHICKEN_INGREDIENTS,
}

export const MOCK_LLM_FAIL: LLMFail = {
    sender: 'llm',
    responseType: 'fail',
    messageId: 12,
    message: [
        'Не удалось найти подходящий рецепт по вашему запросу.',
        'Попробуйте уточнить пожелания:',
        '- Перечислите **продукты**, которые есть в холодильнике',
        '- Укажите желаемое *время приготовления* или способ готовки',
        '- Уберите слишком строгие ограничения по калориям',
    ],
}


// ---------------------------------------------------------------------------
// Сообщения пользователя
// ---------------------------------------------------------------------------

export const MOCK_USER_MESSAGE_1: UserMessage = {
    sender: 'user',
    messageId: 1,
    message: 'Хочу что-нибудь корейское, есть курица и рис',
}

/** Синтетическое сообщение, которое сервер сохраняет при клике по карточке. */
export const MOCK_USER_MESSAGE_2: UserMessage = {
    sender: 'user',
    messageId: 3,
    message: 'Покажи рецепт «Пряная курица с овощами и рисом»',
}

// ---------------------------------------------------------------------------
// Чаты
// ---------------------------------------------------------------------------

export const MOCK_CHAT_LIST: ChatListResponse = {
    chats: [
        { chatId: 1, name: 'Корейские блюда' },
        { chatId: 2, name: 'Идеи для диеты' },
        { chatId: 3, name: 'Быстрый ужин' },
    ],
}

export const MOCK_CHAT_DETAILS: Record<number, ChatDetailResponse> = {
    1: {
        chatId: 1,
        name: 'Корейские блюда',
        messages: [
            MOCK_USER_MESSAGE_1,
            MOCK_LLM_SUGGESTION,
            MOCK_USER_MESSAGE_2,
            MOCK_LLM_RECIPE,
        ],
    },
    2: {
        chatId: 2,
        name: 'Идеи для диеты',
        messages: [
            {
                sender: 'user',
                messageId: 11,
                message: 'Нужен лёгкий ужин до 400 ккал',
            },
            MOCK_LLM_FAIL,
        ],
    },
    3: {
        chatId: 3,
        name: 'Быстрый ужин',
        messages: [],
    },
}

// ---------------------------------------------------------------------------
// Админ-панель — глобальная статистика
// ---------------------------------------------------------------------------

export const MOCK_USERS_GLOBAL: StatResponse = {
    count: 247,
    growth: 3.2,
}

export const MOCK_GLOBAL_STATS: GlobalStatsResponse = {
    activeUserStats: { count: 64, growth: -4.7 },
    newChatStats: { count: 312, growth: 5.1 },
    newMessageStats: { count: 1315, growth: 0 },
}

// ---------------------------------------------------------------------------
// Админ-панель — таблица пользователей
// ---------------------------------------------------------------------------

export const MOCK_USER_STATS: UserStatsResponse = {
    records: [
        { userId: 3, name: 'user_1', chatsTotal: 31, activeChats: 4, messagesTotal: 123, messagesPeriod: 87, lastActivity: ago(0, 2) },
        { userId: 4, name: 'Aertna', chatsTotal: 8, activeChats: 1, messagesTotal: 97, messagesPeriod: 26, lastActivity: ago(30) },
        { userId: 5, name: 'Мария', chatsTotal: 14, activeChats: 3, messagesTotal: 58, messagesPeriod: 12, lastActivity: ago(3) },
        { userId: 6, name: 'chefMaks', chatsTotal: 22, activeChats: 5, messagesTotal: 204, messagesPeriod: 41, lastActivity: ago(1) },
        { userId: 7, name: 'olgaK', chatsTotal: 3, activeChats: 0, messagesTotal: 11, messagesPeriod: 0, lastActivity: ago(14) },
        { userId: 8, name: 'Дмитрий', chatsTotal: 19, activeChats: 6, messagesTotal: 148, messagesPeriod: 34, lastActivity: ago(0, 5) },
        { userId: 9, name: 'Svetlana_Cook', chatsTotal: 27, activeChats: 9, messagesTotal: 310, messagesPeriod: 62, lastActivity: ago(2) },
        { userId: 10, name: 'alexey99', chatsTotal: 5, activeChats: 2, messagesTotal: 29, messagesPeriod: 9, lastActivity: ago(6) },
        { userId: 11, name: 'Елена В.', chatsTotal: 16, activeChats: 4, messagesTotal: 112, messagesPeriod: 18, lastActivity: ago(4) },
        { userId: 12, name: 'foodLover', chatsTotal: 42, activeChats: 11, messagesTotal: 495, messagesPeriod: 104, lastActivity: ago(0, 1) },
        { userId: 13, name: 'Игорь', chatsTotal: 7, activeChats: 1, messagesTotal: 44, messagesPeriod: 5, lastActivity: ago(11) },
        { userId: 14, name: 'nina_bakes', chatsTotal: 12, activeChats: 3, messagesTotal: 89, messagesPeriod: 21, lastActivity: ago(5) },
    ],
    recordsTotal: 12,
}


// ---------------------------------------------------------------------------
// Админ-панель — карточка пользователя
// ---------------------------------------------------------------------------

export const MOCK_USER_DETAILS: Record<number, UserDetailsResponse> = {
    1: {
        userId: 1,
        name: 'Камелия',
        role: 'user',
        joinDate: ago(90),
        lastActivity: ago(3),
        chatsTotal: 20,
        activeChats: 13,
        messagesTotal: 173,
        messagesWeekly: 45,
        lastActivityRecords: [
            'Создал чат «Японская кухня»',
            'Отправил сообщение в чате «Идея ужина»',
            'Открыл карточку рецепта «Кимчи с рисом»',
        ],
    },
    3: {
        userId: 3,
        name: 'user_1',
        role: 'user',
        joinDate: ago(180),
        lastActivity: ago(0, 2),
        chatsTotal: 31,
        activeChats: 4,
        messagesTotal: 123,
        messagesWeekly: 87,
        lastActivityRecords: [
            'Отправил сообщение в чате «Корейские блюда»',
            'Открыл карточку рецепта «Пряная курица с овощами и рисом»',
            'Создал чат «Быстрый ужин»',
        ],
    },
}

export const MOCK_USER_CHATS: Record<number, UserChatsResponse> = {
    1: {
        chats: [
            { chatId: 10, name: 'Идея ужина', createdAt: ago(30), lastActivity: ago(2), messages: 14, status: 'deleted' },
            { chatId: 11, name: 'Высокопротеиновый завтрак', createdAt: ago(20), lastActivity: ago(1), messages: 22, status: 'active' },
            { chatId: 12, name: 'Японская кухня', createdAt: ago(10), lastActivity: ago(0), messages: 8, status: 'active' },
            { chatId: 13, name: 'Десерты без сахара', createdAt: ago(9), lastActivity: ago(3), messages: 19, status: 'active' },
            { chatId: 14, name: 'Паста карбонара', createdAt: ago(8), lastActivity: ago(4), messages: 6, status: 'deleted' },
            { chatId: 15, name: 'Супы на неделю', createdAt: ago(7), lastActivity: ago(2), messages: 31, status: 'active' },
            { chatId: 16, name: 'Веганские боулы', createdAt: ago(5), lastActivity: ago(1), messages: 12, status: 'active' },
            { chatId: 17, name: 'Праздничный стол', createdAt: ago(2), lastActivity: ago(0, 4), messages: 27, status: 'active' },
        ],
        recordsTotal: 8,
    },
}
