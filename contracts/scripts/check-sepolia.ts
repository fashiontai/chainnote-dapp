import { formatEther } from "viem";

import { network } from "hardhat";

const SEPOLIA_CHAIN_ID = 11_155_111;

const { viem } = await network.create();
const publicClient = await viem.getPublicClient();
const [deployer] = await viem.getWalletClients();

if (deployer === undefined) {
  throw new Error("No Sepolia deployment account is configured");
}

const chainId = await publicClient.getChainId();
if (chainId !== SEPOLIA_CHAIN_ID) {
  throw new Error(
    `Expected Sepolia chain ID ${SEPOLIA_CHAIN_ID}, received ${chainId}`,
  );
}

const address = deployer.account.address;
const balance = await publicClient.getBalance({ address });

console.log(`Network: Sepolia (${chainId})`);
console.log(`Deployer: ${address}`);
console.log(`Balance: ${formatEther(balance)} Sepolia ETH`);

if (balance === 0n) {
  throw new Error("The deployment account has no Sepolia ETH");
}
