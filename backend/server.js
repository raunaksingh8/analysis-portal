
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Database
const pool = require("./config/db");

// Middleware
const { globallimiter } = require("./middleware/ratelimiter");

// Routes
const authRoutes = require("./routes/authroute");
const unionRoutes = require("./routes/getunion");
const cycleRoutes = require("./routes/getcycles");
const datkpiRoutes = require("./routes/datkpi");
const bmckpiRoutes = require("./routes/bmckpi");
const datunionentryRoutes = require("./routes/datunionentry");
const bmcunionentryRoutes = require("./routes/bmcunionentry");
const reportRoutes = require("./routes/reports");

// Initialize Express
const app = express();

// Trust first reverse proxy (Render) for accurate client IP rate limiting
app.set("trust proxy", 1);

// CORS and Body Parser
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Incoming Request Logger
app.use((req, res, next) => {
    console.log("Incoming Request:", req.method, req.url);
    next();
});

// Global Rate Limiter
app.use(globallimiter);

// Health Check
app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "ICCC Analysis Portal Backend is running"
    });
});

// Temporary Database Diagnostic API
app.get("/api/db-check", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                current_database() AS database_name,
                current_user AS database_user,

                (
                    SELECT COUNT(*)
                    FROM iccc.analysis_reports
                ) AS report_count,

                (
                    SELECT COUNT(*)
                    FROM iccc.analysis_reports
                    WHERE id = '0616d8ee-46b1-4023-a68d-696fbbb2ac2c'
                ) AS target_report_count,

                (
                    SELECT COUNT(*)
                    FROM iccc.dat_kpi_summary
                    WHERE report_id = '0616d8ee-46b1-4023-a68d-696fbbb2ac2c'
                ) AS dat_record_count,

                (
                    SELECT COUNT(*)
                    FROM iccc.dat_kpi_summary
                ) AS total_dat_records
        `);

        res.status(200).json({
            success: true,
            database: result.rows[0]
        });

    } catch (err) {
        console.error("DB Check Error:", err.message);

        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

// Temporary Report Diagnostic API
app.get("/api/report-check", async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                ar.id,
                ar.reporting_cycle_id,
                EXISTS (
                    SELECT 1
                    FROM iccc.dat_kpi_summary d
                    WHERE d.report_id = ar.id
                ) AS has_dat_record
            FROM iccc.analysis_reports ar
            ORDER BY ar.created_at;
        `);

        res.status(200).json({
            success: true,
            reports: result.rows
        });

    } catch (err) {
        console.error("Report Check Error:", err.message);

        res.status(500).json({
            success: false,
            message: err.message
        });
    }
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/", unionRoutes);
app.use("/", cycleRoutes);
app.use("/", datkpiRoutes);
app.use("/", bmckpiRoutes);
app.use("/", datunionentryRoutes);
app.use("/", bmcunionentryRoutes);
app.use("/", reportRoutes);

// Start Server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
