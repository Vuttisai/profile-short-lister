# AI Resume Intelligence & Outreach Platform

A serverless, AI-powered application to analyze resumes, score them against job descriptions, and automate outreach.

## Features

- **Resume Upload**: Supports dropping files or folders.
- **AI Analysis**: Uses OpenAI (or compatible API) to score resumes, extract skills, and detect red flags.
- **Interactive Dashboard**: Modern, animated UI with dark mode and glassmorphism.
- **Outreach Simulation**: Tracks call status and AI feedback.
- **Serverless Architecture**: Built on Next.js App Router.

## Setup

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Environment Variables**:
   Create a `.env.local` file:
   ```env
   OPENAI_API_KEY=sk-...
   ```

3. **Run Locally**:
   ```bash
   npm run dev
   ```

## Architecture

- **Frontend**: Next.js 14, React, Tailwind CSS, Framer Motion, Zustand.
- **Backend**: Next.js API Routes (Serverless Functions).
- **Parsing**: 
  - `src/app/api/parse`: Handles PDF/DOCX text extraction.
  - Currently mocked to `Simulated Content` to ensure stable build on all environments. Uncomment `pdf-parse` imports in the route file to enable real parsing.
- **AI**: `src/app/api/analyze`: prompt engineering for structured JSON output.

## Deployment

Deploy readily to **Vercel**:
1. Push to GitHub.
2. Import project in Vercel.
3. Add `OPENAI_API_KEY` in Vercel Project Settings.
4. Deploy.

For storage, the app currently uses client-side state for the session. For persistence, integrate Vercel Blob or AWS S3 in `src/app/api/upload`.
