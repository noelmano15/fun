const SUITS = ['♠', '♥', '♦', '♣'];
const VALUES = [
  { label: 'A', value: 11 },
  { label: 'K', value: 10 },
  { label: 'Q', value: 10 },
  { label: 'J', value: 10 },
  { label: '10', value: 10 },
  { label: '9', value: 9 },
  { label: '8', value: 8 },
  { label: '7', value: 7 },
  { label: '6', value: 6 },
  { label: '5', value: 5 },
  { label: '4', value: 4 },
  { label: '3', value: 3 },
  { label: '2', value: 2 }
];

class Shoe {
  constructor(decks = 6) {
    this.decks = decks;
    this.reset();
  }

  reset() {
    this.cards = [];
    for (let d = 0; d < this.decks; d += 1) {
      for (const suit of SUITS) {
        for (const card of VALUES) {
          this.cards.push({ ...card, suit });
        }
      }
    }
    this.shuffle();
  }

  shuffle() {
    for (let i = this.cards.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw() {
    if (this.cards.length <= 15) {
      this.reset();
      showMessage('The shoe has been shuffled. Fresh cards on the felt.');
    }
    const card = this.cards.pop();
    updateHud();
    return card;
  }

  remainingDecks() {
    return (this.cards.length / 52).toFixed(1);
  }
}

const bankrollEl = document.getElementById('bankroll');
const betEl = document.getElementById('bet');
const decksEl = document.getElementById('decks');
const dealerHandEl = document.getElementById('dealer-hand');
const playerHandEl = document.getElementById('player-hand');
const dealerScoreEl = document.getElementById('dealer-score');
const playerScoreEl = document.getElementById('player-score');
const messagesEl = document.getElementById('messages');
const buttons = document.querySelectorAll('.controls button');

const gameState = {
  bankroll: 1000,
  bet: 50,
  active: false,
  doubled: false,
  dealerHand: [],
  playerHand: []
};

const shoe = new Shoe(6);

function updateHud() {
  bankrollEl.textContent = gameState.bankroll;
  betEl.textContent = gameState.bet;
  decksEl.textContent = shoe.remainingDecks();
}

function showMessage(message, tone = 'neutral') {
  messagesEl.textContent = message;
  messagesEl.dataset.tone = tone;
}

function cardValue(hand) {
  let total = 0;
  let aces = 0;
  for (const card of hand) {
    total += card.value;
    if (card.label === 'A') aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

function renderHand(hand, container, hideHole = false) {
  container.innerHTML = '';
  hand.forEach((card, index) => {
    const cardEl = document.createElement('div');
    cardEl.className = 'card';

    if (hideHole && index === 0) {
      cardEl.classList.add('facedown');
    } else {
      const colorClass = card.suit === '♥' || card.suit === '♦' ? 'red' : 'black';
      cardEl.classList.add(colorClass);

      const top = document.createElement('div');
      top.className = 'corner top';
      top.textContent = card.label;

      const suit = document.createElement('div');
      suit.className = 'suit';
      suit.textContent = card.suit;

      const bottom = document.createElement('div');
      bottom.className = 'corner bottom';
      bottom.textContent = card.label;

      cardEl.append(top, suit, bottom);
    }

    container.appendChild(cardEl);
    requestAnimationFrame(() => {
      cardEl.style.transform = 'rotateY(0deg) translateZ(0)';
    });
  });
}

function resetHands() {
  gameState.dealerHand = [];
  gameState.playerHand = [];
  dealerScoreEl.textContent = '';
  playerScoreEl.textContent = '';
  dealerHandEl.innerHTML = '';
  playerHandEl.innerHTML = '';
}

function payout(result) {
  const { bet } = gameState;
  if (result === 'win') {
    gameState.bankroll += bet * 2;
  } else if (result === 'blackjack') {
    gameState.bankroll += Math.floor(bet * 2.5);
  } else if (result === 'push') {
    gameState.bankroll += bet;
  }
  updateHud();
}

function startRound() {
  if (gameState.active) return;
  if (gameState.bankroll < gameState.bet) {
    showMessage('Not enough credits. Hit reset for fresh bankroll.', 'alert');
    return;
  }

  resetHands();
  gameState.bankroll -= gameState.bet;
  updateHud();
  gameState.active = true;
  gameState.doubled = false;

  gameState.playerHand.push(shoe.draw(), shoe.draw());
  gameState.dealerHand.push(shoe.draw(), shoe.draw());

  renderHand(gameState.playerHand, playerHandEl);
  renderHand(gameState.dealerHand, dealerHandEl, true);

  const playerTotal = cardValue(gameState.playerHand);
  playerScoreEl.textContent = playerTotal;
  dealerScoreEl.textContent = '?';

  enableActions(['hit', 'stand', 'double']);
  disableActions(['deal']);

  if (playerTotal === 21) {
    resolveRound('blackjack');
  } else {
    showMessage('Make your move. Felt whispers secrets of 21.');
  }
}

function enableActions(ids) {
  ids.forEach((id) => {
    const btn = document.querySelector(`button[data-action="${id}"]`);
    if (btn) btn.disabled = false;
  });
}

function disableActions(ids) {
  ids.forEach((id) => {
    const btn = document.querySelector(`button[data-action="${id}"]`);
    if (btn) btn.disabled = true;
  });
}

function playerHit() {
  if (!gameState.active) return;
  disableActions(['double']);
  const card = shoe.draw();
  gameState.playerHand.push(card);
  renderHand(gameState.playerHand, playerHandEl);
  const total = cardValue(gameState.playerHand);
  playerScoreEl.textContent = total;

  if (total > 21) {
    resolveRound('bust');
  } else if (total === 21) {
    playerStand();
  }
}

function playerDouble() {
  if (!gameState.active || gameState.doubled) return;
  if (gameState.bankroll < gameState.bet) {
    showMessage('Not enough credits to double.', 'alert');
    return;
  }
  gameState.bankroll -= gameState.bet;
  gameState.bet *= 2;
  updateHud();
  gameState.doubled = true;
  playerHit();
  if (gameState.active) {
    playerStand();
  }
}

function revealDealer() {
  renderHand(gameState.dealerHand, dealerHandEl);
  dealerScoreEl.textContent = cardValue(gameState.dealerHand);
}

function dealerPlay() {
  let total = cardValue(gameState.dealerHand);
  while (total < 17 || (total === 17 && hasSoft17(gameState.dealerHand))) {
    const card = shoe.draw();
    gameState.dealerHand.push(card);
    renderHand(gameState.dealerHand, dealerHandEl);
    total = cardValue(gameState.dealerHand);
  }
  dealerScoreEl.textContent = total;
  return total;
}

function hasSoft17(hand) {
  const total = cardValue(hand);
  const hasAce = hand.some((card) => card.label === 'A');
  if (!hasAce) return false;
  let hardTotal = 0;
  let aces = 0;
  for (const card of hand) {
    hardTotal += card.label === 'A' ? 1 : card.value;
    if (card.label === 'A') aces += 1;
  }
  return hardTotal + 10 === 17 && aces > 0;
}

function playerStand() {
  if (!gameState.active) return;
  disableActions(['hit', 'stand', 'double']);
  revealDealer();
  const dealerTotal = dealerPlay();
  const playerTotal = cardValue(gameState.playerHand);
  determineOutcome(playerTotal, dealerTotal);
}

function determineOutcome(playerTotal, dealerTotal) {
  if (dealerTotal > 21) {
    resolveRound('dealerBust');
  } else if (dealerTotal === playerTotal) {
    resolveRound('push');
  } else if (playerTotal > dealerTotal) {
    resolveRound('win');
  } else {
    resolveRound('lose');
  }
}

function resolveRound(outcome) {
  if (outcome !== 'bust') {
    revealDealer();
  }
  let message = '';
  switch (outcome) {
    case 'blackjack':
      message = 'Blackjack! Neon confetti rains from the rafters.';
      payout('blackjack');
      break;
    case 'win':
      message = 'You win! Dealer nods in silent respect.';
      payout('win');
      break;
    case 'dealerBust':
      message = 'Dealer busts. Chips slide your way.';
      payout('win');
      break;
    case 'push':
      message = 'Push. The table stays quiet.';
      payout('push');
      break;
    case 'bust':
      message = 'Bust! Lights dim in disappointment.';
      break;
    default:
      message = 'House wins. Steely gaze from the dealer.';
  }

  showMessage(message, outcome);
  gameState.active = false;
  gameState.bet = gameState.doubled ? gameState.bet / 2 : gameState.bet;
  gameState.doubled = false;
  disableActions(['hit', 'stand', 'double']);
  enableActions(['deal']);
  updateHud();
}

function resetGame() {
  gameState.bankroll = 1000;
  gameState.bet = 50;
  gameState.active = false;
  gameState.doubled = false;
  shoe.reset();
  resetHands();
  showMessage('Welcome back to the neon felt. Place your bets.');
  enableActions(['deal']);
  disableActions(['hit', 'stand', 'double']);
  updateHud();
}

function handleAction(event) {
  const action = event.target.dataset.action;
  if (!action) return;
  switch (action) {
    case 'deal':
      startRound();
      break;
    case 'hit':
      playerHit();
      break;
    case 'stand':
      playerStand();
      break;
    case 'double':
      playerDouble();
      break;
    case 'reset':
      resetGame();
      break;
    default:
      break;
  }
}

buttons.forEach((button) => button.addEventListener('click', handleAction));
resetGame();
