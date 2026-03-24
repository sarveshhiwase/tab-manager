import { createLogger } from "../utils/logger";

const log = createLogger("TabActions");

async function getActiveTabInGroup(): Promise<{
  activeTab: chrome.tabs.Tab;
  groupTabs: chrome.tabs.Tab[];
} | null> {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!activeTab?.id) {
    log.warn("No active tab found");
    return null;
  }

  const ungrouped = chrome.tabGroups.TAB_GROUP_ID_NONE;

  if (activeTab.groupId === ungrouped) {
    log.info(`Active tab ${activeTab.id} is not in any group, skipping`);
    return null;
  }

  const groupTabs = await chrome.tabs.query({
    groupId: activeTab.groupId,
    windowId: activeTab.windowId,
  });

  groupTabs.sort((a, b) => a.index - b.index);

  log.debug(
    `Active tab ${activeTab.id} is in group ${activeTab.groupId}, ` +
    `found ${groupTabs.length} tab(s) in group`
  );

  return { activeTab, groupTabs };
}

export async function closeRightInGroup(): Promise<void> {
  try {
    const result = await getActiveTabInGroup();

    if (!result) {
      return;
    }

    const { activeTab, groupTabs } = result;
    const activeIndex = activeTab.index;

    const tabsToClose = groupTabs.filter(
      (t) => t.index > activeIndex && t.id !== undefined
    );

    if (tabsToClose.length === 0) {
      log.info("No tabs to the right within the group");
      return;
    }

    const idsToClose = tabsToClose
      .map((t) => t.id)
      .filter((id): id is number => id !== undefined);

    log.info(
      `Closing ${idsToClose.length} tab(s) to the right in group ${activeTab.groupId}: ` +
      `[${idsToClose.join(", ")}]`
    );

    await chrome.tabs.remove(idsToClose);
    log.info("Close right in group complete");
  } catch (err) {
    log.error("Failed to close tabs to the right in group", err);
  }
}

export async function closeOthersInGroup(): Promise<void> {
  try {
    const result = await getActiveTabInGroup();

    if (!result) {
      return;
    }

    const { activeTab, groupTabs } = result;

    const tabsToClose = groupTabs.filter(
      (t) => t.id !== activeTab.id && t.id !== undefined
    );

    if (tabsToClose.length === 0) {
      log.info("No other tabs in the group to close");
      return;
    }

    const idsToClose = tabsToClose
      .map((t) => t.id)
      .filter((id): id is number => id !== undefined);

    log.info(
      `Closing ${idsToClose.length} other tab(s) in group ${activeTab.groupId}: ` +
      `[${idsToClose.join(", ")}]`
    );

    await chrome.tabs.remove(idsToClose);
    log.info("Close others in group complete");
  } catch (err) {
    log.error("Failed to close other tabs in group", err);
  }
}
