import type { Answers, Step } from "./hiring";

/** Admin side of technician hiring. Mirrors the API's stages and rules. */
export const APPLICATION_STAGES = [
  "NEW",
  "CALLED",
  "SKILL_TEST",
  "DOCUMENTS",
  "SELECTED",
  "REJECTED",
] as const;
export type ApplicationStage = (typeof APPLICATION_STAGES)[number];
export const STAGE_LABEL: Record<ApplicationStage, string> = {
  NEW: "New",
  CALLED: "Called",
  SKILL_TEST: "Skill test",
  DOCUMENTS: "Documents",
  SELECTED: "Selected",
  REJECTED: "Rejected",
};

export type ApplicationRow = {
  _id: string;
  number: string;
  status: ApplicationStage;
  submittedAt: string;
  about: { fullName: string; phone: string };
  address: { area: string; city: string };
  skills: { appliances: string[] };
  experience: { years: string };
};
export type ApplicationDetail = {
  _id: string;
  number: string;
  status: ApplicationStage;
  submittedAt: string;
  accountEmail?: string;
  skillScore?: number;
  documents: string[];
  rejectReason?: string;
  technicianId?: string;
  history: { at: string; by: string; text: string; note?: boolean }[];
} & Record<Step, Answers>;

export const DOCUMENTS = [
  { value: "ID", label: "Original ID seen", must: true },
  { value: "PAN", label: "PAN seen", must: true },
  { value: "BANK", label: "Bank proof seen", must: true },
  { value: "CERTIFICATES", label: "Certificates seen" },
  { value: "PHOTO", label: "Photo taken" },
  { value: "REFERENCE", label: "Reference called" },
];
export const REJECT_REASONS = [
  "Did not answer calls",
  "Skill test not passed",
  "Lives too far away",
  "Pay did not match",
  "Documents did not match",
  "Applicant changed their mind",
];
export const PASS_SCORE = 6;

/** The next stage, and what still blocks it. Null when the decision is made. */
export function nextMove(
  application: Pick<ApplicationDetail, "status" | "skillScore" | "documents">,
) {
  const at = APPLICATION_STAGES.indexOf(application.status);
  const to = APPLICATION_STAGES[at + 1];
  if (application.status === "SELECTED" || application.status === "REJECTED") return null;
  const blocked =
    to === "DOCUMENTS" && !((application.skillScore ?? 0) >= PASS_SCORE)
      ? `Save a skill test score of ${PASS_SCORE} or more first.`
      : to === "SELECTED" &&
          !DOCUMENTS.every((d) => !d.must || application.documents.includes(d.value))
        ? "See the original ID, PAN and bank proof first."
        : undefined;
  return {
    to,
    label: to === "SELECTED" ? "Add as technician" : `Move to ${STAGE_LABEL[to]}`,
    blocked,
  };
}

export const QUESTION_LABELS: Record<string, string> = {
  email: "Email",
  languages: "Languages",
  work: "Work they can do alone",
  brands: "Brands worked on",
  lastWorkplace: "Last workplace",
  certificates: "Certificates",
  summary: "About their work",
  reference: "Reference",
  expectedPay: "Expected monthly pay",
  tools: "Tools they own",
  heardFrom: "How they heard about us",
};
/** Someone honest may have none of these to tick, so they cannot be required. */
export const TICK_ONLY_QUESTIONS = ["work", "brands", "certificates", "tools"];

export function applicationsPath(query: Record<string, string | number>) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(query)) if (value) params.set(name, String(value));
  return `admin/hiring?${params}`;
}

/** One answer as the hiring team reads it. */
export function answerText(value: Answers[string] | undefined): string {
  if (Array.isArray(value)) return value.join(", ") || "Not given";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return value || "Not given";
}

export function age(dob: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(dob.slice(0, 4));
  return today.slice(5) < dob.slice(5) ? years - 1 : years;
}
