"use client";

import { useMemo, useState } from "react";

/**
 * The shift as something you play, not watch. Each task is one hour of the shift; the game
 * moves the clock forward as you finish tasks. Pay and outcomes still come from the engine:
 * completing the shift earns the day's pay, and hours lost to a power cut are hours you
 * could not work.
 */

export type Task = { id: number; title: string; detail: string; options: string[]; answer: number };

const REPAIRS: Omit<Task, "id">[] = [
  { title: "Cracked screen", detail: "A customer dropped their phone at the bus stop.", options: ["🪛 Replace the screen", "🔌 Clean the charging port", "🔋 Swap the battery"], answer: 0 },
  { title: "Will not charge", detail: "The charger works on other phones, just not this one.", options: ["🪛 Replace the screen", "🔌 Clean the charging port", "📶 Reset the network"], answer: 1 },
  { title: "Battery swollen", detail: "The back cover is lifting. It gets hot.", options: ["🔋 Swap the battery", "🧽 Dry it out", "🔊 Fix the speaker"], answer: 0 },
  { title: "Fell in water", detail: "Rain caught it in a keke. It switches off by itself.", options: ["🪛 Replace the screen", "🧽 Open it and dry it out", "📶 Reset the network"], answer: 1 },
  { title: "No sound on calls", detail: "The customer can hear nothing when people call.", options: ["🔊 Fix the earpiece speaker", "🔋 Swap the battery", "🔌 Clean the charging port"], answer: 0 },
  { title: "Stuck on the logo", detail: "It shows the logo and restarts again and again.", options: ["🧽 Dry it out", "💻 Reflash the software", "🪛 Replace the screen"], answer: 1 },
  { title: "Loose charging cable", detail: "It only charges if the cable is held at an angle.", options: ["🔌 Replace the charging port", "🔊 Fix the speaker", "🔋 Swap the battery"], answer: 0 },
  { title: "Camera blurry", detail: "Every photo looks foggy.", options: ["💻 Reflash the software", "🧽 Clean the camera lens", "🔌 Clean the charging port"], answer: 1 },
];

const SEWING: Omit<Task, "id">[] = [
  { title: "Ankara gown, fitted waist", detail: "A customer wants it for a wedding on Saturday.", options: ["📏 Take her measurements first", "✂️ Cut the fabric straight away", "🧵 Start with the hem"], answer: 0 },
  { title: "Uneven hem", detail: "The trousers you finished yesterday hang unevenly.", options: ["📏 Measure and re-pin the hem", "🔥 Iron it harder", "✂️ Cut both legs shorter"], answer: 0 },
  { title: "Aso-ebi for six", detail: "Six matching outfits for a family owambe.", options: ["✂️ Cut each one freehand", "📐 Cut all six from one pattern", "🧵 Sew one, then guess the rest"], answer: 1 },
  { title: "Broken zip", detail: "A skirt with a zip that will not close.", options: ["🔁 Replace the zip", "📌 Pin it shut", "🧵 Sew the opening closed"], answer: 0 },
  { title: "Too tight at the waist", detail: "The customer says the gown pinches.", options: ["✂️ Cut a new gown", "🧵 Let out the side seams", "📏 Tell her to lose weight"], answer: 1 },
  { title: "Thin chiffon", detail: "Delicate fabric keeps puckering under the needle.", options: ["⚡ Sew faster", "🪡 Use a fine needle and a slow stitch", "🔥 Iron it first at high heat"], answer: 1 },
  { title: "Agbada embroidery", detail: "The neckline needs a classic embroidered pattern.", options: ["🪡 Use the embroidery stitch along the marked pattern", "✂️ Cut the neckline wider", "📌 Glue on a trim"], answer: 0 },
  { title: "Button missing", detail: "A shirt is missing its third button.", options: ["🔘 Sew on a matching button", "📌 Use a safety pin", "✂️ Remove all the buttons"], answer: 0 },
];

const SELLING: Omit<Task, "id">[] = [
  { title: "Haggling customer", detail: "She likes the Ankara top but says your price is too high.", options: ["🤝 Offer a fair small discount and close the sale", "😤 Refuse and turn away", "💸 Halve the price"], answer: 0 },
  { title: "Wrong size", detail: "A man wants the shirt in a bigger size.", options: ["📦 Check your stock for his size", "🙅 Tell him it will stretch", "✂️ Cut it to fit"], answer: 0 },
  { title: "Paying by transfer", detail: "The customer wants to pay with a bank transfer.", options: ["📱 Confirm the alert on your phone before handing over", "👍 Trust the screenshot", "🙅 Refuse transfers"], answer: 0 },
  { title: "Rain is coming", detail: "Dark clouds over the market.", options: ["🧺 Cover the clothes with the tarpaulin", "🏃 Run home", "🙈 Hope it passes"], answer: 0 },
  { title: "Bulk order", detail: "A trader wants ten pieces for her shop.", options: ["🤝 Agree a bulk price and a delivery day", "💸 Give them away", "🙅 Only sell one at a time"], answer: 0 },
  { title: "Market levy", detail: "An official asks for the daily stall fee.", options: ["🧾 Pay it and ask for the receipt", "🏃 Hide", "💵 Pay without a receipt"], answer: 0 },
  { title: "Returning customer", detail: "Last week's customer is back with a friend.", options: ["😊 Greet her by name and show new stock", "🙄 Ignore them", "💸 Raise your prices"], answer: 0 },
  { title: "Counting the day's sales", detail: "Time to check what you made.", options: ["📒 Write sales and costs in your notebook", "🤷 Guess", "🎲 Count only the notes"], answer: 0 },
];

const OFFICE: Omit<Task, "id">[] = [
  { title: "Smudged parcel label", detail: "A parcel for Ikeja has an address you cannot read.", options: ["💻 Look up the order in the system", "📦 Send it anyway", "🗑️ Put it aside and forget it"], answer: 0 },
  { title: "Late delivery call", detail: "A customer calls: their delivery is two days late.", options: ["📞 Apologise, check tracking, give a new time", "🔇 Put them on hold forever", "🙅 Blame the rider"], answer: 0 },
  { title: "Invoice does not add up", detail: "The total is more than the items listed.", options: ["🧮 Recheck each line against the receipt", "✅ Approve it", "✂️ Round it down"], answer: 0 },
  { title: "Dispatch list", detail: "Your manager wants today's dispatch list by noon.", options: ["📊 Export today's orders and share them", "📝 Write it from memory", "⏰ Send it tomorrow"], answer: 0 },
  { title: "Damaged item", detail: "A rider reports a cracked TV screen in transit.", options: ["📸 Photograph it, log it, start a replacement", "🤫 Deliver it anyway", "🗑️ Throw it away"], answer: 0 },
  { title: "New colleague locked out", detail: "A new staff member cannot log in.", options: ["🔑 Request a password reset from IT", "📝 Share your password", "🙅 Tell them to go home"], answer: 0 },
  { title: "Printer out of toner", detail: "Waybills will not print.", options: ["📨 Log a request with admin and print elsewhere", "🔨 Shake the printer", "🙈 Stop printing for the day"], answer: 0 },
  { title: "Refund request", detail: "A customer wants their money back for a wrong item.", options: ["📋 Check the policy and process it", "🙅 Refuse all refunds", "💸 Refund double"], answer: 0 },
];

const LESSONS: Omit<Task, "id">[] = [
  { title: "Safety first", detail: "Before you open an inverter, what do you do?", options: ["Switch it off and disconnect the battery and solar inputs", "Tap the casing to check if it is warm", "Open it quickly while it is running"], answer: 0 },
  { title: "Solar basics", detail: "What do solar panels turn into electricity?", options: ["Wind", "Sunlight", "Heat from the ground"], answer: 1 },
  { title: "Battery terminals", detail: "On most batteries, the red terminal is…", options: ["Positive (+)", "Negative (-)", "Earth"], answer: 0 },
  { title: "Ventilation", detail: "Why keep inverter batteries somewhere with air flow?", options: ["So they look neat", "Charging can give off gas and heat; air flow keeps it safe", "So the panels charge faster"], answer: 1 },
  { title: "Fuses", detail: "A fuse in the battery cable is there to…", options: ["Protect against too much current and fire", "Make the battery last longer", "Store extra power"], answer: 0 },
  { title: "Load", detail: "A customer's inverter keeps tripping when the pressing iron is on. Most likely?", options: ["The panels are dirty", "The load is more than the inverter can carry", "The battery is too new"], answer: 1 },
];

export type WorkKind = "stall" | "kiosk" | "class" | "tailor" | "market" | "office";

/** Which mini-game a piece of work uses. */
export function workKindFor(activityId: string): WorkKind {
  const map: Record<string, WorkKind> = { stall: "stall", kiosk: "kiosk", course: "class", tailorShop: "tailor", marketDay: "market", officeJob: "office" };
  return map[activityId] ?? "stall";
}

export function tasksFor(kind: WorkKind, hours: number, day: number): Task[] {
  const pool = kind === "class" ? LESSONS : kind === "tailor" ? SEWING : kind === "market" ? SELLING : kind === "office" ? OFFICE : REPAIRS;
  return Array.from({ length: hours }, (_, i) => ({ id: i, ...pool[(i + day * 3) % pool.length] }));
}

type Props = {
  kind: WorkKind;
  tasks: Task[];
  done: number;
  /** Hours lost to a power cut (waited out), shown as skipped tasks. */
  lost: number;
  powerOut: boolean;
  onSolve: () => void;
};

const TITLES: Record<WorkKind, { title: string; who: string; icon: string; unit: string }> = {
  stall: { title: "Bayo Phone Clinic", who: "Customers are waiting. Pick the right fix for each phone.", icon: "📱", unit: "repair" },
  kiosk: { title: "Market repair kiosk", who: "Busy market day. Pick the right fix for each phone.", icon: "📱", unit: "repair" },
  class: { title: "Inverter repair class", who: "Mrs Adaeze asks the class. Pick the right answer.", icon: "🔋", unit: "answer" },
  tailor: { title: "Your tailoring shop", who: "Orders are piling up. Pick the right next step for each job.", icon: "🧵", unit: "job" },
  market: { title: "Market day", who: "Customers everywhere. Handle each one well.", icon: "🛍️", unit: "customer" },
  office: { title: "Logistics office", who: "Your inbox is full. Pick the right action for each task.", icon: "🗂️", unit: "task" },
};

export function WorkGame({ kind, tasks, done, lost, powerOut, onSolve }: Props) {
  const [wrong, setWrong] = useState<number | null>(null);
  const task = tasks[done + lost];
  const progress = useMemo(() => tasks.map((_, i) => (i < done ? "done" : i < done + lost ? "lost" : i === done + lost ? "now" : "todo")), [tasks, done, lost]);
  const t = TITLES[kind];
  if (!task) return null;

  return (
    <section className="work" aria-labelledby="work-title">
      <div className="work-head">
        <h2 id="work-title" className="work-title">{t.title}</h2>
        <ol className="work-progress" aria-label={`${done} of ${tasks.length} done`}>
          {progress.map((p, i) => (
            <li key={i} className={`pip ${p}`} title={p === "lost" ? "Lost to the power cut" : undefined} />
          ))}
        </ol>
      </div>
      <p className="work-who">{t.who}</p>
      <div className={`work-card${wrong !== null ? " shake" : ""}`} key={task.id}>
        <p className="work-icon" aria-hidden>{t.icon}</p>
        <p className="work-task">{task.title}</p>
        <p className="work-detail">{task.detail}</p>
        <div className="work-options">
          {task.options.map((o, i) => (
            <button
              key={o}
              type="button"
              className={`work-option${wrong === i ? " wrong" : ""}`}
              disabled={powerOut}
              onClick={() => {
                if (i === task.answer) {
                  setWrong(null);
                  onSolve();
                } else {
                  setWrong(i);
                }
              }}
            >
              {o}
            </button>
          ))}
        </div>
        {wrong !== null && <p className="work-hint">Not quite. Try another.</p>}
      </div>
      <p className="work-foot">Each {t.unit} is about one hour. {tasks.length - done - lost} to go.</p>
    </section>
  );
}

export function TravelCard({ text, sub, onContinue }: { text: string; sub: string; onContinue: () => void }) {
  return (
    <section className="travel" role="dialog" aria-labelledby="travel-title">
      <p className="travel-icon" aria-hidden>🚌</p>
      <h2 id="travel-title" className="travel-title">{text}</h2>
      <p className="travel-sub">{sub}</p>
      <button type="button" className="btn btn-primary" onClick={onContinue} autoFocus>
        Continue
      </button>
    </section>
  );
}
