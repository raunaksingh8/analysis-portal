
const https = require("https");

const API_KEY = (process.env.RENDER_API_KEY || "").trim();
const OWNER_ID = (process.env.RENDER_OWNER_ID || "").trim();
const SERVICE_ID = (process.env.RENDER_SERVICE_ID || "").trim();

if (!API_KEY || !OWNER_ID || !SERVICE_ID) {
    console.error("Missing Render environment variables.");
    console.error("Set RENDER_API_KEY, RENDER_OWNER_ID and RENDER_SERVICE_ID.");
    process.exit(1);
}

let cursorStart = new Date(Date.now() - 5000).toISOString();
let pollInterval = 3000;

const DEFAULT_INTERVAL = 3000;
const BACKOFF_INTERVAL = 30000;
const REQUEST_TIMEOUT = 15000;

function stripAnsi(str) {
    return String(str || "")
        .replace(/\u001b\[[0-9;]*m/g, "")
        .trim();
}

function scheduleNext() {
    setTimeout(fetchLogs, pollInterval);
}

function fetchLogs() {
    const endTime = new Date();

    const url = new URL("https://api.render.com/v1/logs");

    url.searchParams.set("ownerId", OWNER_ID);
    url.searchParams.append("resource", SERVICE_ID);
    url.searchParams.set("startTime", cursorStart);
    url.searchParams.set("endTime", endTime.toISOString());
    url.searchParams.set("direction", "forward");
    url.searchParams.set("limit", "100");

    const options = {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method: "GET",
        headers: {
            Authorization: `Bearer ${API_KEY}`,
            Accept: "application/json",
        },
    };

    const req = https.request(options, (res) => {
        let data = "";

        res.on("data", (chunk) => {
            data += chunk;
        });

        res.on("end", () => {
            if (res.statusCode === 429) {
                console.error("Rate limit reached. Retrying in 30 seconds.");
                pollInterval = BACKOFF_INTERVAL;
                scheduleNext();
                return;
            }

            if (res.statusCode !== 200) {
                console.error(`Render API error: ${res.statusCode}`);
                console.error(data);
                pollInterval = BACKOFF_INTERVAL;
                scheduleNext();
                return;
            }

            pollInterval = DEFAULT_INTERVAL;

            try {
                const json = JSON.parse(data);

                if (json.logs && json.logs.length > 0) {
                    json.logs.forEach((entry) => {
                        const message = stripAnsi(entry.message);

                        if (message) {
                            console.log(message);
                        }
                    });
                }

                cursorStart = json.nextStartTime || endTime.toISOString();

            } catch (err) {
                console.error("Log parsing error:", err.message);
            }

            scheduleNext();
        });
    });

    req.setTimeout(REQUEST_TIMEOUT, () => {
        req.destroy(new Error("Render API request timed out"));
    });

    req.on("error", (err) => {
        console.error("Render connection error:", err.message);
        pollInterval = BACKOFF_INTERVAL;
        scheduleNext();
    });

    req.end();
}

console.log("========================================");
console.log(" ICCC Analysis Portal - Production Live Logs");
console.log("========================================");
console.log(`Service ID: ${SERVICE_ID}`);
console.log("Polling interval: 3 seconds");
console.log("Press Ctrl+C to stop.\n");

fetchLogs();
