export type LinkedAccount = {
  /** Google (Gmail) account used to sign in */
  email: string;
  /** Google Ads account name */
  name: string;
  /** Google Ads customer ID, e.g. 742-119-3308 */
  customerId: string;
  currency: string;
};

const KEY = "localads.linkedAccount";

export const DEFAULT_LINKED_ACCOUNT: LinkedAccount = {
  email: "hello@crumbcompany.in",
  name: "The Crumb Company — HSR Layout",
  customerId: "742-119-3308",
  currency: "INR",
};

export function readLinkedAccount(): LinkedAccount {
  if (typeof window === "undefined") return DEFAULT_LINKED_ACCOUNT;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_LINKED_ACCOUNT;
    const parsed = JSON.parse(raw) as Partial<LinkedAccount>;
    if (!parsed?.customerId || !parsed?.email) return DEFAULT_LINKED_ACCOUNT;
    return { ...DEFAULT_LINKED_ACCOUNT, ...parsed } as LinkedAccount;
  } catch {
    return DEFAULT_LINKED_ACCOUNT;
  }
}

export function clearLinkedAccount() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function saveLinkedAccount(account: LinkedAccount) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(account));
  } catch {
    /* ignore */
  }
}
