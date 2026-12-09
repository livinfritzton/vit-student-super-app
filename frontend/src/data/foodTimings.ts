export type FoodTiming = {
  pattern: RegExp;
  opening: string;
  closing: string;
  note: string;
};

export const FOOD_TIMINGS: FoodTiming[] = [
  { pattern: /kaniyamuthu/i, opening: "07:00", closing: "21:00", note: "Reported hours" },
  { pattern: /gazebo/i, opening: "07:00", closing: "21:00", note: "General food court hours" },
  { pattern: /wajhiyyah|walliajah/i, opening: "07:00", closing: "21:00", note: "Reported hours" },
  { pattern: /caramel|carewell/i, opening: "08:00", closing: "19:30", note: "Reported hours" },
  { pattern: /srrc|gym\s*khaana/i, opening: "12:00", closing: "21:00", note: "Sunday unconfirmed" },
  { pattern: /yippee|yippe|itc products/i, opening: "08:00", closing: "19:30", note: "Reported hours" },
  { pattern: /aavin/i, opening: "09:00", closing: "21:00", note: "Reported hours" },
  { pattern: /sri.s menu/i, opening: "10:00", closing: "19:00", note: "Sunday unconfirmed" },
  { pattern: /north square|hot & cool|alpha menu/i, opening: "07:00", closing: "19:00", note: "General food court hours" },
  { pattern: /hunger/i, opening: "12:00", closing: "20:30", note: "Reported hours" },
];

export function getFoodTiming(name: string) {
  return FOOD_TIMINGS.find(item => item.pattern.test(name));
}

export function formatFoodTime(time: string): string {
  const [hour, minute] = time.split(":").map(Number);
  const period = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${period}`;
}

export function getFoodTimingLabel(name: string): string {
  const timing = getFoodTiming(name);
  if (!timing) return "Timings not available";
  return `${formatFoodTime(timing.opening)} - ${formatFoodTime(timing.closing)}`;
}

