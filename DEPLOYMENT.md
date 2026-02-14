# Deploying MiroCortex to Vercel

## Quick Deployment Checklist

✅ **Pre-Deployment**
- [ ] All changes committed and pushed to GitHub
- [ ] Build passes locally (`npm run build`)
- [ ] Environment variables ready (see below)

✅ **Vercel Setup**
- [ ] Import repository to Vercel
- [ ] Add all 4 environment variables
- [ ] Deploy and get production URL

✅ **Post-Deployment**
- [ ] Update Google OAuth allowed origins with Vercel URL
- [ ] Update Supabase redirect URLs with Vercel URL
- [ ] Test login and chat features

---

## Environment Variables Required

Copy these from your `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://bxdfyswsdasxomnkpldf.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
GOOGLE_GENERATIVE_AI_API_KEY=AIzaSy...
GROQ_API_KEY=gsk_...
```

---

This guide outlines the steps to deploy MiroCortex to Vercel and configure the necessary services.

## Prerequisites

- A [Vercel](https://vercel.com) account.
- Your project pushed to a Git repository (GitHub, GitLab, or Bitbucket).
- Access to your [Supabase Dashboard](https://supabase.com/dashboard) and [Google Cloud Console](https://console.cloud.google.com).

## 1. Deploy to Vercel

1.  Log in to Vercel and click **Add New > Project**.
2.  Import your repository.
3.  In the **Configure Project** step, verify the **Environment Variables** section.
4.  Add the following variables (you can find these in `.env.local`):

    - `NEXT_PUBLIC_SUPABASE_URL`
    - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
    - `GOOGLE_GENERATIVE_AI_API_KEY`
    - `GROQ_API_KEY` (for free Llama 3.3 70B - get at https://console.groq.com)

5.  Click **Deploy**.
6.  Wait for the build to complete. Once finished, Vercel will provide your **Production Domain** (e.g., `https://vrain-ai.vercel.app`).

---

## 2. Update Authentication Configuration

**Crucial Step:** After deployment, you must whitelist your new Vercel domain in both Google and Supabase to allow logins to work.

### A. Google Cloud Console
1.  Go to [APIs & Services > Credentials](https://console.cloud.google.com/apis/credentials).
2.  Edit your **OAuth 2.0 Client ID**.
3.  Under **Authorized JavaScript origins**, add your Vercel domain:
    - `https://your-project.vercel.app`
4.  Under **Authorized redirect URIs**, ensure you have:
    - `https://<YOUR_SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
    *(This should already be there from development setup).*
5.  Click **Save**.

### B. Supabase Dashboard
1.  Go to **Authentication > URL Configuration**.
2.  **Site URL**: You can change this to your production URL (`https://your-project.vercel.app`) or keep it as localhost if you still dev locally.
3.  **Redirect URLs**: Add your production domain with a wildcard:
    - `https://your-project.vercel.app/**`
4.  Click **Save**.

## 3. Verify Deployment

1.  Visit your Vercel URL.
2.  Try signing in with Google.
3.  Test the chat and file upload features to ensure environment variables are correctly loaded.
