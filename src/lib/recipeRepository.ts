import type { Recipe } from '@/types/nutrition';
const recipes=new Map<string,Recipe>();
export function rememberRecipe(recipe:Recipe){recipes.set(recipe.id,recipe);}
export function cachedRecipe(id:string){const recipe=recipes.get(id);if(recipe?.source==='spoonacular'&&(!recipe.fetchedAt||Date.now()-recipe.fetchedAt>=55*60000)){recipes.delete(id);return undefined;}return recipe;}
export function recipeLibrary(){return [...recipes.keys()].map(cachedRecipe).filter((r):r is Recipe=>!!r);}
export function clearRecipes(){recipes.clear();}
