import type { MatchType } from "../types";
import { createLogger } from "./logger";

const log = createLogger("URLMatcher");

function matchDomain(url: string, pattern: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    const normalizedPattern = pattern.toLowerCase();
    const result =
      hostname === normalizedPattern ||
      hostname.endsWith(`.${normalizedPattern}`);
    log.debug(`domain: "${hostname}" vs "${normalizedPattern}" => ${result}`);
    return result;
  } catch (err) {
    log.error(`Failed to parse URL for domain match: "${url}"`, err);
    return false;
  }
}

function matchContains(url: string, pattern: string): boolean {
  const result = url.toLowerCase().includes(pattern.toLowerCase());
  log.debug(`contains: "${url}" includes "${pattern}" => ${result}`);
  return result;
}

function matchRegex(url: string, pattern: string): boolean {
  try {
    const regex = new RegExp(pattern, "i");
    const result = regex.test(url);
    log.debug(`regex: "${url}" matches /${pattern}/i => ${result}`);
    return result;
  } catch (err) {
    log.error(`Invalid regex pattern: "${pattern}"`, err);
    return false;
  }
}

export function testUrl(
  url: string,
  pattern: string,
  matchType: MatchType
): boolean {
  log.debug(`Testing URL "${url}" against pattern "${pattern}" [${matchType}]`);
  switch (matchType) {
    case "domain":
      return matchDomain(url, pattern);
    case "contains":
      return matchContains(url, pattern);
    case "regex":
      return matchRegex(url, pattern);
  }
}
