"use strict";

const $ = (id) => document.getElementById(id);
const phoneView = new URLSearchParams(location.search).get("view") === "phone"
  || !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname);
const storageKey = "lunlo-pairing-code";
const noteDrafts = new Map();

let code = "";
let state = null;
let selectedId = null;
let editor = null;
let busy = false;
let polling = false;
let online = false;
let generation = 0;
let lastPairingCheck = 0;
let clockOffset = 0;
let classListKey = "";
let classDetailKey = "";
let preparationKey = "";
let pairingKey = "";

try {
  if (phoneView) code = sessionStorage.getItem(storageKey) || "";
} catch {
  // The current tab can keep its connection in memory if storage is unavailable.
}

function rememberCode(value) {
  code = value;
  try {
    if (value) sessionStorage.setItem(storageKey, value);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // Private browsing or storage settings can prevent persistence.
  }
}

async function request(path, body, requestCode = code) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const headers = { Accept: "application/json" };
  if (phoneView && requestCode) headers["X-Lunlo-Code"] = requestCode;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  try {
    let response;
    try {
      response = await fetch(path, {
        method: body === undefined ? "GET" : "POST",
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: "no-store",
        signal: controller.signal
      });
    } catch {
      throw new Error("Couldn’t reach Lunlo. Keep it running on your computer and try again.");
    }

    let data;
    try {
      data = await response.json();
    } catch {
      const error = new Error("Lunlo returned an unexpected response.");
      error.status = response.status;
      throw error;
    }
    if (!response.ok) {
      const error = new Error(typeof data?.error === "string" ? data.error : "Lunlo couldn’t complete this action.");
      error.status = response.status;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

function setText(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function feedback(id, message = "", error = false) {
  const element = $(id);
  element.dataset.error = String(error);
  setText(element, message);
}

function connectionStatus(status, label) {
  $("connection").dataset.status = status;
  setText($("connection"), label);
}

function showPairingPrompt(message = "") {
  online = false;
  state = null;
  selectedId = null;
  $("connect-panel").hidden = false;
  $("dashboard").hidden = true;
  $("connection-notice").hidden = true;
  connectionStatus("disconnected", "Phone · Not connected");
  feedback("connect-feedback", message, Boolean(message));
}

function showOffline(message) {
  online = false;
  lastPairingCheck = 0;
  connectionStatus("disconnected", "Connection lost");
  $("connection-notice").hidden = false;
  setText($("connection-message"), message);
  updateActions();
}

function selectedWorkspace() {
  return state?.workspaces.find((workspace) => workspace.id === selectedId);
}

function acceptState(next) {
  const previous = state?.preparation;
  if (next.role === "phone" && previous?.status === "queued"
      && (next.preparation?.status !== "queued" || previous.id !== next.preparation.id)) {
    feedback("preparation-feedback");
  }
  state = next;
  clockOffset = Date.parse(next.serverNow) - Date.now();
  online = true;
  if (!selectedWorkspace()) selectedId = next.workspaces[0]?.id ?? null;
  $("connect-panel").hidden = true;
  $("connection-notice").hidden = true;
  $("dashboard").hidden = false;
  connectionStatus("connected", state.role === "desktop" ? "Windows · Connected" : "Phone · Connected");
  render();
}

function safeLink(raw, protocols = ["https:"]) {
  try {
    const url = new URL(raw);
    return protocols.includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function newTabLink(title, url) {
  const anchor = document.createElement("a");
  anchor.href = url.href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.textContent = title;
  const context = document.createElement("span");
  context.className = "visually-hidden";
  context.textContent = " (new tab)";
  anchor.append(context);
  return anchor;
}

function renderPairing(pairing) {
  const key = JSON.stringify(pairing);
  if (key === pairingKey) return;
  pairingKey = key;

  setText($("pairing-code"), pairing.code);
  $("pairing-code-detail").hidden = false;
  const items = pairing.urls.map((address) => {
    const url = safeLink(address, ["http:", "https:"]);
    if (!url) return null;
    const item = document.createElement("li");
    item.append(newTabLink(address, url));
    return item;
  }).filter(Boolean);

  $("lan-urls").replaceChildren(...items);
  $("lan-urls").hidden = items.length === 0;
  setText($("pairing-message"), items.length
    ? "On the same Wi-Fi, open one of these addresses on your phone and enter the code."
    : "Use the phone preview on this computer. To use a phone on the same Wi-Fi, run Lunlo in LAN mode.");
}

async function refresh() {
  if (busy || polling || (phoneView && !code)) return;
  const version = generation;
  polling = true;
  try {
    const next = await request("/api/state");
    if (version !== generation) return;
    acceptState(next);
    if (next.role === "desktop" && Date.now() - lastPairingCheck > 15000) {
      try {
        const pairing = await request("/api/pairing");
        if (version === generation) {
          renderPairing(pairing);
          lastPairingCheck = Date.now();
        }
      } catch {
        if (version === generation) {
          $("pairing-code-detail").hidden = true;
          $("lan-urls").hidden = true;
          pairingKey = "";
          setText($("pairing-message"), "The pairing code is temporarily unavailable. Lunlo will try again.");
        }
      }
    }
  } catch (error) {
    if (version !== generation) return;
    if (phoneView && error.status === 401) {
      rememberCode("");
      showPairingPrompt("Enter the current code from your computer to reconnect.");
    } else {
      showOffline(error.message);
    }
  } finally {
    polling = false;
  }
}

function renderLinks(list, links) {
  list.replaceChildren(...links.flatMap((link) => {
    const url = safeLink(link.url);
    if (!url) return [];
    const item = document.createElement("li");
    const anchor = newTabLink(link.label, url);
    const host = document.createElement("span");
    host.className = "resource-host";
    host.textContent = url.host;
    anchor.append(host);
    item.append(anchor);
    return [item];
  }));
}

function renderClasses(workspace) {
  const desktop = state.role === "desktop";
  const list = $("classes-list");
  const key = JSON.stringify(state.workspaces.map(({ id, name }) => [id, name]));
  if (key !== classListKey) {
    classListKey = key;
    list.replaceChildren(...state.workspaces.map(({ id, name }) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.className = "class-choice";
      button.dataset.id = id;
      button.textContent = name;
      item.append(button);
      return item;
    }));
  }

  for (const button of list.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button.dataset.id === workspace?.id));
  }

  list.hidden = !state.workspaces.length || Boolean(editor);
  $("add-class").hidden = !desktop || Boolean(editor);
  $("classes-empty").hidden = Boolean(workspace || editor);
  setText($("classes-empty"), desktop
    ? "Add a class to keep its first task and study links together."
    : "Add a class on your computer to prepare it here.");
  $("class-detail").hidden = !workspace || Boolean(editor);
  $("edit-class").hidden = !desktop;
  $("workspace-form").hidden = !editor;

  const detailKey = JSON.stringify(workspace && [workspace.id, workspace.name, workspace.task, workspace.links]);
  if (workspace && detailKey !== classDetailKey) {
    setText($("class-name"), workspace.name);
    setText($("class-task"), workspace.task);
    renderLinks($("class-links"), workspace.links);
  }
  classDetailKey = detailKey;
}

function renderPreparation(workspace) {
  const preparation = state.preparation;
  const queued = preparation?.status === "queued";
  const ready = preparation?.status === "ready";
  const phone = state.role === "phone";
  const status = preparation?.status ?? "empty";
  const names = { queued: "Queued", ready: "Ready", expired: "Expired" };
  const messages = {
    empty: phone ? "Queue a class to get it ready on your computer." : "Queue a class from your phone to see it here.",
    queued: phone ? "Select Ready on your computer to open the first study link." : "Select Ready to open the first study link.",
    ready: "Your study links are ready to use.",
    expired: "This preparation expired. Queue a class for another session."
  };
  const label = $("preparation-state");
  label.hidden = !preparation;
  label.dataset.status = status;
  setText(label, names[status] ?? "");
  setText($("preparation-message"), messages[status]);
  $("preparation-detail").hidden = !preparation;
  $("queue").hidden = !phone || !workspace || (queued && preparation.workspaceId === workspace.id);
  $("ready").hidden = phone || !queued;
  setText($("queue"), queued ? "Replace queued class" : "Queue class");

  const key = JSON.stringify(preparation?.workspace ?? null);
  if (preparation && key !== preparationKey) {
    setText($("preparation-name"), preparation.workspace.name);
    setText($("preparation-task"), preparation.workspace.task);
    renderLinks($("preparation-links"), preparation.workspace.links);
  }
  preparationKey = key;
  if (preparation) $("preparation-links").hidden = !queued && !ready;
}

function renderFocus(workspace) {
  const focus = state.focus;
  const active = focus?.status === "active";
  const phone = state.role === "phone";
  const names = { active: "In focus", ended: "Ended early", expired: "Complete" };
  const label = $("focus-state");
  label.hidden = !focus;
  label.dataset.status = focus?.status ?? "empty";
  setText(label, names[focus?.status] ?? "");
  $("focus-task").hidden = !active;
  setText($("focus-task"), focus?.task ?? "");
  $("start-form").hidden = !phone || active || !workspace;
  $("end-focus").hidden = !phone || !active;

  let message = "";
  if (active && !phone) message = "The timer is running. You can end it early on your phone.";
  if (!active && !phone) message = "Start a focus timer from your phone.";
  if (!active && phone) message = workspace
    ? "Set a focus timer for " + workspace.name + "."
    : "Add a class on your computer to start a timer.";
  setText($("focus-message"), message);
  updateClock();
}

function updateClock() {
  const focus = state?.focus;
  const minutes = $("duration").valueAsNumber;
  let seconds = 25 * 60;
  if (focus?.status === "active") {
    seconds = Math.max(0, Math.ceil((Date.parse(focus.endsAt) - Date.now() - clockOffset) / 1000));
  } else if (focus) {
    seconds = 0;
  } else if (state?.role === "phone" && Number.isInteger(minutes) && minutes >= 1 && minutes <= 120) {
    seconds = minutes * 60;
  }

  const clock = $("timer-clock");
  setText(clock, String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0"));
  clock.setAttribute("aria-label", focus?.status === "active" ? "Time remaining" : "Focus timer");
}

function renderNote(workspace) {
  $("note-panel").hidden = !workspace;
  if (!workspace) return;
  setText($("note-label"), "Note for " + workspace.name);
  const value = noteDrafts.get(workspace.id) ?? workspace.note;
  if ($("note-input").value !== value) $("note-input").value = value;
}

function updateActions() {
  $("connect-submit").disabled = busy;
  $("retry").disabled = busy;
  const unavailable = !online || busy;
  for (const id of ["save-workspace", "queue", "ready", "start-focus", "end-focus"]) {
    $(id).disabled = unavailable;
  }
  const workspace = selectedWorkspace();
  $("save-note").disabled = unavailable || !workspace || $("note-input").value === workspace.note;
  $("cancel-workspace").disabled = busy;
}

function render() {
  const workspace = selectedWorkspace();
  renderClasses(workspace);
  renderPreparation(workspace);
  renderFocus(workspace);
  renderNote(workspace);
  $("pairing-panel").hidden = state.role !== "desktop";
  updateActions();
}

async function mutate(path, body, feedbackId, onSuccess, onFailure) {
  if (!online || busy) return;
  busy = true;
  generation++;
  updateActions();
  feedback(feedbackId);
  let refreshAfter = false;

  try {
    const next = await request(path, body);
    const message = onSuccess(next);
    acceptState(next);
    feedback(feedbackId, message);
  } catch (error) {
    if (onFailure) onFailure();
    feedback(feedbackId, error.message, true);
    if (phoneView && error.status === 401) {
      rememberCode("");
      showPairingPrompt("Enter the current code from your computer to reconnect.");
    } else {
      if (!error.status) showOffline(error.message);
      refreshAfter = true;
    }
  } finally {
    busy = false;
    updateActions();
    if (refreshAfter) void refresh();
  }
}

function updateLinkEditor() {
  const rows = [...$("workspace-links").children];
  rows.forEach((row, index) => {
    const order = index + 1;
    row.querySelector("legend").textContent = "Link " + order + (index === 0 ? " · Opens on Ready" : "");
    for (const [inputClass, labelClass] of [[".link-name", ".link-label"], [".link-url", ".link-address"]]) {
      const input = row.querySelector(inputClass);
      input.id = inputClass.slice(1) + "-" + order;
      row.querySelector(labelClass).htmlFor = input.id;
    }
    const remove = row.querySelector(".remove-link");
    remove.hidden = rows.length === 1;
    remove.setAttribute("aria-label", "Remove link " + order);
  });
  $("add-link").disabled = rows.length >= 5;
}

function appendLink(link = { label: "", url: "" }) {
  const fragment = $("link-template").content.cloneNode(true);
  const row = fragment.firstElementChild;
  row.querySelector(".link-name").value = link.label;
  row.querySelector(".link-url").value = link.url;
  $("workspace-links").append(fragment);
  return row.querySelector(".link-name");
}

function openEditor(workspace) {
  if (state?.role !== "desktop" || busy) return;
  editor = { id: workspace?.id };
  $("workspace-form").reset();
  $("workspace-form-title").textContent = workspace ? "Edit class" : "Add class";
  $("workspace-name").value = workspace?.name ?? "";
  $("workspace-task").value = workspace?.task ?? "";
  $("workspace-links").replaceChildren();
  if (workspace) workspace.links.forEach(appendLink);
  else appendLink();
  updateLinkEditor();
  feedback("workspace-feedback");
  render();
  $("workspace-name").focus();
}

function workspaceBody() {
  const name = $("workspace-name").value.trim();
  const task = $("workspace-task").value.trim();
  const links = [];
  if (!name || !task) {
    feedback("workspace-feedback", "Enter a class name and first task.", true);
    $(name ? "workspace-task" : "workspace-name").focus();
    return null;
  }
  for (const row of $("workspace-links").children) {
    const labelInput = row.querySelector(".link-name");
    const address = row.querySelector(".link-url");
    const label = labelInput.value.trim();
    if (!label || !safeLink(address.value.trim())) {
      feedback("workspace-feedback", label ? "Enter an HTTPS URL without a username or password." : "Enter a name for each study link.", true);
      (label ? address : labelInput).focus();
      return null;
    }
    links.push({ label, url: address.value.trim() });
  }
  return editor.id ? { id: editor.id, name, task, links } : { name, task, links };
}

function reserveStudyTab() {
  let tab = null;
  try {
    tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    return tab;
  } catch {
    closeStudyTab(tab);
    return null;
  }
}

function closeStudyTab(tab) {
  try {
    if (tab && !tab.closed) tab.close();
  } catch {
    // The browser may have already discarded the reserved tab.
  }
}

$("connect-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy) return;
  const input = $("pairing-input");
  const submittedCode = input.value.trim();
  if (!/^[\x21-\x7e]+$/.test(submittedCode)) {
    feedback("connect-feedback", "Enter the pairing code exactly as shown on your computer.", true);
    input.focus();
    return;
  }

  busy = true;
  generation++;
  updateActions();
  feedback("connect-feedback");
  try {
    const next = await request("/api/state", undefined, submittedCode);
    rememberCode(submittedCode);
    input.value = "";
    acceptState(next);
    $("classes-title").tabIndex = -1;
    $("classes-title").focus();
  } catch (error) {
    feedback("connect-feedback", error.status === 401
      ? "That code didn’t match. Check the current code on your computer."
      : error.message, true);
  } finally {
    busy = false;
    updateActions();
  }
});

$("retry").addEventListener("click", refresh);

$("classes-list").addEventListener("click", (event) => {
  const choice = event.target.closest("button[data-id]");
  if (!choice || busy || selectedId === choice.dataset.id) return;
  selectedId = choice.dataset.id;
  feedback("workspace-feedback");
  feedback("note-feedback");
  feedback("preparation-feedback");
  feedback("focus-feedback");
  render();
});

$("add-class").addEventListener("click", () => openEditor());
$("edit-class").addEventListener("click", () => openEditor(selectedWorkspace()));
$("cancel-workspace").addEventListener("click", () => {
  const editing = editor?.id;
  editor = null;
  feedback("workspace-feedback");
  render();
  $(editing ? "edit-class" : "add-class").focus();
});

$("add-link").addEventListener("click", () => {
  if ($("workspace-links").children.length >= 5) return;
  const field = appendLink();
  updateLinkEditor();
  field.focus();
});

$("workspace-links").addEventListener("click", (event) => {
  const remove = event.target.closest(".remove-link");
  if (!remove || $("workspace-links").children.length <= 1) return;
  const row = remove.closest(".link-fields");
  const neighbor = row.nextElementSibling ?? row.previousElementSibling;
  row.remove();
  updateLinkEditor();
  neighbor.querySelector(".link-name").focus();
});

$("workspace-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!editor || busy) return;
  const body = workspaceBody();
  if (!body) return;
  const existing = new Set(state.workspaces.map(({ id }) => id));
  await mutate("/api/workspaces", body, "workspace-feedback", (next) => {
    editor = null;
    selectedId = body.id ?? next.workspaces.find(({ id }) => !existing.has(id))?.id ?? selectedId;
    return "Class saved.";
  });
  if (!editor) $("edit-class").focus();
});

$("queue").addEventListener("click", () => {
  const workspace = selectedWorkspace();
  if (workspace) {
    void mutate("/api/prepare", { workspaceId: workspace.id }, "preparation-feedback",
      () => workspace.name + " is queued for your computer.");
  }
});

$("ready").addEventListener("click", () => {
  const preparation = state?.preparation;
  if (!online || busy || preparation?.status !== "queued") return;
  const tab = reserveStudyTab();

  void mutate("/api/ready", { preparationId: preparation.id }, "preparation-feedback", (next) => {
    const result = next.preparation;
    const first = result?.workspace.links[0];
    const url = first && safeLink(first.url);
    if (tab && !tab.closed && url && result.id === preparation.id && result.status === "ready") {
      try {
        tab.location.replace(url.href);
        return "Browser launch requested for " + first.label + ".";
      } catch {
        // The saved links below remain available when a new tab can’t be used.
      }
    }
    closeStudyTab(tab);
    return "Class is ready. Open a saved study link.";
  }, () => closeStudyTab(tab));
});

$("duration").addEventListener("input", updateClock);
$("start-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const workspace = selectedWorkspace();
  const minutes = $("duration").valueAsNumber;
  if (!workspace || !Number.isInteger(minutes) || minutes < 1 || minutes > 120) return;
  void mutate("/api/focus/start", { workspaceId: workspace.id, minutes }, "focus-feedback", () => "Focus started.");
});

$("end-focus").addEventListener("click", () => {
  const focus = state?.focus;
  if (focus?.status === "active" && window.confirm("End this focus session early?")) {
    void mutate("/api/focus/end", { sessionId: focus.id }, "focus-feedback", () => "Focus ended early.");
  }
});

$("note-input").addEventListener("input", () => {
  const workspace = selectedWorkspace();
  if (!workspace) return;
  const value = $("note-input").value;
  if (value === workspace.note && !busy) noteDrafts.delete(workspace.id);
  else noteDrafts.set(workspace.id, value);
  feedback("note-feedback");
  updateActions();
});

$("note-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const workspace = selectedWorkspace();
  if (!workspace) return;
  const note = $("note-input").value;
  void mutate("/api/note", { workspaceId: workspace.id, note }, "note-feedback", () => {
    if (noteDrafts.get(workspace.id) === note) noteDrafts.delete(workspace.id);
    return "Note saved.";
  });
});

function placeNote(wide) {
  const note = $("note-panel");
  const focused = note.contains(document.activeElement) ? document.activeElement : null;
  if (wide) $("study-column").append(note);
  else $("session-column").insertBefore(note, $("pairing-panel"));
  if (focused) focused.focus();
}

document.documentElement.dataset.view = phoneView ? "phone" : "desktop";
if (!phoneView) {
  const desktopLayout = matchMedia("(min-width: 48rem)");
  placeNote(desktopLayout.matches);
  desktopLayout.addEventListener("change", (event) => placeNote(event.matches));
}
if (phoneView) {
  setText($("welcome-description"), "Queue a class for your computer and start a focus timer when you’re ready.");
}
if (phoneView && !code) showPairingPrompt();
else void refresh();

setInterval(() => {
  if (!document.hidden) void refresh();
}, 2000);
setInterval(updateClock, 500);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    updateClock();
    void refresh();
  }
});
window.addEventListener("online", refresh);
window.addEventListener("pageshow", refresh);
