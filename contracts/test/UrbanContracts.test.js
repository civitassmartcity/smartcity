const { expect } = require("chai");
const { ethers, network } = require("hardhat");

describe("Civitas contracts", function () {
  let admin, actor, citizen, registry, token, asset, log, governance;

  beforeEach(async function () {
    [admin, actor, citizen] = await ethers.getSigners();
    registry = await (await ethers.getContractFactory("CityActorRegistry")).deploy(admin.address);
    token = await (await ethers.getContractFactory("CivitasToken")).deploy(admin.address, ethers.parseEther("100"));
    asset = await (await ethers.getContractFactory("UrbanAsset")).deploy(admin.address);
    log = await (await ethers.getContractFactory("UrbanDecisionLog")).deploy(admin.address);
    governance = await (await ethers.getContractFactory("UrbanGovernance")).deploy(admin.address, 3);
  });

  it("registers a unique urban actor", async function () {
    const actorId = ethers.id("sensor-energy-001");
    await registry.registerActor(actor.address, actorId, 0, false);
    expect((await registry.actors(actor.address)).active).to.equal(true);
    await expect(registry.registerActor(citizen.address, actorId, 2, false)).to.be.reverted;
  });

  it("rewards a citizen once for accepted evidence", async function () {
    const evidence = ethers.id("reading-001");
    await token.setRewardIssuer(admin.address, true);
    await token.reward(citizen.address, ethers.parseEther("5"), evidence);
    expect(await token.balanceOf(citizen.address)).to.equal(ethers.parseEther("5"));
    await expect(token.reward(citizen.address, ethers.parseEther("5"), evidence)).to.be.reverted;
  });

  it("mints an asset and updates its digital twin", async function () {
    const state = ethers.id("ENE-004-state");
    await asset.mint(actor.address, "civitas://ENE-004", state);
    await asset.connect(actor).updateTwinState(1, ethers.id("ENE-004-next"), "civitas://ENE-004");
    expect(await asset.ownerOf(1)).to.equal(actor.address);
  });

  it("anchors one urban decision", async function () {
    const decision = ethers.id("event-001");
    await log.recordDecision(decision, ethers.id("energie"), ethers.id("bft"), actor.address, 1);
    expect((await log.decisions(decision)).actor).to.equal(actor.address);
    await expect(log.recordDecision(decision, ethers.id("energie"), ethers.id("bft"), actor.address, 1)).to.be.reverted;
  });

  it("finalizes a weighted governance vote", async function () {
    await governance.setVoterWeight(citizen.address, 3);
    await governance.createProposal(ethers.id("policy-001"), 60);
    await governance.connect(citizen).vote(1, true);
    await network.provider.send("evm_increaseTime", [61]);
    await network.provider.send("evm_mine");
    await governance.finalize(1);
    expect((await governance.proposals(1)).approved).to.equal(true);
  });
});
