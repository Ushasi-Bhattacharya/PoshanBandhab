import { validateRecipe } from '@/lib/allergyValidationService';
import type { Profile, Recipe } from '@/types/nutrition';
export function explainMatch(recipe: Recipe, profile: Profile, inventory: string[]) {
 const validation = validateRecipe(recipe,profile);
 if(!validation.allowed) return validation.reasons.join(' ');
 const used=recipe.ingredients.filter(i=>inventory.includes(i.name.toLowerCase())).length;
 return `${recipe.diets.includes(profile.diet)?`Matches your ${profile.diet.toLowerCase()} preference. `:''}${recipe.minutes<=profile.minutes?'Fits your preferred cooking time. ':''}${used} ingredient${used===1?'':'s'} in your kitchen. This explanation uses local rules, not AI.`;
}
export const AI_CONFIGURATION_MESSAGE = 'AI recipe adaptation and generation are not connected. No recipe or nutrition values will be invented. Connect OnSpace Cloud and OnSpace AI to enable this feature.';
