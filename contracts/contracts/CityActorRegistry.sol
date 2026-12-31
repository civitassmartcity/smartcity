// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice City-administered allowlist that prevents arbitrary event identities.
contract CityActorRegistry is Ownable {
  struct Actor {
    bytes32 idHash;
    uint8 role;
    bool certified;
    bool active;
  }

  mapping(address => Actor) public actors;
  mapping(bytes32 => bool) public usedActorId;

  event ActorRegistered(address indexed account, bytes32 indexed idHash, uint8 role, bool certified);
  event ActorStatusChanged(address indexed account, bool active);

  constructor(address administrator) Ownable(administrator) {}

  function registerActor(address account, bytes32 idHash, uint8 role, bool certified) external onlyOwner {
    require(account != address(0) && idHash != bytes32(0), "invalid actor");
    require(role <= 2 && !usedActorId[idHash], "invalid or duplicate identity");
    require(actors[account].idHash == bytes32(0), "account registered");
    usedActorId[idHash] = true;
    actors[account] = Actor(idHash, role, certified, true);
    emit ActorRegistered(account, idHash, role, certified);
  }

  function setActive(address account, bool active) external onlyOwner {
    require(actors[account].idHash != bytes32(0), "unknown actor");
    actors[account].active = active;
    emit ActorStatusChanged(account, active);
  }
}

