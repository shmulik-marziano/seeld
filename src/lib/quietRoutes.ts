/** Reading routes (knowledge section and the legacy articles): at most one floating action, no chat nudge, no chat launcher.
 *  The chat still opens from the page's own "ask" buttons (seeld:open-chat). Design pass 23.11.2026. */
export const isQuietRoute = (pathname: string): boolean => /^\/(learn|article)(\/|$)/.test(pathname);

/** Form routes, where people type an ID number, health answers or bank details: no floating chat launcher, chat nudge or
 *  WhatsApp button, so the form reads as a calm, private step (owner-approved trust pass, 29.11.2026). The accessibility
 *  button and the cookie banner stay, and the chat still opens from the page's own "ask" link (seeld:open-chat).
 *  The /forms hub itself is not a form; its cards (/forms/:card) are. */
export const isFormRoute = (pathname: string): boolean =>
  /^\/(direct-debit|forms\/[^/]+|report\/start|q|my)(\/|$)/.test(pathname);
