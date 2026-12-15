import { z } from 'zod';

export const SidesSchema = z.enum(['user', 'llm']);
export type Sides = z.infer<typeof SidesSchema>;

export const ChatStatusSchema = z.enum(['active', 'deleted']);
export type ChatStatus = z.infer<typeof ChatStatusSchema>;

export const LLMResponseTypeSchema = z.enum(['suggestion', 'recipe', 'fail']);
export type LLMResponseType = z.infer<typeof LLMResponseTypeSchema>;

export const NutritionalValueSchema = z.object({
    calorie: z.number(),
    protein: z.number(),
    fat: z.number(),
    carbohydrate: z.number(),
});
export type NutritionalValue = z.infer<typeof NutritionalValueSchema>;

export const RecipeOptionSchema = z.object({
    optionId: z.number(),
    name: z.string(),
    cookingTime: z.number(),
    nutritionalValue: NutritionalValueSchema.nullable(),
    imageUrl: z.string().nullable(),
});
export type RecipeOption = z.infer<typeof RecipeOptionSchema>;

export const IngredientSchema = z.object({
    name: z.string(),
    quantity: z.number().nullable(),
    unit: z.string(),
    pluralize: z.boolean(),
});
export type Ingredient = z.infer<typeof IngredientSchema>;

export const LLMFailSchema = z.object({
    sender: z.literal('llm'),
    responseType: z.literal('fail'),
    messageId: z.number(),
    message: z.array(z.string()),
});
export type LLMFail = z.infer<typeof LLMFailSchema>;

export const LLMSuggestionSchema = z.object({
    sender: z.literal('llm'),
    responseType: z.literal('suggestion'),
    messageId: z.number(),
    message: z.array(z.string()),
    options: z.array(RecipeOptionSchema),
});
export type LLMSuggestion = z.infer<typeof LLMSuggestionSchema>;

export const LLMRecipeSchema = z.object({
    sender: z.literal('llm'),
    responseType: z.literal('recipe'),
    messageId: z.number(),
    name: z.string(),
    message: z.array(z.string()),
    cookingTime: z.number(),
    nutritionalValue: NutritionalValueSchema.nullable(),
    imageUrl: z.string().nullable(),
    ingredientList: z.array(IngredientSchema),
});
export type LLMRecipe = z.infer<typeof LLMRecipeSchema>;

export const LLMMessageResponseSchema = z.discriminatedUnion('responseType', [
    LLMSuggestionSchema,
    LLMRecipeSchema,
    LLMFailSchema,
]);
export type LLMMessageResponse = z.infer<typeof LLMMessageResponseSchema>;

export const UserMessageSchema = z.object({
    sender: z.literal('user'),
    messageId: z.number(),
    message: z.string(),
});
export type UserMessage = z.infer<typeof UserMessageSchema>;

export const ChatHistoryMessageSchema = z.union([
    LLMMessageResponseSchema,
    UserMessageSchema,
]);
export type ChatHistoryMessage = z.infer<typeof ChatHistoryMessageSchema>;
