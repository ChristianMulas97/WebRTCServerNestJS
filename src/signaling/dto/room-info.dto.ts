import { PeerInfoDTO } from "./peer-info.dto";

export class RoomInfoDTO {
    roomId: string;
    roomName: string;
    roomDescription: string;
    roomOwner: string;
    private roomMembers: Map<string, PeerInfoDTO>;

    constructor(roomId: string, roomName: string, roomDescription: string, roomOwner: string, roomMembers: Map<string, PeerInfoDTO>) {
        this.roomId = roomId;
        this.roomName = roomName;
        this.roomDescription = roomDescription;
        this.roomOwner = roomOwner;
        this.roomMembers = roomMembers;
    }

    addPeer(peer: PeerInfoDTO) {
        this.roomMembers.set(peer.peerId, peer);
    }

    deletePeer(peerId: string) {
        this.roomMembers.delete(peerId);
    }

    getPeers() {
        return this.roomMembers;
    }
}