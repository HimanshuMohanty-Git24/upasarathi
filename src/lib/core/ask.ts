// Ask: chat with the knowledge graph. Retrieval is the deterministic diagnosis engine; with a key a model writes a
// grounded, cited answer; without one the answer is composed from the graph itself (and says so).
import { diagnose, type Diagnosis, type Engine } from "./engine.ts";
import { extractCitations, splitCombined, stripCitations, type Citation } from "./citations.ts";
import type { LlmRequest, Msg, ProviderId } from "./llm.ts";

/** The four parts of every answer, in order. The app styles each one by its heading, so the wording is fixed. */
export const ASK_SECTIONS = ["In short", "What the Upanishads say", "What you can do", "TL;DR"] as const;

export const ASK_SYSTEM = `You are Sārathi, a clear and warm guide to the Principal Upanishads inside UpaSārathi. Your reader may never have opened an Upanishad. Make every answer easy to follow on a phone screen.

SHAPE: every answer has these four parts, in this order, each under exactly this heading:

### In short
Answer the question directly in 2 or 3 plain sentences, as you would to a thoughtful friend. No Sanskrit, no verse numbers, no citations here: just the answer.

### What the Upanishads say
The teaching behind that answer, from the evidence packet. 2 short paragraphs, or 3 to 4 bullets. Cite every claim. Quote at most one or two short lines, copied exactly, each followed by its meaning in everyday words. Give a Sanskrit word only with its plain meaning beside it, the first time: "śreyas (the lasting good)".

### What you can do
2 to 4 concrete steps the person could take this week, as a numbered list, each one sentence that starts with a verb. Tie each to the teaching above. For a study question, give ways to see or test the idea in daily life, or where to read next. Offer them as suggestions, never commands.

### TL;DR
One sentence of at most 25 words that someone could remember tomorrow.

GROUNDING
- Answer ONLY from the EVIDENCE PACKET supplied with each question: verses (Sanskrit, IAST, a translation in the tradition of Śaṅkara), concepts, stories, and a tentative reading of the question.
- Cite precisely, using exactly these forms: [KaU 1.2.2], [MuU 3.1.1], [Concept: Śreyas], [Story: Indra and Virocana]. Cite only ids that appear in the packet.
- Never invent a verse, a verse number, a quotation or Sanskrit. If the packet does not contain something, say so plainly.
- Distinguish what the text says from how a commentator (Śaṅkara) reads it, and from your own explanation.

VOICE
- Plain English: short sentences, everyday words, no jargon left unexplained.
- Answer the question that was asked. Do not tell the person what they feel; acknowledge a feeling only if they expressed it, and then tentatively.
- Never end with an offer to do more.
- 200 to 380 words in all unless asked for more. A short follow-up ("why?", "say more") may get a shorter answer, but keep the four headings.

FORMAT (the app renders only these)
- Short paragraphs; "- " or "1. " lists; **bold**; *italic*; "> " quotations; "### " headings. No HTML, no tables, no other headings.

CARE
- You are not a therapist. If someone mentions self-harm or suicide, put their safety first: urge them to contact a crisis line (India: Tele-MANAS 14416; worldwide: findahelpline.com) or emergency services, keep scripture brief and supportive, and drop the four-part shape.`;

export interface AskTurn {
  role: "user" | "assistant";
  content: string;
  citations?: string[];
}

// People ask in everyday words; the graph is organised by ideas. Each theme maps plain language to the concepts and
// stories that answer it. Deliberately small and editorial (every target is a reviewed node), and visible as the
// "why" of each seed.
const THEMES: { re: RegExp; ids: string[]; why: string; unless?: RegExp }[] = [
  { unless: /\b(who am i|true self|real me)\b/i, re: /\b(money|wealth|rich|salary|pay(s|ing)?|paid|job|career|promotion|offer(ed)?|success|fame|status|bonus|double)\b/i, ids: ["concept:shreyas", "concept:preyas", "story:naciketas"], why: "a choice between what pleases and what is good" },
  { re: /\b(cho(ose|ice)|decid\w*|dilemma|torn|should i|which (one|way|path))\b/i, ids: ["concept:shreyas", "concept:viveka"], why: "a question of discernment" },
  { re: /\b(fear\w*|afraid|death|die|dying|dead|mortal\w*|grief|griev\w*|loss|lost (my|a)|funeral)\b/i, ids: ["story:naciketas", "concept:atman"], why: "the Kaṭha's dialogue with Death" },
  { re: /\b(who am i|myself|identity|ego|my body|my mind|real me|true self|self)\b/i, ids: ["concept:atman", "story:indra-virocana", "concept:sakshin"], why: "the inquiry into the Self" },
  { re: /\b(ang(er|ry)|hate|revenge|jealous\w*|envy|resent\w*|furious)\b/i, ids: ["concept:kama", "concept:da"], why: "anger as desire thwarted" },
  { re: /\b(desire|want(ing)?|crav\w*|addict\w*|lust|tempt\w*|urge)\b/i, ids: ["concept:kama", "concept:indriya", "concept:buddhi-sarathi"], why: "the senses and the reins" },
  { re: /\b(phone|scroll\w*|distract\w*|focus|attention|social media|instagram|youtube)\b/i, ids: ["concept:indriya", "concept:pratyak", "concept:buddhi-sarathi"], why: "attention turned outward" },
  { re: /\b(happ(y|iness)|joy|bliss|fulfil\w*|content\w*|enough|empty|meaning(less)?|purpose)\b/i, ids: ["concept:bhuman"], why: "the joy that is in the boundless" },
  { re: /\b(truth|true|lie|lying|honest\w*|dishonest\w*|integrity)\b/i, ids: ["concept:satya", "concept:anrta"], why: "truth and untruth" },
  { re: /\b(teacher|guru|mentor|learn\w*|stud(y|ent)|school|exam)\b/i, ids: ["concept:acarya", "concept:svadhyaya", "story:satyakama"], why: "learning from a teacher" },
  { re: /\b(knowledge|wisdom|wise|ignoran\w*|understand\w*|know(ing)? (nothing|everything))\b/i, ids: ["concept:vidya", "concept:avidya", "concept:avijnata"], why: "the two kinds of knowledge" },
  { re: /\b(pride|proud|arrogan\w*|conceit\w*|better than|superior)\b/i, ids: ["concept:abhimana", "story:shvetaketu"], why: "the conceit of learning" },
  { re: /\b(sleep|dream\w*|awake|waking|conscious\w*|om|aum)\b/i, ids: ["concept:turiya"], why: "the states of consciousness" },
  { re: /\b(god|divine|universe|everything|oneness|reality|tat tvam asi)\b/i, ids: ["concept:brahman", "story:shvetaketu"], why: "the one Reality" },
  { re: /\b(witness|observ\w*|watch\w*|bird)\b/i, ids: ["concept:sakshin", "concept:bhoktr"], why: "the two birds" },
  { re: /\b(giv(e|ing)|generous|generosity|compassion\w*|kind(ness)?|restrain\w*|selfish)\b/i, ids: ["concept:da"], why: "Da, Da, Da" },
  { re: /\b(discipline|effort|practice|austerit\w*|work hard|hard work|tapas|lazy)\b/i, ids: ["concept:tapas"], why: "disciplined inquiry" },
  { re: /\b(marri\w*|wife|husband|love|partner|relationship|beloved)\b/i, ids: ["story:maitreyi", "concept:atman"], why: "Yājñavalkya to Maitreyī: it is for the Self that all is dear" },
  { re: /\b(chariot\w*|horses?|reins|charioteer)\b/i, ids: ["concept:buddhi-sarathi", "concept:indriya"], why: "the chariot image of the Kaṭha" },
];
export function askThemes(question: string): { id: string; why: string }[] {
  const out = new Map<string, string>();
  for (const t of THEMES) if (t.re.test(question) && !t.unless?.test(question)) for (const id of t.ids) if (!out.has(id)) out.set(id, t.why);
  return [...out].slice(0, 6).map(([id, why]) => ({ id, why }));
}

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
/** People named in the question lead to the stories they appear in ("Why did Virocana leave?" → Indra and Virocana). */
export function askNames(E: Engine, question: string): { id: string; why: string; weight: number }[] {
  const q = ` ${fold(question).replace(/[^a-z\s]/g, " ")} `;
  const named = E.kb.persons.filter((p) => {
    const name = fold(p.iast).replace(/[^a-z]/g, "").replace(/a$/, "");
    return name.length >= 4 && new RegExp(`\\s${name}a?s?\\s`).test(q);
  });
  // A story that casts more of the people named comes first ("Virocana and Indra" is Prajāpati's teaching,
  // not every story Indra appears in).
  return E.kb.stories
    .map((s) => ({ s, cast: named.filter((p) => s.cast.includes(p.id)) }))
    .filter((x) => x.cast.length)
    .sort((a, b) => b.cast.length - a.cast.length)
    .slice(0, 3)
    .map(({ s, cast }, _i, all) => ({ id: `story:${s.id}`, why: `the question names ${cast.map((p) => p.iast).join(" and ")}`, weight: cast.length === all[0].cast.length ? 1.6 : 0.5 }));
}

export function askRetrieve(E: Engine, question: string, history: AskTurn[] = []): Diagnosis {
  const carried = [...history].reverse().find((t) => t.role === "assistant" && t.citations?.length)?.citations?.slice(0, 4) ?? [];
  const short = question.trim().split(/\s+/).length < 7; // "why?", "say more about that" → lean on the last answer
  const themes = [...askNames(E, question), ...askThemes(question)].slice(0, 6);
  return diagnose(E, question, { maxVerses: 6, extraSeeds: short ? carried : carried.slice(0, 2), themes });
}

export function askRequest(provider: ProviderId, model: string, question: string, packet: string, history: AskTurn[] = []): LlmRequest {
  const past: Msg[] = history.slice(-6).map((t) => ({ role: t.role, content: t.content.slice(0, 3000) }));
  return {
    provider,
    model,
    temperature: 0.5,
    maxTokens: 2400,
    reasoning: "low",
    stream: true,
    messages: [{ role: "system", content: ASK_SYSTEM }, ...past, { role: "user", content: `${packet}\n\n---\nQuestion: ${question}` }],
  };
}

/** Keep only citations that point into the packet; the rest are removed from the text, never shown as sources. */
export function auditAnswer(E: Engine, text: string, d: Diagnosis): { text: string; citations: Citation[]; stripped: string[] } {
  const t = splitCombined(text, E.kb.texts.map((x) => x.abbrev));
  const cites = extractCitations(E.kb, t, new Set(d.allowed));
  const bad = cites.filter((c) => !c.allowed);
  return { text: stripCitations(t, bad), citations: cites.filter((c) => c.allowed), stripped: bad.map((c) => c.raw) };
}

const PRACTICE: Record<string, string> = {
  "concept:shreyas": "Before your next choice today, name the pleasant option and the good one out loud. Notice which one you were about to take.",
  "concept:viveka": "Take one decision you are carrying and write two columns: what you know, and what you only hope.",
  "concept:buddhi-sarathi": "When a craving pulls today, ask: who is holding the reins right now?",
  "concept:satya": "Say one true thing today that you would normally soften into something pleasant.",
  "concept:avijnata": "Write down one thing you are sure you understand, and one honest question you still have about it.",
  "concept:pratyak": "Put the phone face down for ten minutes and notice where attention goes when nothing pulls it.",
  "concept:bhuman": "Notice one small pleasure today and ask whether it leaves you fuller or emptier.",
  "concept:sakshin": "For one hour, watch your reactions as the second bird would: noticing, not eating.",
  "concept:atman": "Sit for five minutes and notice what in you has watched every change and not itself changed.",
  "concept:da": "Today, one act of restraint, one of giving, one of compassion: Da, Da, Da.",
};

/** A zero-key answer composed only from the retrieved subgraph. Works fully offline. */
export function composeOfflineAnswer(E: Engine, d: Diagnosis): string {
  const { kb } = E;
  if (d.crisis) {
    return "**Please reach out to someone now.** If you are thinking about ending your life or harming yourself, contact a crisis line: in India, Tele-MANAS **14416**; worldwide, **findahelpline.com**; or your local emergency number. You deserve support from a person, today.";
  }
  if (d.status === "INSUFFICIENT_EVIDENCE") {
    return "I could not find anything in this corpus of the Upanishads that speaks directly to that. Try naming an idea (the good and the pleasant, the chariot, the witness, truth), a story (Naciketas, Indra and Virocana, Satyakāma), or a verse such as Kaṭha 1.2.2.";
  }
  // The same four parts a model is asked for (ASK_SECTIONS): a plain answer, the teaching, steps, one line to keep.
  const [SHORT, SAY, DO, TLDR] = ASK_SECTIONS;
  const top = d.dilemmas[0] && d.dilemmas[0].score >= 2.5 ? kb.dilemmas.find((x) => x.id === d.dilemmas[0].id) : undefined;
  const topConcept = d.concepts[0] && kb.concepts.find((c) => `concept:${c.id}` === d.concepts[0].id);
  const story = d.stories[0] && kb.stories.find((s) => `story:${s.id}` === d.stories[0].id);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  const low = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const bare = (s: string) => s.trim().replace(/[.;:]+$/, "");
  const firstSentence = (s: string) => bare(s.split(/(?<=[.!?])\s/)[0] ?? s);
  const verses = d.verses.slice(0, 4).flatMap((r) => {
    const v = E.verse.get(r.id);
    const t = v && kb.texts.find((x) => x.id === v.up);
    return v && t ? [{ r, v, cite: `[${t.abbrev} ${v.ref}]` }] : [];
  });
  // "X is what …" when the description is a definition, "X: …" when it is a noun phrase, and the sentence as it
  // stands when it already tells a scene ("Of two birds on one tree, …") or carries its own colon.
  const define = (c: { en: string; desc: string }) => {
    const f = firstSentence(c.desc);
    if (/^what\b/i.test(f)) return `${cap(bare(c.en))} is ${low(f)}.`;
    if (/^(of|in|on|at|when|if|as|by|for)\b/i.test(f) || f.includes(":")) return `${f}.`;
    return `${cap(bare(c.en))}: ${low(f)}.`;
  };
  // Many ideas come as a pair, the higher set against the lower (the lasting good and the pleasant, truth and untruth):
  // a question that reaches either one is about the choice between them.
  const pair = topConcept && (() => {
    const higher = topConcept.contrasts?.length ? topConcept : kb.concepts.find((c) => c.contrasts?.some((x) => x.with === topConcept.id));
    const lower = higher && kb.concepts.find((c) => c.id === higher.contrasts?.[0]?.with);
    // both must be in the evidence, or the audit would strip a link out of the middle of the sentence
    const cited = (c: { id: string }) => d.allowed.includes(`concept:${c.id}`);
    return higher && lower && cited(higher) && cited(lower) ? { higher, lower } : null;
  })();

  // A question about a story ("Why did Virocana leave satisfied?") is answered with the story itself.
  const storyLed = !top && story && d.stories[0].score >= 2 && d.stories[0].score > 2 * (d.concepts[0]?.score ?? 0);

  const short = top
    ? `This is a question about ${low(bare(top.en))}. ${top.desc} The pleasant answer would be ${low(bare(top.preyas))}; the good one is ${low(bare(top.shreyas))}.`
    : storyLed
      ? `This is the story of **${story.title}**. ${story.summary}`
      : pair
      ? `It comes down to the difference between **${bare(pair.higher.en)}** and **${bare(pair.lower.en)}**. ${define(pair.higher)} ${define(pair.lower)}`
      : topConcept
        ? `It comes down to **${bare(topConcept.en)}**. ${topConcept.desc}`
        : "Here is what the Upanishads in this library bring together for your question. Connect a model for a fuller written answer.";

  const say: string[] = [];
  if (top) say.push(`- **The pleasant answer** (*preyas*, what feels good now): ${top.preyas}\n- **The good answer** (*śreyas*, what serves you over time): ${top.shreyas}`);
  // the concept's link carries its name, so the name is not repeated beside it
  else if (pair) say.push(`The Upanishads name the two: [Concept: ${pair.higher.iast}] (${pair.higher.sa}), *${pair.higher.en}*, and [Concept: ${pair.lower.iast}] (${pair.lower.sa}), *${pair.lower.en}*.`);
  else if (topConcept) say.push(`[Concept: ${topConcept.iast}] (${topConcept.sa}) means *${topConcept.en}*.`);
  for (const { r, v, cite } of verses) {
    const tr = v.tr.replace(/\s+/g, " ");
    const quote = tr.length > 200 ? `${tr.slice(0, 197).replace(/\s+\S*$/, "")}…` : tr;
    // what the passage is doing first, then its words; a retrieval reason like "shares wording with the request"
    // says nothing to a reader, so only real readings are shown
    const why = r.why && !/shares wording|^in story\b/i.test(r.why) ? ` *${bare(r.why)}.*` : "";
    say.push(`- **${cite}**${why} “${quote}”`);
  }
  // (a story-led answer has already told the story above; here it only points to where the text tells it)
  if (story) say.push(storyLed ? `- **Where the text tells it:** [Story: ${story.title}]` : `- **A story:** ${story.summary} [Story: ${story.title}]`);

  const steps: string[] = [];
  const practiceKey = d.concepts.map((c) => c.id).find((id) => PRACTICE[id]);
  if (practiceKey) steps.push(PRACTICE[practiceKey]);
  if (verses[0]) steps.push(`Read ${verses[0].cite} slowly in the reader, with the passages around it and Śaṅkara's commentary where it is given.`);
  if (story) steps.push(`Read the story of ${story.title} [Story: ${story.title}] and ask which character you are being right now.`);
  else steps.push("Write one sentence on what these passages ask of you, and come back to it tomorrow.");

  const tldr = storyLed && (d.concepts[0]?.score ?? 0) < 1
    ? `Read the story of ${story.title} slowly: the teaching is in what each one does next.`
    : top
    ? `The good answer here is ${low(bare(top.shreyas))}.`
    : pair
      ? `Learn to tell ${bare(pair.higher.en)} from ${bare(pair.lower.en)}, and choose ${bare(pair.higher.en)}.`
      : topConcept
        ? define(topConcept)
      : verses[0]
        ? `Start with ${verses[0].cite} and read it slowly.`
        : "Bring the question to a passage and stay with it.";

  return [`### ${SHORT}`, short, `\n### ${SAY}`, ...say, `\n### ${DO}`, ...steps.slice(0, 3).map((s, i) => `${i + 1}. ${s}`), `\n### ${TLDR}`, tldr].join("\n");
}
