/**
 * Slack Notification Script for API Test Results
 *
 * Sends a formatted Slack message via webhook with test results.
 * Used by the GitHub Actions workflow after tests complete.
 *
 * Required environment variables:
 *   SLACK_WEBHOOK_URL  - Your Slack incoming webhook URL
 *   TEST_RESULT        - Overall result: "success" or "failure"
 *   TEST_EMOJI         - Emoji for the result
 *   TEST_COLOR         - Hex color for the Slack attachment
 *   REST_RESULT        - Result of REST API tests
 *   GRAPHQL_RESULT     - Result of GraphQL API tests
 *
 * GitHub-provided env vars (automatic):
 *   GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_REF_NAME,
 *   GITHUB_ACTOR, GITHUB_SHA, GITHUB_EVENT_NAME
 */

const https = require("https");
const url = require("url");

// ── Gather environment variables ──────────────────────────────
const {
  SLACK_WEBHOOK_URL,
  TEST_RESULT,
  TEST_EMOJI,
  TEST_COLOR,
  REST_RESULT,
  GRAPHQL_RESULT,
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

// ── Build the Slack message ───────────────────────────────────
const runUrl = `https://github.com/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
const commitShort = GITHUB_SHA.substring(0, 7);
const timestamp = Math.floor(Date.now() / 1000);

const statusIcon = (result) => (result === "success" ? "✅" : "❌");

const payload = {
  username: "API Test Bot",
  icon_emoji: TEST_RESULT === "success" ? ":white_check_mark:" : ":x:",
  attachments: [
    {
      color: TEST_COLOR,
      blocks: [
        {
          type: "header",
          text: {
            type: "plain_text",
            text: `${TEST_EMOJI} API Tests ${TEST_RESULT === "success" ? "Passed" : "Failed"}`,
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
        {
          type: "divider",
        },
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: [
              "*Test Suite Results:*",
              `${statusIcon(REST_RESULT)}  REST API Tests: *${REST_RESULT}*`,
              `${statusIcon(GRAPHQL_RESULT)}  GraphQL API Tests: *${GRAPHQL_RESULT}*`,
            ].join("\n"),
          },
        },
        {
          type: "actions",
          elements: [
            {
              type: "button",
              text: {
                type: "plain_text",
                text: "View Run Details",
                emoji: true,
              },
              url: runUrl,
              style: TEST_RESULT === "success" ? "primary" : "danger",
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

// ── Send the webhook ──────────────────────────────────────────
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
      console.log("Slack notification sent successfully!");
    } else {
      console.error(`Slack webhook failed (${res.statusCode}): ${body}`);
      process.exit(1);
    }
  });
});

req.on("error", (err) => {
  console.error("Failed to send Slack notification:", err.message);
  process.exit(1);
});

req.write(postData);
req.end();
