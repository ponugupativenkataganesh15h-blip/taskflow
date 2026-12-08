const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const verifyToken = require("../middleware/auth");

const router = express.Router();

// Register: POST /api/auth/register/
router.post("/register", async (req, res) => {
    try {
        const { username, email, password, full_name } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: "Username, email, and password are required." });
        }

        const [existing] = await db.query(
            "SELECT id FROM users WHERE username = ? OR email = ?",
            [username, email]
        );
        if (existing.length > 0) {
            return res.status(400).json({ error: "Username or email already exists." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await db.query(
            "INSERT INTO users (username, email, password, full_name) VALUES (?, ?, ?, ?)",
            [username, email, hashedPassword, full_name || username]
        );

        res.status(201).json({
            message: "User registered successfully",
            userId: result.insertId
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login: POST /api/auth/login/
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        const [users] = await db.query("SELECT * FROM users WHERE username = ?", [username]);
        if (users.length === 0) {
            return res.status(401).json({ error: "Invalid username or password" });
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid username or password" });
        }

        const access = jwt.sign(
            { id: user.id, username: user.username },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );
        const refresh = jwt.sign(
            { id: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.json({
            access,
            refresh,
            user: { id: user.id, username: user.username, email: user.email }
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Profile: GET /api/auth/profile/
router.get("/profile", verifyToken, async (req, res) => {
    try {
        const [users] = await db.query(
            "SELECT id, username, email, full_name, created_at FROM users WHERE id = ?",
            [req.user.id]
        );
        res.json(users[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;