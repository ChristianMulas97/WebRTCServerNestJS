import { ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WsException } from '@nestjs/websockets';
import { UsePipes, ValidationPipe } from '@nestjs/common';
import { WebSocket } from 'ws';
import { SignalingService } from './signaling.service';
import { SignalingEventType } from './dto/signaling-message/signaling-message-type.dto';
import { PeerInfoDTO } from './dto/peer-info.dto';
import { Answer, Connected, IceCandidate, Join, Joined, Offer, PeerJoined, PeerLeft, Registered, RoomsList, SignalingMessage } from './dto/signaling-message/signaling-message.dto';

@WebSocketGateway({
  path: '/ws',
})
@UsePipes(
  new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
    exceptionFactory: (errors) => new WsException(errors),
  }),
)
export class SignalingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(private readonly signalingService: SignalingService) {}

  async handleConnection(@ConnectedSocket() client: WebSocket) {
    this.signalingService.send(client, new Connected());
  }

  async handleDisconnect(@ConnectedSocket() client: WebSocket) {
    const { roomInfo, leftPeerId, remainingPeerIds } = await this.signalingService.unregisterPeer(client);

    if (roomInfo && leftPeerId) {
      this.signalingService.broadcastToPeers(remainingPeerIds, new PeerLeft(roomInfo.roomId, leftPeerId));
    }
  }

  @SubscribeMessage(SignalingEventType.REGISTER)
  async handleRegister(@ConnectedSocket() client: WebSocket, @MessageBody() body: PeerInfoDTO) {
    this.signalingService.registerPeer(client, body);
    this.signalingService.send(client, new Registered(body.peerId));
  }

  @SubscribeMessage(SignalingEventType.REQUEST_ROOMS)
  async handleRequestRooms(@ConnectedSocket() client: WebSocket) {
    const rooms = await this.signalingService.getAvaliableRooms();
    this.signalingService.send(client, new RoomsList(rooms));
  }

  @SubscribeMessage(SignalingEventType.JOIN)
  async handleJoinRoom(@ConnectedSocket() client: WebSocket, @MessageBody() body: Join) {
    const {joinedPeer, otherPeers} = await this.signalingService.joinRoom(client, body.roomId);
    this.signalingService.send(client, new Joined(body.roomId, otherPeers));
    this.signalingService.broadcastToPeers(otherPeers.map(peer => peer.peerId), new PeerJoined(body.roomId, joinedPeer));
  }

  @SubscribeMessage(SignalingEventType.PEER_UPDATE)
  async handlePeerUpdate(@ConnectedSocket() client: WebSocket, @MessageBody() body: SignalingMessage) {
    await this.forwardRtcMessage(client, body);
  }

  @SubscribeMessage(SignalingEventType.OFFER)
  async handleOffer(@ConnectedSocket() client: WebSocket, @MessageBody() body: Offer) {
    await this.forwardRtcMessage(client, body);
  }

  @SubscribeMessage(SignalingEventType.ANSWER)
  async handleAnswer(@ConnectedSocket() client: WebSocket, @MessageBody() body: Answer) {
    await this.forwardRtcMessage(client, body);
  }

  @SubscribeMessage(SignalingEventType.ICE_CANDIDATE)
  async handleIceCandidate(@ConnectedSocket() client: WebSocket, @MessageBody() body: IceCandidate) {
    await this.forwardRtcMessage(client, body);
  }

  private async forwardRtcMessage(client: WebSocket, message: SignalingMessage | any) {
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