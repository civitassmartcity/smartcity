// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract CivitasToken is ERC20, Ownable {
  constructor(address administrator) ERC20("Civitas Citizen", "CIV") Ownable(administrator) {}

  function reward(address citizen, uint256 amount) external onlyOwner {
    _mint(citizen, amount);
  }
}
