/* eslint-disable no-console */
import type { Rule, MatchType, GroupColor, ExtensionMessage } from "../types";
import { getRules, saveRules, getSettings, saveSettings } from "../utils/storage";
import "./popup.css";

const COLOR_HEX_MAP: Record<GroupColor, string> = {
  grey: "#9aa0a6",
  blue: "#4e9af1",
  red: "#e74c5e",
  yellow: "#f5c542",
  green: "#2ecc71",
  pink: "#f06292",
  purple: "#ab47bc",
  cyan: "#26c6da",
  orange: "#ff9800",
};

const form = document.getElementById("rule-form") as HTMLFormElement;
const inputPattern = document.getElementById("input-pattern") as HTMLInputElement;
const selectMatchType = document.getElementById("select-match-type") as HTMLSelectElement;
const inputGroupName = document.getElementById("input-group-name") as HTMLInputElement;
const selectColor = document.getElementById("select-color") as HTMLSelectElement;
const btnSubmit = document.getElementById("btn-submit") as HTMLButtonElement;
const btnCancel = document.getElementById("btn-cancel") as HTMLButtonElement;
const btnApply = document.getElementById("btn-apply") as HTMLButtonElement;
const rulesList = document.getElementById("rules-list") as HTMLUListElement;
const emptyState = document.getElementById("empty-state") as HTMLParagraphElement;
const toggleAutoCollapse = document.getElementById("toggle-auto-collapse") as HTMLInputElement;
const btnCloseRight = document.getElementById("btn-close-right") as HTMLButtonElement;
const btnCloseOthers = document.getElementById("btn-close-others") as HTMLButtonElement;

let editingRuleId: string | null = null;

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function notifyBackground(action: ExtensionMessage["action"]): void {
  console.log(`[Popup] Sending message to background: ${action}`);
  const message: ExtensionMessage = { action };
  chrome.runtime.sendMessage(message).catch((err) => {
    console.error(`[Popup] Failed to send message "${action}"`, err);
  });
}

function createRuleElement(rule: Rule): HTMLLIElement {
  const li = document.createElement("li");
  li.className = `rule-item${rule.enabled ? "" : " disabled"}`;
  li.dataset["ruleId"] = rule.id;

  const colorDot = document.createElement("span");
  colorDot.className = "rule-color-dot";
  colorDot.style.backgroundColor = COLOR_HEX_MAP[rule.groupColor] ?? "#9aa0a6";

  const info = document.createElement("div");
  info.className = "rule-info";

  const groupName = document.createElement("div");
  groupName.className = "rule-group-name";
  groupName.textContent = rule.groupName;

  const pattern = document.createElement("div");
  pattern.className = "rule-pattern";
  pattern.textContent = rule.pattern;

  info.appendChild(groupName);
  info.appendChild(pattern);

  const matchTypeBadge = document.createElement("span");
  matchTypeBadge.className = "rule-match-type";
  matchTypeBadge.textContent = rule.matchType;

  const toggle = document.createElement("label");
  toggle.className = "toggle-switch";

  const toggleInput = document.createElement("input");
  toggleInput.type = "checkbox";
  toggleInput.checked = rule.enabled;
  toggleInput.addEventListener("change", () => {
    handleToggle(rule.id, toggleInput.checked).catch((err) => {
      console.error(`[Popup] Toggle failed for rule ${rule.id}`, err);
    });
  });

  const toggleSlider = document.createElement("span");
  toggleSlider.className = "toggle-slider";

  toggle.appendChild(toggleInput);
  toggle.appendChild(toggleSlider);

  const actions = document.createElement("div");
  actions.className = "rule-actions";

  const editBtn = document.createElement("button");
  editBtn.className = "btn-icon";
  editBtn.textContent = "\u270E";
  editBtn.title = "Edit rule";
  editBtn.addEventListener("click", () => {
    startEditing(rule);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn-icon delete";
  deleteBtn.textContent = "\u2715";
  deleteBtn.title = "Delete rule";
  deleteBtn.addEventListener("click", () => {
    handleDelete(rule.id).catch((err) => {
      console.error(`[Popup] Delete failed for rule ${rule.id}`, err);
    });
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(colorDot);
  li.appendChild(info);
  li.appendChild(matchTypeBadge);
  li.appendChild(toggle);
  li.appendChild(actions);

  return li;
}

async function renderRules(): Promise<void> {
  try {
    const rules = await getRules();
    console.log(`[Popup] Rendering ${rules.length} rule(s)`, rules);
    rulesList.innerHTML = "";

    if (rules.length === 0) {
      emptyState.hidden = false;
      return;
    }

    emptyState.hidden = true;

    for (const rule of rules) {
      rulesList.appendChild(createRuleElement(rule));
    }
  } catch (err) {
    console.error("[Popup] Failed to render rules", err);
  }
}

function resetForm(): void {
  form.reset();
  editingRuleId = null;
  btnSubmit.textContent = "Add Rule";
  btnCancel.hidden = true;
}

function startEditing(rule: Rule): void {
  console.log(`[Popup] Editing rule ${rule.id}`, rule);
  editingRuleId = rule.id;
  inputPattern.value = rule.pattern;
  selectMatchType.value = rule.matchType;
  inputGroupName.value = rule.groupName;
  selectColor.value = rule.groupColor;
  btnSubmit.textContent = "Update Rule";
  btnCancel.hidden = false;
  inputPattern.focus();
}

async function handleSubmit(event: Event): Promise<void> {
  event.preventDefault();

  const pattern = inputPattern.value.trim();
  const matchType = selectMatchType.value as MatchType;
  const groupName = inputGroupName.value.trim();
  const groupColor = selectColor.value as GroupColor;

  if (!pattern || !groupName) {
    console.warn("[Popup] Submit ignored: pattern or groupName is empty");
    return;
  }

  try {
    const rules = await getRules();

    if (editingRuleId) {
      console.log(`[Popup] Updating rule ${editingRuleId}`, { pattern, matchType, groupName, groupColor });
      const updated = rules.map((r) =>
        r.id === editingRuleId
          ? { ...r, pattern, matchType, groupName, groupColor }
          : r
      );
      await saveRules(updated);
    } else {
      const newRule: Rule = {
        id: generateId(),
        pattern,
        matchType,
        groupName,
        groupColor,
        enabled: true,
      };
      console.log("[Popup] Adding new rule", newRule);
      rules.push(newRule);
      await saveRules(rules);
    }

    resetForm();
    await renderRules();
    notifyBackground("RULES_UPDATED");
  } catch (err) {
    console.error("[Popup] Submit failed", err);
  }
}

async function handleToggle(id: string, enabled: boolean): Promise<void> {
  console.log(`[Popup] Toggling rule ${id}: enabled=${enabled}`);
  const rules = await getRules();
  const updated = rules.map((r) => (r.id === id ? { ...r, enabled } : r));
  await saveRules(updated);
  await renderRules();
  notifyBackground("RULES_UPDATED");
}

async function handleDelete(id: string): Promise<void> {
  console.log(`[Popup] Deleting rule ${id}`);
  const rules = await getRules();
  const filtered = rules.filter((r) => r.id !== id);
  await saveRules(filtered);
  await renderRules();
  notifyBackground("RULES_UPDATED");
}

form.addEventListener("submit", (e) => {
  handleSubmit(e).catch((err) => {
    console.error("[Popup] Form submit handler error", err);
  });
});

btnCancel.addEventListener("click", () => {
  resetForm();
});

btnApply.addEventListener("click", () => {
  notifyBackground("APPLY_RULES_TO_ALL");
});

btnCloseRight.addEventListener("click", () => {
  console.log("[Popup] Close right in group clicked");
  notifyBackground("CLOSE_RIGHT_IN_GROUP");
});

btnCloseOthers.addEventListener("click", () => {
  console.log("[Popup] Close others in group clicked");
  notifyBackground("CLOSE_OTHERS_IN_GROUP");
});

toggleAutoCollapse.addEventListener("change", () => {
  const autoCollapse = toggleAutoCollapse.checked;
  console.log(`[Popup] Auto-collapse toggled: ${autoCollapse}`);
  saveSettings({ autoCollapse })
    .then(() => notifyBackground("SETTINGS_UPDATED"))
    .catch((err) => {
      console.error("[Popup] Failed to save auto-collapse setting", err);
    });
});

async function loadSettings(): Promise<void> {
  try {
    const settings = await getSettings();
    toggleAutoCollapse.checked = settings.autoCollapse;
    console.log(`[Popup] Loaded settings: autoCollapse=${settings.autoCollapse}`);
  } catch (err) {
    console.error("[Popup] Failed to load settings", err);
  }
}

console.log("[Popup] Popup loaded, rendering rules...");
Promise.all([renderRules(), loadSettings()]).catch((err) => {
  console.error("[Popup] Initial load failed", err);
});
