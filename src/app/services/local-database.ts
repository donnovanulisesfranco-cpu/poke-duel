import { Injectable } from '@angular/core';
import { Card } from './poke-api';

@Injectable({
  providedIn: 'root'
})
export class LocalDatabaseService {
  private DECK_KEY = 'yugioh_pokemon_deck';
  private MATCH_HISTORY_KEY = 'yugioh_pokemon_history';

  constructor() {}

  saveDeck(deck: Card[]) {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.DECK_KEY, JSON.stringify(deck));
    }
  }

  getDeck(): Card[] {
    if (typeof localStorage !== 'undefined') {
      const data = localStorage.getItem(this.DECK_KEY);
      return data ? JSON.parse(data) : [];
    }
    return [];
  }

  saveLocalMatchResult(result: string) {
    if (typeof localStorage !== 'undefined') {
      const history = this.getLocalMatchHistory();
      history.push({
        date: new Date().toISOString(),
        result
      });
      localStorage.setItem(this.MATCH_HISTORY_KEY, JSON.stringify(history));
    }
  }

  getLocalMatchHistory(): any[] {
    if (typeof localStorage !== 'undefined') {
      const data = localStorage.getItem(this.MATCH_HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    }
    return [];
  }
}
