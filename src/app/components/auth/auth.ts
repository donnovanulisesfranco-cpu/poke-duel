import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { SupabaseService } from '../../services/supabase';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './auth.html',
  styleUrls: ['./auth.css']
})
export class AuthComponent {
  isLoginMode = true;
  email = '';
  password = '';
  username = '';
  errorMsg = '';
  isLoading = false;

  constructor(
    private supabase: SupabaseService, 
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  // Removed ngOnInit auto-redirect so user can always see the login page if they want.

  switchMode() {
    this.isLoginMode = !this.isLoginMode;
    this.errorMsg = '';
  }

  async onSubmit() {
    if (!this.email || !this.password || (!this.isLoginMode && !this.username)) {
      this.errorMsg = 'Please fill all fields.';
      return;
    }

    this.isLoading = true;
    this.errorMsg = '';
    this.cdr.detectChanges(); // Force update to show loading

    try {
      if (this.isLoginMode) {
        await this.supabase.signIn(this.email, this.password);
        this.router.navigate(['/home']);
      } else {
        const res = await this.supabase.signUp(this.email, this.password, this.username);
        if (res.user && !res.session) {
          this.errorMsg = 'Registration successful! Please check your email to confirm your account before logging in.';
        } else {
          this.router.navigate(['/home']);
        }
      }
    } catch (e: any) {
      this.errorMsg = e.message || 'An unknown error occurred.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges(); // Force UI update to hide loading and show error
    }
  }
}
