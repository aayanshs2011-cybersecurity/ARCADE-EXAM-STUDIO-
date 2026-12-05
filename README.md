# Arcade — Your exam, your rules

A polished, responsive exam-practice studio built with Next.js App Router. Ready to deploy to Vercel.

## Features
- Custom countdown timer per attempt, with quick presets and pause/resume
- MCQ exam mode with question palette, answer states, mark-for-review, progress, and submit review
- Custom test builder (one MCQ per created test in this starter; expand the builder to add more questions)
- PDF upload, drag-and-drop, local preview, and download
- Recent results and custom tests saved in browser localStorage
- Responsive layout, light/dark appearance, search, and sample CBSE Class 10 Science tests
- No database, API keys, or environment variables required

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project**, import the repository.
3. Keep the detected framework as **Next.js** and deploy. No environment variables are needed.

You can also use the Vercel CLI from this folder:

```bash
npx vercel
```

## Data & privacy notes
- PDFs are opened with a browser object URL and are not uploaded to a server.
- Custom tests and recent scores are stored in this browser's localStorage. They do not sync across devices.
- The included questions are demo content. Replace or extend them in `app/page.tsx`.
