export interface VetoExample {
  id: string;
  name: string;
  filename: string;
  category: string;
  summary: string;
  provenProperties: string[];
  bugDescription: string;
  validSource: string;
  buggySource: string;
}

export const VETO_EXAMPLES: VetoExample[] = [
  {
    id: "vault",
    name: "Vault",
    filename: "vault.veto",
    category: "Solvency & Custody",
    summary:
      "Authority-gated SOL treasury vault with a compile-time solvency invariant ensuring liquid balance never drops below reserved liabilities.",
    provenProperties: [
      "Signer matches vault.authority on every withdrawal",
      "Zero u64 underflow on balance deduction",
      "Solvency invariant: vault.balance >= vault.reserved",
      "Exact balance conservation postconditions",
    ],
    bugDescription:
      "Removes the solvency guard (vault.balance - amount >= vault.reserved), letting a withdrawal dip into reserved collateral.",
    validSource: `program SolvencyVault {
    account Vault {
        authority: pubkey,
        balance: u64,
        reserved: u64,
    }

    invariant vault.balance >= vault.reserved

    instruction initialize(
        init pda("vault") vault: Vault,
        signer authority: pubkey,
    )
        ensures vault.balance == 0
        ensures vault.reserved == 0
    {
        vault.authority = authority
        vault.balance = 0
        vault.reserved = 0
    }

    instruction deposit(
        mut vault: Vault,
        signer depositor: pubkey,
        amount: u64,
    )
        requires amount > 0
        ensures vault.balance == old(vault.balance) + amount
    {
        vault.balance += amount
        emit Deposited(amount: amount)
    }

    instruction withdraw(
        mut pda("vault") vault: Vault,
        signer authority: pubkey,
        amount: u64,
    )
        requires authority == vault.authority
        requires amount > 0
        requires vault.balance - amount >= vault.reserved
        ensures vault.balance == old(vault.balance) - amount
    {
        vault.balance -= amount
        transfer(vault, authority, amount)
        emit Withdrawn(amount: amount)
    }
}`,
    buggySource: `program SolvencyVault {
    account Vault {
        authority: pubkey,
        balance: u64,
        reserved: u64,
    }

    invariant vault.balance >= vault.reserved

    instruction initialize(
        init pda("vault") vault: Vault,
        signer authority: pubkey,
    )
        ensures vault.balance == 0
        ensures vault.reserved == 0
    {
        vault.authority = authority
        vault.balance = 0
        vault.reserved = 0
    }

    instruction deposit(
        mut vault: Vault,
        signer depositor: pubkey,
        amount: u64,
    )
        requires amount > 0
        ensures vault.balance == old(vault.balance) + amount
    {
        vault.balance += amount
        emit Deposited(amount: amount)
    }

    instruction withdraw(
        mut pda("vault") vault: Vault,
        signer authority: pubkey,
        amount: u64,
    )
        requires authority == vault.authority
        requires amount > 0
        requires amount <= vault.balance
        // BUG: Missing solvency check (vault.balance - amount >= vault.reserved)
        ensures vault.balance == old(vault.balance) - amount
    {
        vault.balance -= amount
        transfer(vault, authority, amount)
        emit Withdrawn(amount: amount)
    }
}`,
  },
  {
    id: "escrow",
    name: "Escrow",
    filename: "escrow.veto",
    category: "Atomic Settlement",
    summary:
      "Peer-to-peer atomic swap escrow proving maker-only cancellation, exact refund accounting, and single-use settlement.",
    provenProperties: [
      "Re-initialization guard on escrow PDA",
      "Only maker signer can cancel & reclaim funds",
      "Conservation of deposited value on cancel",
      "Guaranteed settled state transition",
    ],
    bugDescription:
      "Drops the signer authority check on cancel(), allowing any arbitrary wallet on Solana to cancel the escrow and steal the maker's deposit.",
    validSource: `program AtomicEscrow {
    account Escrow {
        maker: pubkey,
        amount: u64,
        completed: bool,
    }

    instruction create(
        init pda("escrow") escrow: Escrow,
        signer maker: pubkey,
        amount: u64,
    )
        requires amount > 0
        ensures escrow.amount == amount
        ensures escrow.completed == false
    {
        escrow.maker = maker
        escrow.amount = amount
        escrow.completed = false
        emit EscrowOpened(amount: amount)
    }

    instruction cancel(
        mut pda("escrow") escrow: Escrow,
        signer maker: pubkey,
    )
        requires maker == escrow.maker
        requires escrow.completed == false
        ensures escrow.completed == true
    {
        let refund = escrow.amount
        escrow.amount = 0
        escrow.completed = true
        transfer(escrow, maker, refund)
        emit EscrowCancelled(refund: refund)
    }
}`,
    buggySource: `program AtomicEscrow {
    account Escrow {
        maker: pubkey,
        amount: u64,
        completed: bool,
    }

    instruction create(
        init pda("escrow") escrow: Escrow,
        signer maker: pubkey,
        amount: u64,
    )
        requires amount > 0
        ensures escrow.amount == amount
        ensures escrow.completed == false
    {
        escrow.maker = maker
        escrow.amount = amount
        escrow.completed = false
        emit EscrowOpened(amount: amount)
    }

    instruction cancel(
        mut pda("escrow") escrow: Escrow,
        signer caller: pubkey,
    )
        // BUG: Missing signer authority check (caller == escrow.maker)
        requires escrow.completed == false
        ensures escrow.completed == true
    {
        let refund = escrow.amount
        escrow.amount = 0
        escrow.completed = true
        transfer(escrow, caller, refund)
        emit EscrowCancelled(refund: refund)
    }
}`,
  },
  {
    id: "amm",
    name: "ConstantProductAMM",
    filename: "amm.veto",
    category: "DeFi Liquidity Pool",
    summary:
      "x * y >= k constant-product AMM with compile-time non-zero divisor proof, strict positive reserve invariants, and fee-cap safety.",
    provenProperties: [
      "Non-zero divisor proof on swap pricing denominator",
      "Strict positivity invariant: reserve_a > 0 && reserve_b > 0",
      "Constant-product monotonicity: k_new >= k_old",
      "Zero underflow on reserve_b payout",
    ],
    bugDescription:
      "Removes the strict positive reserve invariant & amount_in > 0 guard, exposing the pool to a division-by-zero panic and zero-reserve drain.",
    validSource: `program ConstantProductAMM {
    account Pool {
        authority: pubkey,
        reserve_a: u64,
        reserve_b: u64,
        fee_bps: u64,
    }

    invariant pool.reserve_a > 0 && pool.reserve_b > 0

    instruction swap_a_for_b(
        mut pda("pool") pool: Pool,
        signer trader: pubkey,
        amount_in: u64,
    )
        requires amount_in > 0
        requires pool.fee_bps <= 1000
        ensures pool.reserve_a * pool.reserve_b >= old(pool.reserve_a) * old(pool.reserve_b)
    {
        let denom = pool.reserve_a + amount_in
        let amount_out = (pool.reserve_b * amount_in) / denom
        pool.reserve_a += amount_in
        pool.reserve_b -= amount_out
        emit Swapped(amount_in: amount_in, amount_out: amount_out)
    }
}`,
    buggySource: `program ConstantProductAMM {
    account Pool {
        authority: pubkey,
        reserve_a: u64,
        reserve_b: u64,
        fee_bps: u64,
    }

    instruction swap_a_for_b(
        mut pda("pool") pool: Pool,
        signer trader: pubkey,
        amount_in: u64,
    )
        // BUG: Missing amount_in > 0 and reserve positivity -> denom can be 0!
        requires pool.fee_bps <= 1000
        ensures pool.reserve_a * pool.reserve_b >= old(pool.reserve_a) * old(pool.reserve_b)
    {
        let denom = pool.reserve_a + amount_in
        let amount_out = (pool.reserve_b * amount_in) / denom
        pool.reserve_a += amount_in
        pool.reserve_b -= amount_out
        emit Swapped(amount_in: amount_in, amount_out: amount_out)
    }
}`,
  },
  {
    id: "fairlaunch",
    name: "FairLaunch",
    filename: "fairlaunch.veto",
    category: "Token Launchpad",
    summary:
      "Bonding-curve launchpad with hard supply-cap invariant, reserve solvency proof, and anti-rug creator withdrawal boundaries.",
    provenProperties: [
      "Hard supply cap invariant: total_supply <= max_supply",
      "Creator withdrawal requires signer + solvency check",
      "Zero underflow on reserve payout",
      "Exact supply accounting on every buy",
    ],
    bugDescription:
      "Drops the supply cap guard (launch.total_supply + tokens <= launch.max_supply), enabling infinite token minting above max_supply.",
    validSource: `program FairLaunch {
    account Launch {
        creator: pubkey,
        total_supply: u64,
        max_supply: u64,
        reserve_sol: u64,
        locked_liquidity: u64,
    }

    invariant launch.total_supply <= launch.max_supply
    invariant launch.reserve_sol >= launch.locked_liquidity

    instruction buy_curve(
        mut pda("launch") launch: Launch,
        signer buyer: pubkey,
        tokens: u64,
        sol_paid: u64,
    )
        requires tokens > 0
        requires sol_paid > 0
        requires launch.total_supply + tokens <= launch.max_supply
        ensures launch.total_supply == old(launch.total_supply) + tokens
        ensures launch.reserve_sol == old(launch.reserve_sol) + sol_paid
    {
        launch.total_supply += tokens
        launch.reserve_sol += sol_paid
        emit CurveBuy(tokens: tokens, sol_paid: sol_paid)
    }

    instruction claim_fees(
        mut pda("launch") launch: Launch,
        signer creator: pubkey,
        amount: u64,
    )
        requires creator == launch.creator
        requires amount > 0
        requires launch.reserve_sol - amount >= launch.locked_liquidity
        ensures launch.reserve_sol == old(launch.reserve_sol) - amount
    {
        launch.reserve_sol -= amount
        transfer(launch, creator, amount)
        emit FeesClaimed(amount: amount)
    }
}`,
    buggySource: `program FairLaunch {
    account Launch {
        creator: pubkey,
        total_supply: u64,
        max_supply: u64,
        reserve_sol: u64,
        locked_liquidity: u64,
    }

    invariant launch.total_supply <= launch.max_supply
    invariant launch.reserve_sol >= launch.locked_liquidity

    instruction buy_curve(
        mut pda("launch") launch: Launch,
        signer buyer: pubkey,
        tokens: u64,
        sol_paid: u64,
    )
        requires tokens > 0
        requires sol_paid > 0
        // BUG: Missing supply cap check -> infinite mint past max_supply!
        ensures launch.total_supply == old(launch.total_supply) + tokens
        ensures launch.reserve_sol == old(launch.reserve_sol) + sol_paid
    {
        launch.total_supply += tokens
        launch.reserve_sol += sol_paid
        emit CurveBuy(tokens: tokens, sol_paid: sol_paid)
    }

    instruction claim_fees(
        mut pda("launch") launch: Launch,
        signer creator: pubkey,
        amount: u64,
    )
        requires creator == launch.creator
        requires amount > 0
        requires launch.reserve_sol - amount >= launch.locked_liquidity
        ensures launch.reserve_sol == old(launch.reserve_sol) - amount
    {
        launch.reserve_sol -= amount
        transfer(launch, creator, amount)
        emit FeesClaimed(amount: amount)
    }
}`,
  },
];
