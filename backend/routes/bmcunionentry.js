
const express = require("express");
const router = express.Router();

const pool = require("../config/db");
const authMiddleware = require("../middleware/auth");

// GET BMC Union-wise Data
router.get("/api/bmcuniondata/:report_id", authMiddleware, async (req, res) => {
    try {
        const { report_id } = req.params;

        const result = await pool.query(
            `SELECT
                bud.id,
                bud.report_id,
                bud.union_id,
                um.un_no,
                um.un_name,
                bud.current_milk_procurement,
                bud.current_average_fat,
                bud.current_average_snf
             FROM iccc.bmc_union_wise_data bud
             JOIN iccc.union_master um
                ON um.id = bud.union_id
             WHERE bud.report_id = $1
             ORDER BY um.un_no`,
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
            data: result.rows
        });

    } catch (err) {
        console.error("GET BMC union data API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });
    }
});


// PUT BMC Union-wise Data (Insert or Update)
router.put("/api/bmcuniondata/:report_id", authMiddleware, async (req, res) => {
    let client;

    try {
        const { report_id } = req.params;
        const { unions } = req.body || {};

        if (!Array.isArray(unions) || unions.length === 0) {
            return res.status(400).json({
                status: false,
                message: "Union data is required"
            });
        }

        const requiredFields = [
            "union_id",
            "current_milk_procurement",
            "current_average_fat",
            "current_average_snf"
        ];

        for (const union of unions) {
            for (const field of requiredFields) {
                if (
                    union[field] === undefined ||
                    union[field] === null ||
                    union[field] === ""
                ) {
                    return res.status(400).json({
                        status: false,
                        message: `Missing field: ${field}`
                    });
                }
            }
        }

        client = await pool.connect();

        await client.query("BEGIN");

        for (const union of unions) {
            await client.query(
                `INSERT INTO iccc.bmc_union_wise_data (
                    report_id,
                    union_id,
                    current_milk_procurement,
                    current_average_fat,
                    current_average_snf,
                    created_by,
                    updated_by
                )
                VALUES ($1,$2,$3,$4,$5,$6,$6)

                ON CONFLICT (report_id, union_id)
                DO UPDATE SET
                    current_milk_procurement = EXCLUDED.current_milk_procurement,
                    current_average_fat = EXCLUDED.current_average_fat,
                    current_average_snf = EXCLUDED.current_average_snf,
                    updated_by = EXCLUDED.updated_by,
                    updated_at = NOW()`,
                [
                    report_id,
                    union.union_id,
                    union.current_milk_procurement,
                    union.current_average_fat,
                    union.current_average_snf,
                    req.user.id
                ]
            );
        }

        await client.query("COMMIT");

        return res.status(200).json({
            status: true,
            message: "BMC union data saved successfully"
        });

    } catch (err) {
        if (client) {
            await client.query("ROLLBACK");
        }

        console.error("PUT BMC union data API issue:", err.message);

        return res.status(500).json({
            status: false,
            message: "Internal server error"
        });

    } finally {
        if (client) {
            client.release();
        }
    }
});

module.exports = router;
