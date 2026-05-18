from django.db import models
from django.conf import settings
from django.utils.crypto import get_random_string
import uuid

class Category(models.Model):
    name        = models.CharField(max_length=100, unique=True)
    description = models.TextField(blank=True)
    created_at  = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name

    class Meta:
        verbose_name_plural = 'Categories'

class Project(models.Model):
    class Status(models.TextChoices):
        DRAFT    = 'draft',    'Draft'
        PENDING  = 'pending',  'Pending Review'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    id            = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project_id    = models.CharField(max_length=20, unique=True, editable=False, blank=True)
    title         = models.CharField(max_length=300)
    abstract      = models.TextField()
    keywords      = models.CharField(max_length=500)
    department    = models.CharField(max_length=100)
    course_code   = models.CharField(max_length=20, blank=True)
    academic_year = models.CharField(max_length=9)
    category      = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, related_name='projects')
    authors       = models.ManyToManyField(settings.AUTH_USER_MODEL, related_name='projects_authored', blank=True)
    supervisor    = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True,
                                      related_name='projects_supervised')
    status        = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    submitted_at  = models.DateTimeField(null=True, blank=True)
    reviewed_at   = models.DateTimeField(null=True, blank=True)
    reviewed_by   = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True,
                                      related_name='projects_reviewed')
    review_comment = models.TextField(blank=True)
    download_count = models.IntegerField(default=0)
    view_count     = models.IntegerField(default=0)
    is_featured    = models.BooleanField(default=False)
    gitea_repo_url = models.URLField(max_length=500, blank=True, default='')
    created_at     = models.DateTimeField(auto_now_add=True)
    updated_at     = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.project_id:
            year = self.academic_year[:4] if self.academic_year else '2025'
            self.project_id = f"UDOM-{year}-{get_random_string(6).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"[{self.project_id}] {self.title}"

    class Meta:
        db_table = 'projects'
        ordering = ['-created_at']

class ProjectFile(models.Model):
    class FileType(models.TextChoices):
        REPORT        = 'report',        'Final Report (PDF)'
        SOURCE_CODE   = 'source_code',   'Source Code'
        DOCUMENTATION = 'documentation', 'Documentation'
        APK           = 'apk',           'APK File'
        PROPOSAL      = 'proposal',      'Proposal'
        OTHER         = 'other',         'Other'

    id                = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    project           = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='files')
    file              = models.FileField(upload_to='projects/%Y/%m/')
    file_type         = models.CharField(max_length=30, choices=FileType.choices)
    original_filename = models.CharField(max_length=255)
    file_size         = models.BigIntegerField(default=0)
    version           = models.IntegerField(default=1)
    is_final          = models.BooleanField(default=False)
    uploaded_at       = models.DateTimeField(auto_now_add=True)
    uploaded_by       = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)

    def __str__(self):
        return f"{self.project.project_id} - {self.file_type}"

    class Meta:
        db_table = 'project_files'

class Download(models.Model):
    project       = models.ForeignKey(Project, on_delete=models.CASCADE, related_name='downloads')
    user          = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    ip_address    = models.GenericIPAddressField(blank=True, null=True)
    downloaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'downloads'


class SourceCodeAccessRequest(models.Model):
    class Status(models.TextChoices):
        PENDING  = 'pending',  'Pending'
        APPROVED = 'approved', 'Approved'
        REJECTED = 'rejected', 'Rejected'

    id          = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user        = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                    related_name='source_access_requests')
    project     = models.ForeignKey(Project, on_delete=models.CASCADE,
                                    related_name='source_access_requests')
    message     = models.TextField(blank=True)
    status      = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    requested_at = models.DateTimeField(auto_now_add=True)
    reviewed_by  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                     null=True, blank=True, related_name='reviewed_access_requests')
    reviewed_at  = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'source_code_access_requests'
        unique_together = ('user', 'project')

    def __str__(self):
        return f"{self.user} → {self.project.project_id} [{self.status}]"


class Subscription(models.Model):
    class Status(models.TextChoices):
        PENDING  = 'pending',  'Pending'
        ACTIVE   = 'active',   'Active'
        EXPIRED  = 'expired',  'Expired'
        REJECTED = 'rejected', 'Rejected'

    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user         = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                        related_name='subscription')
    plan         = models.CharField(max_length=20,
                                    choices=[('monthly','Monthly'),('annual','Annual')],
                                    default='monthly')
    status       = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    purpose      = models.TextField(blank=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    approved_by  = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                     null=True, blank=True, related_name='approved_subscriptions')
    approved_at  = models.DateTimeField(null=True, blank=True)
    expires_at   = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'subscriptions'

    def __str__(self):
        return f"{self.user} [{self.status}]"


class Payment(models.Model):
    class Status(models.TextChoices):
        PENDING   = 'pending',   'Pending'
        COMPLETED = 'completed', 'Completed'
        FAILED    = 'failed',    'Failed'
        CANCELLED = 'cancelled', 'Cancelled'

    class Method(models.TextChoices):
        MPESA    = 'Mpesa',     'M-Pesa (Vodacom)'
        TIGOPESA = 'Tigopesa',  'Tigo Pesa'
        AIRTEL   = 'Airtel',    'Airtel Money'
        HALOPESA = 'Halopesa',  'Halopesa'
        CARD     = 'card',      'Bank Card (Visa/Mastercard)'

    PLAN_PRICES = {'monthly': 10000, 'annual': 80000}   # TZS

    id               = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user             = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                         related_name='payments')
    subscription     = models.ForeignKey(Subscription, on_delete=models.SET_NULL,
                                         null=True, blank=True, related_name='payments')
    plan             = models.CharField(max_length=20,
                                        choices=[('monthly','Monthly'),('annual','Annual')],
                                        default='monthly')
    amount           = models.DecimalField(max_digits=10, decimal_places=2)
    currency         = models.CharField(max_length=3, default='TZS')
    method           = models.CharField(max_length=20, choices=Method.choices)
    phone            = models.CharField(max_length=20, blank=True)
    reference        = models.CharField(max_length=100, unique=True)
    external_ref     = models.CharField(max_length=200, blank=True)
    status           = models.CharField(max_length=20, choices=Status.choices,
                                        default=Status.PENDING)
    initiated_at     = models.DateTimeField(auto_now_add=True)
    completed_at     = models.DateTimeField(null=True, blank=True)
    gateway_response = models.JSONField(default=dict, blank=True)

    class Meta:
        db_table = 'payments'
        ordering = ['-initiated_at']

    def __str__(self):
        return f"{self.user} | {self.method} | {self.amount} TZS [{self.status}]"
