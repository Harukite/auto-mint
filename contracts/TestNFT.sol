// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract TestNFT is ERC721, Ownable {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIds;
    
    uint256 public constant MAX_SUPPLY = 10000;
    uint256 public constant MINT_PRICE = 0.001 ether; // 很便宜的mint价格
    uint256 public constant MAX_PER_WALLET = 10;
    
    mapping(address => uint256) public mintedPerWallet;
    
    constructor() ERC721("Test NFT Collection", "TNFT") {}
    
    /**
     * 公开mint函数
     */
    function mint(address to, uint256 quantity) external payable {
        require(quantity > 0 && quantity <= 5, "Invalid quantity");
        require(_tokenIds.current() + quantity <= MAX_SUPPLY, "Exceeds max supply");
        require(mintedPerWallet[to] + quantity <= MAX_PER_WALLET, "Exceeds max per wallet");
        require(msg.value >= MINT_PRICE * quantity, "Insufficient payment");
        
        for (uint256 i = 0; i < quantity; i++) {
            _tokenIds.increment();
            uint256 newTokenId = _tokenIds.current();
            _safeMint(to, newTokenId);
        }
        
        mintedPerWallet[to] += quantity;
    }
    
    /**
     * 免费mint函数（仅供测试）
     */
    function freeMint(address to) external {
        require(_tokenIds.current() < MAX_SUPPLY, "Exceeds max supply");
        require(mintedPerWallet[to] < MAX_PER_WALLET, "Exceeds max per wallet");
        
        _tokenIds.increment();
        uint256 newTokenId = _tokenIds.current();
        _safeMint(to, newTokenId);
        
        mintedPerWallet[to] += 1;
    }
    
    /**
     * 批量mint函数
     */
    function batchMint(address[] calldata recipients) external onlyOwner {
        require(recipients.length > 0, "No recipients");
        require(_tokenIds.current() + recipients.length <= MAX_SUPPLY, "Exceeds max supply");
        
        for (uint256 i = 0; i < recipients.length; i++) {
            _tokenIds.increment();
            uint256 newTokenId = _tokenIds.current();
            _safeMint(recipients[i], newTokenId);
        }
    }
    
    /**
     * 获取当前总供应量
     */
    function totalSupply() external view returns (uint256) {
        return _tokenIds.current();
    }
    
    /**
     * 提取合约中的ETH（仅owner）
     */
    function withdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Withdrawal failed");
    }
    
    /**
     * 设置tokenURI base
     */
    string private _baseTokenURI = "https://api.example.com/metadata/";
    
    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        _baseTokenURI = newBaseURI;
    }
    
    function _baseURI() internal view virtual override returns (string memory) {
        return _baseTokenURI;
    }
}
