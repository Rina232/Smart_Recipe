const SHORT_MONTHS_RU = [
    'Янв.',
    'Фев.',
    'Мар.',
    'Апр.',
    'Май',
    'Июн.',
    'Июл.',
    'Авг.',
    'Сен.',
    'Окт.',
    'Ноя.',
    'Дек.',
];

const FULL_MONTHS_GENITIVE_RU = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
];

export function pluralizeRu(value: number, forms: [string, string, string]): string {
    const abs = Math.abs(value) % 100;
    const lastDigit = abs % 10;

    if (abs > 10 && abs < 20) return forms[2];
    if (lastDigit > 1 && lastDigit < 5) return forms[1];
    if (lastDigit === 1) return forms[0];
    return forms[2];
}

export function toDate(value: unknown): Date | null {
    if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
    if (typeof value === 'string' || typeof value === 'number') {
        const parsed = new Date(value);
        return Number.isNaN(parsed.getTime()) ? null : parsed;
    }
    return null;
}

export function formatAbsoluteCaptionDate(date: Date): string {
    const day = date.getDate();
    const month = SHORT_MONTHS_RU[date.getMonth()];
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${day} ${month} ${year}, ${hours}:${minutes}`;
}

export function formatFullJoinedDate(value: unknown): string {
    const date = toDate(value);
    if (!date) return '—';

    const day = date.getDate();
    const month = FULL_MONTHS_GENITIVE_RU[date.getMonth()];
    const year = date.getFullYear();

    return `${day} ${month} ${year}`;
}

export function formatRelativeDateWithCaption(value: unknown): {
    display: string;
    caption: string;
} {
    const date = toDate(value);
    if (!date) return { display: '—', caption: '' };

    const caption = formatAbsoluteCaptionDate(date);
    const diffMs = Math.max(0, Date.now() - date.getTime());
    const seconds = Math.floor(diffMs / 1000);

    if (seconds < 60) {
        const word = pluralizeRu(seconds, ['секунду', 'секунды', 'секунд']);
        return { display: `${seconds} ${word} назад`, caption };
    }

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) {
        const word = pluralizeRu(minutes, ['минуту', 'минуты', 'минут']);
        return { display: `${minutes} ${word} назад`, caption };
    }

    const hours = Math.floor(minutes / 60);
    if (hours < 24) {
        const word = pluralizeRu(hours, ['час', 'часа', 'часов']);
        return { display: `${hours} ${word} назад`, caption };
    }

    const days = Math.floor(hours / 24);
    if (days < 30) {
        const word = pluralizeRu(days, ['день', 'дня', 'дней']);
        return { display: `${days} ${word} назад`, caption };
    }

    const months = Math.floor(days / 30);
    if (months < 12) {
        const word = pluralizeRu(months, ['месяц', 'месяца', 'месяцев']);
        return { display: `${months} ${word} назад`, caption };
    }

    return {
        display: caption,
        caption,
    };
}
