import { Injectable } from '@nestjs/common';
import { WebSocket } from 'ws';
import { PeerInfoDTO } from './dto/peer-info.dto';
import { SignalingMessage } from './dto/signaling-message/signaling-message.dto';
import { RoomInfoDTO } from './dto/room-info.dto';

type PeerInfo = {
  peerInfo: PeerInfoDTO;
  socket: WebSocket;
  roomId?: string;
};

@Injectable()
export class SignalingService {
  private peersBySocket = new Map<WebSocket, PeerInfo>();
  private socketsByPeerId = new Map<string, WebSocket>();
  private rooms = new Map<string, RoomInfoDTO>();

  async registerPeer(socket: WebSocket, peerInfoDto: PeerInfoDTO) {
    this.peersBySocket.set(socket, { peerInfo: peerInfoDto, socket });
    this.socketsByPeerId.set(peerInfoDto.peerId, socket);
  }

  async getPeerBySocket(socket: WebSocket) {
    return this.peersBySocket.get(socket);
  }

  async joinRoom(socket: WebSocket, roomId: string) {
    const peer = this.peersBySocket.get(socket);
    if (!peer) {
      throw new Error('Peer not registered');
    }

    if (peer.roomId) {
      this.leaveRoom(socket);
    }

    peer.roomId = roomId;
    this.peersBySocket.set(socket, peer);

    const room = this.rooms.get(roomId)
    const otherPeers = [...room.getPeers().values()];
    room.addPeer(peer.peerInfo);
    this.rooms.set(roomId, room);

    return {joinedPeer: peer.peerInfo, otherPeers}
  }

  async leaveRoom(socket: WebSocket) {
    const peer = this.peersBySocket.get(socket);
    if (!peer || !peer.roomId) {
      return { remainingPeers: [] };
    }

    const roomId = peer.roomId;
    const room = this.rooms.get(roomId);

    if (room) {
      room.deletePeer(peer.peerInfo.peerId);
      if (room.getPeers().size === 0) {
        this.rooms.delete(roomId);
      } else {
        this.rooms.set(roomId, room);
      }
    }

    peer.roomId = undefined;
    this.peersBySocket.set(socket, peer);

    return {
      leftPeerId: peer.peerInfo.peerId,
      roomInfo: room,
      remainingPeerIds: [...room.getPeers().values()].map(peer => peer.peerId),
    };
  }

  async unregisterPeer(socket: WebSocket) {
    const peer = this.peersBySocket.get(socket);
    if (!peer) {
      return { remainingPeers: [] };
    }

    const leaveInfo = this.leaveRoom(socket);

    this.peersBySocket.delete(socket);
    this.socketsByPeerId.delete(peer.peerInfo.peerId);

    return leaveInfo;
  }

  async getSocketByPeerId(peerId: string){
    return this.socketsByPeerId.get(peerId);
  }

  async send(socket: WebSocket, message: SignalingMessage) {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  async broadcastToPeers(peerIds: string[], message: SignalingMessage, excludePeerId?: string) {
    for (const peerId of peerIds) {
      if (peerId === excludePeerId) continue;
      const socket = this.socketsByPeerId.get(peerId);
      if (socket) {
        this.send(socket, message);
      }
    }
  }

  async getAvaliableRooms() {
    return [...this.rooms.values()]
  }
}