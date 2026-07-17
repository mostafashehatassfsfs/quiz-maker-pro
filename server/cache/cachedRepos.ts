import { withCache, cacheDel } from "./redis.js";
import {
  categoriesRepo, subcategoriesRepo, quizzesRepo, classesRepo,
  attemptsRepo, plansRepo, leaderboardRepo,
} from "../db/repositories.js";

const TTL = {
  CATEGORIES: 300,
  QUIZZES: 120,
  CLASSES: 300,
  PLANS: 600,
  LEADERBOARD: 60,
  ATTEMPTS: 60,
};

function tKey(teacherId: string, resource: string) {
  return `teacher:${teacherId}:${resource}`;
}

export const cachedCategories = {
  async findByTeacher(teacherId: string) {
    const cats = await withCache(
      tKey(teacherId, "categories"),
      () => categoriesRepo.findByTeacher(teacherId),
      TTL.CATEGORIES
    );
    const subs = await withCache(
      tKey(teacherId, "subcategories"),
      () => subcategoriesRepo.findByTeacher(teacherId),
      TTL.CATEGORIES
    );
    return cats.map((c: any) => ({
      ...c,
      subcategories: subs.filter((s: any) => s.category_id === c.id),
    }));
  },
  async invalidate(teacherId: string) {
    await cacheDel(tKey(teacherId, "categories"));
    await cacheDel(tKey(teacherId, "subcategories"));
  },
};

export const cachedQuizzes = {
  async findByTeacher(teacherId: string) {
    return withCache(
      tKey(teacherId, "quizzes"),
      () => quizzesRepo.findByTeacher(teacherId),
      TTL.QUIZZES
    );
  },
  async invalidate(teacherId: string) {
    await cacheDel(tKey(teacherId, "quizzes"));
  },
};

export const cachedClasses = {
  async findByTeacher(teacherId: string) {
    return withCache(
      tKey(teacherId, "classes"),
      () => classesRepo.findByTeacher(teacherId),
      TTL.CLASSES
    );
  },
  async invalidate(teacherId: string) {
    await cacheDel(tKey(teacherId, "classes"));
  },
};

export const cachedPlans = {
  async findAll() {
    return withCache("plans:all", () => plansRepo.findAll(), TTL.PLANS);
  },
  async invalidate() {
    await cacheDel("plans:all");
  },
};

export const cachedLeaderboard = {
  async findByTeacher(teacherId: string) {
    return withCache(
      tKey(teacherId, "leaderboard"),
      () => leaderboardRepo.findByTeacher(teacherId),
      TTL.LEADERBOARD
    );
  },
  async invalidate(teacherId: string) {
    await cacheDel(tKey(teacherId, "leaderboard"));
  },
};

export const cachedAttempts = {
  async findByTeacher(teacherId: string) {
    return withCache(
      tKey(teacherId, "attempts"),
      () => attemptsRepo.findByTeacher(teacherId),
      TTL.ATTEMPTS
    );
  },
  async invalidate(teacherId: string) {
    await cacheDel(tKey(teacherId, "attempts"));
  },
};
