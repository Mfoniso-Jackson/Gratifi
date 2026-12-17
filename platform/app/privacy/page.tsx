import Link from "next/link";
import type { Metadata } from "next";
import { ForReview, LegalPage } from "@/components/LegalPage";
import { legalDetails } from "@/lib/legal";

export const metadata: Metadata = { title: "Privacy notice · GratiFi" };

const sections: Array<[string, string]> = [
  ["who", "Who we are"],
  ["what", "What we collect"],
  ["why", "Why we use it"],
  ["blockchain", "The permanent record"],
  ["sharing", "Who we share it with"],
  ["transfers", "Where it's stored"],
  ["retention", "How long we keep it"],
  ["cookies", "Cookies"],
  ["rights", "Your rights"],
  ["changes", "Changes to this notice"]
];

export default function PrivacyPage() {
  const legal = legalDetails().values;
  return (
    <LegalPage
      title="Privacy notice"
      updated={legal.updated}
      intro="GratiFi lets customers thank the people who served them with a tip and a note. This notice explains what personal data we hold when you use GratiFi, why, and what you can do about it."
      sections={sections}
    >
      <section id="who">
        <h2>1. Who we are</h2>
        <p>
          GratiFi is run by {legal.companyName}, a company registered in {legal.jurisdiction} (company number {legal.companyNumber}), at{" "}
          {legal.registeredAddress}. We are the controller of the personal data described here. Contact us at {legal.privacyEmail}.
        </p>
        <p className="mt-2">Our registration number with the Information Commissioner&apos;s Office (ICO) is {legal.icoNumber}.</p>
        <ForReview>Confirm whether GratiFi or the venue is the controller for each type of data (or whether they are joint controllers), especially tip notes that venues can see. Tips are paid to the venue, which passes them to staff through payroll.</ForReview>
      </section>

      <section id="what">
        <h2>2. What we collect</h2>
        <h3>If you leave a tip</h3>
        <ul>
          <li>The amount, the time, the venue and the staff member you thanked.</li>
          <li>Any note you write, and whether you chose to cover the card fee or put your tip toward a staff member&apos;s dream.</li>
          <li>A payment reference from Stripe. <strong>We never see or store your card details</strong>; Stripe handles them under its own privacy policy, and may ask for your email to send a receipt.</li>
          <li>Your IP address, used for up to an hour to stop people flooding the payment page.</li>
        </ul>
        <p className="mt-2">You don&apos;t need an account, and we don&apos;t ask for your name.</p>
        <h3>If you send a note without a tip</h3>
        <ul>
          <li>Your note, the time, the venue and the staff member you thanked.</li>
          <li>Your IP address, used for up to an hour to stop people flooding the page.</li>
        </ul>
        <p className="mt-2">
          Nothing else. Because no payment is made, the note isn&apos;t linked to you, so we can&apos;t find it from your details
          later. Please don&apos;t include your own name or contact details in it. Notes without a tip don&apos;t go into the permanent
          record.
        </p>
        <p className="mt-2">
          Your note belongs to the person you thanked as much as to the venue. If they choose to keep it, they can share it with a
          private link, for example with a future employer. The link shows your words, the venue and the month, and whether a tip
          came with it. Never your name, card details or the amount.
        </p>
        <ForReview>Whether customers need to be told this on the tip page itself, and whether sharing a customer&apos;s note with a third party at the staff member&apos;s request needs a separate lawful basis.</ForReview>
        <h3>If you receive tips</h3>
        <ul>
          <li>Your display name, role, venue and a photo if your manager adds one.</li>
          <li>Your email address, if you&apos;re invited to sign in and see your own tips.</li>
          <li>The tips and notes you receive (including notes sent without a tip), and any dream you share (its title, story and progress).</li>
          <li>
            The notes you choose to keep with &ldquo;Keep this one&rdquo;. Only you can see which ones. Your manager can&apos;t, and
            we only count how many staff kept at least one note.
          </li>
          <li>
            If you make a share link: the link, when you made it and when you switched it off. Anyone with the link sees your first
            name, the notes you&apos;ve kept, where you worked and the month of each note. Your manager can&apos;t see whether you
            shared. If you leave a venue, your notes and your link stay yours.
          </li>
          <li>How many times your QR code or NFC badge was scanned or tapped. This doesn&apos;t identify the customer.</li>
          <li>
            The days you open your own tips page (one record per day, not each visit). We use this only to see whether staff find
            their notes useful, as a total across each venue. It is never used to judge your work.
          </li>
          <li>
            If a manager hides a note left with a tip (for example because it was unkind), the time it was hidden. The note&apos;s text
            is removed. A note sent without a tip is deleted completely.
          </li>
        </ul>
        <h3>If you run a venue, or sponsor dreams</h3>
        <ul>
          <li>Your name, business contact details and the venue&apos;s details.</li>
          <li>Plan and billing details. Payment cards are handled by Stripe.</li>
          <li>Feedback and testimonials you give us, which we only quote with your permission.</li>
        </ul>
        <h3>If you ask about your data</h3>
        <p>What you tell us in the request, so we can find your records and reply.</p>
      </section>

      <section id="why">
        <h2>3. Why we use it, and our legal basis</h2>
        <ul>
          <li><strong>To take and record tips</strong>: to provide the service you asked for (contract).</li>
          <li><strong>To show staff and their managers the tips and notes they received</strong>: our legitimate interest, and theirs, in recognising good service.</li>
          <li><strong>To prevent fraud and abuse</strong>, such as rate-limiting the payment page: legitimate interests.</li>
          <li><strong>To keep payment records for tax</strong>: legal obligation.</li>
          <li><strong>To show a dream on the public Dream Wall</strong>: only when the staff member chooses to (consent).</li>
          <li><strong>To bill venues and sponsors</strong>: contract.</li>
          <li><strong>To count scans, taps and tips</strong> so venues can see what works: legitimate interests. These are totals only.</li>
          <li><strong>To see whether staff read their notes</strong>, from the days staff open their tips page: legitimate interests. We report this as a share of staff at a venue, not person by person, and never use it to assess anyone&apos;s work.</li>
          <li><strong>To let managers hide unkind notes</strong>, protecting staff: legitimate interests.</li>
        </ul>
        <ForReview>Check each legal basis, and whether a legitimate interests assessment is needed for showing notes to managers, for scan counts, and for recording the days staff open their tips page.</ForReview>
      </section>

      <section id="blockchain">
        <h2>4. The permanent record</h2>
        <p>
          Each tip gets a permanent public record so anyone can check it happened and hasn&apos;t been changed. We write a{" "}
          <strong>fingerprint</strong> (a cryptographic hash) of the tip to the Base blockchain, once an hour for all tips in that hour,
          and stamp that hour&apos;s record on the Bitcoin blockchain as a backup.
        </p>
        <p className="mt-2">
          The fingerprint is made from the tip&apos;s details, but <strong>no name, note or card detail can be read from it</strong>.
          Blockchain records can&apos;t be changed or deleted by anyone, including us. Each tip&apos;s fingerprint is mixed with a random secret
          kept only by us, so a short note can&apos;t be guessed from it. If you ask us to delete your data, we delete that secret along
          with everything that identifies you, so the fingerprint can never be linked back to you.
        </p>
        <ForReview>Whether these hashes count as personal data under UK GDPR (they are pseudonymous while we hold the linking data), and whether this explanation and the erasure approach are enough. Each tip&apos;s fingerprints are salted with a random value kept only in GratiFi&apos;s database, which is erased on a deletion request.</ForReview>
      </section>

      <section id="sharing">
        <h2>5. Who we share it with</h2>
        <ul>
          <li><strong>The venue</strong>: managers see tips and notes for their own staff.</li>
          <li><strong>Stripe</strong>: card payments, subscriptions and invoices. Tips are paid to the venue&apos;s own Stripe account.</li>
          <li><strong>Supabase</strong>: our database and sign-in.</li>
          <li><strong>Vercel</strong>: hosts the website.</li>
          <li><strong>Upstash</strong>: short-lived rate-limit counters.</li>
          <li><strong>Sponsors</strong>: totals only (views, tips and dreams funded). Never a customer&apos;s details or notes.</li>
          <li><strong>The public</strong>: a staff member&apos;s first name and dream on the Dream Wall, only if they choose; and tip fingerprints on public blockchains.</li>
        </ul>
        <p className="mt-2">We don&apos;t sell personal data, and we don&apos;t use it for advertising.</p>
      </section>

      <section id="transfers">
        <h2>6. Where it&apos;s stored</h2>
        <p>
          Our database is hosted in {legal.dataRegion}. Some of our providers may process data outside the UK. Where they do, we use the
          safeguards UK law requires, such as the UK International Data Transfer Agreement or Addendum.
        </p>
        <ForReview>Confirm each provider&apos;s region and transfer mechanism, and list them.</ForReview>
      </section>

      <section id="retention">
        <h2>7. How long we keep it</h2>
        <ul>
          <li>Tip amounts and payment references: 6 years, for tax records.</li>
          <li>Notes: for as long as the tip is kept, unless you ask us to delete them sooner.</li>
          <li>Notes sent without a tip: until the staff member&apos;s profile is removed, or sooner if they or their venue ask.</li>
          <li>Staff profiles: until the staff member is removed, then [period].</li>
          <li>IP addresses for rate limiting: up to one hour.</li>
          <li>The days staff opened their tips page: [period], then deleted.</li>
          <li>Data requests and our replies: [2 years], to show we handled them.</li>
          <li>Blockchain fingerprints: permanently, as explained above.</li>
        </ul>
      </section>

      <section id="cookies">
        <h2>8. Cookies</h2>
        <p>
          We only use the cookies needed to keep venue owners and staff signed in. Customers leaving a tip don&apos;t get any cookies
          from us. There are no advertising or analytics cookies. Stripe&apos;s checkout page sets its own cookies to prevent fraud.
        </p>
      </section>

      <section id="rights">
        <h2>9. Your rights</h2>
        <p>
          You can ask for a copy of your data, ask us to correct or delete it, object to how we use it, or ask us to limit it. Use{" "}
          <Link href="/privacy/requests" className="underline">our data request form</Link>; we reply within one month.
        </p>
        <p className="mt-2">
          If you&apos;re unhappy with how we&apos;ve handled your data, you can complain to the ICO at ico.org.uk or on 0303 123 1113.
        </p>
      </section>

      <section id="changes">
        <h2>10. Changes to this notice</h2>
        <p>We&apos;ll update the date at the top when this notice changes, and tell venues by email about significant changes.</p>
      </section>
    </LegalPage>
  );
}
