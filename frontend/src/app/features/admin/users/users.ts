import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

interface AdminUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  birthDate?: string;
  description?: string;
  role: string;
  isActive: boolean;
}

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class Users implements OnInit {
  users: AdminUser[] = [];
  loading = true;
  error = '';
  isSubmitting = false;
  errorMessage = '';
  successMessage = '';
  editingUserId: string | null = null;
  editingUserName = '';
  pendingStatusChange: { user: AdminUser; activate: boolean } | null = null;

  private fb = new FormBuilder();

  form = this.fb.group({
    firstName: ['', [Validators.required, Validators.minLength(2)]],
    lastName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    username: ['', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(20),
    ]],
    password: ['', [
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
    ]],
    birthDate: ['', Validators.required],
    description: ['', Validators.maxLength(300)],
    role: ['usuario', Validators.required],
  });

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.error = '';

    this.http.get<AdminUser[]>('http://localhost:3000/users').subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.error = 'No se pudieron cargar los usuarios.';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  submitForm(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Revisá los campos e ingresá los datos correctamente.';
      return;
    }

    const data = this.form.getRawValue();
    const userData: Record<string, string> = {
      firstName: data.firstName ?? '',
      lastName: data.lastName ?? '',
      email: data.email ?? '',
      username: data.username ?? '',
      birthDate: data.birthDate ?? '',
      description: data.description ?? '',
      role: data.role ?? 'usuario',
    };

    if (data.password) {
      userData['password'] = data.password;
    }

    this.isSubmitting = true;

    if (this.editingUserId) {
      this.http.put(`http://localhost:3000/users/${this.editingUserId}`, userData).subscribe({
        next: () => {
          this.successMessage = 'Los datos del usuario fueron actualizados correctamente.';
          this.finishForm();
        },
        error: (error: HttpErrorResponse) => this.handleFormError(error),
      });
      return;
    }

    this.http.post('http://localhost:3000/users', {
      ...userData,
      password: data.password ?? '',
    }).subscribe({
      next: () => {
        this.successMessage = 'El usuario fue creado correctamente.';
        this.finishForm();
      },
      error: (error: HttpErrorResponse) => this.handleFormError(error),
    });
  }

  editUser(user: AdminUser): void {
    this.editingUserId = user._id;
    this.editingUserName = `${user.firstName} ${user.lastName}`.trim();
    this.errorMessage = '';
    this.successMessage = '';

    this.form.controls.password.setValidators([
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
    ]);
    this.form.controls.password.updateValueAndValidity();

    this.form.patchValue({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      username: user.username,
      password: '',
      birthDate: user.birthDate ? user.birthDate.split('T')[0] : '',
      description: user.description ?? '',
      role: user.role,
    });

    this.cdr.detectChanges();
  }

  cancelEdit(): void {
    this.editingUserId = null;
    this.editingUserName = '';
    this.resetForm();
    this.errorMessage = '';
    this.successMessage = '';
  }

  requestStatusChange(user: AdminUser, activate: boolean): void {
    this.pendingStatusChange = { user, activate };
  }

  cancelStatusChange(): void {
    this.pendingStatusChange = null;
  }

  confirmStatusChange(): void {
    if (!this.pendingStatusChange || this.isSubmitting) {
      return;
    }

    const { user, activate } = this.pendingStatusChange;
    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    const request = activate
      ? this.http.patch(`http://localhost:3000/users/${user._id}/restore`, {})
      : this.http.delete(`http://localhost:3000/users/${user._id}`);

    request.subscribe({
      next: () => {
        this.successMessage = activate
          ? 'El usuario fue reactivado correctamente.'
          : 'El usuario fue desactivado correctamente.';
        this.pendingStatusChange = null;
        this.isSubmitting = false;
        this.loadUsers();
        this.cdr.detectChanges();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = this.getErrorMessage(error, 'No se pudo cambiar el estado del usuario.');
        this.pendingStatusChange = null;
        this.isSubmitting = false;
        this.cdr.detectChanges();
      },
    });
  }

  private finishForm(): void {
    this.isSubmitting = false;
    this.editingUserId = null;
    this.editingUserName = '';
    this.resetForm();
    this.cdr.detectChanges();
    this.loadUsers();
  }

  private resetForm(): void {
    this.form.reset({
      firstName: '',
      lastName: '',
      email: '',
      username: '',
      password: '',
      birthDate: '',
      description: '',
      role: 'usuario',
    });

    this.form.controls.password.setValidators([
      Validators.required,
      Validators.minLength(8),
      Validators.pattern(/^(?=.*[A-Z])(?=.*\d).+$/),
    ]);
    this.form.controls.password.updateValueAndValidity();
  }

  private handleFormError(error: HttpErrorResponse): void {
    this.errorMessage = this.getErrorMessage(error, 'No se pudo guardar el usuario.');
    this.isSubmitting = false;
    this.cdr.detectChanges();
  }

  private getErrorMessage(error: HttpErrorResponse, fallback: string): string {
    return Array.isArray(error.error?.message)
      ? error.error.message.join(', ')
      : error.error?.message || fallback;
  }
}
