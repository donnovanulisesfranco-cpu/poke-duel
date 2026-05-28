import { Injectable } from '@angular/core';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SupabaseService {
  private supabase: SupabaseClient;

  constructor() {
    this.supabase = createClient(environment.supabase.url, environment.supabase.key);
  }

  // Auth Methods
  async signUp(email: string, password: string, username: string) {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username }
      }
    });
    if (error) throw error;
    return data;
  }

  async signIn(email: string, password: string) {
    const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async signOut() {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  async getUser(): Promise<User | null> {
    const { data: { user } } = await this.supabase.auth.getUser();
    return user;
  }

  // Database Methods
  async saveMatchResult(playerId: string, result: 'win' | 'loss' | 'draw', mode: 'pve' | 'pvp', damageDealt: number, opponentName: string) {
    const { error } = await this.supabase
      .from('match_history')
      .insert({ player_id: playerId, result, mode, damage_dealt: damageDealt, opponent_name: opponentName });
    if (error) throw error;
  }

  async saveUserDeck(userId: string, deck: any[]) {
    const { error } = await this.supabase
      .from('user_decks')
      .upsert({ user_id: userId, deck: deck }, { onConflict: 'user_id' });
    if (error) throw error;
  }

  async getUserDeck(userId: string): Promise<any[] | null> {
    const { data, error } = await this.supabase
      .from('user_decks')
      .select('deck')
      .eq('user_id', userId)
      .maybeSingle();
    
    if (error) {
      console.error(error);
      return null;
    }
    return data ? data.deck : null;
  }

  // Realtime Methods (Placeholders for PvP)
  subscribeToGame(roomId: string, callback: (payload: any) => void) {
    return this.supabase
      .channel(`game-${roomId}`)
      .on('broadcast', { event: 'state_update' }, callback)
      .subscribe();
  }

  broadcastGameState(roomId: string, state: any) {
    this.supabase
      .channel(`game-${roomId}`)
      .send({
        type: 'broadcast',
        event: 'state_update',
        payload: state
      });
  }
}
