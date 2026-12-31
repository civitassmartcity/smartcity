// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice ERC-20 de participation avec émission plafonnée et preuves de récompense.
contract CivitasToken is ERC20, Ownable {
  uint256 public immutable maxSupply;
  mapping(address => bool) public rewardIssuer;
  mapping(bytes32 => bool) public rewardedEvidence;

  event RewardIssuerUpdated(address indexed issuer, bool active);
  event ContributionRewarded(address indexed citizen, uint256 amount, bytes32 evidence);

  constructor(
    address administrator,
    uint256 cap
  ) ERC20("Civitas Citizen", "CIV") Ownable(administrator) {
    require(cap > 0, "zero cap");
    maxSupply = cap;
  }

  function setRewardIssuer(address issuer, bool active) external onlyOwner {
    require(issuer != address(0), "zero issuer");
    rewardIssuer[issuer] = active;
    emit RewardIssuerUpdated(issuer, active);
  }

  function reward(address citizen, uint256 amount, bytes32 evidence) external {
    require(rewardIssuer[msg.sender], "issuer only");
    require(citizen != address(0) && evidence != bytes32(0), "invalid reward");
    require(!rewardedEvidence[evidence], "evidence rewarded");
    require(totalSupply() + amount <= maxSupply, "cap exceeded");
    rewardedEvidence[evidence] = true;
    _mint(citizen, amount);
    emit ContributionRewarded(citizen, amount, evidence);
  }
}
