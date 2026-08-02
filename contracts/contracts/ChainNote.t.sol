// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ChainNote} from "./ChainNote.sol";
import {Test} from "forge-std/Test.sol";

contract ChainNoteTest is Test {
  ChainNote private chainNote;

  address private constant ALICE = address(0xA11CE);
  address private constant BOB = address(0xB0B);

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

  function setUp() public {
    chainNote = new ChainNote();
  }

  function test_CreateNoteStoresDataAndEmitsEvent() public {
    vm.warp(1_000);
    vm.expectEmit(true, true, false, true, address(chainNote));
    emit NoteCreated(1, ALICE, "My first note", 1_000);

    vm.prank(ALICE);
    uint256 noteId = chainNote.createNote("My first note");

    ChainNote.Note memory note = chainNote.getNote(noteId);
    assertEq(noteId, 1);
    assertEq(note.id, 1);
    assertEq(note.author, ALICE);
    assertEq(note.content, "My first note");
    assertEq(note.createdAt, 1_000);
    assertEq(note.updatedAt, 1_000);
    assertFalse(note.deleted);
  }

  function test_CreateNoteRejectsEmptyContent() public {
    vm.expectRevert(ChainNote.EmptyContent.selector);
    chainNote.createNote("");
  }

  function test_CreateNoteRejectsContentOverLimit() public {
    string memory content = string(new bytes(501));

    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.ContentTooLong.selector, 501, 500)
    );
    chainNote.createNote(content);
  }

  function test_UpdateNotePreservesCreationTimeAndEmitsEvent() public {
    vm.warp(1_000);
    vm.prank(ALICE);
    uint256 noteId = chainNote.createNote("Before");

    vm.warp(2_000);
    vm.expectEmit(true, true, false, true, address(chainNote));
    emit NoteUpdated(noteId, ALICE, "After", 2_000);

    vm.prank(ALICE);
    chainNote.updateNote(noteId, "After");

    ChainNote.Note memory note = chainNote.getNote(noteId);
    assertEq(note.content, "After");
    assertEq(note.createdAt, 1_000);
    assertEq(note.updatedAt, 2_000);
  }

  function test_NonAuthorCannotUpdateNote() public {
    vm.prank(ALICE);
    uint256 noteId = chainNote.createNote("Alice's note");

    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.NotNoteAuthor.selector, noteId, BOB)
    );
    vm.prank(BOB);
    chainNote.updateNote(noteId, "Bob's edit");
  }

  function test_DeleteNoteHidesItFromMyNotesAndEmitsEvent() public {
    vm.prank(ALICE);
    uint256 noteId = chainNote.createNote("Delete me");

    vm.warp(2_000);
    vm.expectEmit(true, true, false, true, address(chainNote));
    emit NoteDeleted(noteId, ALICE, 2_000);

    vm.prank(ALICE);
    chainNote.deleteNote(noteId);

    ChainNote.Note memory deletedNote = chainNote.getNote(noteId);
    assertTrue(deletedNote.deleted);
    assertEq(deletedNote.updatedAt, 2_000);

    vm.prank(ALICE);
    ChainNote.Note[] memory activeNotes = chainNote.getMyNotes();
    assertEq(activeNotes.length, 0);
  }

  function test_NonAuthorCannotDeleteNote() public {
    vm.prank(ALICE);
    uint256 noteId = chainNote.createNote("Alice's note");

    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.NotNoteAuthor.selector, noteId, BOB)
    );
    vm.prank(BOB);
    chainNote.deleteNote(noteId);
  }

  function test_DeletedNoteCannotBeUpdatedOrDeletedAgain() public {
    vm.startPrank(ALICE);
    uint256 noteId = chainNote.createNote("Delete me");
    chainNote.deleteNote(noteId);

    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.NoteAlreadyDeleted.selector, noteId)
    );
    chainNote.updateNote(noteId, "Too late");

    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.NoteAlreadyDeleted.selector, noteId)
    );
    chainNote.deleteNote(noteId);
    vm.stopPrank();
  }

  function test_MultipleAuthorsOnlySeeTheirOwnActiveNotes() public {
    vm.startPrank(ALICE);
    chainNote.createNote("Alice one");
    chainNote.createNote("Alice two");
    vm.stopPrank();

    vm.prank(BOB);
    chainNote.createNote("Bob one");

    vm.prank(ALICE);
    ChainNote.Note[] memory aliceNotes = chainNote.getMyNotes();
    vm.prank(BOB);
    ChainNote.Note[] memory bobNotes = chainNote.getMyNotes();

    assertEq(aliceNotes.length, 2);
    assertEq(aliceNotes[0].author, ALICE);
    assertEq(aliceNotes[1].author, ALICE);
    assertEq(bobNotes.length, 1);
    assertEq(bobNotes[0].author, BOB);
  }

  function test_GetNoteRejectsUnknownId() public {
    vm.expectRevert(
      abi.encodeWithSelector(ChainNote.NoteNotFound.selector, 999)
    );
    chainNote.getNote(999);
  }
}
