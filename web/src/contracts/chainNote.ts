import { parseAbi } from 'viem'

export const CHAIN_NOTE_ADDRESS =
  '0xa145F915B4f34328F2868659f314C5360BAd9384' as const

export const CHAIN_NOTE_EXPLORER_URL =
  `https://sepolia.etherscan.io/address/${CHAIN_NOTE_ADDRESS}#code` as const

export const MAX_CONTENT_BYTES = 500

export const chainNoteAbi = parseAbi([
  'error ContentTooLong(uint256 actualLength, uint256 maxLength)',
  'error EmptyContent()',
  'error NotNoteAuthor(uint256 noteId, address caller)',
  'error NoteAlreadyDeleted(uint256 noteId)',
  'error NoteNotFound(uint256 noteId)',
  'event NoteCreated(uint256 indexed noteId, address indexed author, string content, uint256 createdAt)',
  'event NoteDeleted(uint256 indexed noteId, address indexed author, uint256 deletedAt)',
  'event NoteUpdated(uint256 indexed noteId, address indexed author, string content, uint256 updatedAt)',
  'function MAX_CONTENT_BYTES() view returns (uint256)',
  'function createNote(string content) returns (uint256 noteId)',
  'function deleteNote(uint256 noteId)',
  'function getMyNotes() view returns ((uint256 id, address author, string content, uint256 createdAt, uint256 updatedAt, bool deleted)[])',
  'function getNote(uint256 noteId) view returns ((uint256 id, address author, string content, uint256 createdAt, uint256 updatedAt, bool deleted))',
  'function updateNote(uint256 noteId, string content)',
] as const)
