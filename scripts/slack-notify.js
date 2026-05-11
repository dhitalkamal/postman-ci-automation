/**
 * Slack Notification Script for Postman CI Automation Action
 *
 * Sends a formatted Slack message with test results, Postman sync status,
 * and a link to the GitHub Actions run.
 *
 * Environment variables (set by action.yml):
 *   SLACK_WEBHOOK_URL   - Slack incoming webhook URL
 *   SLACK_CHANNEL       - Override channel (optional)
 *   SLACK_MENTION        - User/group to mention on failure
 *   TEST_STATUS          - "passed" or "failed"
 *   TOTAL_TESTS          - Total assertion count
 *   PASSED_TESTS         - Passed assertion count
 *   FAILED_TESTS         - Failed assertion count
 *   TOTAL_REQUESTS       - Total HTTP requests executed
 *   POSTMAN_SYNC_STATUS  - "synced", "skipped", or "failed"
 *
 * GitHub-provided (automatic):
 *   GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_REF_NAME,
 *   GITHUB_ACTOR, GITHUB_SHA, GITHUB_EVENT_NAME
 */

const https = require("https");
const url = require("url");

const {
  SLACK_WEBHOOK_URL,
  SLACK_CHANNEL,
  SLACK_MENTION,
  TEST_STATUS = "unknown",
  TOTAL_TESTS = "0",
  PASSED_TESTS = "0",
  FAILED_TESTS = "0",
  TOTAL_REQUESTS = "0",
  POSTMAN_SYNC_STATUS = "skipped",
  GITHUB_REPOSITORY = "unknown/repo",
  GITHUB_RUN_ID = "0",
  GITHUB_REF_NAME = "unknown",
  GITHUB_ACTOR = "unknown",
  GITHUB_SHA = "0000000",
  GITHUB_EVENT_NAME = "unknown",
} = process.env;

if (!SLACK_WEBHOOK_URL) {
  console.log("SLACK_WEBHOOK_URL not set — skipping notification.");
  process.exit(0);
}

// ── Build message ───────────────────────────────────────────
const passed = TEST_STATUS === "passed";
const runUrl = `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
const commitShort = GITHUB_SHA.substring(0, 7);
const timestamp = Math.floor(Date.now() / 1000);

const syncIcon = {
  synced: "✅ Synced to Postman",
  skipped: "⏭️ Sync skipped",
  failed: "❌ Sync failed",
};

const mentionText =
  !passed && SLACK_MENTION ? `\n\ncc ${SLACK_MENTION}` : "";

const payload = {
  username: "Postman CI Bot",
  icon_emoji: passed ? ":white_check_mark:" : ":x:",
  ...(SLACK_CHANNEL && { channel: SLACK_CHANNEL }),
  attachments: [
    {
      color: passed ? "#36a64f" : "#dc3545",
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: `${passed ? "✅" : "❌"} API Tests ${passed ? "Passed" : "Failed"}`,
            emoji: true,
          },
        },
        {
          type: "section",
          fields: [
            {
              type: "mrkdwn",
              text: `*Repository:*\n<https://github.com/${GITHUB_REPOSITORY}|${GITHUB_REPOSITORY}>`,
            },
            {
              type: "mrkdwn",
              text: `*Branch:*\n\`${GITHUB_REF_NAME}\``,
            },
            {
              type: "mrkdwn",
              text: `*Triggered by:*\n${GITHUB_ACTOR} (${GITHUB_EVENT_NAME})`,
            },
            {
              type: "mrkdwn",
              text: `*Commit:*\n\`${commitShort}\``,
            },
          ],
        },
        { type: "divider" },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: [
              "*Test Results:*",
              `   Requests: *${TOTAL_REQUESTS}*`,
              `   Assertions: *${PASSED_TESTS}/${TOTAL_TESTS}* passed, *${FAILED_TESTS}* failed`,
              "",
              `*Postman:* ${syncIcon[POSTMAN_SYNC_STATUS] || POSTMAN_SYNC_STATUS}`,
              mentionText,
            ].join("\n"),
          },
        },
        {
          type: "actions",
          elements: [
            {
              type: "button",
              text: { type: "plain_text", text: "View Run Details", emoji: true },
              url: runUrl,
              style: passed ? "primary" : "danger",
            },
          ],
        },
        {
          type: "context",
          elements: [
            {
              type: "mrkdwn",
              text: `Run #${GITHUB_RUN_ID} • <!date^${timestamp}^{date_short_pretty} at {time}|${new Date().toISOString()}>`,
            },
          ],
        },
      ],
    },
  ],
};

// ── Send webhook ────────────────────────────────────────────
const webhookUrl = new url.URL(SLACK_WEBHOOK_URL);
const postData = JSON.stringify(payload);

const options = {
  hostname: webhookUrl.hostname,
  port: 443,
  path: webhookUrl.pathname,
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(postData),
  },
};

const req = https.request(options, (res) => {
  let body = "";
  res.on("data", (chunk) => (body += chunk));
  res.on("end", () => {
    if (res.statusCode === 200) {
      console.log("✅ Slack notification sent successfully!");
    } else {
      console.error(`❌ Slack webhook failed (${res.statusCode}): ${body}`);
      process.exit(1);
    }
  });
});

req.on("error", (err) => {
  console.error("❌ Failed to send Slack notification:", err.message);
  process.exit(1);
});

req.write(postData);
req.end();
