const crypto = require("crypto")
const fs = require("fs")
const path = require("path")

const root = path.resolve(__dirname, "..")
const inlinedFolders = ["drizzle", "locales", "src/ui/fragments/Icon/icons"]

function listFiles(folder) {
  return fs
    .readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort()
}

/** Hashes the files that Babel copies into the code, which caches would not track. */
function hashInlinedFiles() {
  const hash = crypto.createHash("sha256")
  for (const folder of inlinedFolders) {
    for (const file of listFiles(path.join(root, folder))) {
      hash.update(file).update(fs.readFileSync(file))
    }
  }
  return hash.digest("hex")
}

module.exports = { hashInlinedFiles }
