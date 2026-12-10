
import { context } from '../_shared/auth.ts';

import {
  json,
  corsHeaders,
  AppError,
} from '../_shared/cors.ts';

import {
  discover,
  information,
} from '../_shared/discovery.ts';

import { generate } from '../_shared/intelligence.ts';
import { buddyIntent } from '../_shared/buddyIntent.ts';

import {
  spoon,
  configured,
} from '../_shared/provider.ts';

import { validateRecipe } from '../_shared/dietary.ts';

import type { Recipe } from '../_shared/model.ts';

Deno.serve(async req => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    if (req.method !== 'POST') {
      throw new AppError(405, 'Use POST.');
    }

    const { db, user, state } = await context(req);

    const body = await req.json() as {
      mode: string;
      request: string;
      recipeId?: string;
      ingredient?: string;
    };

    if (
      !['generate', 'adapt', 'buddy'].includes(body.mode) ||
      typeof body.request !== 'string' ||
      !body.request.trim() ||
      body.request.length > 2000
    ) {
      throw new AppError(
        400,
        'Choose a mode and enter a request under 2,000 characters.'
      );
    }

    let base: Recipe | undefined;
    let suggestions: string[] | undefined;

    // Adapt an existing recipe.
    if (body.mode === 'adapt') {
      if (/^spoon-\d+$/.test(body.recipeId || '')) {
        base = await information(body.recipeId!);
      } else {
        const { data, error } = await db
          .from('intelligent_recipes')
          .select('recipe')
          .eq(
            'id',
            (body.recipeId || '').replace('ai-', '')
          )
          .eq('user_id', user.id)
          .maybeSingle();

        if (error || !data) {
          throw new AppError(
            404,
            'Choose an existing recipe to adapt.'
          );
        }

        base = data.recipe as Recipe;
      }

      if (body.ingredient) {
        const raw = await spoon<{
          substitutes?: string[];
        }>(
          '/food/ingredients/substitutes',
          {
            ingredientName: body.ingredient.slice(0, 100),
          }
        );

        suggestions = raw.substitutes;
      }
    }

    // NutriBuddy: search Spoonacular when configured.
    // If it is not configured, Gemini can still generate
    // an original recipe using the user's saved context.
    if (body.mode === 'buddy' && configured()) {
      const intent = await buddyIntent(
        body.request,
        state
      );

      const found = await discover(
        intent,
        state.profile
      );

      const candidate = found.recipes[0];

      if (candidate) {
        return json({
          recipe: candidate,

          message:
            `Retrieved from Spoonacular and checked against ` +
            `your saved exclusions. Ready in ${candidate.minutes} ` +
            `minutes; ` +
            `${candidate.ingredients.filter(i =>
              state.inventory.some(p =>
                i.name.toLowerCase().includes(
                  p.name.toLowerCase()
                )
              )
            ).length} ingredient names match your kitchen. ` +
            'Review quantities and product labels before cooking.',

          mode: 'retrieved',
        });
      }
    }

    // Generate a new recipe or adapt the selected recipe.
    const recipe = await generate(
      state,
      body.request,
      base,
      suggestions
    );

    // Final server-side dietary validation.
    const check = validateRecipe(
      recipe,
      state.profile
    );

    if (!check.allowed) {
      throw new AppError(
        422,
        check.reasons.join(' ')
      );
    }

    // Save the AI recipe privately.
    const { error } = await db
      .from('intelligent_recipes')
      .insert({
        id: recipe.id.replace('ai-', ''),
        user_id: user.id,
        recipe,
      });

    if (error) {
      throw new AppError(
        500,
        'Recipe generated but could not be saved. Please retry.'
      );
    }

    return json({
      recipe,

      message:
        'AI recipe created and ingredient-checked. It is untested; ' +
        'review labels, cooking instructions and nutritional provenance.',

      mode: recipe.source,
    });

  } catch (error) {
    const e = error instanceof AppError
      ? error
      : new AppError(
          500,
          'Recipe intelligence could not complete this request.'
        );

    console.error(
      'Recipe intelligence error',
      e.status,
      e.message
    );

    return json(
      { error: e.message },
      e.status
    );
  }
});
