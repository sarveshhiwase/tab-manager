import type { Rule } from "../types";
import { createLogger } from "../utils/logger";
import { testUrl } from "../utils/url-matcher";

const log = createLogger("RuleEngine");

export function findMatchingRule(
  url: string,
  rules: Rule[]
): Rule | undefined {
  log.debug(`Evaluating ${rules.length} rule(s) against URL: ${url}`);

  const enabledRules = rules.filter((r) => r.enabled);
  log.debug(`${enabledRules.length} rule(s) are enabled`);

  for (const rule of enabledRules) {
    const matched = testUrl(url, rule.pattern, rule.matchType);
    if (matched) {
      log.info(`MATCH: "${url}" matched rule "${rule.groupName}" (pattern: "${rule.pattern}", type: ${rule.matchType})`);
      return rule;
    }
  }

  log.debug(`No matching rule found for: ${url}`);
  return undefined;
}
