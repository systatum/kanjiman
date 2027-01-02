#!/usr/bin/env node

// Metro doesn't reliably bust its own transform cache when
// babel.config.js/metro.config.js/package.json change, which shows up as
// "Unable to resolve module" for anything added since Metro last started.
// Resetting the cache on every run would fix that but makes every single
// start slow, so this only clears it when those files actually changed.

const crypto = require("crypto")
const fs = require("fs")
const os = require("os")
const path = require("path")
const { execSync } = require("child_process")
const { hashInlinedFiles } = require("./inlined-files")

const root = path.resolve(__dirname, "..")
const trackedFiles = ["babel.config.js", "metro.config.js", "package.json"]
const hashFile = path.join(root, "node_modules", ".metro-config-hash")

function currentHash() {
  const hash = crypto.createHash("sha256")
  for (const file of trackedFiles) {
    hash.update(fs.readFileSync(path.join(root, file)))
  }
  hash.update(hashInlinedFiles())
  return hash.digest("hex")
}

const newHash = currentHash()
const previousHash = fs.existsSync(hashFile)
  ? fs.readFileSync(hashFile, "utf8")
  : null

if (newHash === previousHash) {
  process.exit(0)
}

console.log(
  "A config, translation, migration or icon changed, clearing the Metro cache...",
)

const tmpDir = process.env.TMPDIR || os.tmpdir()
for (const entry of fs.readdirSync(tmpDir)) {
  if (entry === "metro-cache" || entry.startsWith("metro-file-map-")) {
    fs.rmSync(path.join(tmpDir, entry), { recursive: true, force: true })
  }
}

try {
  execSync(`watchman watch-del "${root}"`, { stdio: "ignore" })
  execSync(`watchman watch-project "${root}"`, { stdio: "ignore" })
} catch {
  // watchman may not be installed, Metro still works without it.
}

fs.writeFileSync(hashFile, newHash)
