const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

// GET all analysis reports with their reporting cycle dates
router.get("/api/reports", authMiddleware, async (req, res) => {
    try {
        console.log("GET /api/reports requested by user:", req.user?.phone_number || req.user?.id);
        const result = await pool.query(
            `SELECT
                ar.id AS report_id,
                ar.reporting_cycle_id,
                TO_CHAR(rc.start_date, 'YYYY-MM-DD') AS start_date,
                TO_CHAR(rc.end_date, 'YYYY-MM-DD') AS end_date
             FROM iccc.analysis_reports ar
             JOIN iccc.reporting_cycles rc
                ON rc.id = ar.reporting_cycle_id
             ORDER BY rc.start_date DESC`
        );
        console.log("GET /api/reports rows:", result.rows);

        if (result.rows.length === 0) {
            console.warn("GET /api/reports: No reports found");
            return res.status(404).json({
                status: false,
                message: "No reports found"
            });
        }

        return res.status(200).json({
            status: true,
            message: "Reports fetched successfully",
            data: result.rows
        });
    } catch (err) {
        console.error("GET Reports API error:", err.message);
        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});

module.exports = router;
