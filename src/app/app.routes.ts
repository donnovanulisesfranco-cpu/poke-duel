import { Routes } from '@angular/router';
import { HomeComponent } from './components/home/home';
import { AuthComponent } from './components/auth/auth';
import { DeckBuilderComponent } from './components/deck-builder/deck-builder';
import { GameBoardComponent } from './components/game-board/game-board';

export const routes: Routes = [
  { path: '', redirectTo: 'auth', pathMatch: 'full' },
  { path: 'home', component: HomeComponent },
  { path: 'auth', component: AuthComponent },
  { path: 'deck-builder', component: DeckBuilderComponent },
  { path: 'play-pve', component: GameBoardComponent },
  { path: 'play-pvp', component: GameBoardComponent },
  { path: '**', redirectTo: 'auth' }
];
