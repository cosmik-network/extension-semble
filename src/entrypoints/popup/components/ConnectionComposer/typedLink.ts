/**
 * The input as an http(s) link, with https:// added to a bare domain like
 * example.com/post. Undefined for anything else, e.g. search words.
 */
export function toLink(input: string): string | undefined {
  const trimmed = input.trim();
  if (!trimmed || /\s/.test(trimmed)) return undefined;
  const hasScheme = /^[a-z][a-z\d+.-]*:\/\//i.test(trimmed);
  // Another scheme (mailto:, javascript:) or an email address isn't a page
  if (
    !hasScheme &&
    (/^[a-z][a-z\d+.-]*:\D/i.test(trimmed) || /^[^/]*@/.test(trimmed))
  ) {
    return undefined;
  }
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (!hasScheme && !/\.[a-z]{2,}$/i.test(url.hostname)) return undefined;
    return candidate;
  } catch {
    return undefined;
  }
}

/**
 * Whether the input can only be meant as a link. A bare domain could also be a
 * word with a dot in it, like node.js.
 */
export function isCertainLink(input: string): boolean {
  return !!toLink(input) && input.includes("/");
}

/** A link in the form the server saves it: a bare root gets its slash. */
export function linkKey(link: string): string {
  try {
    const url = new URL(link);
    const isBareRoot = url.pathname === "/" && !url.search && !url.hash;
    return isBareRoot && !link.endsWith("/") ? `${link}/` : link;
  } catch {
    return link;
  }
}
