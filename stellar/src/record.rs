//! Shared Plinko record passed between Stellar and the Flyby session.

super::record! {
    pub struct PlinkoState {
        pub balance: u64,
        pub best_mult: u32,
        pub drops: u32,
    }
}

impl PlinkoState {
    pub fn new() -> Self {
        Self {
            balance: 0,
            best_mult: 0,
            drops: 0,
        }
    }
}
