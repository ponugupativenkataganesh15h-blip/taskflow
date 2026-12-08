const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// GET all projects
router.get("/", verifyToken, async (req, res) => {
    try {
        const { search, status } = req.query;
        let sql = `
            SELECT p.*, pm.role AS my_role 
            FROM projects p
            JOIN project_members pm ON p.id = pm.project_id
            WHERE pm.user_id = ?
        `;
        const params = [req.user.id];

        if (status) { sql += " AND p.status = ?"; params.push(status); }
        if (search) { sql += " AND p.title LIKE ?"; params.push(`%${search}%`); }

        sql += " ORDER BY p.created_at DESC";
        const [projects] = await db.query(sql, params);
        res.json(projects);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST create a new project
router.post("/", verifyToken, async (req, res) => {
    try {
        const { title, description, status, priority, deadline } = req.body;
        if (!title) return res.status(400).json({ error: "Project title is required" });

        const [result] = await db.query(
            "INSERT INTO projects (title, description, status, priority, deadline, owner_id) VALUES (?, ?, ?, ?, ?, ?)",
            [title, description || "", status || "Planning", priority || "Medium", deadline || null, req.user.id]
        );

        await db.query(
            "INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, 'Project Owner')",
            [result.insertId, req.user.id]
        );

        res.status(201).json({ id: result.insertId, message: "Project created" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE project
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        await db.query("DELETE FROM projects WHERE id = ? AND owner_id = ?", [req.params.id, req.user.id]);
        res.json({ message: "Project deleted" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;