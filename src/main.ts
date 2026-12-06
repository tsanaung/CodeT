import { getCurrentWindow } from "@tauri-apps/api/window";
import { open } from "@tauri-apps/plugin-dialog";
import { readDir, readTextFile } from "@tauri-apps/plugin-fs";


const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("CodeT app root element not found.");
}

const currentWindow = getCurrentWindow();

// Open Files Management

const openFiles = new Map<string, {
  name: string;
  content: string;
}>();

let activeFilePath = "";

app.innerHTML = `
  <div class="app-window">

    <header class="titlebar" id="titlebar">
      <div class="traffic-lights">
        <button class="traffic-light close" id="window-close" aria-label="Close"></button>
        <button class="traffic-light minimize" id="window-minimize" aria-label="Minimize"></button>
        <button class="traffic-light maximize" id="window-maximize" aria-label="Maximize"></button>
      </div>

      <div class="titlebar-title">CodeT</div>

      <div class="titlebar-actions">
        <button class="icon-button" title="Toggle Sidebar">☰</button>
        <button class="icon-button" title="More Options">•••</button>
      </div>
    </header>

    <div class="toolbar">
      <div class="toolbar-left">
        <button class="toolbar-button active">Explorer</button>
        <button class="toolbar-button">Search</button>
        <button class="toolbar-button">Source Control</button>
      </div>

      <div class="toolbar-center">
        <span class="workspace-name">CodeT Workspace</span>
      </div>

      <div class="toolbar-right">
        <button class="toolbar-button">Run ▶</button>
      </div>
    </div>

    <div class="workspace">

      <aside class="sidebar">
        <div class="sidebar-heading">PROJECT NAVIGATOR</div>

        <div class="project-item selected">
          <span>▾</span>
          <span>📁</span>
          <span>CodeT</span>
        </div>

        <div class="file-list">
          <div class="file-item">
            <span>📁</span>
            <span>src</span>
          </div>
          <div class="file-item indent">
            <span>TS</span>
            <span>main.ts</span>
          </div>
          <div class="file-item indent">
            <span>CSS</span>
            <span>styles.css</span>
          </div>
          <div class="file-item">
            <span>📁</span>
            <span>src-tauri</span>
          </div>
          <div class="file-item">
            <span>📄</span>
            <span>index.html</span>
          </div>
          <div class="file-item">
            <span>📄</span>
            <span>package.json</span>
          </div>
        </div>

        <div class="sidebar-bottom">
          <div>⌄ Bookmarks</div>
          <div>⌄ History</div>
        </div>
      </aside>

      <main class="editor-area">

        <div class="tab-bar">
          <div class="editor-tab active">
            <span>TS</span>
            <span>Welcome</span>
            <span class="tab-close">×</span>
          </div>
        </div>

        <div class="welcome-screen">
          <div class="welcome-content">
            <div class="brand-icon">C</div>
            <h1>Welcome to CodeT</h1>
            <p class="welcome-subtitle">
              Less UI, More Coding.
            </p>

            <div class="welcome-actions">
              <button>＋ Create New File</button>
              <button id="open-folder-button">📂 Open Folder</button>
              <button>⌕ Open Recent Project</button>
            </div>

            <div class="welcome-footer">
              Built for developers. Designed for focus.
            </div>
          </div>
        </div>

      </main>
    </div>

    <footer class="statusbar">
      <div class="status-left">
        <span>⌘</span>
        <span>No Workspace Open</span>
      </div>

      <div class="status-right">
        <span>UTF-8</span>
        <span>Spaces: 2</span>
        <span>CodeT</span>
      </div>
    </footer>

  </div>
`;

// Window Controls

document.querySelector("#window-close")?.addEventListener("click", async () => {
  await currentWindow.close();
});

document.querySelector("#window-minimize")?.addEventListener("click", async () => {
  await currentWindow.minimize();
});

document.querySelector("#window-maximize")?.addEventListener("click", async () => {
  await currentWindow.toggleMaximize();
});

// Drag Window

const titlebar = document.querySelector("#titlebar");

titlebar?.addEventListener("mousedown", async (event) => {
  const target = event.target as HTMLElement;

  if (
    event.button === 0 &&
    !target.closest("button")
  ) {
    await currentWindow.startDragging();
  }
});

// Double-click Titlebar to Maximize / Restore

titlebar?.addEventListener("dblclick", async (event) => {
  const target = event.target as HTMLElement;

  if (!target.closest("button")) {
    await currentWindow.toggleMaximize();
  }
});

// Open Folder

document
  .querySelector("#open-folder-button")
  ?.addEventListener("click", async () => {
    const selected = await open({
      directory: true,
      multiple: false,
      recursive: true,
      title: "Open Project Folder",
    });

    if (typeof selected === "string") {
      console.log("Selected Folder:", selected);

      const workspaceName = document.querySelector(".workspace-name");

      if (workspaceName) {
        workspaceName.textContent =
          selected.split(/[\\/]/).pop() || "CodeT Workspace";
      }
      await loadProject(selected);
    }
  });

  // Load Project Files

// Load Project Files

async function loadProject(folderPath: string) {
  const fileList = document.querySelector(".file-list");

  if (!fileList) return;

  fileList.innerHTML = "";

  async function renderFolder(
    path: string,
    container: HTMLElement,
    depth: number = 0
  ) {
    const entries = await readDir(path);

    entries.sort((a, b) => {
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });

    for (const entry of entries) {
      const item = document.createElement("div");

      item.className = "file-item";
      item.style.paddingLeft = `${12 + depth * 16}px`;

      const icon = entry.isDirectory ? "📁" : "📄";

      item.innerHTML = `
        <span>${icon}</span>
        <span>${entry.name}</span>
      `;

      container.appendChild(item);

      if (entry.isDirectory) {
        const childContainer = document.createElement("div");

        childContainer.style.display = "none";

        container.appendChild(childContainer);

        item.style.cursor = "pointer";

        item.addEventListener("click", async () => {
          const isOpen = childContainer.style.display !== "none";

          if (isOpen) {
            childContainer.style.display = "none";
            item.querySelector("span")!.textContent = "📁";
          } else {
            if (childContainer.childElementCount === 0) {
              await renderFolder(
                `${path}/${entry.name}`,
                childContainer,
                depth + 1
              );
            }

            childContainer.style.display = "block";
            item.querySelector("span")!.textContent = "📂";
          }
        });
      } else {
  item.style.cursor = "pointer";

  item.addEventListener("click", async () => {
    await openFile(`${path}/${entry.name}`, entry.name);
  });
}
    }
  }

  await renderFolder(folderPath, fileList);
}

// Open File in Editor

async function openFile(filePath: string, fileName: string) {
  try {
    // Read file only if it is not already open
    if (!openFiles.has(filePath)) {
      const content = await readTextFile(filePath);

      openFiles.set(filePath, {
        name: fileName,
        content
      });
    }

    const file = openFiles.get(filePath)!;

    const editorArea = document.querySelector(".editor-area");
    const tabBar = editorArea?.querySelector(".tab-bar");

    if (!editorArea || !tabBar) return;

    // Remove Welcome Screen
    editorArea.querySelector(".welcome-screen")?.remove();

    // Remove default Welcome Tab
    if (tabBar.querySelector(".editor-tab:not([data-file-path])")) {
      tabBar.innerHTML = "";
    }

    // Create Tab if it does not exist
    let tab = tabBar.querySelector(
      `[data-file-path="${CSS.escape(filePath)}"]`
    ) as HTMLElement | null;

    if (!tab) {
      tab = document.createElement("div");
      tab.className = "editor-tab";
      tab.dataset.filePath = filePath;

      const icon = document.createElement("span");
      icon.textContent = "TS";

      const name = document.createElement("span");
      name.textContent = file.name;

      tab.append(icon, name);

      tab.addEventListener("click", () => {
        showFile(filePath);
      });

      tabBar.appendChild(tab);
    }

    // Show selected file
    showFile(filePath);

  } catch (error) {
    console.error("Failed to open file:", error);
    alert("Unable to open this file.");
  }
}


// Switch Between Open Files

function showFile(filePath: string) {
  const file = openFiles.get(filePath);

  if (!file) return;

  const editorArea = document.querySelector(".editor-area");
  if (!editorArea) return;

  let editorContent = editorArea.querySelector(
    ".editor-content"
  ) as HTMLElement | null;

  if (!editorContent) {
    editorContent = document.createElement("div");
    editorContent.className = "editor-content";
    editorArea.appendChild(editorContent);
  }

  editorContent.textContent = file.content;

  // Update active tab
  document.querySelectorAll(".editor-tab").forEach((tab) => {
    tab.classList.toggle(
      "active",
      (tab as HTMLElement).dataset.filePath === filePath
    );
  });

  activeFilePath = filePath;
}