const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const rate = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
export const compact = new Intl.NumberFormat("he-IL", { notation: "compact", maximumFractionDigits: 1 });
export const show = (v: number, unit = "") => (unit === "%" ? rate : number).format(v) + (unit ? (unit === "%" ? "" : " ") + unit : "");
