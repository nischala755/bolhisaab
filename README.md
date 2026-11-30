# BolHisaab

A voice-first wage diary for daily wage workers in India. It records confirmed shifts and payments, calculates the running balance, and creates a shareable payday statement. It runs locally without a login, API key, database, or paid service.

**Live prototype:** https://bolhisaab-nischala.congenialcup16.chatgpt.site

## Start in one command

```bash
docker build -t bolhisaab . && docker run --rm -p 8080:8080 bolhisaab
```

Open http://localhost:8080. The required `docker-compose.yml` also starts it with `docker compose up --build` and exposes port 8080.

The same static `public/` directory can be deployed on Vercel using `vercel --prod --yes`; `vercel.json` sets its output directory. The current public live link is hosted on ChatGPT Sites. Hosting is optional for judging, while Docker remains the required startup path.

For local development: `npm start`. For tests: `npm test`.

## Two-minute judge demo

1. Tap **Shift: ₹700**. Review the extracted entry and confirm it.
2. Tap **Advance: ₹200**. Review and confirm. The balance becomes ₹500.
3. Tap **Ask balance**. Hear and see the result.
4. Generate, copy, or share the payday summary.
5. Optionally try the microphone in a supported browser. Typed and sample inputs are always available.

## Design decisions and limits

- Entries are stored in this browser's localStorage and are private to that browser profile. Clearing browser data removes them.
- The parser intentionally asks for review when it cannot confidently classify numbers. It covers a small set of Hindi, English, and mixed-language phrases; it is not a general speech understanding model.
- Speech input depends on browser support and may use the browser provider's speech service. Microphone access requires localhost or HTTPS. The app still works by typing if speech is unavailable.
- Spoken playback uses browser speech synthesis. Hindi voice availability depends on the device.
- A payday statement is a worker's personal record, not employer-verified proof or legal advice.

## Architecture

Node's built-in HTTP server serves a static HTML/CSS/JS app. No dependencies or secrets are required. `public/logic.js` holds parsing and ledger calculations; `public/app.js` handles UI, browser speech, and local storage.
