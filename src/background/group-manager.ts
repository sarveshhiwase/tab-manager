import type { Rule } from "../types";
import { createLogger } from "../utils/logger";

const log = createLogger("GroupMgr");

export async function ensureTabInGroup(
  tabId: number,
  windowId: number,
  rule: Rule
): Promise<void> {
  try {
    log.info(`Grouping tab ${tabId} into "${rule.groupName}" (window ${windowId})`);

    const existingGroups = await chrome.tabGroups.query({ windowId });
    log.debug(`Found ${existingGroups.length} existing group(s) in window ${windowId}:`,
      existingGroups.map((g) => ({ id: g.id, title: g.title }))
    );

    const targetGroup = existingGroups.find(
      (group) => group.title === rule.groupName
    );

    if (targetGroup) {
      log.info(`Found existing group "${rule.groupName}" (id: ${targetGroup.id}), adding tab ${tabId}`);
      await chrome.tabs.group({ tabIds: [tabId], groupId: targetGroup.id });
      log.info(`Tab ${tabId} added to existing group "${rule.groupName}"`);
      return;
    }

    log.info(`No existing group "${rule.groupName}" found, creating new group`);

    const groupId = await chrome.tabs.group({
      tabIds: [tabId],
      createProperties: { windowId },
    });
    log.debug(`Created group with id ${groupId}, setting title="${rule.groupName}" color="${rule.groupColor}"`);

    await chrome.tabGroups.update(groupId, {
      title: rule.groupName,
      color: rule.groupColor,
      collapsed: false,
    });

    log.info(`Tab ${tabId} grouped into new group "${rule.groupName}" (id: ${groupId}, color: ${rule.groupColor})`);
  } catch (err) {
    log.error(`Failed to group tab ${tabId} into "${rule.groupName}"`, err);
    throw err;
  }
}
