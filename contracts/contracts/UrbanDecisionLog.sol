// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Immutable audit anchors for off-chain sensor decisions.
contract UrbanDecisionLog is Ownable {
  struct Decision {
    bytes32 domain;
    bytes32 policy;
    address actor;
    uint64 recordedAt;
    uint8 criticality;
  }

  mapping(address => bool) public writer;
  mapping(bytes32 => Decision) public decisions;

  event WriterUpdated(address indexed account, bool active);
  event DecisionRecorded(
    bytes32 indexed eventHash,
    bytes32 indexed domain,
    bytes32 policy,
    address actor,
    uint8 criticality
  );

  constructor(address administrator) Ownable(administrator) {
    writer[administrator] = true;
  }

  function setWriter(address account, bool active) external onlyOwner {
    require(account != address(0), "zero writer");
    writer[account] = active;
    emit WriterUpdated(account, active);
  }

  function recordDecision(
    bytes32 eventHash,
    bytes32 domain,
    bytes32 policy,
    address actor,
    uint8 criticality
  ) external {
    require(writer[msg.sender], "writer only");
    require(eventHash != bytes32(0) && actor != address(0), "invalid decision");
    require(decisions[eventHash].recordedAt == 0, "decision exists");
    decisions[eventHash] = Decision(domain, policy, actor, uint64(block.timestamp), criticality);
    emit DecisionRecorded(eventHash, domain, policy, actor, criticality);
  }
}
