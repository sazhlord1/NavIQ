export type Status = 'backlog' | 'doing' | 'done'
/** نام ستون‌های بورد */
export const STATUS: Record<Status, string> = { backlog: 'Backlog', doing: 'Doing', done: 'Done' }
