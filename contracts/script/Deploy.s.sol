// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {TsuzukiLedger} from "../src/TsuzukiLedger.sol";

/// Usage: OWNER=0x.. RECORDER=0x.. forge script script/Deploy.s.sol --rpc-url <rpc> --broadcast --private-key <key>
contract Deploy is Script {
    function run() external returns (TsuzukiLedger ledger) {
        vm.startBroadcast();
        ledger = new TsuzukiLedger(vm.envAddress("OWNER"), vm.envAddress("RECORDER"));
        vm.stopBroadcast();
        console.log("TsuzukiLedger", address(ledger));
    }
}
