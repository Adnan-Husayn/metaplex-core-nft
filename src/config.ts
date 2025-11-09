import * as dotenv from "dotenv";
dotenv.config();

export const config = {
  privateKey: process.env.PRIVATE_KEY || "",
  network: process.env.NETWORK || "devnet",
  rpcEndpoint:
    process.env.NETWORK === "mainnet-beta"
      ? "https://api.mainnet-beta.solana.com"
      : "https://api.devnet.solana.com",
};

if (!config.privateKey) {
  throw new Error("PRIVATE_KEY not found in .env file");
}
