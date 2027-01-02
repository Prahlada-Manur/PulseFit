import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { JwtPayload } from '../common/jwt-payload.interface.js';
import { AddExerciseDto } from './dto/add-exercise.dto.js';
import { CreateWorkoutDto } from './dto/create-workout.dto.js';
import { UpdateExerciseDto } from './dto/update-exercise.dto.js';
import { UpdateWorkoutDto } from './dto/update-workout.dto.js';
import { WorkoutsService } from './workouts.service.js';

@ApiTags('Workouts')
@ApiBearerAuth()
@Controller('workouts')
export class WorkoutsController {
  constructor(private readonly workoutsService: WorkoutsService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a workout',
    description: 'Creates a workout for the authenticated user.',
  })
  create(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateWorkoutDto,
  ) {
    return this.workoutsService.create(user.sub, dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List workouts',
    description: 'Returns all workouts belonging to the authenticated user.',
  })
  findAll(@CurrentUser() user: JwtPayload) {
    return this.workoutsService.findAll(user.sub);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a workout',
    description: 'Returns a single workout owned by the authenticated user.',
  })
  findOne(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.workoutsService.findOne(user.sub, id);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update a workout',
    description: 'Updates details for a workout owned by the authenticated user.',
  })
  update(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
    @Body() dto: UpdateWorkoutDto,
  ) {
    return this.workoutsService.update(user.sub, id, dto);
  }

  @Patch(':id/complete')
  @ApiOperation({
    summary: 'Mark a workout complete',
    description: 'Marks an existing workout as completed.',
  })
  complete(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ) {
    return this.workoutsService.complete(user.sub, id);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete a workout',
    description: 'Deletes a workout and its associated exercises.',
  })
  async remove(
    @CurrentUser() user: JwtPayload,
    @Param('id') id: string,
  ): Promise<void> {
    await this.workoutsService.remove(user.sub, id);
  }

  @Post(':id/exercises')
  @ApiOperation({
    summary: 'Add a workout exercise',
    description: 'Adds an exercise to a workout owned by the authenticated user.',
  })
  addExercise(
    @CurrentUser() user: JwtPayload,
    @Param('id') workoutId: string,
    @Body() dto: AddExerciseDto,
  ) {
    return this.workoutsService.addExercise(
      user.sub,
      workoutId,
      dto,
    );
  }

  @Patch(':id/exercises/:exerciseId')
  @ApiOperation({
    summary: 'Update a workout exercise',
    description: 'Updates an exercise belonging to the specified workout.',
  })
  updateExercise(
    @CurrentUser() user: JwtPayload,
    @Param('id') workoutId: string,
    @Param('exerciseId') exerciseId: string,
    @Body() dto: UpdateExerciseDto,
  ) {
    return this.workoutsService.updateExercise(
      user.sub,
      workoutId,
      exerciseId,
      dto,
    );
  }

  @Delete(':id/exercises/:exerciseId')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete a workout exercise',
    description: 'Deletes an exercise from a workout owned by the authenticated user.',
  })
  async removeExercise(
    @CurrentUser() user: JwtPayload,
    @Param('id') workoutId: string,
    @Param('exerciseId') exerciseId: string,
  ): Promise<void> {
    await this.workoutsService.removeExercise(
      user.sub,
      workoutId,
      exerciseId,
    );
  }
}
