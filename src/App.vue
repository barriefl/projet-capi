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

// Affichage d'une carte : ☕ pour le café, sinon sa valeur.
function afficherCarte(card: Card | undefined): string {
  if (card === undefined) return '…'
  return card === 'coffee' ? '☕' : String(card)
}

// Au moins un joueur a joué café (utile pour expliquer le revote).
const someCoffee = computed(() => votes.value.some((v) => v.card === 'coffee'))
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
          <li
            v-for="item in backlog.fonctionnalites"
            :key="item.id"
            :class="['feature-item', { 'is-current': item.id === currentFeature?.id }]"
          >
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

          <div v-if="currentPlayer">
            <!-- Avancement du vote : on montre qui a voté, sans révéler les cartes. -->
            <ul class="vote-status" aria-label="Avancement du vote">
              <li
                v-for="p in players"
                :key="p.id"
                :class="{
                  'has-voted': getVote(votes, p.id) !== undefined,
                  'is-active': p.id === currentPlayer.id,
                }"
              >
                {{ p.pseudo }}
                <span aria-hidden="true">{{ getVote(votes, p.id) !== undefined ? '✓' : '' }}</span>
              </li>
            </ul>

            <p class="vote-player">
              Au tour de <strong>{{ currentPlayer.pseudo }}</strong>
              <span class="muted">({{ votes.length }}/{{ players.length }} votes)</span>
            </p>

            <div class="vote-row">
              <button
                v-for="c in CARDS"
                :key="c"
                type="button"
                :class="['poker-card', { 'poker-card-coffee': c === 'coffee' }]"
                :title="c === 'coffee' ? 'Demander une pause café' : `Voter ${c}`"
                @click="vote(currentPlayer.id, c)"
              >
                {{ afficherCarte(c) }}
              </button>
            </div>
          </div>

          <!-- Tout le monde a joué café : sauvegarde et fin de partie. -->
          <div v-else-if="allCoffee" class="notice notice-pause">
            <p class="notice-title">☕ Pause café</p>
            <p>Tout le monde a joué la carte café : la partie est mise en pause.</p>
            <p class="muted">
              Téléchargez la sauvegarde, puis terminez la partie. Pour reprendre, ressaisissez les
              joueurs et importez ce fichier.
            </p>
            <div class="actions">
              <BacklogExport :backlog="backlog" label="Télécharger la sauvegarde" />
              <button type="button" class="btn btn-secondary" @click="terminerPartie">
                Terminer la partie
              </button>
            </div>
          </div>

          <template v-else-if="everyoneVoted">
            <ul class="players">
              <li v-for="p in players" :key="p.id">
                {{ p.pseudo }} : <strong>{{ afficherCarte(getVote(votes, p.id)) }}</strong>
              </li>
            </ul>
            <p v-if="resultat?.statut === 'valide'" class="notice notice-success">
              ✓ Accord trouvé : complexité <strong>{{ resultat.complexite }}</strong>
            </p>
            <p v-else class="notice notice-warning">
              {{
                someCoffee
                  ? 'Une partie des joueurs veut une pause, mais pas tout le monde : on revote.'
                  : 'Pas d’accord selon la règle choisie : on revote.'
              }}
            </p>
            <button type="button" class="btn" @click="nextTour">
              {{ resultat?.statut === 'valide' ? 'Fonctionnalité suivante' : 'Revoter' }}
            </button>
          </template>
        </template>

        <!-- Fin du backlog : export JSON. -->
        <div v-else class="notice notice-success">
          <p class="notice-title">🎉 Backlog terminé</p>
          <p>
            Toutes les fonctionnalités ont été estimées avec la règle
            <strong>{{ libelleRegle }}</strong
            >.
          </p>
          <div class="actions">
            <BacklogExport :backlog="backlog" />
          </div>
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
  margin: 0 0 0.75rem;
}

.muted {
  color: var(--muted);
  font-size: 0.9rem;
}

/* Cartes de vote : format "carte à jouer" avec un léger effet au survol. */
.poker-card {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.75rem;
  height: 3.75rem;
  padding: 0 0.5rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: var(--surface);
  color: var(--text);
  font-size: 1.05rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(31, 36, 48, 0.08);
  transition:
    transform 0.12s ease,
    border-color 0.12s ease,
    box-shadow 0.12s ease;
}

.poker-card:hover {
  transform: translateY(-3px);
  border-color: var(--primary);
  box-shadow: 0 4px 10px rgba(91, 75, 219, 0.18);
}

.poker-card:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.poker-card-coffee {
  background: #fdf3e7;
  border-color: #e6c49c;
}

.poker-card-coffee:hover {
  border-color: #b06000;
  box-shadow: 0 4px 10px rgba(176, 96, 0, 0.2);
}

/* Avancement du vote. */
.vote-status {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0 0 0.75rem;
  padding: 0;
  list-style: none;
}

.vote-status li {
  padding: 0.2rem 0.7rem;
  border: 1px dashed var(--border);
  border-radius: 999px;
  color: var(--muted);
  font-size: 0.9rem;
}

.vote-status li.has-voted {
  border-style: solid;
  border-color: #137333;
  background: #e6f4ea;
  color: #137333;
}

.vote-status li.is-active {
  border-style: solid;
  border-color: var(--primary);
  color: var(--primary);
  font-weight: 600;
}

/* Fonctionnalité en cours d'estimation, mise en évidence dans le backlog. */
.feature-item.is-current {
  padding-left: 0.6rem;
  padding-right: 0.6rem;
  border-left: 3px solid var(--primary);
  background: rgba(91, 75, 219, 0.06);
}

/* Messages (résultat, pause café, fin du backlog). */
.notice {
  margin: 0 0 1rem;
  padding: 0.75rem 1rem;
  border-radius: 8px;
}

.notice p {
  margin: 0 0 0.5rem;
}

.notice-title {
  font-weight: 700;
}

.notice-success {
  background: #e6f4ea;
  color: #137333;
}

.notice-warning {
  background: #fef7e0;
  color: #b06000;
}

.notice-pause {
  background: #fdf3e7;
  border: 1px solid #e6c49c;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}

.rule-locked {
  padding: 0.2rem 0.7rem;
  border-radius: 999px;
  background: rgba(91, 75, 219, 0.12);
  color: var(--primary);
  font-size: 0.9rem;
  font-weight: 500;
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
