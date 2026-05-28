import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Card } from './poke-api';

export type GamePhase = 'DRAW' | 'MAIN' | 'ATTACK' | 'END';

export interface PlayerState {
  hp: number;
  deck: Card[];
  hand: Card[];
  field: Card[];
  graveyard: Card[];
}

@Injectable({
  providedIn: 'root'
})
export class GameStateService {
  private _playerState = new BehaviorSubject<PlayerState>({ hp: 4000, deck: [], hand: [], field: [], graveyard: [] });
  private _opponentState = new BehaviorSubject<PlayerState>({ hp: 4000, deck: [], hand: [], field: [], graveyard: [] });
  private _currentPhase = new BehaviorSubject<GamePhase>('MAIN');
  private _isPlayerTurn = new BehaviorSubject<boolean>(true);
  private _gameOver = new BehaviorSubject<{winner: 'player' | 'opponent', reason: string} | null>(null);
  private _actionMessage = new BehaviorSubject<string>('');
  
  // Track damage dealt by player during the match
  public playerDamageDealt: number = 0;

  playerState$ = this._playerState.asObservable();
  opponentState$ = this._opponentState.asObservable();
  currentPhase$ = this._currentPhase.asObservable();
  isPlayerTurn$ = this._isPlayerTurn.asObservable();
  gameOver$ = this._gameOver.asObservable();
  actionMessage$ = this._actionMessage.asObservable();

  constructor() {}

  initializeGame(playerDeck: Card[], opponentDeck: Card[]) {
    this._playerState.next({
      hp: 4000,
      deck: this.shuffle([...playerDeck]),
      hand: [],
      field: [],
      graveyard: []
    });
    this._opponentState.next({
      hp: 4000,
      deck: this.shuffle([...opponentDeck]),
      hand: [],
      field: [],
      graveyard: []
    });
    this._currentPhase.next('DRAW');
    this._isPlayerTurn.next(true);
    this._gameOver.next(null);
    
    // Initial draw
    for (let i = 0; i < 5; i++) {
      this.drawCard('player');
      this.drawCard('opponent');
    }
    
    this._currentPhase.next('MAIN');
    this.playerDamageDealt = 0;
  }

  private shuffle(array: any[]) {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }

  drawCard(target: 'player' | 'opponent') {
    const state = target === 'player' ? this._playerState.getValue() : this._opponentState.getValue();
    if (state.deck.length === 0) {
      this._gameOver.next({ winner: target === 'player' ? 'opponent' : 'player', reason: `${target} ran out of cards.` });
      return;
    }
    const card = state.deck.pop()!;
    state.hand.push(card);
    
    if (target === 'player') this._playerState.next({ ...state });
    else this._opponentState.next({ ...state });
  }

  summonCard(target: 'player' | 'opponent', cardIndex: number) {
    const isPlayer = target === 'player';
    const state = isPlayer ? this._playerState.getValue() : this._opponentState.getValue();
    const opponentState = isPlayer ? this._opponentState.getValue() : this._playerState.getValue();
    
    if (state.field.length >= 5) return; // Field is full

    const card = state.hand.splice(cardIndex, 1)[0];
    state.field.push(card);

    // Execute special power if it exists
    if (card.specialPower) {
      if (card.specialPower === 'heal') {
        state.hp += 500;
        this._actionMessage.next(`${card.name} used its Special Power: Healed ${target} for 500 LP!`);
      } else if (card.specialPower === 'burn') {
        opponentState.hp -= 500;
        this._actionMessage.next(`${card.name} used its Special Power: Dealt 500 LP damage to opponent!`);
      } else if (card.specialPower === 'draw') {
        if (state.deck.length > 0) {
          state.hand.push(state.deck.pop()!);
          this._actionMessage.next(`${card.name} used its Special Power: ${target} drew 1 card!`);
        }
      }
    }

    if (isPlayer) {
      this._playerState.next({ ...state });
      this._opponentState.next({ ...opponentState });
    } else {
      this._opponentState.next({ ...state });
      this._playerState.next({ ...opponentState });
    }
  }

  attack(attackerIndex: number, targetIndex: number | null) {
    const isPlayer = this._isPlayerTurn.getValue();
    const attackerState = isPlayer ? this._playerState.getValue() : this._opponentState.getValue();
    const defenderState = isPlayer ? this._opponentState.getValue() : this._playerState.getValue();

    const attacker = attackerState.field[attackerIndex];
    if (!attacker) return;

    if (targetIndex === null) {
      defenderState.hp -= attacker.attack;
      if (isPlayer) this.playerDamageDealt += attacker.attack;
      this._actionMessage.next(`${attacker.name} attacked directly for ${attacker.attack} damage!`);
    } else {
      const defender = defenderState.field[targetIndex];
      if (!defender) return;

      if (attacker.attack > defender.defense) {
        const damage = attacker.attack - defender.defense;
        defenderState.hp -= damage;
        if (isPlayer) this.playerDamageDealt += damage;
        defenderState.graveyard.push(...defenderState.field.splice(targetIndex, 1));
        this._actionMessage.next(`${attacker.name} destroyed ${defender.name}! Dealt ${damage} damage.`);
      } else if (attacker.attack < defender.defense) {
        const damage = defender.defense - attacker.attack;
        attackerState.hp -= damage;
        if (!isPlayer) this.playerDamageDealt += damage; // If opponent attacks player and is weaker, player deals damage
        attackerState.graveyard.push(...attackerState.field.splice(attackerIndex, 1));
        this._actionMessage.next(`${attacker.name} attacked ${defender.name} but was weaker! Took ${damage} damage and was destroyed.`);
      } else {
        attackerState.graveyard.push(...attackerState.field.splice(attackerIndex, 1));
        defenderState.graveyard.push(...defenderState.field.splice(targetIndex, 1));
        this._actionMessage.next(`${attacker.name} and ${defender.name} had equal power. Both were destroyed!`);
      }
    }

    if (defenderState.hp <= 0) {
      this._gameOver.next({ winner: isPlayer ? 'player' : 'opponent', reason: `HP reduced to 0.` });
    } else if (attackerState.hp <= 0) {
      this._gameOver.next({ winner: isPlayer ? 'opponent' : 'player', reason: `HP reduced to 0.` });
    }

    // Force new object reference to trigger Angular change detection perfectly
    if (isPlayer) {
      this._playerState.next({ ...attackerState, field: [...attackerState.field] });
      this._opponentState.next({ ...defenderState, field: [...defenderState.field] });
    } else {
      this._opponentState.next({ ...attackerState, field: [...attackerState.field] });
      this._playerState.next({ ...defenderState, field: [...defenderState.field] });
    }
  }

  endTurn() {
    this._isPlayerTurn.next(!this._isPlayerTurn.getValue());
    this._currentPhase.next('DRAW');
    
    // Process draw phase for the new turn
    const activeTarget = this._isPlayerTurn.getValue() ? 'player' : 'opponent';
    this.drawCard(activeTarget);
    
    this._currentPhase.next('MAIN');
  }
}
