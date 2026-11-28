import type { Recipe } from '@/types/nutrition';
export function getNutritionStatus(recipe:Recipe){return {available:!!recipe.nutrition?.nutrients.length,provenance:recipe.nutrition?.provenance||'Unavailable',message:recipe.nutrition?.message||recipe.nutritionMessage||'Reliable nutrient data is not available. No values have been invented.'};}
