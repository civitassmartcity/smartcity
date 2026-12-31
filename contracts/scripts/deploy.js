const { ethers, network } = require("hardhat");
const fs = require("node:fs");
const path = require("node:path");

async function deploy(name, args) {
  const contract = await ethers.deployContract(name, args);
  await contract.waitForDeployment();
  return contract.getAddress();
}

async function main() {
  if (network.name === "besu" && !process.env.BESU_DEPLOYER_PRIVATE_KEY) {
    throw new Error("Set BESU_DEPLOYER_PRIVATE_KEY to a funded local Besu account.");
  }

  const [administrator] = await ethers.getSigners();
  const admin = administrator.address;
  const urbanAsset = await deploy("UrbanAsset", [admin]);
  const civitasToken = await deploy("CivitasToken", [admin, ethers.parseEther("1000000")]);
  const governance = await deploy("UrbanGovernance", [admin, 5]);
  const decisionLog = await deploy("UrbanDecisionLog", [admin]);
  const actorRegistry = await deploy("CityActorRegistry", [admin]);
  const assetContract = await ethers.getContractAt("UrbanAsset", urbanAsset);
  const seedAssets = [
    ["CIV-001", "Rabat municipal office"],
    ["SEC-003", "Ibn Sina hospital"],
    ["EDU-004", "Moulay Youssef school"],
    ["MOB-008", "Agdal mobility hub"],
    ["MOB-009", "Rabat Ville station"],
    ["ENE-014", "Hay Riad solar plant"],
    ["ENE-022", "Urban battery"],
    ["ENV-006", "Waste treatment centre"],
    ["ENV-011", "Municipal greenhouse"],
    ["SEC-012", "Central safety station"],
    ["CIV-034", "Covered market"],
    ["MOB-019", "River station"],
  ];
  for (const [assetId, name] of seedAssets) {
    const stateHash = ethers.keccak256(ethers.toUtf8Bytes(JSON.stringify({ assetId, name, status: "active" })));
    await (await assetContract.mint(admin, `civitas://assets/${assetId}`, stateHash)).wait();
  }
  const governanceContract = await ethers.getContractAt("UrbanGovernance", governance);
  await (await governanceContract.setVoterWeight(admin, 5)).wait();
  const token = await ethers.getContractAt("CivitasToken", civitasToken);
  await (await token.setRewardIssuer(admin, true)).wait();

  const deployment = {
    network: network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    administrator: admin,
    contracts: { urbanAsset, civitasToken, governance, decisionLog, actorRegistry },
  };
  const outputDirectory = path.join(__dirname, "..", "deployments");
  fs.mkdirSync(outputDirectory, { recursive: true });
  fs.writeFileSync(
    path.join(outputDirectory, `besu-${deployment.chainId}.json`),
    `${JSON.stringify(deployment, null, 2)}\n`,
  );
  console.log(JSON.stringify(deployment, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
