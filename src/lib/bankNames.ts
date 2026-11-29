/** Bank and branch names on the direct-debit form come live from the `fetch-bank-branches` function (Bank of Israel
 *  data). That function sometimes mis-decodes a Hebrew name, so letters arrive as U+FFFD ("�"); on 2026-11-29 bank 26
 *  showed as "��"��� ���-��". A broken name on the form where people type their bank account costs trust, so a broken
 *  name is replaced: our own name for that code when we have one, else a neutral "בנק 26" / "סניף 123". */

const REPLACEMENT_CHAR = "�";

/** Names we are sure of, for codes the built-in fallback list does not carry. */
const KNOWN_BANK_NAMES: Record<string, string> = {
  "9": "בנק הדואר",
  "13": "בנק אגוד לישראל",
  "14": "בנק אוצר החייל",
  "26": "יובנק",
  "34": "בנק ערבי ישראלי",
  "52": "בנק פועלי אגודת ישראל",
};

export const isBrokenName = (name: string | null | undefined): boolean =>
  typeof name !== "string" || name.trim() === "" || name.includes(REPLACEMENT_CHAR);

export function repairBankName(code: string, name: string | null | undefined, fallbackName?: string): string {
  if (!isBrokenName(name)) return (name as string).trim();
  return fallbackName ?? KNOWN_BANK_NAMES[code] ?? `בנק ${code}`;
}

export function repairBranchName(branchCode: string, name: string | null | undefined, fallbackName?: string): string {
  if (!isBrokenName(name)) return (name as string).trim();
  return fallbackName ?? `סניף ${branchCode}`;
}
