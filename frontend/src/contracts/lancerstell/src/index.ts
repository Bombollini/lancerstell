import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
// export * from " @stellar/stellar-sdk;
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CBHV5CY7M4JDW6LRHJ7CZTAG7LZZE2OA6CWTI2GCFHMV5SCFBEY54DTR",
  }
} as const


export interface Bid {
  freelancer: string;
  hourly_rate: i128;
  price: i128;
  project_id: u32;
}

export type DataKey = {tag: "Project", values: readonly [u32]} | {tag: "Bid", values: readonly [u32, string]} | {tag: "BidList", values: readonly [u32]} | {tag: "Counter", values: void};


export interface Project {
  budget: i128;
  client: string;
  description: string;
  hourly_rate: i128;
  id: u32;
  selected_freelancer: Option<string>;
  state: ProjectState;
  title: string;
  token: string;
  total_hours_approved: u32;
  total_hours_logged: u32;
}

export enum ProjectState {
  Open = 0,
  InProgress = 1,
  Completed = 2,
  Canceled = 3,
}

export interface Client {
  /**
   * Construct and simulate a get_bid transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Get a specific bid
   */
  get_bid: ({project_id, freelancer}: {project_id: u32, freelancer: string}, options?: MethodOptions) => Promise<AssembledTransaction<Bid>>

  /**
   * Construct and simulate a log_hours transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Log hours worked by the freelancer
   */
  log_hours: ({project_id, freelancer, hours}: {project_id: u32, freelancer: string, hours: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a accept_bid transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Client accepts a bid, which acts as Escrow Deposit.
   * The contract pulls funds from the Client to the Contract balance.
   */
  accept_bid: ({project_id, client, freelancer}: {project_id: u32, client: string, freelancer: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a submit_bid transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Submit a bid for a project
   */
  submit_bid: ({project_id, freelancer, price, hourly_rate}: {project_id: u32, freelancer: string, price: i128, hourly_rate: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_bidders transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Get all bidders for a project
   */
  get_bidders: ({project_id}: {project_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Array<string>>>

  /**
   * Construct and simulate a get_project transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Get a project by ID
   */
  get_project: ({project_id}: {project_id: u32}, options?: MethodOptions) => Promise<AssembledTransaction<Project>>

  /**
   * Construct and simulate a create_project transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Initialize a new project and return its generated ID
   */
  create_project: ({client, title, description, budget, token}: {client: string, title: string, description: string, budget: i128, token: string}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a mark_completed transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Mark project as completed
   */
  mark_completed: ({project_id, client}: {project_id: u32, client: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_project_count transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Get total number of projects created
   */
  get_project_count: (options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a approve_and_pay_hours transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Client approves logged hours, releasing payment from Escrow
   */
  approve_and_pay_hours: ({project_id, client, hours}: {project_id: u32, client: string, hours: u32}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy(null, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAAA0JpZAAAAAAEAAAAAAAAAApmcmVlbGFuY2VyAAAAAAATAAAAAAAAAAtob3VybHlfcmF0ZQAAAAALAAAAAAAAAAVwcmljZQAAAAAAAAsAAAAAAAAACnByb2plY3RfaWQAAAAAAAQ=",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAABAAAAAEAAAAAAAAAB1Byb2plY3QAAAAAAQAAAAQAAAABAAAAAAAAAANCaWQAAAAAAgAAAAQAAAATAAAAAQAAAAAAAAAHQmlkTGlzdAAAAAABAAAABAAAAAAAAAAAAAAAB0NvdW50ZXIA",
        "AAAAAQAAAAAAAAAAAAAAB1Byb2plY3QAAAAACwAAAAAAAAAGYnVkZ2V0AAAAAAALAAAAAAAAAAZjbGllbnQAAAAAABMAAAAAAAAAC2Rlc2NyaXB0aW9uAAAAABAAAAAAAAAAC2hvdXJseV9yYXRlAAAAAAsAAAAAAAAAAmlkAAAAAAAEAAAAAAAAABNzZWxlY3RlZF9mcmVlbGFuY2VyAAAAA+gAAAATAAAAAAAAAAVzdGF0ZQAAAAAAB9AAAAAMUHJvamVjdFN0YXRlAAAAAAAAAAV0aXRsZQAAAAAAABAAAAAAAAAABXRva2VuAAAAAAAAEwAAAAAAAAAUdG90YWxfaG91cnNfYXBwcm92ZWQAAAAEAAAAAAAAABJ0b3RhbF9ob3Vyc19sb2dnZWQAAAAAAAQ=",
        "AAAAAwAAAAAAAAAAAAAADFByb2plY3RTdGF0ZQAAAAQAAAAAAAAABE9wZW4AAAAAAAAAAAAAAApJblByb2dyZXNzAAAAAAABAAAAAAAAAAlDb21wbGV0ZWQAAAAAAAACAAAAAAAAAAhDYW5jZWxlZAAAAAM=",
        "AAAAAAAAABJHZXQgYSBzcGVjaWZpYyBiaWQAAAAAAAdnZXRfYmlkAAAAAAIAAAAAAAAACnByb2plY3RfaWQAAAAAAAQAAAAAAAAACmZyZWVsYW5jZXIAAAAAABMAAAABAAAH0AAAAANCaWQA",
        "AAAAAAAAACJMb2cgaG91cnMgd29ya2VkIGJ5IHRoZSBmcmVlbGFuY2VyAAAAAAAJbG9nX2hvdXJzAAAAAAAAAwAAAAAAAAAKcHJvamVjdF9pZAAAAAAABAAAAAAAAAAKZnJlZWxhbmNlcgAAAAAAEwAAAAAAAAAFaG91cnMAAAAAAAAEAAAAAA==",
        "AAAAAAAAAHVDbGllbnQgYWNjZXB0cyBhIGJpZCwgd2hpY2ggYWN0cyBhcyBFc2Nyb3cgRGVwb3NpdC4KVGhlIGNvbnRyYWN0IHB1bGxzIGZ1bmRzIGZyb20gdGhlIENsaWVudCB0byB0aGUgQ29udHJhY3QgYmFsYW5jZS4AAAAAAAAKYWNjZXB0X2JpZAAAAAAAAwAAAAAAAAAKcHJvamVjdF9pZAAAAAAABAAAAAAAAAAGY2xpZW50AAAAAAATAAAAAAAAAApmcmVlbGFuY2VyAAAAAAATAAAAAA==",
        "AAAAAAAAABpTdWJtaXQgYSBiaWQgZm9yIGEgcHJvamVjdAAAAAAACnN1Ym1pdF9iaWQAAAAAAAQAAAAAAAAACnByb2plY3RfaWQAAAAAAAQAAAAAAAAACmZyZWVsYW5jZXIAAAAAABMAAAAAAAAABXByaWNlAAAAAAAACwAAAAAAAAALaG91cmx5X3JhdGUAAAAACwAAAAA=",
        "AAAAAAAAAB1HZXQgYWxsIGJpZGRlcnMgZm9yIGEgcHJvamVjdAAAAAAAAAtnZXRfYmlkZGVycwAAAAABAAAAAAAAAApwcm9qZWN0X2lkAAAAAAAEAAAAAQAAA+oAAAAT",
        "AAAAAAAAABNHZXQgYSBwcm9qZWN0IGJ5IElEAAAAAAtnZXRfcHJvamVjdAAAAAABAAAAAAAAAApwcm9qZWN0X2lkAAAAAAAEAAAAAQAAB9AAAAAHUHJvamVjdAA=",
        "AAAAAAAAADRJbml0aWFsaXplIGEgbmV3IHByb2plY3QgYW5kIHJldHVybiBpdHMgZ2VuZXJhdGVkIElEAAAADmNyZWF0ZV9wcm9qZWN0AAAAAAAFAAAAAAAAAAZjbGllbnQAAAAAABMAAAAAAAAABXRpdGxlAAAAAAAAEAAAAAAAAAALZGVzY3JpcHRpb24AAAAAEAAAAAAAAAAGYnVkZ2V0AAAAAAALAAAAAAAAAAV0b2tlbgAAAAAAABMAAAABAAAABA==",
        "AAAAAAAAABlNYXJrIHByb2plY3QgYXMgY29tcGxldGVkAAAAAAAADm1hcmtfY29tcGxldGVkAAAAAAACAAAAAAAAAApwcm9qZWN0X2lkAAAAAAAEAAAAAAAAAAZjbGllbnQAAAAAABMAAAAA",
        "AAAAAAAAACRHZXQgdG90YWwgbnVtYmVyIG9mIHByb2plY3RzIGNyZWF0ZWQAAAARZ2V0X3Byb2plY3RfY291bnQAAAAAAAAAAAAAAQAAAAQ=",
        "AAAAAAAAADtDbGllbnQgYXBwcm92ZXMgbG9nZ2VkIGhvdXJzLCByZWxlYXNpbmcgcGF5bWVudCBmcm9tIEVzY3JvdwAAAAAVYXBwcm92ZV9hbmRfcGF5X2hvdXJzAAAAAAAAAwAAAAAAAAAKcHJvamVjdF9pZAAAAAAABAAAAAAAAAAGY2xpZW50AAAAAAATAAAAAAAAAAVob3VycwAAAAAAAAQAAAAA" ]),
      options
    )
  }
  public readonly fromJSON = {
    get_bid: this.txFromJSON<Bid>,
        log_hours: this.txFromJSON<null>,
        accept_bid: this.txFromJSON<null>,
        submit_bid: this.txFromJSON<null>,
        get_bidders: this.txFromJSON<Array<string>>,
        get_project: this.txFromJSON<Project>,
        create_project: this.txFromJSON<u32>,
        mark_completed: this.txFromJSON<null>,
        get_project_count: this.txFromJSON<u32>,
        approve_and_pay_hours: this.txFromJSON<null>
  }
}