import { Injectable } from '@angular/core';

export interface Card {
  id: number;
  name: string;
  image: string;
  types: string[];
  hp: number;
  attack: number;
  defense: number;
  ability: string;
  description: string;
  specialPower?: 'heal' | 'burn' | 'draw' | null;
}

@Injectable({
  providedIn: 'root'
})
export class PokeApiService {
  private apiUrl = 'https://pokeapi.co/api/v2/pokemon';
  private cache: Map<number, Card> = new Map();

  constructor() {}

  async getCard(id: number): Promise<Card> {
    if (this.cache.has(id)) {
      return this.cache.get(id)!;
    }

    const [response, speciesResponse] = await Promise.all([
      fetch(`${this.apiUrl}/${id}`),
      fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`).catch(() => null)
    ]);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch pokemon ${id}: ${response.status}`);
    }
    const data = await response.json();
    
    let description = 'A mysterious creature from the Pokemon world.';
    if (speciesResponse && speciesResponse.ok) {
      const speciesData = await speciesResponse.json();
      const flavorTextEntry = speciesData.flavor_text_entries?.find((entry: any) => entry.language.name === 'en');
      if (flavorTextEntry) {
        description = flavorTextEntry.flavor_text.replace(/[\n\f]/g, ' ');
      }
    }

    const stats: any = {};
    data.stats.forEach((s: any) => {
      stats[s.stat.name] = s.base_stat;
    });

    let specialPower: 'heal' | 'burn' | 'draw' | null = null;
    let abilityStr = `Effect of type ${data.types[0].type.name}`;
    
    const isWaterType = data.types.some((t: any) => t.type.name === 'water');
    
    if (isWaterType) {
      specialPower = 'heal';
      abilityStr = 'Heal 500 LP on summon!';
    } else {
      // Use base_experience as a proxy for evolved/powerful pokemon
      // First stage usually ~60, middle stage ~120, final stage ~200+
      if (data.base_experience > 140) {
        // High tier pokemon have a 80% chance of getting a special power
        const rand = Math.random();
        if (rand < 0.25) {
          specialPower = 'heal';
          abilityStr = 'Heal 500 LP on summon!';
        } else if (rand < 0.5) {
          specialPower = 'burn';
          abilityStr = 'Deal 500 LP to opponent on summon!';
        } else if (rand < 0.8) {
          specialPower = 'draw';
          abilityStr = 'Draw 1 card on summon!';
        }
      } else if (data.base_experience > 90) {
        // Mid tier pokemon have a 40% chance of getting a special power
        const rand = Math.random();
        if (rand < 0.15) {
          specialPower = 'heal';
          abilityStr = 'Heal 500 LP on summon!';
        } else if (rand < 0.3) {
          specialPower = 'burn';
          abilityStr = 'Deal 500 LP to opponent on summon!';
        } else if (rand < 0.4) {
          specialPower = 'draw';
          abilityStr = 'Draw 1 card on summon!';
        }
      }
    }

    const card: Card = {
      id: data.id,
      name: data.name,
      image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
      types: data.types.map((t: any) => t.type.name),
      hp: stats.hp * 10, // Scale stats up slightly to fit YGO style 4000 LP
      attack: stats.attack * 10,
      defense: stats.defense * 10,
      ability: abilityStr,
      description: description,
      specialPower: specialPower
    };

    this.cache.set(id, card);
    return card;
  }

  async getRandomCards(count: number): Promise<Card[]> {
    const cards: Card[] = [];
    const usedIds = new Set<number>();
    
    while (cards.length < count) {
      // Gen 1 to Gen 4 roughly (1-493) to have a good mix
      const id = Math.floor(Math.random() * 493) + 1;
      if (!usedIds.has(id)) {
        usedIds.add(id);
        const card = await this.getCard(id);
        cards.push(card);
      }
    }
    return cards;
  }

  async getCardsByType(type: string, count: number = 4): Promise<Card[]> {
    try {
      const response = await fetch(`https://pokeapi.co/api/v2/type/${type.toLowerCase()}`);
      if (!response.ok) return [];
      const data = await response.json();
      
      const pokemonList = data.pokemon;
      if (!pokemonList || pokemonList.length === 0) return [];
      
      const usedIndices = new Set<number>();
      const maxCount = Math.min(count, pokemonList.length);
      
      const promises = [];
      while (promises.length < maxCount && usedIndices.size < pokemonList.length) {
        const randIndex = Math.floor(Math.random() * pokemonList.length);
        if (!usedIndices.has(randIndex)) {
          usedIndices.add(randIndex);
          const p = pokemonList[randIndex].pokemon;
          // Extract ID from url (e.g., https://pokeapi.co/api/v2/pokemon/7/)
          const urlParts = p.url.split('/');
          const idStr = urlParts[urlParts.length - 2];
          if (idStr) {
            const id = parseInt(idStr, 10);
            if (id <= 1000) { // Limit to standard pokemon
              promises.push(this.getCard(id).catch(err => {
                console.error(`Failed to fetch card ${id}`, err);
                return null;
              }));
            }
          }
        }
      }
      const results = await Promise.all(promises);
      return results.filter(c => c !== null) as Card[];
    } catch (e) {
      console.error('Error fetching by type', e);
      return [];
    }
  }
}
