// Puts Plinko / 10ms on Stellar and on a Flyby session.
import { gas } from "@flyby/sdk";
import { Plinko } from "./src/plinko.ts";
import { Client as Home } from "@flyby/sdk/bindings/stellar/plinko/index.js";
import { launch } from "../launch.ts";

await launch({
  stellar: "flyby_plinko",
  engine: "plinko.rv32a",
  Home,
  initialize: (at, { port, home, random }) =>
    Plinko.v0_1.initialize.invocation(at, gas(), { config: { port, home, random } }),
  join: (home, session) => home.set_session(session),
});
