import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SupabaseService } from '../../services/supabase';
import { User } from '@supabase/supabase-js';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css'],
})
export class HomeComponent implements OnInit {
  user: User | null = null;

  constructor(private supabase: SupabaseService) {}

  async ngOnInit() {
    this.user = await this.supabase.getUser();
  }

  async logout() {
    await this.supabase.signOut();
    this.user = null;
  }
}
