const express = require("express");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// GET /api/dashboard/
router.get("/", verifyToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [[projectStats]] = await db.query(
            `SELECT 
                COUNT(DISTINCT p.id) AS totalProjects,
                SUM(CASE WHEN p.status = 'In Progress' THEN 1 ELSE 0 END) AS activeProjects,
                SUM(CASE WHEN p.status = 'Completed' THEN 1 ELSE 0 END) AS completedProjects
             FROM projects p
             JOIN project_members pm ON p.id = pm.project_id
             WHERE pm.user_id = ?`,
            [userId]
        );

        const [[taskStats]] = await db.query(
            `SELECT 
                COUNT(*) AS totalTasks,
                SUM(CASE WHEN t.status != 'Completed' THEN 1 ELSE 0 END) AS pendingTasks,
                SUM(CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END) AS completedTasks,
                SUM(CASE WHEN t.deadline < CURDATE() AND t.status != 'Completed' THEN 1 ELSE 0 END) AS overdueTasks
             FROM tasks t
             JOIN project_members pm ON t.project_id = pm.project_id
             WHERE pm.user_id = ?`,
            [userId]
        );

        const totalTasks = Number(taskStats.totalTasks) || 0;
        const completedTasks = Number(taskStats.completedTasks) || 0;
        const completionPercentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

        res.json({
            totalProjects: Number(projectStats.totalProjects) || 0,
            activeProjects: Number(projectStats.activeProjects) || 0,
            completedProjects: Number(projectStats.completedProjects) || 0,
            totalTasks,
            pendingTasks: Number(taskStats.pendingTasks) || 0,
            completedTasks,
            overdueTasks: Number(taskStats.overdueTasks) || 0,
            completionPercentage
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;