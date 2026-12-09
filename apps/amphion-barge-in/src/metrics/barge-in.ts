export interface BargeInRecord {
  id: number
  tUserOnset: number
  tYield: number | null
  tAgentStopped: number | null
}

export function yieldLatencyMs(record: BargeInRecord): number | null {
  if (record.tYield == null) return null
  return record.tYield - record.tUserOnset
}

export function stopLatencyMs(record: BargeInRecord): number | null {
  if (record.tAgentStopped == null) return null
  return record.tAgentStopped - record.tUserOnset
}

export class BargeInTracker {
  private agentAudible = false
  private nextId = 1
  private readonly items: BargeInRecord[] = []
  private openIndex: number | null = null

  isAgentAudible(): boolean {
    return this.agentAudible
  }

  setAgentAudible(active: boolean, timeMs: number): void {
    this.agentAudible = active
    if (!active) this.markStopped(timeMs)
  }

  onUserOnset(timeMs: number): BargeInRecord | null {
    if (!this.agentAudible) return null
    const open = this.openRecord()
    if (open && open.tAgentStopped == null) return null
    const record: BargeInRecord = {
      id: this.nextId,
      tUserOnset: timeMs,
      tYield: null,
      tAgentStopped: null,
    }
    this.nextId += 1
    this.items.push(record)
    this.openIndex = this.items.length - 1
    return record
  }

  onYield(timeMs: number): void {
    const open = this.openRecord()
    if (!open || open.tYield != null) return
    open.tYield = timeMs
    if (!this.agentAudible) this.markStopped(timeMs)
  }

  records(): BargeInRecord[] {
    return this.items.map((item) => ({ ...item }))
  }

  reset(): void {
    this.items.length = 0
    this.openIndex = null
    this.nextId = 1
    this.agentAudible = false
  }

  private openRecord(): BargeInRecord | null {
    if (this.openIndex == null) return null
    return this.items[this.openIndex] ?? null
  }

  private markStopped(timeMs: number): void {
    const open = this.openRecord()
    if (!open || open.tYield == null || open.tAgentStopped != null) return
    open.tAgentStopped = timeMs
  }
}
