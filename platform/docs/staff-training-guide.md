# Staff Training Guide

Training should take less than five minutes. Do it with each staff member in the first week of the
pilot, ideally with their phone in hand.

## Core Message

GratiFi lets customers leave you a note, and a tip if they like, by scanning your badge or tapping it.
The note is the point; the tip is optional.

## What to Show Each Staff Member

1. Their own tip page (scan their badge together), with their name and photo.
2. Where they read their notes: the staff view at `/staff` after signing in.
3. Where their tips go, using the card below.

## "Where Your Tips Go" Card

Print one for each staff member and hand it over with their badge. Fill in the venue name, and check
the payday wording matches the venue's written tipping policy.

> **Your thank-yous from GratiFi**
>
> When a customer scans your badge, they can leave you a note and a tip.
>
> - **Notes:** you can read every note left for you at `[app address]/staff`.
> - **Tips:** go to [venue name] and are paid to you in full with your wages on payday, under the
>   venue's tipping policy. Nothing is taken off by GratiFi.
> - **Your details:** customers only see your first name, role and photo. Ask your manager if you want
>   anything changed or removed.
>
> Questions? Ask your manager, or use the form at `[app address]/privacy/requests`.

## What Staff Say to Customers

Nothing, unless a customer asks. Wearing the badge is enough. If a customer asks what it is:

"It lets you leave me a note. A tip is up to you."

## What Staff Should Avoid

- Do not ask customers to scan or tip, or point at the badge after a bill (product rule 7).
- Do not explain the technology behind the permanent record.
- Do not promise rewards beyond the note and tip.
- Do not ask customers to create accounts.

## If a Note Is Rude or Hurtful

Notes go straight to staff, so a hurtful one can arrive. If it happens:

1. The staff member or manager tells GratiFi the date, time and staff name (no need to forward the text).
2. GratiFi hides the note the same day. Until there's a button for it, a GratiFi admin runs this in the
   Supabase SQL editor, using the tip's ID from `/admin/tips`:

   ```sql
   update public.recognition_events set message = null where id = '<tip id>';
   ```

   The tip amount and the permanent record stay, so payroll and the records still match.
3. Write it down in the pilot evidence log, with no customer details.
4. If it happens more than once in the pilot, build a "Hide note" button for managers after the pilot.

## Follow-Up Questions

- Did customers notice the badge?
- Which note this week stuck with you?
- Did the tips reach you as you expected?
- Were there awkward moments?
