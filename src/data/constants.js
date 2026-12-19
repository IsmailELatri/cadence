export const CATEGORIES = [
  { id: "study", label: "Study", color: "violet" },
  { id: "work", label: "Work", color: "blue" },
  { id: "personal", label: "Personal", color: "rose" },
  { id: "fitness", label: "Fitness", color: "green" },
  { id: "projects", label: "Projects", color: "teal" },
];
export const PRIORITIES = [
  { id: "high", label: "High", color: "rose" },
  { id: "medium", label: "Medium", color: "amber" },
  { id: "low", label: "Low", color: "teal" },
];
export const PERIODS = [
  { id: "morning", label: "Morning", hint: "before 12:00" },
  { id: "afternoon", label: "Afternoon", hint: "12:00 – 18:00" },
  { id: "evening", label: "Evening", hint: "after 18:00" },
];
export const HABIT_COLORS = ["blue", "violet", "teal", "amber", "rose", "green"];
export const THEMES = [
  { id: "glass", label: "Glass" },
  { id: "aurora", label: "Aurora" },
  { id: "mono", label: "Mono" },
];

export const byId = (list, id) => list.find((item) => item.id === id);
export const categoryOf = (id) => byId(CATEGORIES, id) || CATEGORIES[2];
export const priorityOf = (id) => byId(PRIORITIES, id) || PRIORITIES[1];

export const QUOTES = [
  ["Small steps every day add up to big results.", "Unknown"],
  ["We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Will Durant"],
  ["The secret of getting ahead is getting started.", "Mark Twain"],
  ["You do not rise to the level of your goals. You fall to the level of your systems.", "James Clear"],
  ["Focus on being productive instead of busy.", "Tim Ferriss"],
  ["Discipline is choosing between what you want now and what you want most.", "Abraham Lincoln"],
  ["It always seems impossible until it's done.", "Nelson Mandela"],
  ["Done is better than perfect.", "Sheryl Sandberg"],
  ["Motivation gets you going, but habit gets you there.", "Zig Ziglar"],
  ["Action is the foundational key to all success.", "Pablo Picasso"],
  ["What you do every day matters more than what you do once in a while.", "Gretchen Rubin"],
  ["Start where you are. Use what you have. Do what you can.", "Arthur Ashe"],
  ["The best way to predict the future is to create it.", "Peter Drucker"],
  ["Well begun is half done.", "Aristotle"],
];
