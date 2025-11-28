# @version ^0.4.3
"""
@title Voting Token
@author Blockchain Voting System
@notice ERC20-like token used for voting rights
@dev Non-transferable token that represents voting power
"""

# ERC20-like interface implemented directly in this contract

# Events
event Transfer:
    sender: indexed(address)
    receiver: indexed(address)
    value: uint256

event Approval:
    owner: indexed(address)
    spender: indexed(address)
    value: uint256

event Mint:
    to: indexed(address)
    amount: uint256

event Burn:
    from_addr: indexed(address)
    amount: uint256

event MinterAdded:
    minter: indexed(address)
    added_by: indexed(address)

event MinterRemoved:
    minter: indexed(address)
    removed_by: indexed(address)

event OwnershipTransferred:
    previous_owner: indexed(address)
    new_owner: indexed(address)

# State Variables
name: public(String[64])
symbol: public(String[32])
decimals: public(uint8)
totalSupply: public(uint256)

balanceOf: public(HashMap[address, uint256])
allowance: public(HashMap[address, HashMap[address, uint256]])

owner: public(address)
minters: public(HashMap[address, bool])

# Contract is non-transferable
is_transferable: public(bool)

@deploy
def __init__(_name: String[64], _symbol: String[32]):
    """
    @notice Initialize the Voting Token
    @param _name Token name
    @param _symbol Token symbol
    """
    self.name = _name
    self.symbol = _symbol
    self.decimals = 18
    self.totalSupply = 0
    self.owner = msg.sender
    self.minters[msg.sender] = True
    self.is_transferable = False

@external
def addMinter(_minter: address):
    """
    @notice Add a new minter
    @param _minter Address to grant minting rights
    """
    assert msg.sender == self.owner, "Only owner can add minters"
    assert _minter != empty(address), "Invalid minter address"
    assert not self.minters[_minter], "Already a minter"
    
    self.minters[_minter] = True
    log MinterAdded(
        minter=_minter,
        added_by=msg.sender
    )

@external
def removeMinter(_minter: address):
    """
    @notice Remove a minter
    @param _minter Address to revoke minting rights
    """
    assert msg.sender == self.owner, "Only owner can remove minters"
    assert _minter != self.owner, "Cannot remove owner as minter"
    assert self.minters[_minter], "Not a minter"
    
    self.minters[_minter] = False
    log MinterRemoved(
        minter=_minter,
        removed_by=msg.sender
    )

@external
def mint(_to: address, _amount: uint256):
    """
    @notice Mint new voting tokens
    @param _to Address to receive tokens
    @param _amount Amount of tokens to mint
    """
    assert self.minters[msg.sender], "Only minters can mint"
    assert _to != empty(address), "Cannot mint to zero address"
    assert _amount > 0, "Amount must be greater than 0"
    
    self.totalSupply += _amount
    self.balanceOf[_to] += _amount
    
    log Mint(
        to=_to,
        amount=_amount
    )
    log Transfer(
        sender=empty(address),
        receiver=_to,
        value=_amount
    )

@external
def burn(_from: address, _amount: uint256):
    """
    @notice Burn voting tokens
    @param _from Address to burn tokens from
    @param _amount Amount of tokens to burn
    """
    assert self.minters[msg.sender], "Only minters can burn"
    assert _amount > 0, "Amount must be greater than 0"
    assert self.balanceOf[_from] >= _amount, "Insufficient balance"
    
    self.totalSupply -= _amount
    self.balanceOf[_from] -= _amount
    
    log Burn(
        from_addr=_from,
        amount=_amount
    )
    log Transfer(
        sender=_from,
        receiver=empty(address),
        value=_amount
    )

@external
def transfer(_to: address, _value: uint256) -> bool:
    """
    @notice Transfer tokens (disabled for voting tokens)
    @param _to Recipient address
    @param _value Amount to transfer
    @return Always returns False
    """
    assert self.is_transferable, "Voting tokens are non-transferable"
    return False

@external
def transferFrom(_from: address, _to: address, _value: uint256) -> bool:
    """
    @notice Transfer tokens from another address (disabled)
    @param _from Sender address
    @param _to Recipient address
    @param _value Amount to transfer
    @return Always returns False
    """
    assert self.is_transferable, "Voting tokens are non-transferable"
    return False

@external
def approve(_spender: address, _value: uint256) -> bool:
    """
    @notice Approve spending (disabled for voting tokens)
    @param _spender Spender address
    @param _value Amount to approve
    @return Always returns False
    """
    assert self.is_transferable, "Approval not allowed for voting tokens"
    return False

@external
def transferOwnership(_new_owner: address):
    """
    @notice Transfer contract ownership
    @param _new_owner New owner address
    """
    assert msg.sender == self.owner, "Only owner can transfer ownership"
    assert _new_owner != empty(address), "Invalid new owner address"
    
    old_owner: address = self.owner
    self.owner = _new_owner
    self.minters[_new_owner] = True
    
    log OwnershipTransferred(
        previous_owner=old_owner,
        new_owner=_new_owner
    )

@view
@external
def isMinter(_account: address) -> bool:
    """
    @notice Check if an address is a minter
    @param _account Address to check
    @return True if minter, False otherwise
    """
    return self.minters[_account]