// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

contract UrbanDecisionLog is Ownable {
  event DecisionAnchored(bytes32 indexed id, string actor, bytes32 payloadHash);

  constructor(address administrator) Ownable(administrator) {}

  function anchor(string calldata actor, bytes32 payloadHash) external onlyOwner returns (bytes32 id) {
    id = keccak256(abi.encode(actor, payloadHash, block.timestamp));
    emit DecisionAnchored(id, actor, payloadHash);
  }
}
