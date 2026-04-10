import { IsBoolean, IsNotEmpty, IsNumber, IsString } from "class-validator";
import { PeerInfoDTO } from "../peer-info.dto";
import { SignalingEventType } from "./signaling-message-type.dto"
import { Type } from "class-transformer";
import { RoomInfoDTO } from "../room-info.dto";

export class SignalingMessage {

    @IsString()
    @IsNotEmpty()
    eventType: SignalingEventType;

    protected constructor(eventType: SignalingEventType) {
        this.eventType = eventType;
    }
}

export class Connected extends SignalingMessage {
    constructor() {
        super(SignalingEventType.CONNECTED)
    }
}

export class Register extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    peerId: string;

    @IsString()
    @IsNotEmpty()
    displayName: string;

    constructor(eventType: SignalingEventType, peerId: string, displayName: string) {
        super(eventType);
        this.peerId = peerId;
        this.displayName = displayName;
    }
}

export class Registered extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    peerId: string;

    constructor(peerId: string) {
        super(SignalingEventType.REGISTERED)
        this.peerId = peerId;
    }
}

export class CreateRoom extends SignalingMessage {
    constructor() {
        super(SignalingEventType.CREATE_ROOM)
    }
}

export class RoomCreated extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    roomId: string;

    constructor(roomId: string) {
        super(SignalingEventType.ROOM_CREATED)
        this.roomId = roomId;
    }
}

export class RequestRooms extends SignalingMessage {
    constructor() {
        super(SignalingEventType.REQUEST_ROOMS)
    }
}

export class RoomsList extends SignalingMessage {
    @IsNotEmpty()
    @Type(() => RoomInfoDTO)
    rooms: RoomInfoDTO[];

    constructor(rooms: RoomInfoDTO[]) {
        super(SignalingEventType.ROOMS_LIST)
        this.rooms = rooms;
    }
}

export class Join extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    peerId: string;

    @IsString()
    @IsNotEmpty()
    roomId: string;

    constructor(peerId: string, roomId: string) {
        super(SignalingEventType.JOIN)
        this.peerId = peerId;
        this.roomId = roomId;
    }
}

export class Joined extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    roomId: string;

    @IsNotEmpty()
    @Type(() => PeerInfoDTO)
    peers: PeerInfoDTO[];

    constructor(roomId: string, peers: PeerInfoDTO[]) {
        super(SignalingEventType.JOINED)
        this.roomId = roomId;
        this.peers = peers;
    }
}

export class PeerJoined extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    roomId: string;

    @IsNotEmpty()
    @Type(() => PeerInfoDTO)
    peer: PeerInfoDTO;

    constructor(roomId: string, peer: PeerInfoDTO) {
        super(SignalingEventType.PEER_JOINED)
        this.roomId = roomId;
        this.peer = peer;
    }
}

export class PeerLeft extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    roomId: string;

    @IsString()
    @IsNotEmpty()
    peerId: string;

    constructor(roomId: string, peerId: string) {
        super(SignalingEventType.PEER_LEFT)
        this.roomId = roomId;
        this.peerId = peerId;
    }
}

export class PeerUpdate extends SignalingMessage {
    @IsNotEmpty()
    @Type(() => PeerInfoDTO)
    peerInfo: PeerInfoDTO;

    @IsBoolean()
    isAudioEnabled: Boolean;

    @IsBoolean()
    isVideoEnabled: Boolean;

    constructor(peerInfo: PeerInfoDTO, isAudioEnabled: Boolean, isVideoEnabled: Boolean) {
        super(SignalingEventType.PEER_UPDATE)
        this.peerInfo = peerInfo;
        this.isAudioEnabled = isAudioEnabled;
        this.isVideoEnabled = isVideoEnabled;
    }
}

export class Offer extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    fromPeerId: string;

    @IsString()
    @IsNotEmpty()
    toPeerId: string;

    @IsString()
    @IsNotEmpty()
    sdp: string;

    constructor(fromPeerId: string, toPeerId: string, sdp: string) {
        super(SignalingEventType.OFFER)
        this.fromPeerId = fromPeerId;
        this.toPeerId = toPeerId;
        this.sdp = sdp;
    }
}

export class Answer extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    fromPeerId: string;
    
    @IsString()
    @IsNotEmpty()
    toPeerId: string;

    @IsString()
    @IsNotEmpty()
    sdp: string;

    constructor(fromPeerId: string, toPeerId: string, sdp: string) {
        super(SignalingEventType.ANSWER)
        this.fromPeerId = fromPeerId;
        this.toPeerId = toPeerId;
        this.sdp = sdp;
    }
}

export class IceCandidate extends SignalingMessage {
    @IsString()
    @IsNotEmpty()
    fromPeerId: string;

    @IsString()
    @IsNotEmpty()
    toPeerId: string;

    @IsString()
    @IsNotEmpty()
    sdpMid: string;

    @IsNumber()
    @IsNotEmpty()
    sdpMLineIndex: Number;

    @IsString()
    @IsNotEmpty()
    sdpCandidate: string;

    constructor(fromPeerId: string, toPeerId: string, sdpMid: string, sdpMLineIndex: Number, sdpCandidate: string) {
        super(SignalingEventType.ICE_CANDIDATE)
        this.fromPeerId = fromPeerId;
        this.toPeerId = toPeerId;
        this.sdpMid = sdpMid;
        this.sdpMLineIndex = sdpMLineIndex;
        this.sdpCandidate = sdpCandidate;
    }
}