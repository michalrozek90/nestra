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
  Query,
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
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { ShoppingProduct, ShoppingProductList } from '@nestra/contracts';
import { ZodResponse } from 'nestjs-zod';

import { JwtAuthGuard, type RequestWithAccessToken } from '../auth';
import { ApiErrorResponseDto } from '../common/api-error-response.dto';
import { ApiException } from '../common/api.exception';
import { CreateShoppingProductDto } from './dto/create-shopping-product.dto';
import { ShoppingProductListDto } from './dto/shopping-product-list.dto';
import { ShoppingProductRouteParametersDto } from './dto/shopping-product-route-parameters.dto';
import { ShoppingProductSuggestionQueryDto } from './dto/shopping-product-suggestion-query.dto';
import { ShoppingProductDto } from './dto/shopping-product.dto';
import { UpdateShoppingProductDto } from './dto/update-shopping-product.dto';
import { ShoppingProductsService } from './shopping-products.service';

@ApiTags('shopping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('shopping/products')
@ApiInternalServerErrorResponse({
  description: 'An unexpected server error occurred.',
  type: ApiErrorResponseDto,
})
export class ShoppingProductsController {
  constructor(private readonly shoppingProductsService: ShoppingProductsService) {}

  @Get()
  @ApiOperation({ summary: 'List active remembered products owned by the authenticated user' })
  @ZodResponse({
    status: HttpStatus.OK,
    description:
      'Owned remembered products that are still in suggestions, ordered by comparison key.',
    type: ShoppingProductListDto,
  })
  @ApiOkResponse({
    description:
      'Owned remembered products that are still in suggestions, ordered by comparison key.',
    type: ShoppingProductListDto,
  })
  @ApiUnauthorizedResponse({
    description: 'The access token is invalid.',
    type: ApiErrorResponseDto,
  })
  async listProducts(@Req() request: RequestWithAccessToken): Promise<ShoppingProductList> {
    return this.shoppingProductsService.listProducts(this.getAuthenticatedUserId(request));
  }

  @Get('suggestions')
  @ApiOperation({
    summary: 'List ranked remembered-product suggestions for the authenticated user',
  })
  @ApiQuery({
    name: 'query',
    required: false,
    description:
      'Optional product text. Empty text returns the highest-ranked remembered products. Typed text returns normalized matches, with stronger matches first.',
    schema: { type: 'string' },
  })
  @ZodResponse({
    status: HttpStatus.OK,
    description:
      'Up to 10 owned active remembered products, ranked for the empty or typed add-product field.',
    type: ShoppingProductListDto,
  })
  @ApiOkResponse({
    description:
      'Up to 10 owned active remembered products, ranked for the empty or typed add-product field.',
    type: ShoppingProductListDto,
  })
  @ApiBadRequestResponse({
    description: 'Query validation failed.',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'The access token is invalid.',
    type: ApiErrorResponseDto,
  })
  async listProductSuggestions(
    @Req() request: RequestWithAccessToken,
    @Query() query: ShoppingProductSuggestionQueryDto,
  ): Promise<ShoppingProductList> {
    return this.shoppingProductsService.listProductSuggestions(
      this.getAuthenticatedUserId(request),
      query.query,
    );
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Remember a product for the authenticated user' })
  @ApiBody({ type: CreateShoppingProductDto })
  @ZodResponse({
    status: HttpStatus.CREATED,
    description: 'The remembered product was created without recording a shopping-list usage.',
    type: ShoppingProductDto,
  })
  @ApiCreatedResponse({
    description: 'The remembered product was created without recording a shopping-list usage.',
    type: ShoppingProductDto,
  })
  @ApiBadRequestResponse({
    description: 'Request validation failed.',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'The access token is invalid.',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'The shopping category is missing or is not owned by the authenticated user.',
    type: ApiErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'The user already has a remembered product with the same normalized name.',
    type: ApiErrorResponseDto,
  })
  async createProduct(
    @Req() request: RequestWithAccessToken,
    @Body() productInput: CreateShoppingProductDto,
  ): Promise<ShoppingProduct> {
    return this.shoppingProductsService.createProduct(
      this.getAuthenticatedUserId(request),
      productInput.name,
      productInput.categoryId,
    );
  }

  @Patch(':productId')
  @ApiOperation({ summary: 'Rename or recategorize an owned remembered product' })
  @ApiParam({
    name: 'productId',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ApiBody({ type: UpdateShoppingProductDto })
  @ZodResponse({
    status: HttpStatus.OK,
    description: 'The remembered product was updated without recording a shopping-list usage.',
    type: ShoppingProductDto,
  })
  @ApiOkResponse({
    description: 'The remembered product was updated without recording a shopping-list usage.',
    type: ShoppingProductDto,
  })
  @ApiBadRequestResponse({
    description: 'Request or route parameter validation failed.',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'The access token is invalid.',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description:
      'The remembered product or shopping category is missing or is not owned by the authenticated user.',
    type: ApiErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'The user already has a remembered product with the same normalized name.',
    type: ApiErrorResponseDto,
  })
  async updateProduct(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingProductRouteParametersDto,
    @Body() productInput: UpdateShoppingProductDto,
  ): Promise<ShoppingProduct> {
    return this.shoppingProductsService.updateProduct(
      this.getAuthenticatedUserId(request),
      parameters.productId,
      productInput,
    );
  }

  @Delete(':productId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove an owned remembered product from suggestions' })
  @ApiParam({
    name: 'productId',
    required: true,
    schema: { type: 'string', format: 'uuid' },
  })
  @ZodResponse({
    status: HttpStatus.OK,
    description:
      'The remembered product was archived. Existing shopping lists and presets still reference it.',
    type: ShoppingProductDto,
  })
  @ApiOkResponse({
    description:
      'The remembered product was archived. Existing shopping lists and presets still reference it.',
    type: ShoppingProductDto,
  })
  @ApiBadRequestResponse({
    description: 'Route parameter validation failed.',
    type: ApiErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'The access token is invalid.',
    type: ApiErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'The remembered product is missing or is not owned by the authenticated user.',
    type: ApiErrorResponseDto,
  })
  async archiveProduct(
    @Req() request: RequestWithAccessToken,
    @Param() parameters: ShoppingProductRouteParametersDto,
  ): Promise<ShoppingProduct> {
    return this.shoppingProductsService.archiveProduct(
      this.getAuthenticatedUserId(request),
      parameters.productId,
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
