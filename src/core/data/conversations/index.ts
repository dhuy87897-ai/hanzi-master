/**
 * Chu ky tinh hop thoai - truy van theo cap do, chu de va tu khoa.
 */

import type { Scenario } from "@/core/types";
import beginnerScenarios from "./beginner";
import advancedScenarios from "./advanced";

export const allScenarios: Scenario[] = [...beginnerScenarios, ...advancedScenarios];

/** Lay kich ban theo cap HSK (cap toi thieu = level). */
export function getScenariosByLevel(level: number): Scenario[] {
  return allScenarios.filter((s) => s.level <= level);
}

/** Lay kich ban theo chu de. */
export function getScenariosByTheme(theme: Scenario["theme"]): Scenario[] {
  return allScenarios.filter((s) => s.theme === theme);
}

/** Tim kich ban theo id. */
export function getScenario(id: string): Scenario | undefined {
  return allScenarios.find((s) => s.id === id);
}

/** Tim kich ban theo tieu de (tieng Viet hoac tieng Trung). */
export function searchScenarios(query: string): Scenario[] {
  const q = query.trim().toLowerCase();
  if (!q) return allScenarios;
  return allScenarios.filter((s) =>
    [s.title, s.titleZh, s.description, ...s.keyWords].some((f) =>
      f.toLowerCase().includes(q),
    ),
  );
}

export { beginnerScenarios, advancedScenarios };
