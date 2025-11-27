export async function updateUserStreak(user) {
  const now = new Date();
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  if (!user.lastActiveDate) {
    user.streak = 1;
    user.lastActiveDate = now;
    await user.save();
    return true;
  }

  const lastActive = new Date(user.lastActiveDate);
  lastActive.setHours(0, 0, 0, 0);

  const diffTime = Math.abs(today - lastActive);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));


  if (diffDays === 0) {
    return false;
  }
  if (diffDays === 1) {
    user.streak += 1;
  } 
  else {
    user.streak = 1;
  }

  user.lastActiveDate = now;
  await user.save();
  return true;
}