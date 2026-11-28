import type ChatFolderDto from '@app/contracts/models/dtos/chat/chat-folder.dto';
import { HttpContext } from '@app/contracts/utils/crossCuttingConcerns/decorators/http-context.decorator';
import { buildContext } from '@app/contracts/utils/jwt_token/context/jwt.context';
import { JwtAuthGuard } from '@app/contracts/utils/jwt_token/guards/jwt.guard';
import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';

@Controller('chat')
export class ChatController {
    constructor(@Inject('chat-client') private chatClient: ClientProxy,
        private jwt: JwtService) { }

    @Post('create-group')
    @UseGuards(new JwtAuthGuard(['user']))
    async create(@Body() body: { name, avatar }, @Req() req) {
        const token = req.headers.authorization?.split(' ')[1];

        return await this.chatClient.send('group.create', { name: body.name, avatar: body.avatar, context: buildContext(token, this.jwt) })
    }

    @Post('create-direct')
    @UseGuards(new JwtAuthGuard(['user']))
    async direct(@Body() body: { userId }, @Req() req) {
        const token = req.headers.authorization?.split(' ')[1];

        return await this.chatClient.send('direct.create', { userId: body.userId, context: buildContext(token, this.jwt) })
    }

    @Post('add-member')
    @UseGuards(new JwtAuthGuard(['user']))
    async add(@Body() memberDto, @Req() req) {
        const token = req.headers.authorization?.split(' ')[1];

        return await this.chatClient.send('group.add', { roomId: memberDto.roomId, memberId: memberDto.memberId, context: buildContext(token, this.jwt) })
    }

    @Post('remove-member')
    @UseGuards(new JwtAuthGuard(['user']))
    async remove(@Body() memberDto, @Req() req) {
        const token = req.headers.authorization?.split(' ')[1];

        return await this.chatClient.send('group.remove', { data: memberDto, context: buildContext(token, this.jwt) })
    }


    @Post('users-status')
    @UseGuards(new JwtAuthGuard(['user']))
    usersPresences(@Body() body: { userIds: string[] }) {
        return this.chatClient.send('users-status.check', {
            userIds: body.userIds,
        });
    }

    @Post('message-seen')
    @UseGuards(new JwtAuthGuard(['user']))
    async markAsSeen(@Body() body: { roomId: string, messageIds: string[] }, @Req() req) {
        const token = req.headers.authorization?.split(' ')[1];
        console.log(token);

        return await this.chatClient.send('message.seen', { roomId: body.roomId, messageIds: body.messageIds, context: buildContext(token, this.jwt) })
    }

    @Put('room-mute')
    @UseGuards(new JwtAuthGuard(['user']))
    muteRoom(@Body() body: { roomId: string, durationMinutes: number }, @HttpContext() context) {
        return this.chatClient.send('room.mute', {
            roomId: body.roomId,
            durationMinutes: body.durationMinutes,
            context: context
        });
    }

    @Get('user-rooms')
    @UseGuards(new JwtAuthGuard(['user']))
    userRooms(@HttpContext() context) {
        return this.chatClient.send('rooms.fetch', {
            context: context
        });
    }

    @Post('join-room')
    async joinRoom(@Body() body: { roomId: string }, @HttpContext() context) {
        return await this.chatClient.send('room.join', { roomId: body.roomId, context: context })
    }

    @Get('rpc-token')
    @UseGuards(new JwtAuthGuard(['user']))
    rpcToken(@Query('roomId') roomId,
        @HttpContext() context) {
        return this.chatClient.send('group-rtc.token', {
            roomId, context
        });
    }

    @Get('user-calls')
    @UseGuards(new JwtAuthGuard(['user']))
    userCalls(
        @HttpContext() context,
        @Query('page') page?: string,
        @Query('limit') limit?: string
    ) {

        const userId = context.sub;

        return this.chatClient.send('calls.list', {
            page: page,
            limit: limit,
            context: context
        });
    }

    @Get(':roomId/messages')
    @UseGuards(new JwtAuthGuard(['user']))
    async getRoomMessages(
        @HttpContext() context,
        @Param('roomId') roomId: string,
        @Query('messageId') messageId?: string,
        @Query('limit') limit?: string,
    ) {
        return this.chatClient.send('room.messages', {
            roomId: roomId,
            messageId: messageId,
            limit: limit ? parseInt(limit, 10) : 20,
            context: context,
        })
    }

    @Get(':roomId/messages/search')
    @UseGuards(new JwtAuthGuard(['user']))
    async searchRoomMessages(
        @HttpContext() context,
        @Param('roomId') roomId: string,
        @Query() queryDto,
    ) {

        return this.chatClient.send('room.messages.search', {
            roomId: roomId,
            query: queryDto.q,
            limit: queryDto.limit,
            messageId: queryDto.cursor,
            context: context
        })
    }

    @Get(':roomId/pins')
    @UseGuards(new JwtAuthGuard(['user']))
    async getPinnedMessages(
        @HttpContext() context,
        @Param('roomId') roomId: string
    ) {

        return this.chatClient.send('room.pins', {
            roomId: roomId,
            context: context
        })
    }

    @Get('messages/search')
    @UseGuards(new JwtAuthGuard(['user']))
    async searchMessages(
        @HttpContext() context,
        @Query() queryDto,
    ) {

        return this.chatClient.send('user.messages.search', {
            query: queryDto.q,
            limit: queryDto.limit,
            context: context
        })
    }

    @Get('rooms/search')
    @UseGuards(new JwtAuthGuard(['user']))
    async searchRooms(
        @HttpContext() context,
        @Query() queryDto,
    ) {

        return this.chatClient.send('rooms.search', {
            query: queryDto.q,
            limit: queryDto.limit,
            context: context
        })
    }

    @Post('channel/create')
    @UseGuards(new JwtAuthGuard(['user']))
    async createChannel(@Body() body: {
        name: string,
        avatar: string,
    }, @HttpContext() context) {

        return this.chatClient
            .send('channel.create', {
                name: body.name,
                avatar: body.avatar,
                context: context
            })
    }

    @Post('channel/add-member')
    @UseGuards(new JwtAuthGuard(['user']))
    async addMemberChannel(@Body() body: {
        roomId: string,
        memberId: string,
    }, @HttpContext() context) {

        return this.chatClient
            .send('channel.add', {
                roomId: body.roomId,
                memberId: body.memberId,
                context: context
            })
    }

    @Delete('channel/remove-member')
    @UseGuards(new JwtAuthGuard(['user']))
    async removeMemberChannel(@Body() body: {
        roomId: string,
        memberId: string,
    }, @HttpContext() context) {

        return this.chatClient
            .send('channel.remove', {
                roomId: body.roomId,
                memberId: body.memberId,
                context: context
            })
    }

    @Get('group/:targetUserId/common')
    @UseGuards(new JwtAuthGuard(['user']))
    async getCommonRooms(
        @Param('targetUserId') targetUserId: string,
        @HttpContext() context,
        @Query('cursor') cursor?: string,
        @Query('limit') limit?: number | string,
    ) {
        return await this.chatClient.send('group.common', {
            targetUserId: targetUserId,
            cursor: cursor,
            limit: limit,
            context: context
        }
        );
    }

    @Post(':roomId/pin')
    @UseGuards(new JwtAuthGuard(['user']))
    async pinRoom(
        @Param('roomId') roomId: string,
        @HttpContext() context
    ) {

        return await this.chatClient.send('room.pin', { roomId: roomId, context: context })
    }

    @Post('folders')
    @UseGuards(new JwtAuthGuard(['user']))
    async createFolder(
        @Body() folderDto: ChatFolderDto,
        @HttpContext() context,
    ) {
        return this.chatClient.send('folder.create', {
            ...folderDto,
            context,
        });
    }

    @Get('folders')
    @UseGuards(new JwtAuthGuard(['user']))
    async getUserFolders(@HttpContext() context: any) {
        return this.chatClient.send('folder.get-all', {
            context,
        });
    }

    @Put('folders/reorder')
    @UseGuards(new JwtAuthGuard(['user']))
    async reorderFolders(
        @Body() body: { folderIds: string[] },
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.reorder', {
            folderIds: body.folderIds,
            context,
        });
    }

    @Get('folders/:folderId')
    @UseGuards(new JwtAuthGuard(['user']))
    async getFolderById(
        @Param('folderId') folderId: string,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.get', {
            folderId,
            context,
        });
    }

    @Put('folders/:folderId')
    @UseGuards(new JwtAuthGuard(['user']))
    async updateFolder(
        @Param('folderId') folderId: string,
        @Body() folderDto: ChatFolderDto,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.update', {
            folderId,
            folderDto,
            context,
        });
    }

    @Delete('folders/:folderId')
    @UseGuards(new JwtAuthGuard(['user']))
    async deleteFolder(
        @Param('folderId') folderId: string,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.delete', {
            folderId,
            context,
        });
    }

    @Post('folders/:folderId/rooms/:roomId')
    @UseGuards(new JwtAuthGuard(['user']))
    async addRoomToFolder(
        @Param('folderId') folderId: string,
        @Param('roomId') roomId: string,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.add-room', {
            folderId,
            roomId,
            context,
        });
    }

    @Delete('folders/:folderId/rooms/:roomId')
    @UseGuards(new JwtAuthGuard(['user']))
    async removeRoomFromFolder(
        @Param('folderId') folderId: string,
        @Param('roomId') roomId: string,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.remove-room', {
            folderId,
            roomId,
            context,
        });
    }

    @Get('folders/:folderId/rooms')
    @UseGuards(new JwtAuthGuard(['user']))
    async getFolderRooms(
        @Param('folderId') folderId: string,
        @HttpContext() context: any,
    ) {
        return this.chatClient.send('folder.get-rooms', {
            folderId,
            context,
        });
    }

    @Get('saved-messages')
    @UseGuards(new JwtAuthGuard(['user']))
    async getSavedMessagesRoom(@HttpContext() context: any) {
        return this.chatClient.send('chat.get-saved-room', { context: context });
    }

    @Patch(':roomId/archive')
    @UseGuards(new JwtAuthGuard(['user']))
    async archiveRoom(
        @Param('roomId') roomId,
        @HttpContext() context
    ) {
        return this.chatClient.send('room.archive', { roomId, context });
    }

    @Patch(':roomId/unarchive')
    @UseGuards(new JwtAuthGuard(['user']))
    async unarchiveRoom(
        @Param('roomId') roomId,
        @HttpContext() context
    ) {
        return this.chatClient.send('room.unarchive', { roomId, context });
    }

    @Get(':roomId/wallpaper')
    @UseGuards(new JwtAuthGuard(['user']))
    async getWallpapers(
        @Param('roomId') roomId: string,
        @HttpContext() context: any
    ) {
        return this.chatClient.send('wallpaper.list', {
            roomId: roomId,
            context: context
        });
    }

    @Get(':roomId/wallpaper/effective')
    @UseGuards(new JwtAuthGuard(['user']))
    async getEffectiveWallpaper(
        @Param('roomId') roomId: string,
        @HttpContext() context: any
    ) {
        return this.chatClient.send('wallpaper.effective.get', { roomId, context });
    }

    @Get('wallpaper/global/list')
    @UseGuards(new JwtAuthGuard(['user']))
    async getSavedGlobalWallpapers(@HttpContext() context: any) {
        return this.chatClient.send('wallpaper.global.list', { context });
    }

    @Get('rooms/:roomId/media')
    @UseGuards(new JwtAuthGuard(['user']))
    async getRoomMediaList(
        @Param('roomId') roomId: string,
        @HttpContext() context: any,
        @Query('type') type?: string,
        @Query('page') page: number = 1,
        @Query('limit') limit: number = 20
    ) {
        return this.chatClient.send('room.media.list', {
            roomId,
            type,
            page: Number(page) || 1,
            limit: Number(limit) || 20,
            context
        })
    }
}
