# ChainNote Contracts

ChainNote（链笺）的 Solidity 智能合约工程，使用 Hardhat 3、Viem 和 Hardhat Ignition。

## 本地命令

```bash
npm install
npm run compile
npm test
```

启动一条持续运行的 Hardhat 本地链：

```bash
npm run node
```

本地 RPC 为 `http://127.0.0.1:8545`，Chain ID 为 `31337`。另开一个终端部署：

```bash
npm run deploy:local
```

## 合约规则

- 笔记 ID 从 `1` 开始递增。
- 内容不能为空，最多允许 `500` 个 UTF-8 字节。
- 只有作者可以修改或删除自己的笔记。
- 删除采用链上逻辑删除，历史数据仍然公开可查。
- `getMyNotes()` 只返回调用钱包当前未删除的笔记。

## Sepolia 配置

部署私钥必须来自专用的 Sepolia 测试钱包，禁止提交 `.env` 或真实密钥。推荐使用 Hardhat 加密 keystore，在本机终端逐项执行：

```bash
npx hardhat keystore set SEPOLIA_RPC_URL
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
npx hardhat keystore set ETHERSCAN_API_KEY
```

命令会交互式询问 keystore 密码和配置值，敏感值不会写入项目目录。`.env.example` 仅用于说明变量名。

配置完成后先执行只读检查：

```bash
npm run check:sepolia
```

确认网络为 Sepolia、部署地址正确且余额充足后，再编译 production 字节码并部署。部署命令同时提交 Etherscan 源码验证：

```bash
npm run build:production
npm run deploy:sepolia
```

如部署成功但自动验证暂时失败，可以稍后单独重试：

```bash
npx hardhat verify --network sepolia <DEPLOYED_CONTRACT_ADDRESS>
```

## Sepolia 正式部署

```text
Network: Ethereum Sepolia
Chain ID: 11155111
Contract: 0xa145F915B4f34328F2868659f314C5360BAd9384
```

源码已在以下平台完成验证：

- [Sepolia Etherscan](https://sepolia.etherscan.io/address/0xa145F915B4f34328F2868659f314C5360BAd9384#code)
- [Blockscout](https://eth-sepolia.blockscout.com/address/0xa145F915B4f34328F2868659f314C5360BAd9384#code)
- [Sourcify](https://sourcify.dev/server/repo-ui/11155111/0xa145F915B4f34328F2868659f314C5360BAd9384)

Hardhat Ignition 的可复现部署记录位于 `ignition/deployments/chain-11155111/`。
