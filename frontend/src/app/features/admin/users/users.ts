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

  createUser(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage = 'Revisá los campos e ingresá los datos correctamente.';
      return;
    }

    const data = this.form.getRawValue();

    const userData = {
      firstName: data.firstName!,
      lastName: data.lastName!,
      email: data.email!,
      username: data.username!,
      password: data.password!,
      birthDate: data.birthDate!,
      description: data.description || '',
      role: data.role!,
    };

    this.isSubmitting = true;

    this.http.post('http://localhost:3000/users', userData).subscribe({
      next: () => {
        this.successMessage = 'El usuario fue creado correctamente.';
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
        this.isSubmitting = false;
        this.cdr.detectChanges();
        this.loadUsers();
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage = Array.isArray(error.error?.message)
          ? error.error.message.join(', ')
          : error.error?.message || 'No se pudo crear el usuario.';

        this.isSubmitting = false;
        this.cdr.detectChanges();
      },
    });
  }
}