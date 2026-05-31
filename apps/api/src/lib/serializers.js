export function withoutPasswordHash(user) {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}
