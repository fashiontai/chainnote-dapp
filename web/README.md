# ChainNote Web

ChainNote（链笺）的 React 前端，使用 Vite、TypeScript、RainbowKit、wagmi、viem 和 TanStack Query。

## 本地运行

```bash
npm install
cp .env.example .env.local
npm run dev
```

`VITE_WALLETCONNECT_PROJECT_ID` 用于 WalletConnect 扫码连接，可在 [Reown Cloud](https://cloud.reown.com/) 免费创建。`VITE_SEPOLIA_RPC_URL` 是公开前端 RPC 配置；不得把部署私钥或助记词写进任何 `VITE_` 变量。

没有配置 WalletConnect Project ID 时，页面仍可使用浏览器注入的 MetaMask 钱包，但 WalletConnect 扫码不可用。

## 合约

```text
Network: Ethereum Sepolia
Chain ID: 11155111
Contract: 0xa145F915B4f34328F2868659f314C5360BAd9384
```

[在 Sepolia Etherscan 查看已验证合约](https://sepolia.etherscan.io/address/0xa145F915B4f34328F2868659f314C5360BAd9384#code)

## 验证

```bash
npm run lint
npm run build
```
