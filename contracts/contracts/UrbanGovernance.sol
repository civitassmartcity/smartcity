// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Transparent proposals with reputation-weighted votes and quorum.
contract UrbanGovernance is Ownable {
  struct Proposal {
    bytes32 decisionHash;
    uint64 deadline;
    uint32 yesWeight;
    uint32 noWeight;
    bool finalized;
    bool approved;
  }

  uint32 public quorumWeight;
  uint256 public proposalCount;
  mapping(address => uint32) public voterWeight;
  mapping(uint256 => Proposal) public proposals;
  mapping(uint256 => mapping(address => bool)) public hasVoted;

  event VoterWeightUpdated(address indexed voter, uint32 weight);
  event ProposalCreated(uint256 indexed id, bytes32 decisionHash, uint64 deadline);
  event VoteCast(uint256 indexed id, address indexed voter, bool support, uint32 weight);
  event ProposalFinalized(uint256 indexed id, bool approved, uint32 yesWeight, uint32 noWeight);

  constructor(address administrator, uint32 quorum) Ownable(administrator) {
    require(quorum > 0, "zero quorum");
    quorumWeight = quorum;
  }

  function setVoterWeight(address voter, uint32 weight) external onlyOwner {
    require(voter != address(0), "zero voter");
    voterWeight[voter] = weight;
    emit VoterWeightUpdated(voter, weight);
  }

  function setQuorum(uint32 quorum) external onlyOwner {
    require(quorum > 0, "zero quorum");
    quorumWeight = quorum;
  }

  function createProposal(bytes32 decisionHash, uint64 durationSeconds) external onlyOwner returns (uint256 id) {
    require(decisionHash != bytes32(0) && durationSeconds > 0, "invalid proposal");
    id = ++proposalCount;
    uint64 deadline = uint64(block.timestamp) + durationSeconds;
    proposals[id] = Proposal(decisionHash, deadline, 0, 0, false, false);
    emit ProposalCreated(id, decisionHash, deadline);
  }

  function vote(uint256 id, bool support) external {
    Proposal storage proposal = proposals[id];
    uint32 weight = voterWeight[msg.sender];
    require(proposal.deadline != 0 && block.timestamp <= proposal.deadline, "proposal closed");
    require(!proposal.finalized && !hasVoted[id][msg.sender], "already voted");
    require(weight > 0, "not eligible");
    hasVoted[id][msg.sender] = true;
    if (support) proposal.yesWeight += weight;
    else proposal.noWeight += weight;
    emit VoteCast(id, msg.sender, support, weight);
  }

  function finalize(uint256 id) external {
    Proposal storage proposal = proposals[id];
    require(proposal.deadline != 0 && block.timestamp > proposal.deadline, "voting open");
    require(!proposal.finalized, "already finalized");
    proposal.finalized = true;
    proposal.approved = proposal.yesWeight >= quorumWeight && proposal.yesWeight > proposal.noWeight;
    emit ProposalFinalized(id, proposal.approved, proposal.yesWeight, proposal.noWeight);
  }
}
