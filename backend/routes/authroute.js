
const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const pool = require("../config/db");
const { authlimiter } = require("../middleware/ratelimiter");

const router = express.Router();

// POST: User Login
router.post("/login", authlimiter, async (req, res) => {

    console.log("Login attempt received");

    const { phone_number, password } = req.body || {};

    // Validate input
    if (!phone_number || !password) {
        return res.status(400).json({
            success: false,
            message: "Phone number and password are required"
        });
    }

    // Validate JWT configuration
    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing from .env");

        return res.status(500).json({
            success: false,
            message: "Server configuration error"
        });
    }

    try {

        // Find user in ICCC database
        const result = await pool.query(
            `SELECT
                id,
                full_name,
                phone_number,
                password_hash,
                role,
                is_active
             FROM iccc.users
             WHERE phone_number = $1`,
            [phone_number]
        );

        // Check whether user exists
        if (result.rows.length === 0) {
            console.warn("Login failed: user not found");
            return res.status(401).json({
                success: false,
                message: "Invalid phone number or password"
            });
        }

        const user = result.rows[0];

        // Check account status
        if (!user.is_active) {
            console.warn("Login failed: inactive account for user:", user.id);
            return res.status(403).json({
                success: false,
                message: "Your account is inactive. Contact administrator."
            });
        }

        // Compare password with bcrypt hash
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            console.warn("Login failed: invalid credentials for user:", user.id);
            return res.status(401).json({
                success: false,
                message: "Invalid phone number or password"
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        console.log("Login succeeded for user:", user.id);

        // Send successful login response
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token: token,
            user: {
                id: user.id,
                full_name: user.full_name,
                phone_number: user.phone_number,
                role: user.role
            }
        });

    } catch (error) {

        console.error("Login API Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});

module.exports = router;
