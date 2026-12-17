# Pilot Metrics Guide

The pilot dashboard focuses on proof that venues can deploy GratiFi and customers will use it.

## Primary Metrics

- Active pilot venues.
- Workers onboarded.
- QR codes generated.
- Recognition events per venue.
- Total tip volume.
- Stripe success rate.
- On-chain record rate (tips recorded on Base).

## Pilot Targets

The pilot runs with 3 independent venues from 1 February to 2 March 2027. The decision is on 3 March 2027.

- More than 30% of scans become tips.
- More than 50% of tips include a note.
- More than 60% of staff read their tips each week.
- 2 of 3 owners commit to a paid plan starting 3 March, not just say they like it.

These match the stage 1 measures in `docs/strategy/README.md`. Write down what owners and staff say in
their own words, as well as the numbers.

## Pilot Scorecard

The top of `/admin/pilot` works out the four targets automatically, from venues marked `live` or
`completed`, counting only activity since each venue's pilot start date:

- **Scans that become tips:** paid tips divided by QR scans and NFC taps. Refunded and disputed tips
  don't count. Notes sent without a tip (migration 020) are shown beside this figure but don't count
  toward it, so the target means the same as when it was set. Watch both: lots of free notes and few
  tips is a different result from few of either.
- **Tips with a note:** paid tips with a note, divided by all paid tips.
- **Staff reading their tips each week:** for each full week since the pilot started, the share of
  active staff who opened their tips page at least once, averaged. Each visit is logged once a day per
  staff member (migration 018).
- **Owners committed to paying:** owners who agreed to start a plan on 3 March, out of all pilot
  owners. Ask on day 25: "Will you start the Starter plan on 3 March?" Count only a clear yes, ideally
  with the plan chosen in the app. "Not yet" and "maybe" don't count. Record each answer on the
  venue's pilot profile ("Day 25: will the owner start paying on 3 March?").

Under the scorecard, the page also shows how many pilot staff have kept at least one note with
"Keep this one". It isn't a target. It's an early sign of whether a private gratitude journal is worth
building after the pilot. Only the count is shown, never which notes anyone kept.

Two pilot features have no scorecard number, so ask about them in the interviews instead:

- **Note starters** on the tip page (tappable phrases like "So patient with me."). They aim to lift
  "Tips with a note". There's no before-and-after comparison, so ask staff whether notes feel
  personal or copied.
- **This week** (`/admin/summary`): each owner's weekly summary. Ask whether they opened it and read
  any of it to their team (question 5 for owners in `docs/strategy/customer-assumptions.md`).

Set each venue's start date on its pilot profile, so set-up tests aren't counted.

## Exporting

- Use `/admin/pilot` to export pilot CSV.
- Use each venue profile to export venue summary JSON.
- Use each case-study page to export markdown.
