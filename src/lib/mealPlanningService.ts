import type { AppState, PlanMeal } from '@/types/nutrition';
import { getRecipe } from '@/constants/recipes';
import { validateRecipe } from '@/lib/allergyValidationService';
export function upsertMeal(state: AppState, meal: PlanMeal, replacingId?: string) {
 const recipe = getRecipe(meal.recipeId);
 if(!recipe || !recipe.instructions.length || !validateRecipe(recipe,state.profile).allowed) return { error: 'This recipe does not pass your current dietary exclusions.', plan: state.plan };
 const plan=state.plan.filter(m=>m.id!==replacingId && !(m.day===meal.day&&m.slot===meal.slot));
 return { error: null, plan: [...plan,meal] };
}
