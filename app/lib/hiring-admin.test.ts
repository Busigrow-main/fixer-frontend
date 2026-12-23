import { describe, expect, it } from "vitest";
import { canOpen } from "./erp";
import { age, answerText, applicationsPath, nextMove } from "./hiring-admin";

describe("hiring admin helpers", () => {
  const at = (status: string, more = {}) =>
    nextMove({ status, documents: [], ...more } as unknown as Parameters<typeof nextMove>[0]);

  it("offers the next stage in order", () => {
    expect(at("NEW")).toMatchObject({ to: "CALLED", blocked: undefined });
    expect(at("CALLED")).toMatchObject({ to: "SKILL_TEST", label: "Move to Skill test" });
    expect(at("SELECTED")).toBeNull();
    expect(at("REJECTED")).toBeNull();
  });

  it("needs a passing score to leave the skill test", () => {
    expect(at("SKILL_TEST")?.blocked).toBeTruthy();
    expect(at("SKILL_TEST", { skillScore: 5 })?.blocked).toBeTruthy();
    expect(at("SKILL_TEST", { skillScore: 6 })?.blocked).toBeUndefined();
  });

  it("needs ID, PAN and bank proof before adding a technician", () => {
    expect(at("DOCUMENTS", { documents: ["ID", "PAN", "PHOTO"] })?.blocked).toBeTruthy();
    expect(at("DOCUMENTS", { documents: ["ID", "PAN", "BANK"] })).toMatchObject({
      to: "SELECTED",
      label: "Add as technician",
      blocked: undefined,
    });
  });

  it("builds the list address and reads answers", () => {
    expect(applicationsPath({ stage: "", q: "raja & co", appliance: "", page: 2 })).toBe(
      "admin/hiring?q=raja+%26+co&page=2",
    );
    expect(answerText(["AC", "TV"])).toBe("AC, TV");
    expect(answerText([])).toBe("Not given");
    expect(answerText(undefined)).toBe("Not given");
    expect(answerText(false)).toBe("No");
    expect(age("2000-06-15", "2026-06-14")).toBe(25);
  });

  it("keeps applicants' details away from office staff", () => {
    const staff = { role: "STAFF", staffRoles: ["SUPERVISOR", "DISPATCH"] };
    expect(canOpen(staff, "/admin/hiring")).toBe(false);
    expect(canOpen(staff, "/admin/hiring/abc")).toBe(false);
    expect(canOpen({ role: "ADMIN" }, "/admin/hiring/abc")).toBe(true);
  });
});
