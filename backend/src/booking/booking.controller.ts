import {
    Body,
    Controller,
    Get,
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
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { BookingService } from './booking.service.js';
import { CompleteExpiredBookingsResponseDto } from './dto/response/complete-expired-bookings-response.dto.js';

import { CreateBookingDto } from './dto/request/create-booking.dto.js';
import { CheckAvailabilityDto } from './dto/request/check-availability.dto.js';
import { SearchAvailableVehiclesDto } from './dto/request/search-available-vehicles.dto.js';
import { BookingQueryDto } from './dto/request/booking-query.dto.js';

interface AuthenticatedUser {
    id?: string;
    sub?: string;
    email?: string;
    role?: UserRole;
}

interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}

@Controller('bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiTags('Bookings')
@ApiBearerAuth('access-token')
export class BookingController {
    constructor(
        private readonly bookingService: BookingService,
    ) { }

    @Get()
    @Roles(UserRole.ADMIN)
    findAllBookings(@Query() query: BookingQueryDto) {
        return this.bookingService.findAllBookings(query);
    }

    @Get('available-vehicles')
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    searchAvailableVehicles(
        @Req() req: AuthenticatedRequest,
        @Query() query: SearchAvailableVehiclesDto,
    ) {
        const userId = this.getAuthenticatedUserId(req);

        return this.bookingService.searchAvailableVehicles(query, userId);
    }

    @Get('availability')
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    checkAvailability(
        @Req() req: AuthenticatedRequest,
        @Query() query: CheckAvailabilityDto,
    ) {
        const userId = this.getAuthenticatedUserId(req);

        return this.bookingService.checkAvailability(query, userId);
    }

    @Get('my')
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    findCustomerBookings(
        @Req() req: AuthenticatedRequest,
        @Query() query: BookingQueryDto,
    ) {
        const customerId = this.getAuthenticatedUserId(req);

        return this.bookingService.findCustomerBookings(customerId, query);
    }

    @Get('owner')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    findOwnerBookings(
        @Req() req: AuthenticatedRequest,
        @Query() query: BookingQueryDto,
    ) {
        const ownerId = this.getAuthenticatedUserId(req);

        return this.bookingService.findOwnerBookings(ownerId, query);
    }

    @Get('owner/:id')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    findOwnerBookingById(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.bookingService.findOwnerBookingById(
            id,
            actorId,
            req.user?.role,
        );
    }

    @Get(':id')
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    findCustomerBookingById(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.bookingService.findCustomerBookingById(
            id,
            actorId,
            req.user?.role,
        );
    }

    //create booking// /api/bookings
    @Post()
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    create(
        @Req() req: AuthenticatedRequest,
        @Body() createBookingDto: CreateBookingDto,
    ) {
        const customerId = this.getAuthenticatedUserId(req);

        return this.bookingService.create(createBookingDto, customerId);
    }

    @Patch(':id/cancel')
    @Roles(UserRole.CUSTOMER, UserRole.ADMIN)
    cancelBooking(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.bookingService.cancelBooking(
            id,
            actorId,
            req.user?.role,
        );
    }

    @Patch(':id/approve')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    approveBooking(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.bookingService.approveBooking(
            id,
            actorId,
            req.user?.role,
        );
    }

    @Patch(':id/reject')
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    rejectBooking(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.bookingService.rejectBooking(
            id,
            actorId,
            req.user?.role,
        );
    }

    @Post('complete-expired')
    @Roles(UserRole.ADMIN)
    @ApiOperation({
        summary: 'Complete expired active bookings',
        description:
            'Completes ACTIVE bookings whose scheduled return time has passed. Only administrators may trigger this operation.',
    })
    @ApiOkResponse({
        description: 'Expired bookings completed.',
        type: CompleteExpiredBookingsResponseDto,
    })
    completeExpiredBookings(): Promise<CompleteExpiredBookingsResponseDto> {
        return this.bookingService.completeExpiredBookings();
    }

    private getAuthenticatedUserId(req: AuthenticatedRequest): string {
        const userId = req.user?.id ?? req.user?.sub;

        if (!userId) {
            throw new UnauthorizedException('Authenticated user ID is missing');
        }

        return userId;
    }
}
