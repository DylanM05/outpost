export interface ExplainOption {
  text: string;
  correct: boolean;
  whyNot: string;
}

export interface Explain {
  question: string;
  model: string;
  options: ExplainOption[];
}

export function parseExplain(section: string, fail: (message: string) => never): Explain {
  const [intro, ...items] = section.split(/^\d+\.[ \t]+/m);
  const [question, model, extra] = intro.split(/^Model answer:/m).map(part => part.trim());
  if (extra !== undefined) fail('Explain needs exactly one "Model answer:" paragraph');
  if (!model) fail('Explain needs a "Model answer:" paragraph');
  if (!question) fail('Explain needs a question before "Model answer:"');
  if (items.length < 3 || items.length > 4) fail("Explain needs 3 or 4 options");

  const marker = /^\(correct\)(\s|$)/;
  if (items.filter(item => marker.test(item)).length !== 1) fail("Explain needs exactly one (correct) option");
  const options = items.map((item, i) => {
    const [first, ...lines] = item.trimEnd().split("\n");
    const correct = marker.test(first);
    const text = first.replace(marker, "").trim();
    if (!text) fail(`option ${i + 1} needs text`);
    const reason = lines.join("\n").match(/^[ \t]+Why not:(.*)$/);
    if (lines.length && !reason) fail(`option ${i + 1} expects one indented "Why not:" line`);
    if (correct && reason) fail(`the correct option can't have "Why not:"`);
    const whyNot = reason?.[1].trim() ?? "";
    if (!correct && !whyNot) fail(`option ${i + 1} needs a "Why not:" line`);
    return { text, correct, whyNot };
  });
  return { question, model, options };
}
