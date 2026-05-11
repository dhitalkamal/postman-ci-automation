/**
 * Postman Collection Sync Script
 *
 * Automatically syncs a local Postman collection to a Postman workspace
 * via the Postman API. Creates a new collection or updates an existing one.
 *
 * Environment variables:
 *   POSTMAN_API_KEY       - Postman API key (from https://postman.co/settings/me/api-keys)
 *   POSTMAN_WORKSPACE_ID  - Target workspace ID
 *   INPUT_COLLECTION      - Path to the local collection JSON file
 *   GITHUB_OUTPUT         - GitHub Actions output file
 */

const https = require("https");
const fs = require("fs");
const path = require("path");

const {
  POSTMAN_API_KEY,
  POSTMAN_WORKSPACE_ID,
  INPUT_COLLECTION,
  GITHUB_OUTPUT,
} = process.env;

// ── Validation ──────────────────────────────────────────────
if (!POSTMAN_API_KEY) {
  console.log("⏭️  POSTMAN_API_KEY not set — skipping sync.");
  writeOutput("sync_status", "skipped");
  process.exit(0);
}

if (!INPUT_COLLECTION) {
  console.error("❌ INPUT_COLLECTION not set.");
  writeOutput("sync_status", "failed");
  process.exit(1);
}

// ── Load collection ─────────────────────────────────────────
let collection;
try {
  const raw = fs.readFileSync(INPUT_COLLECTION, "utf8");
  collection = JSON.parse(raw);
} catch (err) {
  console.error(`❌ Failed to read collection file: ${err.message}`);
  writeOutput("sync_status", "failed");
  process.exit(1);
}

const collectionName = collection.info?.name || path.basename(INPUT_COLLECTION, ".json");
console.log(`📦 Syncing collection: "${collectionName}"`);

// ── Postman API helpers ─────────────────────────────────────
function postmanRequest(method, endpoint, body) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const options = {
      hostname: "api.getpostman.com",
      port: 443,
      path: endpoint,
      method: method,
      headers: {
        "X-Api-Key": POSTMAN_API_KEY,
        "Content-Type": "application/json",
        ...(postData && { "Content-Length": Buffer.byteLength(postData) }),
      },
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          resolve({ statusCode: res.statusCode, data: json });
        } catch {
          resolve({ statusCode: res.statusCode, data: data });
        }
      });
    });

    req.on("error", reject);
    if (postData) req.write(postData);
    req.end();
  });
}

function writeOutput(key, value) {
  if (GITHUB_OUTPUT) {
    fs.appendFileSync(GITHUB_OUTPUT, `${key}=${value}\n`);
  }
}

// ── Find existing collection by name ────────────────────────
async function findExistingCollection() {
  let endpoint = "/collections";
  if (POSTMAN_WORKSPACE_ID) {
    endpoint += `?workspace=${POSTMAN_WORKSPACE_ID}`;
  }

  const res = await postmanRequest("GET", endpoint);
  if (res.statusCode !== 200) {
    console.error(`❌ Failed to list collections: ${JSON.stringify(res.data)}`);
    return null;
  }

  const existing = res.data.collections?.find(
    (c) => c.name === collectionName
  );
  return existing?.uid || null;
}

// ── Create new collection ───────────────────────────────────
async function createCollection() {
  const body = { collection };
  if (POSTMAN_WORKSPACE_ID) {
    body.workspace = POSTMAN_WORKSPACE_ID;
  }

  const res = await postmanRequest("POST", "/collections", body);
  if (res.statusCode === 200 || res.statusCode === 201) {
    const uid = res.data.collection?.uid || res.data.collection?.id;
    console.log(`✅ Collection created in Postman (UID: ${uid})`);
    return true;
  } else {
    console.error(`❌ Failed to create collection: ${JSON.stringify(res.data)}`);
    return false;
  }
}

// ── Update existing collection ──────────────────────────────
async function updateCollection(uid) {
  const res = await postmanRequest("PUT", `/collections/${uid}`, { collection });
  if (res.statusCode === 200) {
    console.log(`✅ Collection updated in Postman (UID: ${uid})`);
    return true;
  } else {
    console.error(`❌ Failed to update collection: ${JSON.stringify(res.data)}`);
    return false;
  }
}

// ── Main ────────────────────────────────────────────────────
async function main() {
  try {
    console.log("🔍 Checking for existing collection in Postman...");
    const existingUid = await findExistingCollection();

    let success;
    if (existingUid) {
      console.log(`📝 Found existing collection (${existingUid}) — updating...`);
      success = await updateCollection(existingUid);
    } else {
      console.log("🆕 No existing collection found — creating new...");
      success = await createCollection();
    }

    if (success) {
      writeOutput("sync_status", "synced");
      console.log("✅ Postman sync complete!");
    } else {
      writeOutput("sync_status", "failed");
      process.exit(1);
    }
  } catch (err) {
    console.error(`❌ Postman sync error: ${err.message}`);
    writeOutput("sync_status", "failed");
    process.exit(1);
  }
}

main();
