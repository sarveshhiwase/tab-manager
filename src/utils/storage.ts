import type { Rule, Settings, StorageData } from "../types";
import { DEFAULT_SETTINGS } from "../types";
import { createLogger } from "./logger";

const log = createLogger("Storage");
const STORAGE_KEY = "rules";
const SETTINGS_KEY = "settings";

export async function getRules(): Promise<Rule[]> {
  try {
    const data = await chrome.storage.sync.get(STORAGE_KEY);
    const stored = data[STORAGE_KEY] as Rule[] | undefined;
    const rules = stored ?? [];
    log.debug(`Loaded ${rules.length} rule(s) from storage`);
    return rules;
  } catch (err) {
    log.error("Failed to read rules from storage", err);
    return [];
  }
}

export async function saveRules(rules: Rule[]): Promise<void> {
  try {
    const data: StorageData = { rules };
    await chrome.storage.sync.set({ [STORAGE_KEY]: data.rules });
    log.info(`Saved ${rules.length} rule(s) to storage`);
  } catch (err) {
    log.error("Failed to save rules to storage", err);
    throw err;
  }
}

export async function addRule(rule: Rule): Promise<void> {
  log.info("Adding rule", { id: rule.id, pattern: rule.pattern, group: rule.groupName });
  const rules = await getRules();
  rules.push(rule);
  await saveRules(rules);
}

export async function deleteRule(id: string): Promise<void> {
  log.info("Deleting rule", { id });
  const rules = await getRules();
  const filtered = rules.filter((r) => r.id !== id);

  if (filtered.length === rules.length) {
    log.warn(`Rule ${id} not found for deletion`);
  }

  await saveRules(filtered);
}

export async function updateRule(
  id: string,
  updates: Partial<Omit<Rule, "id">>
): Promise<void> {
  log.info("Updating rule", { id, updates });
  const rules = await getRules();
  let found = false;

  const updated = rules.map((r) => {
    if (r.id === id) {
      found = true;
      return { ...r, ...updates };
    }
    return r;
  });

  if (!found) {
    log.warn(`Rule ${id} not found for update`);
  }

  await saveRules(updated);
}

export async function getSettings(): Promise<Settings> {
  try {
    const data = await chrome.storage.sync.get(SETTINGS_KEY);
    const stored = data[SETTINGS_KEY] as Settings | undefined;
    const settings = { ...DEFAULT_SETTINGS, ...stored };
    log.debug("Loaded settings", settings);
    return settings;
  } catch (err) {
    log.error("Failed to read settings from storage", err);
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await chrome.storage.sync.set({ [SETTINGS_KEY]: settings });
    log.info("Saved settings", settings);
  } catch (err) {
    log.error("Failed to save settings to storage", err);
    throw err;
  }
}
