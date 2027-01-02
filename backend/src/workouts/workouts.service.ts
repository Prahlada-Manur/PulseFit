import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Prisma,
  type WorkoutExercise,
} from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AddExerciseDto } from './dto/add-exercise.dto.js';
import type { CreateWorkoutDto } from './dto/create-workout.dto.js';
import type { UpdateExerciseDto } from './dto/update-exercise.dto.js';
import type { UpdateWorkoutDto } from './dto/update-workout.dto.js';
import { Logger } from '../common/logger/logger.js';

type WorkoutWithExercises = Prisma.WorkoutGetPayload<{
  include: { exercises: true };
}>;

@Injectable()
export class WorkoutsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateWorkoutDto) {
    const workout = await this.prisma.workout.create({
      data: {
        userId,
        name: dto.name,
        workoutType: dto.workoutType,
        workoutDate: new Date(dto.workoutDate),
        notes: dto.notes ?? null,
      },
      include: { exercises: true },
    });

    Logger.info('Workout created', {
      userId,
      workoutId: workout.id,
    });

    return this.serializeWorkout(workout);
  }

  async findAll(userId: string) {
    const workouts = await this.prisma.workout.findMany({
      where: { userId },
      include: { exercises: true },
      orderBy: [
        { workoutDate: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    Logger.debug('Workouts fetched', {
      userId,
      count: workouts.length,
    });

    return workouts.map((workout) =>
      this.serializeWorkout(workout),
    );
  }

  async findOne(userId: string, id: string) {
    const workout = await this.prisma.workout.findFirst({
      where: { id, userId },
      include: { exercises: true },
    });

    if (!workout) {
      throw new NotFoundException('Workout not found');
    }

    return this.serializeWorkout(workout);
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateWorkoutDto,
  ) {
    await this.requireOwnedWorkout(userId, id);

    const data: Prisma.WorkoutUpdateInput = {};

    if (dto.name !== undefined) {
      data.name = dto.name;
    }

    if (dto.workoutType !== undefined) {
      data.workoutType = dto.workoutType;
    }

    if (dto.workoutDate !== undefined) {
      data.workoutDate = new Date(dto.workoutDate);
    }

    if (dto.notes !== undefined) {
      data.notes = dto.notes;
    }

    if (Object.keys(data).length === 0) {
      return this.findOne(userId, id);
    }

    const workout = await this.prisma.workout.update({
      where: { id },
      data,
      include: { exercises: true },
    });

    Logger.info('Workout updated', {
      userId,
      workoutId: id,
      fields: Object.keys(data),
    });

    return this.serializeWorkout(workout);
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.prisma.workout.deleteMany({
      where: { id, userId },
    });

    if (result.count === 0) {
      throw new NotFoundException('Workout not found');
    }

    Logger.info('Workout deleted', {
      userId,
      workoutId: id,
    });
  }

  async complete(userId: string, id: string) {
    await this.requireOwnedWorkout(userId, id);

    const workout = await this.prisma.workout.update({
      where: { id },
      data: { isCompleted: true },
      include: { exercises: true },
    });

    Logger.info('Workout completed', {
      userId,
      workoutId: id,
    });

    return this.serializeWorkout(workout);
  }

  async addExercise(
    userId: string,
    workoutId: string,
    dto: AddExerciseDto,
  ) {
    await this.requireOwnedWorkout(userId, workoutId);

    const exercise = await this.prisma.workoutExercise.create({
      data: {
        workoutId,
        exerciseName: dto.exerciseName,
        sets: dto.sets,
        reps: dto.reps,
        weight: new Prisma.Decimal(String(dto.weight)),
        notes: dto.notes ?? null,
      },
    });

    Logger.info('Exercise added', {
      userId,
      workoutId,
      exerciseId: exercise.id,
    });

    return this.serializeExercise(exercise);
  }

  async updateExercise(
    userId: string,
    workoutId: string,
    exerciseId: string,
    dto: UpdateExerciseDto,
  ) {
    const existing = await this.requireOwnedExercise(
      userId,
      workoutId,
      exerciseId,
    );

    const data: Prisma.WorkoutExerciseUpdateInput = {};

    if (dto.exerciseName !== undefined) {
      data.exerciseName = dto.exerciseName;
    }

    if (dto.sets !== undefined) {
      data.sets = dto.sets;
    }

    if (dto.reps !== undefined) {
      data.reps = dto.reps;
    }

    if (dto.weight !== undefined) {
      data.weight = new Prisma.Decimal(String(dto.weight));
    }

    if (dto.notes !== undefined) {
      data.notes = dto.notes;
    }

    if (Object.keys(data).length === 0) {
      return this.serializeExercise(existing);
    }

    const exercise = await this.prisma.workoutExercise.update({
      where: { id: exerciseId },
      data,
    });

    Logger.info('Exercise updated', {
      userId,
      workoutId,
      exerciseId,
      fields: Object.keys(data),
    });

    return this.serializeExercise(exercise);
  }

  async removeExercise(
    userId: string,
    workoutId: string,
    exerciseId: string,
  ): Promise<void> {
    const result = await this.prisma.workoutExercise.deleteMany({
      where: {
        id: exerciseId,
        workoutId,
        workout: { userId },
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Exercise not found');
    }

    Logger.info('Exercise deleted', {
      userId,
      workoutId,
      exerciseId,
    });
  }

  private async requireOwnedWorkout(
    userId: string,
    id: string,
  ): Promise<void> {
    const workout = await this.prisma.workout.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!workout) {
      throw new NotFoundException('Workout not found');
    }
  }

  private async requireOwnedExercise(
    userId: string,
    workoutId: string,
    exerciseId: string,
  ): Promise<WorkoutExercise> {
    const exercise = await this.prisma.workoutExercise.findFirst({
      where: {
        id: exerciseId,
        workoutId,
        workout: { userId },
      },
    });

    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }

    return exercise;
  }

  private serializeExercise(exercise: WorkoutExercise) {
    return {
      ...exercise,
      weight: exercise.weight.toString(),
    };
  }

  private serializeWorkout(workout: WorkoutWithExercises) {
    return {
      ...workout,
      exercises: workout.exercises.map((exercise) =>
        this.serializeExercise(exercise),
      ),
    };
  }
}
