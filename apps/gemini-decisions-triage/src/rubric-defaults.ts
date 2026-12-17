import type { RubricQuestion } from "./shared/types.ts";

const DEFAULT_RUBRIC: RubricQuestion[] = [
  {
    localId: "q-needs-action",
    label: "Needs action?",
    type: "noul",
    instructions: "Does this item need action from the team?",
    trueDescription: "A person should do something about this item.",
    falseDescription: "No follow-up is required.",
    options: [
      { id: "yes", description: "Yes" },
      { id: "no", description: "No" },
    ],
    levels: ["Low", "High"],
  },
  {
    localId: "q-contains-pii",
    label: "Contains PII?",
    type: "noul",
    instructions: "Does this item contain personal information such as a name, address, phone number, or email?",
    trueDescription: "It includes a person's name, contact details, address, or account identifier.",
    falseDescription: "It has no personal information.",
    options: [
      { id: "yes", description: "Yes" },
      { id: "no", description: "No" },
    ],
    levels: ["Low", "High"],
  },
  {
    localId: "q-route",
    label: "Route",
    type: "choice",
    instructions: "Which queue should handle this item?",
    trueDescription: "",
    falseDescription: "",
    options: [
      { id: "bug", description: "A defect, error, or broken behavior." },
      { id: "feature", description: "A request for new behavior or an improvement." },
      { id: "billing", description: "Payment, invoice, subscription, or refund." },
      { id: "spam", description: "Unsolicited, irrelevant, or abusive." },
    ],
    levels: ["Low", "High"],
  },
  {
    localId: "q-urgency",
    label: "Urgency",
    type: "score",
    instructions: "How urgent is this item?",
    trueDescription: "",
    falseDescription: "",
    options: [
      { id: "low", description: "Low" },
      { id: "high", description: "High" },
    ],
    levels: [
      "Can wait. No time pressure.",
      "Low. Handle in the normal queue.",
      "Medium. Schedule it soon.",
      "High. Needs attention today.",
      "Critical. Drop other work.",
    ],
  },
];

export function createDefaultRubric(): RubricQuestion[] {
  return structuredClone(DEFAULT_RUBRIC);
}

export function createBlankQuestion(): RubricQuestion {
  const localId = crypto.randomUUID();
  return {
    localId,
    label: "New gate",
    type: "noul",
    instructions: "Does this item need a closer look?",
    trueDescription: "Yes, someone should look at it.",
    falseDescription: "No, it can be ignored.",
    options: [
      { id: "yes", description: "It needs a closer look." },
      { id: "no", description: "It does not." },
    ],
    levels: ["Not really", "Very much"],
  };
}
