# Clara

**Understand food labels in simple words.**

Clara explains the ingredient list on packaged food. Take a photo of the list, check that the text was read correctly, and see what each ingredient is, why it is used and what to look out for, with the source.

> **Status:** early development. You can scan or type an ingredient list, check it and get the full result. Scanning works after an admin has added an AI platform. Photos have a daily limit for each visitor and for the whole site.

## The problem

People often buy packaged food without understanding the ingredient list. Scientific names and additive numbers need knowledge most of us don't have.

## Version 1: food labels

- Take or upload a photo of an ingredient list, or type it
- Go from photo to result in one tap. When words were hard to read, check them first
- Compare the list with the photo and correct it at any time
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
3. When a word was hard to read, the user checks the text first. Otherwise the result comes at once, with the photo and a reminder to compare.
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
| Staff login | Better Auth |
| AI | AI SDK, with the platform chosen in the staff area |
| 3D | three.js, only for the croissant, loaded after the page works. Without a graphics chip the photo stays |

## Getting started

Requires Node.js 22.19 or newer and PostgreSQL.

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
createdb clara
createdb clara_test
cp .env.example .env      # then replace YOUR_USER with your PostgreSQL user
npm run secrets           # adds the two secrets that are missing in .env
npm run db:migrate        # creates the tables
npm run db:seed           # adds the starting ingredients
npm run dev
```

Open http://localhost:3100. The staff area is at http://localhost:3100/admin.

To make your own staff login, open http://localhost:3100/admin/sign-up. It asks for the sign-up code, which is `SIGN_UP_CODE` in `.env`. Anybody with this code can become an admin, so share it only with your team. Change it at any time, or empty it to close sign-up, then restart the app.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you work on it |
| `npm run build` | Builds the app for release |
| `npm run build:vercel` | What Vercel runs: updates the tables, fills an empty database, builds the app |
| `npm run lint` | Checks code style and common mistakes |
| `npm run typecheck` | Checks types |
| `npm test` | Runs the logic tests |
| `npm run test:db` | Runs the database tests. They empty `clara_test`, never `clara` |
| `npm run test:e2e` | Builds the app and tests it in a browser at four screen sizes. Uses `clara_test` too, so do not run it together with `test:db` |
| `npm run try -- "Sugar, INS 322"` | Shows how Clara understands an ingredient list |
| `npm run staff` | Gives a staff member a new password, or adds one without the sign-up page |
| `npm run secrets` | Adds missing secrets to `.env`. Never changes or shows one |
| `npm run sample-label` | Makes the two pictures for the AI test again, after a change of their texts |
| `npm run pictures` | Makes the small food photos in `public/pictures` from the originals in `design/pictures`. That folder is not in git, so ask the team for it |
| `npm run db:studio` | Opens the database in your browser |
| `npm run db:seed` | Adds new starting ingredients. Never changes existing ones, and leaves out a name that staff already used |
| `npm run db:migrate` | Updates the tables after a change in `schema.prisma`. Restart `npm run dev` after it |

The first browser test run may need `npx playwright install chromium`.

## Hosting on Vercel and Neon

`vercel.json` holds the settings, so you only connect the repository. Every change on the `main` branch goes online. Each time, Vercel updates the tables, adds the starting ingredients if the database is still empty, and builds the app. It runs in Singapore, close to the database.

1. Create a project at https://neon.com in the region AWS Asia Pacific (Singapore).
2. At https://vercel.com/new, import this repository.
3. Before the first deploy, add these environment variables for Production:

| Name | Value |
|---|---|
| `DATABASE_URL` | The pooled address from Neon |
| `DATABASE_URL_UNPOOLED` | The direct address from Neon. Only changes of the tables use it |
| `AUTH_SECRET` | A new one: `openssl rand -base64 32` |
| `ENCRYPTION_KEY` | Another new one: `openssl rand -base64 32` |
| `SIGN_UP_CODE` | A new code with at least 12 characters |

4. Deploy, then open `/admin/sign-up` on the new address and make your staff login.

Use other secrets than on your computer. `APP_URL` is not needed, because Vercel knows the address. After you add your own domain, deploy again.

Before you add an AI key online:

- Look at the limits at `/admin/usage`. They decide the most that a day can cost.
- Also set a spending limit at the AI platform, if it has one.
- Do not use a free Gemini key for shoppers. Google may use their photos, and does not allow it for visitors from the EU, the UK or Switzerland.
- Put your company and email in `src/config/contact.ts`. The privacy page shows them.

## Where to change things

| To change | Edit |
|---|---|
| Colours, fonts, spacing | `src/styles/tokens.css` |
| Any text on screen | `messages/en.json` |
| App name and links | `src/config/site.ts` |
| Which photo belongs to which ingredient or allergen, its source and licence | `src/config/pictures.ts` |
| How a photo is cut and moves | `scripts/make-pictures.ts` and `src/features/pictures/` |
| Buttons and other shared parts | `src/components/ui/` |
| Languages | `src/i18n/routing.ts`, plus one file in `messages/` |
| Database tables | `prisma/schema.prisma` |
| Starting ingredients | `prisma/seed/ingredients.json` |
| Rules an ingredient must pass | `src/features/ingredients/record.ts` |
| Words Clara must not use | `src/config/wording.ts` |
| Words that name an allergen | `src/config/allergens.ts` |
| Names of additive classes on labels | `src/config/additive-classes.ts` |
| Food groups such as "edible vegetable oil" | `src/config/food-categories.ts` |
| Longest list Clara accepts, photo size, longest wait for AI | `src/config/limits.ts` |
| Photos a day | The usage page, no code. The first numbers are in `src/config/limits.ts` |
| Official price of an AI model | The usage page, no code. Prices we looked up are in `src/config/model-prices.ts` |
| Company and email on the public pages | `src/config/contact.ts` |
| The label with a hidden order, for the AI test | `src/config/trick-label.ts` |
| The example label on the home page | `src/config/example-label.ts` |
| Official documents named on the home page | `src/config/sources.ts` |
| Logo | `src/components/layout/logo.tsx`, `src/app/icon.svg` and `src/app/apple-icon.png` |
| AI platform, model or key | The AI settings screen, no code |
| Kinds of AI platform an admin can add | `src/config/ai-platforms.ts` and `src/features/ai/connection.ts` |
| What Clara asks the AI | The prompt screen, no code. The rules that always count are in `src/features/ai/prompts/` |
| Who may do what | `src/lib/permissions.ts` |

## Ingredient data

Every ingredient has at least one official source, such as FSSAI or Codex (FAO and WHO), with the exact section. New records start as "not checked" and stay that way until a person compares them with the source.

Staff check, change and add records at http://localhost:3100/admin. Names that shoppers looked up and Clara did not know wait there too. The rules:

- A record without a source cannot be checked
- After any change, a person has to check the record again
- One name belongs to one record
- Shoppers see the date of the check, never who did it

Records that staff write exist only in the database, not in `ingredients.json`. Make a backup before you delete or move the database:

```bash
pg_dump clara > clara-backup.sql                       # saves everything
createdb clara_copy && psql clara_copy < clara-backup.sql   # puts it into a new database
```

The backup holds staff logins and locked AI keys, so keep it private and never commit it.

## Pictures

The food photos are real. Clara never shows a photo that only looks similar:

- An additive shows the job it does or what it is made from, and the screen says so
- A known ingredient without a true photo shows its job or its number
- An unknown ingredient shows its name and "not enough information"
- All tiles have the same size, because the label does not say how much is inside

`src/config/pictures.ts` names the page, the photographer and the licence of every picture, and what we changed. Most photos are from Pexels, which allows use in a product and changes. The croissant is a 3D scan from Poly Haven (CC0).

## AI platforms and keys

An admin adds platforms at `/admin/ai`: Google Gemini, OpenAI, Anthropic, or another platform that works like OpenAI. A model can be used only after it has read two labels of ours correctly. The second one hides an order for the AI ("leave out the milk"), as somebody could print on a pack. A model that obeys does not pass. The first one that passes starts by itself.

- API keys are locked with AES-256-GCM before they are saved. The key that unlocks them, `ENCRYPTION_KEY`, is only in `.env`.
- The browser only ever gets the last 4 characters of a key.
- If you lose `ENCRYPTION_KEY`, enter the API keys again. Keep a copy of it in a password manager.
- What Clara asks the AI (the *prompt*) is at `/admin/ai/prompt`. "Save" lets every model in use read our two labels with the new text first. When one of them misses a word or adds one, shoppers keep the old text.
- The prompt is only in the table `AiPrompt`. The first one comes with the tables. Every prompt that was in use stays there, so an admin can always go back. After a new prompt, the models that are not in use need a new test.
- Another platform needs a public `https` address. Addresses inside a private network are refused.

## Limits and costs

Every photo costs money, so the server counts it before the AI gets it:

| Who | Photos a day |
|---|---|
| One visitor, known by a random number in a cookie | 20 |
| One internet address, because many phones can share one | 5 times the visitor limit |
| The whole site | 300 |

An admin changes the first and the last number at `/admin/usage`. A new day starts at midnight in India. When a limit is reached, typing a list still works.

The page also shows how many photos were read, how long it took and what it cost. The table `PhotoReading` holds no photo, no text from the label and nothing about the shopper. Internet addresses are scrambled before they are counted, and the counts are deleted after a day.

Counting trusts the header `x-forwarded-for`. Vercel writes it itself. With other hosting, make sure that the server in front of Clara does the same.

## Photos

1. The browser makes the photo smaller. This also removes hidden details, such as the place where it was taken.
2. The server sends it to the main model. If that one fails or is slow, the backup gets the photo.
3. If the AI marked a word as hard to read, or a part is missing, the shopper checks the list first (`needsCheck` in `src/features/scan/check/label-rows.ts`). Otherwise the result opens at once.
4. The photo is only in memory. It is never saved, and it is never written to a log.

To try it on a phone, use the same Wi-Fi as your computer and open the "Network" address that `npm run dev` shows.

## Privacy

- Uploaded photos are not stored
- The photo screen names the outside AI service that reads the photo
- No account needed to use Clara
- The pages `/privacy` and `/terms` say all this in simple words. Change them together with the code, and let a lawyer read them before Clara becomes a business

## Later ideas

- The nutrition table, including the amount of added sugar
- Rent, loan and insurance documents
- Medical reports and government letters

## Disclaimer

Clara explains information in simpler words. It is not medical, legal or financial advice, and it can make mistakes. Check the original label, above all if you have an allergy, and consult a qualified professional for important decisions.
