import {
    Body,
    Controller,
    Delete,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
    Req,
    UnauthorizedException,
    UseGuards,
} from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiCreatedResponse,
    ApiNoContentResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { CreateReviewDto } from './dto/request/create-review.dto.js';
import { ReviewQueryDto } from './dto/request/review-query.dto.js';
import { UpdateReviewDto } from './dto/request/update-review.dto.js';
import {
    ReviewListResponseDto,
    ReviewResponseDto,
    VehicleReviewListResponseDto,
} from './dto/response/review-response.dto.js';
import { ReviewsService } from './reviews.service.js';

interface AuthenticatedRequest extends Request {
    user?: {
        id?: string;
        sub?: string;
        role?: UserRole;
    };
}

@Controller()
@ApiTags('Reviews')
export class ReviewsController {
    constructor(private readonly reviewsService: ReviewsService) {}

    @Post('bookings/:bookingId/reviews')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.CUSTOMER)
    @ApiBearerAuth('access-token')
    @ApiOperation({ summary: 'Review a completed booking' })
    @ApiCreatedResponse({
        description: 'Review created.',
        type: ReviewResponseDto,
    })
    createReview(
        @Req() req: AuthenticatedRequest,
        @Param('bookingId', ParseUUIDPipe) bookingId: string,
        @Body() dto: CreateReviewDto,
    ) {
        return this.reviewsService.createReview(
            bookingId,
            this.getAuthenticatedUserId(req),
            dto,
        );
    }

    @Get('vehicles/:vehicleId/reviews')
    @ApiOperation({ summary: 'Get public reviews for a vehicle' })
    @ApiOkResponse({ type: VehicleReviewListResponseDto })
    findVehicleReviews(
        @Param('vehicleId', ParseUUIDPipe) vehicleId: string,
        @Query() query: ReviewQueryDto,
    ) {
        return this.reviewsService.findVehicleReviews(vehicleId, query);
    }

    @Get('reviews/my')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.CUSTOMER)
    @ApiBearerAuth('access-token')
    @ApiOkResponse({ type: ReviewListResponseDto })
    findMyReviews(
        @Req() req: AuthenticatedRequest,
        @Query() query: ReviewQueryDto,
    ) {
        return this.reviewsService.findMyReviews(
            this.getAuthenticatedUserId(req),
            query,
        );
    }

    @Get('reviews/admin')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiBearerAuth('access-token')
    @ApiOkResponse({ type: ReviewListResponseDto })
    findAllForAdmin(@Query() query: ReviewQueryDto) {
        return this.reviewsService.findAllForAdmin(query);
    }

    @Patch('reviews/admin/:id/hide')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiBearerAuth('access-token')
    @ApiOkResponse({ type: ReviewResponseDto })
    hideReview(@Param('id', ParseUUIDPipe) id: string) {
        return this.reviewsService.setReviewHidden(id, true);
    }

    @Patch('reviews/admin/:id/unhide')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    @ApiBearerAuth('access-token')
    @ApiOkResponse({ type: ReviewResponseDto })
    unhideReview(@Param('id', ParseUUIDPipe) id: string) {
        return this.reviewsService.setReviewHidden(id, false);
    }

    @Patch('reviews/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.CUSTOMER)
    @ApiBearerAuth('access-token')
    @ApiOkResponse({ type: ReviewResponseDto })
    updateMyReview(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateReviewDto,
    ) {
        return this.reviewsService.updateMyReview(
            id,
            this.getAuthenticatedUserId(req),
            dto,
        );
    }

    @Delete('reviews/:id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.CUSTOMER)
    @ApiBearerAuth('access-token')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiNoContentResponse({ description: 'Review deleted.' })
    deleteMyReview(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<void> {
        return this.reviewsService.deleteMyReview(
            id,
            this.getAuthenticatedUserId(req),
        );
    }

    private getAuthenticatedUserId(req: AuthenticatedRequest): string {
        const userId = req.user?.id ?? req.user?.sub;

        if (!userId) {
            throw new UnauthorizedException('Authenticated user ID is missing');
        }

        return userId;
    }
}
