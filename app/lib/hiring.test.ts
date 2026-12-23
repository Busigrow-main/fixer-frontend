import { describe, expect, it } from "vitest";
import {
  FORM,
  STEPS,
  WORDS,
  choiceText,
  cleanAnswers,
  isInAppBrowser,
  isOptional,
  problemText,
  shownFields,
  stepOf,
  tidy,
} from "./hiring";
import type { FieldSpec, HiringForm } from "./hiring";

const form = (questions: HiringForm["questions"] = {}): HiringForm => ({
  open: true,
  questions,
  choices: {},
});
const field = (name: string): FieldSpec => {
  const found = STEPS.flatMap((step) => FORM[step].fields).find((f) => f.name === name);
  if (!found) throw new Error(name);
  return found;
};

describe("technician application form", () => {
  it("has every label, hint and message in Hindi", () => {
    const missing: string[] = [];
    const look = (value: unknown) => {
      if (!value || typeof value !== "object") return;
      if ("en" in value && "hi" in value) {
        if (!/[\u0900-\u097F]/.test(String(value.hi))) missing.push(String(value.en));
      } else Object.values(value).forEach(look);
    };
    look(FORM);
    look(WORDS);
    expect(missing).toEqual([]);
  });

  it("asks each question once", () => {
    const names = STEPS.flatMap((step) => FORM[step].fields.map((f) => f.name));
    expect(new Set(names).size).toBe(names.length);
  });

  it("hides the questions the admin turned off", () => {
    const names = (f: HiringForm) => shownFields("experience", f).map((x) => x.name);
    expect(names(form())).toContain("referencePhone");
    const hidden = names(form({ reference: "HIDDEN" }));
    expect(hidden).not.toContain("referenceName");
    expect(hidden).not.toContain("referencePhone");
    expect(hidden).toContain("years");
  });

  it("marks questions optional the way the API treats them", () => {
    expect(isOptional(field("fullName"), form())).toBe(false);
    expect(isOptional(field("appliances"), form())).toBe(false);
    expect(isOptional(field("email"), form())).toBe(true);
    expect(isOptional(field("has"), form())).toBe(true);
    expect(isOptional(field("email"), form({ email: "REQUIRED" }))).toBe(false);
    expect(isOptional(field("lastRole"), form({ lastWorkplace: "REQUIRED" }))).toBe(true);
  });

  it("explains each problem in the chosen language", () => {
    expect(problemText(field("phone"), "INVALID", "en")).toBe("Enter a 10-digit mobile number");
    expect(problemText(field("dob"), "UNDER_18", "en")).toMatch(/18 or older/);
    expect(problemText(field("appliances"), "REQUIRED", "en")).toBe("Tick at least one");
    expect(problemText(field("state"), "REQUIRED", "en")).toBe("Choose one");
    expect(problemText(field("consent"), "REQUIRED", "en")).toMatch(/Tick this box/);
    expect(problemText(field("city"), "REQUIRED", "hi")).toBe("कृपया इसे भरें");
  });

  it("shows new choices as typed when there is no Hindi for them", () => {
    expect(choiceText("AC", "hi")).toBe("एसी");
    expect(choiceText("AC", "en")).toBe("AC");
    expect(choiceText("Air cooler", "hi")).toBe("Air cooler");
    expect(stepOf(2, "en")).toBe("Step 2 of 5");
  });

  it("spots app browsers where Google sign-in fails", () => {
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) [FBAN/FB4A;FBAV/450.0]")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) Chrome/140.0 Mobile Safari")).toBe(
      false,
    );
  });

  it.each([
    ["fullName", " ravi  kumar", "Ravi Kumar"],
    ["fullName", "MD. ASIF", "Md. Asif"],
    ["fullName", "Ronald McDonald", "Ronald McDonald"],
    ["fullName", "रवि  कुमार", "रवि कुमार"],
    ["email", " Ravi.K@Gmail.COM ", "ravi.k@gmail.com"],
    ["phone", "+91 98765-43210", "9876543210"],
    ["phone", "\u200B९८७६५ ४३२१०", "9876543210"],
    ["city", "PATNA", "Patna"],
    ["pincode", "800 020", "800020"],
    ["house", " 12,\n Station   Road ", "12, Station Road"],
    ["summary", "Split AC \n\n\n\n gas  leak", "Split AC\n\ngas leak"],
    ["summary", "<b>AC</b> work", "AC work"],
    ["expectedPay", "₹ 18,000", "18000"],
  ])("formats %s %j as %j before sending", (name, typed, saved) => {
    expect(tidy(name, typed)).toBe(saved);
    expect(tidy(name, saved)).toBe(saved);
  });

  it("cleans a whole step and leaves ticks alone", () => {
    expect(
      cleanAnswers({ fullName: "ASHA", whatsapp: true, languages: ["Hindi", "Hindi"] }),
    ).toEqual({ fullName: "Asha", whatsapp: true, languages: ["Hindi"] });
  });
});
