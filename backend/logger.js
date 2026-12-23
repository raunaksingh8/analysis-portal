
const fs = require("fs");
const path = require("path");

const logFile = path.join(__dirname, "backend.log");
const errFile = path.join(__dirname, "backend.err.log");

function log(message) {
    const line = `[${new Date().toISOString()}] ${message}\n`;

    console.log(line.trim());

    fs.appendFile(logFile, line, (err) => {
        if (err) {
            console.error("Failed to write backend log:", err.message);
        }
    });
}

function logError(message) {
    const line = `[${new Date().toISOString()}] ERROR: ${message}\n`;

    console.error(line.trim());

    fs.appendFile(errFile, line, (err) => {
        if (err) {
            console.error("Failed to write error log:", err.message);
        }
    });
}

module.exports = { log, logError };
