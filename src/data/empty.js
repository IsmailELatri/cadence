// A fresh, empty workspace.
export function createEmptyData() {
  return {
    version: 1,
    settings: { name: "", theme: "glass", focusMinutes: 25, breakMinutes: 5, notifications: false, dailyGoal: 5 },
    tasks: [], habits: [], goals: [], challenges: [], journal: {}, sessions: [], weekPlans: {},
  };
}
