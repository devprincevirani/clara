# Clara

**Understand labels and complex documents in simple words.**

Clara turns difficult terms into plain language. Scan or upload a food label or document to get a short summary, key points to watch out for and detailed explanations when you want them.

> **Status:** early development. The features below are planned.

## The problem

People often buy, sign or pay without fully understanding what they are reading. Scientific ingredient names, legal clauses and medical terms need knowledge most of us don't have.

## Features (planned)

- Scan with the camera, or upload an image or PDF
- Short summary in simple language
- Highlights such as allergens, charges, penalties and deadlines
- Tap any point to see details and the original text
- English, Hindi and Gujarati

## Roadmap

- [ ] **Phase 1:** Food labels (ingredients, allergens, sugar, additives)
- [ ] **Phase 2:** Rent, loan and insurance documents
- [ ] **Phase 3:** Medical reports and government letters

## How it works

1. The user uploads a photo or document.
2. A vision-capable AI model reads the text.
3. The user checks that the text was read correctly.
4. Clara matches it with trusted reference data.
5. AI explains it in the chosen language and says when it is unsure.

## Tech stack

| Part | Choice |
|---|---|
| App | Next.js, TypeScript |
| Database | PostgreSQL, Prisma |
| AI | Vision-capable LLM API |
| File storage | S3-compatible storage |

## Getting started

Requires Node.js and PostgreSQL. Setup steps will work once the initial code is added.

```bash
git clone <your-repo-url>
cd <repo-folder>
npm install
npx prisma migrate dev
npm run dev
```

Create a `.env` file (never commit it):

```env
DATABASE_URL=
LLM_API_KEY=
STORAGE_BUCKET=
STORAGE_ACCESS_KEY=
STORAGE_SECRET_KEY=
```

## Privacy (design goals)

- Encrypt uploaded files
- Let users delete their data at any time
- Tell users which outside AI services process their files

## Disclaimer

Clara explains information in simpler words. It is not medical, legal or financial advice, and it can make mistakes. Check the original label or document, and consult a qualified professional for important decisions.
