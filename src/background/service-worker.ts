import type { ExtensionMessage } from "../types";
import { createLogger } from "../utils/logger";
import { getRules, getSettings } from "../utils/storage";
import { findMatchingRule } from "./rule-engine";
import { ensureTabInGroup } from "./group-manager";
import { collapseInactiveGroups } from "./collapse-manager";
import { closeRightInGroup, closeOthersInGroup } from "./tab-actions";

const log = createLogger("ServiceWorker");

log.info("Service worker script loaded");

async function evaluateTab(
  tabId: number,
  url: string | undefined
): Promise<void> {
  log.debug(`evaluateTab called: tabId=${tabId}, url="${url ?? "undefined"}"`);

  if (!url) {
    log.debug(`Tab ${tabId}: URL is empty, skipping`);
    return;
  }

  if (url.startsWith("chrome://") || url.startsWith("chrome-extension://")) {
    log.debug(`Tab ${tabId}: internal Chrome URL, skipping`);
    return;
  }

  const rules = await getRules();

  if (rules.length === 0) {
    log.debug("No rules configured, skipping evaluation");
    return;
  }

  const matchedRule = findMatchingRule(url, rules);

  if (!matchedRule) {
    log.debug(`Tab ${tabId}: no matching rule for "${url}"`);
    return;
  }

  log.info(`Tab ${tabId}: matched rule "${matchedRule.groupName}" for "${url}"`);

  const tab = await chrome.tabs.get(tabId);
  log.debug(`Tab ${tabId} details: windowId=${tab.windowId}, groupId=${tab.groupId}, status="${tab.status ?? "unknown"}"`);

  await ensureTabInGroup(tabId, tab.windowId, matchedRule);
}

async function applyRulesToAllTabs(): Promise<void> {
  log.info("Applying rules to all open tabs...");
  const tabs = await chrome.tabs.query({});
  log.info(`Found ${tabs.length} open tab(s)`);

  let processed = 0;
  let matched = 0;
  let errors = 0;

  for (const tab of tabs) {
    if (tab.id === undefined) {
      continue;
    }

    processed++;
    try {
      const rules = await getRules();
      const matchedRule = findMatchingRule(tab.url ?? "", rules);
      if (matchedRule) {
        matched++;
        log.info(`Tab ${tab.id} ("${tab.url ?? "N/A"}"): applying rule "${matchedRule.groupName}"`);
        await ensureTabInGroup(tab.id, tab.windowId, matchedRule);
      }
    } catch (err) {
      errors++;
      log.error(`Error processing tab ${tab.id} ("${tab.url ?? "N/A"}")`, err);
    }
  }

  log.info(`Apply all complete: ${processed} processed, ${matched} matched, ${errors} error(s)`);
}

chrome.runtime.onInstalled.addListener((details) => {
  log.info(`Extension installed/updated: reason="${details.reason}"`);
  applyRulesToAllTabs().catch((err) =>
    log.error("Failed during onInstalled applyRulesToAllTabs", err)
  );
});

chrome.tabs.onUpdated.addListener(
  (
    tabId: number,
    changeInfo: chrome.tabs.OnUpdatedInfo,
    tab: chrome.tabs.Tab
  ) => {
    log.debug(`onUpdated: tabId=${tabId}, status="${changeInfo.status ?? "N/A"}", changeUrl="${changeInfo.url ?? "N/A"}", tabUrl="${tab.url ?? "N/A"}"`);

    if (changeInfo.status === "complete") {
      const url = changeInfo.url ?? tab.url;
      log.info(`Tab ${tabId} loaded (status=complete), evaluating url="${url ?? "undefined"}"`);
      evaluateTab(tabId, url).catch((err) =>
        log.error(`Error in evaluateTab for tab ${tabId}`, err)
      );
    }
  }
);

chrome.tabs.onActivated.addListener(
  (activeInfo: chrome.tabs.OnActivatedInfo) => {
    log.debug(`onActivated: tabId=${activeInfo.tabId}, windowId=${activeInfo.windowId}`);
    getSettings()
      .then(async (settings) => {
        if (settings.autoCollapse) {
          log.debug("Auto-collapse is ON, collapsing inactive groups");
          await collapseInactiveGroups(activeInfo.tabId);
        } else {
          log.debug("Auto-collapse is OFF, skipping");
        }
      })
      .catch((err) =>
        log.error(`Error in collapseInactiveGroups for tab ${activeInfo.tabId}`, err)
      );
  }
);

chrome.runtime.onMessage.addListener(
  (message: ExtensionMessage) => {
    log.info(`onMessage received: action="${message.action}"`);
    switch (message.action) {
      case "RULES_UPDATED":
      case "APPLY_RULES_TO_ALL":
        applyRulesToAllTabs().catch((err) =>
          log.error("Error in applyRulesToAllTabs from message", err)
        );
        break;
      case "CLOSE_RIGHT_IN_GROUP":
        closeRightInGroup().catch((err) =>
          log.error("Error in closeRightInGroup", err)
        );
        break;
      case "CLOSE_OTHERS_IN_GROUP":
        closeOthersInGroup().catch((err) =>
          log.error("Error in closeOthersInGroup", err)
        );
        break;
    }
  }
);

log.info("All event listeners registered");
