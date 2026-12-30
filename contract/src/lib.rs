//! Plinko / 10ms session contract for Flyby (Project Thruput SDK 0.67.0).
//! Uses FlybyRandom::request for instant single-call 12-bit L/R ball drops
//! in ~10 ms blocks, with full DropEvent emission and Stellar commits.
#![cfg_attr(not(feature = "dev"), no_std)]

use flyby_engine::*;
use thruput_sdk::storage::{Deletable, Map, Value};
use thruput_sdk::*;

#[path = "../../stellar/src/record.rs"]
pub mod record;
use record::PlinkoState;

thruput_sdk::declare_mock_contract!();

pub const ROWS: usize = 12;
pub const START_BALANCE: u64 = 1000 * 100; // 1,000.00 test pts (in hundredths)
pub const LOST_MS: u64 = 60_000;

/// Payout multipliers in hundredths (exact mirror of frontend UI)
pub fn payout_mult(risk: u32, slot: u32) -> u32 {
    let low = [560, 210, 140, 110, 100, 90, 80, 90, 100, 110, 140, 210, 560];
    let med = [1600, 600, 300, 150, 110, 60, 40, 60, 110, 150, 300, 600, 1600];
    let high = [5000, 1400, 450, 180, 80, 40, 20, 40, 80, 180, 450, 1400, 5000];
    let idx = (slot as usize).min(ROWS);
    match risk {
        0 => low[idx],
        2 => high[idx],
        _ => med[idx],
    }
}

/// Deterministic 12-bit bounce path and slot index from a 32-byte Flyby random value.
pub fn slot_from_random(value: &[u8; 32]) -> (u32, u32) {
    let mut bits: u32 = 0;
    let mut slot: u32 = 0;
    for r in 0..ROWS {
        let b = (value[r / 8] >> (r % 8)) & 1;
        if b == 1 {
            bits |= 1 << r;
            slot += 1;
        }
    }
    (bits, slot)
}

#[contract_exception]
pub enum PlinkoError {
    AlreadyInitialized = 1,
    NotAllowed = 2,
    Stranger = 3,
    NotHere = 4,
    BadState = 5,
    StillDropping = 6,
    InvalidStake = 7,
    InsufficientBalance = 8,
    NotLost = 9,
}

#[contract_type]
#[cfg_attr(feature = "dev", derive(Debug))]
pub struct Config {
    pub port: Address<FlybyPortClient>,
    pub home: StellarAddress,
    pub random: Address<FlybyRandomClient>,
}

#[contract_type]
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Game {
    pub player: ContractAddress,
    pub balance: u64,
    pub best_mult: u32,
    pub drops: u32,
    pub dropping: bool,
    pub pending_stake: u64,
    pub pending_risk: u32,
    pub dropped_at: u64,
    pub last_bits: u32,
    pub last_slot: u32,
    pub last_mult: u32,
    pub last_payout: u64,
    pub last_seed: [u8; 32],
    pub commits: u32,
}

#[derive(Event, Clone, Debug)]
pub struct DropEvent {
    #[topic]
    pub delegation: u64,
    pub risk: u32,
    pub bits: u32,
    pub slot: u32,
    pub mult: u32,
    pub payout: u64,
    pub balance: u64,
    pub drops: u32,
    pub best_mult: u32,
}

#[thruput_sdk::storage]
#[cfg_attr(feature = "dev", derive(Debug))]
pub struct Plinko {
    config: Value<Config>,
    games: Map<u64, Value<Game>>,
}

fn to_plinko_state(game: &Game) -> PlinkoState {
    PlinkoState {
        balance: game.balance,
        best_mult: game.best_mult,
        drops: game.drops,
    }
}

fn now_ms() -> u64 {
    *get_block_timepoint() / 1_000_000
}

impl Plinko {
    fn game(&self, delegation: u64) -> Option<Game> {
        self.games.at(&delegation).try_get().none_if_missing()
    }

    fn mine(&self, delegation: u64) -> Game {
        let game = self.game(delegation).or_throw(PlinkoError::NotHere);
        ensure(game.player == get_caller(), PlinkoError::NotAllowed);
        game
    }

    fn put(&mut self, delegation: u64, game: &Game) {
        self.games.at_mut(&delegation).set_exclusive(game);
    }
}

#[contract(throws = PlinkoError, emits(DropEvent))]
impl Plinko {
    pub fn initialize(&mut self, config: &Config) {
        ensure(
            self.config.try_get().none_if_missing().is_none(),
            PlinkoError::AlreadyInitialized,
        );
        self.config.set_exclusive(config);
    }

    pub fn play(&self, delegation: u64) -> Option<Game> {
        self.game(delegation)
    }

    /// Instant single-call ball drop using FlybyRandom::request (risk: 0=low, 1=med, 2=high).
    pub fn drop(&mut self, delegation: u64, stake: u64, risk: u32, seed: [u8; 32]) {
        let mut game = self.mine(delegation);
        ensure(!game.dropping, PlinkoError::StillDropping);
        ensure(stake >= 100 && stake <= 10_000, PlinkoError::InvalidStake);
        ensure(game.balance >= stake, PlinkoError::InsufficientBalance);
        game.balance -= stake;
        game.dropping = true;
        game.pending_stake = stake;
        game.pending_risk = risk.min(2);
        game.dropped_at = now_ms();
        game.last_seed = seed;
        self.put(delegation, &game);
        self.config.get().random.client().request(delegation, seed);
    }

    /// Refunds a drop if the operator did not deliver randomness within LOST_MS.
    pub fn cancel_drop(&mut self, delegation: u64) {
        let mut game = self.game(delegation).or_throw(PlinkoError::NotHere);
        let is_late = game.dropping && now_ms() >= game.dropped_at + LOST_MS;
        ensure(is_late, PlinkoError::NotLost);
        game.balance = game.balance.saturating_add(game.pending_stake);
        game.pending_stake = 0;
        game.dropping = false;
        self.put(delegation, &game);
    }

    /// Refills test points (testnet prototype only).
    pub fn refill(&mut self, delegation: u64) {
        let mut game = self.mine(delegation);
        ensure(!game.dropping, PlinkoError::StillDropping);
        game.balance = game.balance.saturating_add(START_BALANCE);
        self.put(delegation, &game);
    }

    /// Commits current balance, best multiplier, and total drops to Stellar.
    pub fn settle(&mut self, delegation: u64) {
        let mut game = self.mine(delegation);
        ensure(!game.dropping, PlinkoError::StillDropping);
        game.commits = game.commits.saturating_add(1);
        let state = to_plinko_state(&game).to_state();
        self.put(delegation, &game);
        let port = self.config.get().port;
        port.client().commit(delegation, state);
    }
}

#[contract]
impl FlybyApp for Plinko {
    fn flyby_receive(
        &mut self,
        delegation: u64,
        app: &StellarAddress,
        _key: Key,
        state: State,
        data: Data,
    ) {
        let config = self.config.get();
        ensure(config.port == get_caller(), PlinkoError::NotAllowed);
        ensure(*app == config.home, PlinkoError::Stranger);
        let saved = PlinkoState::from_state(&state).or_throw(PlinkoError::BadState);
        let player: [u8; 32] = data
            .as_slice()
            .try_into()
            .ok()
            .or_throw(PlinkoError::BadState);
        let balance = if saved.drops == 0 && saved.balance == 0 {
            START_BALANCE
        } else {
            saved.balance
        };
        self.put(
            delegation,
            &Game {
                player: ContractAddress::new(player),
                balance,
                best_mult: saved.best_mult,
                drops: saved.drops,
                dropping: false,
                pending_stake: 0,
                pending_risk: 1,
                dropped_at: 0,
                last_bits: 0,
                last_slot: 0,
                last_mult: 0,
                last_payout: 0,
                last_seed: [0u8; 32],
                commits: 0,
            },
        );
    }

    fn flyby_release(&mut self, delegation: u64) {
        let port = self.config.get().port;
        let game = self.game(delegation).or_throw(PlinkoError::NotHere);
        let caller = get_caller();
        ensure(
            caller == game.player || caller == port.client().operator(),
            PlinkoError::NotAllowed,
        );
        let state = to_plinko_state(&game).to_state();
        self.games.at_mut(&delegation).delete_exclusive();
        port.client().release(delegation, state);
    }
}

#[contract]
impl FlybyRandomApp for Plinko {
    fn flyby_random(&mut self, delegation: u64, value: [u8; 32]) {
        ensure(
            self.config.get().random == get_caller(),
            PlinkoError::NotAllowed,
        );
        let Some(mut game) = self.game(delegation) else {
            return;
        };
        if !game.dropping {
            return;
        }
        let (bits, slot) = slot_from_random(&value);
        let mult = payout_mult(game.pending_risk, slot);
        let payout = game.pending_stake.saturating_mul(mult as u64) / 100;
        game.balance = game.balance.saturating_add(payout);
        game.best_mult = game.best_mult.max(mult);
        game.drops = game.drops.saturating_add(1);
        game.last_bits = bits;
        game.last_slot = slot;
        game.last_mult = mult;
        game.last_payout = payout;
        game.last_seed = value;
        game.pending_stake = 0;
        game.dropping = false;
        self.put(delegation, &game);
        log_event(&DropEvent {
            delegation,
            risk: game.pending_risk,
            bits,
            slot,
            mult,
            payout,
            balance: game.balance,
            drops: game.drops,
            best_mult: game.best_mult,
        });
    }
}
