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
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}


export const networks = {
  testnet: {
    networkPassphrase: "Test SDF Network ; September 2015",
    contractId: "CA3EOHPZC6NBY6B64CGBCTEP5CN2K7GWBNR7B5FQ5ZSSKI2MKHNINIAN",
  }
} as const


export interface Bid {
  freelancer: string;
  price: i128;
  project_id: u32;
}

export type DataKey = {tag: "Project", values: readonly [u32]} | {tag: "Bid", values: readonly [u32, string]} | {tag: "Counter", values: void};


export interface Project {
  budget: i128;
  client: string;
  description: string;
  id: u32;
  selected_freelancer: Option<string>;
  state: ProjectState;
  title: string;
  token: string;
}

export enum ProjectState {
  Open = 0,
  InProgress = 1,
  Completed = 2,
  Canceled = 3,
}

export interface Client {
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
  submit_bid: ({project_id, freelancer, price}: {project_id: u32, freelancer: string, price: i128}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a create_project transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Initialize a new project and return its generated ID
   */
  create_project: ({client, title, description, budget, token}: {client: string, title: string, description: string, budget: i128, token: string}, options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a mark_completed transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Mark project as completed and release funds to Freelancer
   */
  mark_completed: ({project_id, client}: {project_id: u32, client: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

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
      new ContractSpec([ "AAAAAQAAAAAAAAAAAAAAA0JpZAAAAAADAAAAAAAAAApmcmVlbGFuY2VyAAAAAAATAAAAAAAAAAVwcmljZQAAAAAAAAsAAAAAAAAACnByb2plY3RfaWQAAAAAAAQ=",
        "AAAAAgAAAAAAAAAAAAAAB0RhdGFLZXkAAAAAAwAAAAEAAAAAAAAAB1Byb2plY3QAAAAAAQAAAAQAAAABAAAAAAAAAANCaWQAAAAAAgAAAAQAAAATAAAAAAAAAAAAAAAHQ291bnRlcgA=",
        "AAAAAQAAAAAAAAAAAAAAB1Byb2plY3QAAAAACAAAAAAAAAAGYnVkZ2V0AAAAAAALAAAAAAAAAAZjbGllbnQAAAAAABMAAAAAAAAAC2Rlc2NyaXB0aW9uAAAAABAAAAAAAAAAAmlkAAAAAAAEAAAAAAAAABNzZWxlY3RlZF9mcmVlbGFuY2VyAAAAA+gAAAATAAAAAAAAAAVzdGF0ZQAAAAAAB9AAAAAMUHJvamVjdFN0YXRlAAAAAAAAAAV0aXRsZQAAAAAAABAAAAAAAAAABXRva2VuAAAAAAAAEw==",
        "AAAAAwAAAAAAAAAAAAAADFByb2plY3RTdGF0ZQAAAAQAAAAAAAAABE9wZW4AAAAAAAAAAAAAAApJblByb2dyZXNzAAAAAAABAAAAAAAAAAlDb21wbGV0ZWQAAAAAAAACAAAAAAAAAAhDYW5jZWxlZAAAAAM=",
        "AAAAAAAAAHVDbGllbnQgYWNjZXB0cyBhIGJpZCwgd2hpY2ggYWN0cyBhcyBFc2Nyb3cgRGVwb3NpdC4KVGhlIGNvbnRyYWN0IHB1bGxzIGZ1bmRzIGZyb20gdGhlIENsaWVudCB0byB0aGUgQ29udHJhY3QgYmFsYW5jZS4AAAAAAAAKYWNjZXB0X2JpZAAAAAAAAwAAAAAAAAAKcHJvamVjdF9pZAAAAAAABAAAAAAAAAAGY2xpZW50AAAAAAATAAAAAAAAAApmcmVlbGFuY2VyAAAAAAATAAAAAA==",
        "AAAAAAAAABpTdWJtaXQgYSBiaWQgZm9yIGEgcHJvamVjdAAAAAAACnN1Ym1pdF9iaWQAAAAAAAMAAAAAAAAACnByb2plY3RfaWQAAAAAAAQAAAAAAAAACmZyZWVsYW5jZXIAAAAAABMAAAAAAAAABXByaWNlAAAAAAAACwAAAAA=",
        "AAAAAAAAADRJbml0aWFsaXplIGEgbmV3IHByb2plY3QgYW5kIHJldHVybiBpdHMgZ2VuZXJhdGVkIElEAAAADmNyZWF0ZV9wcm9qZWN0AAAAAAAFAAAAAAAAAAZjbGllbnQAAAAAABMAAAAAAAAABXRpdGxlAAAAAAAAEAAAAAAAAAALZGVzY3JpcHRpb24AAAAAEAAAAAAAAAAGYnVkZ2V0AAAAAAALAAAAAAAAAAV0b2tlbgAAAAAAABMAAAABAAAABA==",
        "AAAAAAAAADlNYXJrIHByb2plY3QgYXMgY29tcGxldGVkIGFuZCByZWxlYXNlIGZ1bmRzIHRvIEZyZWVsYW5jZXIAAAAAAAAObWFya19jb21wbGV0ZWQAAAAAAAIAAAAAAAAACnByb2plY3RfaWQAAAAAAAQAAAAAAAAABmNsaWVudAAAAAAAEwAAAAA=" ]),
      options
    )
  }
  public readonly fromJSON = {
    accept_bid: this.txFromJSON<null>,
        submit_bid: this.txFromJSON<null>,
        create_project: this.txFromJSON<u32>,
        mark_completed: this.txFromJSON<null>
  }
}