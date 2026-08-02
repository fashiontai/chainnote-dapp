import { getDefaultConfig } from '@rainbow-me/rainbowkit'
import { http } from 'viem'
import { sepolia } from 'wagmi/chains'

const walletConnectProjectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID
const sepoliaRpcUrl = import.meta.env.VITE_SEPOLIA_RPC_URL

export const walletConnectConfigured = Boolean(walletConnectProjectId)

export const wagmiConfig = getDefaultConfig({
  appName: 'ChainNote · 链笺',
  projectId:
    walletConnectProjectId ?? '00000000000000000000000000000000',
  chains: [sepolia],
  transports: {
    [sepolia.id]: http(sepoliaRpcUrl || undefined),
  },
  ssr: false,
})
