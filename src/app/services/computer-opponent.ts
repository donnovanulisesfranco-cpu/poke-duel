import { Injectable } from '@angular/core';
import { GameStateService } from './game-state';

@Injectable({
  providedIn: 'root'
})
export class ComputerOpponentService {
  private isTakingTurn = false;

  constructor(private gameState: GameStateService) {}

  startAILoop() {
    this.gameState.isPlayerTurn$.subscribe(isPlayer => {
      if (!isPlayer && !this.isTakingTurn) {
        this.isTakingTurn = true;
        setTimeout(() => this.takeTurn(), 1500); // Add a small delay so actions aren't instant
      }
    });
  }

  private takeTurn() {
    // 1. Summon highest stat card if possible
    let state: any;
    this.gameState.opponentState$.subscribe(s => state = s).unsubscribe();
    
    if (state.hand.length > 0 && state.field.length < 5) {
      // Find card with highest combined stats
      let bestIndex = 0;
      let maxScore = -1;
      state.hand.forEach((card: any, index: number) => {
        const score = card.attack + card.defense;
        if (score > maxScore) {
          maxScore = score;
          bestIndex = index;
        }
      });
      
      this.gameState.summonCard('opponent', bestIndex);
    }

    // Add another delay before attacking
    setTimeout(() => this.executeAttacks(), 1000);
  }

  private executeAttacks() {
    let opponentState: any;
    let playerState: any;
    this.gameState.opponentState$.subscribe(s => opponentState = s).unsubscribe();
    this.gameState.playerState$.subscribe(s => playerState = s).unsubscribe();

    // AI attacks with each card on the field
    opponentState.field.forEach((attacker: any, attackerIndex: number) => {
      if (playerState.field.length === 0) {
        // Direct attack
        this.gameState.attack(attackerIndex, null);
      } else {
        // Find weakest target
        let weakestTargetIndex = 0;
        let lowestDefense = 99999;
        playerState.field.forEach((defender: any, idx: number) => {
          if (defender.defense < lowestDefense) {
            lowestDefense = defender.defense;
            weakestTargetIndex = idx;
          }
        });

        // Only attack if we can win or trade (dumb AI might just always attack, but let's be slightly smart)
        if (attacker.attack >= lowestDefense) {
          this.gameState.attack(attackerIndex, weakestTargetIndex);
        }
      }
    });

    // End turn after attacks
    setTimeout(() => {
      this.isTakingTurn = false;
      this.gameState.endTurn();
    }, 1000);
  }
}
