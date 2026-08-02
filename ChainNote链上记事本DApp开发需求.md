# ChainNote（链笺）链上记事本 DApp 开发需求

## 1. 项目概述

- **项目名称**：ChainNote（链笺）
- **项目定位**：面向 Web3 初学者的第一个链上记事本 DApp
- **页面标题**：`ChainNote · 我的链上记事本`
- **项目目录名建议**：`chainnote-dapp`
- **智能合约名称**：`ChainNote.sol`

用户通过钱包连接 DApp，在 Ethereum Sepolia 测试网上创建、查看、修改和删除自己的链上笔记。部署记录、交互交易和开源验证结果均可在 Sepolia Etherscan 查询。

> 链上数据完全公开。即使前端只展示当前钱包的笔记，任何人仍然可以从链上读取数据，因此不能保存密码、私钥、助记词等敏感内容。

## 2. 原始需求

1. 使用 Vite + React 创建前端项目。
2. 开发一个链上记事本。
3. 前端使用 wagmi。
4. 使用 Hardhat 开发智能合约。
5. 将合约部署到 Sepolia Etherscan。
6. 领取 Sepolia 测试币，用于部署合约和发起测试交易。
7. 在 Sepolia Etherscan 完成合约开源验证。
8. 使用 RainbowKit 或 ConnectKit，避免自行开发钱包连接 UI。
9. 完成前端和智能合约的完整交互逻辑。

## 3. 已确认的技术调整

### 3.1 部署目标

需求统一表述为：

> 使用 Hardhat 将合约部署到 Ethereum Sepolia 测试网，部署后的合约地址和交易可以在 Sepolia Etherscan 查询。

对应网络信息：

| 配置项 | 值 |
| --- | --- |
| Network | Sepolia |
| Chain ID | `11155111` |
| Currency | Sepolia ETH |
| Explorer | <https://sepolia.etherscan.io/> |

### 3.2 部署与开源验证分开验收

#### 部署完成

- Sepolia Etherscan 可以查询到合约地址。
- 可以查看合约部署交易。
- 部署交易执行成功。

#### 开源验证完成

- 合约页面显示 `Contract Source Code Verified`。
- 可以查看 Solidity 源码。
- 可以查看合约 ABI。
- 可以使用 `Read Contract`。
- 可以使用 `Write Contract`。

### 3.3 测试币准备情况

- 已通过 Sepolia PoW Faucet 获得 `0.266 SepETH`。
- 当前余额足够部署合约并执行多次创建、修改和删除测试。
- Chainstack Faucet 要求主网持有 `0.08 ETH`，不再使用。
- Metana Faucet 的 OTP 接口存在 CORS 错误，不再依赖。
- PoW Faucet 的浏览器计算已经停止，没有继续占用电脑 CPU。

### 3.4 钱包 UI 方案

最终选择：

```text
RainbowKit + wagmi + viem + TanStack Query
```

第一版不同时引入 ConnectKit，避免维护两套钱包连接组件。

RainbowKit 负责：

- 钱包连接弹窗
- MetaMask、WalletConnect 等钱包支持
- 钱包地址和余额展示
- 钱包断开
- 网络展示与切换入口

wagmi 负责：

- 获取当前账户
- 获取 Sepolia ETH 余额
- 读取智能合约
- 发起合约写入交易
- 切换到 Sepolia
- 等待交易确认

## 4. 技术栈

### 4.1 前端

- Vite
- React
- TypeScript
- wagmi
- viem
- TanStack Query
- RainbowKit

### 4.2 智能合约

- Solidity
- Hardhat 3
- Hardhat Ignition
- Hardhat Verify Plugin
- TypeScript 测试与部署脚本

### 4.3 区块链服务

- Ethereum Sepolia
- Sepolia RPC Provider
- Sepolia Etherscan
- WalletConnect Project ID

## 5. 智能合约需求

### 5.1 笔记数据

建议的数据结构：

```solidity
struct Note {
    uint256 id;
    address author;
    string content;
    uint256 createdAt;
    uint256 updatedAt;
    bool deleted;
}
```

### 5.2 合约功能

- 创建笔记。
- 根据 ID 查询笔记。
- 查询当前钱包创建的笔记列表。
- 修改自己的笔记。
- 删除自己的笔记。
- 记录创建时间和更新时间。
- 禁止提交空内容。
- 限制笔记内容最大长度，避免 Gas 消耗失控。
- 只有作者能够修改或删除自己的笔记。
- 创建、修改和删除时触发 Event。

建议的接口：

```solidity
createNote(string content)
updateNote(uint256 noteId, string content)
deleteNote(uint256 noteId)
getNote(uint256 noteId)
getMyNotes()
```

### 5.3 合约测试

- 正常创建笔记。
- 正常修改和删除笔记。
- 空内容创建失败。
- 超长内容创建或修改失败。
- 非作者不能修改笔记。
- 非作者不能删除笔记。
- 删除后的笔记不能再次修改。
- 多个钱包的笔记数据不会混淆。
- Event 名称和参数正确。

## 6. 前端功能需求

### 6.1 钱包与网络

- 使用 RainbowKit 连接钱包。
- 显示当前钱包地址。
- 显示 Sepolia ETH 余额。
- 显示当前连接网络。
- 当前网络错误时给出明确提示。
- 支持一键切换到 Sepolia。
- 支持断开钱包。

### 6.2 记事本

- 新建笔记输入框。
- 显示内容长度限制。
- 展示当前钱包的笔记列表。
- 展示创建时间和更新时间。
- 支持编辑笔记。
- 支持删除笔记。
- 删除前进行二次确认。
- 空数据、加载中和加载失败状态完整。

### 6.3 交易状态

每次写入操作都需要展示完整状态：

```text
准备交易
→ 等待钱包确认
→ 交易已广播
→ 等待 Sepolia 确认
→ 交易成功或失败
→ 重新读取笔记列表
```

交易成功后提供 Sepolia Etherscan 链接。

## 7. 前后端交互方式

本项目不包含传统 Java 或 Node.js 业务后端，智能合约承担链上后端角色。

```text
React 页面
→ RainbowKit 连接钱包
→ wagmi 调用智能合约
→ 用户在钱包中确认交易
→ Sepolia 执行并确认交易
→ 前端重新读取合约数据
→ 更新笔记列表
```

主要使用的 wagmi Hooks：

- `useAccount`
- `useBalance`
- `useSwitchChain`
- `useReadContract`
- `useWriteContract`
- `useWaitForTransactionReceipt`

## 8. 项目结构

```text
chainnote-dapp/
├── web/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── contracts/
│   │   │   ├── abi.ts
│   │   │   └── address.ts
│   │   ├── wagmi.ts
│   │   └── App.tsx
│   ├── .env
│   └── package.json
│
├── contracts/
│   ├── contracts/
│   │   └── ChainNote.sol
│   ├── test/
│   ├── ignition/modules/
│   ├── hardhat.config.ts
│   └── package.json
│
├── .gitignore
└── README.md
```

## 9. 配置与安全要求

以下配置不得提交到 Git：

```text
SEPOLIA_PRIVATE_KEY
SEPOLIA_RPC_URL
ETHERSCAN_API_KEY
```

其他安全要求：

- 使用专门的 Sepolia 测试钱包。
- 不使用存有真实资产的钱包部署测试合约。
- 不在源码中硬编码私钥。
- `.env` 必须加入 `.gitignore`。
- 提供 `.env.example`，但只包含变量名和示例占位符。
- 前端不得读取、传输或保存钱包私钥和助记词。
- WalletConnect Project ID 和前端 RPC 地址按照公开前端配置管理，但不得与部署私钥混放。

## 10. 开发顺序

```text
初始化项目结构
→ 初始化 Hardhat 3
→ 开发 ChainNote 合约
→ 编写并运行合约测试
→ 在本地网络部署验证
→ 部署到 Sepolia
→ 在 Sepolia Etherscan 开源验证
→ 初始化 Vite + React + TypeScript
→ 接入 RainbowKit 和 wagmi
→ 完成链上记事本页面
→ 完成前后端交互
→ 执行端到端验收
→ 完善 README
```

## 11. 最终验收标准

- [x] Vite + React + TypeScript 前端可以正常启动和构建。
- [x] Hardhat 合约可以正常编译，单元测试全部通过。
- [x] 用户可以通过 RainbowKit 连接钱包。
- [x] DApp 能够识别并切换到 Sepolia。
- [x] 用户可以创建、修改和删除自己的笔记。
- [x] 非作者无法修改或删除其他钱包的笔记。
- [x] 页面刷新后仍能从链上读取笔记。
- [x] 交易过程中有清晰的等待、成功和失败提示。
- [x] 交易记录可以跳转到 Sepolia Etherscan。
- [x] 合约地址可以在 Sepolia Etherscan 查询。
- [x] 合约源码在 Sepolia Etherscan 完成开源验证。
- [x] 私钥、助记词和敏感 API Key 没有进入 Git。
- [x] README 包含安装、运行、测试、部署和验证步骤。

## 12. 当前进度

- [x] 项目名称确定：ChainNote（链笺）
- [x] 技术方案确定
- [x] Sepolia 钱包准备完成
- [x] Sepolia 测试币准备完成：`0.266 SepETH`
- [x] 初始化项目结构
- [x] 开发智能合约
- [x] 部署并验证合约
- [x] 开发前端
- [x] 完成链上交互
- [x] 最终验收
