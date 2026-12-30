//! Plinko / 10ms on Stellar: keeps each player's state and a Top-10 scoreboard,
//! and delegates active play to a Flyby session.
#![no_std]

use flyby_stellar::{record, HubClient};
use soroban_sdk::{
    contract, contracterror, contractimpl, contracttype,
    xdr::{FromXdr, ToXdr},
    Address, Bytes, BytesN, Env, Vec,
};

pub mod record;
use record::PlinkoState;

const PLACES: u32 = 10;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
pub enum Error {
    BadState = 1,
    NoSession = 2,
    GoesBack = 3,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Place {
    pub user: Address,
    pub balance: u64,
    pub best_mult: u32,
}

#[contracttype]
enum Key {
    Hub,
    Owner,
    Session,
    Score(Address),
    Table,
}

#[contract]
pub struct Plinko;

#[contractimpl]
impl Plinko {
    pub fn __constructor(env: Env, hub: Address, owner: Address) {
        env.storage().instance().set(&Key::Hub, &hub);
        env.storage().instance().set(&Key::Owner, &owner);
    }

    pub fn set_session(env: Env, operator: u32, engine_app: BytesN<32>) {
        let owner: Address = env.storage().instance().get(&Key::Owner).unwrap();
        owner.require_auth();
        env.storage()
            .instance()
            .set(&Key::Session, &(operator, engine_app));
    }

    pub fn delegate(env: Env, user: Address, player: BytesN<32>) -> Result<u64, Error> {
        user.require_auth();
        let (operator, engine_app): (u32, BytesN<32>) = env
            .storage()
            .instance()
            .get(&Key::Session)
            .ok_or(Error::NoSession)?;
        let state = stored(&env, &user).to_state(&env);
        Ok(hub(&env).delegate_checked(
            &env.current_contract_address(),
            &user.to_xdr(&env),
            &state,
            &operator,
            &engine_app,
            &player.into(),
        ))
    }

    pub fn request_undelegation(env: Env, user: Address) -> u32 {
        user.require_auth();
        hub(&env).request_undelegation(&env.current_contract_address(), &user.to_xdr(&env))
    }

    pub fn rollback(env: Env, user: Address) -> Result<PlinkoState, Error> {
        user.require_auth();
        let state = hub(&env).rollback(&env.current_contract_address(), &user.clone().to_xdr(&env));
        store(&env, user, &state)
    }

    pub fn score(env: Env, user: Address) -> Result<PlinkoState, Error> {
        let lent = stored(&env, &user);
        let record = hub(&env).record(&env.current_contract_address(), &user.to_xdr(&env));
        match record {
            Some(r) => decode(&r.state),
            None => Ok(lent),
        }
    }

    pub fn table(env: Env) -> Vec<Place> {
        let rows = rows(&env);
        rows.slice(..PLACES.min(rows.len()))
    }

    /// Monotonicity check enforced by Stellar Hub on every commit and release.
    pub fn flyby_check(_env: Env, _key: Bytes, old: Bytes, new: Bytes) -> Result<(), Error> {
        let (old, new) = (decode(&old)?, decode(&new)?);
        if new.best_mult < old.best_mult || new.drops < old.drops {
            return Err(Error::GoesBack);
        }
        Ok(())
    }

    pub fn flyby_undelegate(env: Env, key: Bytes, state: Bytes) -> Result<(), Error> {
        only_hub(&env);
        let user = Address::from_xdr(&env, &key).map_err(|_| Error::BadState)?;
        store(&env, user, &state)?;
        Ok(())
    }
}

fn rows(env: &Env) -> Vec<Place> {
    env.storage()
        .instance()
        .get(&Key::Table)
        .unwrap_or_else(|| Vec::new(env))
}

fn place(env: &Env, user: Address, score: &PlinkoState) {
    if score.drops == 0 {
        return;
    }
    let mut table = Vec::new(env);
    for old in rows(env).iter() {
        if old.user != user {
            table.push_back(old);
        }
    }
    let entry = Place {
        user,
        balance: score.balance,
        best_mult: score.best_mult,
    };
    let pos = table
        .iter()
        .position(|p| p.balance < entry.balance)
        .map(|i| i as u32)
        .unwrap_or(table.len());
    table.insert(pos, entry);
    if table.len() > PLACES {
        table.pop_back();
    }
    env.storage().instance().set(&Key::Table, &table);
}

fn only_hub(env: &Env) {
    let hub: Address = env.storage().instance().get(&Key::Hub).unwrap();
    hub.require_auth();
}

fn hub(env: &Env) -> HubClient<'_> {
    let storage = env.storage().instance();
    storage.extend_ttl(518_400 / 2, 518_400);
    let address: Address = storage.get(&Key::Hub).unwrap();
    HubClient::new(env, &address)
}

fn stored(env: &Env, user: &Address) -> PlinkoState {
    env.storage()
        .persistent()
        .get(&Key::Score(user.clone()))
        .unwrap_or_else(PlinkoState::new)
}

fn store(env: &Env, user: Address, state: &Bytes) -> Result<PlinkoState, Error> {
    let score = decode(state)?;
    env.storage()
        .persistent()
        .set(&Key::Score(user.clone()), &score);
    place(env, user, &score);
    Ok(score)
}

fn decode(state: &Bytes) -> Result<PlinkoState, Error> {
    PlinkoState::from_state(state).ok_or(Error::BadState)
}
