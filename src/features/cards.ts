export const CARDS = [0, 1, 2, 3, 5, 8, 13, 20, 40, 100, 'coffee'] as const

export type Card = (typeof CARDS)[number]

export interface Vote {
  playerId: number
  card: Card
}

// On sélectionne la carte du joueur et on retourne la liste des votes mise à jour
// si le joueur avait déjà voté, on remplace son vote par le nouveau

/**
 * Cette fonction enregistre la carte choisie par un joueur.
 * Si le joueur avait déjà voté, son ancien vote est remplacé par le nouveau.
 *
 * @param votes Un tableau contenant les votes actuels.
 * @param playerId L'identifiant du joueur qui vote.
 * @param card La carte choisie par le joueur.
 *
 * @returns Un nouveau tableau de `Vote` contenant le vote du joueur.
 */
export function selectCard(votes: Vote[], playerId: number, card: Card): Vote[] {
  
  const otherVotes = votes.filter((vote) => vote.playerId !== playerId)
  const newVote: Vote = { playerId, card }

  return [...otherVotes, newVote]

}

// on compare la liste des votes avec la liste des joueurs pour savoir si tous les joueurs ont voté

/**
 * Cette fonction vérifie si tous les joueurs ont voté.
 *
 * @param votes Un tableau contenant les votes actuels.
 * @param playerIds Un tableau contenant les identifiants de tous les joueurs.
 *
 * @returns `true` si chaque joueur a un vote, `false` sinon.
 */
export function allPlayersVoted(votes: Vote[], playerIds: number[]): boolean {
  return playerIds.every((playerId) => votes.some((vote) => vote.playerId === playerId))
}

// on récupère la carte du joueur à partir de la liste des votes en fonction de son id

/**
 * Cette fonction récupère la carte jouée par un joueur.
 *
 * @param votes Un tableau contenant les votes actuels.
 * @param playerId L'identifiant du joueur.
 *
 * @returns La `Card` du joueur, ou `undefined` s'il n'a pas encore voté.
 */
export function getVote(votes: Vote[], playerId: number): Card | undefined {
  const vote = votes.find((vote) => vote.playerId === playerId)
  return vote?.card
}

/**
 * Cette fonction vérifie si tous les joueurs ont joué la carte café.
 *
 * @param votes Un tableau contenant les votes actuels.
 * @param playerIds Un tableau contenant les identifiants de tous les joueurs.
 *
 * @returns `true` si tous les joueurs ont voté 'coffee', `false` sinon.
 */
export function allPlayersVotedCoffee(votes: Vote[], playerIds: number[]): boolean {
  return playerIds.every((playerId) => getVote(votes, playerId) === 'coffee')
}