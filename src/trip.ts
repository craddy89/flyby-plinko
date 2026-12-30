// Plinko / 10ms session trip: Stellar owner account + Flyby player session key.

import {
  addressOf,
  clientOptions,
  engineAddress,
  type Flyby,
  friendbot,
  gas,
  openRpc,
  randomSeed,
  run,
  type StellarSigner,
  until,
} from "@flyby/sdk";
import { Client as StellarPlinko, type Place } from "@flyby/sdk/bindings/stellar/plinko/index.js";
import { Address, Keypair } from "@stellar/stellar-sdk";
import { bringHome, recordOf, standing, stillThere } from "../../lent.ts";
import { send } from "../../send.ts";
import { fund } from "../../storage.ts";
import { Plinko, type plinko } from "./plinko.ts";

const { play, drop, refill, settle, cancelDrop } = Plinko.v0_1;

export type GameState = plinko.v0_1.Game;
export type LeaderPlace = Place;

export class Trip {
  delegation?: bigint;
  readonly flyby;
  readonly contracts;
  readonly owner;
  readonly key;
  readonly player;
  readonly userAddress: string;
  #funded?: Promise<void>;
  #ready?: Promise<void>;
  #app;
  #home;

  constructor(
    flyby: Flyby,
    contracts: { home: string; app: string },
    owner: Keypair | StellarSigner = Keypair.random(),
    key = crypto.getRandomValues(new Uint8Array(32)),
  ) {
    this.flyby = flyby;
    this.contracts = contracts;
    this.owner = owner;
    this.key = key;
    const { network } = flyby.status;
    this.userAddress = addressOf(owner);
    this.player = flyby.wallet(key);
    this.#app = engineAddress(contracts.app);
    this.#home = new StellarPlinko({
      ...clientOptions(network, owner),
      contractId: contracts.home,
    });
  }

  fund() {
    return (this.#funded ??= fund(this.flyby, this.player.account.address).catch((e) => {
      this.#funded = undefined;
      throw e;
    }));
  }

  prepare() {
    return (this.#ready ??= this.#prepare().catch((e) => {
      this.#ready = undefined;
      throw e;
    }));
  }

  async #prepare() {
    const { network } = this.flyby.status;
    const making = openRpc(network)
      .getAccount(this.userAddress)
      .then(() => true, () => friendbot(network, this.userAddress).then(() => false));
    const [exists] = await Promise.all([making, this.fund()]);
    if (exists) await this.bringHome();
  }

  async handOver() {
    if (await this.resume()) return;
    const id = await this.#delegate();
    await this.flyby.arrived(id);
    this.delegation = id;
  }

  async resume() {
    const there = await stillThere(this.flyby, this.contracts.app, () => this.#record());
    if (there !== undefined) this.delegation = there;
    return there !== undefined;
  }

  drop(stakeHundredths: bigint, risk: bigint) {
    return this.#play(
      drop.invocation(this.#app, gas(), {
        ...this.#which,
        stake: stakeHundredths,
        risk,
        seed: randomSeed(),
      }),
    );
  }

  refill() {
    return this.#play(refill.invocation(this.#app, gas(), this.#which));
  }

  cancelDrop() {
    return this.#play(cancelDrop.invocation(this.#app, gas(), this.#which));
  }

  async state(): Promise<{ game: GameState | null; blockHeight: bigint }> {
    const res = await play.view({
      client: this.flyby.client,
      address: this.#app,
      args: this.#which,
    });
    return { game: res.value, blockHeight: res.stateBlockHeight };
  }

  async stellarScore() {
    return (await this.#home.score({ user: this.userAddress })).result.unwrap();
  }

  async table(): Promise<LeaderPlace[]> {
    return (await this.#home.table()).result;
  }

  async settle() {
    const commits = async () => (await this.state()).game?.commits;
    const before = await commits();
    await this.#play(settle.invocation(this.#app, gas(), this.#which));
    await until(1000, async () => (await commits()) !== before);
    return this.stellarScore();
  }

  async isAway() {
    return Boolean(await this.#record());
  }

  async loan() {
    return standing(this.flyby.status.network, await this.#record());
  }

  async bringHome() {
    const ask = async () => send(await this.#home.request_undelegation({ user: this.userAddress }));
    await bringHome(() => this.isAway(), this.delegation !== undefined, ask, {
      loan: () => this.loan(),
      takeBack: async () => (await send(await this.#home.rollback({ user: this.userAddress }))).unwrap(),
    });
    this.delegation = undefined;
    return this.stellarScore();
  }

  async #delegate() {
    await this.flyby.hasRoom();
    const tx = await this.#home.delegate({
      user: this.userAddress,
      player: this.player.account.address,
    });
    return (await send(tx)).unwrap();
  }

  #record() {
    return recordOf(
      this.flyby.status,
      this.contracts.home,
      new Address(this.userAddress).toScVal().toXdr(),
    );
  }

  get #which() {
    if (this.delegation === undefined) throw new Error("Session is not active yet");
    return { delegation: this.delegation };
  }

  #play(invocation: Parameters<typeof run>[1]) {
    return run(this.player, invocation);
  }
}
