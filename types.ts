// === БАЗОВЫЕ ПЕРЕЧИСЛЕНИЯ ===

/** Роль пользователя в системе */
export type Role = 'guest' | 'user' | 'admin';

/** Отправитель сообщения в чате */
export type Sides = 'user' | 'llm';

/** Статус жизненного цикла чата */
export type ChatStatus = 'active' | 'deleted';

/** Направление сортировки в таблицах админ-панели */
export type FilterOrder = 'asc' | 'desc' | 'off';

/** Вариант ответа языковой модели */
export type LLMResponseType = 'suggestion' | 'recipe' | 'fail';

/* Все пути api endpoint`ов имеют префикс "api"
Например, путь обозначенный "/login" ожидается по пути "/api/login" */

// === АВТОРИЗАЦИЯ И РЕГИСТРАЦИЯ ===

/** Запрос на вход в систему
 * POST /login
*/
export type LoginRequest = {
    /** Уникальный логин пользователя */
    login: string;
    /** Пароль в открытом виде (передается по HTTPS) */
    password: string;
};

/** Ответ при успешном входе в систему (сессия устанавливается через user_cookie в заголовках) */
export type LoginResponse = {
    /** Отображаемое имя пользователя в интерфейсе */
    nickname: string;
    /** Роль пользователя для разграничения прав доступа */
    role: Role;
};

/** Запрос на регистрацию нового аккаунта
 * POST /register
*/
export type RegisterRequest = {
    /** Отображаемое имя, которое будет видно в профиле и чате */
    nickname: string;
    /** Уникальный логин для входа */
    login: string;
    /** Пароль для нового аккаунта */
    password: string;
};

/** Ответ при успешной регистрации (сессия устанавливается через user_cookie в заголовках) */
export type RegisterResponse = {
    /** Отображаемое имя пользователя */
    nickname: string;
    /** Присвоенная роль (обычно 'user') */
    role: Role;
};

/** Запрос на выход из аккаунта (идентификатор сессии берется из user_cookie в заголовках)
 * POST /logout
*/
export type LogoutRequest = Record<string, never>;

// === УПРАВЛЕНИЕ СПИСКОМ ЧАТОВ ===

/** Запрос на создание нового чата по первому сообщению пользователя (идентификатор пользователя берется из user_cookie в заголовках)
 * POST /create-chat
 */
export type ChatCreateRequest = {
    /** Текст первого сообщения пользователя (используется сервером для генерации названия чата) */
    message: string;
};

/** Ответ с данными созданного чата для добавления в боковое меню и последующей отправки первого сообщения */
export type ChatCreateResponse = {
    /** Уникальный идентификатор созданного чата */
    chat_id: number;
    /** Сгенерированное название нового чата */
    name: string;
};

/** Запрос списка чатов текущего пользователя (идентификатор берется из user_cookie в заголовках)
 * POST /get-chat-list
*/
export type ChatListRequest = Record<string, never>;

/** Ответ со списком доступных чатов для бокового меню */
export type ChatListResponse = {
    /** Массив кратких карточек чатов пользователя */
    chats: {
        /** Уникальный идентификатор чата */
        chat_id: number;
        /** Название чата */
        name: string;
    }[];
};

/** Запрос на переименование чата
 * POST /rename-chat
*/
export type ChatRenameRequest = {
    /** Идентификатор переименовываемого чата */
    chat_id: number;
    /** Новое название чата */
    name: string;
};

/** Подтверждение переименования чата */
export type ChatRenameResponse = {
    /** Идентификатор обновленного чата */
    chat_id: number;
    /** Актуальное название чата */
    name: string;
};

/** Запрос на удаление чата (soft delete)
 * POST /delete-chat
*/
export type ChatDeleteRequest = {
    /** Идентификатор удаляемого чата */
    chat_id: number;
};

/** Подтверждение удаления чата */
export type ChatDeleteResponse = {
    /** Идентификатор удаленного чата */
    chat_id: number;
    /** Название удаленного чата (для уведомления в UI) */
    name: string;
};

// === ДАННЫЕ РЕЦЕПТОВ И КБЖУ ===

/** Пищевая и энергетическая ценность блюда (100 г согласно базе) */
export type NutritionalValue = {
    /** Калорийность (ккал) */
    calorie: number;
    /** Количество белков (г) */
    protein: number;
    /** Количество жиров (г) */
    fat: number;
    /** Количество углеводов (г) */
    carbohydrate: number;
};

/** Краткая карточка-превью рецепта для выбора из списка */
export type RecipeOption = {
    /** Конкретный ID рецепта из базы данных */
    option_id: number;
    /** Название блюда */
    name: string;
    /** Время приготовления в минутах */
    cooking_time: number;
    /** Показатели КБЖУ */
    nutritional_value: NutritionalValue;
    /** Прямая ссылка на изображение готового блюда */
    image_url: string;
};

/** Отдельный ингредиент в составе полного рецепта */
export type Ingredient = {
    /** Название продукта (например, «Куриное филе») */
    name: string;
    /** Числовое количество продукта */
    quantity: number;
    /** Единица измерения (например, «г», «мл», «шт.») */
    unit: string;
    /** Флаг необходимости склонять единицу измерения в зависимости от числа на фронтенде */
    pluralize: boolean;
};

// === СООБЩЕНИЯ В ЧАТЕ ===

/** Ответ LLM в случае ошибки генерации или отсутствия подходящих рецептов в базе */
export type LLMFail = {
    /** Идентификатор отправителя (всегда 'llm') */
    sender: Extract<Sides, 'llm'>;
    /** Тип ответа (всегда 'fail') */
    response_type: Extract<LLMResponseType, 'fail'>;
    /** Уникальный идентификатор сообщения в базе */
    message_id: number;
    /** Текст объяснения ошибки, разбитый на абзацы */
    message: string[];
};

/** Ответ LLM со списком подходящих превью-карточек рецептов (до 4 штук) */
export type LLMSuggestion = {
    /** Идентификатор отправителя (всегда 'llm') */
    sender: Extract<Sides, 'llm'>;
    /** Тип ответа (всегда 'suggestion') */
    response_type: Extract<LLMResponseType, 'suggestion'>;
    /** Уникальный идентификатор сообщения в базе */
    message_id: number;
    /** Сопроводительный текст от модели, разбитый на абзацы */
    message: string[];
    /** Список карточек-превью для выбора пользователем */
    options: RecipeOption[];
};

/** Ответ LLM с полной карточкой и пошаговой инструкцией выбранного рецепта */
export type LLMRecipe = {
    /** Идентификатор отправителя (всегда 'llm') */
    sender: Extract<Sides, 'llm'>;
    /** Тип ответа (всегда 'recipe') */
    response_type: Extract<LLMResponseType, 'recipe'>;
    /** Уникальный идентификатор сообщения в базе */
    message_id: number;
    /** Название блюда */
    name: string;
    /** Пошаговый текст рецепта и комментарии модели, разбитые на абзацы */
    message: string[];
    /** Время приготовления в минутах */
    cooking_time: number;
    /** Показатели КБЖУ */
    nutritional_value: NutritionalValue;
    /** Прямая ссылка на изображение блюда */
    image_url: string;
    /** Список необходимых ингредиентов с граммовками */
    ingredient_list: Ingredient[];
};

/** Объединенный тип любого ответа от языковой модели в ходе диалога */
export type LLMMessageResponse = LLMSuggestion | LLMRecipe | LLMFail;

/** Сообщение, отправленное пользователем */
export type UserMessage = {
    /** Идентификатор отправителя (всегда 'user') */
    sender: Extract<Sides, 'user'>;
    /** Уникальный идентификатор сообщения в базе */
    message_id: number;
    /** Исходный текст запроса пользователя */
    message: string;
};

/** Любое сообщение в истории переписки (и от пользователя, и от LLM) */
export type ChatHistoryMessage = LLMMessageResponse | UserMessage;

// === ЗАПРОСЫ И ОТВЕТЫ ДИАЛОГА ===

/** Запрос полной истории конкретного чата
 * POST /get-chat-details
*/
export type ChatDetailsRequest = {
    /** Идентификатор запрашиваемого чата */
    chat_id: number;
};

/** Ответ с метаданными чата и полной историей его сообщений */
export type ChatDetailResponse = {
    /** Идентификатор чата */
    chat_id: number;
    /** Название чата */
    name: string;
    /** Упорядоченный список всех сообщений в чате */
    messages: ChatHistoryMessage[];
};

/** Отправка нового текстового сообщения от пользователя в чат
 * POST /send-message
*/
export type ChatMessageRequest = {
    /** Идентификатор чата, в который отправляется сообщение */
    chat_id: number;
    /** Текст запроса пользователя */
    content: string;
};

/** Ответ сервера на новое сообщение пользователя (содержит только ответ LLM) */
export type ChatMessageResponse = {
    /** Сгенерированное ответное сообщение от модели */
    message: LLMMessageResponse;
};

/** Запрос на раскрытие полного рецепта при клике на карточку превью
 * POST /send-follow-up
*/
export type ChatFollowUpRequest = {
    /** Идентификатор текущего чата (нужен серверу, чтобы сохранить ответ в БД) */
    chat_id: number;
    /** Конкретный ID рецепта из базы данных */
    option_id: number;
};

/** Ответ сервера с полным рецептом после выбора карточки превью */
export type ChatFollowUpResponse = {
    /** Сгенерированное сообщение от модели (обычно LLMRecipe или LLMFail) */
    message: LLMMessageResponse;
};

// === АДМИН-ПАНЕЛЬ И ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ ===

/** Запрос детальной информации и статистики по конкретному пользователю
 * POST /get-user-details
*/
export type UserDetailsRequest = {
    /** Идентификатор целевого пользователя */
    user_id: number;
};

/** Детальная карточка пользователя для профиля и админ-панели */
export type UserDetailsResponse = {
    /** Уникальный идентификатор пользователя */
    user_id: number;
    /** Отображаемое имя (никнейм) пользователя */
    name: string;
    /** Текущая роль пользователя */
    role: Role;
    /** Дата и время регистрации (ISO-строка) */
    join_date: string;
    /** Дата и время последней активности (ISO-строка) */
    last_activity: string;
    /** Общее количество созданных пользователем чатов за все время */
    chats_total: number;
    /** Количество активных (неудаленных) чатов */
    active_chats: number;
    /** Общее количество отправленных сообщений за все время */
    messages_total: number;
    /** Количество сообщений за последние 7 дней */
    messages_weekly: number;
    /** Лог последних действий пользователя для ленты активности */
    last_activity_records: string[];
};

/** Запрос списка чатов конкретного пользователя с курсорной пагинацией (для админ-панели)
 * POST /get-user-chat-list
*/
export type UserChatsRequest = {
    /** Идентификатор пользователя, чьи чаты запрашиваются */
    user_id: number;
    /** Курсор пагинации: ID последнего загруженного чата (0 для первой страницы) */
    last_chat_id: number;
};

/** Ответ со списком чатов пользователя и их метриками для таблицы в админ-панели */
export type UserChatsResponse = {
    /** Массив чатов пользователя */
    chats: {
        /** Уникальный идентификатор чата */
        chat_id: number;
        /** Название чата */
        name: string;
        /** Дата и время создания чата (ISO-строка) */
        created_at: string;
        /** Дата и время последнего сообщения в чате (ISO-строка) */
        last_activity: string;
        /** Общее количество сообщений в этом чате */
        messages: number;
        /** Текущий статус чата ('active' или 'deleted') */
        status: ChatStatus;
    }[];
    /** Общее количество чатов пользователя в базе (для расчета пагинации) */
    records_total: number;
};

/** Запрос общей метрики зарегистрированных пользователей (идентификатор берется из user_cookie в заголовках)
 * POST /get-global-user-stats
*/
export type UsersGlobalRequest = Record<string, never>;

/** Ответ с общим числом пользователей и динамикой прироста */
export type UsersGlobalResponse = {
    /** Общее количество зарегистрированных пользователей */
    user_count: number;
    /** Процент прироста пользователей за расчетный период (7 дней) */
    growth_percent: number;
};

/** Запрос агрегированной статистики активности за выбранный период
 * POST /get-timed-global-stats
*/
export type GlobalStatsRequest = {
    /** Период выборки статистики в днях (например, 1, 3, 7, 30) */
    time_span: number;
};

/** Единичный блок метрики со значением и относительным изменением */
export type GlobalStatResponse = {
    /** Абсолютное значение показателя за выбранный период */
    count: number;
    /** Изменение показателя в процентах относительно предыдущего аналогичного периода */
    growth: number;
};

/** Сводка ключевых метрик платформы для карточек в шапке админ-панели */
export type GlobalStatsResponse = {
    /** Статистика активных пользователей */
    active_user_stats: GlobalStatResponse;
    /** Статистика созданных чатов */
    new_chat_stats: GlobalStatResponse;
    /** Статистика отправленных сообщений */
    new_message_stats: GlobalStatResponse;
};


/** Запрос сводной статистики пользователей с фильтрацией, сортировкой и поиском (админ-панель)
 * POST /get-timed-user-stats
*/
export type UserStatsRequest = {
    /** Период выборки статистики в днях (например, 1, 3, 7, 30) */
    time_span: number;
    /** Настройки сортировки по колонкам таблицы */
    filters: {
        /** Сортировка по имени пользователя */
        name: FilterOrder;
        /** Сортировка по общему числу чатов */
        chats_total: FilterOrder;
        /** Сортировка по числу активных чатов */
        active_chats: FilterOrder;
        /** Сортировка по общему числу сообщений */
        messages_total: FilterOrder;
        /** Сортировка по числу сообщений за выбранный период time_span */
        messages_period: FilterOrder;
        /** Сортировка по времени последней активности */
        last_activity: FilterOrder;
    };
    /** Курсор пагинации: ID последнего загруженного пользователя (0 для первой страницы) */
    last_user_id: number;
    /** Поисковая строка для фильтрации по имени пользователя */
    query: string;
};

/** Ответ со списком пользователей и их статистикой для таблицы в админ-панели */
export type UserStatsResponse = {
    /** Массив записей статистики по каждому пользователю */
    records: {
        /** Уникальный идентификатор пользователя */
        user_id: number;
        /** Отображаемое имя (никнейм) пользователя */
        name: string;
        /** Общее количество созданных пользователем чатов за все время */
        chats_total: number;
        /** Количество активных (неудаленных) чатов */
        active_chats: number;
        /** Общее количество отправленных сообщений за все время */
        messages_total: number;
        /** Количество сообщений за выбранный в запросе период time_span */
        messages_period: number;
        /** Дата и время последней активности пользователя (ISO-строка) */
        last_activity: string;
    }[];
    /** Общее количество записей, подходящих под условия поиска/фильтрации */
    records_total: number;
};

// === ГОСТЕВОЙ РЕЖИМ (STATELESS) ===

/** Отправка нового текстового сообщения от гостя (история хранится на клиенте в localStorage)
 * POST /send-guest-message
*/
export type GuestMessageRequest = {
    /** Текст текущего запроса гостя */
    content: string;
    /**
     * Предыдущие сообщения из localStorage для сохранения контекста диалога в LLM.
     * Можно передавать только последние N сообщений, чтобы не раздувать запрос.
     */
    history?: ChatHistoryMessage[];
};

/** Ответ сервера на сообщение гостя (идентичен обычному ответу) */
export type GuestMessageResponse = ChatMessageResponse;

/** Запрос гостя на раскрытие полного рецепта (без сохранения в БД)
 * POST /send-guest-follow-up
*/
export type GuestFollowUpRequest = Omit<ChatFollowUpRequest, 'chat_id'>;

/** Ответ сервера с полным рецептом для гостя */
export type GuestFollowUpResponse = ChatFollowUpResponse;
