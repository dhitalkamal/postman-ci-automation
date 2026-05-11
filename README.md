# Postman CI Automation

Automate your API testing with GitHub Actions and Newman. Run Postman collections on every push, pull request, or on a schedule — with HTML reports and Slack notifications built in.

Supports both **REST** and **GraphQL** APIs out of the box.

---

## Features

- **Automated CI/CD testing** — runs on push, PR, schedule, or manual trigger
- **REST & GraphQL** sample collections with real-world test patterns
- **Multi-environment support** — dev, staging, production configs included
- **HTML test reports** — beautiful reports uploaded as GitHub Actions artifacts
- **Slack notifications** — get notified on pass/fail with full context
- **Zero cost** — uses only free, open-source tools

---

## Quick Start

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/postman-ci-automation.git
cd postman-ci-automation
```

### 2. Add your Postman collections

Replace the sample collections in `collections/` with your own exported Postman collections, or modify the existing ones to match your API.

### 3. Configure environments

Edit the files in `environments/` with your actual API URLs and credentials:

```
environments/
├── dev.postman_environment.json        # Local development
├── staging.postman_environment.json    # Staging server
└── production.postman_environment.json # Production (use with caution)
```

> **Important:** Never commit real secrets. Use GitHub Secrets for tokens and passwords (see below).

### 4. Set up GitHub Secrets

Go to your repo → Settings → Secrets and variables → Actions, and add:

| Secret | Description |
|--------|-------------|
| `SLACK_WEBHOOK_URL` | Slack incoming webhook URL (optional) |

For environment-specific secrets, update the workflow to use `${{ secrets.YOUR_SECRET }}` instead of hardcoded values.

### 5. Push and watch it run

```bash
git add .
git commit -m "Set up API test automation"
git push origin main
```

Your tests will run automatically. Check the **Actions** tab in GitHub.

---

## Project Structure

```
postman-ci-automation/
├── .github/
│   └── workflows/
│       └── api-tests.yml              # Main CI/CD workflow
├── collections/
│   ├── rest/
│   │   ├── crud-operations.postman_collection.json
│   │   └── authentication.postman_collection.json
│   └── graphql/
│       └── graphql-operations.postman_collection.json
├── environments/
│   ├── dev.postman_environment.json
│   ├── staging.postman_environment.json
│   └── production.postman_environment.json
├── scripts/
│   └── slack-notify.js                # Slack webhook notification script
├── .gitignore
├── package.json
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## How It Works

1. **Trigger** — A push, PR, schedule, or manual dispatch triggers the workflow
2. **Environment Selection** — The workflow picks the right environment (dev for branches, staging for main)
3. **Newman Runs** — Each collection runs via Newman with the selected environment
4. **Reports Generated** — HTML reports are created and uploaded as artifacts
5. **Slack Notified** — Results are posted to your Slack channel

---

## Adding Your Own Collections

### Export from Postman

1. Open Postman
2. Right-click your collection → **Export**
3. Choose **Collection v2.1** format
4. Save to `collections/rest/` or `collections/graphql/`

### Update the workflow

Edit `.github/workflows/api-tests.yml` and add your collection to the matrix:

```yaml
strategy:
  matrix:
    collection:
      - collections/rest/your-new-collection.postman_collection.json
```

---

## Running Tests Locally

Install Newman globally:

```bash
npm install -g newman newman-reporter-htmlextra
```

Run a collection:

```bash
newman run collections/rest/crud-operations.postman_collection.json \
  --environment environments/dev.postman_environment.json \
  --reporters cli,htmlextra \
  --reporter-htmlextra-export reports/local-report.html
```

---

## Slack Setup

1. Go to [Slack API](https://api.slack.com/apps) → Create New App → From Scratch
2. Enable **Incoming Webhooks** → Add New Webhook to Workspace
3. Copy the webhook URL
4. Add it as `SLACK_WEBHOOK_URL` in GitHub Secrets

---

## Manual Trigger

You can run tests manually from the Actions tab:

1. Go to **Actions** → **API Test Automation**
2. Click **Run workflow**
3. Select the environment (dev / staging / production)
4. Click **Run**

---

## Writing Effective Tests

Tips for tests that actually catch bugs:

- **Validate response structure**, not just status codes
- **Check data types** — ensure numbers are numbers, arrays are arrays
- **Test error cases** — missing fields, invalid IDs, expired tokens
- **Assert response times** — catch performance regressions early
- **Chain requests** — create → read → update → delete flows
- **Use variables** — store IDs from create requests for subsequent tests

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

---

## License

MIT License — see [LICENSE](LICENSE) for details.
