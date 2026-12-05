import { parseBacklog, serializeBacklog } from '@/features'
import { describe, expect, test } from 'vitest'
import { parse } from 'vue/compiler-sfc'

describe('Import Backlog', () => {
  test('test_import_backlog_reussi', () => {
    // Cette fonction est importante car elle teste le cas où l'import du backlog se passe correctement.
    // Arrange.
    const backlog = {
      projet: 'Mon projet',
      fonctionnalites: [
        { id: 'F1', titre: 'Fonctionnalité 1', complexite: 5 },
        { id: 'F2', titre: 'Fonctionnalité 2', complexite: 8 },
      ],
      regle_choisie: 'stricte',
    }
    // Act.
    const resultat = parseBacklog(JSON.stringify(backlog))
    // Assert.
    expect(resultat).toEqual(backlog)
  })

  test('test_import_backlog_fail', () => {
    // Cette fonction est importante car elle teste le cas où l'import du backlog échoue à la validation.
    // Arrange.
    const backlog = {
      projet: 'Mon projet',
      fonctionnalites: [
        { id: 'F1', titre: 'Fonctionnalité 1', complexite: 5 },
        { id: 'F1', titre: 'Fonctionnalité 2', complexite: 8 },
      ],
      regle_choisie: 'stricte',
    }
    // Act & Assert.
    expect(() => parseBacklog(JSON.stringify(backlog))).toThrow()
  })
})

describe('Export Backlog', () => {
  test('test_export_backlog_reussi', () => {
    // Cette fonction est importante car elle teste le cas où l'export du backlog se passe correctement.
    // Arrange.
    const backlog = {
      projet: 'Mon projet',
      fonctionnalites: [
        { id: 'F1', titre: 'Fonctionnalité 1', complexite: 5 },
        { id: 'F2', titre: 'Fonctionnalité 2', complexite: 8 },
      ],
      regle_choisie: 'stricte',
    }
    // Act.
    const resultat = serializeBacklog(backlog)
    // Assert.
    expect(resultat).toBe(JSON.stringify(backlog, null, 2))
  })

  test('test_export_backlog_fail', () => {
    // Cette fonction est importante car elle teste le cas où l'export du backlog échoue à la validation.
    // Arrange.
    const backlog = {
      projet: 'Mon projet',
      fonctionnalites: [
        { id: 'F1', titre: 'Fonctionnalité 1', complexite: 5 },
        { id: 'F2', titre: 'Fonctionnalité 2', complexite: 8 },
      ],
      regle_choisie: null,
    }
    // Act & Assert.
    expect(() => serializeBacklog(backlog)).toThrow()
  })
})
