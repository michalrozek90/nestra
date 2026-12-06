import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { ShoppingList, ShoppingListSummaryList } from '@nestra/contracts';
import { ZodResponse } from 'nestjs-zod';

import { JwtAuthGuard, type RequestWithAccessToken } from '../auth';
import { ApiErrorResponseDto } from '../common/api-error-response.dto';
import { ApiException } from '../common/api.exception';
import { AddShoppingListItemEnsuringListDto } from './dto/add-shopping-list-item-ensuring-list.dto';
import { AddShoppingListItemDto } from './dto/add-shopping-list-item.dto';
import { ApplyShoppingListPresetsDto } from './dto/apply-shopping-list-presets.dto';
import { CreateShoppingListFromPresetDto } from './dto/create-shopping-list-from-preset.dto';
import { CreateShoppingListDto } from './dto/create-shopping-list.dto';
import { ShoppingListItemRouteParametersDto } from './dto/shopping-list-item-route-parameters.dto';
import { ShoppingListRouteParametersDto } from './dto/shopping-list-route-parameters.dto';
import { ShoppingListSummaryListDto } from './dto/shopping-list-summary-list.dto';
import { ReplaceShoppingListOrderDto } from './dto/replace-shopping-list-order.dto';
import { ShoppingListDto } from './dto/shopping-list.dto';
import { UpdateShoppingListItemDto } from './dto/update-shopping-list-item.dto';
import { UpdateShoppingListDto } from './dto/update-shopping-list.dto';
import { ShoppingListsService } from './shopping-lists.service';

@ApiTags('shopping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shopping/lists')
@ApiInternalServerErrorResponse({
  description: 'An unexpected server error occurred.',
  type: ApiErrorResponseDto,
})
export class ShoppingListsController {
  constructor(private readonly shoppingListsService: ShoppingListsService) {}

  @Get()
  @ApiOperation({ summary: 'List shopping lists owned by the authenticated user' })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListSummaryListDto })
  @ApiOkResponse({ type: ShoppingListSummaryListDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  async listLists(@Req() request: RequestWithAccessToken): Promise<ShoppingListSummaryList> {
    return this.shoppingListsService.listLists(this.getAuthenticatedUserId(request));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create an empty shopping list for the authenticated user' })
  @ApiBody({ type: CreateShoppingListDto })
  @ZodResponse({ status: HttpStatus.CREATED, type: ShoppingListDto })
  @ApiCreatedResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  async createList(
    @Req() request: RequestWithAccessToken,
    @Body() listInput: CreateShoppingListDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.createList(
      this.getAuthenticatedUserId(request),
      listInput.name,
    );
  }

  @Post('with-item')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Add a product to the latest owned list, creating that list in the same transaction when none exists',
  })
  @ApiBody({ type: AddShoppingListItemEnsuringListDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async addItemEnsuringList(
    @Req() request: RequestWithAccessToken,
    @Body() input: AddShoppingListItemEnsuringListDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.addItemEnsuringList(
      this.getAuthenticatedUserId(request),
      input,
    );
  }

  @Post('from-preset')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Start an owned shopping list from an owned preset' })
  @ApiBody({ type: CreateShoppingListFromPresetDto })
  @ZodResponse({ status: HttpStatus.CREATED, type: ShoppingListDto })
  @ApiCreatedResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async createListFromPreset(
    @Req() request: RequestWithAccessToken,
    @Body() listInput: CreateShoppingListFromPresetDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.createListFromPreset(
      this.getAuthenticatedUserId(request),
      listInput,
    );
  }

  @Get(':listId')
  @ApiOperation({ summary: 'Fetch one owned shopping list and its products' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async getList(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.getList(
      this.getAuthenticatedUserId(request),
      parameters.listId,
    );
  }

  @Patch(':listId')
  @ApiOperation({ summary: 'Rename an owned shopping list' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: UpdateShoppingListDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async renameList(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
    @Body() listInput: UpdateShoppingListDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.updateList(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      listInput,
    );
  }

  @Put(':listId/order')
  @ApiOperation({ summary: 'Replace the manual product order of an owned shopping list' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: ReplaceShoppingListOrderDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async replaceManualOrder(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
    @Body() order: ReplaceShoppingListOrderDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.replaceManualOrder(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      order,
    );
  }

  @Delete(':listId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an owned shopping list without deleting remembered products' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse({ description: 'The shopping list was deleted.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async deleteList(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
  ): Promise<void> {
    await this.shoppingListsService.deleteList(
      this.getAuthenticatedUserId(request),
      parameters.listId,
    );
  }

  @Post(':listId/items')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Add a product to an owned shopping list, merging a duplicate by quantity',
  })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: AddShoppingListItemDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async addItem(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
    @Body() itemInput: AddShoppingListItemDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.addItem(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      itemInput,
    );
  }

  @Post(':listId/presets')
  @ApiOperation({ summary: 'Add one or more owned presets to an existing shopping list' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: ApplyShoppingListPresetsDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async applyPresets(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListRouteParametersDto,
    @Body() presetInput: ApplyShoppingListPresetsDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.applyPresets(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      presetInput,
    );
  }

  @Patch(':listId/items/:itemId')
  @ApiOperation({
    summary: 'Change an owned list row quantity or point it at another remembered product',
  })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'itemId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiBody({ type: UpdateShoppingListItemDto })
  @ZodResponse({ status: HttpStatus.OK, type: ShoppingListDto })
  @ApiOkResponse({ type: ShoppingListDto })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  @ApiConflictResponse({ type: ApiErrorResponseDto })
  async updateItem(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListItemRouteParametersDto,
    @Body() itemInput: UpdateShoppingListItemDto,
  ): Promise<ShoppingList> {
    return this.shoppingListsService.updateItem(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      parameters.itemId,
      itemInput,
    );
  }

  @Delete(':listId/items/:itemId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Remove one product row from an owned shopping list' })
  @ApiParam({ name: 'listId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiParam({ name: 'itemId', required: true, schema: { type: 'string', format: 'uuid' } })
  @ApiNoContentResponse({ description: 'The shopping-list item was removed.' })
  @ApiBadRequestResponse({ type: ApiErrorResponseDto })
  @ApiUnauthorizedResponse({ type: ApiErrorResponseDto })
  @ApiNotFoundResponse({ type: ApiErrorResponseDto })
  async removeItem(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingListItemRouteParametersDto,
  ): Promise<void> {
    await this.shoppingListsService.removeItem(
      this.getAuthenticatedUserId(request),
      parameters.listId,
      parameters.itemId,
    );
  }

  private getAuthenticatedUserId(request: RequestWithAccessToken): string {
    const accessToken = request.accessToken;

    if (accessToken === undefined) {
      throw new ApiException(
        'AUTH_ACCESS_TOKEN_INVALID',
        'The access token is invalid.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    return accessToken.userId;
  }
}
