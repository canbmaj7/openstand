// The official site's addresses. While VITE_NEW_HOME is unset nothing moves: all of src/home stays asleep.

export const OLD_HOME = 'https://openstand-eta.vercel.app'
export const NEW_HOME: string | undefined = import.meta.env.VITE_NEW_HOME || undefined // e.g. https://example.com, no slash

/** The official site, at either address: error reports and visitor counts are for it alone. */
export const isOfficial = (origin: string, newHome = NEW_HOME): boolean => origin === OLD_HOME || (!!newHome && origin === newHome)

/** The same page at the new address. A shared chart is after the #, so it comes along. */
export const newAddress = (newHome: string, { pathname, search, hash }: Pick<Location, 'pathname' | 'search' | 'hash'>): string =>
  newHome + pathname + search + hash
