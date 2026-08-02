import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { anyValue } from "@nomicfoundation/hardhat-viem-assertions/predicates";
import { network } from "hardhat";

describe("ChainNote", async function () {
  const { viem, networkHelpers } = await network.create();

  async function deployChainNote() {
    const [owner, alice, bob] = await viem.getWalletClients();
    const chainNote = await viem.deployContract("ChainNote");

    return { chainNote, owner, alice, bob };
  }

  it("supports the complete create, update, and delete flow", async function () {
    const { chainNote, alice } = await networkHelpers.loadFixture(deployChainNote);

    await viem.assertions.emitWithArgs(
      chainNote.write.createNote(["My first note"], { account: alice.account }),
      chainNote,
      "NoteCreated",
      [1n, alice.account.address, "My first note", anyValue],
    );

    await viem.assertions.emitWithArgs(
      chainNote.write.updateNote([1n, "My edited note"], {
        account: alice.account,
      }),
      chainNote,
      "NoteUpdated",
      [1n, alice.account.address, "My edited note", anyValue],
    );

    const activeNotes = await chainNote.read.getMyNotes({
      account: alice.account,
    });
    assert.equal(activeNotes.length, 1);
    assert.equal(activeNotes[0].content, "My edited note");
    assert.equal(
      activeNotes[0].author.toLowerCase(),
      alice.account.address.toLowerCase(),
    );

    await viem.assertions.emitWithArgs(
      chainNote.write.deleteNote([1n], { account: alice.account }),
      chainNote,
      "NoteDeleted",
      [1n, alice.account.address, anyValue],
    );

    const notesAfterDelete = await chainNote.read.getMyNotes({
      account: alice.account,
    });
    assert.equal(notesAfterDelete.length, 0);

    const deletedNote = await chainNote.read.getNote([1n]);
    assert.equal(deletedNote.deleted, true);
  });

  it("rejects changes made by a different wallet", async function () {
    const { chainNote, alice, bob } = await networkHelpers.loadFixture(deployChainNote);

    await chainNote.write.createNote(["Alice's note"], {
      account: alice.account,
    });

    await viem.assertions.revertWithCustomErrorWithArgs(
      chainNote.write.updateNote([1n, "Bob's edit"], {
        account: bob.account,
      }),
      chainNote,
      "NotNoteAuthor",
      [1n, bob.account.address],
    );

    await viem.assertions.revertWithCustomErrorWithArgs(
      chainNote.write.deleteNote([1n], { account: bob.account }),
      chainNote,
      "NotNoteAuthor",
      [1n, bob.account.address],
    );
  });
});
