// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/// @title TsuzukiLedger
/// @notice Public record of Tsuzuki series: the revenue split, the production
/// milestones, the crowdfunding result, and each episode payment.
/// @dev Yen moves offchain through the payment provider. This contract holds no
/// funds. It records each payment and its split, so that anyone can check the
/// revenue history of a series. The split math must stay the same as
/// `web/src/lib/split.ts`: floor each part, and give the remainder to role 0.
contract TsuzukiLedger {
    uint16 public constant BPS = 10_000;

    enum Milestone {
        None,
        Funded,
        FilmingStarted,
        FilmingFinished,
        EpisodesReleased
    }

    enum Kind {
        EpisodeUnlock,
        SeasonPass
    }

    struct Series {
        bool registered;
        Milestone milestone;
        uint256 grossYen;
        bytes32[] roles;
        uint16[] bps;
    }

    struct Payment {
        bytes32 seriesId;
        uint256 amountYen;
        bool reversed;
    }

    address public owner;
    /// @notice The address that can accept the ownership (two-step transfer).
    address public pendingOwner;
    address public recorder;

    mapping(bytes32 seriesId => Series) private _series;
    mapping(bytes32 seriesId => mapping(uint256 roleIndex => uint256)) public earnedYen;
    mapping(bytes32 paymentRef => Payment) public payments;

    event OwnerChanged(address owner);
    event OwnerProposed(address pendingOwner);
    event RecorderChanged(address recorder);
    event SeriesRegistered(bytes32 indexed seriesId, bytes32[] roles, uint16[] bps);
    event Funded(bytes32 indexed seriesId, uint256 raisedYen, uint256 backers);
    event MilestoneReached(bytes32 indexed seriesId, Milestone milestone);
    event PaymentRecorded(
        bytes32 indexed seriesId, bytes32 indexed paymentRef, Kind kind, uint256 amountYen, uint256[] parts
    );
    event PaymentReversed(bytes32 indexed seriesId, bytes32 indexed paymentRef, uint256 amountYen, uint256[] parts);

    error NotOwner();
    error NotRecorder();
    error NotPendingOwner();
    error ZeroAddress();
    error BadSplit();
    error AlreadyRegistered(bytes32 seriesId);
    error UnknownSeries(bytes32 seriesId);
    error WrongMilestone(Milestone current, Milestone next);
    error DuplicatePayment(bytes32 paymentRef);
    error UnknownPayment(bytes32 paymentRef);
    error AlreadyReversed(bytes32 paymentRef);

    constructor(address owner_, address recorder_) {
        if (owner_ == address(0)) revert ZeroAddress();
        owner = owner_;
        recorder = recorder_;
        emit OwnerChanged(owner_);
        emit RecorderChanged(recorder_);
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyRecorder() {
        if (msg.sender != recorder) revert NotRecorder();
        _;
    }

    // ---------- admin ----------

    /// @notice Step 1 of 2: propose a new owner. A wrong address can not take
    /// the contract, because the new owner must accept.
    function transferOwnership(address owner_) external onlyOwner {
        if (owner_ == address(0)) revert ZeroAddress();
        pendingOwner = owner_;
        emit OwnerProposed(owner_);
    }

    /// @notice Step 2 of 2: the proposed owner takes the ownership.
    function acceptOwnership() external {
        if (msg.sender != pendingOwner) revert NotPendingOwner();
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnerChanged(msg.sender);
    }

    /// @notice Replace the hot key that writes records, for example after a key leak.
    function setRecorder(address recorder_) external onlyOwner {
        recorder = recorder_;
        emit RecorderChanged(recorder_);
    }

    // ---------- records ----------

    function registerSeries(bytes32 seriesId, bytes32[] calldata roles, uint16[] calldata bps) external onlyRecorder {
        if (_series[seriesId].registered) revert AlreadyRegistered(seriesId);
        if (roles.length == 0 || roles.length != bps.length) revert BadSplit();
        uint256 total;
        for (uint256 i; i < bps.length; ++i) {
            total += bps[i];
        }
        if (total != BPS) revert BadSplit();

        Series storage s = _series[seriesId];
        s.registered = true;
        s.roles = roles;
        s.bps = bps;
        emit SeriesRegistered(seriesId, roles, bps);
    }

    /// @notice Record a successful all-or-nothing campaign. Backer funds pay for
    /// production, so they are not part of the episode revenue split.
    function recordFunded(bytes32 seriesId, uint256 raisedYen, uint256 backers) external onlyRecorder {
        _advance(seriesId, Milestone.Funded);
        emit Funded(seriesId, raisedYen, backers);
    }

    /// @notice Record the next production milestone. Milestones go in order.
    function recordMilestone(bytes32 seriesId, Milestone next) external onlyRecorder {
        if (next == Milestone.Funded) revert WrongMilestone(_series[seriesId].milestone, next);
        _advance(seriesId, next);
    }

    function recordPayment(bytes32 seriesId, bytes32 paymentRef, Kind kind, uint256 amountYen) external onlyRecorder {
        Series storage s = _get(seriesId);
        if (payments[paymentRef].seriesId != bytes32(0)) revert DuplicatePayment(paymentRef);
        payments[paymentRef] = Payment(seriesId, amountYen, false);

        uint256[] memory parts = split(amountYen, s.bps);
        for (uint256 i; i < parts.length; ++i) {
            earnedYen[seriesId][i] += parts[i];
        }
        s.grossYen += amountYen;
        emit PaymentRecorded(seriesId, paymentRef, kind, amountYen, parts);
    }

    /// @notice Record a refund or a chargeback of a recorded payment.
    function reversePayment(bytes32 paymentRef) external onlyRecorder {
        Payment storage p = payments[paymentRef];
        if (p.seriesId == bytes32(0)) revert UnknownPayment(paymentRef);
        if (p.reversed) revert AlreadyReversed(paymentRef);
        p.reversed = true;

        Series storage s = _series[p.seriesId];
        uint256[] memory parts = split(p.amountYen, s.bps);
        for (uint256 i; i < parts.length; ++i) {
            earnedYen[p.seriesId][i] -= parts[i];
        }
        s.grossYen -= p.amountYen;
        emit PaymentReversed(p.seriesId, paymentRef, p.amountYen, parts);
    }

    // ---------- views ----------

    function getSeries(bytes32 seriesId)
        external
        view
        returns (Milestone milestone, uint256 grossYen, bytes32[] memory roles, uint16[] memory bps)
    {
        Series storage s = _get(seriesId);
        return (s.milestone, s.grossYen, s.roles, s.bps);
    }

    /// @notice Floor each part. The remainder goes to role 0 (the producer).
    function split(uint256 amountYen, uint16[] memory bps) public pure returns (uint256[] memory parts) {
        parts = new uint256[](bps.length);
        uint256 sum;
        for (uint256 i; i < bps.length; ++i) {
            parts[i] = amountYen * bps[i] / BPS;
            sum += parts[i];
        }
        parts[0] += amountYen - sum;
    }

    // ---------- internal ----------

    function _get(bytes32 seriesId) private view returns (Series storage s) {
        s = _series[seriesId];
        if (!s.registered) revert UnknownSeries(seriesId);
    }

    function _advance(bytes32 seriesId, Milestone next) private {
        Series storage s = _get(seriesId);
        if (uint8(next) != uint8(s.milestone) + 1) revert WrongMilestone(s.milestone, next);
        s.milestone = next;
        emit MilestoneReached(seriesId, next);
    }
}
