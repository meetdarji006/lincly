import { ROLES } from "@lincly/shared";

export function isOwnerRole(role) {
  return role === ROLES.OWNER || role === ROLES.SUPER_ADMIN;
}

export function isTeacherRole(role) {
  return role === ROLES.TEACHER;
}

export function isStudentRole(role) {
  return role === ROLES.STUDENT;
}
