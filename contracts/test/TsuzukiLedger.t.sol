// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test} from "forge-std/Test.sol";
import {TsuzukiLedger} from "../src/TsuzukiLedger.sol";

contract TsuzukiLedgerTest is Test {
    TsuzukiLedger ledger;
    address owner = makeAddr("owner");
    address recorder = makeAddr("recorder");
    bytes32 constant S1 = keccak256("series-1");

    function setUp() public {
        ledger = new TsuzukiLedger(owner, recorder);
        vm.prank(recorder);
        ledger.registerSeries(S1, _roles(), _bps());
    }

    function _roles() internal pure returns (bytes32[] memory r) {
        r = new bytes32[](4);
        (r[0], r[1], r[2], r[3]) = ("producer", "writer", "cast", "platform");
    }

    function _bps() internal pure returns (uint16[] memory b) {
        b = new uint16[](4);
        (b[0], b[1], b[2], b[3]) = (5000, 1500, 2500, 1000);
    }

    function test_splitMatchesWebImplementation() public view {
        // Same case as web/src/lib/split.test.ts.
        uint256[] memory p = ledger.split(97, _bps());
        assertEq(p[0], 50);
        assertEq(p[1], 14);
        assertEq(p[2], 24);
        assertEq(p[3], 9);
    }

    function testFuzz_splitAddsUp(uint128 amount) public view {
        uint256[] memory p = ledger.split(amount, _bps());
        assertEq(p[0] + p[1] + p[2] + p[3], amount);
    }

    function test_recordPaymentAccumulates() public {
        vm.startPrank(recorder);
        ledger.recordPayment(S1, "pay-1", TsuzukiLedger.Kind.EpisodeUnlock, 97);
        ledger.recordPayment(S1, "pay-2", TsuzukiLedger.Kind.SeasonPass, 980);
        vm.stopPrank();

        (, uint256 gross,,) = ledger.getSeries(S1);
        assertEq(gross, 1077);
        assertEq(ledger.earnedYen(S1, 0), 50 + 490);
        assertEq(ledger.earnedYen(S1, 3), 9 + 98);
    }

    function test_duplicatePaymentReverts() public {
        vm.startPrank(recorder);
        ledger.recordPayment(S1, "pay-1", TsuzukiLedger.Kind.EpisodeUnlock, 97);
        vm.expectRevert(abi.encodeWithSelector(TsuzukiLedger.DuplicatePayment.selector, bytes32("pay-1")));
        ledger.recordPayment(S1, "pay-1", TsuzukiLedger.Kind.EpisodeUnlock, 97);
    }

    function test_reversePaymentUndoesIt() public {
        vm.startPrank(recorder);
        ledger.recordPayment(S1, "pay-1", TsuzukiLedger.Kind.EpisodeUnlock, 97);
        ledger.reversePayment("pay-1");
        (, uint256 gross,,) = ledger.getSeries(S1);
        assertEq(gross, 0);
        assertEq(ledger.earnedYen(S1, 0), 0);
        vm.expectRevert(abi.encodeWithSelector(TsuzukiLedger.AlreadyReversed.selector, bytes32("pay-1")));
        ledger.reversePayment("pay-1");
    }

    function test_milestonesGoInOrder() public {
        vm.startPrank(recorder);
        vm.expectRevert();
        ledger.recordMilestone(S1, TsuzukiLedger.Milestone.FilmingStarted);
        ledger.recordFunded(S1, 3_180_000, 1561);
        ledger.recordMilestone(S1, TsuzukiLedger.Milestone.FilmingStarted);
        vm.expectRevert();
        ledger.recordMilestone(S1, TsuzukiLedger.Milestone.EpisodesReleased);
    }

    function test_badSplitReverts() public {
        uint16[] memory b = _bps();
        b[0] = 4000;
        vm.prank(recorder);
        vm.expectRevert(TsuzukiLedger.BadSplit.selector);
        ledger.registerSeries(keccak256("series-2"), _roles(), b);
    }

    function test_onlyRecorderWrites_onlyOwnerRotates() public {
        vm.expectRevert(TsuzukiLedger.NotRecorder.selector);
        ledger.recordPayment(S1, "x", TsuzukiLedger.Kind.EpisodeUnlock, 1);

        vm.expectRevert(TsuzukiLedger.NotOwner.selector);
        ledger.setRecorder(address(this));

        vm.prank(owner);
        ledger.setRecorder(address(this));
        ledger.recordPayment(S1, "x", TsuzukiLedger.Kind.EpisodeUnlock, 1);
    }

    function test_ownershipTransferNeedsAcceptance() public {
        address next = makeAddr("next");

        vm.expectRevert(TsuzukiLedger.NotOwner.selector);
        ledger.transferOwnership(next);

        vm.prank(owner);
        vm.expectRevert(TsuzukiLedger.ZeroAddress.selector);
        ledger.transferOwnership(address(0));

        vm.prank(owner);
        ledger.transferOwnership(next);
        assertEq(ledger.owner(), owner);

        vm.expectRevert(TsuzukiLedger.NotPendingOwner.selector);
        ledger.acceptOwnership();

        vm.prank(next);
        ledger.acceptOwnership();
        assertEq(ledger.owner(), next);
        assertEq(ledger.pendingOwner(), address(0));

        vm.prank(owner);
        vm.expectRevert(TsuzukiLedger.NotOwner.selector);
        ledger.setRecorder(owner);
    }

    function test_zeroOwnerReverts() public {
        vm.expectRevert(TsuzukiLedger.ZeroAddress.selector);
        new TsuzukiLedger(address(0), recorder);
    }
}
