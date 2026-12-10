/**
 * Short lines mapped to FY27 Slack First pillars:
 * people + agents + platforms, conversational context, and Slackbot as the front door.
 * Copy stays to one line so the run stays fast.
 */

export function pickupLine(teammate: string, app: string): string {
  return `${teammate} joined the thread via ${app}.`;
}

export function streakLine(streak: number): string | null {
  if (streak === 3) return 'People are using AI together.';
  if (streak === 5) return 'Shared context is collecting.';
  if (streak === 8) return 'Intelligence is compounding.';
  if (streak > 0 && streak % 4 === 0) return `Streak ${streak}. The thread is in flow.`;
  return null;
}

export function speedLine(): string {
  return 'The thread is moving faster.';
}

export function emailLine(): string {
  return 'Email landed in the thread. Don\'t open it.';
}

export function emailTitle(): string {
  return 'You opened the email.';
}

export function emailSubtitle(): string {
  return 'That inbox detour ended your run. Next time, keep it in the thread.';
}

export function collisionTitle(): string {
  return 'The thread collided.';
}

export function collisionSubtitle(hitWall: boolean): string {
  return hitWall ? 'Your thread reached the edge of the board.' : 'Your thread ran into itself.';
}

export function winTitle(): string {
  return 'The workspace is full.';
}

export function winSubtitle(): string {
  return 'People, agents, and platforms filled the thread.';
}

export function submitLine(): string {
  return 'Posted to Top threads.';
}

export function shareLine(score: number, length: number, appNames: string[]): string {
  const apps = appNames.length > 0 ? appNames.join(', ') : 'no apps yet';
  return `Slack Sleigh: Holiday Edition · ${score} pts · ${length} in the thread · ${apps}`;
}
