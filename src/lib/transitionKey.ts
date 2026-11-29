/** The page-transition key of a path (components/PageTransition.tsx). Routes that are one app with their own inner
 *  navigation (the client area, /my/*) share one key: moving between its tabs must not remount it (a new session check,
 *  the data loaded again, a loading flash, the hidden-amounts choice lost). Every other path is its own page. */
export const transitionKey = (pathname: string): string => (/^\/my(\/|$)/.test(pathname) ? "/my" : pathname);
