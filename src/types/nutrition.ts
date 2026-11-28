export interface Ingredient { name: string; amount: number; unit: string; category: string; allergens: string[]; }
export interface Recipe { id: string; title: string; description: string; image: string; minutes: number; servings: number; cuisine: string; meal: string; diets: string[]; ingredients: Ingredient[]; instructions: string[]; complete: boolean; source: 'demo' | 'spoonacular' | 'ai-adapted' | 'ai-generated'; }
export interface Profile { name: string; diet: string; allergies: string[]; dislikes: string; servings: number; minutes: number; cuisine: string; }
export interface PlanMeal { id: string; day: string; slot: string; recipeId: string; servings: number; }
export interface InventoryItem { id: string; name: string; amount: number; unit: string; category: string; }
export interface JournalEntry { id: string; date: string; mood: string; note: string; sleep: number; activity: number; }
export interface AppState { profile: Profile; mood: string; water: Record<string, number>; saved: string[]; inventory: InventoryItem[]; plan: PlanMeal[]; journal: JournalEntry[]; checked: string[]; }
