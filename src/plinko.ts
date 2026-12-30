// Generated from plinko.rv32a - FlybyApp interface v0.1.0
// Generated from plinko.rv32a - FlybyRandomApp interface v0.1.0
// Generated from plinko.rv32a - Plinko interface v0.1.0
// DO NOT EDIT. Re-run codegen to update.

import * as __gh_protocol from "@thruputchain/protocol";
import * as __gh_protocol_utils from "@thruputchain/protocol/utils";
import * as __gh_contract_spec from "@thruputchain/contract-spec";
import * as __gh_client_contract from "@thruputchain/client/contract";

const __gh_s = __gh_contract_spec.contractSpecString;

const __gh_entrypoints = {
  FlybyApp: {
    v0_1: {
      flybyReceive: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("cfeea54a3b0857b7")),
      flybyRelease: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("309a240177029fe7")),
    },
  },
  FlybyRandomApp: {
    v0_1: {
      flybyRandom: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("9aaacdcf4a800fdf")),
    },
  },
  Plinko: {
    v0_1: {
      cancelDrop: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("278a73a4b0a9e1a8")),
      drop: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("27100e1110f8ff61")),
      initialize: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("21a57c588927ded5")),
      play: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("ba554f9b3b553060")),
      refill: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("c82f7fcff3ac2b4b")),
      settle: __gh_protocol.contractEntrypointID(__gh_protocol_utils.fromHex("d00a05a597e9b5bc")),
    },
  },
} as const;

export namespace flyby_engine {

  export namespace v0_1 {

    export type StellarAddress =
      { case: "Account"; value: readonly [__gh_client_contract.FixedBytes<32>] }
      | { case: "Contract"; value: readonly [__gh_client_contract.FixedBytes<32>] };
  }
}

export namespace plinko {

  export namespace v0_1 {

    export interface Config { "port": __gh_protocol.ContractAddress; "home": __gh_codegen.flyby_engine$v0_1$StellarAddress; "random": __gh_protocol.ContractAddress; }

    export interface Game { "player": __gh_protocol.ContractAddress; "balance": bigint; "best_mult": bigint; "drops": bigint; "dropping": boolean; "pending_stake": bigint; "pending_risk": bigint; "dropped_at": bigint; "last_bits": bigint; "last_slot": bigint; "last_mult": bigint; "last_payout": bigint; "last_seed": __gh_client_contract.FixedBytes<32>; "commits": bigint; }

    export type PlinkoError = 1n | 2n | 3n | 4n | 5n | 6n | 7n | 8n | 9n;

    export interface DropEvent extends __gh_client_contract.DecodedContractEvent<
      "DropEvent",
      { "delegation": bigint },
      { "risk": bigint; "bits": bigint; "slot": bigint; "mult": bigint; "payout": bigint; "balance": bigint; "drops": bigint; "best_mult": bigint }
    > {}

    export interface DropEventFilter {
      "delegation"?: __gh_client_contract.ContractEventFilterValue<bigint>;
    }
  }
}

export namespace FlybyApp {

  export namespace v0_1 {

    export interface FlybyReceiveArgs {
      delegation: bigint;
      app: __gh_codegen.flyby_engine$v0_1$StellarAddress;
      key: globalThis.Uint8Array;
      state: globalThis.Uint8Array;
      data: globalThis.Uint8Array;
    }
    export type FlybyReceiveResult = void;

    export interface FlybyReleaseArgs {
      delegation: bigint;
    }
    export type FlybyReleaseResult = void;

    export type DeclaredException = never;
    export type Exception = __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace FlybyRandomApp {

  export namespace v0_1 {

    export interface FlybyRandomArgs {
      tag: bigint;
      value: __gh_client_contract.FixedBytes<32>;
    }
    export type FlybyRandomResult = void;

    export type DeclaredException = never;
    export type Exception = __gh_client_contract.ContractException<DeclaredException>;
  }
}

export namespace Plinko {

  export namespace v0_1 {

    export interface CancelDropArgs {
      delegation: bigint;
    }
    export type CancelDropResult = void;

    export interface DropArgs {
      delegation: bigint;
      stake: bigint;
      risk: bigint;
      seed: __gh_client_contract.FixedBytes<32>;
    }
    export type DropResult = void;

    export interface InitializeArgs {
      config: __gh_codegen.plinko$v0_1$Config;
    }
    export type InitializeResult = void;

    export interface PlayArgs {
      delegation: bigint;
    }
    export type PlayResult = __gh_codegen.plinko$v0_1$Game | null;

    export interface RefillArgs {
      delegation: bigint;
    }
    export type RefillResult = void;

    export interface SettleArgs {
      delegation: bigint;
    }
    export type SettleResult = void;

    export type DeclaredException =
      {
        kind: "declared";
        name: "PlinkoError";
        selector: 0x801f010dcaf76364n;
        value: __gh_codegen.plinko$v0_1$PlinkoError;
      };
    export type Exception = __gh_client_contract.ContractException<DeclaredException>;
  }
}

export const spec: __gh_client_contract.ContractSpec = {
  interfaces: [
    {
      name: __gh_s("FlybyApp"),
      vers: __gh_s("0.1.0"),
      throws: [
      ],
      methods: [
        {
          name: __gh_s("flyby_receive"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
            { name: __gh_s("app"), ty: { v: __gh_contract_spec.ContractTypeKind.Named, named: { name: { crate_name: __gh_s("flyby-engine"), major: __gh_s("0.1"), module_path: __gh_s("flyby_engine"), declared: __gh_s("StellarAddress") }, args: [] } } },
            { name: __gh_s("key"), ty: { v: __gh_contract_spec.ContractTypeKind.Vector, vector: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, max_len: 128n } } },
            { name: __gh_s("state"), ty: { v: __gh_contract_spec.ContractTypeKind.Vector, vector: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, max_len: 4096n } } },
            { name: __gh_s("data"), ty: { v: __gh_contract_spec.ContractTypeKind.Vector, vector: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, max_len: 768n } } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
        {
          name: __gh_s("flyby_release"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("FlybyRandomApp"),
      vers: __gh_s("0.1.0"),
      throws: [
      ],
      methods: [
        {
          name: __gh_s("flyby_random"),
          args: [
            { name: __gh_s("tag"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
            { name: __gh_s("value"), ty: { v: __gh_contract_spec.ContractTypeKind.Array, array: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, len: 32n } } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: __gh_client_contract.ContractMethodEffect.EffectStateChanging,
        },
      ],
    },
    {
      name: __gh_s("Plinko"),
      vers: __gh_s("0.1.0"),
      throws: [
        { selector: 0x801f010dcaf76364n, ty: { v: __gh_contract_spec.ContractTypeKind.Named, named: { name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("PlinkoError") }, args: [] } } },
      ],
      methods: [
        {
          name: __gh_s("cancel_drop"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("drop"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
            { name: __gh_s("stake"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
            { name: __gh_s("risk"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
            { name: __gh_s("seed"), ty: { v: __gh_contract_spec.ContractTypeKind.Array, array: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, len: 32n } } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("initialize"),
          args: [
            { name: __gh_s("config"), ty: { v: __gh_contract_spec.ContractTypeKind.Named, named: { name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("Config") }, args: [] } } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("play"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Option, option_inner: { v: __gh_contract_spec.ContractTypeKind.Named, named: { name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("Game") }, args: [] } } },
          effect: null,
        },
        {
          name: __gh_s("refill"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
        {
          name: __gh_s("settle"),
          args: [
            { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          ],
          return_type: { v: __gh_contract_spec.ContractTypeKind.Void },
          effect: null,
        },
      ],
    },
  ],
  type_defs: [
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefUnion,
      union_def: {
        name: { crate_name: __gh_s("flyby-engine"), major: __gh_s("0.1"), module_path: __gh_s("flyby_engine"), declared: __gh_s("StellarAddress") },
        type_params: [],
        cases: [
          {
            name: __gh_s("Account"),
            discriminant: 0n,
            case_type: { v: __gh_contract_spec.ContractUnionCaseKind.UnionCaseTuple, tuple: [{ v: __gh_contract_spec.ContractTypeKind.Array, array: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, len: 32n } }] },
          },
          {
            name: __gh_s("Contract"),
            discriminant: 1n,
            case_type: { v: __gh_contract_spec.ContractUnionCaseKind.UnionCaseTuple, tuple: [{ v: __gh_contract_spec.ContractTypeKind.Array, array: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, len: 32n } }] },
          },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefStruct,
      struct_def: {
        name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("Config") },
        type_params: [],
        fields: [
          { name: __gh_s("port"), ty: { v: __gh_contract_spec.ContractTypeKind.Address } },
          { name: __gh_s("home"), ty: { v: __gh_contract_spec.ContractTypeKind.Named, named: { name: { crate_name: __gh_s("flyby-engine"), major: __gh_s("0.1"), module_path: __gh_s("flyby_engine"), declared: __gh_s("StellarAddress") }, args: [] } } },
          { name: __gh_s("random"), ty: { v: __gh_contract_spec.ContractTypeKind.Address } },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefStruct,
      struct_def: {
        name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("Game") },
        type_params: [],
        fields: [
          { name: __gh_s("player"), ty: { v: __gh_contract_spec.ContractTypeKind.Address } },
          { name: __gh_s("balance"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          { name: __gh_s("best_mult"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("drops"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("dropping"), ty: { v: __gh_contract_spec.ContractTypeKind.Bool } },
          { name: __gh_s("pending_stake"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          { name: __gh_s("pending_risk"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("dropped_at"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          { name: __gh_s("last_bits"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("last_slot"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("last_mult"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
          { name: __gh_s("last_payout"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
          { name: __gh_s("last_seed"), ty: { v: __gh_contract_spec.ContractTypeKind.Array, array: { element: { v: __gh_contract_spec.ContractTypeKind.U8 }, len: 32n } } },
          { name: __gh_s("commits"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        ],
      },
    },
    {
      v: __gh_contract_spec.ContractTypeDefKind.TypeDefEnum,
      enum_def: {
        name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("PlinkoError") },
        variants: [
          { name: __gh_s("AlreadyInitialized"), value: 1n },
          { name: __gh_s("NotAllowed"), value: 2n },
          { name: __gh_s("Stranger"), value: 3n },
          { name: __gh_s("NotHere"), value: 4n },
          { name: __gh_s("BadState"), value: 5n },
          { name: __gh_s("StillDropping"), value: 6n },
          { name: __gh_s("InvalidStake"), value: 7n },
          { name: __gh_s("InsufficientBalance"), value: 8n },
          { name: __gh_s("NotLost"), value: 9n },
        ],
      },
    },
  ],
  events: [
    {
      name: { crate_name: __gh_s("plinko"), major: __gh_s("0.1"), module_path: __gh_s("plinko"), declared: __gh_s("DropEvent") },
      signature: __gh_protocol.topic(__gh_protocol_utils.fromHex("07f75a084ba665a01213c1935f32a7d5e41d8b91eb49389a743ff3603bf4761c")),
      topics: [
        { name: __gh_s("delegation"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
      ],
      fields: [
        { name: __gh_s("risk"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        { name: __gh_s("bits"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        { name: __gh_s("slot"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        { name: __gh_s("mult"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        { name: __gh_s("payout"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
        { name: __gh_s("balance"), ty: { v: __gh_contract_spec.ContractTypeKind.U64 } },
        { name: __gh_s("drops"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
        { name: __gh_s("best_mult"), ty: { v: __gh_contract_spec.ContractTypeKind.U32 } },
      ],
    },
  ],
};

const __gh_codecs = __gh_client_contract.createContractCodecContext(spec.type_defs);

export const FlybyApp = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    flybyReceive: __gh_client_contract.defineContractMethod<
      FlybyApp.v0_1.FlybyReceiveArgs,
      FlybyApp.v0_1.FlybyReceiveResult,
      FlybyApp.v0_1.DeclaredException
    >({
      interfaceName: "FlybyApp",
      interfaceVersion: "0.1.0",
      abiName: "flyby_receive",
      publicName: "flybyReceive",
      entrypoint: __gh_entrypoints.FlybyApp.v0_1.flybyReceive,
      effect: spec.interfaces[0]!.methods[0]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[0]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "app",
          publicName: "app",
          type: spec.interfaces[0]!.methods[0]!.args[1]!.ty,
        },
        {
          abiName: "key",
          publicName: "key",
          type: spec.interfaces[0]!.methods[0]!.args[2]!.ty,
        },
        {
          abiName: "state",
          publicName: "state",
          type: spec.interfaces[0]!.methods[0]!.args[3]!.ty,
        },
        {
          abiName: "data",
          publicName: "data",
          type: spec.interfaces[0]!.methods[0]!.args[4]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[0]!.return_type,
      throws: [
      ],
      codecs: __gh_codecs,
    }),
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    flybyRelease: __gh_client_contract.defineContractMethod<
      FlybyApp.v0_1.FlybyReleaseArgs,
      FlybyApp.v0_1.FlybyReleaseResult,
      FlybyApp.v0_1.DeclaredException
    >({
      interfaceName: "FlybyApp",
      interfaceVersion: "0.1.0",
      abiName: "flyby_release",
      publicName: "flybyRelease",
      entrypoint: __gh_entrypoints.FlybyApp.v0_1.flybyRelease,
      effect: spec.interfaces[0]!.methods[1]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[0]!.methods[1]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[0]!.methods[1]!.return_type,
      throws: [
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const FlybyRandomApp = {
  v0_1: {
    /** Declared effect: stateChanging. Author declaration; not compiler/runtime enforced. */
    flybyRandom: __gh_client_contract.defineContractMethod<
      FlybyRandomApp.v0_1.FlybyRandomArgs,
      FlybyRandomApp.v0_1.FlybyRandomResult,
      FlybyRandomApp.v0_1.DeclaredException
    >({
      interfaceName: "FlybyRandomApp",
      interfaceVersion: "0.1.0",
      abiName: "flyby_random",
      publicName: "flybyRandom",
      entrypoint: __gh_entrypoints.FlybyRandomApp.v0_1.flybyRandom,
      effect: spec.interfaces[1]!.methods[0]!.effect,
      args: [
        {
          abiName: "tag",
          publicName: "tag",
          type: spec.interfaces[1]!.methods[0]!.args[0]!.ty,
        },
        {
          abiName: "value",
          publicName: "value",
          type: spec.interfaces[1]!.methods[0]!.args[1]!.ty,
        },
      ],
      returnType: spec.interfaces[1]!.methods[0]!.return_type,
      throws: [
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const Plinko = {
  v0_1: {
    cancelDrop: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.CancelDropArgs,
      Plinko.v0_1.CancelDropResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "cancel_drop",
      publicName: "cancelDrop",
      entrypoint: __gh_entrypoints.Plinko.v0_1.cancelDrop,
      effect: spec.interfaces[2]!.methods[0]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[2]!.methods[0]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[0]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    drop: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.DropArgs,
      Plinko.v0_1.DropResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "drop",
      publicName: "drop",
      entrypoint: __gh_entrypoints.Plinko.v0_1.drop,
      effect: spec.interfaces[2]!.methods[1]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[2]!.methods[1]!.args[0]!.ty,
        },
        {
          abiName: "stake",
          publicName: "stake",
          type: spec.interfaces[2]!.methods[1]!.args[1]!.ty,
        },
        {
          abiName: "risk",
          publicName: "risk",
          type: spec.interfaces[2]!.methods[1]!.args[2]!.ty,
        },
        {
          abiName: "seed",
          publicName: "seed",
          type: spec.interfaces[2]!.methods[1]!.args[3]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[1]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    initialize: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.InitializeArgs,
      Plinko.v0_1.InitializeResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "initialize",
      publicName: "initialize",
      entrypoint: __gh_entrypoints.Plinko.v0_1.initialize,
      effect: spec.interfaces[2]!.methods[2]!.effect,
      args: [
        {
          abiName: "config",
          publicName: "config",
          type: spec.interfaces[2]!.methods[2]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[2]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    play: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.PlayArgs,
      Plinko.v0_1.PlayResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "play",
      publicName: "play",
      entrypoint: __gh_entrypoints.Plinko.v0_1.play,
      effect: spec.interfaces[2]!.methods[3]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[2]!.methods[3]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[3]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    refill: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.RefillArgs,
      Plinko.v0_1.RefillResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "refill",
      publicName: "refill",
      entrypoint: __gh_entrypoints.Plinko.v0_1.refill,
      effect: spec.interfaces[2]!.methods[4]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[2]!.methods[4]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[4]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
    settle: __gh_client_contract.defineContractMethod<
      Plinko.v0_1.SettleArgs,
      Plinko.v0_1.SettleResult,
      Plinko.v0_1.DeclaredException
    >({
      interfaceName: "Plinko",
      interfaceVersion: "0.1.0",
      abiName: "settle",
      publicName: "settle",
      entrypoint: __gh_entrypoints.Plinko.v0_1.settle,
      effect: spec.interfaces[2]!.methods[5]!.effect,
      args: [
        {
          abiName: "delegation",
          publicName: "delegation",
          type: spec.interfaces[2]!.methods[5]!.args[0]!.ty,
        },
      ],
      returnType: spec.interfaces[2]!.methods[5]!.return_type,
      throws: [
        {
          selector: 0x801f010dcaf76364n,
          name: "PlinkoError",
          type: spec.interfaces[2]!.throws[0]!.ty,
        },
      ],
      codecs: __gh_codecs,
    }),
  },
} as const;

export const plinko = {
  v0_1: {
    DropEvent: __gh_client_contract.defineContractEvent<
      "DropEvent",
      plinko.v0_1.DropEvent["topics"],
      plinko.v0_1.DropEvent["fields"],
      plinko.v0_1.DropEventFilter
    >({
      name: "DropEvent",
      signature: spec.events[0]!.signature,
      topics: [
        {
          name: "delegation",
          type: spec.events[0]!.topics[0]!.ty,
          representation: "u64",
        },
      ],
      fields: [
        { name: "risk", type: spec.events[0]!.fields[0]!.ty },
        { name: "bits", type: spec.events[0]!.fields[1]!.ty },
        { name: "slot", type: spec.events[0]!.fields[2]!.ty },
        { name: "mult", type: spec.events[0]!.fields[3]!.ty },
        { name: "payout", type: spec.events[0]!.fields[4]!.ty },
        { name: "balance", type: spec.events[0]!.fields[5]!.ty },
        { name: "drops", type: spec.events[0]!.fields[6]!.ty },
        { name: "best_mult", type: spec.events[0]!.fields[7]!.ty },
      ],
      codecs: __gh_codecs,
    }),
    PlinkoError: {
      "AlreadyInitialized": 1n,
      "NotAllowed": 2n,
      "Stranger": 3n,
      "NotHere": 4n,
      "BadState": 5n,
      "StillDropping": 6n,
      "InvalidStake": 7n,
      "InsufficientBalance": 8n,
      "NotLost": 9n,
    },
  },
} as const;

export type FlybyAppEvent = plinko.v0_1.DropEvent;

export function decodeEvent(__gh_event: { topics: globalThis.Uint8Array[]; data: globalThis.Uint8Array }): FlybyAppEvent | null {
  return plinko.v0_1.DropEvent.decode(__gh_event);
}

// The types the namespaces above refer to, under names no declaration can capture.
export namespace __gh_codegen {
  export type flyby_engine$v0_1$StellarAddress = flyby_engine.v0_1.StellarAddress;
  export type plinko$v0_1$Config = plinko.v0_1.Config;
  export type plinko$v0_1$Game = plinko.v0_1.Game;
  export type plinko$v0_1$PlinkoError = plinko.v0_1.PlinkoError;
}
