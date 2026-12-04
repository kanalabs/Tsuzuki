const DAY = 86_400_000;

export const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;
export const daysLeft = (deadline: Date, now: Date) => Math.max(0, Math.ceil((deadline.getTime() - now.getTime()) / DAY));
export const percent = (part: number, whole: number) => (whole > 0 ? Math.floor((part / whole) * 100) : 0);
