import type { Recipe } from '@/types/nutrition';
export function getNutritionStatus(recipe: Recipe) { return { available: false, provenance: recipe.source === 'demo' ? 'Demonstration recipe' : 'Unavailable', message: 'Reliable nutrient data is not available for this recipe. Calories, macros, vitamins and minerals have not been calculated.' }; }
