# Environment Variables

`NEXT_PUBLIC_APP_URL`  
Public URL used for QR codes, Stripe redirects, and the sitemap and robots file (`/sitemap.xml`, `/robots.txt`).

`NEXT_PUBLIC_SUPABASE_URL`  
Supabase project URL.

`NEXT_PUBLIC_SUPABASE_ANON_KEY`  
Supabase anon key, used for sign-in. Without a signed-in session it can't read venue or staff tables (migration 016).

`SUPABASE_SERVICE_ROLE_KEY`  
Server-only key for trusted writes.

`STRIPE_SECRET_KEY`  
Server-only Stripe API key.

`STRIPE_WEBHOOK_SECRET`  
Webhook signing secret used to verify Stripe events.

`NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`  
Optional client key for future embedded payment UI.

`CHAIN_ID`  
`8453` for Base, `84532` for Base Sepolia (testing). Moonbeam (1284/1287) shut down in 2026 and is refused.

`CHAIN_RPC_URL`  
Optional. Defaults to Base's public endpoint for `CHAIN_ID`; use a provider endpoint in production.

`CHAIN_OPERATOR_PRIVATE_KEY`  
Server-only key of the wallet that pays for records. Keep a small ETH balance on Base.

`ANCHOR_MODE`  
Optional. `batch` (default) writes one Merkle root an hour for every waiting tip; `single` writes each tip in its own transaction.

`OTS_CALENDARS`  
Optional. Comma-separated OpenTimestamps calendar URLs for the free Bitcoin backup. Defaults to the public calendars.

`CHAIN_LOW_BALANCE`  
Optional. Warning threshold in ETH for `/api/health/operator-wallet` (default 0.002).

`GRATIFI_PROTOCOL_CONTRACT_ADDRESS`  
Deployed contract address.

`MIN_TIP_AMOUNT_PENCE` / `MAX_TIP_AMOUNT_PENCE`  
Server-side payment amount limits.

`GRATIFI_DREAMS_ENABLED`  
Optional. Dreams are on by default: staff share what they're working toward, managers approve it,
and customers see it on the venue and tip pages. No money is linked to it. Set to `false` to hide
dreams everywhere.

`GRATIFI_SPONSORS_ENABLED`  
Optional. Off until legal review. `true` adds the money side of dreams: a cost and progress bar, tips
counted toward the dream, sponsor matching and the public Dream Wall. Demo mode follows the same
switch, so a demo for an owner shows exactly what pilot venues get. Set it to `true` in a demo only
when pitching to brands.

## Privacy notice and terms

These fill in the business details on `/privacy` and `/terms`. They're kept out of the code so the
public repository doesn't hold them. Anything not set shows in [square brackets] and is listed in the
page's draft banner. The pages are built ahead of time, so redeploy after changing them.

`GRATIFI_LEGAL_COMPANY_NAME`, `GRATIFI_LEGAL_COMPANY_NUMBER`, `GRATIFI_LEGAL_ADDRESS`  
The company that runs GratiFi, as registered at Companies House.

`GRATIFI_LEGAL_JURISDICTION`  
Where the company is registered and whose law governs the terms, for example `England and Wales`.

`GRATIFI_LEGAL_PRIVACY_EMAIL`, `GRATIFI_LEGAL_CONTACT_EMAIL`  
Where people send privacy questions and general questions.

`GRATIFI_LEGAL_ICO_NUMBER`  
Registration number with the Information Commissioner's Office.

`GRATIFI_LEGAL_DATA_REGION`  
Where the Supabase database is hosted, for example `London (UK)`.

`GRATIFI_LEGAL_UPDATED`  
The "Last updated" date shown on both pages.

`GRATIFI_LEGAL_APPROVED`  
Set to `true` only after the lawyer has signed off both pages. With every detail above set too, the
draft banner and the "For review" boxes disappear. Time periods in the text (how long data is kept, the
complaint window) are edited in the page code once the lawyer decides them.
