import { Component, OnInit, Inject, PLATFORM_ID, ChangeDetectorRef } from '@angular/core';
import { CommonModule, isPlatformBrowser, TitleCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PokeApiService, Card } from '../../services/poke-api';
import { LocalDatabaseService } from '../../services/local-database';
import { SupabaseService } from '../../services/supabase';
import { User } from '@supabase/supabase-js';

@Component({
  selector: 'app-deck-builder',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TitleCasePipe],
  templateUrl: './deck-builder.html',
  styleUrls: ['./deck-builder.css']
})
export class DeckBuilderComponent implements OnInit {
  deck: Card[] = [];
  availableCards: Card[] = [];
  searchTypeStr: string = 'water';
  isLoading = false;
  username: string = '';
  userId: string = '';
  selectedCardDetails: Card | null = null;
  flippingCardIndex: number | null = null;
  highlightedIndex: number | null = null;

  readonly typeList = [
    { value: 'water',    label: 'Water',    emoji: '💧' },
    { value: 'fire',     label: 'Fire',     emoji: '🔥' },
    { value: 'grass',    label: 'Grass',    emoji: '🌿' },
    { value: 'electric', label: 'Electric', emoji: '⚡' },
    { value: 'psychic',  label: 'Psychic',  emoji: '🔮' },
    { value: 'dark',     label: 'Dark',     emoji: '🌑' },
    { value: 'dragon',   label: 'Dragon',   emoji: '🐉' },
    { value: 'normal',   label: 'Normal',   emoji: '⭕' },
    { value: 'fighting', label: 'Fight',    emoji: '🥊' },
    { value: 'ghost',    label: 'Ghost',    emoji: '👻' },
  ];

  get specialCards(): Card[] {
    return this.deck.filter(c => c.specialPower);
  }

  constructor(
    private pokeApi: PokeApiService,
    private localDb: LocalDatabaseService,
    private supabase: SupabaseService,
    @Inject(PLATFORM_ID) private platformId: Object,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      const user = await this.supabase.getUser();
      if (user) {
        this.userId = user.id;
        this.username = user.user_metadata?.['username'] || user.email || 'Player';
        
        this.isLoading = true;
        this.cdr.detectChanges();
        
        const savedDeck = await this.supabase.getUserDeck(this.userId);
        
        if (savedDeck && savedDeck.length > 0) {
          this.deck = savedDeck;
          this.localDb.saveDeck(this.deck); // Sync local
        } else {
          // Fallback to local
          this.deck = this.localDb.getDeck();
          if (this.deck.length === 0) {
            this.deck = await this.pokeApi.getRandomCards(20);
            this.localDb.saveDeck(this.deck);
          }
        }
        this.isLoading = false;
        this.cdr.detectChanges();
      }
    }
  }




  async searchCardByType() {
    if (!this.searchTypeStr) return;
    this.isLoading = true;
    this.cdr.detectChanges();
    try {
      this.availableCards = await this.pokeApi.getCardsByType(this.searchTypeStr, 4);
    } catch (e) {
      console.error('Error fetching cards by type', e);
      this.availableCards = [];
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  addToDeck(card: Card) {
    if (this.deck.length < 40) {
      this.deck.push(card);
      this.localDb.saveDeck(this.deck);
      this.cdr.detectChanges();
    } else {
      alert("Deck is full! Max 40 cards.");
    }
  }

  removeFromDeck(index: number) {
    this.deck.splice(index, 1);
    this.localDb.saveDeck(this.deck);
    this.cdr.detectChanges();
  }

  openCardDetails(card: Card, index: number) {
    this.flippingCardIndex = index;
    this.cdr.detectChanges();
    // Wait for the flip animation to reach the halfway point (300ms), then show modal
    setTimeout(() => {
      this.selectedCardDetails = card;
      this.cdr.detectChanges();
      // Reset the flip class after animation completes
      setTimeout(() => {
        this.flippingCardIndex = null;
        this.cdr.detectChanges();
      }, 350);
    }, 300);
  }

  closeCardDetails() {
    this.selectedCardDetails = null;
    this.highlightedIndex = null;
    this.cdr.detectChanges();
  }

  highlightCard(index: number) {
    this.highlightedIndex = this.highlightedIndex === index ? null : index;
    this.cdr.detectChanges();
  }

  getDeckIndex(card: Card): number {
    return this.deck.findIndex(c => c.id === card.id);
  }

  async generateRandomDeck() {
    this.isLoading = true;
    this.cdr.detectChanges();
    this.deck = await this.pokeApi.getRandomCards(20);
    this.localDb.saveDeck(this.deck);
    this.isLoading = false;
    this.cdr.detectChanges();
  }

  async saveDeckToCloud() {
    if (!this.userId) {
      alert("You must be logged in to save your deck.");
      return;
    }
    if (this.deck.length === 0) {
      alert("Your deck is empty!");
      return;
    }
    
    this.isLoading = true;
    this.cdr.detectChanges();
    try {
      await this.supabase.saveUserDeck(this.userId, this.deck);
      alert("Deck saved successfully to your account!");
    } catch (e) {
      console.error(e);
      alert("Failed to save deck.");
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
