# Budgie 🐦 — Make your allowance last the whole month

**Live app:** https://budgeting-app-dusky.vercel.app/

Budgie is a simple budgeting web app for university students in Pakistan who live on a monthly allowance. You enter how much you get and the day it arrives, log what you spend, and Budgie tells you in plain words whether your money will last until the next payday.

Built by **Group 3** for the *Applications of ICT* end-semester project.

> **Quick try:** open the live link (Chrome works best) and press **Try Demo** to load sample data, or enter your own allowance and payday.

---

## The problem

Most students get their allowance on one day of the month, and by the third week it is often gone. Normal budgeting apps are made for salaried adults: they want bank connections, sign-ups and daily discipline. Students rarely get past the first screen.

Budgie is built around one question: **"Will my allowance last until the next one arrives?"**

No sign-up, no bank account, and your data stays in your own browser.

---

## Features

### Tracking and prediction
- **Run-out prediction:** works out your spending pace and tells you if you are on track. If not, it shows the date your money runs out, how many days short you will be, and a safe amount to spend per day.
- **Status at a glance:** money left, a progress bar and a status label (for example *On track*, *Running low*, *Over budget*).
- **Dated expenses:** every expense is saved with its date.
- **History by allowance cycle:** past months are grouped from payday to payday, showing how much you spent, how much you saved or overspent, and a category breakdown.

### Managing expenses
- **Add, edit and delete expenses.** Press edit on an expense to load it back into the form, change it, and save.
- **Custom categories:** add your own categories (for example *Books* or *Mobile load*) next to the built-in Food, Transport and Other.
- **Collapsible expense list:** shows the latest expenses first, with a button to show all.

### Charts
- **Spending by category:** see which category takes most of your money this cycle.
- **Spending over time:** see how your spending builds up across the cycle.
- Charts are drawn with plain SVG in JavaScript, so there is no chart library to install.

### Voice and AI
- **Voice expense entry:** press **Speak** and say something like "chana chaat 160", in English or Urdu. Budgie fills in the amount, category and note for you to check before saving.
- **AI categorization:** Google Gemini turns what you said into an amount, a category (including your custom ones) and a short note. It understands local food names and spoken numbers.
- **Always-working fallback:** if the AI is not available, a built-in keyword parser takes over, so voice entry still works.
- **AI expense summary:** press **Generate AI Summary** for a short, friendly review of this cycle's spending with observations and tips. All the totals are calculated in JavaScript first, and the AI only writes the explanation.

### Other
- **One-click demo** with realistic sample data.
- **Mobile-first design** for phone screens.
- **Private by design:** everything is stored in your browser's `localStorage`. Only the sentence you speak (for categorization) or your current cycle's expenses (when you ask for a summary) are sent to the AI.

---

## How the prediction works

1. Find the start of the current allowance cycle (the most recent payday).
2. Count the days that have passed in this cycle.
3. Daily spending rate = money spent ÷ days passed.
4. Days your money will last = money left ÷ daily rate.
5. Compare that with the days left until the next payday:
   - If the money lasts, show **On track** and how much you can spend per day.
   - If not, show the run-out date, how many days short, and the safe daily limit (money left ÷ days to payday).

All of this maths runs in plain JavaScript in the browser. The AI never calculates your numbers.

---

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS and vanilla JavaScript (no frameworks) |
| Charts | Hand-made SVG charts in JavaScript |
| Voice input | Web Speech API (built into Chrome and Edge; Urdu works in Chrome) |
| AI | Google Gemini API, called from serverless functions |
| Backend | Two Vercel serverless functions: `/api/categorize` and `/api/summarize` (they keep the API key secret) |
| Storage | Browser `localStorage` |
| Hosting | Vercel, deploys automatically from GitHub |
| Fonts | Plus Jakarta Sans and Inter (Google Fonts) |

---

## Project structure

```
├── index.html          # page layout
├── style.css           # theme and styling
├── app.js              # app logic: storage, prediction, history, charts, voice, editing
├── api/
│   ├── categorize.js   # serverless function: turns a spoken sentence into an expense
│   └── summarize.js    # serverless function: writes the AI spending summary
├── images/             # logo and Budgie mascot pictures
└── .github/CODEOWNERS  # repo owner reviews every pull request
```

---

## Run it on your own computer

### Option 1: quick, without AI
1. Clone the repo:
   ```bash
   git clone https://github.com/shaheernaqvi52/AICT_Project_Group_3.git
   cd AICT_Project_Group_3
   ```
2. Open `index.html` in Chrome (double-click it, or use the **Live Server** extension in VS Code).

Everything works except the AI parts. Voice entry falls back to the keyword parser, and the AI summary button will show an error.

### Option 2: full version, with AI
You need [Node.js](https://nodejs.org/) and a free Google Gemini API key.

1. Install the Vercel CLI: `npm install -g vercel`
2. In the project folder, create a file called `.env.local` with this line:
   ```
   GEMINI_API_KEY=your_key_here
   ```
3. Run `vercel dev` and open the address it prints (usually http://localhost:3000).

> ⚠️ **Never commit an API key.** `.env.local` must stay on your computer only.

---

## Deployment

The app is hosted on **Vercel** and connected to this GitHub repo:

- Every merge into `main` updates the live site automatically.
- Every pull request gets its own **preview link** from Vercel, so the team can test changes before they go live.
- The `GEMINI_API_KEY` environment variable is set in the Vercel project settings, not in the code.

---

## How the team works on this repo

We never push straight to `main`. Every change goes through a pull request:

1. **Get the latest code**
   ```bash
   git checkout main
   git pull
   ```
2. **Make a new branch** for your feature or fix (give it a short name)
   ```bash
   git checkout -b my-feature-name
   ```
3. **Make your changes**, then save them in a commit
   ```bash
   git add .
   git commit -m "Short description of what you changed"
   ```
4. **Push your branch** to GitHub
   ```bash
   git push -u origin my-feature-name
   ```
5. **Open a pull request** on GitHub (a yellow "Compare & pull request" button appears on the repo page).
6. **Check the Vercel preview link** that appears on the pull request and make sure everything works.
7. **The repo owner reviews and merges** it into `main`, and the live site updates.

---

## Known limitations

- Voice input works best in Chrome. Some browsers have no speech recognition, so the Speak button is hidden there, and typing still works.
- Speech recognition can mishear local words. Budgie shows what it heard and lets you check the fields before saving.
- New expenses always get today's date. You can't log an expense for an earlier day yet.
- Data lives in one browser on one device, so there is no sync between devices, and clearing browser data deletes it.
- The AI features use Gemini's free tier, so they can be slow or rate-limited at busy times.

---

## Ideas for the future

- Pick a date when adding an expense
- Savings goals, such as putting money aside for a laptop or semester fees
- Weekly spending check-ins and a nudge when your pace changes
- Installable app (PWA) with reminders
- More languages and regional-language voice support
