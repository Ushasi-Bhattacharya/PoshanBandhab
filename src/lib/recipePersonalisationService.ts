import { invoke } from '@/lib/api';
import { validateRecipe } from '@/lib/allergyValidationService';
import type { Profile, Recipe } from '@/types/nutrition';
export function explainMatch(recipe: Recipe, profile: Profile, inventory: string[]) {
 const validation = validateRecipe(recipe,profile);
 if(!validation.allowed) return validation.reasons.join(' ');
 const used=recipe.ingredients.filter(i=>inventory.includes(i.name.toLowerCase())).length;
 return `${recipe.diets.includes(profile.diet)?`Matches your ${profile.diet.toLowerCase()} preference. `:''}${recipe.minutes<=profile.minutes?'Fits your preferred cooking time. ':''}${used} ingredient${used===1?'':'s'} in your kitchen. This explanation uses local rules, not AI.`;
}
export function createIntelligentRecipe(mode: 'generate'|'adapt'|'buddy', request:string, recipeId?:string, ingredient?:string) { return invoke<{recipe:Recipe;message:string;mode:string}>('recipe-intelligence',{mode,request,recipeId,ingredient}); }
