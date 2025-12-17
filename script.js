/**************** GLOBAL ****************/
const shortcutsContainer = document.getElementById("shortcuts");
const addShortcutBtn = document.getElementById("addShortcut");
const userNameSpan = document.getElementById("userName");

let shortcutsData = [];
let draggedItem = null;
let isDragging = false;

/**************** USER NAME ****************/
/* LOAD / ASK NAME */
chrome.storage.local.get(["userName"], (result) => {
  if (result.userName) {
    userNameSpan.textContent = result.userName;
  } else {
    const name = prompt("What should I call you?");
    if (name) {
      userNameSpan.textContent = name;
      chrome.storage.local.set({ userName: name });
    } else {
      userNameSpan.textContent = "Friend";
    }
  }
});

/**************** CLOCK + GREETING ****************/
function updateClock() {
  const now = new Date();
  const h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");

  document.getElementById("clock").textContent =
    `${String(h).padStart(2, "0")}:${m}:${s}`;

  document.getElementById("date").textContent =
    now.toLocaleDateString(undefined, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

  let greeting = "😊 Hello";
  if (h < 12) greeting = "😊 Good Morning";
  else if (h < 17) greeting = "😄 Good Afternoon";
  else if (h < 22) greeting = "😌 Good Evening";
  else greeting = "🌙 Good Night";

  document.getElementById("greeting").innerHTML =
    `${greeting}, <span id="userName">${userNameSpan.textContent}</span>`;
}

setInterval(updateClock, 1000);
updateClock();

/**************** SHORTCUTS ****************/
/* LOAD */
chrome.storage.local.get(["shortcuts"], (result) => {
  shortcutsData = result.shortcuts || [
    { name: "YouTube", url: "https://www.youtube.com" }
  ];
  chrome.storage.local.set({ shortcuts: shortcutsData });
  renderShortcuts();
});

/* RENDER */
function renderShortcuts() {
  document
    .querySelectorAll(".shortcut:not(.add-shortcut)")
    .forEach((s) => s.remove());

  shortcutsData.forEach(createShortcut);
}

/* CREATE */
function createShortcut({ name, url }) {
  const shortcut = document.createElement("div");
  shortcut.className = "shortcut";
  shortcut.draggable = true;
  shortcut.dataset.url = url;

  shortcut.innerHTML = `
    <span class="delete">✕</span>
    <img src="https://www.google.com/s2/favicons?domain=${url}&sz=64">
    <span>${name}</span>
  `;

  shortcutsContainer.insertBefore(shortcut, addShortcutBtn);

  /* OPEN */
  shortcut.addEventListener("click", (e) => {
    if (isDragging) return;
    if (e.target.classList.contains("delete")) return;
    window.location.href = url;
  });

  /* DELETE */
  shortcut.querySelector(".delete").addEventListener("click", () => {
    shortcutsData = shortcutsData.filter((s) => s.url !== url);
    chrome.storage.local.set({ shortcuts: shortcutsData });
    shortcut.remove();
  });

  /* DRAG */
  shortcut.addEventListener("dragstart", () => {
    draggedItem = shortcut;
    isDragging = true;
    shortcut.classList.add("dragging");
  });

  shortcut.addEventListener("dragend", () => {
    shortcut.classList.remove("dragging");
    isDragging = false;
    saveOrder();
  });
}

/* DRAG OVER */
shortcutsContainer.addEventListener("dragover", (e) => {
  e.preventDefault();
  const afterElement = getDragAfterElement(e.clientX);
  if (!afterElement) {
    shortcutsContainer.insertBefore(draggedItem, addShortcutBtn);
  } else {
    shortcutsContainer.insertBefore(draggedItem, afterElement);
  }
});

/* DRAG POSITION */
function getDragAfterElement(x) {
  const items = [
    ...document.querySelectorAll(
      ".shortcut:not(.dragging):not(.add-shortcut)"
    ),
  ];

  return items.reduce(
    (closest, child) => {
      const box = child.getBoundingClientRect();
      const offset = x - box.left - box.width / 2;
      if (offset < 0 && offset > closest.offset) {
        return { offset, element: child };
      }
      return closest;
    },
    { offset: Number.NEGATIVE_INFINITY }
  ).element;
}

/* SAVE ORDER */
function saveOrder() {
  const newOrder = [];
  document
    .querySelectorAll(".shortcut:not(.add-shortcut)")
    .forEach((el) => {
      newOrder.push({
        name: el.querySelector("span:last-child").textContent,
        url: el.dataset.url,
      });
    });

  shortcutsData = newOrder;
  chrome.storage.local.set({ shortcuts: shortcutsData });
}

/* ADD */
addShortcutBtn.addEventListener("click", () => {
  const name = prompt("Site name:");
  const url = prompt("Site URL (https://...)");
  if (!name || !url) return;

  if (shortcutsData.some((s) => s.url === url)) {
    alert("Shortcut already exists!");
    return;
  }

  shortcutsData.push({ name, url });
  chrome.storage.local.set({ shortcuts: shortcutsData });
  createShortcut({ name, url });
});

/**************** SETTINGS ****************/
const openSettings = document.getElementById("openSettings");
const closeSettings = document.getElementById("closeSettings");
const settingsModal = document.getElementById("settingsModal");
const themeToggle = document.getElementById("themeToggle");

/* OPEN / CLOSE */
openSettings.onclick = () => settingsModal.classList.add("active");
closeSettings.onclick = () => settingsModal.classList.remove("active");

/* LOAD THEME */
chrome.storage.local.get(["theme"], (result) => {
  if (result.theme === "day") {
    document.body.classList.add("day");
    themeToggle.checked = true;
  }
});

/* TOGGLE THEME */
themeToggle.addEventListener("change", () => {
  document.body.classList.toggle("day", themeToggle.checked);
  chrome.storage.local.set({
    theme: themeToggle.checked ? "day" : "night",
  });
});

/**************** BACKGROUND ****************/
const bgUpload = document.getElementById("bgUpload");
const bgUrlInput = document.getElementById("bgUrlInput");
const applyBgUrl = document.getElementById("applyBgUrl");

/* LOAD */
chrome.storage.local.get(["background"], (result) => {
  if (result.background) {
    document.body.style.backgroundImage = `url(${result.background})`;
  }
});

/* UPLOAD */
bgUpload.addEventListener("change", () => {
  const file = bgUpload.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    document.body.style.backgroundImage = `url(${reader.result})`;
    chrome.storage.local.set({ background: reader.result });
  };
  reader.readAsDataURL(file);
});

/* APPLY URL */
applyBgUrl.addEventListener("click", () => {
  const url = bgUrlInput.value.trim();
  if (!url) return;

  const img = new Image();
  img.onload = () => {
    document.body.style.backgroundImage = `url(${url})`;
    chrome.storage.local.set({ background: url });
  };
  img.onerror = () => alert("Invalid or blocked image URL");

  img.src = url;
  bgUrlInput.value = "";
});
