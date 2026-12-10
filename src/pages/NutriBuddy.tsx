
import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';
import { toast } from 'sonner';

import { useApp } from '@/stores/AppStore';
import { createIntelligentRecipe } from '@/lib/recipePersonalisationService';
import { validateRecipe } from '@/lib/allergyValidationService';

import PageHeading from '@/components/features/PageHeading';
import BuddyForm from '@/components/forms/BuddyForm';
import RecipeCard from '@/components/features/RecipeCard';

import type { Recipe } from '@/types/nutrition';

interface Message {
  id: string;
  role: 'user' | 'buddy';
  text: string;
  recipe?: Recipe;
}

export default function NutriBuddy() {
  const { state, remember, syncStatus } = useApp();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'buddy',
      text:
        'Hello! Tell me what you would like to cook, what ingredients ' +
        'you have, or what kind of meal you feel like having. I can use ' +
        'your saved preferences, mood and kitchen inventory to help ' +
        'find or create a recipe. I will check the recipe against your ' +
        'saved dietary exclusions, but you should always review ' +
        'ingredient labels yourself.'
    }
  ]);

  const mutation = useMutation({
    mutationFn: (text: string) =>
      createIntelligentRecipe('buddy', text),

    onSuccess: data => {
      remember(data.recipe);

      setMessages(previous => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'buddy',
          text: data.message,
          recipe: data.recipe
        }
      ]);
    },

    onError: (error: Error) => {
      toast.error(error.message);

      setMessages(previous => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: 'buddy',
          text:
            `I could not complete that request. ${error.message} ` +
            'You can try describing the ingredients or dish more clearly.'
        }
      ]);
    }
  });

  const send = (text: string) => {
    if (mutation.isPending || syncStatus !== 'Synced') {
      toast.info(
        'Please wait until the current request and workspace save are complete.'
      );
      return;
    }

    setMessages(previous => [
      ...previous,
      {
        id: crypto.randomUUID(),
        role: 'user',
        text
      }
    ]);

    mutation.mutate(text);
  };

  return (
    <>
      <PageHeading
        title="A little guidance in your kitchen."
        description="Tell NutriBuddy what you have, what you fancy, or what you would like to cook."
        eyebrow="NutriBuddy"
      />

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_300px]">

        <section className="panel overflow-hidden">

          <div className="flex items-center gap-3 border-b p-5">
            <Sprout className="text-primary" />

            <div>
              <h2 className="section-title">NutriBuddy</h2>

              <p className="text-sm text-muted-foreground">
                Gemini AI · Spoonacular recipe discovery ·
                Dietary validation
              </p>
            </div>
          </div>

          <div
            className="max-h-[640px] min-h-[340px] space-y-4 overflow-y-auto p-5"
            aria-live="polite"
          >
            {messages.map(message => (
              <div
                key={message.id}
                className={`max-w-[95%] rounded-xl p-4 ${
                  message.role === 'user'
                    ? 'ml-auto bg-primary text-primary-foreground'
                    : 'border bg-background'
                }`}
              >
                <p className="mb-2 text-sm font-bold">
                  {message.role === 'user' ? 'You' : 'NutriBuddy'}
                </p>

                <p className="text-base leading-relaxed">
                  {message.text}
                </p>

                {message.recipe &&
                  validateRecipe(message.recipe, state.profile).allowed && (
                    <div className="mt-4 max-w-sm">
                      <RecipeCard recipe={message.recipe} />
                    </div>
                  )}
              </div>
            ))}

            {mutation.isPending && (
              <div
                role="status"
                className="rounded-xl border bg-background p-4"
              >
                <p className="font-semibold">NutriBuddy is working…</p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Understanding your request, searching for suitable
                  recipes and checking dietary restrictions. Original
                  recipe generation may take a little longer.
                </p>
              </div>
            )}
          </div>

          <BuddyForm
            onSend={send}
            disabled={
              mutation.isPending ||
              syncStatus !== 'Synced'
            }
          />

        </section>

        <aside className="panel p-5">

          <h2 className="section-title">
            Start with what you have
          </h2>

          <p className="mt-3 leading-relaxed text-muted-foreground">
            Your saved kitchen inventory, dietary preferences and
            exclusions are included automatically. NutriBuddy offers
            recipe assistance, not medical advice.
          </p>

          <div className="mt-4 space-y-3">
            {[
              'A quick comforting rice and pea dinner',
              'A budget-friendly vegetarian lunch',
              'Use my leftovers in a simple meal',
              'Suggest something using my kitchen inventory',
              'I would like a simple breakfast idea'
            ].map(s => (
              <button
                className="btn-secondary w-full text-left"
                disabled={mutation.isPending}
                key={s}
                onClick={() => send(s)}
              >
                {s}
              </button>
            ))}
          </div>

          <Link
            to="/inventory"
            className="btn-secondary mt-5"
          >
            Edit kitchen inventory
          </Link>

          <div className="mt-6 border-t pt-4">
            <h3 className="text-sm font-semibold">
              How NutriBuddy works
            </h3>

            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Gemini interprets your request.</li>
              <li>Spoonacular searches for suitable recipes.</li>
              <li>Gemini can create an original recipe when needed.</li>
              <li>Dietary restrictions are checked before returning it.</li>
            </ol>
          </div>

        </aside>
      </div>
    </>
  );
}
