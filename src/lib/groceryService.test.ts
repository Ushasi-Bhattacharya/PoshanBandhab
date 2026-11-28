import { afterEach, describe, expect, it } from 'vitest';
import { buildGroceries } from '@/lib/groceryService';
import { upsertMeal } from '@/lib/mealPlanningService';
import { clearRecipes, rememberRecipe } from '@/lib/recipeRepository';
import { RECIPES } from '@/constants/recipes';
import { EMPTY_WORKSPACE } from '@/constants/workspace';
import type { PlanMeal } from '@/types/nutrition';
const meals:PlanMeal[]=[{id:'one',day:'2026-11-28',slot:'Lunch',recipeId:'khichdi',servings:2},{id:'two',day:'2026-11-28',slot:'Dinner',recipeId:'khichdi',servings:2}];
afterEach(clearRecipes);
describe('meal-to-grocery regression checks',()=>{
 it('combines duplicate ingredients and subtracts inventory once',()=>{rememberRecipe(RECIPES[1]);const list=buildGroceries(meals,[{id:'rice',name:'rice',amount:100,unit:'g',category:'Grains'}],EMPTY_WORKSPACE.profile);const rice=list.find(i=>i.name==='rice');expect(rice?.required).toBe(240);expect(rice?.remaining).toBe(140);expect(list.filter(i=>i.name==='rice')).toHaveLength(1);});
 it('converts compatible mass quantities',()=>{rememberRecipe(RECIPES[1]);const rice=buildGroceries(meals,[{id:'rice',name:'rice',amount:0.1,unit:'kg',category:'Grains'}],EMPTY_WORKSPACE.profile).find(i=>i.name==='rice');expect(rice?.remaining).toBe(140);});
 it('excludes incompatible recipes from shopping',()=>{rememberRecipe(RECIPES[1]);expect(buildGroceries(meals,[],{...EMPTY_WORKSPACE.profile,dislikes:'rice'})).toEqual([]);});
 it('replaces one meal without regenerating another slot',()=>{rememberRecipe(RECIPES[1]);rememberRecipe(RECIPES[0]);const result=upsertMeal({...EMPTY_WORKSPACE,plan:meals},{...meals[0],recipeId:'bowl'},'one');expect(result.error).toBeNull();expect(result.plan.find(m=>m.id==='two')).toEqual(meals[1]);expect(result.plan.find(m=>m.id==='one')?.recipeId).toBe('bowl');});
});
