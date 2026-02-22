# StackStruct

Paste a tree-style folder structure → get a real `.zip` file.

## Installation

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Build for production

```bash
npm run build
npm start
```

## How it works

1. User pastes a tree-style folder structure in the textarea
2. Clicking **Generate ZIP** calls `POST /api/generate`
3. The backend:
   - Strips box-drawing characters (`├──`, `└──`, `│`)
   - Detects indentation depth to rebuild nesting
   - Creates real folders/files in a temp directory using Node.js `fs`
   - Zips the temp directory with `archiver`
   - Sends the ZIP buffer in the response
   - Cleans up the temp directory
4. The browser creates a blob URL and shows a download link

## File structure

```
stackstruct/
├── app/
│   ├── api/
│   │   └── generate/
│   │       └── route.ts     ← API route
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.module.css
│   └── page.tsx             ← Frontend UI
├── lib/
│   └── parseStructure.ts    ← Tree parser
├── next.config.js
├── package.json
└── tsconfig.json
```
