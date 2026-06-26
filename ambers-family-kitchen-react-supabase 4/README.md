# Amber's Family Kitchen — React + Supabase

This is the React + Supabase version of your meal planning app.

## What it includes
- Olive, gold, and cream premium design
- Recipe library
- Add recipe form
- Recipe URL importer
- Weekly meal planner
- Grocery list generated from selected meals
- Pantry + freezer inventory
- Family favorites
- Supabase database sync when configured
- Demo mode if Supabase is not configured yet

## 1. Install locally
```bash
npm install
npm run dev
```

## 2. Create Supabase database
1. Create a Supabase project.
2. Open SQL Editor.
3. Paste and run `supabase/schema.sql`.

## 3. Add environment variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Add your values:
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## 4. Deploy to Netlify
1. Push this folder to GitHub.
2. Connect GitHub repo in Netlify.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Add the same environment variables in Netlify Site Settings.

## Important
For personal use, the included SQL leaves Row Level Security off. Before making this public for other users, add authentication and RLS policies.
