// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "forge-std/Test.sol";
import "../src/HorseRota.sol";

contract HorseRotaTest is Test {
    HorseRota public rota;
    address public nonOperator;

    function setUp() external {
        rota = new HorseRota();
        nonOperator = makeAddr("nonOperator");
    }

    function test_first_call_returns_one() external {
        uint8 horse = rota.nextHorse();
        assertEq(horse, 1);
    }

    function test_round_robin_order() external {
        uint8[] memory horses = new uint8[](24);
        for (uint8 i = 1; i <= 24; i++) {
            horses[i - 1] = rota.nextHorse();
        }
        assertEq(horses[0], 1);
        assertEq(horses[23], 24);
    }

    function test_wraps_after_twenty_four() external {
        for (uint8 i = 1; i <= 24; i++) {
            rota.nextHorse();
        }
        uint8 horse = rota.nextHorse();
        assertEq(horse, 1);
    }

    function test_skips_out_of_service() external {
        rota.setService(3, false);
        assertEq(rota.nextHorse(), 1);
        assertEq(rota.nextHorse(), 2);
        assertEq(rota.nextHorse(), 4);
    }

    function test_none_in_service_reverts() external {
        for (uint8 h = 1; h <= 24; h++) {
            rota.setService(h, false);
        }
        vm.expectRevert(abi.encodeWithSelector(HorseRota.NoneInService.selector));
        rota.nextHorse();
    }

    function test_return_to_service_rejoins() external {
        rota.setService(6, false);
        for (uint8 i = 1; i <= 5; i++) {
            rota.nextHorse();
        }
        rota.setService(6, true);
        assertEq(rota.nextHorse(), 6);
    }

    function test_bad_horse_zero_and_25() external {
        vm.expectRevert(abi.encodeWithSelector(HorseRota.BadHorse.selector));
        rota.setService(0, false);
    }

    function test_bad_horse_25() external {
        vm.expectRevert(abi.encodeWithSelector(HorseRota.BadHorse.selector));
        rota.setService(25, false);
    }

    function test_only_operator() external {
        vm.prank(nonOperator);
        vm.expectRevert(abi.encodeWithSelector(HorseRota.NotOperator.selector));
        rota.nextHorse();
    }

    function test_issued_count_tracks_each_horse() external {
        rota.nextHorse();
        rota.nextHorse();
        rota.nextHorse();
        assertEq(rota.issuedCount(1), 1);
        assertEq(rota.issuedCount(2), 1);
        assertEq(rota.issuedCount(3), 1);
    }

    function test_service_change_of_last_issued() external {
        rota.nextHorse();
        rota.setService(1, false);
        assertEq(rota.lastIssued(), 1);
        assertEq(rota.nextHorse(), 2);
    }

    function test_in_service_count() external {
        assertEq(rota.inServiceCount(), 24);
        rota.setService(5, false);
        assertEq(rota.inServiceCount(), 23);
        rota.setService(5, true);
        assertEq(rota.inServiceCount(), 24);
    }
}
