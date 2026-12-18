import {
    Controller,
    Get,
    Query,
    Post,
    Patch,
    Delete,
    Body,
    Param,
    UploadedFiles,
    UseInterceptors,
    UseGuards,
    Req,
    BadRequestException,
    UnauthorizedException,
    ParseUUIDPipe,
} from '@nestjs/common';
import type { Request } from 'express';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { VehiclesService } from './vehicles.service.js';

import { vehicleImagesInterceptor } from './interceptors/vehicle-images.interceptor.js';

import { VehicleQueryDto } from './dto/request/vehicle-query.dto.js';
import { AdminVehicleQueryDto } from './dto/request/admin-vehicle-query.dto.js';
import { CreateVehicleDto } from './dto/request/create-vehicle.dto.js';
import { UpdateVehicleDto } from './dto/request/update-vehicle.dto.js';
import { UpdateVehicleStatusDto } from './dto/request/update-vehicle-status.dto.js';

interface AuthenticatedUser {
    id?: string;
    sub?: string;
    email?: string;
    role?: UserRole;
}

interface AuthenticatedRequest extends Request {
    user?: AuthenticatedUser;
}

@Controller('vehicles')
export class VehiclesController {
    constructor(
        private readonly vehiclesService: VehiclesService,
    ) { }

    @Get()
    findAll(@Query() query: VehicleQueryDto) {
        return this.vehiclesService.findAll(
            query.page,
            query.limit,
        );
    }

    @Get('admin')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    findAllForAdmin(@Query() query: AdminVehicleQueryDto) {
        return this.vehiclesService.findAllForAdmin(query);
    }

    @Get('my')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    findMyVehicles(
        @Req() req: AuthenticatedRequest,
        @Query() query: VehicleQueryDto,
    ) {
        const ownerId = this.getAuthenticatedUserId(req);

        return this.vehiclesService.findMyVehicles(
            ownerId,
            query.page,
            query.limit,
        );
    }

    @Get(':id')
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.vehiclesService.findOne(id);
    }

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    @UseInterceptors(vehicleImagesInterceptor)
    create(
        @Req() req: AuthenticatedRequest,
        @Body() createVehicleDto: CreateVehicleDto,
        @UploadedFiles() files: Express.Multer.File[],
    ) {
        if (!files || files.length === 0) {
            throw new BadRequestException(
                'At least one vehicle image is required',
            );
        }

        const ownerId = this.getAuthenticatedUserId(req);

        return this.vehiclesService.create(
            createVehicleDto,
            files,
            ownerId,
        );
    }

    @Patch(':id/status')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.ADMIN)
    updateStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateVehicleStatusDto,
    ) {
        return this.vehiclesService.updateStatus(id, dto.status);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    update(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() updateVehicleDto: UpdateVehicleDto,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.vehiclesService.update(
            id,
            updateVehicleDto,
            actorId,
            req.user?.role,
        );
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.OWNER, UserRole.ADMIN)
    deactivate(
        @Req() req: AuthenticatedRequest,
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        const actorId = this.getAuthenticatedUserId(req);

        return this.vehiclesService.deactivate(id, actorId, req.user?.role);
    }

    private getAuthenticatedUserId(req: AuthenticatedRequest): string {
        const userId = req.user?.id ?? req.user?.sub;

        if (!userId) {
            throw new UnauthorizedException('Authenticated user ID is missing');
        }

        return userId;
    }
}
