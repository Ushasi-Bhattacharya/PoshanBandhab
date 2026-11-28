import { buildGroceries } from '@/lib/groceryService';
import { upsertMeal } from '@/lib/mealPlanningService';
import { clearRecipes, rememberRecipe, recipeLibrary } from '@/lib/recipeRepository';
import { RECIPES } from '@/constants/recipes';
import { EMPTY_WORKSPACE } from '@/constants/workspace';
import type { PlanMeal } from '@/types/nutrition';

export interface RegressionCheck { name: string; passed: boolean; }

/** Explicitly invoked development checks; no test-runner dependency or automatic execution. */
export function runGroceryRegressionChecks(): RegressionCheck[] {
 const previousRecipes = recipeLibrary();
 rememberRecipe(RECIPES[1]);
 rememberRecipe(RECIPES[0]);
 const meals: PlanMeal[] = [
  { id: 'one', day: '2026-11-28', slot: 'Lunch', recipeId: 'khichdi', servings: 2 },
  { id: 'two', day: '2026-11-28', slot: 'Dinner', recipeId: 'khichdi', servings: 2 },
 ];
 const list = buildGroceries(meals, [{ id: 'rice', name: 'rice', amount: 100, unit: 'g', category: 'Grains' }], EMPTY_WORKSPACE.profile);
 const rice = list.find(item => item.name === 'rice');
 const converted = buildGroceries(meals, [{ id: 'rice', name: 'rice', amount: 0.1, unit: 'kg', category: 'Grains' }], EMPTY_WORKSPACE.profile).find(item => item.name === 'rice');
 const excluded = buildGroceries(meals, [], { ...EMPTY_WORKSPACE.profile, dislikes: 'rice' });
 const replaced = upsertMeal({ ...EMPTY_WORKSPACE, plan: meals }, { ...meals[0], recipeId: 'bowl' }, 'one');
 const checks: RegressionCheck[] = [
  { name: 'Combine duplicate ingredients and subtract inventory once', passed: rice?.required === 240 && rice.remaining === 140 && list.filter(item => item.name === 'rice').length === 1 },
  { name: 'Convert compatible mass quantities', passed: converted?.remaining === 140 },
  { name: 'Exclude incompatible recipes from shopping', passed: excluded.length === 0 },
  { name: 'Replace one meal without changing another slot', passed: replaced.error === null && JSON.stringify(replaced.plan.find(meal => meal.id === 'two')) === JSON.stringify(meals[1]) && replaced.plan.find(meal => meal.id === 'one')?.recipeId === 'bowl' },
 ];
 clearRecipes();
 previousRecipes.forEach(rememberRecipe);
 return checks;
}
