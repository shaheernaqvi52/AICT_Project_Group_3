Budgie 🐦 — Make your allowance last the whole month

Live demo: https://budgeting-app-dusky.vercel.app/
Track: FinTech & Financial Inclusion (Track 3)
Team: Bee 🐝 [Shaheer Abbas Naqvi, Maheen Rizwan]

Tip for judges: open the live link in Chrome and click Try demo for a fast demo or enter monthly allowance and payday yourself.

The problem

Most students in Pakistan live on a monthly allowance from their parents. The money arrives on one day, and by week 3 it's gone. Not because students are careless, but because nothing shows them how fast they're spending until it's too late.

Existing budgeting apps are built for salaried adults. They ask for bank connections, long setup, and daily discipline, and most students never get past the first screen.

The solution

Budgie is a budgeting app built around one question: "Will my allowance last until the next one arrives?"

Enter your monthly allowance and the day it arrives.
Log expenses in seconds, by typing or just by speaking (English or Urdu).
Budgie tells you, in plain words, whether you're on track, and if not, the date you'll run out and how much you can safely spend per day to make it last.

No bank account, no signup, and no data leaves your device except the sentence you speak when logging an expense.

Features
Run-out prediction: calculates your spending pace and tells you the date your money ends, how many days short you'll be, and a safe daily spending limit.
Voice expense entry: say "chana chaat 160" or the Urdu equivalent, and Budgie fills in the amount, category and note for you to confirm.
AI categorization: an AI model (Google Gemini) works out the category and a clean note from whatever you said, including local food names and spoken numbers that simple keyword matching would miss.
Always-working fallback: if the AI is unavailable, a built-in keyword parser takes over, so voice entry never fully breaks.
Clear status at a glance: a progress bar and a status label (On track / Running low / Over budget), plus an "over by PKR X" message if you overspend.
Add and delete expenses with a running total of money spent and money left.
One-click demo: loads realistic sample data so you can see every feature immediately.
Mobile-first design: built for the phone screen students actually use.
Private by design: your allowance and expenses are stored only in your own browser (localStorage), with no accounts and no server database.

How the prediction works
Find the start of the current allowance cycle (the most recent payday).
Count the days that have passed in this cycle.
Daily spending rate = money spent ÷ days passed.
Days your remaining money will last = money left ÷ daily rate.
Compare that with the days left until the next payday:
If the money lasts, show "On track" and the daily amount you can spend.
If it doesn't, show the run-out date, how many days short, and the safe daily limit (money left ÷ days to payday).

The math runs in plain JavaScript in the browser. The AI is used only to understand what you said, never to calculate your numbers.

Tech stack
Part	Technology
Frontend	HTML, CSS, vanilla JavaScript (no frameworks)
Voice input	Web Speech API (built into Chrome and Edge (Edge doesn't support Urdu))
AI categorization	Google Gemini API, called through a serverless function (models = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"])
Backend	One Vercel serverless function (/api/categorize) that keeps the API key secret
Storage	Browser localStorage
Hosting	Vercel (deploys automatically from GitHub)
Fonts	Plus Jakarta Sans and Inter (Google Fonts)

Project structure
├── index.html          # page structure
├── style.css           # theme and layout
├── app.js              # app logic: storage, prediction, voice
├── api/
│   └── categorize.js   # serverless function that calls the AI model
└── images/             # logo and mascot

Run it yourself
Clone the repo.
To try the app without the AI layer, open index.html in a browser. Everything works except AI categorization, which falls back to the keyword parser.
For the full version, deploy to Vercel and add an environment variable named GEMINI_API_KEY containing your own Google Gemini API key. Never commit an API key to the repo.

Known limitations
Voice input works best in Chrome and Edge. Some browsers don't support speech recognition, so the mic button is hidden there and typing still works.
Speech recognition sometimes mishears local words. Budgie shows what it heard and fills the form for you to check before saving, and the AI step corrects many of these.
Expenses don't store dates yet, so history isn't split by cycle.
Data lives in one browser on one device, so there's no sync between devices.

What's next
Dates and history for each expense, with a view per allowance cycle
Weekly spending summaries and a nudge when pace changes
Installable app (PWA) with reminders
Savings goals, such as setting aside money for a laptop or semester fees
More languages and regional-language voice support

Built for
CYE 2026 Hackathon
