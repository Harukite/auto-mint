# Auto Mint Tool

简化的NFT自动化mint工具，支持多钱包批量mint操作。

## 特性

- 🎯 **简洁易用**: 单文件架构，配置简单
- 💼 **多钱包支持**: 通过 `wallets.txt` 配置多个钱包
- 🔄 **随机间隔**: 可配置随机mint间隔，避免检测
- 🌐 **多合约**: 支持配置多个NFT合约同时mint
- 📊 **实时监控**: 显示mint进度和结果

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境

编辑 `.env` 文件：

```env
# 网络配置
RPC_URL=https://eth.llamarpc.com
CHAIN_ID=1

# mint配置
BATCH_MINT_COUNT=1
MINT_INTERVAL_MIN=1
MINT_INTERVAL_MAX=30
MAX_RETRIES=3
RETRY_DELAY=5000
```

### 3. 配置钱包

在 `configs/wallets.txt` 中添加私钥（每行一个）：

```
0x1234567890abcdef...
0xabcdef1234567890...
0x9876543210fedcba...
```

### 4. 配置合约

在 `configs/` 目录下添加合约配置文件，例如 `my-nft.json`：

```json
{
  "name": "My NFT Collection",
  "address": "0x...",
  "abi": [...],
  "mintFunction": "mint",
  "mintParams": ["{WALLET_ADDRESS}"]
}
```

## 使用方法

### 交互式界面（推荐）

```bash
npm run simple
```

启动交互式界面，然后按照菜单提示选择操作：
- 输入 1: 查看钱包信息
- 输入 2: 查看合约配置  
- 输入 3: 执行mint操作
- 输入 4: 显示帮助
- 输入 5: 退出程序

### 命令行模式

查看演示说明：
```bash
npm run demo
```

查看帮助：
```bash
npm run simple help
```

查看钱包：
```bash
npm run simple wallets
```

查看合约：
```bash
npm run simple contracts
```

开始mint：
```bash
npm run simple mint
```

## 文件结构

```
auto-mint/
├── src/
│   └── ultra-simple-cli.js    # 主程序文件
├── configs/
│   ├── wallets.txt            # 钱包私钥配置
│   ├── erc721-example.json    # ERC721合约示例
│   ├── erc1155-example.json   # ERC1155合约示例
│   └── sepolia-test-nft.json  # 测试网合约示例
├── logs/                      # 日志目录
├── .env                       # 环境配置
└── package.json
```

## 注意事项

- 🔐 **安全警告**: 私钥文件包含敏感信息，请妥善保管
- 🌐 **网络稳定性**: 建议使用稳定的RPC节点
- ⏰ **间隔设置**: 合理设置mint间隔，避免被限制
- 💰 **Gas费用**: 确保钱包有足够的ETH支付gas费用

## 许可证

MIT License
MAX_PRIORITY_FEE_PER_GAS=2

# Mint 配置
MINT_AMOUNT=1
RETRY_ATTEMPTS=3
RETRY_DELAY=5000

# 日志配置
LOG_LEVEL=info
LOG_TO_FILE=true

# 网络连接配置
NETWORK_RETRY_ATTEMPTS=3
NETWORK_RETRY_DELAY=1000
CONNECTION_TIMEOUT=5000
```

### 多钱包配置

在 `configs/wallets.json` 文件中配置多个钱包：

```json
[
  {
    "name": "主钱包",
    "privateKey": "0x你的私钥1",
    "enabled": true,
    "description": "主要使用的钱包"
  },
  {
    "name": "备用钱包",
    "privateKey": "0x你的私钥2",
    "enabled": true,
    "description": "备用钱包"
  }
]
```

### 合约配置

在 `configs/` 目录下创建合约配置文件：

#### ERC721 示例 (`configs/my-nft.json`)

```json
{
  "name": "My NFT Collection",
  "description": "我的NFT合约",
  "type": "ERC721",
  "address": "0x1234567890123456789012345678901234567890",
  "abi": [...],
  "mint": {
    "method": "mint",
    "params": ["{{WALLET_ADDRESS}}", "{{AUTO_INCREMENT}}"],
    "value": "0.01",
    "gasLimit": 300000
  },
  "network": "mainnet",
  "enabled": true
}
```

#### ERC1155 示例 (`configs/my-token.json`)

```json
{
  "name": "My Token",
  "description": "我的ERC1155代币",
  "type": "ERC1155",
  "address": "0x1234567890123456789012345678901234567891",
  "abi": [...],
  "mint": {
    "method": "mint",
    "params": ["{{WALLET_ADDRESS}}", 1, 1, "0x"],
    "value": "0",
    "gasLimit": 200000
  },
  "network": "mainnet",
  "enabled": true
}
```

#### 自定义合约示例 (`configs/custom-mint.json`)

```json
{
  "name": "Custom Mint Contract",
  "description": "自定义mint合约",
  "type": "CUSTOM",
  "address": "0x1234567890123456789012345678901234567892",
  "abi": [...],
  "mint": {
    "method": "publicMint",
    "params": ["{{WALLET_ADDRESS}}", 1],
    "value": "0.05",
    "gasLimit": 350000
  },
  "network": "mainnet",
  "enabled": true
}
```

## 使用方法

### CLI 命令行

```bash
# 交互式模式（推荐）
npm start interactive

# 或者
node src/index.js interactive

# 列出所有可用合约
npm start list

# 执行单次mint
npm start mint my-nft

# 批量mint (5次，间隔2秒)
npm start mint my-nft --count 5 --delay 2

# 设置重试次数
npm start mint my-nft --retries 10

# 查看钱包信息
npm start wallets

# 查看合约信息
npm start info my-nft

# 查看钱包余额
npm start balance

# 查看统计信息
npm start stats
```

### 编程方式

```javascript
const { AutoMintApp } = require('./src');

async function main() {
  const app = new AutoMintApp();
  
  // 初始化
  await app.initialize();
  
  // 查看所有钱包
  const wallets = await app.getAllWallets();
  console.log('可用钱包:', wallets);
  
  // 列出合约
  await app.listContracts();
  
  // 单次mint (使用默认钱包)
  const result = await app.mint('my-nft');
  console.log(result);
  
  // 使用指定钱包mint
  const result2 = await app.mint('my-nft', { 
    walletName: '主钱包',
    maxRetries: 5 
  });
  
  // 批量mint (轮流使用多个钱包)
  const batchResult = await app.batchMint('my-nft', 10, {
    walletNames: ['主钱包', '备用钱包'],
    maxRetries: 3
  }, 1000);
  
  // 多钱包并发mint
  const multiResult = await app.multiWalletMint('my-nft', [
    '主钱包', '备用钱包'
  ], { maxRetries: 5 });
  
  // 查看统计信息
  const stats = app.getMintStats();
  console.log('统计信息:', stats);
}

main().catch(console.error);
```

## 配置变量

合约配置中支持以下变量替换：

- `{{WALLET_ADDRESS}}`: 当前钱包地址
- `{{AUTO_INCREMENT}}`: 自动递增的时间戳

## 支持的网络

- Ethereum Mainnet
- Goerli Testnet
- Sepolia Testnet
- Polygon Mainnet
- BSC Mainnet

可以在 `src/config/networks.js` 中添加更多网络。

## 目录结构

```
auto-mint/
├── src/
│   ├── config/          # 配置相关
│   ├── contracts/       # 合约相关
│   ├── services/        # 核心服务
│   ├── utils/           # 工具函数
│   ├── AutoMintApp.js   # 主应用类
│   ├── cli.js           # CLI界面
│   └── index.js         # 入口文件
├── configs/             # 合约配置文件
├── logs/                # 日志文件
├── .env.example         # 环境变量示例
└── package.json
```

## 安全注意事项

1. **私钥安全**: 永远不要将私钥提交到版本控制系统
2. **测试先行**: 在主网使用前先在测试网测试
3. **Gas费用**: 注意设置合理的Gas限制和价格
4. **合约验证**: 确保合约地址和ABI正确

## 常见问题

### Q: 如何添加新的合约？

A: 在 `configs/` 目录下创建新的JSON配置文件，参考示例格式。

### Q: 如何支持新的网络？

A: 在 `src/config/networks.js` 中添加网络配置，然后在 `.env` 文件中设置相应的RPC_URL。

### Q: 交易失败怎么办？

A: 检查：
- 钱包余额是否充足
- Gas设置是否合理
- 合约地址和ABI是否正确
- 网络是否正常

### Q: 如何自定义mint参数？

A: 修改配置文件中的 `mint.params` 数组，支持静态值和变量。

## 开发

```bash
# 开发模式
npm run dev

# 运行测试
npm test

# 代码检查
npm run lint
```

## 许可证

MIT

## 支持

如果遇到问题，请提交Issue或查看日志文件。
