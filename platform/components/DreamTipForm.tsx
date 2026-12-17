"use client";

import { useState } from "react";
import type { Dream } from "@/lib/dreams/DreamService";
import { dreamContribution } from "@/lib/dreams/math";
import { coverFeePence } from "@/lib/payments/fees";
import { addStarter, DREAM_STARTER, NOTE_STARTERS } from "@/lib/notes/starters";

const amounts = [300, 500, 1000, 2000];

function pounds(pence: number) {
  const whole = pence % 100 === 0;
  return `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`;
}

/** Small amounts read better as pence: "28p". */
function money(pence: number) {
  return pence < 100 ? `${pence}p` : pounds(pence);
}

export function DreamTipForm({
  workerId,
  venueId,
  workerName,
  dream
}: {
  workerId: string;
  venueId: string;
  workerName: string;
  dream: Dream | null;
}) {
  // Nothing is pre-selected and a tip is optional: a note on its own is a full thank-you (product rule 7).
  // null = not chosen yet, 0 = "Just a note".
  const [amount, setAmount] = useState<number | null>(null);
  const tipping = amount !== null && amount > 0;
  const tip = amount ?? 0;
  // Tips only count toward a dream when money is linked to it (sponsors switched on).
  const moneyDream = dream?.money_linked ? dream : null;
  const [linked, setLinked] = useState(Boolean(moneyDream));
  const [coverFee, setCoverFee] = useState(false);
  const [note, setNote] = useState("");
  const starters = dream ? [...NOTE_STARTERS, DREAM_STARTER] : [...NOTE_STARTERS];
  const fee = tipping ? coverFeePence(tip) : 0;
  const preview = moneyDream && linked && tipping ? dreamContribution(moneyDream, tip) : null;
  const afterPercent = preview && moneyDream ? Math.min(100, Math.round((preview.after / moneyDream.target_pence) * 100)) : 0;

  return (
    <form action="/api/v1/recognitions" method="post" className="mt-8 grid gap-6">
      <input type="hidden" name="workerId" value={workerId} />
      <input type="hidden" name="venueId" value={venueId} />
      {/* Left empty by people; bots that fill every field are turned away. */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <div className="grid gap-2">
        <label htmlFor="note" className="text-sm font-medium">
          Your note{" "}
          {tipping && <span className="font-normal text-ink/60">(optional with a tip)</span>}
        </label>
        {/* Starters help people who aren't sure what to write. Tapping one adds it; they can change it. */}
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]" role="group" aria-label="Ideas to start your note">
          {starters.map((starter) => (
            <button
              key={starter}
              type="button"
              onClick={() => setNote((current) => addStarter(current, starter))}
              aria-label={`Add “${starter}” to your note`}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-full bg-white px-3 text-sm text-ink/80 ring-1 ring-ink/15 hover:ring-ink/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral"
            >
              {starter}
            </button>
          ))}
        </div>
        <textarea
          id="note"
          name="message"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          required={!tipping}
          minLength={tipping ? undefined : 2}
          maxLength={280}
          rows={3}
          placeholder={dream ? `What did ${workerName} do that made your day? Or wish them luck with their dream.` : `What did ${workerName} do that made your day?`}
          className="rounded-xl border border-ink/15 bg-white px-4 py-3 outline-none focus:border-ink/40"
        />
      </div>

      <fieldset>
        <legend className="text-sm font-medium">
          Add a tip <span className="font-normal text-ink/60">(optional)</span>
        </legend>
        <div className="mt-2 grid grid-cols-5 gap-2">
          {[0, ...amounts].map((value) => (
            <label
              key={value}
              className="flex cursor-pointer items-center justify-center rounded-xl bg-white px-1 py-3 text-center text-lg font-semibold leading-tight ring-1 ring-ink/15 has-[:checked]:bg-ink has-[:checked]:text-white has-[:checked]:ring-ink has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-coral"
            >
              <input
                type="radio"
                name="amountPence"
                value={value}
                checked={amount === value}
                onChange={() => setAmount(value)}
                className="sr-only"
              />
              {value === 0 ? <span className="text-sm">No tip</span> : pounds(value)}
            </label>
          ))}
        </div>
      </fieldset>

      {moneyDream && tipping && (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-white p-4 ring-1 ring-ink/10 has-[:checked]:ring-2 has-[:checked]:ring-coral">
          <input
            type="checkbox"
            name="dreamLinked"
            checked={linked}
            onChange={(event) => setLinked(event.target.checked)}
            className="mt-1 h-5 w-5 accent-[#ff715b]"
          />
          <span>
            <span className="block font-semibold">Put my tip toward {workerName}&apos;s dream</span>
            <span className="mt-1 block text-sm leading-6 text-ink/70">
              {preview
                ? preview.match > 0
                  ? `Your ${pounds(preview.fromTip)} + a ${pounds(preview.match)} match from ${moneyDream.sponsor_name} takes ${workerName} to ${afterPercent}% of the goal.`
                  : `Your ${pounds(preview.fromTip)} takes ${workerName} to ${afterPercent}% of the goal.`
                : moneyDream.sponsor_name
                  ? `${moneyDream.sponsor_name} matches tips that go toward the dream.`
                  : "Your tip is counted toward the dream."}
            </span>
          </span>
        </label>
      )}

      {/* Shown once an amount is chosen. Unticked by default: the customer opts in to paying the fee. */}
      {tipping && (
        <label className="flex cursor-pointer items-center gap-3 text-sm text-ink/80">
          <input
            type="checkbox"
            name="coverFee"
            checked={coverFee}
            onChange={(event) => setCoverFee(event.target.checked)}
            className="h-5 w-5 accent-[#ff715b]"
          />
          <span>
            Add {money(fee)} for the card fee so {workerName} gets the full {pounds(tip)}
          </span>
        </label>
      )}

      <button className="rounded-full bg-coral px-5 py-4 text-lg font-semibold text-ink transition hover:bg-[#ff8a77]">
        {!tipping
          ? `Send note to ${workerName}`
          : preview
            ? `Send ${pounds(tip)} to ${workerName}'s dream`
            : coverFee
              ? `Continue to payment · ${pounds(tip + fee)}`
              : "Continue to payment"}
      </button>
      <p className="-mt-2 text-center text-sm text-ink/60">
        {tipping ? "Secure checkout with Stripe · No account needed" : "Free to send · No account needed"}
      </p>
    </form>
  );
}
