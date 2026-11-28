# Poshan Bandhab — secure recipe intelligence milestone

## Implemented architecture
- The existing React workspace is preserved; live data replaces demonstration discovery. Email/password login and four-digit email OTP registration use one persistent PKCE Supabase-compatible browser client. Google/Apple OAuth were not added.
- Authenticated users have private `nutrition_workspaces`, `intelligent_recipes`, and `recipe_plating_images` tables. Each has RLS and separate authenticated select/insert/update/delete policies; no anonymous access policies exist. These policies were inspected through SQL after creation.
- Workspace JSON contains manual preferences, inventory, wellness logs and meal/favourite references, not cached Spoonacular recipe bodies. A revision-checked database function prevents silent whole-workspace overwrites. Pending changed sections are merged after conflicts; overlapping changes to the same section retain the pending local section, with a visible notification. Polling runs every 15 seconds, not Realtime.
- Manual inventory begins empty. Legacy device-only demonstration data is not silently imported into a new account. Cloud writes are queued in memory, not localStorage; pending edits can be lost if the tab is forcibly closed. The interface shows Saving/Synced/Offline states and warns on page exit with pending changes.

## Credentials and server boundary
`SPOONACULAR_API_KEY` is read only through `Deno.env.get` in `supabase/functions/_shared/provider.ts`. OnSpace AI uses injected `ONSPACE_AI_API_KEY` and `ONSPACE_AI_BASE_URL` only in Edge Function shared code. Client code contains none of these secret names or direct `api.spoonacular.com` calls, as confirmed by source-pattern searches. No third-party keys, service-role credentials, provider URLs containing keys, or raw provider error bodies are logged or returned to the browser.

The browser uses only automatically supplied `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The latter is a public project key, not a third-party or privileged secret. Authentication tokens persist through the existing browser auth client, as required for sessions and PKCE.

All functions handle CORS OPTIONS first. They verify the user's JWT, load the canonical private workspace and avoid trusting browser-supplied dietary exclusions. Client invocation uses `supabase.functions.invoke`; HTTP error bodies are read to show actionable errors.

### Edge Functions
1. `spoonacular`: authenticated allowlisted status, search, information, validate and substitution actions. It is not a general URL proxy.
2. `recipe-intelligence`: original generation, contextual adaptation, and NutriBuddy intent extraction followed by live discovery. If discovery finds no compatible result, generation can run; provider outages/quota errors are not silently disguised as missing results.
3. `recipe-plating`: retrieves and revalidates the canonical recipe, generates an ingredient-grounded image, uploads it server-side to private storage, and returns a one-hour signed URL. The interface includes recent private image history and fresh signed links.

## Discovery, caching and quota behaviour
Complex search supports keywords/name, cuisine, meal type, time, dietary exclusions, intolerance mapping, included ingredients, maximum calories and minimum protein. Ingredient-only searches use findByIngredients with maximum-used or minimum-missing ranking. They load a bounded pool of eight candidates; complex search pages contain four candidates. Full recipe information is fetched and normalized before cards are displayed. Additional candidates are withheld when dietary, ingredient or time validation fails. Recipe instructions, prep/cooking time, servings, source attribution and available nutrients are displayed without inventing missing values.

Server requests are deduplicated and serialized with a conservative delay in each runtime instance. User-requested responses are cached in memory for 55 minutes. Original retrieval timestamps are retained through normalization so cache hits do not reset provider-data age. Client repository and query caches expire provider records using their original timestamps; expired or unavailable meal references do not contribute to groceries. Favourites and plans retain IDs rather than indefinite response copies.

Quota request/used/remaining headers are reported when supplied. HTTP 402 stops requests until the next UTC day in the affected instance; 429 observes a bounded Retry-After delay. Credential/entitlement failures and network errors show explicit messages. Cache, deduplication, throttling and quota observations are instance-local, not a distributed global limiter or authoritative billing audit. Subscription entitlement is determined by actual endpoint responses, never assumed from the configured key. The Connections page distinguishes a configured secret from verified API access and links to the account dashboard.

Provider caches are ephemeral and not written to PostgreSQL. Provider data must not be retained after API access ends; revoke access and clear platform/browser cached data as required by the provider terms. Confirm commercial licensing, attribution and derivative-work rights before distributing AI adaptations of external recipes.

## AI and nutrition transparency
OnSpace AI uses `google/gemini-3-flash-preview` for text and `google/gemini-2.5-flash-image` for plating. Structured recipe output is schema-validated, and nutrition fields from the language model are neither requested nor accepted.

Recipe context includes saved diet, allergies, disliked ingredients, mood, inventory, cuisine, cooking time, servings, budget, experience and saved recipe references. Substitution adaptations retrieve Spoonacular candidates and assess them in recipe context; the resulting recipe is revalidated. AI outputs are stored privately and clearly labelled AI-generated or AI-adapted and untested. Generated recipes are not attributed to Spoonacular.

Spoonacular ingredient analysis is attempted for generated/adapted recipes. Nutrient values are shown only when complete positive-ID ingredient coverage, ingredient-name matches and nutrient data can be established. Otherwise the limitation is displayed. Labels distinguish provider-reported, recalculated and ingredient-based estimated nutrients. Totals in Nutrition Insights are planned household totals with coverage counts, not actual individual intake, medical targets or measured consumption.

## Dietary safety
One shared deterministic validator is imported by both browser and Edge Functions. It checks completeness, positive quantities/servings, exclusions, known allergen aliases, dietary contradictions, instructions and substitution text, and provider-data expiry. Allergy profiles block unverified compound ingredients using a conservative simple-ingredient allowlist. Compound ingredients referenced by cooking instructions also fail closed. This can produce false positives and is not a medically comprehensive allergen ontology or independent verification of every provider assertion.

Unknown or blocked references remain visible in the planner with refresh/remove actions; they are not deleted silently. Meal addition revalidates server-side. Grocery aggregation uses only currently available recipes passing the active profile. Ingredient names are normalized, duplicates summed before inventory subtraction, and compatible mass/volume units converted. Density, cups/spoons and package conversions are not guessed. Changing one meal updates only its date/slot.

Product labels, packaged-food composition, hidden ingredients and cross-contamination remain the user's responsibility. AI images can contain visual hallucinations; the interface explicitly warns to inspect them and use only the written recipe ingredients. A prompt is not proof of image fidelity or a tested dish. No hardware, IoT or wearable integrations were introduced.

## Public references
- https://spoonacular.com/food-api/docs
- https://spoonacular.com/food-api/pricing
- https://spoonacular.com/food-api/console#Dashboard

The official pricing FAQ was retrieved during development and confirms one-hour maximum user-requested caching, point-based quotas, quota headers, and exhausted free-plan HTTP 402 behaviour. Account-specific endpoint entitlements, commercial licensing and paid overage settings still require checking the user's dashboard and current terms.

## Verification and remaining live checks
Completed: source inspection, credential-boundary pattern searches, RLS creation/inspection, server/client contract review, and regression test creation. No browser automation or command-execution tool was available. Live network requests and deployed Edge Function logs were not verified in this session. Do not interpret this milestone as a completed live API or end-to-end acceptance test.

Tests supplied:
- `supabase/functions/_shared/dietary_test.ts`: completeness, allergen aliases, unknown compounds, instructions, exclusions, substitutions, dietary contradictions and expiry.
- `supabase/functions/_shared/normalize_test.ts`: original retrieval timestamps, ingredient quantity completeness, explicit unknown units, and nutrition provenance.
- `src/lib/groceryService.checks.ts`: dependency-free, explicitly invoked checks for duplicate aggregation, inventory subtraction, compatible unit conversion, exclusion filtering and single-slot replacement. It exports `runGroceryRegressionChecks()` and restores the recipe repository after checking.

Run the Edge Function tests with Deno development tooling. Invoke `runGroceryRegressionChecks()` explicitly in a development harness to obtain named pass/fail results; no external test runner is required. These checks have not been executed in this editor session. Do not run them against live user records.

### Live acceptance checklist
1. Register with email, receive a four-digit code, verify/set a password, sign out and sign back in; confirm a refresh restores the session.
2. Sign in as two different users and verify private profiles/inventory/plans/images do not cross account boundaries. Confirm an anonymous function call is rejected.
3. Save dietary preferences and wait for Synced. Search a dish and ingredients; test both ingredient rankings and controlled pages. Verify unknown compounds are withheld for allergy profiles.
4. Open recipe information and verify source attribution, quantities, cooking steps and nutrient provenance. Observe actual provider quota headers and active-plan 401/402/403/429 behaviour without generating excessive requests.
5. Adapt a recipe with a missing ingredient and generate an original; confirm unsafe output is blocked and incomplete nutrition stays unavailable.
6. Add meals to multiple slots, replace one, change servings and check duplicate grocery totals/inventory subtraction. Change exclusions and verify blocked meals are excluded from groceries without deleting references.
7. Open the same account in another tab/device; verify polling, revision conflicts, pending edits and Offline/Synced feedback.
8. Generate plating imagery, inspect ingredient fidelity, reload and reopen private history. Confirm signed links expire and private storage cannot be read by another account.
9. Check mobile navigation, visible form errors, loading/empty states, provider outages and cache expiry. No external API secret should appear in browser requests, bundles or logs.
