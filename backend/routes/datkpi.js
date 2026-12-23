
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

// GET DAT KPI Summary
router.get("/api/datkpisummary/:report_id", authMiddleware, async (req, res) => {
    try {
        const { report_id } = req.params;
        console.log("GET DAT KPI report_id:", report_id);

        const result = await pool.query(
            `SELECT
                current_active_dcs,
                current_farmer_count,
                current_total_amount,
                current_milk_procurement,
                current_average_fat,
                current_average_snf
             FROM iccc.dat_kpi_summary
             WHERE report_id = $1`,
            [report_id]
        );
        console.log("GET DAT KPI rows:", result.rows);

        if (result.rows.length === 0) {
            console.warn("GET DAT KPI: No Data found for report_id:", report_id);
            return res.status(404).json({
                status: false,
                message: "No Data found"
            });
        }

        console.log("PUT DAT KPI saved row:", result.rows[0]);

        return res.status(200).json({
            status: true,
            message: "Data fetched successfully",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("GET DAT KPI Summary API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});


// PUT DAT KPI Summary
router.put("/api/datkpisummary/:report_id", authMiddleware, async (req, res) => {
    try {
        const { report_id } = req.params;
        console.log("PUT DAT KPI report_id:", report_id);
        console.log("PUT DAT KPI user:", req.user?.phone_number || req.user?.id);
        console.log("PUT DAT KPI body:", req.body);

        console.log("---PUT API DAT KPI Summary---");
        console.log("Received request body : ", req.body);
        console.log("Requested by User", req.user.phone_number);

        const {
            current_active_dcs,
            current_farmer_count,
            current_total_amount,
            current_milk_procurement,
            current_average_fat,
            current_average_snf
        } = req.body;

        const fields = [
            current_active_dcs,
            current_farmer_count,
            current_total_amount,
            current_milk_procurement,
            current_average_fat,
            current_average_snf
        ];

        // Validate all fields (zero is allowed)
        if (fields.some(value => value === undefined || value === null || value === "")) {
            console.warn("PUT DAT KPI validation failed: All fields are required for report_id:", report_id);
            return res.status(400).json({
                status: false,
                message: "All fields are required"
            });
        }

        const result = await pool.query(
            `INSERT INTO iccc.dat_kpi_summary (
                report_id,
                current_active_dcs,
                current_farmer_count,
                current_total_amount,
                current_milk_procurement,
                current_average_fat,
                current_average_snf,
                created_by,
                updated_by
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8)

            ON CONFLICT (report_id)
            DO UPDATE SET
                current_active_dcs = EXCLUDED.current_active_dcs,
                current_farmer_count = EXCLUDED.current_farmer_count,
                current_total_amount = EXCLUDED.current_total_amount,
                current_milk_procurement = EXCLUDED.current_milk_procurement,
                current_average_fat = EXCLUDED.current_average_fat,
                current_average_snf = EXCLUDED.current_average_snf,
                updated_by = EXCLUDED.updated_by,
                updated_at = NOW()

            RETURNING *`,
            [
                report_id,
                current_active_dcs,
                current_farmer_count,
                current_total_amount,
                current_milk_procurement,
                current_average_fat,
                current_average_snf,
                req.user.id
            ]
        );

        console.log("--DAT KPI Saved data--");
        console.log("Saved/updated database rows", result.rows[0]);
        console.log("Saved/Updated by User", req.user.phone_number);

        console.log("PUT DAT KPI saved row:", result.rows[0]);

        return res.status(200).json({
            status: true,
            message: "DAT KPI Summary saved successfully",
            data: result.rows[0]
        });

    } catch (err) {
        console.error("PUT DAT KPI Summary API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});

module.exports = router;
