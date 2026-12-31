const fs = require("node:fs");
const path = require("node:path");
const { ethers, network } = require("hardhat");

async function main() {
  if (network.name !== "besu" || !process.env.BESU_DEPLOYER_PRIVATE_KEY) {
    throw new Error("Run on Besu with BESU_DEPLOYER_PRIVATE_KEY set locally.");
  }

  const deploymentPath = path.join(__dirname, "..", "deployments", "besu-1337.json");
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  const [administrator] = await ethers.getSigners();
  if (administrator.address.toLowerCase() !== deployment.administrator.toLowerCase()) {
    throw new Error("The configured deployer is not the current contract administrator.");
  }

  const token = await ethers.deployContract("CivitasToken", [
    administrator.address,
    ethers.parseEther("1000000"),
  ]);
  await token.waitForDeployment();
  await (await token.setRewardIssuer(administrator.address, true)).wait();

  deployment.contracts.civitasToken = await token.getAddress();
  fs.writeFileSync(deploymentPath, `${JSON.stringify(deployment, null, 2)}\n`);

  const envPath = path.join(__dirname, "..", "..", ".env");
  const env = fs.readFileSync(envPath, "utf8");
  const updated = /^CIVITAS_TOKEN_ADDRESS=.*$/m.test(env)
    ? env.replace(/^CIVITAS_TOKEN_ADDRESS=.*$/m, `CIVITAS_TOKEN_ADDRESS=${deployment.contracts.civitasToken}`)
    : `${env.trimEnd()}\nCIVITAS_TOKEN_ADDRESS=${deployment.contracts.civitasToken}\n`;
  fs.writeFileSync(envPath, updated);

  console.log(JSON.stringify({
    token: deployment.contracts.civitasToken,
    administrator: administrator.address,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
