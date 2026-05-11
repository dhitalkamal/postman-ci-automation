# Postman CI Automation

[![GitHub Marketplace](https://img.shields.io/badge/Marketplace-Postman%20CI%20Automation-blue?logo=github)](https://github.com/marketplace/actions/postman-ci-automation)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A GitHub Action that runs your Postman collections in CI/CD using Newman, generates HTML reports, auto-syncs collections to Postman, and sends Slack notifications.

**One line in your workflow. Full API testing pipeline.**

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  with:
    collection: tests/my-api.postman_collection.json
```

---

## Features

- **Run Postman collections in CI** — Powered by Newman, triggered on push/PR/schedule
- **HTML test reports** — Beautiful reports uploaded as GitHub Actions artifacts
- **Auto-sync to Postman** — Push collection changes to your Postman workspace automatically
- **Slack notifications** — Get notified on pass/fail with test stats and run links
- **Multi-environment** — Switch between dev/staging/production configs
- **Structured outputs** — Use test results in downstream workflow steps
- **REST & GraphQL** — Sample collections included for both

---

## Quick Start

### 1. Export your Postman collection

In Postman: right-click collection → Export → Collection v2.1 → save to your repo.

### 2. Add the workflow

Create `.github/workflows/api-tests.yml`:

```yaml
name: API Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  api-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Run API tests
        uses: dhitalkamal/postman-ci-automation@v1
        with:
          collection: path/to/your-collection.postman_collection.json
          environment: path/to/your-environment.postman_environment.json
```

### 3. Push and watch

Your API tests now run on every push and PR.

---

## Inputs

| Input | Required | Default | Description |
|-------|----------|---------|-------------|
| `collection` | **Yes** | — | Path to Postman collection JSON |
| `environment` | No | `""` | Path to environment JSON |
| `globals` | No | `""` | Path to globals JSON |
| `iteration-data` | No | `""` | Path to CSV/JSON data file |
| `iteration-count` | No | `"1"` | Number of iterations |
| `delay-request` | No | `"0"` | Delay between requests (ms) |
| `timeout-request` | No | `"10000"` | Request timeout (ms) |
| `bail` | No | `"false"` | Stop on first failure |
| `reporters` | No | `"cli,htmlextra"` | Newman reporters |
| `report-title` | No | `"API Test Report"` | HTML report title |
| `report-export-path` | No | `"newman-reports/report.html"` | Report output path |
| `postman-sync` | No | `"false"` | Auto-sync collection to Postman |
| `postman-api-key` | No | `""` | Postman API key (use secrets) |
| `postman-workspace-id` | No | `""` | Target Postman workspace ID |
| `slack-webhook-url` | No | `""` | Slack webhook URL (use secrets) |
| `slack-channel` | No | `""` | Override Slack channel |
| `slack-mention` | No | `""` | Mention on failure (`@here`, `<@USER>`) |

## Outputs

| Output | Description |
|--------|-------------|
| `status` | `"passed"` or `"failed"` |
| `total-tests` | Total assertions run |
| `passed-tests` | Passed assertions |
| `failed-tests` | Failed assertions |
| `total-requests` | Total HTTP requests |
| `report-path` | Path to HTML report |
| `postman-sync-status` | `"synced"`, `"skipped"`, or `"failed"` |

---

## Usage Examples

### Basic — run tests on push

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  with:
    collection: tests/api.postman_collection.json
```

### With environment and reports

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  id: api-tests
  with:
    collection: tests/api.postman_collection.json
    environment: tests/staging.postman_environment.json
    report-title: "Staging API Report"
    report-export-path: reports/staging.html

- uses: actions/upload-artifact@v4
  if: always()
  with:
    name: test-report
    path: reports/
```

### Auto-sync to Postman

Every time you push collection changes, they automatically appear in your Postman workspace:

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  with:
    collection: tests/api.postman_collection.json
    postman-sync: "true"
    postman-api-key: ${{ secrets.POSTMAN_API_KEY }}
    postman-workspace-id: ${{ secrets.POSTMAN_WORKSPACE_ID }}
```

### With Slack notifications

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  with:
    collection: tests/api.postman_collection.json
    slack-webhook-url: ${{ secrets.SLACK_WEBHOOK_URL }}
    slack-mention: "@here"
```

### Multi-collection matrix

```yaml
jobs:
  api-tests:
    strategy:
      fail-fast: false
      matrix:
        include:
          - name: Users API
            collection: tests/users.postman_collection.json
          - name: Orders API
            collection: tests/orders.postman_collection.json
    steps:
      - uses: actions/checkout@v4
      - uses: dhitalkamal/postman-ci-automation@v1
        with:
          collection: ${{ matrix.collection }}
          report-title: "${{ matrix.name }}"
```

### Use outputs in downstream steps

```yaml
- uses: dhitalkamal/postman-ci-automation@v1
  id: tests
  with:
    collection: tests/api.postman_collection.json

- name: Check results
  if: always()
  run: |
    echo "Status: ${{ steps.tests.outputs.status }}"
    echo "Passed: ${{ steps.tests.outputs.passed-tests }}/${{ steps.tests.outputs.total-tests }}"
    if [ "${{ steps.tests.outputs.status }}" == "failed" ]; then
      echo "::error::API tests failed!"
      exit 1
    fi
```

---

## Setup Guides

### Postman API Key

1. Go to [Postman Settings → API Keys](https://postman.co/settings/me/api-keys)
2. Generate a new key
3. Add as `POSTMAN_API_KEY` in GitHub repo → Settings → Secrets

### Postman Workspace ID

1. Open your workspace in Postman
2. The ID is in the URL: `https://app.getpostman.com/workspaces/YOUR_WORKSPACE_ID`
3. Add as `POSTMAN_WORKSPACE_ID` in GitHub Secrets

### Slack Webhook

1. Go to [Slack API → Create App](https://api.slack.com/apps) → From Scratch
2. Enable Incoming Webhooks → Add New Webhook to Workspace
3. Copy the URL → add as `SLACK_WEBHOOK_URL` in GitHub Secrets

---

## Sample Collections

This repo includes sample collections you can use as templates:

```
collections/
├── rest/
│   ├── crud-operations.postman_collection.json    # Full CRUD test suite
│   └── authentication.postman_collection.json     # Auth flow tests
└── graphql/
    └── graphql-operations.postman_collection.json  # GraphQL query/mutation tests
```

See the [examples/](examples/) folder for ready-to-copy workflow files.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## License

MIT — see [LICENSE](LICENSE).
