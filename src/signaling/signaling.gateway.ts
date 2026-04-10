import { ConnectedSocket, OnGatewayConnection, OnGatewayDisconnect, WebSocketGateway, WsException } from '@nestjs/websockets';
import { WebSocket } from 'ws';
import { SignalingService } from './signaling.service';
import { SignalingEventType } from './dto/signaling-message/signaling-message-type.dto';
import { Connected, Joined, PeerJoined, PeerLeft, Registered, RoomCreated, RoomsList } from './dto/signaling-message/signaling-message.dto';

@WebSocketGateway({
  path: '/ws',
})
export class SignalingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(private readonly signalingService: SignalingService) {}

  async handleConnection(@ConnectedSocket() client: WebSocket) {
    console.log('WS connected');

    client.on('message', async (raw) => {
      try {
        const text = raw.toString();
        console.log('RAW WS MESSAGE:', text);

        const message = JSON.parse(text);
        await this.handleRawMessage(client, message);
      } 
      catch (error) {
        console.error('WS message error:', error);
      }
    });

    this.signalingService.send(client, new Connected());
  }

  async handleDisconnect(@ConnectedSocket() client: WebSocket) {
    console.log('WS disconnected');
    const { roomInfo, leftPeerId, remainingPeerIds } = await this.signalingService.unregisterPeer(client);
    console.log('Room info:', roomInfo);
    console.log('Left peer id:', leftPeerId);
    console.log('Remaining peer ids:', remainingPeerIds);
    if (roomInfo && leftPeerId) {
      this.signalingService.broadcastToPeers(remainingPeerIds, new PeerLeft(roomInfo.roomId, leftPeerId));
    }
  }

  private async handleRawMessage(client: WebSocket, message: any) {
    switch (message.eventType) {
      case SignalingEventType.REGISTER: {
        this.signalingService.registerPeer(client, message);
        this.signalingService.send(client, new Registered(message.peerId));
        return;
      }

      case SignalingEventType.REQUEST_ROOMS: {
        const rooms = await this.signalingService.getAvaliableRooms();
        this.signalingService.send(client, new RoomsList(rooms));
        return;
      }

      case SignalingEventType.CREATE_ROOM: {
        const roomId = await this.signalingService.createRoom(client);
        this.signalingService.send(client, new RoomCreated(roomId));
        return;
      }

      case SignalingEventType.JOIN: {
        const { joinedPeer, otherPeers } = await this.signalingService.joinRoom(client, message.roomId);

        this.signalingService.send(client, new Joined(message.roomId, otherPeers));
        this.signalingService.broadcastToPeers(otherPeers.map((peer) => peer.peerId), new PeerJoined(message.roomId, joinedPeer));
        return;
      }

      case SignalingEventType.PEER_UPDATE:
      case SignalingEventType.OFFER:
      case SignalingEventType.ANSWER:
      case SignalingEventType.ICE_CANDIDATE: {
        await this.forwardRtcMessage(client, message);
        return;
      }

      default: return;
    }
  }

  private async forwardRtcMessage(client: WebSocket, message: any) {
    const sender = await this.signalingService.getPeerBySocket(client);
    if (!sender) {
      throw new WsException('Peer not registered');
    }

    const targetSocket = await this.signalingService.getSocketByPeerId(message.targetPeerId);
    if (!targetSocket) {
      throw new WsException(`Target peer ${message.targetPeerId} not found`);
    }

    await this.signalingService.send(targetSocket, message);
  }
}