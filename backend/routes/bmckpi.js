
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

// GET BMC KPI Summary
router.get("/api/bmckpisummary/:report_id", authMiddleware, async (req, res) => {
    try {
        const { report_id } = req.params;

        const result = await pool.query(
            `SELECT
                current_active_dcs,
                current_farmer_count,
                current_milk_procurement,
                current_average_fat,
                current_average_snf
             FROM iccc.bmc_kpi_summary
             WHERE report_id = $1`,
            [report_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                status: false,
                message: "No Data found"
            });
        }

        return res.status(200).json({
            status: true,
            message: "Data fetched successfully",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("GET BMC KPI Summary API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});


// PUT BMC KPI Summary (Insert or Update)
router.put("/api/bmckpisummary/:report_id", authMiddleware, async (req, res) => {
    try {
        const { report_id } = req.params;

        const {
            current_active_dcs,
            current_farmer_count,
            current_milk_procurement,
            current_average_fat,
            current_average_snf
        } = req.body || {};

        const fields = [
            current_active_dcs,
            current_farmer_count,
            current_milk_procurement,
            current_average_fat,
            current_average_snf
        ];

        if (fields.some(value => value === undefined || value === null || value === "")) {
            return res.status(400).json({
                status: false,
                message: "All fields are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO iccc.bmc_kpi_summary (
                report_id,
                current_active_dcs,
                current_farmer_count,
                current_milk_procurement,
                current_average_fat,
                current_average_snf,
                created_by,
                updated_by
            )
            VALUES ($1,$2,$3,$4,$5,$6,$7,$7)

            ON CONFLICT (report_id)
            DO UPDATE SET
                current_active_dcs = EXCLUDED.current_active_dcs,
                current_farmer_count = EXCLUDED.current_farmer_count,
                current_milk_procurement = EXCLUDED.current_milk_procurement,
                current_average_fat = EXCLUDED.current_average_fat,
                current_average_snf = EXCLUDED.current_average_snf,
                updated_by = EXCLUDED.updated_by,
                updated_at = NOW()

            RETURNING *`,
            [
                report_id,
                ...fields,
                req.user.id
            ]
        );

        return res.status(200).json({
            status: true,
            message: "BMC KPI Summary saved successfully",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("PUT BMC KPI Summary API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});

module.exports = router;
