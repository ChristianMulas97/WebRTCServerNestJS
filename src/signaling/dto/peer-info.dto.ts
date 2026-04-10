export class PeerInfoDTO {
    peerId: string;
    displayName: string;
    isAudioEnabled: boolean;
    isVideoEnabled: boolean;

    constructor(peerId: string, displayName: string, isAudioEnabled: boolean, isVideoEnabled: boolean) {
        this.peerId = peerId;
        this.displayName = displayName;
        this.isAudioEnabled = isAudioEnabled;
        this.isVideoEnabled = isVideoEnabled;
    }
}