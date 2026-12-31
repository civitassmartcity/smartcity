const { ethers } = require("hardhat");

async function main() {
  const registryAddress = process.env.ACTOR_REGISTRY_ADDRESS;
  const account = process.env.ACTOR_WALLET_ADDRESS;
  const actorId = process.env.ACTOR_ID;
  const roleName = process.env.ACTOR_ROLE;
  const certified = process.env.ACTOR_CERTIFIED === "true";
  const voteWeight = Number(process.env.ACTOR_VOTE_WEIGHT || 0);
  const roles = { sensor: 0, operator: 1, citizen: 2 };
  if (!registryAddress || !account || !actorId || !(roleName in roles)) {
    throw new Error("Set ACTOR_REGISTRY_ADDRESS, ACTOR_WALLET_ADDRESS, ACTOR_ID, and ACTOR_ROLE.");
  }

  const registry = await ethers.getContractAt("CityActorRegistry", registryAddress);
  const idHash = ethers.keccak256(ethers.toUtf8Bytes(actorId));
  const transaction = await registry.registerActor(account, idHash, roles[roleName], certified);
  await transaction.wait();
  if (process.env.GOVERNANCE_ADDRESS && voteWeight > 0) {
    const governance = await ethers.getContractAt("UrbanGovernance", process.env.GOVERNANCE_ADDRESS);
    await (await governance.setVoterWeight(account, voteWeight)).wait();
  }
  console.log(JSON.stringify({ account, actorId, role: roleName, certified, txHash: transaction.hash }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
