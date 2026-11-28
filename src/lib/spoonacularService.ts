// Initial workspace: live provider is intentionally not configured.
// Never add a Spoonacular key to client code or VITE_ environment variables.
export const PROVIDER_STATUS = { connected: false, message: 'Spoonacular is not configured. These are demonstration recipes, not live API results.' };
export const SPOONACULAR_ENDPOINTS = { search: '/recipes/complexSearch', ingredients: '/recipes/findByIngredients', information: '/recipes/{id}/information', substitutions: '/food/ingredients/substitutes', nutrition: '/recipes/{id}/nutritionWidget.json', analysis: '/recipes/analyze' };
export const PROVIDER_CACHE_MAX_AGE_MS = 60 * 60 * 1000;
