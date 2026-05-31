// Barrel file — re-exports all dashboard repository methods from domain subdirectories.
// All existing imports (`import { dashboardRepository } from "./dashboard.repository.js"`)
// continue to work unchanged.

import * as studentRepo from "./student/student.repository.js";
import * as batchRepo from "./batch/batch.repository.js";
import * as teacherRepo from "./teacher/teacher.repository.js";
import * as leaderboardRepo from "./leaderboard/leaderboard.repository.js";
import * as sharedRepo from "./shared/shared.repository.js";

export const dashboardRepository = {
  ...studentRepo,
  ...batchRepo,
  ...teacherRepo,
  ...leaderboardRepo,
  ...sharedRepo,
};
