// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title ChainNote
/// @notice A public on-chain notebook where each note can only be changed by its author.
contract ChainNote {
  uint256 public constant MAX_CONTENT_BYTES = 500;

  struct Note {
    uint256 id;
    address author;
    string content;
    uint256 createdAt;
    uint256 updatedAt;
    bool deleted;
  }

  error EmptyContent();
  error ContentTooLong(uint256 actualLength, uint256 maxLength);
  error NoteNotFound(uint256 noteId);
  error NotNoteAuthor(uint256 noteId, address caller);
  error NoteAlreadyDeleted(uint256 noteId);

  event NoteCreated(
    uint256 indexed noteId,
    address indexed author,
    string content,
    uint256 createdAt
  );
  event NoteUpdated(
    uint256 indexed noteId,
    address indexed author,
    string content,
    uint256 updatedAt
  );
  event NoteDeleted(
    uint256 indexed noteId,
    address indexed author,
    uint256 deletedAt
  );

  uint256 private _nextNoteId = 1;
  mapping(uint256 noteId => Note note) private _notes;
  mapping(address author => uint256[] noteIds) private _authorNoteIds;

  /// @notice Creates a note owned by the transaction sender.
  /// @return noteId The new note's globally unique identifier.
  function createNote(string calldata content) external returns (uint256 noteId) {
    _validateContent(content);

    noteId = _nextNoteId++;
    _notes[noteId] = Note({
      id: noteId,
      author: msg.sender,
      content: content,
      createdAt: block.timestamp,
      updatedAt: block.timestamp,
      deleted: false
    });
    _authorNoteIds[msg.sender].push(noteId);

    emit NoteCreated(noteId, msg.sender, content, block.timestamp);
  }

  /// @notice Updates an active note. Only its author may call this function.
  function updateNote(uint256 noteId, string calldata content) external {
    _validateContent(content);
    Note storage note = _getExistingNote(noteId);
    _requireAuthor(note, noteId);

    if (note.deleted) {
      revert NoteAlreadyDeleted(noteId);
    }

    note.content = content;
    note.updatedAt = block.timestamp;

    emit NoteUpdated(noteId, msg.sender, content, block.timestamp);
  }

  /// @notice Marks a note as deleted without erasing its public on-chain history.
  function deleteNote(uint256 noteId) external {
    Note storage note = _getExistingNote(noteId);
    _requireAuthor(note, noteId);

    if (note.deleted) {
      revert NoteAlreadyDeleted(noteId);
    }

    note.deleted = true;
    note.updatedAt = block.timestamp;

    emit NoteDeleted(noteId, msg.sender, block.timestamp);
  }

  /// @notice Reads a note by ID, including a note that has been marked as deleted.
  function getNote(uint256 noteId) external view returns (Note memory) {
    return _getExistingNote(noteId);
  }

  /// @notice Returns the caller's active notes in creation order.
  function getMyNotes() external view returns (Note[] memory) {
    uint256[] storage noteIds = _authorNoteIds[msg.sender];
    uint256 activeCount;

    for (uint256 i = 0; i < noteIds.length; i++) {
      if (!_notes[noteIds[i]].deleted) {
        activeCount++;
      }
    }

    Note[] memory activeNotes = new Note[](activeCount);
    uint256 resultIndex;

    for (uint256 i = 0; i < noteIds.length; i++) {
      Note storage note = _notes[noteIds[i]];
      if (!note.deleted) {
        activeNotes[resultIndex++] = note;
      }
    }

    return activeNotes;
  }

  function _validateContent(string calldata content) private pure {
    uint256 contentLength = bytes(content).length;

    if (contentLength == 0) {
      revert EmptyContent();
    }
    if (contentLength > MAX_CONTENT_BYTES) {
      revert ContentTooLong(contentLength, MAX_CONTENT_BYTES);
    }
  }

  function _getExistingNote(uint256 noteId) private view returns (Note storage note) {
    note = _notes[noteId];
    if (note.author == address(0)) {
      revert NoteNotFound(noteId);
    }
  }

  function _requireAuthor(Note storage note, uint256 noteId) private view {
    if (note.author != msg.sender) {
      revert NotNoteAuthor(noteId, msg.sender);
    }
  }
}
