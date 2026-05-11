#!/bin/bash
# ─────────────────────────────────────────────────────────────
# Newman Test Runner
# Executes Postman collections with configurable options
# and outputs structured results for the GitHub Action
# ─────────────────────────────────────────────────────────────

set -o pipefail

# ── Build Newman command ─────────────────────────────────────
CMD="newman run \"${INPUT_COLLECTION}\""

# Environment file
if [ -n "$INPUT_ENVIRONMENT" ]; then
  CMD="$CMD --environment \"${INPUT_ENVIRONMENT}\""
fi

# Globals file
if [ -n "$INPUT_GLOBALS" ]; then
  CMD="$CMD --globals \"${INPUT_GLOBALS}\""
fi

# Iteration data
if [ -n "$INPUT_ITERATION_DATA" ]; then
  CMD="$CMD --iteration-data \"${INPUT_ITERATION_DATA}\""
fi

# Iteration count
if [ "$INPUT_ITERATION_COUNT" != "1" ]; then
  CMD="$CMD --iteration-count ${INPUT_ITERATION_COUNT}"
fi

# Request delay
if [ "$INPUT_DELAY_REQUEST" != "0" ]; then
  CMD="$CMD --delay-request ${INPUT_DELAY_REQUEST}"
fi

# Request timeout
CMD="$CMD --timeout-request ${INPUT_TIMEOUT_REQUEST}"

# Bail on failure
if [ "$INPUT_BAIL" == "true" ]; then
  CMD="$CMD --bail"
fi

# ── Configure reporters ──────────────────────────────────────
REPORTERS=$(echo "$INPUT_REPORTERS" | tr ',' ' ')
REPORTER_FLAGS=""

for reporter in $REPORTERS; do
  reporter=$(echo "$reporter" | xargs) # trim whitespace
  REPORTER_FLAGS="$REPORTER_FLAGS,$reporter"
done

# Remove leading comma
REPORTER_FLAGS="${REPORTER_FLAGS:1}"
CMD="$CMD --reporters ${REPORTER_FLAGS}"

# HTML report config
if echo "$INPUT_REPORTERS" | grep -q "htmlextra"; then
  REPORT_DIR=$(dirname "$INPUT_REPORT_EXPORT_PATH")
  mkdir -p "$REPORT_DIR"
  CMD="$CMD --reporter-htmlextra-export \"${INPUT_REPORT_EXPORT_PATH}\""
  CMD="$CMD --reporter-htmlextra-title \"${INPUT_REPORT_TITLE}\""
fi

# JSON reporter for parsing results
RESULTS_JSON="/tmp/newman-results.json"
CMD="$CMD --reporter-json-export \"${RESULTS_JSON}\""
# Ensure json reporter is included for parsing
if ! echo "$REPORTER_FLAGS" | grep -q "json"; then
  CMD="$CMD"
  # Add json to reporters
  CMD=$(echo "$CMD" | sed "s/--reporters ${REPORTER_FLAGS}/--reporters ${REPORTER_FLAGS},json/")
fi

# ── Run Newman ───────────────────────────────────────────────
echo "──────────────────────────────────────────"
echo "🚀 Running Postman Collection"
echo "   Collection: ${INPUT_COLLECTION}"
echo "   Environment: ${INPUT_ENVIRONMENT:-'none'}"
echo "   Reporters: ${REPORTER_FLAGS}"
echo "──────────────────────────────────────────"
echo ""
echo "Command: $CMD"
echo ""

eval $CMD
EXIT_CODE=$?

# ── Parse results ────────────────────────────────────────────
if [ -f "$RESULTS_JSON" ]; then
  TOTAL_TESTS=$(python3 -c "
import json
with open('$RESULTS_JSON') as f:
    data = json.load(f)
    stats = data.get('run', {}).get('stats', {}).get('assertions', {})
    print(stats.get('total', 0))
" 2>/dev/null || echo "0")

  FAILED_TESTS=$(python3 -c "
import json
with open('$RESULTS_JSON') as f:
    data = json.load(f)
    stats = data.get('run', {}).get('stats', {}).get('assertions', {})
    print(stats.get('failed', 0))
" 2>/dev/null || echo "0")

  TOTAL_REQUESTS=$(python3 -c "
import json
with open('$RESULTS_JSON') as f:
    data = json.load(f)
    stats = data.get('run', {}).get('stats', {}).get('requests', {})
    print(stats.get('total', 0))
" 2>/dev/null || echo "0")

  PASSED_TESTS=$((TOTAL_TESTS - FAILED_TESTS))
else
  TOTAL_TESTS=0
  PASSED_TESTS=0
  FAILED_TESTS=0
  TOTAL_REQUESTS=0
fi

# ── Set outputs ──────────────────────────────────────────────
if [ $EXIT_CODE -eq 0 ]; then
  STATUS="passed"
else
  STATUS="failed"
fi

echo "status=${STATUS}" >> $GITHUB_OUTPUT
echo "total_tests=${TOTAL_TESTS}" >> $GITHUB_OUTPUT
echo "passed_tests=${PASSED_TESTS}" >> $GITHUB_OUTPUT
echo "failed_tests=${FAILED_TESTS}" >> $GITHUB_OUTPUT
echo "total_requests=${TOTAL_REQUESTS}" >> $GITHUB_OUTPUT
echo "report_path=${INPUT_REPORT_EXPORT_PATH}" >> $GITHUB_OUTPUT

# ── Summary ──────────────────────────────────────────────────
echo ""
echo "──────────────────────────────────────────"
echo "📊 Results Summary"
echo "   Status:    ${STATUS}"
echo "   Tests:     ${PASSED_TESTS}/${TOTAL_TESTS} passed"
echo "   Failed:    ${FAILED_TESTS}"
echo "   Requests:  ${TOTAL_REQUESTS}"
if echo "$INPUT_REPORTERS" | grep -q "htmlextra"; then
  echo "   Report:    ${INPUT_REPORT_EXPORT_PATH}"
fi
echo "──────────────────────────────────────────"

# Exit with Newman's exit code
exit $EXIT_CODE
