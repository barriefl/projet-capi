<script setup lang="ts">
import { ref, computed } from 'vue'
import PlayerSetup from './components/PlayerSetup.vue'
import BacklogImport from './components/BacklogImport.vue'
import BacklogExport from './components/BacklogExport.vue'
import type { Player, Backlog, Card, Vote, Regle, Resultat } from './features'
import {
  getComplexityLevel,
  CARDS,
  selectCard,
  allPlayersVoted,
  getVote,
  testResultat,
  allPlayersVotedCoffee,
} from './features'

const votes = ref<Vote[]>([])
const players = ref<Player[] | null>(null)
const backlog = ref<Backlog | null>(null)
const tour = ref<number>(1)
const regle = ref<Regle>('stricte')

const libelleRegle = computed(() =>
  regle.value === 'stricte'
    ? 'Stricte (unanimité requise)'
    : 'Majorité absolue (unanimité au tour 1)',
)

function onBacklogImported(importedBacklog: Backlog) {
  // Si le backlog importé contient une règle choisie, on l'utilise.
  if (importedBacklog.regle_choisie !== null) {
    regle.value = importedBacklog.regle_choisie as Regle
  } else {
    // Sinon, on garde la règle choisie par l'utilisateur.
    importedBacklog.regle_choisie = regle.value
  }
  backlog.value = importedBacklog
}

// Pour pas que ca plante si coffee
const resultat = computed<Resultat | null>(() => {
  if (!everyoneVoted.value) {
    return null
  }

  const cartes = votes.value.map((v) => v.card)
  if (cartes.includes('coffee')) {
    return {
      statut: 'revote'
    }
  }

  const valeurs = cartes.filter((c): c is Exclude<Card, 'coffee'> => c !== 'coffee')
  return testResultat(valeurs, regle.value, tour.value)
}
)

function nextTour() {
  if (resultat.value?.statut === 'valide') {
    currentFeature.value!.complexite = resultat.value.complexite
    tour.value = 1
  } else {
    tour.value++
  }
  votes.value = []
}

function terminerPartie() {
  votes.value = []
  players.value = null
  backlog.value = null
  tour.value = 1
  regle.value = 'stricte'
}

const everyoneVoted = computed(() =>
  players.value
    ? allPlayersVoted(
        votes.value,
        players.value.map((p) => p.id),
      )
    : false,
)

const allCoffee = computed(() =>
  players.value
    ? allPlayersVotedCoffee(
        votes.value,
        players.value.map((p) => p.id),
      )
    : false,
)

const currentPlayer = computed(() => {
  return players.value?.find((p) => getVote(votes.value, p.id) === undefined) ?? null
})

const currentFeature = computed(
  () => backlog.value?.fonctionnalites.find((f) => f.complexite === null) ?? null,
)

const allComplexities = computed(() => {
  return backlog.value?.fonctionnalites.map((f) => f.complexite) ?? []
})

function vote(playerId: number, card: Card) {
  votes.value = selectCard(votes.value, playerId, card)
}

function getBadgeClass(complexite: number | null): string {
  const level = getComplexityLevel(complexite, allComplexities.value)
  return `badge-${level}`
}
</script>

<template>
  <main class="container">
    <h1>Planning Poker</h1>
    <p class="subtitle">Estimez vos fonctionnalités en équipe.</p>

    <!-- 1. Saisie des joueurs -->
    <PlayerSetup v-if="!players" @validated="players = $event" />

    <template v-else>
      <section class="card">
        <h2>Joueurs ({{ players.length }})</h2>
        <ul class="players">
          <li v-for="p in players" :key="p.id">{{ p.pseudo }}</li>
        </ul>

        <div class="rule-selector">
          <label for="regle-select"><strong>Règle de validation :</strong></label>
          <!-- Modifiable uniquement pendant la configuration (avant l'import du backlog). -->
          <select v-if="!backlog" id="regle-select" v-model="regle">
            <option value="stricte">Stricte (unanimité requise)</option>
            <option value="majorite_absolue">Majorité absolue (unanimité au tour 1)</option>
          </select>
          <!-- Figée en lecture seule dès que la partie est lancée. -->
          <span v-else class="rule-locked">{{ libelleRegle }}</span>
        </div>
      </section>

      <!-- 2. Import du backlog. -->
      <BacklogImport v-if="!backlog" @imported="onBacklogImported" />

      <section v-else class="card">
        <div class="backlog-header">
          <h2>Projet : {{ backlog.projet }}</h2>
        </div>

        <ul class="backlog-list">
          <li v-for="item in backlog.fonctionnalites" :key="item.id" class="feature-item">
            <div class="feature-content">
              <span class="feature-id">[{{ item.id }}]</span>
              <span class="feature-title">{{ item.titre }}</span>
            </div>
            <span :class="['badge', getBadgeClass(item.complexite)]">
              {{ item.complexite !== null ? `Complexité : ${item.complexite}` : 'Non estimée' }}
            </span>
          </li>
        </ul>
      </section>

      <!-- 3. Vote -->
      <section v-if="backlog" class="card">
        <div class="vote-header">
          <h2>Vote</h2>
          <span v-if="currentFeature" class="tour-badge">Tour {{ tour }}</span>
        </div>

        <template v-if="currentFeature">
          <!-- Tâche en cours d'estimation. -->
          <p class="feature-content">
            <span class="feature-id">[{{ currentFeature.id }}]</span>
            <span class="feature-title">{{ currentFeature.titre }}</span>
          </p>

          <div v-if="currentPlayer" class="vote-row">
            <strong class="vote-player">Au tour de {{ currentPlayer.pseudo }}</strong>
            <button
              v-for="c in CARDS"
              :key="c"
              type="button"
              class="poker-card"
              @click="vote(currentPlayer.id, c)"
            >
              {{ c === 'coffee' ? '☕' : c }}
            </button>
          </div>

          <template v-else-if="allCoffee">
            <ul class="players">
              <li v-for="p in players" :key="p.id">{{ p.pseudo }} : {{ getVote(votes, p.id) }}</li>
            </ul>
            <p>On a tous besoin d'une pause, on reviendra après le café. ☕</p>
            <BacklogExport :backlog="backlog" />
            <button type="button" class="btn" @click="terminerPartie">
              Terminer la partie
            </button>
          </template>

          <template v-else-if="everyoneVoted">
            <ul class="players">
              <li v-for="p in players" :key="p.id">{{ p.pseudo }} : {{ getVote(votes, p.id) }}</li>
            </ul>
            <p v-if="resultat?.statut === 'valide'">
              Complexité de la tâche : {{ resultat.complexite }}
            </p>
            <button type="button" class="btn" @click="nextTour">
              {{ resultat?.statut === 'valide' ? 'Suivant' : 'Revoter' }}
            </button>
          </template>
        </template>

        <!-- Fin du backlog : export JSON. -->
        <div v-else class="backlog-complete">
          <p>
            Toutes les fonctionnalités ont été estimées avec la règle
            <strong>{{ libelleRegle }}</strong
            >.
          </p>
          <BacklogExport :backlog="backlog" />
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
/* Players. */
.players {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0 0 1rem;
  padding: 0;
  list-style: none;
}

.players li {
  padding: 0.3rem 0.8rem;
  border-radius: 999px;
  background: rgba(91, 75, 219, 0.12);
  color: var(--primary);
  font-weight: 500;
}

/* Backlog. */
.backlog-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}

.backlog-header h2 {
  margin: 0;
}

.backlog-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.backlog-list li {
  padding: 0.6rem 0;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.backlog-list li:last-child {
  border-bottom: none;
}

.feature-item {
  padding: 0.8rem 0;
  border-bottom: 1px solid var(--border);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
}

.feature-item:last-child {
  border-bottom: none;
}

.feature-content {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.feature-id {
  font-weight: 700;
  color: var(--text);
}

.feature-title {
  color: var(--text);
}

.badge {
  font-size: 0.85rem;
  font-weight: 500;
  padding: 0.25rem 0.65rem;
  border-radius: 6px;
  white-space: nowrap;
}

.badge-none {
  background: #f3f4f6;
  color: #6b7280;
}

.badge-low {
  background: #e6f4ea;
  color: #137333;
}

.badge-medium {
  background: #fef7e0;
  color: #b06000;
}

.badge-high {
  background: #fce8e6;
  color: #c5221f;
}

.vote-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: 0.75rem;
}

.vote-player {
  min-width: 6rem;
}

.poker-card {
  padding: 0.4rem 0.7rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text);
  cursor: pointer;
}

.poker-card.selected {
  background: var(--primary);
  border-color: var(--primary);
  color: white;
}

.rule-selector {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.5rem;
}

.rule-selector select {
  padding: 0.4rem 0.6rem;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: transparent;
  color: var(--text);
}

.vote-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}

.vote-header h2 {
  margin: 0;
}

.tour-badge {
  font-size: 0.85rem;
  font-weight: 600;
  padding: 0.25rem 0.65rem;
  border-radius: 999px;
  background: rgba(91, 75, 219, 0.12);
  color: var(--primary);
}
</style>
