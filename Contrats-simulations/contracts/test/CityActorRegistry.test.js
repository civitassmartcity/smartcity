const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CityActorRegistry", function () {
  it("registers and reads an urban actor", async function () {
    const [admin, actor] = await ethers.getSigners();
    const Registry = await ethers.getContractFactory("CityActorRegistry");
    const registry = await Registry.deploy(admin.address);
    await registry.waitForDeployment();
    await registry.registerActor(actor.address, ethers.id("sensor-001"), 0, true);
    const record = await registry.actors(actor.address);
    expect(record.active).to.equal(true);
  });
});
