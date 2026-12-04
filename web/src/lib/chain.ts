import "server-only";
import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  createWalletClient,
  http,
  keccak256,
  parseAbi,
  stringToHex,
  toHex,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { anvil, soneium, soneiumMinato } from "viem/chains";
import type { Split } from "./db/schema";

/** Keep in sync with contracts/src/TsuzukiLedger.sol. */
export const ledgerAbi = parseAbi([
  "function registerSeries(bytes32 seriesId, bytes32[] roles, uint16[] bps)",
  "function recordFunded(bytes32 seriesId, uint256 raisedYen, uint256 backers)",
  "function recordMilestone(bytes32 seriesId, uint8 next)",
  "function recordPayment(bytes32 seriesId, bytes32 paymentRef, uint8 kind, uint256 amountYen)",
  "function reversePayment(bytes32 paymentRef)",
  "function getSeries(bytes32 seriesId) view returns (uint8 milestone, uint256 grossYen, bytes32[] roles, uint16[] bps)",
  "function earnedYen(bytes32 seriesId, uint256 roleIndex) view returns (uint256)",
  "error NotRecorder()",
  "error BadSplit()",
  "error AlreadyRegistered(bytes32 seriesId)",
  "error UnknownSeries(bytes32 seriesId)",
  "error WrongMilestone(uint8 current, uint8 next)",
  "error DuplicatePayment(bytes32 paymentRef)",
  "error UnknownPayment(bytes32 paymentRef)",
  "error AlreadyReversed(bytes32 paymentRef)",
]);

export type ChainMilestone = "funded" | "filming_started" | "filming_finished" | "episodes_released";
const MILESTONE_INDEX: Record<ChainMilestone, number> = {
  funded: 1,
  filming_started: 2,
  filming_finished: 3,
  episodes_released: 4,
};

/** One onchain write. The outbox stores these as JSON. */
export type LedgerRecord =
  | { type: "registerSeries"; seriesId: string; splits: Split[] }
  | { type: "funded"; seriesId: string; raisedYen: number; backers: number }
  | { type: "milestone"; seriesId: string; milestone: Exclude<ChainMilestone, "funded"> }
  | { type: "payment"; seriesId: string; purchaseId: string; kind: "episode" | "pass"; amountYen: number }
  | { type: "reversal"; seriesId: string; purchaseId: string };

/** Onchain IDs are hashes of database IDs, so the chain shows no personal data. */
export const chainRef = (id: string) => keccak256(toHex(id));

const CHAINS = { [soneium.id]: soneium, [soneiumMinato.id]: soneiumMinato, [anvil.id]: anvil } as const;

function config() {
  const { CHAIN_ID, CHAIN_RPC_URL, LEDGER_ADDRESS, RECORDER_PRIVATE_KEY } = process.env;
  if (!CHAIN_RPC_URL || !LEDGER_ADDRESS) return null;
  const chain = CHAINS[Number(CHAIN_ID) as keyof typeof CHAINS];
  if (!chain) throw new Error(`Unsupported CHAIN_ID ${CHAIN_ID}`);
  const transport = http(CHAIN_RPC_URL);
  return {
    chain,
    address: LEDGER_ADDRESS as Hex,
    // Soneium makes a block every 2 s. The viem default (4 s) would double the wait for each receipt.
    publicClient: createPublicClient({ chain, transport, pollingInterval: 500 }),
    account: RECORDER_PRIVATE_KEY ? privateKeyToAccount(RECORDER_PRIVATE_KEY as Hex) : null,
    transport,
  };
}

export const chainEnabled = () => config() !== null;

export function explorerUrl(kind: "tx" | "address", value: string) {
  const c = config();
  const base = c?.chain.blockExplorers?.default.url;
  return base ? `${base}/${kind}/${value}` : null;
}

export const ledgerAddress = () => config()?.address ?? null;

function call(r: LedgerRecord) {
  switch (r.type) {
    case "registerSeries":
      return {
        functionName: "registerSeries",
        args: [chainRef(r.seriesId), r.splits.map((s) => stringToHex(s.role, { size: 32 })), r.splits.map((s) => s.bps)],
      } as const;
    case "funded":
      return { functionName: "recordFunded", args: [chainRef(r.seriesId), BigInt(r.raisedYen), BigInt(r.backers)] } as const;
    case "milestone":
      return { functionName: "recordMilestone", args: [chainRef(r.seriesId), MILESTONE_INDEX[r.milestone]] } as const;
    case "payment":
      return {
        functionName: "recordPayment",
        args: [chainRef(r.seriesId), chainRef(r.purchaseId), r.kind === "episode" ? 0 : 1, BigInt(r.amountYen)],
      } as const;
    case "reversal":
      return { functionName: "reversePayment", args: [chainRef(r.purchaseId)] } as const;
  }
}

/** Send one record and wait for the receipt. Throws on revert. */
export async function sendRecord(r: LedgerRecord): Promise<Hex> {
  const c = config();
  if (!c?.account) throw new Error("Chain is not configured (CHAIN_RPC_URL, LEDGER_ADDRESS, RECORDER_PRIVATE_KEY)");
  const wallet = createWalletClient({ chain: c.chain, transport: c.transport, account: c.account, pollingInterval: 500 });
  // Simulate first, so a revert gives a decoded error and costs no gas.
  const { request } = await c.publicClient.simulateContract({
    address: c.address,
    abi: ledgerAbi,
    account: c.account,
    ...call(r),
  } as Parameters<typeof c.publicClient.simulateContract>[0]);
  const hash = await wallet.writeContract(request);
  const receipt = await c.publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error(`Transaction ${hash} reverted`);
  return hash;
}

/** True when the revert means the record is already onchain, so a retry is not necessary. */
export function isAlreadyRecorded(err: unknown): boolean {
  if (!(err instanceof BaseError)) return false;
  const revert = err.walk((e) => e instanceof ContractFunctionRevertedError);
  if (!(revert instanceof ContractFunctionRevertedError)) return false;
  const name = revert.data?.errorName;
  if (name === "AlreadyRegistered" || name === "DuplicatePayment" || name === "AlreadyReversed") return true;
  if (name === "WrongMilestone") {
    const [current, next] = revert.data!.args as [number, number];
    return current >= next;
  }
  return false;
}

export async function readSeriesTotals(seriesId: string, roleCount: number) {
  const c = config();
  if (!c) return null;
  const ref = chainRef(seriesId);
  try {
    const [, gross] = await c.publicClient.readContract({ address: c.address, abi: ledgerAbi, functionName: "getSeries", args: [ref] });
    const earned = await Promise.all(
      Array.from({ length: roleCount }, (_, i) =>
        c.publicClient.readContract({ address: c.address, abi: ledgerAbi, functionName: "earnedYen", args: [ref, BigInt(i)] }),
      ),
    );
    return { grossYen: Number(gross), earnedYen: earned.map(Number) };
  } catch {
    return null; // Not registered yet, or the RPC is down. The page shows "pending".
  }
}
