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

export interface RunImpactInput {
  teammates: number;
  aiAgents: number;
  workApps: number;
  openedEmail: boolean;
}

export interface ImpactLine {
  mode: 'Human to Human' | 'Human to AI' | 'AI to AI';
  text: string;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function runImpact({ teammates, aiAgents, workApps, openedEmail }: RunImpactInput): ImpactLine[] {
  const people = plural(teammates, 'teammate', 'teammates');
  return [
    {
      mode: 'Human to Human',
      text: openedEmail
        ? `${people} worked in one shared thread, until email pulled the work out of it.`
        : `${people} worked in one shared thread, out in the open.`,
    },
    {
      mode: 'Human to AI',
      text: aiAgents > 0
        ? `${plural(aiAgents, 'AI agent or model', 'AI agents and models')} joined with shared context, ${aiAgents === 1 ? 'working' : 'each working'} within the permissions of the person it helps.`
        : 'No AI joined this run. Catch Claude, ChatGPT, Agentforce, and more to bring AI into the thread.',
    },
    {
      mode: 'AI to AI',
      text: workApps + aiAgents > 0
        ? `${plural(workApps + aiAgents, 'app', 'apps')} plugged into Slack, where MCP connects agents to tools and context. Agent-to-agent handoffs (A2A) are coming soon.`
        : 'Plug in apps to connect agents to tools and context through MCP. Agent-to-agent handoffs (A2A) are coming soon.',
    },
  ];
}

export function impactClosing(): string {
  return 'Slack is the AI infrastructure where people, apps, and agents work together.';
}

export function submitLine(): string {
  return 'Posted to Top threads.';
}

export function shareLine(score: number, length: number, appNames: string[]): string {
  const apps = appNames.length > 0 ? appNames.join(', ') : 'no apps yet';
  return `Slack Sleigh: Holiday Edition · ${score} pts · ${length} in the thread · ${apps}`;
}
