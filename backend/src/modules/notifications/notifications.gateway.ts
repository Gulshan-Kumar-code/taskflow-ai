import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:4000'],
    credentials: true,
  },
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationsGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join')
  onJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string },
  ) {
    if (data?.userId) {
      client.join(`user:${data.userId}`);
      client.join('global');
      this.logger.log(`Socket ${client.id} joined user:${data.userId}`);
    }
    return { ok: true };
  }

  // Public methods called by other services
  emitTaskCreated(task: any) {
    this.server.to('global').emit('task:created', task);
  }

  emitTaskAssigned(task: any, assigneeId: string) {
    this.server.to(`user:${assigneeId}`).emit('task:assigned', task);
    this.server.to('global').emit('task:assigned', task);
  }

  emitTaskEscalated(task: any) {
    this.server.to('global').emit('task:escalated', task);
  }

  emitTaskStatusChanged(task: any) {
    this.server.to('global').emit('task:status', task);
  }

  broadcastFeed(event: string, payload: any) {
    this.server.to('global').emit('feed', { event, payload, at: new Date() });
  }
}
