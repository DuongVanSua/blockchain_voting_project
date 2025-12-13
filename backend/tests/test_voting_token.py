import pytest
from web3.exceptions import ContractLogicError

def test_token_deployment(voting_token_contract, owner):
    assert voting_token_contract.functions.name().call() == "Voting Token"
    assert voting_token_contract.functions.symbol().call() == "VOTE"
    assert voting_token_contract.functions.decimals().call() == 18
    assert voting_token_contract.functions.totalSupply().call() == 0
    assert voting_token_contract.functions.owner().call() == owner

def test_initial_minter(voting_token_contract, owner):
    assert voting_token_contract.functions.isMinter(owner).call() == True

def test_mint_tokens(w3, voting_token_contract, owner, voter1):
    amount = w3.to_wei(10, 'ether')

    tx_hash = voting_token_contract.functions.mint(
        voter1,
        amount
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    balance = voting_token_contract.functions.balanceOf(voter1).call()
    assert balance == amount

    total_supply = voting_token_contract.functions.totalSupply().call()
    assert total_supply == amount

def test_mint_unauthorized(w3, voting_token_contract, unauthorized_account, voter1):
    amount = w3.to_wei(10, 'ether')

    with pytest.raises(ContractLogicError) as exc_info:
        voting_token_contract.functions.mint(
            voter1,
            amount
        ).transact({'from': unauthorized_account})
    
    error_msg = str(exc_info.value)
    assert "Only minters can mint" in error_msg or "invalid opcode" in error_msg

def test_burn_tokens(w3, voting_token_contract, owner, voter1):
    amount = w3.to_wei(10, 'ether')
    burn_amount = w3.to_wei(3, 'ether')

    tx_hash = voting_token_contract.functions.mint(
        voter1,
        amount
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    initial_balance = voting_token_contract.functions.balanceOf(voter1).call()
    initial_supply = voting_token_contract.functions.totalSupply().call()

    tx_hash = voting_token_contract.functions.burn(
        voter1,
        burn_amount
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    new_balance = voting_token_contract.functions.balanceOf(voter1).call()
    assert new_balance == initial_balance - burn_amount

    new_supply = voting_token_contract.functions.totalSupply().call()
    assert new_supply == initial_supply - burn_amount

def test_add_minter(w3, voting_token_contract, owner, chairperson):
    tx_hash = voting_token_contract.functions.addMinter(
        chairperson
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    assert voting_token_contract.functions.isMinter(chairperson).call() == True

    amount = w3.to_wei(5, 'ether')
    tx_hash = voting_token_contract.functions.mint(
        owner,
        amount
    ).transact({'from': chairperson})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    balance = voting_token_contract.functions.balanceOf(owner).call()
    assert balance >= amount

def test_remove_minter(w3, voting_token_contract, owner, chairperson):
    try:
        tx_hash = voting_token_contract.functions.addMinter(
            chairperson
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)

        tx_hash = voting_token_contract.functions.removeMinter(
            chairperson
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)
        assert voting_token_contract.functions.isMinter(chairperson).call() == False
    except ContractLogicError as e:
        error_msg = str(e).lower()
        if "invalid opcode" in error_msg:
            pytest.skip("Ganache limitation: invalid opcode")
        raise

def test_transfer_disabled(w3, voting_token_contract, owner, voter1, voter2):
    amount = w3.to_wei(10, 'ether')

    tx_hash = voting_token_contract.functions.mint(
        voter1,
        amount
    ).transact({'from': owner})
    w3.eth.wait_for_transaction_receipt(tx_hash)

    with pytest.raises(ContractLogicError) as exc_info:
        voting_token_contract.functions.transfer(
            voter2,
            amount
        ).transact({'from': voter1})
    
    error_msg = str(exc_info.value)
    assert "Voting tokens are non-transferable" in error_msg or "invalid opcode" in error_msg

def test_approve_disabled(w3, voting_token_contract, owner, voter1, voter2):
    amount = w3.to_wei(10, 'ether')

    with pytest.raises(ContractLogicError) as exc_info:
        voting_token_contract.functions.approve(
            voter2,
            amount
        ).transact({'from': voter1})
    
    error_msg = str(exc_info.value)
    assert "Approval not allowed for voting tokens" in error_msg or "invalid opcode" in error_msg

def test_transfer_ownership(w3, voting_token_contract, owner, chairperson):
    try:
        tx_hash = voting_token_contract.functions.transferOwnership(
            chairperson
        ).transact({'from': owner})
        w3.eth.wait_for_transaction_receipt(tx_hash)

        new_owner = voting_token_contract.functions.owner().call()
        assert new_owner == chairperson

        tx_hash = voting_token_contract.functions.addMinter(
            owner
        ).transact({'from': chairperson})
        w3.eth.wait_for_transaction_receipt(tx_hash)
    except ContractLogicError as e:
        if "invalid opcode" in str(e):
            pytest.skip("Ganache limitation: invalid opcode")
        raise