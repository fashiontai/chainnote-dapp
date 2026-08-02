import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("ChainNoteModule", (m) => {
  const chainNote = m.contract("ChainNote");

  return { chainNote };
});
