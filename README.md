# Clara

**Understand food labels in simple words.**

Clara explains the ingredient list on packaged food. Take a photo of the list, check that the text was read correctly, and see what each ingredient is, why it is used and what to look out for, with the source.

> **Status:** early development. You can type an ingredient list and get the full result. Reading a photo is not built yet.

## The problem

People often buy packaged food without understanding the ingredient list. Scientific names and additive numbers need knowledge most of us don't have.

## Version 1: food labels

- Take or upload a photo of an ingredient list, or type it
- Check and correct the text before seeing the result
- See allergens, sources of added sugar, additives and cautions
- Tap any ingredient for details, the original text and the source
- English first, with the app ready for Hindi and Gujarati

Not in version 1: other documents, shopper accounts, payments and a native app.

## What Clara will not do

- Call a product "safe", "good" or "bad", or give it a score
- Guess. If an ingredient is not in the database, Clara says "not enough information"
- Invent a source

## How it works

1. The user takes a photo of the ingredient list.
2. A vision-capable AI model reads the text. This is the only job AI does.
3. The user checks and corrects the text.
4. Clara matches each ingredient with its own database.
5. Clara builds the explanation from those records.

## Tech stack

| Part | Choice |
|---|---|
| App | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Languages | next-intl |
| Tests | Vitest, Playwright |
| Database | PostgreSQL, Prisma |
| AI (later step) | AI SDK, with the platform chosen in the admin area |

## Getting started

Requires Node.js 22.18 or newer and PostgreSQL.

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
createdb clara
createdb clara_test
cp .env.example .env      # then replace YOUR_USER with your PostgreSQL user
npm run db:migrate        # creates the tables
npm run db:seed           # adds the starting ingredients
npm run dev
```

Open http://localhost:3100.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you work on it |
| `npm run build` | Builds the app for release |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the logic tests |
| `npm run test:db` | Runs the database tests. They empty `clara_test`, never `clara` |
| `npm run test:e2e` | Builds the app and tests it in a browser at four screen sizes. Uses `clara_test` too, so do not run it together with `test:db` |
| `npm run try -- "Sugar, INS 322"` | Shows how Clara understands an ingredient list |
| `npm run db:studio` | Opens the database in your browser |
| `npm run db:seed` | Adds new starting ingredients. Never changes existing ones |
| `npm run db:migrate` | Updates the tables after a change in `schema.prisma` |

The first browser test run may need `npx playwright install chromium`.

## Where to change things

| To change | Edit |
|---|---|
| Colours, fonts, spacing | `src/styles/tokens.css` |
| Any text on screen | `messages/en.json` |
| App name and links | `src/config/site.ts` |
| Buttons and other shared parts | `src/components/ui/` |
| Languages | `src/i18n/routing.ts`, plus one file in `messages/` |
| Database tables | `prisma/schema.prisma` |
| Starting ingredients | `prisma/seed/ingredients.json` |
| Rules an ingredient must pass | `src/features/ingredients/record.ts` |
| Words Clara must not use | `src/config/wording.ts` |
| Words that name an allergen | `src/config/allergens.ts` |
| Names of additive classes on labels | `src/config/additive-classes.ts` |
| Food groups such as "edible vegetable oil" | `src/config/food-categories.ts` |
| Longest list Clara accepts | `src/config/limits.ts` |
| The example label | `src/config/example-label.ts` |

## Ingredient data

Every ingredient has at least one official source, such as FSSAI or Codex (FAO and WHO), with the exact section. New records start as "not checked" and stay that way until a person compares them with the source.

## Privacy (design goals)

- Do not store uploaded photos
- Tell users which outside AI service reads their photo
- No account needed to use Clara

## Later ideas

- The nutrition table, including the amount of added sugar
- Rent, loan and insurance documents
- Medical reports and government letters

## Disclaimer

Clara explains information in simpler words. It is not medical, legal or financial advice, and it can make mistakes. Check the original label, above all if you have an allergy, and consult a qualified professional for important decisions.
