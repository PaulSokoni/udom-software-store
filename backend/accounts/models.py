from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin
from django.db import models
import uuid

class UserManager(BaseUserManager):
    def create_user(self, email, registration_number, password=None, **extra_fields):
        if not email:
            raise ValueError('Email is required')
        email = self.normalize_email(email)
        user = self.model(email=email, registration_number=registration_number, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, registration_number, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        return self.create_user(email, registration_number, password, **extra_fields)

class User(AbstractBaseUser, PermissionsMixin):
    class Role(models.TextChoices):
        STUDENT     = 'student',      'Student'
        LECTURER    = 'lecturer',     'Lecturer'
        COORDINATOR = 'coordinator',  'Coordinator'
        ADMIN       = 'admin',        'Admin'

    id                    = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email                 = models.EmailField(unique=True)
    registration_number   = models.CharField(max_length=30, unique=True)
    full_name             = models.CharField(max_length=150)
    role                  = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)
    department            = models.CharField(max_length=100, blank=True)
    phone                 = models.CharField(max_length=20, blank=True)
    profile_picture       = models.ImageField(upload_to='profiles/', blank=True, null=True)
    is_active             = models.BooleanField(default=True)
    is_staff              = models.BooleanField(default=False)
    is_verified           = models.BooleanField(default=False)
    is_external           = models.BooleanField(default=False)
    date_joined           = models.DateTimeField(auto_now_add=True)
    failed_login_attempts = models.IntegerField(default=0)
    is_locked             = models.BooleanField(default=False)

    # Subscription (external users only)
    subscription_status   = models.CharField(
        max_length=20,
        choices=[('none','None'),('pending','Pending'),('active','Active'),('expired','Expired')],
        default='none'
    )
    subscription_expires  = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD  = 'email'
    REQUIRED_FIELDS = ['registration_number', 'full_name']

    objects = UserManager()

    def __str__(self):
        return f"{self.full_name} ({self.role})"

    class Meta:
        db_table = 'users'
        ordering = ['-date_joined']
