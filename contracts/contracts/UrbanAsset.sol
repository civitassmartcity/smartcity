// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @notice NFT infrastructure avec état vérifiable du jumeau numérique.
contract UrbanAsset is ERC721, Ownable {
  uint256 public nextTokenId = 1;
  mapping(uint256 => string) public assetReference;
  mapping(uint256 => bytes32) public twinState;

  event TwinStateUpdated(
    uint256 indexed tokenId,
    bytes32 stateHash,
    string referenceURI
  );

  constructor(
    address administrator
  ) ERC721("Civitas Urban Assets", "CUA") Ownable(administrator) {}

  function mint(
    address operator,
    string calldata referenceURI,
    bytes32 initialState
  ) external onlyOwner returns (uint256 tokenId) {
    require(operator != address(0), "zero recipient");
    require(initialState != bytes32(0), "missing state");
    tokenId = nextTokenId++;
    assetReference[tokenId] = referenceURI;
    twinState[tokenId] = initialState;
    _safeMint(operator, tokenId);
    emit TwinStateUpdated(tokenId, initialState, referenceURI);
  }

  function updateTwinState(
    uint256 tokenId,
    bytes32 stateHash,
    string calldata referenceURI
  ) external {
    address assetOwner = ownerOf(tokenId);
    require(
      msg.sender == owner() ||
        msg.sender == assetOwner ||
        getApproved(tokenId) == msg.sender ||
        isApprovedForAll(assetOwner, msg.sender),
      "not authorized"
    );
    require(stateHash != bytes32(0), "empty state");
    twinState[tokenId] = stateHash;
    assetReference[tokenId] = referenceURI;
    emit TwinStateUpdated(tokenId, stateHash, referenceURI);
  }
}
