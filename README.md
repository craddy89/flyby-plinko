# PLINKO / 10ms

Real-time solo Plinko built on [Flyby](https://flyby.network) (Project Thruput ~10 ms blocks) and Stellar testnet.

An unaudited testnet prototype using test points only.

## Live testnet deployment

- **Stellar Soroban contract:** `CABATWD7G5F3WNNEHYCIKO5EODGJHNJQAULFRQEO3HVXEL5SD52GTFC4`
- **Flyby Thruput session app:** `3wKY1raeEuZJPkq1t4dYxsbAhk81WN3wyv7zTsaCAvXX`
- **Gateway:** `https://session.flyby.network`
- **Hub:** `CAMH6WV4EAWIS3O3Y2EBAE6TQQX2VIJYSIU6L54PXSZ4TF5AXZZMELBM`

## Features

- **12 rows, 13 slots, 102 brass pins, 3 risk modes** (`LOW`, `MED`, `HIGH` up to `50x`)
- **Provably fair 12-bit bounce path** derived from a `FlybyRandom` 32-byte value emitted in `DropEvent`
- **Rapid `BURST x5` mode** chaining 5 real on-chain Thruput drops back to back
- **Custom brass-arcade UI** (`Space Grotesk` + `IBM Plex Mono`, machined brass pegs, procedural Web Audio percussion)
- **Stellar testnet persistence** (`balance`, `best_mult`, `drops`, monotonic `flyby_check`, and on-chain Top-10 `table()`)
- **Graceful preview fallback** using local SHA-256 paths if `app.json` or the session gateway is unreachable

## Project structure

- `contract/src/lib.rs` - Flyby session contract (`thruput-sdk 0.67.0`, `FlybyApp` + `FlybyRandomApp`)
- `stellar/src/lib.rs` - Stellar Soroban contract (state record, `flyby_check`, `flyby_undelegate`, Top-10 scoreboard)
- `stellar/src/record.rs` - Shared `PlinkoState` record compiled by both contracts
- `src/main.ts`, `src/trip.ts`, `src/plinko-engine.ts`, `src/style.css`, `index.html` - Live Flyby frontend
- `src/plinko.ts` - Generated TypeScript contract bindings from `plinko.rv32a`
- `deploy.ts` - Flyby + Stellar deployment script
- `dist/` - Ready-to-host static build configured for `https://session.flyby.network`

## Build & deploy on Flyby testnet (Linux / WSL / Docker)

Install Node 22.18+, Rust (`wasm32v1-none`), and `stellar-cli` 30+, then scaffold with `https://flyby.network/flyby-sdk.tgz`, place these files under `apps/plinko/`, and run:

```sh
npm run contracts -- plinko
cd apps/plinko
node deploy.ts --gateway https://session.flyby.network --dir data/online --out data/online/app.json --replace
VITE_GATEWAY=https://session.flyby.network VITE_FLYBY=https://flyby.network npm run build
cp data/online/app.json dist/
```

Never commit `data/` (it stores deployer keypairs). `dist/app.json` contains only public contract IDs and network endpoints.

## Trust model

Flyby sessions run on a single operator node without fraud proofs. Use test points only.

## License

Apache-2.0
