if (!localStorage.getItem("accessToken")) {
    window.location.href = "login.html";
}

let taskChartInstance = null;

function showError(msg) {
    let alertBox = document.getElementById("errorBanner");
    if (!alertBox) {
        alertBox = document.createElement("div");
        alertBox.id = "errorBanner";
        alertBox.className = "alert alert-danger mb-3";
        document.querySelector("main").prepend(alertBox);
    }
    alertBox.textContent = "Error: " + msg;
}

document.addEventListener("DOMContentLoaded", () => {
    loadProfile();
    refreshAll();
});

async function refreshAll() {
    await loadDashboardStats();
    await loadProjects();
    await loadTasks();
}

function showSection(sectionName, el) {
    document.querySelectorAll("[id^='section-']").forEach(sec => sec.classList.add("d-none"));
    document.getElementById(`section-${sectionName}`).classList.remove("d-none");

    document.querySelectorAll(".nav-pill-custom").forEach(nav => nav.classList.remove("active"));
    if (el) el.classList.add("active");

    const titles = {
        overview: "Dashboard Overview",
        projects: "Manage Projects",
        kanban: "Kanban Board & Tasks"
    };
    document.getElementById("pageTitle").textContent = titles[sectionName];
}

function logout() {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    window.location.href = "login.html";
}

// 1. Load Profile
async function loadProfile() {
    try {
        const user = await apiRequest("/auth/profile/");
        document.getElementById("userGreeting").textContent = `Hi, ${user.username}`;
    } catch (err) {
        showError("Profile failed: " + err.message);
    }
}

// 2. Load Dashboard Stats
async function loadDashboardStats() {
    try {
        const stats = await apiRequest("/dashboard/");
        document.getElementById("statTotalProjects").textContent = stats.totalProjects;
        document.getElementById("statActiveProjects").textContent = stats.activeProjects;
        document.getElementById("statCompletedTasks").textContent = stats.completedTasks;
        document.getElementById("statOverdueTasks").textContent = stats.overdueTasks;

        document.getElementById("statPercentText").textContent = `${stats.completionPercentage}%`;
        document.getElementById("statProgressBar").style.width = `${stats.completionPercentage}%`;

        renderChart(stats.completedTasks, stats.pendingTasks, stats.overdueTasks);
    } catch (err) {
        showError("Dashboard stats failed: " + err.message);
    }
}

function renderChart(completed, pending, overdue) {
    const ctx = document.getElementById("taskChart").getContext("2d");
    if (taskChartInstance) taskChartInstance.destroy();

    taskChartInstance = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: ["Completed", "Pending", "Overdue"],
            datasets: [{
                data: [completed, Math.max(0, pending - overdue), overdue],
                backgroundColor: ["#16a34a", "#4f46e5", "#dc2626"]
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { position: "bottom" } }
        }
    });
}

// 3. Load Projects
async function loadProjects() {
    try {
        const search = document.getElementById("projectSearch")?.value || "";
        const projects = await apiRequest(`/projects/?search=${encodeURIComponent(search)}`);

        const tbody = document.getElementById("projectsTableBody");
        tbody.innerHTML = projects.length === 0
            ? `<tr><td colspan="5" class="text-center text-muted">No projects yet. Click "+ New Project" to start!</td></tr>`
            : projects.map(p => `
                <tr>
                    <td class="fw-bold">${p.title}<br><small class="text-muted fw-normal">${p.description || ""}</small></td>
                    <td><span class="badge bg-primary">${p.status}</span></td>
                    <td><span class="badge bg-secondary">${p.priority}</span></td>
                    <td>${p.deadline ? p.deadline.split("T")[0] : "-"}</td>
                    <td>
                        <button class="btn btn-sm btn-outline-danger" onclick="deleteProject(${p.id})">Delete</button>
                    </td>
                </tr>
            `).join("");

        document.getElementById("recentProjectsList").innerHTML = projects.slice(0, 4).map(p => `
            <div class="list-group-item d-flex justify-content-between align-items-center px-0">
                <div>
                    <div class="fw-bold">${p.title}</div>
                    <small class="text-muted">${p.status}</small>
                </div>
                <span class="badge bg-light text-dark border">${p.priority}</span>
            </div>
        `).join("") || `<p class="text-muted small">No projects created yet.</p>`;

        const taskProjSelect = document.getElementById("taskProjectId");
        const filterProjSelect = document.getElementById("filterProject");
        const currentFilter = filterProjSelect.value;

        taskProjSelect.innerHTML = projects.map(p => `<option value="${p.id}">${p.title}</option>`).join("");
        filterProjSelect.innerHTML = `<option value="">All Projects</option>` +
            projects.map(p => `<option value="${p.id}">${p.title}</option>`).join("");
        filterProjSelect.value = currentFilter;
    } catch (err) {
        showError("Load projects failed: " + err.message);
    }
}

// Create Project
document.getElementById("createProjectForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
        await apiRequest("/projects/", "POST", {
            title: document.getElementById("projTitle").value,
            description: document.getElementById("projDesc").value,
            status: document.getElementById("projStatus").value,
            priority: document.getElementById("projPriority").value,
            deadline: document.getElementById("projDeadline").value || null
        });
        e.target.reset();
        bootstrap.Modal.getInstance(document.getElementById("projectModal")).hide();
        refreshAll();
    } catch (err) {
        showError("Create project failed: " + err.message);
    }
});

async function deleteProject(id) {
    if (!confirm("Delete this project and all its tasks?")) return;
    try {
        await apiRequest(`/projects/${id}`, "DELETE");
        refreshAll();
    } catch (err) {
        showError("Delete project failed: " + err.message);
    }
}

// 4. Load Tasks
async function loadTasks() {
    try {
        const projectId = document.getElementById("filterProject").value;
        const search = document.getElementById("taskSearch").value;

        let query = `?search=${encodeURIComponent(search)}`;
        if (projectId) query += `&project_id=${projectId}`;

        const tasks = await apiRequest(`/tasks/${query}`);
        const statuses = ["To Do", "In Progress", "Review", "Completed"];

        statuses.forEach(status => {
            const col = document.getElementById(`col-${status}`);
            const colTasks = tasks.filter(t => t.status === status);

            col.innerHTML = colTasks.map(t => `
                <div class="task-item-card priority-${t.priority}">
                    <div class="d-flex justify-content-between align-items-start">
                        <span class="badge bg-light text-primary border mb-1">${t.project_title}</span>
                        <button class="btn btn-sm text-danger p-0" onclick="deleteTask(${t.id})">✕</button>
                    </div>
                    <div class="fw-bold">${t.title}</div>
                    <div class="small text-muted mt-1">
                        Priority: <strong>${t.priority}</strong>
                        ${t.deadline ? `• Due: ${t.deadline.split("T")[0]}` : ""}
                    </div>
                    <div class="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                        <select class="form-select form-select-sm w-auto" onchange="updateTaskStatus(${t.id}, this.value)">
                            ${statuses.map(s => `<option value="${s}" ${s === t.status ? "selected" : ""}>${s}</option>`).join("")}
                        </select>
                        <button class="btn btn-sm btn-link text-decoration-none p-0" onclick="openComments(${t.id}, '${t.title.replace(/'/g, "\\'")}')">💬 Comments</button>
                    </div>
                </div>
            `).join("") || `<p class="text-muted small text-center mt-3">No tasks</p>`;
        });
    } catch (err) {
        showError("Load tasks failed: " + err.message);
    }
}

// Create Task
document.getElementById("createTaskForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const projectId = document.getElementById("taskProjectId").value;
    if (!projectId) {
        alert("Please create a project first!");
        return;
    }

    try {
        await apiRequest("/tasks/", "POST", {
            project_id: projectId,
            title: document.getElementById("taskTitle").value,
            status: document.getElementById("taskStatus").value,
            priority: document.getElementById("taskPriority").value,
            deadline: document.getElementById("taskDeadline").value || null
        });
        e.target.reset();
        bootstrap.Modal.getInstance(document.getElementById("taskModal")).hide();
        refreshAll();
    } catch (err) {
        showError("Create task failed: " + err.message);
    }
});

async function updateTaskStatus(taskId, newStatus) {
    try {
        await apiRequest(`/tasks/${taskId}`, "PUT", { status: newStatus });
        refreshAll();
    } catch (err) {
        showError("Update task failed: " + err.message);
    }
}

async function deleteTask(taskId) {
    if (!confirm("Delete this task?")) return;
    try {
        await apiRequest(`/tasks/${taskId}`, "DELETE");
        refreshAll();
    } catch (err) {
        showError("Delete task failed: " + err.message);
    }
}

// 5. Comments
async function openComments(taskId, title) {
    document.getElementById("activeTaskId").value = taskId;
    document.getElementById("commentModalTitle").textContent = `Comments: ${title}`;
    await loadComments(taskId);
    new bootstrap.Modal(document.getElementById("commentsModal")).show();
}

async function loadComments(taskId) {
    try {
        const comments = await apiRequest(`/tasks/${taskId}/comments`);
        document.getElementById("commentsList").innerHTML = comments.length === 0
            ? `<p class="text-muted small">No comments yet. Start the discussion!</p>`
            : comments.map(c => `
                <div class="p-2 mb-2 bg-light rounded">
                    <div class="d-flex justify-content-between small fw-bold">
                        <span>${c.username}</span>
                        <span class="text-muted fw-normal">${new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <div class="small mt-1">${c.content}</div>
                </div>
            `).join("");
    } catch (err) {
        showError("Load comments failed: " + err.message);
    }
}

document.getElementById("addCommentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const taskId = document.getElementById("activeTaskId").value;
    const input = document.getElementById("commentInput");

    try {
        await apiRequest(`/tasks/${taskId}/comments`, "POST", { content: input.value });
        input.value = "";
        await loadComments(taskId);
    } catch (err) {
        showError("Add comment failed: " + err.message);
    }
});