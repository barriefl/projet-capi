import { describe, expect, test } from 'vitest'
import { testResultat } from '../src/features/regles'
import { allPlayersVotedCoffee, type Vote } from '../src/features/cards'

describe('Règle stricte', () => {
  test('test_CA_01_1_strict_premier_tour', () => {
    // Ce cas est important car la règle stricte est la plus simple à implémenter et obligatoire pour la suite des tests.
    // Arrange
    const votes = [5, 5, 5]
    // Act
    const resultat = testResultat(votes, 'stricte', 1)
    // Assert
    expect(resultat).toEqual({ statut: 'valide', complexite: 5 })
  })

  test('test_CA_01_1_strict_premier_tour_revote', () => {
    // Ce cas est important car il teste le cas les joueurs n'ont pas voté de manière unanime au premier tour, ce qui les oblige à revoter.
    // Arrange
    const votes = [5, 5, 8]
    // Act
    const resultat = testResultat(votes, 'stricte', 1)
    // Assert
    expect(resultat).toEqual({ statut: 'revote' })
  })
})

describe('Règle de la majorité absolue', () => {
  test('test_CA_02_1_maj_absolue_premier_tour_revote', () => {
    // Arrange
    const votes = [13, 13, 20, 20]
    // Act
    const resultat = testResultat(votes, 'majorite_absolue', 1)
    // Assert
    expect(resultat).toEqual({ statut: 'revote' })
  })

  test('test_CA_02_1_maj_absolue_second_tour', () => {
    // Ce cas est important car il teste le cas où les joueurs ont revoté et qu'il y a une majorité absolue vérifiée au second tour.
    // Arrange
    const votes = [13, 13, 13, 20]
    // Act
    const resultat = testResultat(votes, 'majorite_absolue', 2)
    // Assert
    expect(resultat).toEqual({ statut: 'valide', complexite: 13 })
  })

  test('test_CA_03_1_maj_absolue_unanimite_premier_tour', () => {
    // Arrange
    const votes = [13, 13, 13, 13]
    // Act
    const resultat = testResultat(votes, 'majorite_absolue', 1)
    // Assert
    expect(resultat).toEqual({ statut: 'valide', complexite: 13 })
  })

  test('test_CA_03_1_maj_absolue_pas_unanimite_premier_tour_revote', () => {
    // Arrange
    const votes = [13, 13, 13, 20]
    // Act
    const resultat = testResultat(votes, 'majorite_absolue', 1)
    // Assert
    expect(resultat).toEqual({ statut: 'revote' })
  })
})

describe('Règle du café', () => {
  test('test_CA_tout_le_monde_a_vote_cafe', () => {
    // Arrange 
    const playerIds = [1, 2, 3]
    const votes: Vote[] = [
      { playerId: 1, card: 'coffee' },
      { playerId: 2, card: 'coffee' },
      { playerId: 3, card: 'coffee' }
    ]
    // Act
    const resultat = allPlayersVotedCoffee(votes, playerIds)
    // Assert
    expect(resultat).toBe(true)
  })

  test('test_CA_tout_le_monde_n_a_pas_vote_cafe', () => {
    // Arrange 
    const playerIds = [1, 2, 3]
    const votes: Vote[] = [
      { playerId: 1, card: 'coffee' },
      { playerId: 2, card: 5 },
      { playerId: 3, card: 5 }
    ]
    // Act
    const resultat = allPlayersVotedCoffee(votes, playerIds)
    // Assert
    expect(resultat).toBe(false)
  })
})
