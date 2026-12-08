const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// GET tasks
router.get("/", verifyToken, async (req, res) => {
    try {
        const { project_id, status, priority, search } = req.query;
        let sql = `
            SELECT t.*, u.username AS assigned_username, p.title AS project_title
            FROM tasks t
            JOIN projects p ON t.project_id = p.id
            JOIN project_members pm ON p.id = pm.project_id
            LEFT JOIN users u ON t.assigned_to = u.id
            WHERE pm.user_id = ?
        `;
        const params = [req.user.id];

        if (project_id) { sql += " AND t.project_id = ?"; params.push(project_id); }
        if (status) { sql += " AND t.status = ?"; params.push(status); }
        if (priority) { sql += " AND t.priority = ?"; params.push(priority); }
        if (search) { sql += " AND t.title LIKE ?"; params.push(`%${search}%`); }

        sql += " ORDER BY t.created_at DESC";
        const [tasks] = await db.query(sql, params);
        res.json(tasks);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create task
router.post("/", verifyToken, async (req, res) => {
    try {
        const { project_id, title, description, status, priority, assigned_to, deadline } = req.body;
        const [result] = await db.query(
            "INSERT INTO tasks (project_id, title, description, status, priority, assigned_to, deadline) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [project_id, title, description || "", status || "To Do", priority || "Medium", assigned_to || null, deadline || null]
        );

        if (assigned_to) {
            await db.query(
                "INSERT INTO notifications (user_id, message) VALUES (?, ?)",
                [assigned_to, `New task assigned: "${title}"`]
            );
        }

        res.status(201).json({ id: result.insertId, message: "Task created" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT update task
router.put("/:id", verifyToken, async (req, res) => {
    try {
        const { title, description, status, priority, assigned_to, deadline } = req.body;
        await db.query(
            `UPDATE tasks SET 
                title = COALESCE(?, title),
                description = COALESCE(?, description),
                status = COALESCE(?, status),
                priority = COALESCE(?, priority),
                assigned_to = COALESCE(?, assigned_to),
                deadline = COALESCE(?, deadline)
             WHERE id = ?`,
            [title, description, status, priority, assigned_to, deadline, req.params.id]
        );
        res.json({ message: "Task updated" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE task
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        await db.query("DELETE FROM tasks WHERE id = ?", [req.params.id]);
        res.json({ message: "Task deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET comments for a task
router.get("/:id/comments", verifyToken, async (req, res) => {
    try {
        const [comments] = await db.query(
            `SELECT c.*, u.username 
             FROM comments c 
             JOIN users u ON c.user_id = u.id 
             WHERE c.task_id = ? 
             ORDER BY c.created_at ASC`,
            [req.params.id]
        );
        res.json(comments);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST add comment to a task
router.post("/:id/comments", verifyToken, async (req, res) => {
    try {
        const { content } = req.body;
        const [result] = await db.query(
            "INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)",
            [req.params.id, req.user.id, content]
        );
        res.status(201).json({ id: result.insertId, message: "Comment added" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;