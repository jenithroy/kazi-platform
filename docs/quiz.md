# Merch quiz

`/quiz` is a five-step quiz that qualifies merch leads. It asks four multiple-choice questions, then for an email:

1. The biggest problem with their merch now
2. How it's made today
3. How many pieces a first run would be
4. When they need it
5. Name, company (both optional) and email

People planning 100 or more pieces within four months are offered a call: the result page has a WhatsApp button, and staff follow up by email. Everyone else is pointed to the spec sheets and the quote form. Every finished quiz arrives in `quotes` as a "Merch quiz" request, with the answers and the UTM source in its details. Send people to it with UTM tags, for example `https://kazimanufacturing.com/quiz/?utm_source=outreach&utm_campaign=dec-2026`.

## How it improves itself

Each question's wording lives in the database as a version, so two versions can be tested against each other. Once a day the `quiz-optimizer` edge function:

1. **Settles the running test.** Each version's score is the share of visitors who answered the question rather than leaving. When both versions have had enough visitors (100 each by default) and one is at least 95% likely to be better, the better one becomes the version everyone sees. A test that runs past 28 days without a clear winner ends, and the current version stays.
2. **Finds the leak.** Over the last 7 days it finds the question where the most visitors leave. A question that loses fewer than 10% of visitors is left alone.
3. **Opens the next test.** An approved version of that question is tested first. Failing that, any other approved version is tested, such as one a person wrote. If there are none, an AI model writes a rewrite of the leaking question. The rewrite changes the format, not just the words: the framing, a list or a 2×2 grid, the answer labels, their order or a hint. It is shown what earlier versions tried and how they did, so it never repeats one.

Only one question is tested at a time. Half of new visitors see the rewrite and half the current version.

Rewrites wait in **/admin/quiz → Waiting for review** until someone approves them. Admins can switch on **Test AI rewrites without review** to skip that step. A rewrite can never add, drop or rename an answer: the result and the lead details are worked out from the answers, so the database rejects any version whose answers don't match the question's fixed set.

## /admin/quiz

- **Started, Finished, Offered a call:** totals for the chosen period.
- **Testing step n:** the two versions side by side, how many saw and answered each, the chance the rewrite is better, and a **Stop test** button. Stopping keeps the current version.
- **Waiting for review:** AI rewrites, each with the model's reason. **Approve** queues a rewrite for the next daily run; **Turn down** drops it.
- **Steps:** the live version of each question and the share of visitors who leave there. **Suggest a rewrite** has the AI write one now, and **Write one** lets you queue your own version.
- **Finished tests:** each test's result, its lift on that question, and its lift on the share of visitors who finish the whole quiz.
- **Settings** (admins only): the thresholds above, plus switches for auto-approve and for pausing new tests.

## Setup

1. **Apply the migration.** In the Supabase SQL Editor, run `app/supabase/migrations/010_quiz.sql`. It needs 006 and 007, and it creates the merch quiz and the first version of each question.
2. **Deploy the function and set its secrets.**

   ```bash
   cd app
   supabase functions deploy quiz-optimizer --no-verify-jwt
   supabase secrets set OPENROUTER_API_KEY=<key> QUIZ_CRON_SECRET=<long random string>
   ```

   The AI model is called through OpenRouter. The model is set in `quiz_settings.model` (default `anthropic/claude-sonnet-5.5`). JWT verification is off because the daily call carries `QUIZ_CRON_SECRET` instead of a user session. Calls from /admin are checked for a staff account inside the function.
3. **Schedule the daily run.** In the SQL Editor, with `pg_cron` and `pg_net` enabled (they already are if outreach is set up):

   ```sql
   select vault.create_secret('<QUIZ_CRON_SECRET>', 'quiz_cron_secret');

   select cron.schedule('quiz-optimizer', '0 6 * * *', $$
     select net.http_post(
       url := 'https://<ref>.supabase.co/functions/v1/quiz-optimizer',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'x-quiz-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'quiz_cron_secret')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 120000
     );
   $$);
   ```

   To stop it, run `select cron.unschedule('quiz-optimizer');`, or tick **Pause new tests** in /admin/quiz.

## What a visitor can do

Visitors never read or write the quiz tables directly. They go through three functions:
- `quiz_start` opens a session and picks the version of each question they will see.
- `quiz_track` records a view or an answer. It refuses a question shown out of order, and any answer the question doesn't offer.
- `quiz_finish` takes the email, works out the result and creates the quote.

Staff read everything through row level security. Experiments can only be started and ended by the service role (the optimizer), or stopped by staff through `quiz_stop_experiment`.

## Local testing

`supabase start` applies every migration, including the quiz. Then:

```bash
supabase functions serve --env-file <file with OPENROUTER_API_KEY and QUIZ_CRON_SECRET>
curl -X POST http://127.0.0.1:54321/functions/v1/quiz-optimizer -H "x-quiz-cron-secret: <secret>"
```

The response says what the run did: `running`, `started`, `suggested`, `waiting_for_review`, `nothing_to_test` or `paused`, and gives the drop-off for each question.

## The welcome popup

Separate from `/quiz`: `app/components/QuizPopup.jsx` asks one question ("Which sounds like you?"), then an email, then shows a next step picked by the answer. The email step is the same for every answer ("Start with 100, not 1,000") and promises that our reply shows how to get from a first sample to 100 pieces. The lead's details quote that line, so send what it says. It copies the behaviour of the popup on blanksbypinkk.com:

- It opens 4 seconds after a page load. Only the cross closes it, not the backdrop or Escape.
- It comes back on later visits until an email has been sent (`kazi-quiz-done` in localStorage).
- It stays away for the rest of the visit once someone clicks a product, the bag, the quote form, the Atelier or Create, or types in a form.
- It does not show on `/quiz`, `/quote`, the tools, account pages or legal pages.

Each email arrives in the dashboard's website orders and in `quotes` as "Popup quiz", with the answer and the page in the details. It asks for no name or quantity, so the name reads "Quiz visitor".
