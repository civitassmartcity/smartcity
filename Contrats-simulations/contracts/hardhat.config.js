require("@nomicfoundation/hardhat-toolbox");
const fs = require("node:fs");
const path = require("node:path");

// Read the existing project environment without copying secrets into this folder.
const sharedEnv = path.resolve(__dirname, "..", "..", ".env");
if (fs.existsSync(sharedEnv)) {
  for (const line of fs.readFileSync(sharedEnv, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
}

const deployerKey = process.env.BESU_DEPLOYER_PRIVATE_KEY || process.env.BESU_SIGNER_PRIVATE_KEY;

module.exports = {
  solidity: "0.8.24",
  paths: { sources: "./contracts", tests: "./test", cache: "./cache", artifacts: "./artifacts" },
  networks: {
    besu: {
      url: process.env.BESU_RPC_URL || "http://127.0.0.1:8545",
      chainId: 1337,
      ...(deployerKey ? { accounts: [deployerKey] } : {}),
    },
  },
};
