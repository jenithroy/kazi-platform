# Letters and the pipeline

Two screens under **/admin/outreach**:

- **Letters:** handwritten letters to prospects, posted by [Scribeless](https://scribeless.co).
- **Pipeline:** every prospect across email, letters, the quiz and quotes, on one page.

## How a letter is made

1. **Start.** **Start letters for n prospects** adds a letter for each prospect that has a website. It skips prospects on the do-not-contact list and anyone marked customer, not interested, bounced or unsubscribed.
2. **Research.** The `letters` edge function reads up to four pages of the prospect's own site. An AI model picks one or two specific details about the business. A detail is kept only if its quote appears word for word on the page it cites. Anything it can't quote is dropped, never guessed.
   - **Address:** taken from the website when one is printed there. Otherwise it is the registered office on Companies House, which needs `company_number` among the prospect's custom fields. Every postcode is checked with postcodes.io.
   - **Name:** taken from the website, or else from Companies House when the company has exactly one active director. Officers' correspondence addresses are never used.
   - **Dead ends:** research ends in **Stopped** when the company isn't active, nothing on the site could be quoted, or there's no usable address.
3. **Write.** The model writes the letter from the checked details only. A letter that breaks a house rule is marked **Needs an edit**:
   - 40 to 110 words
   - no long dashes, exclamation marks or links
   - signed by the sender
   - opens on a researched detail
4. **Review.** Staff read each letter on the page, next to the quotes and addresses it rests on. They can edit, rewrite, approve or reject. Only a letter with no problems can be approved, and the database enforces this.
5. **Send** (admins only). What happens depends on **Settings → Sending**:
   - **Dry run:** lists what would go.
   - **Draft in Scribeless:** adds the letters to the Scribeless campaign as unpaid recipients. Nothing is printed.
   - **Live:** also opens checkout and shows the payment link. Once it's paid, click **I've paid, mark them posted**. If the Scribeless account has credit, checkout pays from it and the letters are marked posted straight away.

Each letter's QR code opens `/quiz` tagged `utm_source=letter&utm_content=<slug>`. A scan then shows up on the Pipeline page against that prospect.

## Pipeline

**Tiles:**
- **Reached:** prospects sent an email or a posted letter.
- **Engaged:** prospects who replied or opened the quiz.
- **Quote requests**
- **Letter spend:** letters posted × cost per letter, and the cost per scan.

**Funnels:** one each for email and letters, each running reached → engaged → finished the quiz → quote request.
- A quiz session opened from a letter counts for the letter only.
- A session tied to the prospect's email address counts for email.
- So the same quote is never counted under both channels.

**Table:** each prospect with their furthest stage, emails sent and replies, letter status, quiz progress and last activity.

## Setup

1. **Apply the migration.** In the Supabase SQL Editor, run `app/supabase/migrations/011_letters.sql`. It needs 008 (outreach) and 010 (quiz).
2. **Deploy the function and set its secrets.**

   ```bash
   cd app
   supabase functions deploy letters --no-verify-jwt
   supabase secrets set OPENROUTER_API_KEY=... SCRIBELESS_API_KEY=...
   ```

   The function checks the caller's session itself, which is why `--no-verify-jwt` is used, as with the other outreach functions.
3. **Set up Scribeless.**
   1. Make a template whose handwritten text is the `{{letter}}` variable, with a QR code of `{{url}}`.
   2. Create a one-off campaign with that template and your return address.
   3. Paste its ID into **Letters → Settings → Scribeless campaign ID**.
4. **Fill in the sender.** In **Letters → Settings**, enter the sender's name (letters are signed with the first name) and check the QR link. Leave **Sending** on **Dry run** until a few letters have been reviewed.

Letters link to `/quiz`, so the quiz (010) must be live before any are posted.
