import { createLogger } from "../utils/logger";

const log = createLogger("Collapse");

export async function collapseInactiveGroups(
  activeTabId: number
): Promise<void> {
  try {
    const tab = await chrome.tabs.get(activeTabId);
    const activeGroupId = tab.groupId;
    const ungrouped = chrome.tabGroups.TAB_GROUP_ID_NONE;

    log.debug(`Active tab ${activeTabId}: groupId=${activeGroupId}, windowId=${tab.windowId}, url="${tab.url ?? "N/A"}"`);

    if (activeGroupId === ungrouped) {
      log.debug("Active tab is ungrouped, collapsing all groups");
    }

    const groups = await chrome.tabGroups.query({ windowId: tab.windowId });
    log.debug(`Found ${groups.length} group(s) in window ${tab.windowId}`);

    const updates = groups.map((group) => {
      const shouldCollapse = group.id !== activeGroupId || activeGroupId === ungrouped;
      log.debug(`Group "${group.title ?? "untitled"}" (id: ${group.id}): ${shouldCollapse ? "collapsing" : "expanding"}`);
      return chrome.tabGroups.update(group.id, { collapsed: shouldCollapse });
    });

    await Promise.all(updates);
    log.debug("Collapse updates applied");
  } catch (err) {
    log.error(`Failed to collapse inactive groups for tab ${activeTabId}`, err);
  }
}
