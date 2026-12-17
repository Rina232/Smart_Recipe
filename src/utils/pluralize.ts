export interface PluralForms {
    one: string;
    few: string;
    many: string;
    other?: string;
}

const ruPluralRules = new Intl.PluralRules('ru-RU');

const UNIT_PLURALS: Record<string, PluralForms> = {
    'штука': { one: 'штука', few: 'штуки', many: 'штук', other: 'штуки' },
    'шт': { one: 'шт.', few: 'шт.', many: 'шт.', other: 'шт.' },
    'зубчик': { one: 'зубчик', few: 'зубчика', many: 'зубчиков', other: 'зубчика' },
    'ломтик': { one: 'ломтик', few: 'ломтика', many: 'ломтиков', other: 'ломтика' },
    'кусок': { one: 'кусок', few: 'куска', many: 'кусков', other: 'куска' },
    'веточка': { one: 'веточка', few: 'веточки', many: 'веточек', other: 'веточки' },
    'лист': { one: 'лист', few: 'листа', many: 'листов', other: 'листа' },
    'пучок': { one: 'пучок', few: 'пучка', many: 'пучков', other: 'пучка' },
    'стакан': { one: 'стакан', few: 'стакана', many: 'стаканов', other: 'стакана' },
    'банка': { one: 'банка', few: 'банки', many: 'банок', other: 'банки' },
    'упаковка': { one: 'упаковка', few: 'упаковки', many: 'упаковок', other: 'упаковки' },
    'щепотка': { one: 'щепотка', few: 'щепотки', many: 'щепоток', other: 'щепотки' },
};

export function pluralize(count: number, forms: PluralForms): string {
    const rule = ruPluralRules.select(Math.abs(count));
    if (rule === 'one' || rule === 'few' || rule === 'many') {
        return forms[rule];
    }
    return forms.other ?? forms.few;
}

export function pluralizeUnit(count: number, unit: string): string {
    const normalized = unit.trim().toLowerCase();
    const forms = UNIT_PLURALS[normalized];
    if (!forms) return unit;
    return pluralize(count, forms);
}
