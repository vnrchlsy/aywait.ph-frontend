# AyWait PH soon page

The static page at https://aywait.ph until launch. It is separate from the Next.js app in this repo: no build step, no environment variables.

- Preview: `python3 -m http.server 4310 --directory soon`, then open http://localhost:4310.
- Deploy: from this folder, `npx vercel deploy --prod --project aywait-soon`. Pushing to GitHub does not deploy it.
- At launch: move the `aywait.ph` and `www.aywait.ph` domains from the `aywait-soon` Vercel project to the app's project, then delete this folder.
