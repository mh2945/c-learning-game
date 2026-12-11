/** The names of the sites the prologues cite, by host. */
const SITE_NAMES: ReadonlyMap<string, string> = new Map([
  ['en.cppreference.com', 'cppreference'],
  ['en.wikipedia.org', 'Wikipedia'],
  ['www.nokia.com', 'Nokia Bell Labs'],
]);

/** A source link's text: the site's name, else its host without a leading `www.`. */
export function sourceSiteName(url: string): string {
  const host = new URL(url).hostname;
  return SITE_NAMES.get(host) ?? host.replace(/^www\./, '');
}
