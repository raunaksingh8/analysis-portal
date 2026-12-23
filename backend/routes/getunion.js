const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

router.get("/api/getunions", authMiddleware, async (req, res) => {
    try {
        console.log("GET /api/getunions requested by user:", req.user?.phone_number || req.user?.id);
        const result = await pool.query(
            "SELECT id, un_no, un_name FROM iccc.union_master ORDER BY un_no"
        );
        console.log("GET /api/getunions rows:", result.rows);
        if (result.rows.length === 0) {
            console.warn("GET /api/getunions: No data found");
            return res.status(404).json({
                success: false,
                message: "No data found."
            });
        }
        return res.status(200).json({
            success: true,
            message: "data fetched successfully",
            data: result.rows
        })
    } catch (err) {
        console.error("GET Unions API error:", err.message);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });

    }
});


module.exports = router;