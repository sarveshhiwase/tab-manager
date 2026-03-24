export type MatchType = "domain" | "contains" | "regex";

export type GroupColor = `${chrome.tabGroups.Color}`;

export const GROUP_COLORS: readonly GroupColor[] = [
  "grey",
  "blue",
  "red",
  "yellow",
  "green",
  "pink",
  "purple",
  "cyan",
  "orange",
] as const;

export interface Rule {
  readonly id: string;
  readonly pattern: string;
  readonly matchType: MatchType;
  readonly groupName: string;
  readonly groupColor: GroupColor;
  readonly enabled: boolean;
}

export interface Settings {
  readonly autoCollapse: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  autoCollapse: false,
};

export interface StorageData {
  readonly rules: Rule[];
}

export type MessageAction =
  | "RULES_UPDATED"
  | "APPLY_RULES_TO_ALL"
  | "SETTINGS_UPDATED"
  | "CLOSE_RIGHT_IN_GROUP"
  | "CLOSE_OTHERS_IN_GROUP";

export interface ExtensionMessage {
  readonly action: MessageAction;
}
