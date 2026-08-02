import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  useAccount,
  useBalance,
  useReadContract,
  useSwitchChain,
  useWaitForTransactionReceipt,
  useWriteContract,
} from 'wagmi'
import { formatEther } from 'viem'
import { sepolia } from 'wagmi/chains'

import './App.css'
import {
  CHAIN_NOTE_ADDRESS,
  CHAIN_NOTE_EXPLORER_URL,
  MAX_CONTENT_BYTES,
  chainNoteAbi,
} from './contracts/chainNote'
import { walletConnectConfigured } from './wagmi'

const encoder = new TextEncoder()

type TransactionKind = 'create' | 'update' | 'delete'

type TransactionContext = {
  kind: TransactionKind
  label: string
} | null

function shortAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`
}

function formatTimestamp(timestamp: bigint) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(Number(timestamp) * 1000))
}

function formatError(error: Error | null) {
  if (error === null) return ''

  const shortMessage = (error as Error & { shortMessage?: string }).shortMessage
  const message = shortMessage ?? error.message

  if (/user rejected|user denied/i.test(message)) {
    return '你在钱包中取消了这笔交易。'
  }
  if (/insufficient funds/i.test(message)) {
    return 'Sepolia ETH 余额不足，无法支付 Gas。'
  }
  if (/ContentTooLong/i.test(message)) {
    return '笔记内容超过了 500 字节限制。'
  }
  if (/EmptyContent/i.test(message)) {
    return '笔记内容不能为空。'
  }

  return message.length > 180 ? `${message.slice(0, 180)}…` : message
}

function App() {
  const { address, chainId, isConnected } = useAccount()
  const { switchChain, isPending: isSwitching } = useSwitchChain()
  const [draft, setDraft] = useState('')
  const [editingId, setEditingId] = useState<bigint | null>(null)
  const [editingContent, setEditingContent] = useState('')
  const [transaction, setTransaction] = useState<TransactionContext>(null)
  const handledHash = useRef<`0x${string}` | null>(null)

  const isSepolia = chainId === sepolia.id
  const draftBytes = encoder.encode(draft).length
  const editingBytes = encoder.encode(editingContent).length

  const { data: balance } = useBalance({
    address,
    chainId: sepolia.id,
    query: { enabled: address !== undefined },
  })

  const {
    data: notes,
    error: notesError,
    isLoading: notesLoading,
    isFetching: notesFetching,
    refetch: refetchNotes,
  } = useReadContract({
    address: CHAIN_NOTE_ADDRESS,
    abi: chainNoteAbi,
    functionName: 'getMyNotes',
    account: address,
    chainId: sepolia.id,
    query: {
      enabled: address !== undefined && isSepolia,
    },
  })

  const {
    data: transactionHash,
    error: writeError,
    isPending: walletPending,
    reset: resetWrite,
    writeContractAsync,
  } = useWriteContract()

  const {
    error: receiptError,
    isLoading: confirming,
    isSuccess: confirmed,
  } = useWaitForTransactionReceipt({
    hash: transactionHash,
    chainId: sepolia.id,
    query: { enabled: transactionHash !== undefined },
  })

  const sortedNotes = useMemo(
    () => (notes === undefined ? [] : [...notes].reverse()),
    [notes],
  )

  const transactionBusy = walletPending || confirming
  const transactionError = writeError ?? receiptError

  useEffect(() => {
    if (!confirmed || transactionHash === undefined) return
    if (handledHash.current === transactionHash) return

    handledHash.current = transactionHash
    void refetchNotes()

    if (transaction?.kind === 'create') {
      setDraft('')
    }
    if (transaction?.kind === 'update') {
      setEditingId(null)
      setEditingContent('')
    }
  }, [confirmed, refetchNotes, transaction, transactionHash])

  function beginTransaction(nextTransaction: NonNullable<TransactionContext>) {
    resetWrite()
    handledHash.current = null
    setTransaction(nextTransaction)
  }

  async function createNote() {
    if (draft.trim().length === 0 || draftBytes > MAX_CONTENT_BYTES) return

    beginTransaction({ kind: 'create', label: '创建链上笔记' })
    try {
      await writeContractAsync({
        address: CHAIN_NOTE_ADDRESS,
        abi: chainNoteAbi,
        functionName: 'createNote',
        args: [draft],
        chainId: sepolia.id,
      })
    } catch {
      // useWriteContract exposes the user-facing error state.
    }
  }

  async function updateNote(noteId: bigint) {
    if (
      editingContent.trim().length === 0 ||
      editingBytes > MAX_CONTENT_BYTES
    ) {
      return
    }

    beginTransaction({ kind: 'update', label: `更新笔记 #${noteId}` })
    try {
      await writeContractAsync({
        address: CHAIN_NOTE_ADDRESS,
        abi: chainNoteAbi,
        functionName: 'updateNote',
        args: [noteId, editingContent],
        chainId: sepolia.id,
      })
    } catch {
      // useWriteContract exposes the user-facing error state.
    }
  }

  async function deleteNote(noteId: bigint) {
    const confirmedByUser = window.confirm(
      `确定删除笔记 #${noteId} 吗？链上历史仍然公开可查。`,
    )
    if (!confirmedByUser) return

    beginTransaction({ kind: 'delete', label: `删除笔记 #${noteId}` })
    try {
      await writeContractAsync({
        address: CHAIN_NOTE_ADDRESS,
        abi: chainNoteAbi,
        functionName: 'deleteNote',
        args: [noteId],
        chainId: sepolia.id,
      })
    } catch {
      // useWriteContract exposes the user-facing error state.
    }
  }

  function startEditing(noteId: bigint, content: string) {
    setEditingId(noteId)
    setEditingContent(content)
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="ChainNote 首页">
          <span className="brand-mark" aria-hidden="true">
            笺
          </span>
          <span>
            <strong>ChainNote</strong>
            <small>我的链上记事本</small>
          </span>
        </a>

        <div className="header-actions">
          <a
            className="network-chip"
            href={CHAIN_NOTE_EXPLORER_URL}
            target="_blank"
            rel="noreferrer"
          >
            <span className="live-dot" /> Sepolia
            <span aria-hidden="true">↗</span>
          </a>
          <ConnectButton
            accountStatus={{ smallScreen: 'avatar', largeScreen: 'full' }}
            chainStatus={{ smallScreen: 'icon', largeScreen: 'full' }}
            showBalance={{ smallScreen: false, largeScreen: true }}
          />
        </div>
      </header>

      <main id="top">
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow">
              <span>✦</span> 写给未来，也写进区块
            </div>
            <h1>
              每一页心事，
              <br />
              都有链上回声。
            </h1>
            <p>
              连接钱包，在 Ethereum Sepolia 留下你的公开笔记。创建、修改和删除，
              每一步都有可验证的链上记录。
            </p>
          </div>

          <div className="hero-aside" aria-label="合约信息">
            <div className="chain-orbit" aria-hidden="true">
              <span className="orbit-ring orbit-ring-one" />
              <span className="orbit-ring orbit-ring-two" />
              <span className="orbit-core">链</span>
              <i className="orbit-node node-one" />
              <i className="orbit-node node-two" />
              <i className="orbit-node node-three" />
            </div>
            <div className="contract-proof">
              <span>Verified contract</span>
              <a
                href={CHAIN_NOTE_EXPLORER_URL}
                target="_blank"
                rel="noreferrer"
              >
                {shortAddress(CHAIN_NOTE_ADDRESS)} ↗
              </a>
            </div>
          </div>
        </section>

        <section className="privacy-notice">
          <span className="notice-icon" aria-hidden="true">
            ◇
          </span>
          <div>
            <strong>链上内容完全公开且不可真正擦除</strong>
            <p>请勿记录密码、私钥、助记词、身份信息或任何敏感内容。</p>
          </div>
        </section>

        {!walletConnectConfigured && (
          <section className="config-notice">
            <span>开发提示</span>
            当前尚未配置 WalletConnect Project ID；MetaMask 浏览器扩展可以正常使用，
            WalletConnect 扫码将在配置后启用。
          </section>
        )}

        {!isConnected ? (
          <section className="connect-stage">
            <div className="connect-art" aria-hidden="true">
              <span className="paper-sheet sheet-back" />
              <span className="paper-sheet sheet-front">
                <i />
                <i />
                <i />
              </span>
              <span className="wallet-seal">⌁</span>
            </div>
            <div>
              <span className="section-kicker">开始书写</span>
              <h2>先连接你的钱包</h2>
              <p>
                钱包就是你在 ChainNote 的身份。不需要注册账号，也不会上传私钥。
              </p>
              <ConnectButton label="连接钱包" />
            </div>
          </section>
        ) : !isSepolia ? (
          <section className="network-stage">
            <span className="network-warning-icon">!</span>
            <div>
              <span className="section-kicker">网络不匹配</span>
              <h2>请切换到 Ethereum Sepolia</h2>
              <p>ChainNote 合约部署在 Chain ID 11155111，当前网络无法读取笔记。</p>
            </div>
            <button
              className="primary-button"
              type="button"
              disabled={isSwitching}
              onClick={() => switchChain({ chainId: sepolia.id })}
            >
              {isSwitching ? '正在切换…' : '切换到 Sepolia'}
            </button>
          </section>
        ) : (
          <section className="workspace">
            <aside className="composer-column">
              <div className="account-card">
                <div>
                  <span>当前执笔人</span>
                  <strong>{address === undefined ? '—' : shortAddress(address)}</strong>
                </div>
                <div>
                  <span>Sepolia 余额</span>
                  <strong>
                    {balance === undefined
                      ? '读取中…'
                      : `${Number(formatEther(balance.value)).toFixed(4)} ETH`}
                  </strong>
                </div>
              </div>

              <div className="composer-card">
                <div className="card-heading">
                  <div>
                    <span className="section-kicker">新的一页</span>
                    <h2>写下此刻</h2>
                  </div>
                  <span className="quill" aria-hidden="true">
                    ✎
                  </span>
                </div>

                <textarea
                  value={draft}
                  placeholder="今天发生了什么？"
                  disabled={transactionBusy}
                  onChange={(event) => setDraft(event.target.value)}
                />

                <div className="composer-meta">
                  <span className={draftBytes > MAX_CONTENT_BYTES ? 'limit-error' : ''}>
                    {draftBytes} / {MAX_CONTENT_BYTES} UTF-8 字节
                  </span>
                  <span>公开 · 永久可查</span>
                </div>

                <button
                  className="primary-button full-width"
                  type="button"
                  disabled={
                    draft.trim().length === 0 ||
                    draftBytes > MAX_CONTENT_BYTES ||
                    transactionBusy
                  }
                  onClick={() => void createNote()}
                >
                  {walletPending && transaction?.kind === 'create'
                    ? '请在钱包中确认…'
                    : '写入 Sepolia'}
                  <span aria-hidden="true">→</span>
                </button>
              </div>

              {transaction !== null && (
                <div
                  className={`transaction-card ${
                    transactionError !== null ? 'transaction-error' : ''
                  } ${confirmed ? 'transaction-success' : ''}`}
                >
                  <div className="transaction-icon" aria-hidden="true">
                    {transactionError !== null ? '×' : confirmed ? '✓' : '↻'}
                  </div>
                  <div>
                    <strong>{transaction.label}</strong>
                    <p>
                      {transactionError !== null
                        ? formatError(transactionError)
                        : walletPending
                          ? '等待你在钱包中确认交易。'
                          : confirming
                            ? '交易已广播，等待 Sepolia 确认。'
                            : confirmed
                              ? '交易已确认，笔记列表已经刷新。'
                              : '准备交易参数。'}
                    </p>
                    {transactionHash !== undefined && (
                      <a
                        href={`https://sepolia.etherscan.io/tx/${transactionHash}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        在 Etherscan 查看交易 ↗
                      </a>
                    )}
                  </div>
                </div>
              )}
            </aside>

            <div className="notes-column">
              <div className="notes-header">
                <div>
                  <span className="section-kicker">链上存档</span>
                  <h2>我的笔记</h2>
                </div>
                <div className="notes-header-actions">
                  <span className="note-count">{sortedNotes.length} 篇</span>
                  <button
                    className="icon-button"
                    type="button"
                    title="重新读取链上笔记"
                    disabled={notesFetching}
                    onClick={() => void refetchNotes()}
                  >
                    {notesFetching ? '…' : '↻'}
                  </button>
                </div>
              </div>

              {notesLoading ? (
                <div className="notes-state">
                  <span className="loading-ring" />
                  <strong>正在读取链上笔记</strong>
                  <p>从 Sepolia 获取属于当前钱包的公开记录。</p>
                </div>
              ) : notesError !== null ? (
                <div className="notes-state error-state">
                  <span>!</span>
                  <strong>笔记读取失败</strong>
                  <p>{formatError(notesError)}</p>
                  <button type="button" onClick={() => void refetchNotes()}>
                    再试一次
                  </button>
                </div>
              ) : sortedNotes.length === 0 ? (
                <div className="notes-state empty-state">
                  <div className="empty-page" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                  <strong>第一页还在等你</strong>
                  <p>左侧写下一段文字，它会成为这个钱包的第一篇链上笔记。</p>
                </div>
              ) : (
                <div className="notes-list">
                  {sortedNotes.map((note, index) => {
                    const isEditing = editingId === note.id
                    const wasUpdated = note.updatedAt !== note.createdAt

                    return (
                      <article className="note-card" key={note.id.toString()}>
                        <div className="note-index">
                          <span>{String(index + 1).padStart(2, '0')}</span>
                          <i />
                        </div>

                        <div className="note-body">
                          <div className="note-meta">
                            <span>笔记 #{note.id.toString()}</span>
                            <time>{formatTimestamp(note.createdAt)}</time>
                          </div>

                          {isEditing ? (
                            <div className="edit-form">
                              <textarea
                                autoFocus
                                value={editingContent}
                                disabled={transactionBusy}
                                onChange={(event) =>
                                  setEditingContent(event.target.value)
                                }
                              />
                              <div className="edit-footer">
                                <span
                                  className={
                                    editingBytes > MAX_CONTENT_BYTES
                                      ? 'limit-error'
                                      : ''
                                  }
                                >
                                  {editingBytes} / {MAX_CONTENT_BYTES} 字节
                                </span>
                                <div>
                                  <button
                                    className="text-button"
                                    type="button"
                                    disabled={transactionBusy}
                                    onClick={() => setEditingId(null)}
                                  >
                                    取消
                                  </button>
                                  <button
                                    className="small-primary-button"
                                    type="button"
                                    disabled={
                                      editingContent.trim().length === 0 ||
                                      editingBytes > MAX_CONTENT_BYTES ||
                                      transactionBusy
                                    }
                                    onClick={() => void updateNote(note.id)}
                                  >
                                    保存到链上
                                  </button>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <p className="note-content">{note.content}</p>
                          )}

                          {!isEditing && (
                            <div className="note-footer">
                              <span>
                                {wasUpdated
                                  ? `更新于 ${formatTimestamp(note.updatedAt)}`
                                  : '原始版本'}
                              </span>
                              <div>
                                <button
                                  className="note-action"
                                  type="button"
                                  disabled={transactionBusy}
                                  onClick={() => startEditing(note.id, note.content)}
                                >
                                  编辑
                                </button>
                                <button
                                  className="note-action danger-action"
                                  type="button"
                                  disabled={transactionBusy}
                                  onClick={() => void deleteNote(note.id)}
                                >
                                  删除
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <span>ChainNote · 链笺</span>
        <p>Built on Ethereum Sepolia · 所有内容公开可验证</p>
        <a href={CHAIN_NOTE_EXPLORER_URL} target="_blank" rel="noreferrer">
          Verified contract ↗
        </a>
      </footer>
    </div>
  )
}

export default App
