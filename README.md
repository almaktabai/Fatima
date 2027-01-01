# Fatima's English (إنجليزي فاطمة)

A private English tutor for one Arabic-speaking beginner. It is an installable web app for iPhone or Android, with no server and no monthly cost.

| Part | Minutes | What happens |
|---|---|---|
| Words | 5 | 6 new words, plus older words that are due for review |
| Conversation | 15 | Spoken conversation with the animated tutor she picked, who adapts to her level and explains in Arabic |
| Reading | 5 | Letters, words, sentences, short quizzes |
| Writing | 5 | A little finger handwriting, then mostly typing: letters, words and sentences, copied and from memory |

**Listen and translate:** one button for the other person (English or French is detected, then spoken in Arabic), one button for her (Arabic, then spoken in their language).

**Tutors:** seven characters with their own look, personality and natural Google voice (`docs/js/tutors.js`, `docs/js/avatar.js`). Conversations are live calls with `gemini-live-1` (`docs/js/live.js`). If live calls are unavailable or the free daily limit is reached, the lesson continues turn by turn. English is Canadian; explanations are in Fusha or Jordanian.

**Voices elsewhere:** lesson words and sentences are recordings in `docs/clips`, made with the open-source Kokoro voice (see `tools/make-clips.py`). Translations use Google's reading voice. The phone's own voice is only a backup.

**Progress (تقدمي):** her level, words she knows, minutes talked, a monthly calendar and finished topics, all from a small daily record kept on the phone.

There are 30 built-in lessons. After that the AI writes a new one each day. Words, reading and writing work offline; talking and translating need internet.

## Setup

1. **Host the `docs` folder** on any free HTTPS host. The microphone does not work without HTTPS.
   - GitHub Pages: Settings > Pages > Deploy from a branch > `/docs`. On a free GitHub plan the repository must be public.
   - Or keep the repository private and use a free static host such as Cloudflare Pages or Netlify (publish folder: `docs`, no build command).
2. **Install it on her phone.** iPhone: open the link in Safari > Share > Add to Home Screen. Android: open in Chrome > Install app.
   The link itself shows her these steps in Arabic.
3. **Open the installed app** and go to المزيد > المفتاح المجاني. Create a free key at <https://aistudio.google.com/apikey> and paste it there. On iPhone do this in the installed app, not in Safari, because they do not share storage.
4. In المزيد, choose her dialect, test the voices and add the daily reminder.

Never put the key in this repository. It is stored only on the phone.

## Good to know

- **Free limits** are set by Google and can change. Leave billing off and the worst case is a "wait" message, not a bill.
- **Privacy:** on the free tier Google may review recordings and use them to improve its products. Avoid bank, medical and other private conversations. In the EEA, UK and Switzerland, check Google's Gemini API terms first, since different rules apply there.
- **Translation can be wrong.** Do not rely on it alone for medical, legal or emergency matters.
- **Reminders** are daily calendar events, so they ring even if the lesson is already done.
- **Progress lives on the phone.** Use the backup button in المزيد now and then.

## Development

Plain HTML, CSS and JavaScript, no build step.

```
npm start          # http://localhost:8080
npm test           # logic and lesson content
npm run test:app   # full walk-through in a browser (needs Playwright)
```

Lessons are in `docs/js/lessons.js`; the tutor's instructions are in `docs/js/ai.js`.
