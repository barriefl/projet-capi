export interface Feature {
  id: string
  titre: string
  complexite: number | null
}

export interface Backlog {
  projet: string
  fonctionnalites: Feature[]
  regle_choisie: string | null
}

function validateBacklog(data: unknown): Backlog {
  if (typeof data !== 'object' || data === null) {
    throw new Error('La structure du fichier est invalide.')
  }

  const backlog = data as Record<string, unknown>

  if (typeof backlog.projet !== 'string' || backlog.projet.trim() === '') {
    throw new Error("Le champ 'projet' est manquant ou invalide.")
  }

  if (!Array.isArray(backlog.fonctionnalites) || backlog.fonctionnalites.length === 0) {
    throw new Error("Le champ 'fonctionnalites' est manquant ou vide.")
  }

  const validRules = ['stricte', 'majorite_absolue']

  if (
    backlog.regle_choisie !== null &&
    (typeof backlog.regle_choisie !== 'string' || !validRules.includes(backlog.regle_choisie))
  ) {
    throw new Error("Le champ 'regle_choisie' doit être 'stricte', 'majorite_absolue' ou null.")
  }

  const seenIds = new Set<string>()

  const fonctionnalites: Feature[] = backlog.fonctionnalites.map((fonctionnalite, index) => {
    if (typeof fonctionnalite !== 'object' || fonctionnalite === null) {
      throw new Error(`La fonctionnalité #${index + 1} n'est pas valide.`)
    }

    const item = fonctionnalite as Record<string, unknown>

    if (typeof item.id !== 'string' || item.id.trim() === '') {
      throw new Error(
        `La fonctionnalité #${index + 1} doit avoir un 'id' valide (chaîne de caractères).`,
      )
    }

    if (seenIds.has(item.id)) {
      throw new Error(`La fonctionnalité #${index + 1} est présente plusieurs fois.`)
    }
    seenIds.add(item.id)

    if (typeof item.titre !== 'string' || item.titre.trim() === '') {
      throw new Error(
        `La fonctionnalité #${index + 1} doit avoir un 'titre' valide (chaîne de caractères).`,
      )
    }

    if (item.complexite !== null && typeof item.complexite !== 'number') {
      throw new Error(
        `La complexité de la fonctionnalité #${index + 1} doit être un nombre ou null.`,
      )
    }

    return {
      id: item.id,
      titre: item.titre,
      complexite: item.complexite as number | null,
    }
  })

  if (fonctionnalites.some((f) => f.complexite !== null) && backlog.regle_choisie === null) {
    throw new Error(
      "Un backlog déjà entamé doit obligatoirement avoir une 'regle_choisie' définie.",
    )
  }

  return {
    projet: backlog.projet,
    fonctionnalites,
    regle_choisie: backlog.regle_choisie,
  }
}

/**
 * Cette fonction parse le contenu d'un fichier JSON et le convertit en backlog validé (grâce à la fonction `validateBacklog`).
 *
 * @param json Une chaîne de caractères contenant le JSON du fichier importé.
 *
 * @returns Un objet de type `Backlog` au format `{ projet, fonctionnalites, regle_choisie }`.
 *
 * @throws
 * - Error si le fichier n'est pas un JSON valide.
 * - Error si le champ 'projet' ou 'fonctionnalites' est manquant ou invalide.
 * - Error si la règle choisie n'est pas 'stricte', 'majorite_absolue' ou null.
 * - Error si une fonctionnalité a un 'id', un 'titre' ou une 'complexite' invalide, ou un 'id' en double.
 * - Error si le backlog est déjà entamé sans 'regle_choisie' définie.
 */
export function parseBacklog(json: string): Backlog {
  let parsed: unknown

  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error("Le fichier fourni n'est pas un JSON valide.")
  }

  return validateBacklog(parsed)
}

/**
 * Cette fonction convertit un backlog en JSON pour la sauvegarde, utilisé pour la carte café ou l'export final.
 * Le backlog est encore validé avant d'être converti en JSON (grâce à la fonction `validateBacklog`).
 *
 * @param backlog Un objet de type `Backlog` à exporter.
 *
 * @returns Une chaîne de caractères contenant le JSON prêt à être téléchargé.
 *
 * @throws
 * - Error si le champ 'projet' ou 'fonctionnalites' est manquant ou invalide.
 * - Error si la règle choisie n'est pas 'stricte', 'majorite_absolue' ou null.
 * - Error si une fonctionnalité a un 'id', un 'titre' ou une 'complexite' invalide, ou un 'id' en double.
 * - Error si le backlog est déjà entamé sans 'regle_choisie' définie.
 */
export function serializeBacklog(backlog: Backlog): string {
  const validBacklog = validateBacklog(backlog)

  return JSON.stringify(validBacklog, null, 2)
}

export type ComplexityLevel = 'none' | 'low' | 'medium' | 'high'

export function getComplexityLevel(
  value: number | null,
  allValues: (number | null)[],
): ComplexityLevel {
  if (value === null) {
    return 'none'
  }

  const numbers = allValues.filter((v): v is number => v !== null).sort((a, b) => a - b)

  if (numbers.length === 0) return 'medium'

  const min = numbers[0]!
  const max = numbers[numbers.length - 1]!

  if (min === max) return 'medium'

  const q1 = min + (max - min) / 3
  const q2 = min + (2 * (max - min)) / 3

  if (value <= q1) return 'low'
  if (value <= q2) return 'medium'
  return 'high'
}

export type Resultat = { statut: 'valide'; complexite: number } | { statut: 'revote' }
