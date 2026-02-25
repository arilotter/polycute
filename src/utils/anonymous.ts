// Anonymous mode name mapping
// Generates stable "Person N" identifiers for privacy

export class AnonymousMapper {
  private idToNumber = new Map<string, number>()
  private nextNumber = 1

  getAnonymousName(personId: string): string {
    let number = this.idToNumber.get(personId)

    if (number === undefined) {
      number = this.nextNumber
      this.idToNumber.set(personId, number)
      this.nextNumber++
    }

    return `Person ${number}`
  }

  clear(): void {
    this.idToNumber.clear()
    this.nextNumber = 1
  }
}

// Global instance for the session
export const anonymousMapper = new AnonymousMapper()
