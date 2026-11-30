import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UserRole } from '../generated/prisma/enums';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { AiService } from './ai.service';
import { AiChatDto } from './dto/ai-chat.dto';
import { AiConversationQueryDto } from './dto/ai-conversation-query.dto';
import type {
  AiChatResponse,
  AiConversationDetail,
  AiConversationList,
} from './ai.types';

@ApiTags('ai')
@ApiBearerAuth()
@Roles(UserRole.STUDENT)
@Controller({ path: 'ai', version: '1' })
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiOperation({ summary: 'Chat with the student AI assistant' })
  @ApiCreatedResponse({
    schema: {
      example: {
        conversationId: 'b6f52bd8-52b1-4d4a-a251-49dc7938197a',
        reply: 'Your GPA is 3.42.',
        cards: [],
      },
    },
  })
  chat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: AiChatDto,
  ): Promise<AiChatResponse> {
    return this.aiService.chat(user, body.message, body.conversationId);
  }

  @Get('conversations')
  @ApiOperation({ summary: 'List the current student AI conversations' })
  @ApiOkResponse({ description: 'Conversation summaries' })
  listConversations(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: AiConversationQueryDto,
  ): Promise<AiConversationList> {
    return this.aiService.listConversations(user, query.page, query.limit);
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Get an AI conversation and its messages' })
  @ApiOkResponse({ description: 'Conversation detail' })
  getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AiConversationDetail> {
    return this.aiService.getConversation(user, id);
  }

  @Post('actions/:id/confirm')
  @ApiOperation({ summary: 'Confirm and submit a pending AI application' })
  @ApiOkResponse({
    schema: { example: { success: true, applicationId: 'application-id' } },
  })
  confirmAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: true; applicationId: string }> {
    return this.aiService.confirmAction(user, id);
  }

  @Post('actions/:id/cancel')
  @ApiOperation({ summary: 'Cancel a pending AI application' })
  @ApiOkResponse({ schema: { example: { success: true } } })
  cancelAction(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<{ success: true }> {
    return this.aiService.cancelAction(user, id);
  }
}
