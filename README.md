# BudgetNoypi - Budget Tracking App

A budget tracking application for ordinary Filipinos, built with Next.js, TypeScript, Shadcn UI, and Supabase.

## Features

- User authentication with email/password and Google SSO
- Protected dashboard
- Simple budget overview (placeholder for future features)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set up Supabase

1. Create a new project on [Supabase](https://supabase.com)
2. Go to Settings > API to get your project URL and anon key
3. Update `.env.local` with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Set up Database

1. Go to your Supabase Dashboard → SQL Editor
2. Copy and run the SQL from `database-schema.sql` in your project
3. This creates the `transactions` table with proper security policies

### 4. Configure Authentication

1. In your Supabase dashboard, go to Authentication > Providers
2. Enable Google OAuth:
   - Go to Google Cloud Console
   - Create a new project or select existing
   - Enable Google+ API
   - Create OAuth 2.0 credentials
   - Add authorized redirect URIs: `https://your-project.supabase.co/auth/v1/callback`
   - Copy Client ID and Client Secret to Supabase Google provider settings

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## Project Structure

- `src/app/` - Next.js app router pages
- `lib/supabase.ts` - Supabase client configuration
- `middleware.ts` - Authentication middleware
- `components/ui/` - Shadcn UI components

## Next Steps

- Implement budget tracking features
- Add expense/income categories
- Create charts and reports
- Add more authentication providers
