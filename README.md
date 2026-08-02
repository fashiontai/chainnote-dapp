# ChainNote（链笺）

面向 Web3 初学者的链上记事本 DApp。用户连接钱包后，可以创建、查看、修改和删除自己的公开链上笔记。

## 工程结构

```text
chainnote-dapp/
├── contracts/  # Hardhat 3 + Solidity 智能合约
└── web/        # Vite + React + RainbowKit 前端
```

智能合约工程的运行、测试和部署说明见 [`contracts/README.md`](./contracts/README.md)，前端运行说明见 [`web/README.md`](./web/README.md)。完整产品需求见 [`ChainNote链上记事本DApp开发需求.md`](./ChainNote链上记事本DApp开发需求.md)。

## 当前进度

- [x] 初始化项目结构
- [x] 实现 ChainNote 智能合约
- [x] 完成合约单元测试与 Viem 集成测试
- [x] 验证 Hardhat Ignition 本地部署
- [x] 部署并验证 Sepolia 合约
- [x] 开发 React 前端
- [x] 接入 RainbowKit、wagmi 与 Sepolia 合约
- [x] 使用真实钱包完成创建、修改和删除的端到端验收

## 启动前端

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

浏览器打开 Vite 输出的本地地址。MetaMask 扩展连接不依赖 WalletConnect；如需二维码连接，请先在 `.env.local` 配置 Reown Cloud 提供的 `VITE_WALLETCONNECT_PROJECT_ID`。

前端检查命令：

```bash
npm run lint
npm run build
```

## Sepolia 合约

```text
Network: Ethereum Sepolia
Chain ID: 11155111
Contract: 0xa145F915B4f34328F2868659f314C5360BAd9384
```

- [Sepolia Etherscan](https://sepolia.etherscan.io/address/0xa145F915B4f34328F2868659f314C5360BAd9384#code)
- [Blockscout](https://eth-sepolia.blockscout.com/address/0xa145F915B4f34328F2868659f314C5360BAd9384#code)
- [Sourcify](https://sourcify.dev/server/repo-ui/11155111/0xa145F915B4f34328F2868659f314C5360BAd9384)
