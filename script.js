// console.log("Ruby's Checklist HQ is online!");
// --- 1. HEADQUARTERS REFERENCES ---  //
const STORAGE_KEY = "rubys-checklist-v3";
const OLD_STORAGE_KEY = "rubys-checklist-v2";

const taskList = document.getElementById("taskList");
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");

const progressText = document.getElementById("progressText");
const progressBar = document.getElementById("progressBar");
const completionMessage = document.getElementById("completionMessage");

const listTitle = document.getElementById("listTitle");
const listTabs = document.getElementById("listTabs");

const listForm = document.getElementById("listForm");
const listInput = document.getElementById("listInput");

// --- 2. DEFAULT DEPARTMENTS ---//
const defaultLists = {
  todo: {
    name: "Today's To-Do",
    tasks: [
      { text: "Drink more waterl", done: false },
      { text: "Listen to audio book", done: false },
      { text: "Tidy workspace", done: false }
    ]
  },

  bills: {
    name: "Bills & Payments",
    tasks: [
      { text: "Vehicle Loan", done: false },
      { text: "Student Loan", done: false },
      { text: "Personal Loan", done: false },
      { text: "Netflix", done: false }
    ]
  },

  projects: {
    name: "Project Ideas",
    tasks: [
      { text: "Research Mosaic Stitch Patterns", done: false },
      { text: "AI Research", done: false }
    ]
  }
};

// --- 3. MEMORY SYSTEM ---//
function loadLists() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (saved !== null) {
    try {
      const parsed = JSON.parse(saved);

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed) &&
        Object.keys(parsed).length > 0 &&
        Object.values(parsed).every(
          list =>
            list &&
            typeof list.name === "string" &&
            Array.isArray(list.tasks)
        )
      ) {
        return parsed;
      }
    } catch (error) {
      console.warn("Ruby found invalid saved data.", error);
    }
  }

  // Preserve older task data if upgrading from 001-E.
  const oldSaved = localStorage.getItem(OLD_STORAGE_KEY);

  if (oldSaved !== null) {
    try {
      const oldTasks = JSON.parse(oldSaved);

      if (Array.isArray(oldTasks)) {
        const upgraded = structuredClone(defaultLists);
        upgraded.todo.tasks = oldTasks;
        return upgraded;
      }
    } catch (error) {
      console.warn("Old tasks could not be imported.", error);
    }
  }

  return structuredClone(defaultLists);
}

let lists = loadLists();
let activeList = Object.keys(lists)[0];

function saveLists() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(lists)
  );
}

// --- 4. GET ACTIVE TASKS ---//
function getActiveTasks() {
  return lists[activeList].tasks;
}

// --- 5. UPDATE PROGRESS ---//
function updateProgress() {
  const tasks = getActiveTasks();

  const total = tasks.length;
  const completed = tasks.filter(task => task.done).length;

  const percent = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  progressText.textContent = `${percent}% Complete`;
  progressBar.style.width = `${percent}%`;

  completionMessage.style.display =
    total > 0 && completed === total ? "flex" : "none";
}

// --- 6. DRAW DEPARTMENT TABS ---//
function renderTabs() {
  listTabs.innerHTML = "";

  Object.keys(lists).forEach(key => {

    // Create department container
    const wrapper = document.createElement("div");
    wrapper.className = "department-tab";

    wrapper.classList.toggle(
      "active",
      key === activeList
    );

    // Create department selection button
    const button = document.createElement("button");

    button.type = "button";
    button.className = "list-tab";
    button.textContent = lists[key].name;

    button.classList.toggle(
      "active",
      key === activeList
    );

    button.addEventListener("click", () => {
      activeList = key;

      renderTabs();
      renderTasks();
    });

    wrapper.appendChild(button);

    // Create department delete button
    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-department";
    deleteButton.textContent = "×";

    deleteButton.setAttribute(
      "aria-label",
      `Delete department ${lists[key].name}`
    );

    // Never delete the final remaining department
    deleteButton.disabled = Object.keys(lists).length === 1;

    deleteButton.addEventListener("click", () => {

      const departmentName = lists[key].name;
      const taskCount = lists[key].tasks.length;

      const confirmed = confirm(
        `Delete "${departmentName}" and its ${taskCount} tasks?\n\nThis cannot be undone.`
      );

      if (!confirmed) return;

      // Remove department from the data
      delete lists[key];

      // If active department was deleted,
      // automatically select another
      if (activeList === key) {
        activeList = Object.keys(lists)[0];
      }

      saveLists();
      renderTabs();
      renderTasks();
    });

    wrapper.appendChild(deleteButton);
    listTabs.appendChild(wrapper);
  });
}

// --- 7. DRAW ACTIVE CHECKLIST ---//
function renderTasks() {
  const tasks = getActiveTasks();

  taskList.innerHTML = "";

  listTitle.textContent = lists[activeList].name;

  tasks.forEach((task, index) => {
    const row = document.createElement("div");
    row.className = "task-row";

    const label = document.createElement("label");
    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.checked = task.done;

    label.appendChild(checkbox);
    label.appendChild(
      document.createTextNode(task.text)
    );

    checkbox.addEventListener("change", () => {
      tasks[index].done = checkbox.checked;

      saveLists();
      updateProgress();
    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-task";
    deleteButton.textContent = "×";

    deleteButton.setAttribute(
      "aria-label",
      `Delete ${task.text}`
    );

    deleteButton.addEventListener("click", () => {
      tasks.splice(index, 1);

      saveLists();
      renderTasks();
    });

    row.appendChild(label);
    row.appendChild(deleteButton);

    taskList.appendChild(row);
  });

  updateProgress();
}

// --- 8. ADD NEW TASK ---//
taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const text = taskInput.value.trim();

  if (text === "") return;

  getActiveTasks().push({
    text: text,
    done: false
  });

  saveLists();
  renderTasks();

  taskInput.value = "";
  taskInput.focus();
});

// --- 9. CREATE NEW DEPARTMENT ---//
listForm.addEventListener("submit", event => {
  event.preventDefault();

  const name = listInput.value.trim();

  if (name === "") return;

  // Generate a unique department key.
  let number = 1;

  while (lists[`custom-${number}`]) {
    number++;
  }

  const key = `custom-${number}`;

  lists[key] = {
    name: name,
    tasks: []
  };

  // Automatically switch to the new department.
  activeList = key;

  saveLists();
  renderTabs();
  renderTasks();

  listInput.value = "";
  listInput.focus();
});

// --- 10. START HEADQUARTERS ---//
renderTabs();
renderTasks();

// --- 11. BACKUP VAULT — MISSION 001-I ---//
const exportButton = document.getElementById("exportBackup");
const importButton = document.getElementById("importBackup");
const backupFile = document.getElementById("backupFile");

// EXPORT BACKUP
exportButton.addEventListener("click", () => {

  const backup = {
    app: "RubysChecklistHQ",
    version: 1,
    exportedAt: new Date().toISOString(),
    lists: lists
  };

  const json = JSON.stringify(backup, null, 2);

  const blob = new Blob(
    [json],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "rubys-checklist-backup.json";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  console.log("Ruby exported Headquarters backup!");
});

// OPEN FILE PICKER
importButton.addEventListener("click", () => {
  backupFile.click();
});

// IMPORT BACKUP
backupFile.addEventListener("change", async () => {

  const file = backupFile.files[0];

  if (!file) return;

  try {
    const text = await file.text();
    const backup = JSON.parse(text);

    // Verify backup structure
    const valid =
      backup &&
      backup.app === "RubysChecklistHQ" &&
      backup.version === 1 &&
      backup.lists &&
      typeof backup.lists === "object" &&
      !Array.isArray(backup.lists) &&
      Object.keys(backup.lists).length > 0 &&
      Object.values(backup.lists).every(list =>
        list &&
        typeof list.name === "string" &&
        Array.isArray(list.tasks) &&
        list.tasks.every(task =>
          task &&
          typeof task.text === "string" &&
          typeof task.done === "boolean"
        )
      );

    if (!valid) {
      alert("Ruby says: Invalid backup file!");
      return;
    }

    const confirmed = confirm(
      "Restore this backup?\n\n" +
      "Your current departments and tasks will be replaced.\n" +
      "This cannot be undone unless you have another backup."
    );

    if (!confirmed) return;

    // Replace Headquarters data
    lists = backup.lists;
    activeList = Object.keys(lists)[0];

    saveLists();
    renderTabs();
    renderTasks();

    alert("Ruby says: Backup restored successfully!");

  } catch (error) {
    console.error("Backup import failed:", error);
    alert("Ruby could not read that backup file.");
  } finally {
    // Allow importing the same file again
    backupFile.value = "";
  }
});
