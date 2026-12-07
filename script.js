const storageKey = "study-mission-lite-tasks";
const taskForm = document.querySelector("#task-form");
const taskNameInput = document.querySelector("#task-name");
const taskDueDayInput = document.querySelector("#task-due-day");
const taskDueMonthInput = document.querySelector("#task-due-month");
const taskDueYearInput = document.querySelector("#task-due-year");
const taskList = document.querySelector("#task-list");
const taskCount = document.querySelector("#task-count");
const emptyState = document.querySelector("#empty-state");

let tasks = JSON.parse(localStorage.getItem(storageKey) || "[]");

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getDueDateValue() {
  const year = taskDueYearInput.value;
  const normalizedYear = year.replace(/^0+(?=\d)/, "");
  const month = Number(taskDueMonthInput.value);
  const day = Number(taskDueDayInput.value);

  if (!/^\d+$/.test(year) || normalizedYear === "0") {
    return null;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return null;
  }
  if (!Number.isInteger(day) || day < 1) {
    return null;
  }

  const lastTwoYearDigits = Number(normalizedYear.slice(-2));
  const isLeapYear = lastTwoYearDigits % 4 === 0
    && (lastTwoYearDigits !== 0 || Number(normalizedYear.slice(-4)) % 400 === 0);
  const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (day > daysInMonth[month - 1]) {
    return null;
  }

  return `${normalizedYear.padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function compareDateStrings(firstDate, secondDate) {
  const [firstYear, firstMonth, firstDay] = firstDate.split("-");
  const [secondYear, secondMonth, secondDay] = secondDate.split("-");
  const normalizedFirstYear = firstYear.replace(/^0+(?=\d)/, "");
  const normalizedSecondYear = secondYear.replace(/^0+(?=\d)/, "");

  if (normalizedFirstYear.length !== normalizedSecondYear.length) {
    return normalizedFirstYear.length - normalizedSecondYear.length;
  }
  if (normalizedFirstYear !== normalizedSecondYear) {
    return normalizedFirstYear < normalizedSecondYear ? -1 : 1;
  }
  return Number(firstMonth) - Number(secondMonth) || Number(firstDay) - Number(secondDay);
}

function formatDueDate(dateString) {
  const [year, month, day] = dateString.split("-");
  const monthName = new Intl.DateTimeFormat(undefined, {
    month: "short",
  }).format(new Date(2000, Number(month) - 1, 1));
  return `${monthName} ${Number(day)}, ${year}`;
}

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function renderTasks() {
  const sortedTasks = [...tasks].sort((first, second) => {
    if (!first.dueDate) {
      return second.dueDate ? 1 : 0;
    }
    if (!second.dueDate) {
      return -1;
    }
    return compareDateStrings(first.dueDate, second.dueDate);
  });
  const completedCount = tasks.filter((task) => task.completed).length;

  taskCount.textContent = `${completedCount} of ${tasks.length} done`;
  taskList.replaceChildren();
  emptyState.hidden = tasks.length > 0;

  for (const task of sortedTasks) {
    const item = document.createElement("li");
    item.className = "task-item";
    if (task.completed) {
      item.classList.add("task-item--done");
    }
    if (task.dueDate && compareDateStrings(task.dueDate, getLocalDateString()) < 0) {
      item.classList.add("task-item--overdue");
    }

    const checkbox = document.createElement("input");
    checkbox.className = "task-checkbox";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Mark "${task.name}" as done`);
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveTasks();
      renderTasks();
    });

    const details = document.createElement("div");
    details.className = "task-details";

    const name = document.createElement("span");
    name.className = "task-name";
    name.textContent = task.name;
    details.append(name);

    if (task.dueDate) {
      const dueDate = document.createElement("time");
      dueDate.className = "task-due-date";
      dueDate.dateTime = task.dueDate;
      dueDate.textContent = `Due ${formatDueDate(task.dueDate)}`;
      details.append(dueDate);
    }

    item.append(checkbox, details);
    taskList.append(item);
  }
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = taskNameInput.value.trim();
  const dueDate = getDueDateValue();
  if (!name || !dueDate) {
    if (name && !dueDate) {
      taskDueDayInput.setCustomValidity("Enter a valid calendar date.");
      taskDueDayInput.reportValidity();
    }
    return;
  }

  tasks.push({
    name,
    dueDate,
    completed: false,
  });
  saveTasks();
  renderTasks();
  taskForm.reset();
  taskDueDayInput.setCustomValidity("");
  taskNameInput.focus();
});

for (const input of [taskDueDayInput, taskDueMonthInput, taskDueYearInput]) {
  input.addEventListener("input", () => taskDueDayInput.setCustomValidity(""));
}

renderTasks();
