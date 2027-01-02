// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/SplitPayoutVault.sol";

contract RejectingReceiver {
    receive() external payable { revert(); }
}

contract ReentrantReceiver {
    SplitPayoutVault public vault;
    bool public attacked;

    function setVault(SplitPayoutVault v) external {
        vault = v;
    }

    receive() external payable {
        if (!attacked) {
            attacked = true;
            vault.release(payable(address(this)));
        }
    }
}

contract SplitPayoutVaultTest is Test {
    SplitPayoutVault vault;
    address a = makeAddr("a");
    address b = makeAddr("b");

    function setUp() public {
        address[] memory ps = new address[](2);
        uint256[] memory ss = new uint256[](2);
        ps[0] = a; ps[1] = b;
        ss[0] = 6000; ss[1] = 4000;
        vault = new SplitPayoutVault(ps, ss);
        vm.deal(address(this), 10 ether);
    }

    function _deposit(uint256 amount) internal {
        (bool ok, ) = payable(address(vault)).call{value: amount}(new bytes(0));
        require(ok, "deposit failed");
    }

    function testMultipleDeposits() public {
        _deposit(1 ether);
        _deposit(2 ether);
        assertEq(vault.totalReceived(), 3 ether);
    }

    function testStaggeredWithdrawals() public {
        _deposit(10 ether);
        uint256 ra = vault.releasable(a);
        assertEq(ra, 6 ether);
        vault.release(payable(a));
        assertEq(a.balance, 6 ether);
        vm.deal(address(this), 5 ether);
        _deposit(5 ether);
        assertEq(vault.releasable(a), 3 ether);
        vault.release(payable(a));
        assertEq(a.balance, 9 ether);
    }

    function testDuplicatePayeeRevert() public {
        address[] memory ps = new address[](2);
        uint256[] memory ss = new uint256[](2);
        ps[0] = a; ps[1] = a;
        ss[0] = 5000; ss[1] = 5000;
        vm.expectRevert(abi.encodeWithSelector(SplitPayoutVault.DuplicatePayee.selector, a));
        new SplitPayoutVault(ps, ss);
    }

    function testDuplicateZeroSharePayeeRevert() public {
        address[] memory ps = new address[](2);
        uint256[] memory ss = new uint256[](2);
        ps[0] = a; ps[1] = a;
        ss[0] = 0; ss[1] = 10000;
        vm.expectRevert(abi.encodeWithSelector(SplitPayoutVault.DuplicatePayee.selector, a));
        new SplitPayoutVault(ps, ss);
    }

    function testBadBpsRevert() public {
        address[] memory ps = new address[](2);
        uint256[] memory ss = new uint256[](2);
        ps[0] = a; ps[1] = b;
        ss[0] = 5000; ss[1] = 4000;
        vm.expectRevert(abi.encodeWithSelector(SplitPayoutVault.InvalidTotalBps.selector, 9000));
        new SplitPayoutVault(ps, ss);
    }

    function testReentrancy() public {
        ReentrantReceiver r = new ReentrantReceiver();
        address[] memory ps = new address[](1);
        uint256[] memory ss = new uint256[](1);
        ps[0] = address(r); ss[0] = 10000;
        SplitPayoutVault v2 = new SplitPayoutVault(ps, ss);
        r.setVault(v2);

        vm.deal(address(this), 1 ether);
        (bool ok, ) = payable(address(v2)).call{value: 1 ether}(new bytes(0));
        require(ok, "deposit failed");

        vm.expectRevert();
        v2.release(payable(address(r)));
    }

    function testRejectingReceiver() public {
        RejectingReceiver r = new RejectingReceiver();
        address[] memory ps = new address[](1);
        uint256[] memory ss = new uint256[](1);
        ps[0] = address(r); ss[0] = 10000;
        SplitPayoutVault v2 = new SplitPayoutVault(ps, ss);

        vm.deal(address(this), 1 ether);
        (bool ok, ) = payable(address(v2)).call{value: 1 ether}(new bytes(0));
        require(ok, "deposit failed");

        vm.expectRevert();
        v2.release(payable(address(r)));
    }

    function testNothingDue() public {
        vm.expectRevert(SplitPayoutVault.NothingDue.selector);
        vault.release(payable(a));
    }

    function testMismatchedArrays() public {
        address[] memory ps = new address[](1);
        uint256[] memory ss = new uint256[](2);
        ps[0] = a; ss[0] = 5000; ss[1] = 5000;
        vm.expectRevert(SplitPayoutVault.MismatchedArrays.selector);
        new SplitPayoutVault(ps, ss);
    }

    function testZeroAddress() public {
        address[] memory ps = new address[](1);
        uint256[] memory ss = new uint256[](1);
        ps[0] = address(0); ss[0] = 10000;
        vm.expectRevert(SplitPayoutVault.ZeroAddress.selector);
        new SplitPayoutVault(ps, ss);
    }
}
