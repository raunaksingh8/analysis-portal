const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

router.get("/api/getcycle", authMiddleware, async (req, res) => {
    try {
        console.log("GET /api/getcycle requested by user:", req.user?.phone_number || req.user?.id);
        const result = await pool.query(`SELECT
        TO_CHAR(start_date, 'DD-MM-YYYY') AS start_date,
        TO_CHAR(end_date, 'DD-MM-YYYY') AS end_date
     FROM iccc.reporting_cycles
     ORDER BY start_date DESC`);
        console.log("GET /api/getcycle rows:", result.rows);
        if (result.rows.length === 0) {
            console.warn("GET /api/getcycle: No cycle found");
            return res.status(404).json({
                status: false,
                message: "No cycle found"
            });
        }
        return res.status(200).json({
            status: true,
            message: "data fetched successfully",
            data: result.rows
        })

    } catch (err) {
        console.error("get cycle api error", err.message)

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        })

    }
})

module.exports = router;
