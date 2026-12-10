type MatomoCommand = [string, ...(string | number | boolean | string[] | undefined)[]]

interface MatomoQueue {
  push(command: MatomoCommand): number | void
}
