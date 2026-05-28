import { Component, OnInit, OnDestroy, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { GameStateService, PlayerState, GamePhase } from '../../services/game-state';
import { ComputerOpponentService } from '../../services/computer-opponent';
import { LocalDatabaseService } from '../../services/local-database';
import { SupabaseService } from '../../services/supabase';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-game-board',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './game-board.html',
  styleUrls: ['./game-board.css']
})
export class GameBoardComponent implements OnInit, OnDestroy {
  playerState!: PlayerState;
  opponentState!: PlayerState;
  currentPhase!: GamePhase;
  isPlayerTurn: boolean = false;
  gameOver: any = null;
  actionMessage: string = '';
  username: string = 'Player';
  userId: string | null = null;
  showRules: boolean = true;
  rulesExpanded: boolean = false;

  // Attack flow: first select your card, then click opponent card
  selectedCardIndex: number | null = null;
  selectedZone: 'hand' | 'field' | null = null;
  attackingMode: boolean = false; // true when player has selected a field card and must pick a target

  private subs: Subscription = new Subscription();

  constructor(
    private gameState: GameStateService,
    private aiService: ComputerOpponentService,
    private localDb: LocalDatabaseService,
    private supabase: SupabaseService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    @Inject(PLATFORM_ID) private platformId: Object
  ) {}

  async ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const user = await this.supabase.getUser();
      if (user) {
        this.username = user.user_metadata?.['username'] || user.email || 'Player';
        this.userId = user.id;
      }

      const deck = this.localDb.getDeck();
      if (deck.length < 20) {
        alert('You need at least 20 cards in your deck to play! Going to Deck Builder.');
        this.router.navigate(['/deck-builder']);
        return;
      }

      // In a real app, opponent deck would be fetched from API/DB. For now, we clone player deck for AI.
      this.gameState.initializeGame(deck, deck);

      this.subs.add(this.gameState.playerState$.subscribe(s => { this.playerState = s; this.cdr.detectChanges(); }));
      this.subs.add(this.gameState.opponentState$.subscribe(s => { this.opponentState = s; this.cdr.detectChanges(); }));
      this.subs.add(this.gameState.currentPhase$.subscribe(p => { this.currentPhase = p; this.cdr.detectChanges(); }));
      this.subs.add(this.gameState.isPlayerTurn$.subscribe(t => { this.isPlayerTurn = t; this.cdr.detectChanges(); }));
      this.subs.add(this.gameState.gameOver$.subscribe(async g => { 
        this.gameOver = g; 
        this.cdr.detectChanges(); 
        
        // Save match history when game over occurs
        if (g && this.userId) {
          // Save match history
          const mode = this.router.url.includes('pve') ? 'pve' : 'pvp';
          this.supabase.saveMatchResult(this.userId, g.winner === 'player' ? 'win' : 'loss', mode, this.gameState.playerDamageDealt, 'Computer AI').catch(e => console.error('Error saving match result:', e));
        }
      }));
      this.subs.add(this.gameState.actionMessage$.subscribe(m => { this.actionMessage = m; this.cdr.detectChanges(); }));

      // If it's a PvE match, start AI
      if (this.router.url.includes('pve')) {
        this.aiService.startAILoop();
      }
    }
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
  }

  selectHandCard(index: number) {
    if (!this.isPlayerTurn || this.currentPhase !== 'MAIN') return;
    if (this.playerState.field.length >= 5) {
      alert("Field is full!");
      return;
    }
    this.gameState.summonCard('player', index);
  }

  selectFieldCard(index: number) {
    if (!this.isPlayerTurn || this.currentPhase !== 'MAIN') return;

    if (this.selectedCardIndex === index && this.selectedZone === 'field') {
      // Deselect
      this.selectedCardIndex = null;
      this.selectedZone = null;
      this.attackingMode = false;
    } else {
      this.selectedCardIndex = index;
      this.selectedZone = 'field';
      // Enter attacking mode — next click on opponent card will attack
      this.attackingMode = true;
      if (this.opponentState.field.length === 0) {
        this.actionMessage = '⚡ Campo rival vacío — haz clic en el panel rival para atacar directo';
      } else {
        this.actionMessage = '🎯 Selecciona una carta rival para atacar';
      }
    }
  }

  attackOpponentCard(targetIndex: number) {
    if (!this.attackingMode || this.selectedZone !== 'field' || this.selectedCardIndex === null) {
      return;
    }
    this.gameState.attack(this.selectedCardIndex, targetIndex);
    this.selectedCardIndex = null;
    this.selectedZone = null;
    this.attackingMode = false;
    setTimeout(() => this.endTurn(), 1500);
  }

  attackDirectly() {
    if (!this.attackingMode || this.selectedZone !== 'field' || this.selectedCardIndex === null) return;
    if (this.opponentState.field.length > 0) {
      this.actionMessage = '⚠️ Debes derrotar las cartas rivales primero';
      return;
    }
    this.gameState.attack(this.selectedCardIndex, null);
    this.selectedCardIndex = null;
    this.selectedZone = null;
    this.attackingMode = false;
    setTimeout(() => this.endTurn(), 1500);
  }

  attackWithSelected() {
    if (this.selectedZone !== 'field' || this.selectedCardIndex === null) return;
    if (this.opponentState.field.length === 0) {
      this.attackDirectly();
    } else {
      alert("Click an opponent's monster to attack it!");
    }
  }

  useHealPower() {
    if (this.selectedZone !== 'field' || this.selectedCardIndex === null) return;
    
    // Heal player
    this.playerState.hp += 500;
    
    // Remove the power so it can't be used infinitely (optional, but good for balance)
    this.playerState.field[this.selectedCardIndex].specialPower = undefined;
    
    this.selectedCardIndex = null;
    this.selectedZone = null;
    setTimeout(() => this.endTurn(), 500);
  }

  endTurn() {
    if (this.isPlayerTurn) {
      this.selectedCardIndex = null;
      this.selectedZone = null;
      this.attackingMode = false;
      this.gameState.endTurn();
    }
  }

  toggleRules() {
    this.rulesExpanded = !this.rulesExpanded;
  }

  getEmptySlots(filledCount: number): number[] {
    return Array(Math.max(0, 5 - filledCount)).fill(0);
  }
}
