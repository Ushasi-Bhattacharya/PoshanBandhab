# Poshan Bandhab initial workspace

## Implemented
This project started from a blank template, not an existing application. The current milestone is a local demonstration workspace. No backend, Spoonacular API key, external nutrition provider or OnSpace AI is configured. Demo recipes are neither Spoonacular-sourced nor professionally tested. All food photography is illustrative. There are no hardware integrations.

Recipe discovery, deterministic preference checks, saved recipes, individual or household servings, daily/weekly plans, grocery aggregation, manual inventory and wellness logging run locally. AI adaptation/generation and AI plating images are configuration states, not simulated generated outputs.

## Verified public references
- https://spoonacular.com/food-api/docs
- https://spoonacular.com/food-api/pricing
- https://spoonacular.com/food-api/console#Dashboard

Public documentation confirms findByIngredients parameters ingredients, number (1–100), ranking (1 maximum usage, 2 minimum missing) and ignorePantry. Full information must be fetched before ingredient validation. Current public pricing FAQ limits user-requested caching to one hour, requires deletion after access ends, explains point-based quotas and quota response headers. Account-specific subscription access and full licensing terms have not been verified. Search options and per-endpoint response contracts must be verified in full during live integration; do not assume all capabilities are included.

## Next integration milestone
1. Enable OnSpace Cloud and real user authentication with per-user data isolation.
2. Store SPOONACULAR_API_KEY only in Cloud secrets, never VITE variables or localStorage.
3. Add an authenticated, allowlisted serverless proxy. Bound result counts and supported filters, redact secrets, handle provider 401/402/429/5xx errors. Monitor X-API-Quota-Request and X-API-Quota-Used where supplied. Deduplicate requests and cache no longer than one hour, subject to actual licensing.
4. Normalize provider data into Recipe with complete ingredients, explicit provenance, instruction availability and nutrition provenance. Do not persist unbounded provider-response copies in meal plans; retain references and re-fetch according to licensing.
5. Replace demo discovery with complexSearch, findByIngredients and full information retrieval. Safety validation must complete before any card or recommendation is displayed; block unknown ingredients for allergy users.
6. Add OnSpace AI through server-side integration after loading platform guidance. Validate generated structured outputs deterministically, including substitutions and the final adapted recipe. Use reliable nutrient data or report unavailable values.
7. Use the same services for dashboard, Studio, NutriBuddy, meal alternatives and plating. Individual meal changes must update only that slot and recompute grocery needs.

## Safety limitations
The local validator uses conservative ingredient-name aliases plus demo ingredient metadata. It is not a comprehensive medical-grade allergen ontology and does not infer hidden ingredients, packaged ingredient composition or cross-contamination. Live ingestion requires a maintained allergen taxonomy and a verified ingredient completeness gate. Diet flags alone are never a safety guarantee. Generic textual exclusions cannot replace clinical allergy advice.

## Workflow review checklist
- Save dietary exclusions, then confirm incompatible recipes are absent and direct detail links are blocked.
- Search name or ingredients; rank most used / fewest missing; open details and scale servings.
- Add a recipe to a specific date and slot; replace only that slot; confirm other meals persist.
- Confirm duplicate ingredients sum across meals and matching inventory quantities subtract once.
- Change servings or inventory and confirm grocery requirements recalculate.
- Open recipe-based plating: confirm templates mention only recipe ingredients and stock image is labelled illustrative.
- Verify all AI and live API surfaces clearly communicate configuration status.
- Reload and confirm local persistence; inspect mobile navigation and forms.

No automated test runner, browser execution or live provider credentials were available during this milestone. Live API, nutrition accuracy and end-to-end network workflows remain untested until connected.
